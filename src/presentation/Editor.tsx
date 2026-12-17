import { useState } from "react";
import { X } from "lucide-react";
import { fields, type Kind, type Item, type State } from "../domain";
export const labels = {
  title: "Titel",
  text: "Beschreibung / Ziel",
  benefit: "Nutzen",
  scope: "Umfang",
  exclude: "Ausschlüsse",
  owner: "Verantwortlich",
  example: "Beispiel",
  negative: "Gegenbeispiel",
  method: "Prüfmethode",
  code: "Quelldateien (Pfade mit Komma trennen)",
  testFiles: "Testdateien",
  dataFiles: "Datendateien",
  environment: "Laufzeitprofil",
  question: "Offene Fragen",
  next: "Nächster Prüfschritt",
  before: "Vorbedingung",
  action: "Handlung",
  result: "Erwartetes Ergebnis",
  data: "Testdatenstand",
};
const requirements = [
  "text",
  "benefit",
  "scope",
  "exclude",
  "owner",
  "example",
  "question",
] as const;
const keys = {
  Ziel: ["text", "scope", "owner", "code"],
  Epic: requirements,
  Story: requirements,
  Task: ["text", "scope", "result", "code", "next", "question"],
  Kriterium: ["example", "negative", "method", "question"],
  Test: ["before", "action", "result", "code", "testFiles", "dataFiles", "environment", "data"],
} as const;
export type Draft = {
  kind: Kind;
  parent?: string;
  id?: string;
  initial?: Partial<Item>;
  source?: string;
  proposal?: import("../application/context").Suggestion;
};
export function Editor({
  draft: d,
  s,
  close,
  save,
  error,
  project,
  busy,
}: {
  draft: Draft;
  s: State;
  close: () => void;
  save: (v: ReturnType<typeof fields.parse>, version: string) => Promise<boolean>;
  error: string;
  project: string;
  busy: boolean;
}) {
  const key = JSON.stringify([project, d.kind, d.id, d.parent, d.source]);
  const [cache, set] = useState<{ value: ReturnType<typeof fields.parse>; version: string }>(
    () =>
      JSON.parse(sessionStorage.getItem(key) ?? "null") ?? {
        value: fields.parse(
          Object.fromEntries(
            Object.keys(fields.shape).map((k) => [
              k,
              d.initial?.[k as keyof Item] ?? (k === "title" ? "" : undefined),
            ]),
          ),
        ),
        version: s.version,
      },
  );
  const v = cache.value;
  function update(patch: Partial<typeof v>, version = cache.version) {
    const c = { value: { ...v, ...patch }, version };
    sessionStorage.setItem(key, JSON.stringify(c));
    set(c);
  }
  const current = s.items.find((i) => i.id === d.id);
  return (
    <dialog
      open
      ref={(el) => {
        if (el && !el.matches(":modal")) {
          el.close();
          el.showModal();
        }
      }}
      onCancel={close}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (await save(v, cache.version)) sessionStorage.removeItem(key);
        }}
      >
        <header>
          <h2>
            {d.kind} {d.id ? "bearbeiten" : "anlegen"}
          </h2>
          <button type="button" aria-label="Schließen" onClick={close}>
            <X />
          </button>
        </header>
        {d.source && (
          <p className="ok">
            Vorschlag bearbeiten · Speichern legt einen Entwurf ohne Freigabe an.
          </p>
        )}
        {d.parent && (
          <p>
            Gehört zu {d.parent} · {s.items.find((i) => i.id === d.parent)?.title}
          </p>
        )}
        {(["title", ...keys[d.kind]] as const).map((k) => (
          <label key={k}>
            {labels[k]}
            <textarea
              aria-label={labels[k]}
              rows={k === "title" ? 1 : 2}
              value={v[k] ?? ""}
              onChange={(e) => update({ [k]: e.target.value })}
            />
          </label>
        ))}
        {d.kind === "Test" && (
          <label>
            <input
              type="checkbox"
              checked={!!v.draft}
              onChange={(e) => update({ draft: e.target.checked })}
            />{" "}
            Als Entwurf von Freigabe und Nachweis ausnehmen
          </label>
        )}
        {(["requires", "links"] as const)
          .filter((k) => k === "links" || d.kind === "Task")
          .map((k) => (
            <details key={k}>
              <summary>
                {k === "links" ? "Querverweise" : "Harte Voraussetzungen"} · {v[k].length}
              </summary>
              {s.items
                .filter((i) => i.id !== d.id && (k === "links" || i.kind === "Task"))
                .map((i) => (
                  <label key={i.id}>
                    <input
                      type="checkbox"
                      checked={v[k].includes(i.id)}
                      onChange={(e) =>
                        update({
                          [k]: e.target.checked ? [...v[k], i.id] : v[k].filter((x) => x !== i.id),
                        })
                      }
                    />{" "}
                    {i.id} {i.title}
                  </label>
                ))}
            </details>
          ))}
        {current && (
          <div>
            {Object.entries(labels).map(([k, label]) => {
              const old = current[k as keyof Item],
                next = v[k as keyof typeof v];
              return old === next ? null : (
                <p key={k}>
                  <b>{label}</b> <del>{String(old || "leer")}</del> → {String(next || "leer")}
                </p>
              );
            })}
          </div>
        )}
        {cache.version !== s.version && (
          <section>
            <b>Basis geändert. Aktuelle Fassung vergleichen</b>
            <pre>{JSON.stringify(current, null, 2)}</pre>
            <button type="button" onClick={() => update({}, s.version)}>
              Entwurf auf neue Basis übernehmen
            </button>
          </section>
        )}
        {error && <p role="alert">{error}</p>}
        <footer>
          <button
            type="button"
            onClick={() => {
              sessionStorage.removeItem(key);
              close();
            }}
          >
            Verwerfen
          </button>
          <button type="button" onClick={close}>
            Später
          </button>
          <button type="submit" className="primary" disabled={busy || cache.version !== s.version}>
            Speichern
          </button>
        </footer>
      </form>
    </dialog>
  );
}
