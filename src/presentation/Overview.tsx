import { ArrowRight, GitBranch, ClipboardList, CheckCircle2, Clock3 } from "lucide-react";
import { useState } from "react";
import { ref, type Item, type State, type Role, type graph } from "../domain";
type Props = { s: State; g: ReturnType<typeof graph>; go: (i: Item, tab?: number) => void };
export const terms = {
  NotExecuted: "Noch nicht geprüft",
  Unknown: "Ungeklärt",
  Passed: "Bestanden",
  Failed: "Fehlgeschlagen",
  Skipped: "Übersprungen",
  Stale: "Veraltet",
};
export function Dashboard({ s, g, go, role }: Props & { role: Role }) {
  const stories = s.items.filter((i) => i.kind === "Story");
  const tasks = s.items.filter((i) => i.kind === "Task");
  const criteria = s.items.filter((i) => i.kind === "Kriterium");
  const tests = s.items.filter((i) => i.kind === "Test" && !i.draft);
  const blocked = tasks.filter((i) => g.blockers(i).length);
  const decisions = s.items.filter(
    (i) => ["Story", "Epic", "Kriterium", "Task"].includes(i.kind) && !g.approved(i),
  );
  const todo =
    role === "BA"
      ? [
          ...criteria.filter((i) => !g.approved(i) && !g.missing(i).length),
          ...stories.filter((i) => !g.children(i, "Kriterium").length),
          ...criteria.filter((i) => !g.approved(i)),
        ]
      : role === "Product Owner"
        ? decisions.filter((i) => ["Story", "Epic"].includes(i.kind))
        : role === "QA"
          ? tests.filter((i) => g.status(i) !== "Passed")
          : role === "Entwicklung"
            ? tasks.filter((i) => !g.approved(i) && !g.blockers(i).length)
            : [];
  const queue = [...new Set(todo)].sort(
    (a, b) => Number(!!g.missing(a).length) - Number(!!g.missing(b).length),
  );
  const item = queue[0];
  const action =
    role === "QA"
      ? "Nachweis prüfen"
      : role === "Entwicklung"
        ? item && !g.missing(item).length
          ? "Implementierung prüfen"
          : "Task öffnen"
        : role === "Product Owner"
          ? "Anforderung prüfen"
          : item?.kind === "Kriterium"
            ? "Kriterium prüfen"
            : "Kriterien erarbeiten";
  function reason(i: Item) {
    if (i.kind === "Test")
      return terms[g.status(i)] + (g.approved(g.get(i.parent ?? "")) ? "" : " · BA-Freigabe fehlt");
    if (role === "BA" && i.kind === "Story" && !g.children(i, "Kriterium").length)
      return "Für diese Story fehlen noch prüfbare Kriterien.";
    return g.missing(i).join(" · ") || "Alle Voraussetzungen für die Entscheidung sind erfüllt.";
  }
  const open = (i: Item) => go(i, i.kind === "Task" ? 1 : i.kind === "Test" ? 2 : 0);
  return (
    <div className="overview">
      <section className="focus">
        <small>
          <Clock3 /> Nächster Schritt · {role}
        </small>
        {item ? (
          <>
            <h2>{item.title}</h2>
            <p>{reason(item)}</p>
            <button className="primary" type="button" onClick={() => open(item)}>
              {action} <ArrowRight />
            </button>
          </>
        ) : (
          <>
            <h2>{role === "Agent" ? "Lokale Vorschau" : "Keine direkte Aufgabe"}</h2>
            <p>
              {role === "Agent"
                ? "Entscheidungen bleiben beim Team."
                : blocked.length
                  ? "Prüfen Sie die offenen Voraussetzungen."
                  : "Neue Aufgaben erscheinen hier, sobald eine Entscheidung ansteht."}
            </p>
          </>
        )}
      </section>
      <div className="metrics">
        {[
          ["Offene Entscheidungen", decisions.length],
          ["Technisch freigegeben", `${tasks.filter(g.approved).length} / ${tasks.length}`],
          ["Kriterien belegt", `${criteria.filter(g.proven).length} / ${criteria.length}`],
        ].map(([label, count]) => (
          <div key={label}>
            <strong>{count}</strong>
            {label}
          </div>
        ))}
      </div>
      <Coverage s={s} g={g} go={go} />
      <div className="grid">
        <section>
          <h2>
            <ClipboardList /> Offene Entscheidungen
          </h2>
          {decisions.length === 0 && <p>Keine ausstehenden Freigaben.</p>}
          {[...new Set([...queue, ...decisions])].slice(0, 12).map((i) => (
            <button type="button" className="row" key={i.id} onClick={() => open(i)}>
              <span>
                <small>
                  {ref(i)} ·{" "}
                  {role === "BA" && i.kind === "Story" && queue.includes(i)
                    ? "BA · Refinement"
                    : i.kind === "Task"
                      ? "Entwicklung"
                      : i.kind === "Kriterium"
                        ? "BA"
                        : i.kind === "Test"
                          ? "QA"
                          : "Product Owner"}
                </small>
                <br />
                {i.title}
                <br />
                <small>{reason(i)}</small>
              </span>
              <ArrowRight />
            </button>
          ))}
        </section>
        <div>
          <section>
            <h2>
              <GitBranch /> Blockierte Tasks
            </h2>
            {!blocked.length && (
              <p>
                <CheckCircle2 /> Keine offenen Voraussetzungen.
              </p>
            )}
            {blocked.slice(0, 8).map((i) => (
              <button type="button" key={i.id} className="row" onClick={() => go(i, 4)}>
                <span>
                  {i.title}
                  <br />
                  <small className="old">{g.blockers(i)[0].reason}</small>
                </span>
                <ArrowRight />
              </button>
            ))}
          </section>
          <section>
            <h2>Offene Fragen</h2>
            {s.items
              .filter((i) => i.question)
              .slice(0, 8)
              .map((i) => (
                <button type="button" key={i.id} className="row" onClick={() => open(i)}>
                  {i.id} · {i.question}
                </button>
              ))}
            {!s.items.some((i) => i.question) && <p>Im Projekt sind keine Fragen erfasst.</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
export function Relations({ s, g, go, active }: Props & { active: Item }) {
  const [limits, expand] = useState<Record<string, number>>({});
  const [mode, setMode] = useState(active.kind === "Task" ? 1 : 0);
  const focus =
    mode === 1 && active.kind !== "Task" ? (g.children(active, "Task")[0] ?? active) : active;
  const parent = focus.parent ? [g.get(focus.parent)] : [];
  const incoming = s.items.filter((i) => i.requires.includes(focus.id));
  const trace = focus.kind === "Task" ? g.criteria(focus) : g.children(focus);
  const before =
    mode === 0 ? parent : mode === 1 ? focus.requires.map(g.get) : g.chain(focus).slice(0, -1);
  const after =
    mode === 0
      ? g.children(focus)
      : mode === 1
        ? incoming
        : [
            ...new Set([
              ...trace,
              ...focus.links.map(g.get),
              ...s.items.filter((i) => i.links.includes(focus.id)),
            ]),
          ];
  function nodes(items: Item[], label: string) {
    const key = focus.id + label;
    const limit = limits[key] ?? 30;
    return (
      <div className="nodes">
        <small>{label}</small>
        {items.slice(0, limit).map((i) => (
          <button type="button" key={i.id} onClick={() => go(i, 4)}>
            <small>
              {ref(i)} · {i.kind}
            </small>
            {i.title}
            {i.kind === "Test" && <small>{terms[g.status(i)]}</small>}
          </button>
        ))}
        {!items.length && <p>Keine Verknüpfung</p>}
        {items.length > limit && (
          <button type="button" onClick={() => expand({ ...limits, [key]: limit + 30 })}>
            Weitere anzeigen · {limit} von {items.length}
          </button>
        )}
      </div>
    );
  }
  return (
    <section>
      <header>
        <h2>
          <GitBranch /> Beziehungen
        </h2>
        <div className="modes">
          {["Hierarchie", "Abhängigkeiten", "Traceability"].map((label, n) => (
            <button type="button" key={label} aria-pressed={mode === n} onClick={() => setMode(n)}>
              {label}
            </button>
          ))}
        </div>
      </header>
      <p>
        {
          [
            "Vom übergeordneten Eintrag zu seinen Bestandteilen.",
            "Nur harte Voraussetzungen sperren die Übernahme. Einen Knoten wählen, um die Ursache zu verfolgen.",
            "Vom Ziel über Kriterien zu Prüfungen und Quellen. Querverweise geben Kontext.",
          ][mode]
        }
      </p>
      <div className="network">
        {nodes(before, ["Übergeordnet", "Benötigt", "Herkunft"][mode])}
        <ArrowRight />
        <div className="center">
          <small>
            {ref(focus)} · {focus.kind}
          </small>
          <h3>{focus.title}</h3>
          <button
            type="button"
            onClick={() => go(focus, focus.kind === "Task" ? 1 : mode === 2 ? 2 : 0)}
          >
            Details öffnen
          </button>
        </div>
        <ArrowRight />
        {nodes(after, ["Enthält", "Voraussetzung für", "Bezüge und Prüfungen"][mode])}
      </div>
      {g.blockers(focus).map((b) => (
        <article className="path" key={b.dep.id}>
          <b className="old">{b.reason}</b>
          <div>
            {b.path.map((id) => (
              <button type="button" key={id} onClick={() => go(g.get(id), 4)}>
                {id} · {g.get(id).title}
              </button>
            ))}
          </div>
        </article>
      ))}
      {mode === 2 && (
        <>
          <h3>Quellen und Verlauf</h3>
          <p>{focus.code || "Kein direkter Codebezug"}</p>
          {s.events
            .filter((e) => e.target === focus.id)
            .map((e) => (
              <p key={e.at}>
                {e.type} · {e.role} · {g.current(e) ? "Aktuell" : "Historisch"} · {e.note}
              </p>
            ))}
        </>
      )}
    </section>
  );
}

function Coverage({ s, g, go }: Props) {
  return (
    <section className="coverage">
      <h2>Zielbild</h2>
      {s.items
        .filter((i) => i.kind === "Ziel")
        .map((goal) => {
          const epics = g.children(goal, "Epic");
          return (
            <div key={goal.id}>
              <header>
                <button className="link" type="button" onClick={() => go(goal)}>
                  {goal.title}
                </button>
                <span>Wirkung offen · im Betrieb prüfen</span>
              </header>
              {!epics.length && <p>Noch kein Epic zugeordnet</p>}
              {epics.map((epic) => {
                const stories = g.children(epic, "Story");
                const items = [epic, ...stories];
                const gaps = items.filter((i) => {
                  const criteria = g.children(i, "Kriterium");
                  return !criteria.length || criteria.some((c) => !g.proven(c) || !g.approved(c));
                });
                const conflicts = items.filter((i) => i.answers?.length && g.conflicts(i).length);
                return (
                  <details key={epic.id}>
                    <summary>
                      {epic.title} · {stories.length} Stories · Abdeckung bei {gaps.length} von{" "}
                      {items.length} Anforderungen offen · Widersprüche bei {conflicts.length}
                    </summary>
                    <button type="button" onClick={() => go(epic)}>
                      Epic öffnen
                    </button>
                    {!stories.length && <p>Story fehlt</p>}
                    {conflicts.map((i) => (
                      <button className="row old" key={i.id} type="button" onClick={() => go(i)}>
                        Widerspruch klären · {i.title}
                      </button>
                    ))}
                    <GapList key={epic.id} gaps={gaps} go={go} g={g} />
                  </details>
                );
              })}
            </div>
          );
        })}
    </section>
  );
}
function GapList({ gaps, go, g }: { gaps: Item[] } & Pick<Props, "go" | "g">) {
  const [limit, more] = useState(12);
  return (
    <>
      {gaps.slice(0, limit).map((i) => (
        <button type="button" className="row" key={i.id} onClick={() => go(i, 2)}>
          {i.id} · {i.title}
          <small>
            {g.children(i, "Kriterium").length ? "Freigabe oder Nachweis fehlt" : "Kriterium fehlt"}
          </small>
        </button>
      ))}
      {gaps.length > limit && (
        <button type="button" onClick={() => more(limit + 12)}>
          Weitere Lücken
        </button>
      )}
    </>
  );
}
