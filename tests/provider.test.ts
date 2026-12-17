import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { isolate, provide } from "../src/infrastructure/provider";
import { selection } from "../src/application/context";
import { envelope } from "../src/application/text";
import { demo } from "../src/demo/example";
const sample = selection(demo[0], "synthetische Antwort");
const consent = JSON.stringify(envelope(sample));
test("C – isolierter Textauftrag, ausschließlich lokaler Testserver", async () => {
  let calls = 0;
  let reply = JSON.stringify({
    stop_reason: "end_turn",
    content: [
      {
        type: "text",
        text: JSON.stringify({
          rule: "Regel",
          example: "Ja",
          negative: "Nein",
          before: "Start",
          action: "Prüfen",
          result: "OK",
        }),
      },
    ],
  });
  let delay = 0;
  const app = createServer(async (req, res) => {
    calls++;
    let text = "";
    for await (const part of req) text += part;
    assert.equal(text, consent);
    assert.equal(req.headers["x-api-key"], "synthetic");
    setTimeout(() => res.end(reply), delay);
  });
  app.listen(0, "127.0.0.1");
  await new Promise((resolve) => app.once("listening", resolve));
  try {
    const a = app.address();
    assert(a && typeof a !== "string");
    const url = `http://127.0.0.1:${a.port}/`;
    const ctrl = new AbortController();
    const run = (timeout?: number) => provide(sample, consent, ctrl.signal, { url, timeout });
    await assert.rejects(isolate("request", {}, ctrl.signal, "missing-deno-binary"), /Isolation/);
    await assert.rejects(
      provide(sample, consent, ctrl.signal, { url: "https://invalid.example" }),
      /Ziel/,
    );
    const secret = { ...sample, answer: "SECRET_TEST" };
    await assert.rejects(
      provide(secret, JSON.stringify(envelope(secret)), ctrl.signal, { url }),
      /Markierung/,
    );
    await assert.rejects(provide(sample, "alt", ctrl.signal, { url }), /Vorschau/);
    assert.equal(calls, 0);
    assert.equal((await run()).length, 2);
    const original = reply;
    for (reply of ["invalid", original.replace("example", "unknown")])
      await assert.rejects(run(), /ungültig/);
    reply = original;
    delay = 1800;
    await assert.rejects(run(900), /Zeitlimit/);
    const abort = run();
    setTimeout(() => ctrl.abort(), 300);
    await assert.rejects(abort, /Abbruch/);
    assert.equal(calls, 5);
  } finally {
    app.close();
  }
});
test("C – optionaler Live-Test", {
  skip: process.env.AIH_LIVE !== "synthetic-approved",
}, async () => {
  assert.equal((await provide(sample, consent, new AbortController().signal)).length, 2);
});
