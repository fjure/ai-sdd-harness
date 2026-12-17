import { useState } from "react";
import type { Draft } from "./Editor";
export function Inspect({ parent, modify }: { parent?: string; modify: (d: Draft) => void }) {
  const [project, set] = useState("");
  const [path, choose] = useState("");
  const [error, warn] = useState("");
  const [report, show] = useState<{
    commit: string;
    path: string;
    flows: { symbol: string; line: number; steps: string[] }[];
  }>();
  return (
    <details className="inspect">
      <summary>Bestehenden Code verstehen</summary>
      <p>
        Eine Datei im letzten Commit lesen. Das Git-Projekt muss im Arbeitsbereich liegen. Auch ohne
        AIH-Daten möglich.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          warn("");
          show(undefined);
          try {
            const res = await fetch("/inspect", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ project, path }),
            });
            const data = await res.json();
            if (!res.ok) throw Error(data.error);
            show(data);
          } catch (e) {
            warn(e instanceof Error ? e.message : "Quelle prüfen");
          }
        }}
      >
        <label>
          Projektordner
          <input
            required
            value={project}
            onChange={(e) => {
              set(e.target.value);
              show(undefined);
            }}
          />
        </label>
        <label>
          TypeScript-Datei
          <input
            required
            value={path}
            placeholder="src/ablauf.ts"
            onChange={(e) => {
              choose(e.target.value);
              show(undefined);
            }}
          />
        </label>
        <button type="submit">Datei erklären</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {report && (
        <>
          <p>
            Statische Hinweise · keine Laufzeitbeobachtung. Bis zu 30 Funktionen und je 15 Schritte.
          </p>
          {!report.flows.length && <p>Keine benannte Funktion im Ausschnitt gefunden.</p>}
          {report.flows.map((f) => {
            const source = `${project} · ${report.commit} · ${report.path}:${f.line} · ${f.symbol}`;
            return (
              <article key={source}>
                <h3>{f.symbol}</h3>
                <small>{source}</small>
                <ol>
                  {f.steps.map((v, n) => (
                    <li key={v + n}>{v}</li>
                  ))}
                </ol>
                {parent ? (
                  <button
                    type="button"
                    onClick={() =>
                      modify({
                        kind: "Kriterium",
                        parent,
                        source,
                        initial: {
                          title: `${f.symbol} fachlich prüfen`,
                          question: `${source} · ${f.steps.join(" ")}`,
                          method: "Annahme im Betrieb prüfen",
                        },
                      })
                    }
                  >
                    Als Entwurf für {parent} prüfen
                  </button>
                ) : (
                  <p>Für einen Entwurf eine Story auswählen.</p>
                )}
              </article>
            );
          })}
        </>
      )}
    </details>
  );
}
