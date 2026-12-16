import { z } from "zod";
import { artifact, check, decide, event, fields, graph, kinds, prefix, ref, roles } from "./domain";
import { execute } from "./example";
import { handoff, successor, readable, selection, analyst } from "./adapters";
import type { Store } from "./store";

const request = z.strictObject({
  project: z.string(),
  op: z.enum(["open", "init", "save", "approve", "run", "note", "take", "resume", "suggest"]),
  version: z.string().optional(),
  id: z.string().default(""),
  parent: z.string().optional(),
  kind: z.enum(kinds).optional(),
  role: z.enum(roles),
  fields: fields.optional(),
  answer: z.string().max(2000).optional(),
  fail: z.boolean().optional(),
});
export type Request = z.input<typeof request>;
export function apply(store: Store, input: unknown) {
  const r = request.parse(input);
  const { op, project, id, role, version } = r;
  if (op === "init") return { state: store.init(project) };
  if (op === "open") return { state: store.read(project) };
  check(version, "Revision fehlt");
  if (op === "take" || op === "resume" || op === "suggest") {
    const s = store.read(project);
    check(s.version === version, "Basis geändert – vor der Übernahme neu laden.");
    const g = graph(s);
    const i = g.get(id);
    if (op === "suggest") {
      check(role === "BA" && r.answer?.trim(), "Bitte als BA antworten.");
      if (r.fail)
        throw Error("Modell nicht erreichbar. Eingaben bleiben erhalten. Erneut versuchen.");
      return { suggestions: analyst.receive(selection(i, r.answer ?? "")) };
    }
    check(i.kind === "Task", "Task erforderlich");
    check(!g.blockers(i).length, "Voraussetzungen offen");
    const packet = handoff(s, i);
    return {
      packet,
      markdown: readable(packet),
      response: op === "resume" ? successor.receive(packet) : undefined,
    };
  }
  let selected = id;
  const state = store.write(project, version, (s) => {
    const g = graph(s);
    if (op === "save") {
      check(
        role === "BA" || (role === "Entwicklung" && r.kind === "Task"),
        "Als BA bearbeiten oder als Entwicklung einen Task ändern.",
      );
      check(r.fields && r.kind, "Felder fehlen");
      const old = id ? g.get(id) : undefined;
      check(
        !old || (old.kind === r.kind && old.parent === r.parent),
        "Typ und Elternbezug sind stabil",
      );
      selected =
        id ||
        prefix[kinds.indexOf(r.kind)] +
          (1 +
            s.items.reduce(
              (max, i) => (i.kind === r.kind ? Math.max(max, Number(i.id.slice(1))) : max),
              0,
            ));
      return artifact.parse({
        ...r.fields,
        id: selected,
        kind: r.kind,
        parent: r.parent,
        rev: (old?.rev ?? 0) + 1,
      });
    }
    const i = g.get(id);
    if (op === "approve") return decide(s, i, role);
    check(role === "QA", "Bitte zur QA wechseln.");
    const common = { role, target: id, basis: g.basis(i), at: new Date().toISOString() };
    if (op === "note") {
      check(r.answer?.trim(), "Beobachtung fehlt");
      return event.parse({ ...common, type: "Befund", note: r.answer });
    }
    check(i.kind === "Test" && i.parent, "Test auswählen");
    const c = g.get(i.parent);
    check(g.approved(c), "BA-Freigabe fehlt");
    return event.parse({
      ...common,
      type: "Testlauf",
      code: s.code,
      data: i.data,
      criterion: ref(c),
      ...execute(c, i),
    });
  });
  return { state, selected };
}
