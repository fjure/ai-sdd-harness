import { useState } from "react";
import { model, envelope } from "../application/text";
import { Sparkles, ArrowRight } from "lucide-react";
import { analyst, promptFor } from "../demo/models";
import { selection, type Suggestion } from "../application/context";
import type { Item } from "../domain";
import type { Draft } from "./Editor";
import type { Request, apply } from "../composition";
export function Assistant({
  i,
  s,
  scope,
  criteria,
  notes,
  write,
  fail,
  toggle,
  busy,
  ideas,
  propose,
  modify,
  send,
}: {
  i: Item;
  s: import("../domain").State;
  scope: string;
  criteria: Item[];
  notes: Record<string, string>;
  write: (v: Record<string, string>) => void;
  fail: boolean;
  toggle: (v: boolean) => void;
  busy: boolean;
  ideas: Record<string, Suggestion[]>;
  propose: (v: Record<string, Suggestion[]>) => void;
  modify: (v: Draft) => void;
  send: (input: Omit<Request, "project" | "role">) => Promise<ReturnType<typeof apply> | undefined>;
}) {
  const key = scope;
  const answer = notes[key] ?? "";
  const [external, choose] = useState(false);
  const [consent, confirm] = useState("");
  const data = selection(i, answer, s);
  const payload = envelope(data);
  const raw = JSON.stringify(payload);
  const suggestions = ideas[key] ?? [];
  const target = notes[`${key}/criterion`] || criteria.at(-1)?.id;
  const { question, hint } = promptFor(i);
  return (
    <section className="assistant">
      <div className="aihead">
        <Sparkles /> Refinement-Assistent
      </div>
      <label>
        Modell
        <select
          value={external ? "external" : "demo"}
          onChange={(e) => {
            choose(e.target.value === "external");
            confirm("");
          }}
        >
          <option value="demo">{analyst.recipient} · nur lokal</option>
          <option value="external">Anthropic · {model} · extern</option>
        </select>
      </label>
      <h3>{question}</h3>
      <textarea
        aria-label="Antwort"
        placeholder="Regel formulieren …"
        value={answer}
        onChange={(e) => write({ ...notes, [key]: e.target.value })}
      />
      {hint && (
        <button type="button" className="chip" onClick={() => write({ ...notes, [key]: hint })}>
          {hint}
        </button>
      )}
      {external ? (
        <article>
          <b>Extern an Anthropic · {model}</b>
          <p>{analyst.purpose} · einmalige kostenpflichtige Anfrage</p>
          <pre>{JSON.stringify(payload, null, 2)}</pre>
          <label>
            <input
              type="checkbox"
              checked={raw === consent}
              onChange={(e) => confirm(e.target.checked ? raw : "")}
            />{" "}
            Diese Daten und Kosten freigeben
          </label>
        </article>
      ) : (
        <details>
          <summary>Kontextvorschau</summary>
          {analyst.recipient} · {analyst.purpose}
          <pre>{JSON.stringify(selection(i, answer, s), null, 2)}</pre>
          <label>
            <input type="checkbox" checked={fail} onChange={(e) => toggle(e.target.checked)} />{" "}
            Modellfehler simulieren
          </label>
        </details>
      )}
      <button
        type="button"
        className="primary wide"
        disabled={busy || !answer.trim() || (external && raw !== consent)}
        onClick={async () => {
          confirm("");
          const out = await send({
            op: "suggest",
            id: i.id,
            answer,
            fail: !external && fail,
            ...(external ? { provider: "anthropic", model, consent } : {}),
          });
          if (out?.suggestions) propose({ ...ideas, [key]: out.suggestions });
        }}
      >
        {external ? "An Anthropic senden" : "Vorschläge erstellen"} <ArrowRight />
      </button>
      {suggestions.map((a) => (
        <article key={a.kind}>
          <small>Annahme · {a.kind}</small>
          <h4>{a.fields.title}</h4>
          {Object.values(a.fields)
            .slice(1)
            .map((v) => (
              <p key={String(v)}>{v}</p>
            ))}
          <button
            type="button"
            disabled={a.kind === "Test" && !criteria.length}
            onClick={() =>
              modify({
                kind: a.kind,
                parent: a.kind === "Test" ? target : i.id,
                source: key,
                initial: a.fields,
              })
            }
          >
            Prüfen & übernehmen
          </button>
          <button
            type="button"
            onClick={() => propose({ ...ideas, [key]: suggestions.filter((v) => v !== a) })}
          >
            Verwerfen
          </button>
          {a.kind === "Test" && (
            <p>
              {criteria.length ? (
                <label>
                  Verknüpft mit{" "}
                  <select
                    value={target}
                    onChange={(e) => write({ ...notes, [`${key}/criterion`]: e.target.value })}
                  >
                    {criteria.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.id} · {c.title}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                "Zuerst Kriterium übernehmen"
              )}
            </p>
          )}
        </article>
      ))}
    </section>
  );
}
