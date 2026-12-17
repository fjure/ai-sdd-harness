import { Index } from "./indexer";
import { watch, type FSWatcher } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  readdirSync,
  lstatSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  unlinkSync,
  renameSync,
} from "node:fs";
import { join } from "node:path";
import { check, validate, type State, type Entry, type Item } from "../domain";

const digest = (v: string | Buffer) => createHash("sha256").update(v).digest("hex");

function safe(path: string) {
  check(!lstatSync(path).isSymbolicLink(), "Verknüpfungen sind nicht zulässig");
  return path;
}
function git(dir: string, ...args: string[]) {
  return execFileSync("git", ["--no-pager", "--no-replace-objects", ...args], {
    cwd: dir,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
    maxBuffer: 64000000,
  }).trimEnd();
}
// Read objects directly. No checkout, filters, diff drivers or scripts from the project.
function snapshot(dir: string, fixture: string) {
  safe(join(dir, ".git"));
  let head = "Kein Commit";
  if (git(dir, "rev-parse", "--revs-only", "HEAD"))
    head = git(dir, "rev-parse", "--verify", "HEAD");
  const tracked = new Map<string, string>();
  if (head !== "Kein Commit")
    for (const line of git(dir, "ls-tree", "-rz", head).split("\0")) {
      const m = /^\d+ blob (\w+)\t(.+)$/s.exec(line);
      if (m && !m[2].startsWith("aih/")) tracked.set(m[2], m[1]);
    }
  const sources = new Map<string, string>();
  const files: string[] = [];
  const changes: string[] = [];
  function walk(base: string) {
    for (const entry of readdirSync(join(dir, base), { withFileTypes: true })) {
      if ([".git", "node_modules", "dist", "aih"].includes(entry.name)) continue;
      const name = base + entry.name;
      if (entry.isDirectory()) walk(`${name}/`);
      if (!entry.isFile()) continue;
      const data = readFileSync(join(dir, name));
      const hash = digest(data);
      sources.set(name, hash);
      files.push(`${name} ${hash}`);
      const oid = tracked.get(name);
      tracked.delete(name);
      if (
        oid &&
        createHash(oid.length === 40 ? "sha1" : "sha256")
          .update(`blob ${data.length}\0`)
          .update(data)
          .digest("hex") === oid
      )
        continue;
      changes.push(`${(oid ? "Geändert " : "Neu ") + name} · ${hash}`);
    }
  }
  walk("");
  for (const name of tracked.keys()) changes.push(`Gelöscht ${name}`);
  return {
    sources,
    head,
    code: digest(JSON.stringify([fixture, files.sort()])),
    changes: changes.join("\n") || "Keine Dateiänderungen",
  };
}
type ProjectCache = {
  index: Index;
  watcher?: FSWatcher;
  dirty: boolean;
  tree?: ReturnType<typeof snapshot>;
  stamp?: number;
};
export class Store {
  constructor(
    readonly root: string,
    readonly fixture: string,
    readonly demo: Item[],
    readonly builtins: Record<string, string>,
  ) {
    mkdirSync(root, { recursive: true });
  }
  path(name: string) {
    check(/^[\p{L}\d_-]{1,48}$/u.test(name), "Projektname mit Buchstaben, Zahlen, - oder _ wählen");
    return join(this.root, name);
  }
  list() {
    return readdirSync(this.root, { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(join(this.root, d.name, "aih")))
      .map((d) => d.name);
  }
  init(name: string, seed = false) {
    const dir = this.path(name);
    check(!existsSync(dir), "Projekt existiert bereits");
    mkdirSync(dir);
    git(dir, "init", "--quiet");
    const folder = join(dir, "aih");
    mkdirSync(folder);
    if (seed) for (const item of this.demo) this.append(folder, item);
    return this.read(name);
  }
  folder(name: string) {
    return safe(join(safe(this.path(name)), "aih"));
  }
  private projects = new Map<string, ProjectCache>();
  close() {
    for (const p of this.projects.values()) {
      p.watcher?.close();
      p.index.db.close();
    }
    this.projects.clear();
  }
  private project(name: string) {
    const dir = this.path(name);
    const p = this.projects.get(dir);
    if (p) return p;
    const folder = this.folder(name);
    const index = new Index(folder, join(safe(join(dir, ".git")), "aih-index.sqlite"));
    const cache: ProjectCache = { index, dirty: true };
    try {
      cache.watcher = watch(dir, { persistent: false, recursive: true }, (_, path) => {
        const file = path?.replaceAll("\\", "/");
        if (file?.startsWith(".git/") && !/^\.git\/(HEAD|refs\/|packed-refs)/.test(file)) return;
        if (file?.startsWith("aih/")) {
          if (!file.endsWith(".md")) return;
          try {
            if (!index.changed(file.slice(4))) return;
          } catch {
            cache.dirty = true;
          }
        }
        cache.dirty = true;
      });
      cache.watcher.on("error", () => {
        cache.dirty = true;
        cache.watcher = undefined;
      });
    } catch {
      cache.dirty = true;
    }
    this.projects.set(dir, cache);
    return cache;
  }
  index(name: string) {
    const p = this.project(name);
    if (p.dirty) this.read(name);
    return p.index;
  }
  read(name: string): State {
    return this.load(name, true);
  }
  private load(name: string, refresh: boolean, append?: string): State {
    const p = this.project(name);
    const { index } = p;
    if (refresh || append) index.sync(append);
    if (refresh || !p.tree) p.tree = snapshot(this.path(name), this.fixture);
    p.dirty = !p.watcher;
    p.stamp = lstatSync(index.folder).mtimeMs;
    const history: Item[] = [],
      events: Entry[] = [];
    const hash = createHash("sha256");
    for (const file of [...index.rows.keys()].sort()) {
      const row = index.rows.get(file);
      if (!row) continue;
      hash.update(file).update(row.hash);
      if ("id" in row.value) history.push(row.value);
      else events.push(row.value);
    }
    const map = new Map<string, Item>();
    for (const i of history.sort((a, b) => a.rev - b.rev)) {
      const old = map.get(i.id);
      check(
        (old?.rev ?? 0) + 1 === i.rev && (!old || (old.kind === i.kind && old.parent === i.parent)),
        `Revisionskonflikt ${i.id}`,
      );
      map.set(i.id, i);
    }
    const { sources, ...snap } = p.tree;
    const hashes = Object.fromEntries(
      Array.from(map.values(), (item) => [item.id, digest(JSON.stringify(item)).slice(0, 20)]),
    );
    const inputs: Record<string, string> = {};
    for (const i of map.values()) {
      if (i.kind !== "Task" && i.kind !== "Test") continue;
      const paths = [i.code, i.testFiles, i.dataFiles].flatMap(
        (v) =>
          v
            ?.split(/[,\n]/)
            .map((x) => x.trim().split("#")[0])
            .filter(Boolean) ?? [],
      );
      const files = paths.map(
        (p) => sources.get(p) ?? (Object.hasOwn(this.builtins, p) ? this.builtins[p] : undefined),
      );
      if (
        !i.code.trim() ||
        !paths.length ||
        files.some((v) => typeof v !== "string") ||
        (i.kind === "Test" && !i.data.trim())
      )
        continue;
      inputs[i.id] = digest(
        JSON.stringify([
          paths,
          files,
          paths.map((p) => this.builtins[p]),
          i.data,
          i.environment,
          process.version,
          process.platform,
          process.arch,
        ]),
      );
    }
    const state = {
      inputs,
      ...snap,
      hashes,
      version: hash.update(JSON.stringify(snap)).digest("hex"),
      items: [...map.values()],
      history,
      events: events.sort((a, b) => a.at.localeCompare(b.at)),
    };
    validate(state);
    return state;
  }
  private append(folder: string, value: Item | Entry) {
    const file = join(
      folder,
      "id" in value
        ? `${value.id}-r${value.rev}.md`
        : `${value.target}-${value.type}-${randomUUID()}.md`,
    );
    check(!existsSync(file), "Datei existiert bereits");
    const tmp = join(folder, `${randomUUID()}.tmp`);
    const { text, note, ...meta } = { text: "", note: "", ...value };
    writeFileSync(
      tmp,
      `---\n${JSON.stringify(meta)}\n---\n\n${(text || note).replaceAll("\r\n", "\n")}\n`,
      { flag: "wx", flush: true },
    );
    renameSync(tmp, file);
    return file;
  }
  write(name: string, version: string, make: (s: State) => Item | Entry, authoritative = false) {
    const folder = this.folder(name);
    const p = this.project(name);
    const refresh = authoritative || p.dirty || p.stamp !== lstatSync(folder).mtimeMs;
    const lock = join(folder, ".write");
    writeFileSync(lock, String(process.pid), { flag: "wx" });
    try {
      const s = this.load(name, refresh);
      check(s.version === version, "Stand geändert. Projekt neu laden und Entwurf vergleichen.");
      const value = make(s);
      if (
        "digest" in value &&
        value.digest &&
        s.events.some(
          (e) => e.target === value.target && e.basis === value.basis && e.digest === value.digest,
        )
      )
        return s;
      // File notifications may still be queued when another editor saved this revision.
      if ("id" in value && value.rev > 1) {
        const previous = p.index.db
          .prepare("SELECT file FROM docs WHERE id=? AND rev=?")
          .get(value.id, value.rev - 1);
        if (!previous || p.index.changed(String(previous.file))) {
          p.dirty = true;
          throw Error("Stand geändert. Projekt neu laden und Entwurf vergleichen.");
        }
      }
      if ("id" in value) s.items = [...s.items.filter((i) => i.id !== value.id), value];
      else s.events.push(value);
      validate(s);
      return this.load(name, false, this.append(folder, value));
    } finally {
      unlinkSync(lock);
      p.stamp = lstatSync(folder).mtimeMs;
    }
  }
}
