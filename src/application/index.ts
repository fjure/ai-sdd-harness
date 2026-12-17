import type { VerificationAdapter } from "./verification";
import { z } from "zod";
import {
  artifact,
  check,
  decide,
  event,
  fields,
  graph,
  kinds,
  prefix,
  ref,
  roles,
} from "../domain";
import { handoff, readable, selection, type Suggestion, type Packet } from "./context";
import type { State, Entry, Item } from "../domain";
export interface Repository {
  init(name: string): State;
  read(name: string): State;
  write(name: string, version: string, make: (s: State) => Item | Entry, refresh?: boolean): State;
}
export interface Services<A = Suggestion[], B = string> {
  suggest(input: ReturnType<typeof selection>): A;
  resume(packet: Packet["Kontext"]): B;
  verification: Record<"local" | "manual" | "junit", VerificationAdapter>;
}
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
  method: z.enum(["local", "manual", "junit"]).default("local"),
  verdict: z.enum(["Passed", "Failed", "Skipped"]).optional(),
  report: z.string().max(200000).optional(),
  reviewed: z.array(z.string()).optional(),
  provider: z.enum(["demo", "anthropic"]).default("demo"),
  model: z.string().optional(),
  consent: z.string().max(32000).optional(),
  guided: z.boolean().optional(),
  generated: z.boolean().optional(),
  fail: z.boolean().optional(),
});
export type Request = z.input<typeof request>;
export function dispatch<A, B>(services: Services<A, B>, store: Repository, input: unknown) {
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
      check(!g.conflicts(i).length, "Widersprüche vor dem Vorschlag klären");
      if (r.fail)
        throw Error("Modell nicht erreichbar. Eingaben bleiben erhalten. Erneut versuchen.");
      return { suggestions: services.suggest(selection(i, r.answer ?? "", s, r.guided)) };
    }
    check(i.kind === "Task", "Task erforderlich");
    const reasons = g.blockers(i);
    check(!reasons.length, ["Voraussetzungen offen", ...reasons.map((b) => b.reason)].join(" · "));
    const packet = handoff(s, i);
    return {
      packet,
      markdown: readable(packet),
      response: op === "resume" ? services.resume(packet.Kontext) : undefined,
    };
  }
  let selected = id;
  const state = store.write(
    project,
    version,
    (s) => {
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
      if (op === "approve") return decide(s, i, role, r.reviewed);
      check(role === "QA", "Bitte zur QA wechseln.");
      const common = { role, target: id, basis: g.basis(i), at: new Date().toISOString() };
      if (op === "note") {
        check(r.answer?.trim(), "Beobachtung fehlt");
        return event.parse({ ...common, type: "Befund", note: r.answer });
      }
      check(i.kind === "Test" && i.parent, "Test auswählen");
      check(!i.draft, "Test ist ausgegrenzt");
      check(s.inputs[i.id], "Auswirkung unbekannt – Code und Daten prüfen");
      const c = g.get(i.parent);
      check(g.approved(c), "BA-Freigabe fehlt");
      const outcome = services.verification[r.method].verify({
        ...r,
        test: i,
        criterion: c,
        basis: common.basis,
      });
      return event.parse({
        ...common,
        type: "Testlauf",
        code: s.inputs[i.id],
        data: i.data,
        criterion: ref(c),
        source: r.method,
        runId: crypto.randomUUID(),
        executedAt: r.method === "junit" ? undefined : common.at,
        ...outcome,
        method: r.method,
        passed: outcome.result === "Passed",
      });
    },
    op !== "save" || !!r.generated,
  );
  return { state, selected };
}
