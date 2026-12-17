import { provide } from "./infrastructure/provider";
import { model } from "./application/text";
import { graph, check } from "./domain";
import { projectContext } from "./application/context";
import { runAgent, type Capability } from "./application/runtime";
import type { Adapter } from "./application/context";
import { local, manual } from "./application/verification";
import { junit } from "./infrastructure/junit";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { Store as Disk } from "./infrastructure/store";
import { demo, execute } from "./demo/example";
import { analyst, successor } from "./demo/models";
import { dispatch, type Repository } from "./application";
export type { Request } from "./application";
export class Store extends Disk {
  constructor(root: string) {
    super(
      root,
      createHash("sha256")
        .update(readFileSync(new URL("./demo/example.ts", import.meta.url)))
        .digest("hex"),
      demo,
      {
        "src/example.ts": createHash("sha256")
          .update(readFileSync(new URL("./demo/example.ts", import.meta.url)))
          .digest("hex"),
      },
    );
  }
}
export const apply = (store: Repository, input: unknown) =>
  dispatch(
    {
      suggest: analyst.receive,
      resume: successor.receive,
      verification: { local: local(execute), manual, junit },
    },
    store,
    input,
  );

export async function perform(store: Repository, input: unknown, signal: AbortSignal) {
  async function invoke<I, O>(adapter: Adapter<I, O>, capability: Capability, context: I) {
    const result = await runAgent(
      {
        model: { id: "deterministic-v1", provider: "demo", capabilities: [capability] },
        invoke: async (value: I) => adapter.receive(value),
      },
      {
        id: crypto.randomUUID(),
        agent: {
          id: adapter.recipient,
          role: {
            name: capability === "refinement" ? "Analyse" : "Übergabe",
            allowed: [capability],
          },
        },
        purpose: adapter.purpose,
        capability,
        input: context,
        environment: { mode: "local", network: false, processes: false },
      },
      signal,
    );
    if (result.state !== "completed") throw Error(result.reason);
    return result.output;
  }
  const result = dispatch(
    {
      suggest: async (context) => {
        const r = input as import("./application").Request;
        let output: ReturnType<typeof analyst.receive>;
        if (r.provider === "anthropic") {
          check(r.model === model && r.consent, "Modell wählen und Vorschau bestätigen");
          const consent = r.consent;
          const job = await runAgent(
            {
              model: { id: model, provider: "anthropic", capabilities: ["refinement"] },
              invoke: (v: typeof context, signal) => provide(v, consent, signal),
            },
            {
              id: crypto.randomUUID(),
              purpose: analyst.purpose,
              agent: { id: "analyst", role: { name: "Analyse", allowed: ["refinement"] } },
              capability: "refinement",
              input: context,
              environment: { mode: "broker", network: false, processes: false },
            },
            signal,
          );
          if (job.state !== "completed") throw Error(job.reason);
          output = job.output;
        } else output = await invoke(analyst, "refinement", context);
        if (context.context)
          ensureFresh(store, (input as { project: string }).project, context.id, context.context);
        return output;
      },
      resume: (packet) => invoke(successor, "handoff", packet),
      verification: { local: local(execute), manual, junit },
    },
    store,
    input,
  );
  const suggestions = await result.suggestions;
  const response = await result.response;
  if (result.packet && response)
    ensureFresh(
      store,
      (input as { project: string }).project,
      result.packet.Task.id,
      result.packet.Kontext,
    );
  return { ...result, suggestions, response };
}
export function ensureFresh(
  store: Repository,
  project: string,
  id: string,
  original: ReturnType<typeof projectContext>,
) {
  const s = store.read(project);
  check(
    JSON.stringify(original) === JSON.stringify(projectContext(s, graph(s).get(id), original.role)),
    "Vorschlag veraltet · Quellen geändert. Neu laden und erneut prüfen.",
  );
}
