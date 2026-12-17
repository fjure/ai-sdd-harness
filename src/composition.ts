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
      suggest: (context) => invoke(analyst, "refinement", context),
      resume: (packet) => invoke(successor, "handoff", packet),
      verification: { local: local(execute), manual, junit },
    },
    store,
    input,
  );
  return { ...result, suggestions: await result.suggestions, response: await result.response };
}
