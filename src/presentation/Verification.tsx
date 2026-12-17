import type { Item, State, Role, graph } from "../domain";
import type { Request } from "../application";
import { terms } from "./Overview";
export function Verification({
  project,
  s,
  g,
  t,
  role,
  busy,
  send,
  notes,
  write,
  evidence,
}: {
  project: string;
  s: State;
  g: ReturnType<typeof graph>;
  t: Item;
  role: Role;
  busy: boolean;
  send: (input: Omit<Request, "project" | "role">) => Promise<unknown>;
  notes: Record<string, string>;
  write: (v: Record<string, string>) => void;
  evidence: (i: Item) => React.ReactNode;
}) {
  const key = [project, g.basis(t)].join("/");
  return (
    <>
      <p>{g.resolution(t).reason}</p>
      {evidence(t)}
      <small>
        Prüfstatus ·{" "}
        {s.inputs[t.id]
          ? terms[g.status(t)]
          : "Auswirkung unbekannt – Quelldateien und Testdaten prüfen"}
      </small>
      {role === "QA" && (
        <>
          <button
            type="button"
            className="primary"
            disabled={busy}
            onClick={() => send({ op: "run", id: t.id })}
          >
            Test ausführen
          </button>
          <details>
            <summary>Manueller Nachweis oder JUnit-XML</summary>
            <p>
              Die lokale Prüfung startet ausschließlich den eingebauten Demotest. Für JUnit muss der
              Testfall die ID {t.id} und die vor dem Lauf erfasste Basis als Attribut aih-basis
              enthalten.
            </p>
            <pre>{g.basis(t)}</pre>
            <label>
              Beobachtung oder vollständiger XML-Bericht
              <textarea
                value={notes[key + t.id] ?? ""}
                onChange={(e) => write({ ...notes, [key + t.id]: e.target.value })}
              />
            </label>
            {(["Passed", "Failed", "Skipped"] as const).map((v) => (
              <button
                type="button"
                key={v}
                disabled={busy}
                onClick={() =>
                  send({
                    op: "run",
                    method: "manual",
                    verdict: v,
                    id: t.id,
                    answer: notes[key + t.id],
                  })
                }
              >
                Manuell · {terms[v]}
              </button>
            ))}
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                send({ op: "run", method: "junit", report: notes[key + t.id], id: t.id })
              }
            >
              JUnit importieren
            </button>
          </details>
        </>
      )}
    </>
  );
}
