import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { check } from "../domain";
import { envelope, model } from "../application/text";
import type { Suggestion, selection } from "../application/context";
const binary = fileURLToPath(
  new URL(
    `../../node_modules/deno/deno${process.platform === "win32" ? ".exe" : ""}`,
    import.meta.url,
  ),
);
const worker = fileURLToPath(new URL("./isolated.mjs", import.meta.url));
export function isolate(
  mode: "request" | "reply",
  value: unknown,
  signal: AbortSignal,
  exe = binary,
) {
  return new Promise<string>((resolve, reject) => {
    const child = execFile(
      exe,
      [
        "run",
        "--no-config",
        "--no-npm",
        "--no-remote",
        "--no-prompt",
        "--v8-flags=--max-old-space-size=48",
        ...["read", "write", "net", "run", "env", "ffi", "sys", "import"].map((k) => `--deny-${k}`),
        worker,
        exe,
      ],
      {
        windowsHide: true,
        env: {
          DENO_NO_UPDATE_CHECK: "1",
          SystemRoot: process.env.SystemRoot,
          TEMP: process.env.TEMP,
          LOCALAPPDATA: process.env.LOCALAPPDATA,
        },
        signal,
        timeout: 4000,
        maxBuffer: 65536,
      },
      (err, out) =>
        err
          ? reject(
              Error(
                mode === "request"
                  ? "Isolation nicht nachgewiesen · Versand gesperrt"
                  : "Antwort ungültig",
              ),
            )
          : resolve(out.trim()),
    );
    child.stdin?.on("error", () => {}).end(JSON.stringify({ mode, value }));
  });
}
const field = z.string().trim().min(1).max(2000);
const schema = z.strictObject({
  rule: field,
  example: field,
  negative: field,
  before: field,
  action: field,
  result: field,
});
const endpoint = "https://api.anthropic.com/v1/messages";
let active = false;
export async function provide(
  input: ReturnType<typeof selection>,
  consent: string,
  abort: AbortSignal,
  fixture?: { url: string; timeout?: number },
): Promise<Suggestion[]> {
  const url = fixture?.url ?? endpoint;
  if (fixture) check(/^http:\/\/127\.0\.0\.1:\d+\/$/.test(url), "Ziel gesperrt");
  const key = fixture ? "synthetic" : process.env.ANTHROPIC_API_KEY;
  check(
    key && (fixture || process.env.AIH_EXTERNAL === model),
    "Extern gesperrt · Serverfreigabe fehlt",
  );
  const payload = envelope(input);
  const raw = JSON.stringify(payload);
  check(raw === consent, "Vorschau geändert · erneute Zustimmung erforderlich");
  check(!active && Buffer.byteLength(raw) <= 32000, "Auftragslimit erreicht");
  check(
    !/secret|confidential|vertraulich|private.key|password|passwort|bearer |sk-|api[_ -]?key|\.env\b|token\s*[:=]/i.test(
      raw,
    ) &&
      (fixture || !raw.includes(key)),
    "Vertrauliche Markierung · kein Versand",
  );
  const signal = AbortSignal.any([abort, AbortSignal.timeout(fixture?.timeout ?? 20000)]);
  active = true;
  try {
    const body = await isolate("request", payload, signal);
    check(body === raw, "Isolation fehlgeschlagen");
    signal.throwIfAborted();
    const res = await fetch(url, {
      method: "POST",
      redirect: "error",
      signal,
      headers: {
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body,
    });
    if (!res.ok || !res.body) {
      await res.body?.cancel();
      throw Error("Anbieterfehler");
    }
    const reader = res.body.getReader();
    const chunks: Buffer[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 48000) {
        await reader.cancel();
        throw Error("Antwortlimit");
      }
      chunks.push(Buffer.from(value));
    }
    const a = schema.parse(
      JSON.parse(await isolate("reply", Buffer.concat(chunks).toString(), signal)),
    );
    signal.throwIfAborted();
    return [
      {
        kind: "Kriterium",
        fields: {
          title: a.rule,
          example: a.example,
          negative: a.negative,
          method: "Ergebnis beobachten",
        },
      },
      {
        kind: "Test",
        fields: { title: a.rule, before: a.before, action: a.action, result: a.result },
      },
    ];
  } catch (e) {
    throw Error(
      signal.aborted
        ? "Abbruch oder Zeitlimit"
        : e instanceof Error && e.message.startsWith("Isolation")
          ? "Isolation fehlt · Versand gesperrt"
          : "Modellantwort fehlt oder ist ungültig",
    );
  } finally {
    active = false;
  }
}
