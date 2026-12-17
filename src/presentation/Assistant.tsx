import { Questions } from "./Questions";
import { graph } from "../domain";
import { useState } from "react";
import { model, envelope } from "../application/text";
import { Sparkles, ArrowRight } from "lucide-react";
import { analyst, promptFor, patterns, patternFor } from "../demo/models";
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
  const [choice, choosePattern] = useState("");
  const pattern = choice || patternFor(i);
  const guided = !!patterns[pattern].length;
  const answer = guided ? "Bestätigte Antworten verwenden" : (notes[key] ?? "");
  const [external, choose] = useState(false);
  const [consent, confirm] = useState("");
  const data = selection(i, answer, s, guided);
  const incomplete =
    guided && patterns[pattern].some((q) => !data.answers?.some((a) => a.question === q));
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
          aria-label="Modell"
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
      <Questions
        pattern={pattern}
        setPattern={choosePattern}
        key={scope + i.rev}
        {...{ i, s, notes, scope, write, busy }}
        save={async (fields) => {
          const out = await send({ op: "save", kind: i.kind, id: i.id, parent: i.parent, fields });
          if (out?.state) propose({ ...ideas, [key]: [] });
          return !!out?.state;
        }}
      />
      {!guided && (
        <>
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
        </>
      )}
      {external ? (
        <article>
          <b>Extern an Anthropic · {model}</b>
          <p>{analyst.purpose} · einmalige kostenpflichtige Anfrage</p>
          <p>{payload.system}</p>
          <p>Ihre Antwort · {answer}</p>
          {data.context?.entries.map((e, n) => (
            <p key={e.origin + n}>
              <b>
                {e.origin} · {e.why}
              </b>
              <br />
              {e.kind} · {e.content}
            </p>
          ))}
          <p>{data.context?.gaps.join(" · ")}</p>
          {!!data.context?.omitted.length && <p>Gekürzt · {data.context.omitted.join(", ")}</p>}
          <details>
            <summary>Exakter Versandinhalt</summary>
            <pre>{JSON.stringify(payload, null, 2)}</pre>
          </details>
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
          {data.context?.entries.map((e, n) => (
            <p key={e.origin + n}>
              <b>
                {e.origin} · {e.why}
              </b>
              <br />
              {e.kind} · {e.content}
            </p>
          ))}
          <p>{data.context?.gaps.join(" · ")}</p>
          {!!data.context?.omitted.length && <p>Gekürzt · {data.context.omitted.join(", ")}</p>}
          <details>
            <summary>Alle Eingaben</summary>
            <pre>{JSON.stringify(data, null, 2)}</pre>
          </details>
          <label>
            <input type="checkbox" checked={fail} onChange={(e) => toggle(e.target.checked)} />{" "}
            Modellfehler simulieren
          </label>
        </details>
      )}
      <button
        type="button"
        className="primary wide"
        disabled={
          incomplete ||
          busy ||
          !!graph(s).conflicts(i).length ||
          !answer.trim() ||
          (external && raw !== consent)
        }
        onClick={async () => {
          confirm("");
          const out = await send({
            op: "suggest",
            guided,
            id: i.id,
            answer,
            fail: !external && fail,
            ...(external ? { provider: "anthropic", model, consent } : {}),
          });
          if (out?.suggestions)
            propose({
              ...ideas,
              [key]: out.suggestions.map((a) => ({
                ...a,
                author: external ? model : analyst.recipient,
              })),
            });
        }}
      >
        {external ? "An Anthropic senden" : "Vorschläge erstellen"} <ArrowRight />
      </button>
      {suggestions.map((a, n) => (
        <article key={a.kind + n}>
          <small>Annahme · {a.kind}</small>
          <h4>{a.fields.title}</h4>
          {Object.values(a.fields)
            .slice(1)
            .map((v, n) => (
              <p key={String(v) + n}>{String(v)}</p>
            ))}
          <button
            type="button"
            disabled={a.kind === "Test" && !criteria.length}
            onClick={() =>
              modify({
                kind: a.kind,
                parent: a.kind === "Test" ? target : a.kind === "Story" ? i.parent : i.id,
                id: a.kind === "Story" ? i.id : undefined,
                source: `${key}/${a.kind}/${n}`,
                proposal: a,
                initial: {
                  ...(a.kind === "Story" ? i : {}),
                  ...a.fields,
                  proposedBy: a.author ?? analyst.recipient,
                },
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
