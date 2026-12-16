import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, mkdtempSync, writeFileSync, readdirSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { apply, type Request } from "../src/application";
import { graph, fields, type Item } from "../src/domain";
import { rule, testCase, submit } from "../src/example";
import { analyst, selection } from "../src/adapters";
import { Store } from "../src/store";
import { server } from "../src/server";

function setup() {
  const store = new Store(mkdtempSync(join(tmpdir(), "aih-test-")));
  let s = store.init("Demo", true);
  function send(r: Partial<Request> & Pick<Request, "op">) {
    const result = apply(store, { project: "Demo", version: s.version, role: "BA", ...r });
    if (result.state) s = result.state;
    return result;
  }
  function change(id: string, patch: Partial<Item>) {
    const i = graph(s).get(id);
    const data = Object.fromEntries(Object.keys(fields.shape).map((k) => [k, i[k as keyof Item]]));
    send({
      op: "save",
      id,
      kind: i.kind,
      parent: i.parent,
      fields: { title: i.title, ...data, ...patch },
    });
  }
  return {
    store,
    send,
    change,
    get state() {
      return s;
    },
  };
}
test("S1 – compare before write and rebuild", () => {
  const h = setup(),
    old = h.state.version;
  h.send({ op: "approve", role: "Product Owner", id: "S1" });
  assert.throws(
    () => h.send({ op: "save", version: old, kind: "Ziel", fields: { title: "alt" } }),
    /Stand geändert/,
  );
  const rebuilt = new Store(h.store.root).read("Demo");
  assert.deepEqual(rebuilt, h.state);
  assert(graph(rebuilt).approved(graph(rebuilt).get("S1")));
  assert.deepEqual(graph(rebuilt).get("S2").links, ["S1"]);
  const path = join(h.store.folder("Demo"), "S1-r1.md");
  writeFileSync(path, readFileSync(path, "utf8").replace("Als antragstellende", "Als andere"));
  const changed = graph(h.store.read("Demo"));
  assert(!changed.approved(changed.get("S1")));
});
test("S2 – direct API rejects agent, QA, unknown and wrong role", async () => {
  const h = setup();
  const app = server(h.store);
  app.listen(0, "127.0.0.1");
  await new Promise((resolve) => app.once("listening", resolve));
  try {
    const address = app.address();
    assert(address && typeof address !== "string");
    for (const [role, id] of [
      ["QA", "S1"],
      ["Agent", "S1"],
      ["Admin", "S1"],
      ["BA", "S1"],
      ["Entwicklung", "K1"],
      ["Product Owner", "T1"],
    ]) {
      const res: Response = await fetch(`http://127.0.0.1:${address.port}/api`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          op: "approve",
          project: "Demo",
          id,
          role,
          version: h.state.version,
        }),
      });
      assert.equal(res.status, 400);
    }
    assert.equal(h.store.read("Demo").events.length, 0);
  } finally {
    app.close();
  }
});
test("S3 – cycle remains local", () => {
  const h = setup();
  h.change("T1", { requires: ["T3"] });
  const g = graph(h.state);
  assert.match(g.blockers(g.get("T1"))[0].reason, /T1 → T3 → T1/);
  assert.throws(() => h.send({ op: "take", id: "T1" }), /Voraussetzungen/);
  h.change("S2", { title: "Frei" });
  assert(h.send({ op: "take", id: "T4" }).packet);
});
test("S4 – fresh adapter, changed working tree", () => {
  const h = setup();
  const out = h.send({ op: "resume", id: "T2" });
  assert.match(out.response ?? "", /Rückfragen/);
  assert.match(out.markdown ?? "", /K1@1/);
  writeFileSync(join(h.store.path("Demo"), "local.txt"), "neu");
  assert.throws(() => h.send({ op: "resume", id: "T2" }), /Basis geändert/);
});
test("S5 – changed context and failure", () => {
  const h = setup();
  const i = graph(h.state).get("S2");
  assert.match(
    analyst.receive(selection(i, "Andere Antwort"))[0].fields.title ?? "",
    /Andere Antwort/,
  );
  assert.throws(() => h.send({ op: "suggest", id: i.id, answer: "Test", fail: true }), /Modell/);
  h.change(i.id, { title: "Entwurf" });
});
test("S6 – observe requests", () => {
  for (const [value, expected] of [
    ["", 0],
    ["   ", 0],
    ["test@example.org", 1],
  ] as const) {
    let calls = 0;
    const hint = submit(value, () => calls++);
    assert.equal(calls, expected);
    assert.equal(Boolean(hint), !expected);
  }
});
test("S7 – late evidence and historical approvals", () => {
  const h = setup();
  h.send({ op: "save", parent: "S1", kind: "Kriterium", fields: rule });
  h.send({ op: "save", parent: "K2", kind: "Test", fields: testCase });
  h.send({ op: "approve", id: "S1", role: "Product Owner" });
  h.send({ op: "approve", id: "K2" });
  h.send({ op: "note", id: "K2", role: "QA", answer: "Manuell" });
  assert(!graph(h.state).proven(graph(h.state).get("K2")));
  h.send({ op: "run", id: "P1", role: "QA" });
  h.send({ op: "approve", id: "T2", role: "Entwicklung" });
  const folder = h.store.folder("Demo");
  const file = readdirSync(folder).find((f) => f.includes("Testlauf"));
  assert(file);
  const run = h.state.events.find((e) => e.type === "Testlauf");
  assert(run);
  const g0 = graph(h.state);
  assert.equal(g0.current({ ...run, data: "unbekannt" }), false);
  assert.equal(g0.current({ ...run, criterion: "K1@1" }), false);
  assert.equal(g0.current({ ...run, code: "unbekannt" }), false);
  h.change("K2", { title: "Optional" });
  copyFileSync(join(folder, file), join(folder, "late.md"));
  const s = h.store.read("Demo"),
    g = graph(s);
  assert.equal(s.events.filter((e) => e.type === "Testlauf" && !g.current(e)).length, 2);
  assert(!g.proven(g.get("K2")));
  assert(!g.approved(g.get("K2")));
  assert(!g.approved(g.get("T2")));
  assert(g.approved(g.get("S1")));
  assert.doesNotThrow(() => h.send({ op: "open" }));
});
