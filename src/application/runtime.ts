export type Capability = "refinement" | "handoff";
export type AgentRole = { name: string; allowed: readonly Capability[] };
export type Agent = { id: string; role: AgentRole };
export type Model = {
  id: string;
  provider: "demo" | "anthropic";
  capabilities: readonly Capability[];
};
export type Environment = { mode: "local" | "broker"; network: false; processes: false };
export type Job<I> = {
  id: string;
  agent: Agent;
  purpose: string;
  capability: Capability;
  input: I;
  environment: Environment;
};
export interface ModelAdapter<I, O> {
  model: Model;
  invoke(input: I, signal: AbortSignal): Promise<O>;
}
export type Outcome<O> = { job: string } & (
  | { state: "completed"; output: O }
  | { state: "failed" | "cancelled" | "denied"; reason: string }
);
export async function runAgent<I, O>(
  adapter: ModelAdapter<I, O>,
  job: Job<I>,
  signal: AbortSignal,
): Promise<Outcome<O>> {
  const { environment, capability, agent, id } = job;
  const cancelled = { job: id, state: "cancelled" as const, reason: "Auftrag abgebrochen" };
  if (signal.aborted) return cancelled;
  if (
    (environment.mode === "broker"
      ? adapter.model.provider !== "anthropic" || capability !== "refinement"
      : environment.mode !== "local" || adapter.model.provider !== "demo") ||
    environment.network !== false ||
    environment.processes !== false ||
    !agent.role.allowed.includes(capability) ||
    !adapter.model.capabilities.includes(capability)
  )
    return { job: id, state: "denied", reason: "Umgebung oder Fähigkeit nicht zugelassen" };
  let stop = () => {};
  const abort = new Promise<typeof cancelled>((resolve) => {
    stop = () => resolve(cancelled);
    signal.addEventListener("abort", stop, { once: true });
  });
  try {
    const work = adapter
      .invoke(job.input, signal)
      .then((output) => ({ job: id, state: "completed" as const, output }));
    return await Promise.race([abort, work]);
  } catch (e) {
    return signal.aborted
      ? cancelled
      : { job: id, state: "failed", reason: e instanceof Error ? e.message : "Modellfehler" };
  } finally {
    signal.removeEventListener("abort", stop);
  }
}
