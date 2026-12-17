import { z } from "zod";
export const kinds = ["Ziel", "Epic", "Story", "Task", "Kriterium", "Test"] as const;
export const roles = ["BA", "Product Owner", "Entwicklung", "QA", "Agent"] as const;
export type Role = (typeof roles)[number];
export type Kind = (typeof kinds)[number];
const id = z.string().regex(/^[GESTKP][1-9]\d*$/);
const str = z.string().max(12000);
export const fields = z.strictObject({
  title: str,
  text: str.default(""),
  benefit: str.default(""),
  scope: str.default(""),
  exclude: str.default(""),
  owner: str.default(""),
  example: str.default(""),
  negative: str.default(""),
  method: str.default(""),
  proposedBy: str.optional(),
  answers: z
    .array(
      z.strictObject({
        question: z.string().trim().min(1).max(300),
        value: z.string().trim().min(1).max(700),
        reason: z.string().trim().min(1).max(500),
      }),
    )
    .max(12)
    .optional(),
  draft: z.boolean().optional(),
  testFiles: str.optional(),
  dataFiles: str.optional(),
  environment: str.optional(),
  code: str.default(""),
  question: str.default(""),
  next: str.default(""),
  before: str.default(""),
  action: str.default(""),
  result: str.default(""),
  data: str.default(""),
  requires: z.array(id).default([]),
  links: z.array(id).default([]),
});
export const artifact = z.strictObject({
  id,
  kind: z.enum(kinds),
  parent: id.optional(),
  rev: z.int().positive(),
  ...fields.shape,
});
export type Item = z.infer<typeof artifact>;
export const event = z.strictObject({
  type: z.enum(["Freigabe", "Befund", "Testlauf"]),
  target: id,
  role: z.enum(roles),
  basis: str,
  at: z.iso.datetime(),
  note: str,
  method: z.enum(["local", "manual", "junit"]).optional(),
  result: z.enum(["Passed", "Failed", "Skipped", "Unknown"]).optional(),
  source: str.optional(),
  runId: str.optional(),
  sequence: z.int().nonnegative().optional(),
  executedAt: str.optional(),
  digest: str.optional(),
  passed: z.boolean().optional(),
  code: str.optional(),
  data: str.optional(),
  criterion: str.optional(),
});
export type Entry = z.infer<typeof event>;
export type State = {
  items: Item[];
  history: Item[];
  events: Entry[];
  code: string;
  head: string;
  changes: string;
  version: string;
  inputs: Record<string, string>;
  hashes: Record<string, string>;
};
export const parents = {
  Ziel: null,
  Epic: "Ziel",
  Story: "Epic",
  Task: "Story",
  Kriterium: "Story Epic",
  Test: "Kriterium",
};
export const prefix = ["G", "E", "S", "T", "K", "P"];
export const ref = (i: Item) => `${i.id}@${i.rev}`;
export const approver: Partial<Record<Kind, Role>> = {
  Epic: "Product Owner",
  Story: "Product Owner",
  Kriterium: "BA",
  Task: "Entwicklung",
};
export function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw Error(reason);
}
export function graph(s: State) {
  const map = new Map(s.items.map((i) => [i.id, i]));
  const groups = new Map<string, Item[]>();
  for (const i of s.items) {
    const key = i.parent ?? "";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)?.push(i);
  }
  function get(id: string) {
    const item = map.get(id);
    check(item, `Unbekannte Referenz ${id}`);
    return item;
  }
  const children = (item: Item, kind?: Kind) =>
    (groups.get(item.id) ?? []).filter((i) => !kind || i.kind === kind);
  function chain(i: Item): Item[] {
    return i.parent ? [...chain(get(i.parent)), i] : [i];
  }
  function criteria(i: Item) {
    return chain(i).flatMap((a) => children(a, "Kriterium"));
  }
  const binding = (c: Item) => children(c, "Test").filter((t) => !t.draft);
  function conflicts(i: Item) {
    const rules = [...new Set([...chain(i), ...i.links.map(get), ...criteria(i)])];
    return (i.answers ?? []).flatMap((a) =>
      rules
        .filter((r) => r !== i)
        .flatMap((r) =>
          (r.answers ?? [])
            .filter(
              (b) => a.question === b.question && a.value.toLowerCase() !== b.value.toLowerCase(),
            )
            .map((b) => ({ source: r, other: b, answer: a })),
        ),
    );
  }
  function basis(i: Item) {
    let context = chain(i);
    if (i.kind === "Task")
      context = context.concat(
        criteria(i).flatMap((c) => [c, ...binding(c)]),
        i.requires.map(get),
      );
    if (i.kind === "Kriterium") context = context.concat(binding(i));
    return [
      ...context.map(ref),
      ...context.map((a) => s.hashes[a.id]),
      ...(i.kind === "Task"
        ? context.filter((a) => a.kind === "Test").map((t) => s.inputs[t.id] ?? "Unknown")
        : []),
      ...(["Task", "Test"].includes(i.kind) ? [s.inputs[i.id] ?? "Unknown"] : []),
    ].join(" · ");
  }
  function associated(e: Entry) {
    if (e.type !== "Testlauf") return true;
    const t = get(e.target);
    return Boolean(
      t.parent &&
        e.code &&
        e.data &&
        e.criterion &&
        e.passed !== undefined &&
        (!e.result || e.passed === (e.result === "Passed")) &&
        e.basis.endsWith(` · ${e.code}`) &&
        e.basis.split(" · ").includes(e.criterion) &&
        e.criterion.startsWith(`${t.parent}@`) &&
        s.history.some(
          (a) => a.id === t.id && e.basis.split(" · ").includes(ref(a)) && a.data === e.data,
        ),
    );
  }
  const matches = (e: Entry) => associated(e) && basis(get(e.target)) === e.basis;
  function current(e: Entry): boolean {
    if (e.type === "Testlauf")
      return !!s.inputs[e.target] && matches(e) && resolution(get(e.target)).runs.includes(e);
    if (
      e.type === "Freigabe" &&
      get(e.target).kind === "Kriterium" &&
      missing(get(e.target)).length
    )
      return false;
    if (!matches(e)) return false;
    if (e.type === "Freigabe" && conflicts(get(e.target)).length) return false;
    const i = get(e.target);
    return e.type !== "Freigabe" || i.kind !== "Task" || !missing(i).length;
  }
  const approved = (i: Item) =>
    s.events.some((e) => e.type === "Freigabe" && e.target === i.id && current(e));
  function resolution(t: Item) {
    const all = s.events.filter((e) => e.type === "Testlauf" && e.target === t.id);
    const valid = all.filter(matches);
    const empty = (status: "Unknown" | "Stale" | "NotExecuted", reason: string) => ({
      status,
      reason,
      runs: [] as Entry[],
    });
    if (t.draft) return empty("NotExecuted", "Ausgegrenzter Entwurf");
    if (!all.length) return empty("NotExecuted", "Noch kein Lauf");
    if (!s.inputs[t.id]) return empty("Unknown", "Quellen fehlen");
    if (!valid.length)
      return empty(all.some(associated) ? "Stale" : "Unknown", "Keine passende Basis");
    const imports = valid.filter((e) => e.method === "junit");
    const verdict = (e: Entry) => e.result ?? (e.passed ? "Passed" : "Failed");
    const local = valid.findLast((e) => e.method !== "junit");
    const heads = imports.filter(
      (e) =>
        !imports.some(
          (x) =>
            x.source === e.source &&
            e.sequence !== undefined &&
            x.sequence !== undefined &&
            x.sequence > e.sequence,
        ),
    );
    if (
      imports.some(
        (e) =>
          e.runId &&
          imports.some(
            (x) =>
              x.source === e.source &&
              x.runId === e.runId &&
              (verdict(x) !== verdict(e) || x.sequence !== e.sequence),
          ),
      ) ||
      new Set(heads.map(verdict)).size > 1
    )
      return empty("Unknown", "Widersprüchliche Läufe ohne eindeutige Quellreihenfolge");
    if (!heads.length && local)
      return { status: verdict(local), runs: [local], reason: "Letzte lokal beobachtete Prüfung" };
    if (local && verdict(local) !== "Passed" && verdict(heads[0]) === "Passed")
      return empty("Unknown", "Lokale Prüfung und Import widersprechen sich");
    return {
      status: verdict(heads[0]),
      runs: heads,
      reason: heads.every((e) => e.sequence !== undefined)
        ? "Höchste Sequenz je Quelle · Importzeit ohne Einfluss"
        : "Keine abweichende Importbewertung · Reihenfolge unbelegt",
    };
  }
  const status = (t: Item) => resolution(t).status;
  function proven(i: Item) {
    const tests = binding(i);
    return tests.length > 0 && tests.every((t) => status(t) === "Passed");
  }
  function blockers(i: Item) {
    const done = new Set<string>();
    const path = [i.id];
    function visit(node: Item): string {
      if (path.includes(node.id)) return `Kreis ${[...path, node.id].join(" → ")}`;
      if (done.has(node.id)) return "";
      path.push(node.id);
      for (const id of node.requires) {
        const reason = visit(get(id));
        if (reason) return reason;
      }
      const issue = missing(node, false)[0];
      if (
        !s.events.some((e) => e.type === "Freigabe" && e.target === node.id && matches(e)) ||
        issue
      )
        return [path.join(" → "), issue || "Technische Freigabe fehlt"].join(" · ");
      path.pop();
      done.add(node.id);
      return "";
    }
    return i.requires
      .map(get)
      .map((dep) => {
        path.length = 1;
        const reason = visit(dep);
        return { dep, reason, path: [...path] };
      })
      .filter((x) => x.reason);
  }
  function missing(i: Item, dependencies = true): string[] {
    const issues: string[] = [];
    for (const c of conflicts(i))
      issues.push(`Widerspruch mit ${ref(c.source)} · ${c.answer.question}`);
    if (!i.title.trim()) issues.push("Titel fehlt");
    if (
      ["Epic", "Story"].includes(i.kind) &&
      [i.text, i.scope, i.exclude, i.benefit, i.owner, get(i.parent ?? "").title].some(
        (v) => !v.trim(),
      )
    )
      issues.push("Ziel, Nutzen, Umfang, Ausschlüsse oder Verantwortung fehlen");
    if (i.kind === "Kriterium") {
      if (!approved(get(i.parent ?? ""))) issues.push("Anforderung beim Product Owner offen");
      if (!i.example.trim() || !i.negative.trim() || !i.method.trim())
        issues.push("Beispiel, Gegenbeispiel oder Prüfmethode fehlt");
      if (!binding(i).length) issues.push("Mindestens ein verbindlicher Test erforderlich");
      for (const t of binding(i)) {
        const gaps = [t.title, t.before, t.action, t.result, t.data, t.code].flatMap((v, n) =>
          v.trim()
            ? []
            : [
                ["Titel", "Vorbedingung", "Handlung", "Ergebnis", "Testdatenstand", "Quellbezug"][
                  n
                ],
              ],
        );
        if (gaps.length) issues.push(`${t.id} ergänzen · ${gaps.join(", ")}`);
      }
    }
    if (i.kind === "Task") {
      if (!s.inputs[i.id]) issues.push("Auswirkung unbekannt – Codebezug prüfen");
      if (dependencies) for (const b of blockers(i)) issues.push(b.reason);
      const story = get(i.parent ?? "");
      if (!approved(story)) issues.push("Story beim Product Owner offen");
      if (!children(story, "Kriterium").length) issues.push("Story ohne Kriterien");
      for (const c of children(story, "Kriterium")) {
        if (!approved(c)) issues.push(`${c.id} ohne BA-Freigabe`);
        if (!proven(c)) issues.push(`${c.id} ohne aktuellen Testlauf`);
      }
    }
    return issues;
  }
  return {
    conflicts,
    binding,
    resolution,
    associated,
    status,
    get,
    children,
    chain,
    criteria,
    basis,
    current,
    approved,
    proven,
    blockers,
    missing,
  };
}
export function validate(s: State) {
  const g = graph(s);
  for (const i of s.items) {
    check(!i.draft || i.kind === "Test", "Nur Tests ausgrenzen");
    check(
      !i.answers ||
        (["Story", "Epic"].includes(i.kind) &&
          new Set(i.answers.map((a) => a.question)).size === i.answers.length),
      "Antworten eindeutig an Anforderungen binden",
    );
    check(i.id.startsWith(prefix[kinds.indexOf(i.kind)]), "ID passt nicht zum Typ");
    check(
      i.parent ? parents[i.kind]?.split(" ").includes(g.get(i.parent).kind) : i.kind === "Ziel",
      "Ungültiger Elternbezug",
    );
    for (const d of i.requires)
      check(i.kind === "Task" && g.get(d).kind === "Task", "Nur Tasks sind Voraussetzungen");
    i.links.forEach(g.get);
  }
  for (const e of s.events) {
    const target = g.get(e.target);
    if (e.type === "Freigabe") check(e.role === approver[target.kind], "Ungültige Freigabe");
    if (e.type === "Testlauf")
      check(target.kind === "Test" && e.role === "QA", "Testzuordnung fehlt");
    if (e.type === "Befund") check(e.role === "QA", "QA erforderlich");
  }
}
export function decide(s: State, i: Item, role: Role, reviewed?: string[]) {
  const g = graph(s);
  check(approver[i.kind] === role, "Keine Berechtigung für diese Freigabe");
  if (i.kind === "Kriterium" && i.rev > 1) {
    const expected = g.binding(i).map(ref).sort();
    check(
      reviewed && JSON.stringify([...reviewed].sort()) === JSON.stringify(expected),
      "Aktuelle Testfassungen ausdrücklich neu zuordnen",
    );
  }
  const errors = g.missing(i);
  check(!errors.length, errors.join(", "));
  check(!g.approved(i), "Bereits freigegeben");
  return event.parse({
    type: "Freigabe",
    target: i.id,
    basis: g.basis(i),
    role,
    note:
      i.kind === "Kriterium" && i.rev > 1
        ? [i.title, "Zuordnung", ...g.binding(i).map(ref)].join(" · ")
        : i.title,
    at: new Date().toISOString(),
  });
}
