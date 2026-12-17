import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./fixture";
import { writeFileSync, mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inspect } from "../src/infrastructure/inspect";
test("E – statischer Aufrufpfad aus Git ohne AIH oder Codeausführung", () => {
  const dir = fixture(mkdtempSync(join(tmpdir(), "aih-existing-")));
  writeFileSync(join(dir, "aktion.ts"), "geändert");
  const r = inspect(dir, "aktion.ts");
  assert.match(r.commit, /^[a-f0-9]{40,64}$/);
  assert.equal(r.flows[0].symbol, "buchen");
  assert.match(r.flows[0].steps.join(" "), /frei.*reservieren.*fehlt/);
  assert.throws(() => inspect(dir, "../aktion.ts"));
  assert.throws(() => inspect(dir, "leer.ts"), /Quelle fehlt/);
  assert.deepEqual(readdirSync(dir).sort(), [".git", "aktion.ts"]);
});
