import { terms } from "./Overview";
import { ArrowUpRight } from "lucide-react";
import { labels } from "./Editor";
import { ref, type graph, type State, type Item } from "../domain";
import { successor } from "../demo/models";
import type { apply } from "../composition";

export function reviewViews(s: State, g: ReturnType<typeof graph>, go: (i: Item) => void) {
  function details(i: Item) {
    return (
      <details>
        <summary>Details & Quellen · {ref(i)}</summary>
        {i.proposedBy && <p>Aus Vorschlag von {i.proposedBy}</p>}
        {Object.entries(labels).map(([k, label]) => {
          const value = i[k as keyof Item];
          return value ? (
            <p key={k}>
              <b>{label}</b> {String(value)}
            </p>
          ) : null;
        })}
        {i.links.map(g.get).map((l) => (
          <button type="button" key={l.id} onClick={() => go(l)}>
            {l.title}
            <ArrowUpRight />
          </button>
        ))}
        {s.history
          .filter((a) => a.id === i.id && a.rev < i.rev)
          .map((a) => (
            <details key={a.rev}>
              <summary>
                Früher · {ref(a)} · {a.title}
              </summary>
              {Object.entries(labels).map(([k, label]) =>
                a[k as keyof Item] === i[k as keyof Item] ? null : (
                  <p key={k}>
                    {label} · <del>{String(a[k as keyof Item] || "leer")}</del> →{" "}
                    {String(i[k as keyof Item] || "leer")}
                  </p>
                ),
              )}
              {a.answers?.map((v) => (
                <p key={v.question}>
                  {v.question} {v.value} · {v.reason}
                </p>
              ))}
              {s.events
                .filter(
                  (e) =>
                    e.type === "Freigabe" && e.basis.split(" · ").includes(ref(a)) && !g.current(e),
                )
                .map((e) => (
                  <p key={e.at}>
                    Erneut prüfen · {e.role} · {e.target}
                  </p>
                ))}
            </details>
          ))}
      </details>
    );
  }

  function evidence(i: Item) {
    return s.events
      .filter((e) => e.target === i.id)
      .reverse()
      .map((e) => (
        <div className="evidence" key={e.at}>
          <b className={!g.current(e) ? "old" : ""}>
            {!g.associated(e) ? "Ungeklärt · " : !g.current(e) ? "Veraltet · " : ""}
            {e.type === "Testlauf"
              ? `${e.method === "manual" ? "Manuell" : e.method === "junit" ? "JUnit" : "Ausgeführt"} · ${e.result ? terms[e.result] : e.passed ? "Bestanden" : "Fehlgeschlagen"}`
              : e.type === "Befund"
                ? "Manuell · ungeklärt"
                : "Freigabe"}{" "}
            · {e.role}
          </b>
          <p>{e.note}</p>
          <small>
            {e.type === "Testlauf" && (g.current(e) ? "Maßgeblich · " : "Historisch · ")}
            {e.source} {e.sequence} · {e.method === "junit" ? "Import" : "Erfasst"} {e.at}
          </small>
          <details>
            <summary>Geprüfter Stand</summary>
            <small>
              {e.basis} {e.data}
              {e.runId && (
                <>
                  <br />
                  Lauf · {e.runId}
                  <br />
                  Ausgeführt · {e.executedAt || "Zeit unbekannt"}
                </>
              )}
              {e.digest && (
                <>
                  <br />
                  SHA-256 · {e.digest}
                </>
              )}
            </small>
          </details>
        </div>
      ));
  }

  return { details, evidence };
}
type Result = ReturnType<typeof apply>;
export function PacketView({
  packet,
  pack,
  s,
  resume,
}: {
  packet: NonNullable<Result["packet"]>;
  pack: Result;
  s: State;
  resume: () => void;
}) {
  return (
    <article>
      <h3>Übergabepaket</h3>
      <p>
        {successor.recipient} · {successor.purpose}
      </p>
      {packet.Basis.Projekt !== s.version && <p role="alert">Basis geändert. Erneut übernehmen.</p>}
      <h4>{packet.Ziel.title}</h4>
      <p>{packet.Task.text}</p>
      <small>Nächster Prüfschritt</small>
      <p>{packet.Prüfschritt}</p>
      <details>
        <summary>Auswahl und Herkunft · {packet.Kontext.role}</summary>
        {packet.Kontext.entries.map((e, n) => (
          <p key={e.origin + n}>
            <b>
              {e.origin} · {e.why}
            </b>{" "}
            {e.kind} · {e.content}
          </p>
        ))}
        <p>{packet.Kontext.gaps.join(" · ")}</p>
        {packet.Kontext.omitted.length > 0 && <p>Gekürzt · {packet.Kontext.omitted.join(", ")}</p>}
      </details>
      <h4>Kriterien</h4>
      {packet.Kriterien.map((c) => (
        <p key={c.id}>
          {ref(c)} · {c.title}
        </p>
      ))}
      <h4>Offene Punkte</h4>
      {packet.Lücken.map((v) => (
        <p key={v}>{v}</p>
      ))}
      <details>
        <summary>Vollständige Übergabe · Markdown</summary>
        <pre>{pack?.markdown}</pre>
      </details>
      <details>
        <summary>Kontext als JSON</summary>
        <pre>{JSON.stringify(packet, null, 2)}</pre>
      </details>
      <button type="button" onClick={resume}>
        An Noah übergeben
      </button>
      {pack?.response && (
        <section className="reply">
          <h4>Übernommen · Noah</h4>
          {pack.response
            .split("\n")
            .filter(Boolean)
            .map((line, n) => (
              <p key={line + n}>{line}</p>
            ))}
        </section>
      )}
    </article>
  );
}
