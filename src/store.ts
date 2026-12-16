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
import { artifact, event, check, validate, type State, type Entry, type Item } from "./domain";
import { demo } from "./example";

const digest = (v: string | Buffer) => createHash("sha256").update(v).digest("hex");
const fixture = digest(readFileSync(new URL("./example.ts", import.meta.url)));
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
  }).trimEnd();
}
// Read objects directly. No checkout, filters, diff drivers or scripts from the project.
function snapshot(dir: string) {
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
    head,
    code: digest(JSON.stringify([fixture, files.sort()])),
    changes: changes.join("\n") || "Keine Dateiänderungen",
  };
}
export class Store {
  constructor(readonly root: string) {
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
    if (seed) for (const item of demo) this.append(folder, item);
    return this.read(name);
  }
  folder(name: string) {
    return safe(join(safe(this.path(name)), "aih"));
  }
  read(name: string): State {
    const folder = this.folder(name);
    const history: Item[] = [],
      events: Entry[] = [];
    const hash = createHash("sha256");
    for (const file of readdirSync(folder).sort()) {
      if (!file.endsWith(".md")) continue;
      const content = readFileSync(safe(join(folder, file)), "utf8").replaceAll("\r\n", "\n");
      hash.update(file).update(content);
      const [, meta, body] = /^---\n(.+)\n---\n\n([\s\S]*)\n$/.exec(content) ?? [];
      check(meta, `Ungültiges Markdown in ${file}`);
      const obj = JSON.parse(meta);
      if (obj.type) events.push(event.parse({ ...obj, note: body }));
      else history.push(artifact.parse({ ...obj, text: body }));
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
    const snap = snapshot(this.path(name));
    const hashes = Object.fromEntries(
      Array.from(map.values(), (item) => [item.id, digest(JSON.stringify(item)).slice(0, 20)]),
    );
    const state = {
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
  }
  write(name: string, version: string, make: (s: State) => Item | Entry) {
    const folder = this.folder(name);
    const lock = join(folder, ".write");
    writeFileSync(lock, String(process.pid), { flag: "wx" });
    try {
      const s = this.read(name);
      check(s.version === version, "Stand geändert. Projekt neu laden und Entwurf vergleichen.");
      const value = make(s);
      if ("id" in value) s.items = [...s.items.filter((i) => i.id !== value.id), value];
      else s.events.push(value);
      validate(s);
      this.append(folder, value);
      return this.read(name);
    } finally {
      unlinkSync(lock);
    }
  }
}
