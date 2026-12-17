# AIH · Prüfbericht zur Stabilisierung

17. Dezember 2026 · Lokaler Pilot · [Rundgang und Reproduktion](../README.md) · [Erstiteration](verification.md)

Die sieben Changes ergänzen `build-local-workflow`. Proposal, Design, Aufgaben und Regressionen lagen vor der Codeänderung vor. Die folgenden Zahlen beziehen sich auf die bestandenen Prüfungen je Zwischenstand. Es wurden keine fachlichen Freigaben für einen Produktivbetrieb erteilt.

## Prüfungen je Change

Für jede Zeile liefen TypeScript mit `--noEmit`, Biome Lint für src und tests, Vite Build, die automatisierten Tests und `openspec validate --all --strict`. Alle fünf Prüfungen bestanden nach den Korrekturen. Bei den lokalen OpenSpec-Aufrufen war `OPENSPEC_TELEMETRY=0` gesetzt. Alle acht Changes sind gültig. HTTP- und Edge-Tests liefen mit lokaler Loopback-Verbindung außerhalb der Netzwerksperre der Sandbox.

| OpenSpec-Change in Ausführungsreihenfolge | Tests bestanden | Ergebnis und Gegenprobe | Entscheidungen |
|---|---:|---|---|
| [Schichten trennen](../openspec/changes/separate-architecture/design.md) | 8 | Importgrenzen geprüft. Die ursprünglichen Fälle S1–S7 laufen mit neu verdrahtetem Kern. | N04, N08, F01, F05 |
| [Abhängigkeiten absichern](../openspec/changes/ensure-dependency-integrity/design.md) | 9 | D1 und S3 prüfen eine vierstufige Kette, einen Kreis, Querverweise und einen unabhängigen Task. | N05, N09, F06 |
| [Nachweise gezielt bewerten](../openspec/changes/scope-evidence/design.md) | 10 | F07 prüft README, Prüfskript, Datendatei und unbekannte Quelle. S7 erhält Freigaben und Belege historisch. | F04, F07, F11 |
| [Prüfverfahren öffnen](../openspec/changes/generalize-verification/design.md) | 11 | V1 prüft alle sechs Zustände, späte und ungebundene Berichte sowie manuelle Neubewertung. | N09, F03, F04, F07 |
| [Projekte inkrementell indizieren](../openspec/changes/index-projects/design.md) | 12 | I1 prüft genau einen neuen Datensatz, unverändertes Wiederöffnen, Suche, Nachbarn und Neuaufbau. | N03, N12, F12 |
| [Agentenlauf vorbereiten](../openspec/changes/prepare-agent-runtime/design.md) | 13 | A1 prüft Erfolg, verweigerte Fähigkeit, Fehler, laufenden und vorab abgebrochenen Auftrag. | N07, N10, F05, F06 |
| [Rollenbezogene Arbeitsoberfläche](../openspec/changes/evolve-workspace/design.md) | 13 | Edge prüft alle Rollen im Dashboard, Knotenwechsel, Abnahme, Übergabe und mobile Neuanlage. | N01–N03, N12, F02, F03 |

**Endstand mit 15 bestandenen Tests** einschließlich V2 und I2. [Kern und HTTP](../tests/core.test.ts), [Importgrenzen](../tests/architecture.test.ts), [Laufzeit](../tests/runtime.test.ts), [Browserablauf](../tests/browser.ts) und [Benchmark](../tests/bench.ts) sind reproduzierbar. Die CLI erkannte auf einer separaten Kopie der bisherigen Demo alle neun Artefakte und erzeugte die JSON-Übergabe für T2. Das ursprüngliche Projekt blieb unangetastet.

## Fachliche Ergebnisse

- D1 gibt T1, T2 und T3 frei und verändert T1. Übernahme und Fortsetzung von T4 scheitern mit `T4 → T3 → T2 → T1`. T5 bleibt verfügbar. Nach der Freigabe von T1 braucht T2 eine neue Entscheidung über die direkt veränderte Basis. Danach ist die unveränderte Entscheidung von T3 wieder wirksam. Der Verlauf wird nie umgeschrieben.
- Die Repository-Prüfsumme sichert Übergaben und den Versionsvergleich. Für aktuelle Belege zählen die zugeordneten Revisionen und Eingaben. README bleibt ohne Zuordnung wirkungslos. Eine Änderung der Test- oder Datendatei macht den Beleg veraltet. Eine fehlende Quelle lässt die Auswirkung offen. V2 belegt den Ablauf an einer Preisprüfung mit eigener Datei ohne Formularlogik.
- Fehlende oder alte JUnit-Bindungen werden abgelehnt. Ein bereits gespeicherter älterer Lauf bleibt historisch. Ein neuer BA-Beschluss benötigt bei überarbeiteten Kriterien die aktuelle Liste der Testrevisionen. Erst eine neue Beobachtung kann den geänderten Stand belegen. Ausführungsfehler zählen als Unknown, fachliche Fehler als Failed. Skipped und NotExecuted liefern keinen positiven Beleg.
- I2 reproduziert eine externe Bearbeitung derselben Markdown-Revision unmittelbar vor dem Speichern. Der zusätzliche synchrone Dateivergleich erkennt sie schon vor Eintreffen der Dateisystembenachrichtigung.
- Abbruch beendet das Warten auf den Adapter und meldet das Ergebnis strukturiert. Das ist eine kooperative Schnittstelle. Für den Pilotbetrieb sind nur lokale Demo-Modelle verdrahtet.

## Browserbelege

Edge headless bei 1440 × 1000 und 390 × 844 CSS-Pixeln. Der Ablauf prüft auch den Erhalt der Antwort beim Modellfehler, die Navigation vom Blocker zum Vorgänger, den Wechsel von T2 zu K2 und P1, manuelle Eingabe, XML-Import, nachträgliche Regeländerung und erneute Zuordnung. Der alte Beleg blieb danach veraltet. Die Tests meldeten keine Seitenfehler. Nach Sichtprüfung wurden die helle Beschriftung auf weißem Grund im Graph und die zu schmale mobile Kennzahl korrigiert.

| Ansicht | Aufnahmen |
|---|---|
| Rollen | [BA](screens/dashboard.png) · [PO](screens/po.png) · [Entwicklung](screens/entwicklung.png) · [QA](screens/qa.png) |
| Graph | [Hierarchie](screens/hierarchie.png) · [Voraussetzungen](screens/abhaengigkeiten.png) · [Traceability](screens/trace.png) |
| Workflow | [Refinement](screens/refinement.png) · [Übergabe](screens/uebergabe.png) · [Drei Nachweisarten](screens/nachweis.png) · [Veraltete Belege](screens/abnahme.png) |
| Kleine Breite | [Übersicht bei 390 px](screens/mobil.png) |

## Messung mit 10.000 Artefakten

Windows, AMD Ryzen 7 7800X3D, 31 GiB gemeldeter RAM, Node 22.18.0 und Edge 159.0.4402.55. Jeder Aufruf von `npm run bench` legt 10.000 Markdown-Dateien in einem eigenen temporären Git-Repository an und schreibt dort einen Ausgangscommit. Der Browser lädt den echten API-Stand. Es werden keine API-Antworten simuliert.

| Aktion | Stichprobe je Lauf | Median final (ms) | p95 final (ms) | p95 Lauf 1 / 2 (ms) |
|---|---:|---:|---:|---:|
| Projekt kalt öffnen und Index neu aufbauen | 5 | 4.140,88 | 4.515,22 | 4.267,81 / 4.260,03 |
| Revision im Arbeitsbaum speichern | 30 | 87,31 | 94,54 | 86,42 / 233,92 |
| SQLite-Suche nach Story-ID | 30 | 6,51 | 7,37 | 6,61 / 6,89 |
| Graphabfrage für Kinder von E1 | 30 | 0,19 | 0,24 | 0,23 / 0,26 |
| Eingabereaktion im Browser | 50 | 12,10 | 12,40 | 33,40 / 33,40 |
| Indizierte Story im Browser öffnen | 50 | 12,20 | 12,50 | 33,50 / 33,50 |

Die ersten beiden Messläufe stammen aus Zwischenständen vor und nach dem UI-Umbau. Der letzte enthält zusätzlich die synchrone Prüfung der bearbeiteten Datei. Die Streuung beim Speichern erlaubt keine Zusage eines festen Zeitlimits.

- Median und p95 verwenden den aufgerundeten Rang. Bei fünf Kaltstarts ist p95 das Maximum. Es wurde jeweils ohne SQLite-Index, aber im selben Prozess und ohne Leeren des Betriebssystemcaches geöffnet. Die Zeit umfasst Git-Abgleich, Import und Validierung, ohne Browserstart.
- Speichern umfasst die lokale Schreibsperre, Versionsvergleich, Validierung, Schreiben mit Flush, Umbenennung und Aktualisierung eines Indexeintrags im Git-Arbeitsbaum. Ein Commit, vollständiger Git-Abgleich und HTTP-Transport gehören nicht zu dieser Einzelmessung.
- Suche und Graph messen direkte SQLite-Abfragen. Die Graphmessung liest bis zu 40 Kinder desselben Epics. Das ist keine Messung der Darstellung eines vollständigen Graphen. Der Browser navigiert nach dem Öffnen im geladenen Datenbestand. Nach fünf Aufwärmrunden laufen 50 Eingaben und Storywechsel bis zum zweiten Animationsframe mit Prüfung von Feldwert und Titel.
- Die vorgeschlagenen p95-Ziele von 100 ms für Eingaben und 300 ms für Storywechsel wurden im bereits geladenen Projekt erreicht. Bedienung während des Indexaufbaus wurde nicht gemessen.

## Grenzen und Folgeentscheidungen

1. SQLite ist ein entbehrlicher Cache. Beim Öffnen, bei Freigaben, Prüfungen und Übergaben erfolgt ein neuer Abgleich. Normale Bearbeitungen nutzen Dateibenachrichtigungen und einen inkrementellen Import. Die Sicht auf den Gesamtzustand wird noch synchron erzeugt und vollständig übertragen. Große Quellbäume, lange Historien und sehr tiefe Abhängigkeitsketten sind gesondert zu prüfen. Node 22.18 meldet SQLite als experimentell.
2. Unbekannte oder nicht auflösbare Zuordnungen erfordern Klärung. Unvollständig deklarierte Abhängigkeiten kann AIH nicht automatisch erkennen. Das Laufzeitprofil ergänzt die lokale Plattformkennung. Es gibt keine automatische Ermittlung einer fremden CI-Umgebung. Ältere Belege mit globalem Hash bleiben sichtbar und müssen neu geprüft werden.
3. Der Import erwartet ein enges JUnit-Profil mit der vorab erfassten Basis. Er speichert das zugeordnete Ergebnis, nicht das vollständige XML. Eine manipulierte Herkunft erkennt er nicht. Testidentitäten sind frei wählbar. Externe Modellaufrufe und beliebige Projektbefehle bleiben deaktiviert. Die echte Isolation und Kontextkontrolle nach N07/N10 und F06 stehen aus.
4. Eine Bildauswahl zwischen Varianten (N06), lesende Brownfield-Analyse (N04/N11/F08), mehrere Repositories (F09), Nutzerstudien, acht Stunden Dauerbetrieb, erzwungene Abbrüche der Indexierung und Wirksamkeitsmessung (N08/F10) bleiben offen. Die [Roadmap](roadmap.md) ordnet diese Arbeiten ein.
