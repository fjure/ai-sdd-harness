import { test } from "node:test";
import assert from "node:assert/strict";
import { runAgent, type Job, type ModelAdapter } from "../src/application/runtime";
test("A1 – Fähigkeiten, Fehler und laufenden Auftrag abbrechen", async () => {
  const controller = new AbortController();
  const job: Job<string> = {
    id: "j",
    purpose: "Vorschlag",
    input: "Beispiel",
    capability: "refinement",
    environment: { mode: "local", network: false, processes: false },
    agent: { id: "a", role: { name: "Analyse", allowed: ["refinement"] } },
  };
  let calls = 0;
  const adapter: ModelAdapter<string, string> = {
    model: { provider: "demo", id: "m", capabilities: ["refinement"] },
    invoke: async (v) => {
      calls++;
      return v;
    },
  };
  const run = () => runAgent(adapter, job, controller.signal);
  assert.equal(
    (await runAgent(adapter, { ...job, capability: "handoff" }, controller.signal)).state,
    "denied",
  );
  assert.equal(calls, 0);
  assert.deepEqual(await run(), { job: "j", state: "completed", output: "Beispiel" });
  adapter.invoke = async () => {
    throw Error("Störung");
  };
  assert.equal((await run()).state, "failed");
  adapter.invoke = () => new Promise(() => {});
  const result = run();
  controller.abort();
  assert.equal((await result).state, "cancelled");
  assert.equal((await run()).state, "cancelled");
});

test("C2 – externer Adapter erhält keine Übergabe", async () => {
  let called = false;
  const out = await runAgent(
    {
      model: { id: "other", provider: "external", capabilities: ["handoff"] },
      invoke: async () => {
        called = true;
      },
    },
    {
      id: "job",
      purpose: "Negativprobe",
      agent: { id: "test", role: { name: "test", allowed: ["handoff"] } },
      capability: "handoff",
      environment: { mode: "broker", network: false, processes: false },
      input: "synthetisch",
    },
    new AbortController().signal,
  );
  assert.equal(out.state, "denied");
  assert(!called);
});
