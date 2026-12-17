import { type Item, type State, graph, ref } from "../domain";
export interface Adapter<I, O> {
  recipient: string;
  purpose: string;
  receive(input: I): O;
}
export type Suggestion = {
  author?: string;
  kind: "Kriterium" | "Test" | "Task" | "Story";
  fields: Partial<Item>;
};
export function selection(item: Item, answer: string, s?: State, guided = !!item.answers?.length) {
  const { id, rev, title, text, scope, exclude } = item;
  const g = s && graph(s);
  const answers = item.answers?.slice() ?? [];
  if (g)
    for (const source of [...g.chain(item), ...item.links.map(g.get)]) {
      for (const a of source.answers ?? [])
        if (!answers.some((v) => v.question === a.question)) answers.push(a);
    }
  return {
    id,
    rev,
    title,
    text,
    scope,
    exclude,
    answer,
    answers: item.kind === "Story" && guided ? answers : undefined,
    context: s ? projectContext(s, item, "BA") : undefined,
  };
}
export function handoff(s: State, task: Item) {
  const g = graph(s);
  const chain = g.chain(task);
  const criteria = g.criteria(task);
  const items = [
    ...chain,
    ...criteria,
    ...criteria.flatMap((c) => g.binding(c)),
    ...task.requires.map(g.get),
  ];
  const events = s.events
    .filter((e) => items.some((i) => i.id === e.target))
    .map((e) => ({ ...e, current: g.current(e) }));
  const previous = s.history.filter((i) => items.some((a) => a.id === i.id && a.rev !== i.rev));
  return {
    Kontext: projectContext(s, task, "Entwicklung"),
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
    Antworten: chain.flatMap(
      (i) => i.answers?.map((a) => `${ref(i)} · ${a.question} ${a.value} · ${a.reason}`) ?? [],
    ),
    Konflikte: chain.flatMap((i) =>
      g
        .conflicts(i)
        .map((c) => `${ref(i)} ↔ ${ref(c.source)} · ${c.answer.value} / ${c.other.value}`),
    ),
    Fragen: items.map((i) => i.question).filter(Boolean),
    Prüfschritt: task.next || "Fehlt",
    Lücken: [
      ...g.missing(task),
      ...(!criteria.length ? ["Keine Kriterien"] : []),
      ...(!task.next ? ["Prüfschritt fehlt"] : []),
      ...(!task.code ? ["Codebezug fehlt"] : []),
      ...(!events.length ? ["Keine Entscheidungen"] : []),
      ...(!items.some((i) => i.question) ? ["Keine Fragen erfasst"] : []),
      ...criteria.filter((c) => !g.binding(c).length).map((c) => `${ref(c)} ohne Test`),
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

export function projectContext(s: State, focus: Item, role: "BA" | "Entwicklung", budget = 12000) {
  const g = graph(s);
  const reasons = new Map<Item, string>();
  function include(i: Item, why: string) {
    if (reasons.has(i) || i.draft) return;
    reasons.set(i, why);
    for (const id of i.requires) include(g.get(id), "Harte Voraussetzung");
  }
  include(focus, "Arbeitsauftrag");
  for (const i of g.chain(focus)) include(i, "Ziel und Umfang");
  for (const c of g.criteria(focus)) {
    include(c, "Prüfregel");
    for (const t of g.binding(c)) include(t, "Verbindlicher Test");
  }
  if (focus.kind === "Story") for (const t of g.children(focus, "Task")) include(t, "Umsetzung");
  for (const i of [...reasons.keys()])
    for (const id of i.links) include(g.get(id), "Verknüpfte Regel");
  const entries: { origin: string; why: string; kind: string; content: string }[] = [];
  const gaps: string[] = [],
    omitted: string[] = [];
  let remaining = budget;
  function add(origin: string, why: string, kind: string, content: string) {
    const row = { origin, why, kind, content };
    const size = JSON.stringify(row).length + 1;
    if (size > remaining) {
      omitted.push(origin);
      return;
    }
    entries.push(row);
    remaining -= size;
  }
  for (const [i, why] of reasons) {
    const origin = ref(i);
    if (!i.title.trim()) gaps.push(`${origin} · Titel fehlt`);
    if (i.kind === "Task" && !i.next) gaps.push(`${origin} · Prüfschritt fehlt`);
    if (["Task", "Test"].includes(i.kind) && !s.inputs[i.id])
      gaps.push(`${origin} · Quelle ungeklärt`);
    if (i.kind === "Kriterium" && !g.binding(i).length) gaps.push(`${origin} · Test fehlt`);
    if (i.question) add(origin, "Offene Frage", "Annahme", i.question);
    if (i === focus && i.next) add(origin, "Nächster Schritt", "Prüfschritt", i.next);
    if (i.answers?.length)
      for (const c of g.conflicts(i))
        gaps.push(`${origin} ↔ ${ref(c.source)} · ${c.answer.question}`);
    const data = [
      i.title,
      i.text,
      i.benefit,
      i.scope,
      i.exclude,
      i.example,
      i.negative,
      i.method,
      i.before,
      i.action,
      i.result,
      i.data,
      role === "Entwicklung" ? i.code : "",
    ].filter(Boolean);
    add(
      origin,
      why,
      g.approved(i)
        ? "Bestätigte Vorgabe"
        : i.proposedBy
          ? "KI-Vorschlag · Entwurf"
          : "Arbeitsfassung",
      data.join(" · "),
    );
    for (const a of i.answers ?? [])
      add(origin, a.question, "BA-Antwort", `${a.value} · ${a.reason}`);
    if (i.code)
      add(
        origin,
        "Quellenstand",
        "Dateibezug",
        [i.code, i.testFiles, i.dataFiles, s.inputs[i.id]].filter(Boolean).join(" · "),
      );
    for (const e of s.events.filter((e) => e.target === i.id && g.current(e))) {
      add(
        `${origin} · ${e.at}`,
        e.role,
        e.type === "Freigabe" ? "Entscheidung" : "Beobachtung",
        e.type === "Freigabe" ? e.note : (e.result ?? e.type),
      );
    }
  }
  if (!g.criteria(focus).length) gaps.push("Kriterien fehlen");
  return { role, entries, gaps, omitted, budget };
}
