import { useState } from "react";
import { fields, ref, graph, type Item, type State } from "../domain";
import { patterns } from "../demo/models";
export function Questions({
  i,
  pattern,
  setPattern,
  s,
  save,
  busy,
  notes,
  write,
  scope,
}: {
  i: Item;
  pattern: string;
  setPattern: (p: string) => void;
  s: State;
  save: (f: ReturnType<typeof fields.parse>) => Promise<boolean>;
  busy: boolean;
  notes: Record<string, string>;
  write: (v: Record<string, string>) => void;
  scope: string;
}) {
  const g = graph(s);
  const conflict = g.conflicts(i).length > 0;
  const [edit, select] = useState("");
  const answers = i.answers ?? [];
  const sources = [...g.chain(i).slice(0, -1), ...i.links.map(g.get)];
  const known = sources.flatMap(
    (item) => item.answers?.map((a) => ({ ...a, origin: ref(item) })) ?? [],
  );
  const questions = patterns[pattern];
  const open = questions.filter((q) => ![...answers, ...known].some((a) => a.question === q));
  const question = edit || open[0];
  const previous = answers.find((a) => a.question === question);
  const key = `${scope}/clarify/${question}`;
  const value = notes[key] ?? previous?.value ?? "";
  const reason = notes[`${key}/why`] ?? previous?.reason ?? "";
  return (
    <div className="clarify">
      <label>
        Was möchten wir klären?
        <select
          value={pattern}
          onChange={(e) => {
            setPattern(e.target.value);
            select("");
          }}
        >
          {Object.keys(patterns).map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </label>
      {questions.length > 0 && (
        <>
          <small>
            {questions.length - open.length} von {questions.length} beantwortet
          </small>
          <progress max={questions.length} value={questions.length - open.length} />
        </>
      )}
      {known
        .filter((a) => questions.includes(a.question))
        .map((a) => (
          <p key={a.origin + a.question}>
            {a.origin} · {a.question} {a.value}{" "}
            <button type="button" onClick={() => select(a.question)}>
              Abweichung erfassen
            </button>
          </p>
        ))}
      {answers.map((a) => (
        <button type="button" className="row" key={a.question} onClick={() => select(a.question)}>
          ✓ {a.value} · ändern
        </button>
      ))}
      {question ? (
        <>
          <h3>{question}</h3>
          <label>
            Festlegung
            <textarea
              maxLength={700}
              value={value}
              onChange={(e) => write({ ...notes, [key]: e.target.value })}
            />
          </label>
          <label>
            Begründung
            <input
              maxLength={500}
              value={reason}
              onChange={(e) => write({ ...notes, [`${key}/why`]: e.target.value })}
            />
          </label>
          <button
            type="button"
            className="primary wide"
            disabled={busy || !value.trim() || !reason.trim()}
            onClick={async () => {
              const data = Object.fromEntries(
                Object.keys(fields.shape).map((k) => [k, i[k as keyof Item]]),
              );
              const updated = answers
                .filter((a) => a.question !== question)
                .concat({ question, value, reason });
              if (
                await save(
                  fields.parse({
                    ...data,
                    answers: questions
                      .map((q) => updated.find((a) => a.question === q))
                      .filter(Boolean)
                      .concat(updated.filter((a) => !questions.includes(a.question))),
                  }),
                )
              ) {
                select("");
                const next = { ...notes };
                delete next[key];
                delete next[`${key}/why`];
                write(next);
              }
            }}
          >
            Antwort bestätigen
          </button>
        </>
      ) : conflict ? (
        <p className="old">Zuerst den Widerspruch mit der bestehenden Regel klären.</p>
      ) : (
        answers.length > 0 && <p className="ok">Jetzt Entwürfe erstellen und einzeln prüfen.</p>
      )}
    </div>
  );
}
