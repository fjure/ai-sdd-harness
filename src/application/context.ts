import { type Item, type State, graph, ref } from "../domain";
export interface Adapter<I, O> {
  recipient: string;
  purpose: string;
  receive(input: I): O;
}
export type Suggestion = { kind: "Kriterium" | "Test"; fields: Partial<Item> };
export function selection(item: Item, answer: string) {
  const { id, rev, title, text, scope, exclude } = item;
  return { id, rev, title, text, scope, exclude, answer };
}
export function handoff(s: State, task: Item) {
  const g = graph(s);
  const chain = g.chain(task);
  const criteria = g.criteria(task);
  const items = [
    ...chain,
    ...criteria,
    ...criteria.flatMap((c) => g.children(c)),
    ...task.requires.map(g.get),
  ];
  const events = s.events
    .filter((e) => items.some((i) => i.id === e.target))
    .map((e) => ({ ...e, current: g.current(e) }));
  const previous = s.history.filter((i) => items.some((a) => a.id === i.id && a.rev !== i.rev));
  return {
    Basis: { Commit: s.head, Arbeitsstand: s.code, Projekt: s.version },
    Ziel: chain[0],
    Task: task,
    Anforderungen: chain.slice(1, -1),
    Kriterien: criteria,
    Tests: items.filter((i) => i.kind === "Test"),
    Entscheidungen: events,
    Historie: previous,
    Änderungen: s.changes,
    Voraussetzungen: task.requires.map(g.get),
    Blocker: g.blockers(task),
    Querverweise: items.flatMap((i) => i.links.map(g.get)),
    Fragen: items.map((i) => i.question).filter(Boolean),
    Prüfschritt: task.next || "Fehlt",
    Lücken: [
      ...g.missing(task),
      ...(!criteria.length ? ["Keine Kriterien"] : []),
      ...(!task.next ? ["Prüfschritt fehlt"] : []),
      ...(!task.code ? ["Codebezug fehlt"] : []),
      ...(!events.length ? ["Keine Entscheidungen"] : []),
      ...(!items.some((i) => i.question) ? ["Keine Fragen erfasst"] : []),
      ...criteria.filter((c) => !g.children(c).length).map((c) => `${ref(c)} ohne Test`),
    ],
  };
}
export type Packet = ReturnType<typeof handoff>;
export function readable(p: Packet) {
  function format(v: unknown): string {
    if (Array.isArray(v)) return v.map(format).join("\n") || "Keine Angaben";
    if (v && typeof v === "object") {
      if ("id" in v) {
        const i = v as Item;
        return [
          ref(i),
          i.title,
          i.text,
          i.code,
          i.before,
          i.action,
          i.result,
          i.example,
          i.negative,
          i.method,
          i.scope,
          i.exclude,
          i.benefit,
          i.owner,
          i.data,
        ]
          .filter(Boolean)
          .join(" · ");
      }
      return Object.entries(v)
        .map(([k, x]) => `${k} → ${format(x)}`)
        .join("\n");
    }
    return String(v);
  }
  return Object.entries(p)
    .map(([k, v]) => `## ${k}\n${format(v)}`)
    .join("\n\n");
}
