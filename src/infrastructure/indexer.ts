import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync, existsSync } from "node:fs";
import { join, basename } from "node:path";
import { artifact, event, check, type Item, type Entry } from "../domain";
type Row = { stamp: string; hash: string; value: Item | Entry };
function stamp(path: string) {
  const info = lstatSync(path, { bigint: true });
  check(info.isFile(), "Nur reguläre Dateien im Index");
  return [info.size, info.mtimeNs, info.ctimeNs].join("/");
}
export class Index {
  readonly db: DatabaseSync;
  readonly rows = new Map<string, Row>();
  parsed = 0;
  constructor(
    readonly folder: string,
    path: string,
  ) {
    if (existsSync(path)) stamp(path);
    this.db = new DatabaseSync(path);
    this.db.exec(`CREATE TABLE IF NOT EXISTS docs(file TEXT PRIMARY KEY,stamp TEXT,hash TEXT,json TEXT,id TEXT,rev INTEGER,title TEXT,parent TEXT);
 CREATE INDEX IF NOT EXISTS identities ON docs(id,rev DESC);
 CREATE INDEX IF NOT EXISTS hierarchy ON docs(parent)`);
    for (const row of this.db.prepare("SELECT file,stamp,hash,json FROM docs").all()) {
      const obj = JSON.parse(String(row.json));
      this.rows.set(String(row.file), {
        stamp: String(row.stamp),
        hash: String(row.hash),
        value: obj.type ? event.parse(obj) : artifact.parse(obj),
      });
    }
  }
  changed(file: string) {
    const path = join(this.folder, file);
    return !existsSync(path) || this.rows.get(file)?.stamp !== stamp(path);
  }
  sync(append?: string) {
    const files = append
      ? [basename(append)]
      : readdirSync(this.folder).filter((f) => f.endsWith(".md"));
    const missing = new Set(append ? [] : this.rows.keys());
    const batch = new Map<string, Row>();
    for (const file of files) {
      missing.delete(file);
      const path = join(this.folder, file);
      const key = stamp(path);
      if (this.rows.get(file)?.stamp === key) continue;
      const content = readFileSync(path, "utf8").replaceAll("\r\n", "\n");
      const [, meta, body] = /^---\n(.+)\n---\n\n([\s\S]*)\n$/.exec(content) ?? [];
      check(meta, `Ungültiges Markdown in ${file}`);
      const obj = JSON.parse(meta);
      const value = obj.type
        ? event.parse({ ...obj, note: body })
        : artifact.parse({ ...obj, text: body });
      batch.set(file, {
        stamp: key,
        value,
        hash: createHash("sha256").update(content).digest("hex"),
      });
    }
    this.parsed = batch.size;
    if (!batch.size && !missing.size) return;
    const upsert = this.db.prepare("INSERT OR REPLACE INTO docs VALUES(?,?,?,?,?,?,?,?)");
    this.db.exec("BEGIN IMMEDIATE");
    try {
      for (const file of missing) this.db.prepare("DELETE FROM docs WHERE file=?").run(file);
      for (const [file, { stamp, hash, value }] of batch) {
        const item = "id" in value ? value : undefined;
        upsert.run(
          file,
          stamp,
          hash,
          JSON.stringify(value),
          item?.id ?? null,
          item?.rev ?? null,
          item?.title ?? null,
          item?.parent ?? null,
        );
      }
      this.db.exec("COMMIT");
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
    for (const file of missing) this.rows.delete(file);
    for (const [file, row] of batch) this.rows.set(file, row);
  }
  search(query: string) {
    return this.db
      .prepare(
        "SELECT d.id,d.title FROM docs d WHERE instr(lower(d.id||' '||d.title),lower(?))>0 AND d.rev=(SELECT max(rev) FROM docs WHERE id=d.id) ORDER BY d.id LIMIT 40",
      )
      .all(query);
  }
  neighbors(id: string) {
    return this.db
      .prepare(
        "SELECT id,title FROM docs d WHERE parent=? AND rev=(SELECT max(rev) FROM docs WHERE id=d.id) LIMIT 40",
      )
      .all(id);
  }
}
