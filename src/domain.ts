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
  function basis(i: Item) {
    let context = chain(i);
    if (i.kind === "Task")
      context = context.concat(
        criteria(i).flatMap((c) => [c, ...children(c)]),
        i.requires.map(get),
      );
    if (i.kind === "Kriterium") context = context.concat(children(i));
    return [
      ...context.map(ref),
      ...context.map((a) => s.hashes[a.id]),
      ...(["Task", "Test"].includes(i.kind) ? [s.code] : []),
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
        e.basis.endsWith(` · ${e.code}`) &&
        e.basis.split(" · ").includes(e.criterion) &&
        e.criterion.startsWith(`${t.parent}@`) &&
        s.history.some(
          (a) => a.id === t.id && e.basis.split(" · ").includes(ref(a)) && a.data === e.data,
        ),
    );
  }
  const current = (e: Entry) => associated(e) && basis(get(e.target)) === e.basis;
  const approved = (i: Item) =>
    s.events.some((e) => e.type === "Freigabe" && e.target === i.id && current(e));
  function proven(i: Item) {
    const tests = children(i, "Test");
    return (
      tests.length > 0 &&
      tests.every(
        (t) =>
          s.events.findLast((e) => e.type === "Testlauf" && e.target === t.id && current(e))
            ?.passed,
      )
    );
  }
  function blockers(i: Item) {
    const visited = new Set<string>();
    function cycle(node: Item, path: string[]): string {
      if (path.includes(node.id)) return `Kreis ${[...path, node.id].join(" → ")}`;
      if (visited.has(node.id)) return "";
      visited.add(node.id);
      for (const dep of node.requires) {
        const reason = cycle(get(dep), [...path, node.id]);
        if (reason) return reason;
      }
      return "";
    }
    return i.requires
      .map(get)
      .map((dep) => {
        visited.clear();
        return {
          dep,
          reason: cycle(dep, [i.id]) || (!approved(dep) ? "Technische Freigabe fehlt" : ""),
        };
      })
      .filter((x) => x.reason);
  }
  function missing(i: Item): string[] {
    const issues: string[] = [];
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
      if (!children(i).some((t) => [t.before, t.action, t.result].every((v) => v.trim())))
        issues.push("Vollständiger Testentwurf fehlt");
    }
    if (i.kind === "Task") {
      if (blockers(i).length) issues.push("Voraussetzungen offen");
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
    associated,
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
export function decide(s: State, i: Item, role: Role) {
  const g = graph(s);
  check(approver[i.kind] === role, "Keine Berechtigung für diese Freigabe");
  const errors = g.missing(i);
  check(!errors.length, errors.join(", "));
  check(!g.approved(i), "Bereits freigegeben");
  return event.parse({
    type: "Freigabe",
    target: i.id,
    basis: g.basis(i),
    role,
    note: i.title,
    at: new Date().toISOString(),
  });
}
