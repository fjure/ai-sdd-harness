import { Inspect } from "./Inspect";
import { Verification } from "./Verification";
import { Dashboard, Relations } from "./Overview";
import { reviewViews, PacketView } from "./Review";
import { useState, useMemo, useRef } from "react";

import {
  Layers,
  Target,
  Blocks,
  BookOpen,
  SquareCheck,
  FlaskConical,
  ListChecks,
  Plus,
  ChevronRight,
  ArrowRight,
  ArrowUpRight,
  PenLine,
  ShieldCheck,
  RefreshCw,
  GitBranch,
  Check,
  FolderClosed,
  History,
} from "lucide-react";
import {
  roles,
  graph,
  approver,
  ref,
  type Kind,
  type Role,
  type State,
  type Item,
} from "../domain";
import { Assistant } from "./Assistant";
import type { Request, apply } from "../composition";
import { Editor, labels, type Draft } from "./Editor";
import type { Suggestion } from "../application/context";

const icons = {
  Ziel: Target,
  Epic: Blocks,
  Story: BookOpen,
  Task: SquareCheck,
  Kriterium: ListChecks,
  Test: FlaskConical,
};
const tabs = ["Refinement", "Arbeitsplan", "Abnahme", "Übersicht", "Graph"];
type Result = ReturnType<typeof apply>;
export async function api(r: Request, signal?: AbortSignal): Promise<Result> {
  const res = await fetch("/api", {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(r),
  });
  const result = await res.json();
  if (!res.ok) throw Error(result.error);
  return result;
}
export function App({ names, initial }: { names: string[]; initial: State }) {
  const [projects, setProjects] = useState(names);
  const [project, setProject] = useState(names[0]);
  const [s, set] = useState(initial);
  const [role, setRole] = useState<Role>("BA");
  const [id, select] = useState(
    initial.items.find((i) => i.kind === "Story")?.id ?? initial.items[0]?.id,
  );
  const [tab, show] = useState(3);
  const [draft, edit] = useState<Draft>();
  const [error, warn] = useState("");
  const [busy, wait] = useState(false);
  const [notes, write] = useState<Record<string, string>>({});
  const [ideas, propose] = useState<Record<string, Suggestion[]>>({});
  const [pack, deliver] = useState<Result>();
  const [fail, toggle] = useState(false);
  const [creating, create] = useState(false);
  const g = useMemo(() => graph(s), [s]);
  const [query, filter] = useState("");
  const large = s.items.length > 150;
  const visible = large
    ? s.items.filter(
        (i) =>
          ["Ziel", "Epic", "Story", "Task"].includes(i.kind) &&
          [i.title, i.id].join(" ").toLowerCase().includes(query.toLowerCase()),
      )
    : [];
  const active = s.items.find((i) => i.id === id) ?? s.items[0];
  const root =
    (active && g.chain(active).find((i) => i.kind === "Story")) ||
    (active && g.chain(active).find((i) => i.kind === "Epic")) ||
    active;
  const key = `${project}/${root?.id}`;

  const suggestions = ideas[key] ?? [];
  const criteria = root ? g.children(root, "Kriterium") : [];
  const tasks = root ? g.children(root, "Task") : [];
  const completed = criteria.filter(g.proven).length;
  const task = active?.kind === "Task" ? active : tasks[0];
  const packet = pack?.packet?.Task.id === task?.id ? pack?.packet : undefined;
  function go(i: Item, t = i.kind === "Task" ? 1 : 0) {
    select(i.id);
    show(t);
    warn("");
    window.scrollTo(0, 0);
  }
  const { details, evidence } = reviewViews(s, g, go);
  function modify(d: Draft) {
    warn("");
    edit(d);
  }
  const pending = useRef<AbortController | null>(null);
  async function send(input: Partial<Request> & Pick<Request, "op">) {
    wait(true);
    warn("");
    try {
      const controller = new AbortController();
      pending.current = controller;
      const out = await api({ role, project, version: s.version, ...input }, controller.signal);
      if (out.state) {
        set(out.state);
        if (input.op === "open" || (input.op === "save" && !input.generated)) propose({});
      }
      return out;
    } catch (e) {
      warn(e instanceof Error ? e.message : "Anfrage fehlgeschlagen");
      return undefined;
    } finally {
      wait(false);
    }
  }
  async function open(name: string, init = false) {
    const out = await send({ op: init ? "init" : "open", project: name });
    if (!out?.state) return;
    if (init) setProjects([...projects, name]);
    if (project !== name) {
      setProject(name);
      filter("");
      select(out.state.items.find((i) => i.kind === "Story")?.id ?? out.state.items[0]?.id);
      show(0);
      deliver(undefined);
    }
    create(false);
  }
  function approval(i: Item) {
    const who = approver[i.kind];
    if (!who) return null;
    const issues = g.missing(i);
    return g.approved(i) ? (
      <span className="ok">
        <Check /> {who} · freigegeben
      </span>
    ) : (
      <div className="decision">
        <small>
          {who} · {issues.join(" · ") || "Entscheidung offen"}
        </small>
        {i.kind === "Kriterium" && i.rev > 1 && (
          <p>
            Prüfen, ob {g.binding(i).map(ref).join(", ")} die neue Fassung abdecken. Nach der
            Zuordnung ist ein neuer Prüflauf erforderlich.
          </p>
        )}
        {role === who && (
          <button
            type="button"
            className="primary"
            disabled={busy || !!issues.length}
            onClick={() =>
              send({
                op: "approve",
                id: i.id,
                reviewed: i.kind === "Kriterium" ? g.binding(i).map(ref) : undefined,
              })
            }
          >
            {i.kind} freigeben{i.kind === "Kriterium" && i.rev > 1 ? " und Tests neu zuordnen" : ""}
          </button>
        )}
      </div>
    );
  }
  function pencil(i: Item) {
    return (
      (role === "BA" || (role === "Entwicklung" && i.kind === "Task")) && (
        <button
          type="button"
          aria-label={`${i.id} bearbeiten`}
          onClick={() => modify({ ...i, initial: i })}
        >
          <PenLine />
        </button>
      )
    );
  }
  function add(kind: Kind, parent?: string) {
    return (
      (role === "BA" || (role === "Entwicklung" && kind === "Task")) && (
        <button type="button" className="link" onClick={() => modify({ kind, parent })}>
          <Plus />
          {kind}
        </button>
      )
    );
  }
  function nav(i: Item, depth = 0): React.ReactNode {
    const Icon = icons[i.kind];
    return (
      <div key={i.id}>
        <button
          type="button"
          className={id === i.id ? "active" : ""}
          style={{ paddingLeft: 10 + depth * 13 }}
          onClick={() => go(i)}
        >
          <Icon />
          <span>{i.title || "Ohne Titel"}</span>
          <small>{i.id}</small>
        </button>
        {!large &&
          g
            .children(i)
            .filter((c) => c.kind !== "Kriterium")
            .map((c) => nav(c, depth + 1))}
      </div>
    );
  }
  function qa(i: Item) {
    const k = `${project}/note/${i.id}`;
    return (
      role === "QA" && (
        <details>
          <summary>Manuellen Befund erfassen</summary>
          <textarea
            aria-label="Befund"
            value={notes[k] ?? ""}
            onChange={(e) => write({ ...notes, [k]: e.target.value })}
          />
          <button type="button" onClick={() => send({ op: "note", id: i.id, answer: notes[k] })}>
            Befund speichern
          </button>
        </details>
      )
    );
  }
  function criterion(c: Item) {
    return (
      <section key={c.id}>
        <header>
          <small>
            {ref(c)} · {g.proven(c) ? "Nachweis vorhanden" : "Nachweis offen"}
          </small>
          {pencil(c)}
        </header>
        <h3>{c.title}</h3>
        <p>{c.example}</p>
        <p>{c.negative}</p>
        {details(c)}
        {g.children(c).map((t) => (
          <article key={t.id}>
            <header>
              <b>
                <FlaskConical /> {ref(t)} ·{" "}
                {t.draft ? "Ausgegrenzter Entwurf" : "Verbindlicher Test"}
              </b>
              {pencil(t)}
            </header>
            <h4>{t.title}</h4>
            <p>
              <b>Vorher</b> {t.before}
            </p>
            <p>
              <b>Aktion</b> {t.action}
            </p>
            <p>
              <strong>Erwartet</strong> {t.result}
            </p>
            {details(t)}
            {t.draft
              ? evidence(t)
              : tab === 2 && (
                  <Verification
                    {...{ project, s, g, t, role, busy, send, notes, write, evidence }}
                  />
                )}
          </article>
        ))}
        {add("Test", c.id)}
        {approval(c)}
        {tab === 2 && (
          <>
            {qa(c)}
            {evidence(c)}
          </>
        )}
      </section>
    );
  }
  function plan(t: Item) {
    const blockers = g.blockers(t);
    return (
      <section>
        <header>
          <small>{ref(t)} · Task</small>
          {pencil(t)}
        </header>
        <h2>{t.title}</h2>
        <p>{t.text}</p>
        {details(t)}
        {blockers.length ? (
          blockers.map(({ dep, reason }) => (
            <button type="button" key={dep.id} onClick={() => go(dep)}>
              {dep.id} · {reason}
              <ArrowUpRight />
            </button>
          ))
        ) : (
          <p className="ok">
            <Check /> Keine offenen Voraussetzungen
          </p>
        )}
        {approval(t)}
        {evidence(t)}
        <button
          type="button"
          className="primary"
          disabled={!!blockers.length || busy}
          onClick={async () => deliver(await send({ op: "take", id: t.id }))}
        >
          Übernehmen <ArrowRight />
        </button>
        {packet && pack && (
          <PacketView
            packet={packet}
            pack={pack}
            s={s}
            resume={async () => {
              const out = await send({ op: "resume", id: t.id, version: packet.Basis.Projekt });
              if (out) deliver(out);
            }}
          />
        )}
      </section>
    );
  }
  const requirement = root && ["Story", "Epic"].includes(root.kind);
  return (
    <>
      <aside>
        <div className="brand">
          <Layers /> AIH <small>Studio</small>
        </div>
        <label className="project">
          <FolderClosed />
          <select aria-label="Projekt" value={project} onChange={(e) => open(e.target.value)}>
            {projects.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <button type="button" className="new" onClick={() => create(!creating)}>
          <Plus /> Neues Projekt
        </button>
        <nav>
          <small>Projektstruktur</small>
          {large ? (
            <>
              <input
                aria-label="Projekt durchsuchen"
                placeholder="Titel oder ID suchen"
                value={query}
                onChange={(e) => filter(e.target.value)}
              />
              <small>
                {Math.min(visible.length, 40)} von {visible.length} Treffern
              </small>
              {visible.slice(0, 40).map((i) => nav(i))}
            </>
          ) : (
            s.items.filter((i) => i.kind === "Ziel").map((i) => nav(i))
          )}
          {add("Ziel")}
        </nav>
        <div className="local">
          <GitBranch /> Lokaler Arbeitsbereich
        </div>
      </aside>
      <main>
        <div className="bar">
          <span>
            Arbeitsbereich <ChevronRight /> <b>{project}</b>
          </span>
          <button type="button" aria-label="Neu laden" onClick={() => open(project)}>
            <RefreshCw />
          </button>
          <label>
            Testrolle{" "}
            <select
              aria-label="Testrolle"
              value={role}
              onChange={(e) => {
                setRole(e.target.value as Role);
                warn("");
              }}
            >
              {roles.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="page">
          {busy && (
            <button type="button" onClick={() => pending.current?.abort()}>
              Anfrage abbrechen
            </button>
          )}
          {role === "BA" && (
            <Inspect
              key={project}
              modify={modify}
              parent={root?.kind === "Story" ? root.id : undefined}
            />
          )}
          {creating && (
            <section>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  open(String(new FormData(e.currentTarget).get("name")), true);
                }}
              >
                <label>
                  Projektname
                  <input name="name" required />
                </label>
                <button type="submit" className="primary">
                  Projekt anlegen
                </button>
              </form>
            </section>
          )}
          {error && (
            <p role="alert">
              {error}{" "}
              <button type="button" onClick={() => open(project)}>
                Neu laden
              </button>
            </p>
          )}
          {!root ? (
            <section>
              <h1>Was möchten wir erreichen?</h1>
              <p>Als BA ein Ziel beschreiben, anschließend Epic und Story ergänzen.</p>
              {add("Ziel")}
            </section>
          ) : (
            <>
              {tab === 3 ? (
                <h1>Projektübersicht</h1>
              ) : (
                <>
                  <div className="crumb">
                    {g.chain(root).map((i) => (
                      <button type="button" key={i.id} onClick={() => go(i)}>
                        {i.kind} {i.id}
                        <ChevronRight />
                      </button>
                    ))}
                    <span>Revision {root.rev}</span>
                  </div>
                  <header>
                    <h1>{root.title || "Ohne Titel"}</h1>
                    {pencil(root)}
                  </header>
                </>
              )}
              <p className="goal">
                <Target />
                {g.chain(root)[0].title} <span>Wirkung offen</span>
              </p>
              <div className="tabs">
                {[3, 0, 1, 2, 4].map((n) => {
                  const t = tabs[n];
                  return (
                    <button
                      type="button"
                      key={t}
                      className={tab === n ? "chosen" : ""}
                      onClick={() => show(n)}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
              {tab === 3 ? (
                <Dashboard s={s} g={g} go={go} role={role} />
              ) : tab === 4 ? (
                <Relations s={s} g={g} go={go} active={active} />
              ) : (
                <div className="grid">
                  <div>
                    {tab === 0 && (
                      <section>
                        <header>
                          <h2>
                            <BookOpen /> {requirement ? "Anforderung" : "Produktziel"}
                          </h2>
                          {add(
                            root.kind === "Ziel" ? "Epic" : root.kind === "Epic" ? "Story" : "Task",
                            root.id,
                          )}
                        </header>
                        <p className="lead">
                          {root.text || "Noch keine Beschreibung. Über den Stift ergänzen."}
                        </p>
                        {requirement && (
                          <dl>
                            {(["benefit", "scope", "exclude", "owner"] as const).map((k) => (
                              <div key={k}>
                                <dt>{labels[k]}</dt>
                                <dd>{root[k] || "Offen"}</dd>
                              </div>
                            ))}
                          </dl>
                        )}
                        {details(root)}
                        {root.answers?.map((a) => (
                          <p key={a.question}>
                            <b>{a.question}</b>
                            <br />
                            {a.value}
                            <br />
                            <small>Grund · {a.reason}</small>
                          </p>
                        ))}
                        {g.conflicts(root).map((c) => (
                          <article key={c.source.id + c.answer.question} className="conflict">
                            <b>Widerspruch · {c.answer.question}</b>
                            <p>
                              {ref(root)} · {c.answer.value}
                            </p>
                            <button type="button" onClick={() => go(c.source)}>
                              {ref(c.source)} · {c.other.value}
                            </button>
                            <p>Beide Regeln vergleichen und die betroffene Antwort ändern.</p>
                          </article>
                        ))}
                        {approval(root)}
                      </section>
                    )}
                    {tab === 1 && (
                      <>
                        {task && plan(task)}
                        {!task && (
                          <section>
                            <h2>Arbeit planen</h2>
                            <p>Tasks gehören zu einer Story.</p>
                            {root.kind === "Story" && add("Task", root.id)}
                          </section>
                        )}
                      </>
                    )}
                    {tab !== 1 && requirement && (
                      <>
                        <header>
                          <h2>
                            <ListChecks /> Akzeptanzkriterien · {criteria.length}
                          </h2>
                          {add("Kriterium", root.id)}
                        </header>
                        {!criteria.length && (
                          <section className="empty">
                            <ListChecks />
                            <h3>Noch keine Kriterien</h3>Als BA eine Regel mit Beispiel und
                            Gegenbeispiel festlegen.
                          </section>
                        )}
                        {criteria.map(criterion)}
                        {tab === 2 && (
                          <section>
                            <h2>
                              <History /> Anforderung · Verlauf
                            </h2>
                            {details(root)}
                            {evidence(root)}
                            {qa(root)}
                          </section>
                        )}
                      </>
                    )}
                    {!requirement && (
                      <section>
                        <h2>Epics</h2>
                        {g.children(root).map((i) => (
                          <button type="button" key={i.id} onClick={() => go(i)}>
                            {i.title}
                            <ArrowRight />
                          </button>
                        ))}
                        {add("Epic", root.id)}
                      </section>
                    )}
                  </div>
                  <div>
                    {tab === 0 && requirement && role === "BA" && (
                      <Assistant
                        key={key}
                        s={s}
                        scope={key}
                        i={root}
                        {...{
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
                        }}
                      />
                    )}
                    <section>
                      <h2>
                        <ShieldCheck /> Prüfstand
                      </h2>
                      <p>
                        {completed} von {criteria.length} Kriterien belegt
                      </p>
                      <progress value={completed} max={criteria.length || 1} />
                      <p>
                        {role === "BA"
                          ? "Kriterien und Beispiele prüfen."
                          : role === "QA"
                            ? "In der Abnahme testen und Befunde festhalten."
                            : role === "Product Owner"
                              ? "Umfang und Nutzen vor Freigabe prüfen."
                              : role === "Entwicklung"
                                ? "Task übernehmen und Nachweise prüfen."
                                : "Nur Vorschau. Freigaben bleiben Menschen vorbehalten."}
                      </p>
                      <button
                        type="button"
                        className="link"
                        onClick={() => show(role === "QA" ? 2 : role === "Entwicklung" ? 1 : 0)}
                      >
                        Zur{" "}
                        {role === "QA"
                          ? "Abnahme"
                          : role === "Entwicklung"
                            ? "Arbeitsplanung"
                            : "Anforderung"}
                        <ArrowRight />
                      </button>
                    </section>
                    {tasks.length > 0 && (
                      <section>
                        <header>
                          <h2>Tasks</h2>
                          {add("Task", root.id)}
                        </header>
                        {tasks.map((t) => (
                          <button type="button" className="row" key={t.id} onClick={() => go(t)}>
                            {t.id} · {t.title} {g.blockers(t).length ? "· blockiert" : ""}
                            <ChevronRight />
                          </button>
                        ))}
                      </section>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>
      {draft && (
        <Editor
          project={project}
          s={s}
          busy={busy}
          draft={draft}
          error={error}
          close={() => {
            edit(undefined);
            warn("");
          }}
          save={async (v, version) => {
            const out = await send({
              op: "save",
              id: draft.id,
              kind: draft.kind,
              parent: draft.parent,
              generated: !!draft.source,
              fields: v,
              version,
            });
            if (!out?.state) {
              const refreshed = await api({ op: "open", project, role });
              if (refreshed.state) set(refreshed.state);
              return false;
            }
            if (draft.source && draft.kind === "Kriterium" && out.selected)
              write({ ...notes, [`${key}/criterion`]: out.selected });
            if (draft.source)
              propose({ ...ideas, [key]: suggestions.filter((a) => a !== draft.proposal) });
            edit(undefined);
            const created = out.state.items.find((i) => i.id === out.selected);
            if (created && !["Kriterium", "Test"].includes(created.kind)) go(created);
            return true;
          }}
        />
      )}
    </>
  );
}
