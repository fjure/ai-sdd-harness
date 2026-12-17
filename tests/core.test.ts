import { renameSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, mkdtempSync, writeFileSync, readdirSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { apply, type Request } from "../src/composition";
import { graph, fields, type Item } from "../src/domain";
import { rule, testCase, submit } from "../src/demo/example";
import { analyst } from "../src/demo/models";
import { selection } from "../src/application/context";
import { Store } from "../src/composition";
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

function verified() {
  const h = setup();
  h.send({ op: "save", parent: "S1", kind: "Kriterium", fields: rule });
  h.send({ op: "save", parent: "K2", kind: "Test", fields: testCase });
  h.send({ op: "approve", id: "S1", role: "Product Owner" });
  h.send({ op: "approve", id: "K2" });
  h.send({ op: "run", id: "P1", role: "QA" });
  return h;
}
test("D1 – T4 prüft den vollständigen Pfad, T5 bleibt frei", () => {
  const h = verified();
  h.change("T2", { requires: ["T1"] });
  h.change("T3", { requires: ["T2"] });
  h.change("T4", { requires: ["T3"] });
  h.send({ op: "save", parent: "S2", kind: "Task", fields: { title: "Frei" } });
  const approve = (id: string) => h.send({ op: "approve", role: "Entwicklung", id });
  for (const id of ["T1", "T2", "T3"]) approve(id);
  assert(h.send({ op: "take", id: "T4" }).packet);
  h.change("T1", { title: "Änderung" });
  const g = graph(h.state);
  assert(!g.approved(g.get("T3")));
  assert(h.state.events.some((e) => e.target === "T3" && !g.current(e)));
  for (const op of ["take", "resume"] as const)
    assert.throws(() => h.send({ op, id: "T4" }), /T4 → T3 → T2 → T1/);
  assert(h.send({ op: "take", id: "T5" }).packet);
  approve("T1");
  assert.throws(() => h.send({ op: "take", id: "T4" }), /T4 → T3 → T2/);
  approve("T2");
  assert(h.send({ op: "take", id: "T4" }).packet);
});

test("F07 – lokale Zuordnung und unbekannte Auswirkungen", () => {
  const h = verified();
  const file = (path: string) => join(h.store.path("Demo"), path);
  const proof = () => {
    h.send({ op: "open" });
    const g = graph(h.state);
    return g.proven(g.get("K2"));
  };
  writeFileSync(file("README.md"), "unabhängig");
  assert(proof());
  for (const path of ["check.ts", "data.json"]) writeFileSync(file(path), "a");
  assert(proof());
  h.change("P1", { testFiles: "check.ts", dataFiles: "data.json", environment: "pilot" });
  h.send({ op: "approve", id: "K2" });
  h.send({ op: "run", id: "P1", role: "QA" });
  assert(proof());
  for (const path of ["check.ts", "data.json"]) {
    writeFileSync(file(path), "b");
    assert(!proof());
    writeFileSync(file(path), "a");
    assert(proof());
  }
  h.change("P1", { code: "missing.ts" });
  assert(!proof());
  assert(!h.state.inputs.P1);
  assert.equal(h.state.events.filter((e) => e.type === "Testlauf").length, 2);
});

test("V1 – JUnit bindet den Lauf vor Ausführung, manuelle Neubewertung", () => {
  const h = verified();
  const status = () => {
    const g = graph(h.state);
    return g.status(g.get("P1"));
  };
  const basis = graph(h.state).basis(graph(h.state).get("P1"));
  let seq = 0;
  const report = (body: string) =>
    `<testsuite><testcase aih-source="CI" aih-sequence="${++seq}" aih-run="r${seq}" name="P1" aih-basis="${basis}">${body}</testcase></testsuite>`;
  const run = (xml: string) =>
    h.send({ op: "run", id: "P1", role: "QA", method: "junit", report: xml });
  h.send({ op: "approve", role: "Entwicklung", id: "T1" });
  for (const [body, want] of [
    ["<failure/>", "Failed"],
    ["<error/>", "Unknown"],
    ["<skipped/>", "Skipped"],
    ["", "Passed"],
  ]) {
    run(report(body));
    assert.equal(status(), want);
    if (want !== "Passed") assert(!graph(h.state).approved(graph(h.state).get("T1")));
  }
  h.change("K2", { title: "Rückmeldung geändert" });
  assert.equal(status(), "Stale");
  assert.throws(() => h.send({ op: "approve", id: "K2" }), /neu zuordnen/);
  h.send({ op: "approve", id: "K2", reviewed: ["P1@1"] });
  assert.throws(() => run(report("")), /Ausführungsbasis/);
  assert.throws(() => run("<testsuite><testcase name='P1'/></testsuite>"), /Ausführungsbasis/);
  assert.throws(() => h.send({ op: "run", id: "P1", role: "QA" }), /Ungeklärt/);
  h.send({
    op: "run",
    id: "P1",
    role: "QA",
    method: "manual",
    verdict: "Passed",
    answer: "Neu beobachtet",
  });
  assert.equal(status(), "Passed");
  h.send({ op: "save", kind: "Test", parent: "K2", fields: { title: "Weiterer Fall" } });
  assert.equal(graph(h.state).status(graph(h.state).get("P2")), "NotExecuted");
});

test("I1 – Einzelimport, Wiederaufbau und externe Änderung", () => {
  const h = setup();
  h.change("S1", { title: "Indiziert" });
  const index = h.store.index("Demo");
  assert.equal(index.parsed, 1);
  assert.equal(index.search("Indiziert")[0].id, "S1");
  assert(index.neighbors("E1").some((i) => i.id === "S1"));
  h.store.close();
  const path = join(h.store.path("Demo"), ".git", "aih-index.sqlite");
  const backup = join(h.store.path("Demo"), ".git", "previous.sqlite");
  renameSync(path, backup);
  assert.deepEqual(h.store.read("Demo"), h.state);
  assert.equal(h.store.index("Demo").parsed, h.state.history.length);
  h.store.read("Demo");
  assert.equal(h.store.index("Demo").parsed, 0);
});

test("V2 – unabhängiger Prüffall mit expliziter Quelle und Neuzuordnung", () => {
  const h = setup();
  const file = join(h.store.path("Demo"), "preis.txt");
  writeFileSync(file, "10");
  h.send({ op: "open" });
  h.send({
    op: "save",
    kind: "Kriterium",
    parent: "S2",
    fields: { title: "Preis sichtbar", example: "10", negative: "leer", method: "Sichtprüfung" },
  });
  h.send({
    op: "save",
    kind: "Test",
    parent: "K2",
    fields: {
      title: "Preis",
      before: "Artikel",
      action: "Öffnen",
      result: "10",
      code: "preis.txt",
      data: "Laden-1",
    },
  });
  h.send({ op: "approve", role: "Product Owner", id: "S2" });
  h.send({ op: "approve", id: "K2" });
  const verify = () =>
    h.send({
      op: "run",
      id: "P1",
      role: "QA",
      method: "manual",
      verdict: "Passed",
      answer: "10 sichtbar",
    });
  verify();
  writeFileSync(file, "11");
  h.send({ op: "open" });
  const status = () => graph(h.state).status(graph(h.state).get("P1"));
  assert.equal(status(), "Stale");
  h.change("K2", { example: "11" });
  h.change("P1", { result: "11" });
  assert.throws(() => h.send({ op: "approve", id: "K2", reviewed: ["P1@1"] }), /neu zuordnen/);
  h.send({ op: "approve", id: "K2", reviewed: ["P1@2"] });
  assert.equal(status(), "Stale");
  h.send({
    op: "run",
    id: "P1",
    role: "QA",
    method: "manual",
    verdict: "Passed",
    answer: "11 sichtbar",
  });
  assert.equal(status(), "Passed");
});

test("I2 – direkte Fremdbearbeitung vor dem Watch-Ereignis", () => {
  const h = setup();
  const file = join(h.store.folder("Demo"), "S1-r1.md");
  writeFileSync(file, readFileSync(file, "utf8").replace("Als antragstellende", "Als externe"));
  assert.throws(() => h.change("S1", { title: "Alter Entwurf" }), /Stand geändert/);
  h.send({ op: "open" });
  assert.match(graph(h.state).get("S1").text, /Als externe/);
  assert.equal(graph(h.state).get("S1").rev, 1);
});

function importCase(h: ReturnType<typeof setup>, attributes = "", body = "") {
  const g = graph(h.state);
  const xml = `<testcase name="P1" aih-basis="${g.basis(g.get("P1"))}" ${attributes}>${body}</testcase>`;
  h.send({
    op: "run",
    id: "P1",
    role: "QA",
    method: "junit",
    report: `<testsuite>${xml}</testsuite>`,
  });
}
test("A1 – verspäteter Erfolg hebt Fehler nicht auf", () => {
  const h = verified();
  h.send({ op: "approve", role: "Entwicklung", id: "T1" });
  const meta = (n: number) =>
    `timestamp="2026-01-0${n}T00:00:00Z" aih-source="ci" aih-sequence="${n}" aih-run="build-${n}"`;
  importCase(h, meta(3), "<failure/>");
  importCase(h, meta(2));
  let g = graph(h.state);
  assert.equal(g.status(g.get("P1")), "Failed");
  assert(!g.approved(g.get("T1")));
  const version = h.state.version;
  importCase(h, meta(2));
  assert.equal(h.state.version, version);
  importCase(h, meta(4));
  g = graph(h.state);
  assert(g.proven(g.get("K2")));
  importCase(h, 'timestamp="2026-01-05T00:00:00Z"', "<failure/>");
  assert.equal(graph(h.state).status(g.get("P1")), "Unknown");
});
test("A2 – unterdrückte und widersprüchliche Läufe", () => {
  for (const a of [
    'status="notrun" result="suppressed"',
    'status="notrun" result="passed"',
    'result="other"',
  ]) {
    const h = verified();
    h.send({ op: "approve", role: "Entwicklung", id: "T1" });
    importCase(h, a);
    const g = graph(h.state);
    assert(!g.approved(g.get("T1")));
    assert(!g.proven(g.get("K2")));
  }
});
test("A3 – verbindlicher Testumfang", () => {
  const h = verified();
  h.send({ op: "save", parent: "K2", kind: "Test", fields: { title: "Leer" } });
  assert.throws(() => h.send({ op: "approve", id: "K2" }), /Vorbedingung/);
  h.change("P2", { draft: true } as Partial<Item>);
  const g = graph(h.state);
  assert(g.proven(g.get("K2")));
  assert(g.approved(g.get("K2")));
  h.change("P1", { draft: true } as Partial<Item>);
  assert.throws(() => h.send({ op: "approve", id: "K2" }), /verbindlich/);
});

test("A4 – eindeutige ID, Altbestand und Wiederaufbau", () => {
  const h = verified();
  for (const body of ["<testcase/>", '<testcase name="P1"/><testcase name="P1"/>'])
    assert.throws(
      () =>
        h.send({
          op: "run",
          id: "P1",
          role: "QA",
          method: "junit",
          report: `<testsuite>${body}</testsuite>`,
        }),
      /Test-ID/,
    );
  const folder = h.store.folder("Demo");
  const file = join(folder, readdirSync(folder).find((f) => f.includes("Testlauf")) ?? "");
  const parts = readFileSync(file, "utf8").split("\n");
  const meta = JSON.parse(parts[1]);
  for (const k of ["source", "runId", "executedAt"]) delete meta[k];
  parts[1] = JSON.stringify(meta);
  writeFileSync(file, parts.join("\n"));
  h.store.close();
  const path = join(h.store.path("Demo"), ".git", "aih-index.sqlite");
  renameSync(path, `${path}.old`);
  h.send({ op: "open" });
  const g = graph(h.state);
  assert(g.proven(g.get("K2")));
  importCase(h);
  assert.equal(h.state.events.filter((e) => e.type === "Testlauf").length, 2);
  importCase(h, "", "<disabled/>");
  assert.equal(graph(h.state).status(g.get("P1")), "Unknown");
});

import { projectContext } from "../src/application/context";
import { ensureFresh } from "../src/composition";
test("B – Quellenwechsel während des Auftrags, Budget und README", () => {
  const h = verified();
  const path = join(h.store.path("Demo"), "source.ts");
  writeFileSync(path, "1");
  h.send({ op: "open" });
  h.change("T1", { code: "source.ts" });
  const story = graph(h.state).get("S1");
  const packet = projectContext(h.state, story, "BA");
  assert(packet.entries.some((e) => e.kind === "Beobachtung"));
  assert(!packet.entries.some((e) => e.origin === "T4@1"));
  assert(projectContext(h.state, story, "BA", 50).omitted.length);
  const finish = () => ensureFresh(h.store, "Demo", "S1", packet);
  writeFileSync(join(h.store.path("Demo"), "README.md"), "unabhängig");
  finish();
  writeFileSync(path, "2");
  assert.throws(finish, /veraltet/);
});

import { patterns, patternFor } from "../src/demo/models";
for (const [title, ...values] of [
  [
    "Kopie der Bestätigung",
    "Nur auf Wunsch senden",
    "Adresse aus dem Profil",
    "Fehlt die Adresse, Hinweis anzeigen",
    "Fehler protokollieren",
  ],
  [
    "Sportplatz stornieren",
    "Bis 24 Stunden vorher",
    "Platzzeit vor Ort",
    "Genau 24 Stunden zulassen",
    "Zu spät ablehnen",
  ],
])
  test(`D – ${title} mit neuer Sitzung`, () => {
    const h = setup();
    h.change("S1", { title, text: title, links: [] });
    const questions = patterns[patternFor(graph(h.state).get("S1"))];
    assert.equal(questions.length, 4);
    const answers = questions.map((question, n) => ({
      question,
      value: values[n],
      reason: "Prüfbeispiel",
    }));
    h.change("S1", { answers });
    h.change("E1", { answers: [{ ...answers[0], value: "Abweichend" }] });
    h.store.close();
    h.send({ op: "open" });
    const g = graph(h.state);
    assert.equal(g.conflicts(g.get("S1"))[0].source.id, "E1");
    assert.throws(() => h.send({ op: "approve", role: "Product Owner", id: "S1" }), /Widerspruch/);
    assert(h.send({ op: "take", id: "T4" }).packet);
    h.change("E1", { answers: [answers[0]] });
    const suggestions = h.send({
      op: "suggest",
      id: "S1",
      answer: "Bestätigte Antworten verwenden",
    }).suggestions;
    assert(suggestions);
    assert.equal(suggestions.length, 6);
    for (const a of suggestions) {
      if (a.kind === "Story") h.change("S1", a.fields);
      else
        h.send({
          op: "save",
          kind: a.kind,
          parent: a.kind === "Test" ? "K2" : "S1",
          fields: { title: "", ...a.fields, code: "src/example.ts", data: "Beispiel" },
        });
    }
    assert.equal(h.state.events.length, 0);
    h.send({ op: "approve", role: "Product Owner", id: "S1" });
    h.send({ op: "approve", id: "K2" });
    h.store.close();
    const fresh = new Store(h.store.root);
    const result = apply(fresh, {
      project: "Demo",
      role: "Entwicklung",
      op: "resume",
      version: fresh.read("Demo").version,
      id: "T5",
    });
    for (const term of [...values, "Product Owner", "BA für K2", "Wo wird", "Prüfen", "Rückfragen"])
      assert(result.response?.includes(term), term);
    fresh.close();
  });

import { perform } from "../src/composition";
test("B2 – tatsächliche Änderung zwischen Start und Modellantwort", async () => {
  const h = setup();
  const file = join(h.store.path("Demo"), "input.ts");
  writeFileSync(file, "1");
  h.send({ op: "open" });
  h.change("T1", { code: "input.ts" });
  const run = () =>
    perform(
      h.store,
      {
        op: "suggest",
        project: "Demo",
        id: "S1",
        answer: "Grenze prüfen",
        role: "BA",
        version: h.state.version,
      },
      new AbortController().signal,
    );
  const first = run();
  writeFileSync(join(h.store.path("Demo"), "README.md"), "unabhängig");
  assert((await first).suggestions);
  h.send({ op: "open" });
  const second = run();
  writeFileSync(file, "2");
  await assert.rejects(second, /veraltet/);
  h.send({ op: "open" });
  const out = h.send({ op: "resume", id: "T2" });
  assert(out.packet?.Änderungen.includes("README"));
  assert(!JSON.stringify(out.packet?.Kontext).includes("README"));
  assert(!out.response?.includes("README"));
});
