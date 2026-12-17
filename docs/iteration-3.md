# AIH Studio · Prüfbericht Iteration 3

17. Dezember 2026 · [Start und Rundgang](../README.md) · [Vorheriger Stand](stabilisierung.md)

## Ergebnis und Review

Der lokale Pilot führt eine BA von einer Story über begründete Antworten zu prüfbaren Entwürfen. PO und BA geben konkrete Fassungen frei. Die Entwicklung öffnet den entstandenen Task in einer neuen Sitzung. Die Testfälle der Vermittlerkopie sind Entwürfe für die spätere Implementierung. Es gibt keinen Beleg für einen produktiven Versand oder eine Geschäftswirkung.

- **Basis** war `58206edbae5534b43abad47ba6b3f53aeb78355f` auf `codex/aih-stabilisierung`. Lokal und auf origin stand main auf dem direkten Vorgänger `7329e636c16bed529313a1c8586d4321c32476c7`. Damit enthielt main auch keinen nachträglichen Squash. Der Arbeitsbaum war vor Beginn sauber. Die nachgereichte Auftragsdatei blieb unverändert und unversioniert.
- **Review** auf `codex/aih-iteration-3-refinement` gegen den vollständigen Stabilisierungsstand mit `git diff 58206ed...HEAD`. Vor einer späteren Integration die Basis erneut abgleichen. Kein Push, PR oder Merge.
- **Ausgangsprüfung** bestand mit 15 Tests, acht strikten OpenSpec-Changes, Typecheck, Biome, Vite und Edge S5/S8 samt mobiler Neuanlage. Der erste HTTP-Test scheiterte innerhalb der Netzsperre. Mit Zugriff auf 127.0.0.1 bestand er ohne Codeänderung.
- Die sechs neuen Changes lagen vor dem Produktcode als Proposal, Design, Aufgaben und Szenarien vor. OpenSpec bleibt Entwicklungswerkzeug im Harness. Das verwaltete Projekt verwendet einzelne Markdown-Revisionen unter aih/. Nach jedem Change liefen Typprüfung, Lint, Build, Tests und strikte Spezifikationsprüfung mit deaktivierter Telemetrie. Nach Korrekturen wurden betroffene Prüfungen wiederholt.

| Change und erster Commit | Lokale Tests | Gegenprobe und Beleg |
|---|---:|---|
| [A · Nachweise](../openspec/changes/order-evidence/specs/order-evidence/spec.md) · a61633c | 19 | A1–A4, V1, V2, S7, F07 |
| [B · Kontext](../openspec/changes/select-project-context/specs/select-project-context/spec.md) · 50720e0 | 20 | B, später B2, S4 und D |
| [C · Modellzugang](../openspec/changes/guard-text-provider/specs/guard-text-provider/spec.md) · 2ffc9f5 | 21 | C, später C2, A1 der Runtime, Browser |
| [D · Refinement](../openspec/changes/refine-together/specs/refine-together/spec.md) · ca15de3 | 23 | Beide D-Fälle, S1–S8 und Edge |
| [E · Bestand](../openspec/changes/inspect-typescript/specs/inspect-typescript/spec.md) · 9e47646 | 24 | E und Edge |
| [F · Zielbild und Graph](../openspec/changes/navigate-coverage/specs/navigate-coverage/spec.md) · 30cc932 | 24 | D1, S3, Edge mit mehr als 30 Nachbarn |

## Akzeptanz und Entscheidungen

### A · Keine Freigabe auf unklarer Basis

Die ersten drei neuen [Regressionstests](../tests/core.test.ts) scheiterten vor der Korrektur reproduzierbar. A1 erhielt Passed statt Failed, A2 fand noch eine wirksame technische Freigabe, A3 vermisste die Ablehnung eines bloßen Titels.

- **A1** importiert auf P1 zuerst den Fehler vom 3. Januar, dann den Erfolg vom 2. Januar. Derselbe Berichtersteller liefert die Sequenzen 3 und 2. Der Fehler bleibt maßgeblich und T1 gesperrt. Der identische Import verändert keine Version. Sequenz 4 belegt eine echte Wiederholung. Eine widersprüchliche Meldung ohne vergleichbare Reihenfolge ergibt Unknown. Der Importzeitpunkt bleibt im bisherigen Feld at. Separat stehen source, runId, sequence, executedAt, basis und SHA-256 des Berichts. Ohne Lauf-ID dient der Digest als Ersatz. Keine Speicherung des vollständigen XML.
- **A2, A4 und V1** prüfen notrun/suppressed, gegensätzliche und unbekannte Angaben, fehlende oder doppelte IDs, deaktivierte Fälle, failure, error, skipped und gewöhnlichen Erfolg. V1 verwendet für die beabsichtigte Laufserie jetzt explizite Sequenzen. Die erste Version setzte stillschweigend die Importfolge mit der Ausführungsfolge gleich. S7 und V1 prüfen verspätete Ergebnisse nach Kriterienänderung.
- **A3** prüft die verbindliche Menge bei Freigabe und Nachweis. Titel, Vorbedingung, Handlung, Erwartung, Datenstand und Quellbezug werden je Fall benannt. Ein ausgegrenzter Test kann nicht ausgeführt werden. Ein Kriterium ohne verbindlichen Fall bleibt offen. S1, I1, I2 und A4 prüfen Altdaten, Konflikte und Wiederaufbau. F07 hält die unabhängige README von relevanten Prüfdateien getrennt.
- Die Quelle ist eine Vertrauensannahme des lokalen Piloten. Weder Zeit noch Sequenz sind signiert. Bei mehreren JUnit-Quellen müssen die maßgeblichen Ergebnisse übereinstimmen. Ein lokaler Erfolg überschreibt keinen importierten Fehler. Bei einem lokalen Misserfolg genügt ein importierter Erfolg ebenfalls nicht. Bei fehlender eindeutiger Reihenfolge ist eine Klärung beim Berichtersteller nötig.

### B und D · Fachlicher Zusammenhang und Übergabe

[Kontextbildung](../src/application/context.ts) folgt Eltern, Kriterien, verbindlichen Tests, harten Voraussetzungen und expliziten Referenzen. Der Grund je Eintrag, ID und Revision, aktuelle Entscheidungen, offene Fragen, Dateibezüge und Fingerabdrücke bleiben sichtbar. Das Budget von 12.000 Zeichen gilt für serialisierte Einträge. Hinweise zu Lücken und ausgelassenen IDs bleiben separat sichtbar. Die lokale Gesamtansicht mit Git-Stand und Historie ist für Menschen und CLI verfügbar. Der zweite Adapter erhält nur den ausgewählten Kontext.

**B und B2** prüfen kleines Budget, fehlenden unabhängigen Task, Änderungen zwischen Start und Antwort und die unabhängige README. Relevante Änderungen verwerfen die Ausgabe. Die globale Schreibprüfung schützt weiterhin vor Überschreiben und kann auch bei unabhängigen Änderungen ein Neuladen verlangen. S4 prüft den globalen Stand bei Wiederaufnahme.

**D** prüft Vermittlerkopie und Sportplatzstorno mit getrennten Testprojekten, abweichender Epic-Regel, Neustart, sechs Vorschlägen, menschlicher Freigabe und neuem Store. Der zweite Adapter benennt Ziel, Entscheidungen, offene Frage, Tests und nächsten Schritt. S2 verweigert direkte HTTP-Freigaben falscher Rollen und von Agenten. D1 hält unabhängige Arbeit frei. Der [Browserablauf](../tests/browser.ts) erfasst die vollständige Vermittler-Story, bestätigt die vier Fragen und speichert Story, Kriterium mit Beispiel und Gegenbeispiel, drei Tests und Task einzeln. Nach erneutem Laden erhält Noah die Übergabe. Die synthetische Quellzuordnung dient der Bedienprobe. Die neue Funktion wurde damit nicht fachlich abgenommen.

Die lokale Demo nutzt wählbare Fragekataloge und eine Vorwahl im Demo-Adapter. Der Kern vergleicht strukturierte Antworten zu derselben Frage in übergeordneten und verknüpften Anforderungen. Abweichende Formulierungen müssen Menschen bewerten. Freitext wird nicht allgemein semantisch auf Widersprüche geprüft. Antworten und Begründungen liegen als Revisionen vor, Konflikte werden daraus neu berechnet. Nicht übernommene Vorschläge bleiben flüchtig. Die App speichert keine Chatprotokolle. Menschliche Eingaben müssen für die Ablage im Projekt geeignet sein.

### C · Kontrollierter Textzugang

[Runtime](../src/application/runtime.ts), [Serveradapter](../src/infrastructure/provider.ts) und [isolierter Worker](../src/infrastructure/isolated.mjs) trennen Fähigkeiten, Transport und Verarbeitung. Anthropic Messages wurde für einen einzelnen Textaufruf mit JSON-Schema gewählt. Das Modell ist auf claude-haiku-4-5 festgelegt. Für einen Austausch sind Anfragenformat und Vorschau, die Ziel- und Modellfreigabe in der Komposition, Worker-Antwortformat und Transporttests gemeinsam zu ändern. Keine Modelllogik im Freigabekern.

- **Tatsächlich geprüft** wurden separate Deno-Prozesse mit verweigerten Berechtigungen und aktiven Lese-, Schreib-, Prozess- und Verbindungsproben. Kein Projektcode wird geladen. Der vertrauenswürdige Node-Server hält den Schlüssel und vermittelt die HTTPS-Anfrage ohne Redirect. Ausschließlich der interne Testpfad erlaubt Loopback mit synthetischem Schlüssel. Die Isolation gilt für den festen Worker. Sie ist keine allgemeine Betriebssystem-Sandbox für beliebige Agentenprogramme.
- **Grenzen** sind ein gleichzeitiger Auftrag, 32.000 Byte Versand, 48.000 Byte Antwort, 1.200 Ausgabetokens, 20 Sekunden Gesamtzeit, vier Sekunden pro Worker, 48 MiB V8-Old-Space und 64 KiB Prozessausgabe. Keine automatische Wiederholung kostenpflichtiger Anfragen. Abbruch stoppt lokales Warten, Prozess und Transport. Die Gegenseite könnte eine Anfrage bereits verarbeitet haben.
- **Simuliert** wurde der Anbieter in [C](../tests/provider.test.ts). Geprüft wurden exakter Inhalt, fehlende Isolation, verbotene Ziele, abweichende Zustimmung, Geheimnismarkierung, ungültiges JSON, Schemafehler, Timeout und Abbruch. [A1 und C2](../tests/runtime.test.ts) prüfen verweigerte Fähigkeiten. Die UI zeigt die tatsächlichen Nutzdaten vor der Freigabe. Die Markierungsprüfung ist heuristisch.
- **Offen** bleibt der optionale Live-Test. Es wurden weder Projektdaten an einen Textanbieter gesendet noch Modellkosten ausgelöst. Anbietererreichbarkeit, aktuelle Modellverfügbarkeit und reale Antwortqualität sind daher unbestätigt.

### E und F · Quellen, Blocker und Ziele

[E](../tests/inspect.test.ts) liest über Git eine gewählte Datei bis 100 KB aus HEAD eines Projekts ohne AIH. Der TypeScript-Syntaxbaum liefert bis zu 30 Funktionen und je 15 Schritte. Die Gegenprobe ändert den Arbeitsbaum und enthält eine Ausnahme auf oberster Ebene. Die Analyse zeigt den Commit, Pfad, Zeile und Symbol des gespeicherten Standes. Unbekannte Aufrufziele bleiben offen. Edge öffnet und verwirft den Entwurf. Die Darstellung ist eine statische Orientierung ohne vollständige Kontrollfluss- oder projektübergreifende Typanalyse.

D1 und S3 prüfen Kette, Wiederfreigabe und Zyklus. Edge öffnet den Pfad T4 → T3 → T2 → T1, springt direkt zu T1 und navigiert nach Erweiterung zur Story 32. Das Zielbild zählt Epic und Stories als Anforderungen, zeigt fehlende Abdeckung und führt zur widersprechenden Story. Technische Freigaben, offene Entscheidungen und Wirkung bleiben getrennt.

## Abschlussprüfung und Reproduktion

Siehe [README](../README.md) für Installation, Demo, optionalen Anbieterzugang und CLI. Mit installierten Entwicklungsabhängigkeiten in PowerShell ausführen.

```powershell
$env:OPENSPEC_TELEMETRY='0'
npm run typecheck
npm run lint
npm run build
npm run spec
npm test
npm run e2e
npm run bench
```

Der Abschlusslauf bestand mit 26 lokalen Tests und null Fehlern. Der Live-Test ist separat und blieb übersprungen. TypeScript, Biome, Vite, alle 14 strikten OpenSpec-Changes und die Browserprüfung bestanden. Die CLI erkannte in einem frischen temporären Demo-Projekt neun gültige Artefakte. Die JSON-Übergabe für T2 enthielt acht Kontexteinträge für Entwicklung. SQLite meldet unter Node 22.18 weiterhin experimentellen Status. Vite meldete beim Ausgangsbuild Hinweise zu Direktiven und Kommentaren in Fremdpaketen.

### Bildschirmbelege

Edge headless, Desktop 1440 × 1000 und Mobilbreite 390 × 844 CSS-Pixel. Ganzseitenaufnahmen können höher sein. Die Ausschnitte von Versand und Bestandsanalyse zeigen jeweils den geprüften Bereich. Die Sichtprüfung führte unter anderem zu klareren Testschritten, einer verständlicheren Zählung der Abdeckung und einem Hinweis zur Konfliktklärung anstelle der Aufforderung, Entwürfe zu erzeugen. Das Bearbeiten einer Story aktualisiert die Fragenvorwahl. Der Modellwähler erhielt einen eindeutigen zugänglichen Namen.

| Bereich | Belege |
|---|---|
| Rollen | [BA](screens/dashboard.png) · [PO](screens/po.png) · [Entwicklung](screens/entwicklung.png) · [QA](screens/qa.png) |
| Neuer Ablauf | [Festlegung](screens/klaerung.png) · [Vorschau ohne Versand](screens/versand.png) · [Frische Sitzung](screens/frische-sitzung.png) · [Konflikt](screens/konflikt.png) |
| Bisheriger Ablauf | [Refinement](screens/refinement.png) · [Übergabe](screens/uebergabe.png) · [Nachweise](screens/nachweis.png) · [Veraltete Abnahme](screens/abnahme.png) |
| Orientierung | [Bestand](screens/bestand.png) · [Zielbild](screens/zielbild.png) · [Blockerpfad](screens/blockerpfad.png) · [Hierarchie](screens/hierarchie.png) · [Abhängigkeiten](screens/abhaengigkeiten.png) · [Traceability](screens/trace.png) |
| Mobil | [Dashboard](screens/mobil.png) · [Vermittlerkopie](screens/kopie-mobil.png) |

### Messung mit 10.000 Artefakten

[Benchmark](../tests/bench.ts) auf Windows mit AMD Ryzen 7 7800X3D, 31 GiB gemeldetem RAM, Node 22.18.0 und Edge 159.0.4402.55. Temporäres Git-Repository mit echten Markdown-Dateien und Ausgangscommit. Fünf Neuaufbauten ohne SQLite-Index im selben Prozess bei unverändertem Betriebssystemcache. Je 30 lokale Abfragen und Schreibvorgänge ohne HTTP und ohne Commit. Der Browser verwendet den echten Server. Nach fünf Aufwärmrunden folgen je 50 Messungen bis zum zweiten Animationsframe mit Prüfung von Titel und Eingabewert. Median und p95 nach aufgerundetem Rang, bei fünf Stichproben entspricht p95 dem Maximum.

| Aktion | Median in ms | p95 in ms | Ziel für p95 |
|---|---:|---:|---|
| Öffnen mit Indexneuaufbau | 4.314,72 | 4.622,86 | – |
| SQLite-Suche | 6,46 | 6,82 | – |
| Graphabfrage | 0,18 | 0,28 | – |
| Revision speichern | 87,03 | 91,40 | – |
| Eingabefeedback | 12,10 | 12,30 | 100 ms erreicht |
| Story öffnen | 12,10 | 12,30 | 300 ms erreicht |

Beide Zielwerte gelten für das geladene Projekt. Eine parallele Hintergrundindexierung, Langzeitbetrieb und eine Studie mit neuen Nutzern wurden nicht geprüft. Die funktionalen Browserproben ersetzen keine solche Studie.

## Migration und Grenzen

1. Vor dem Wechsel Projektstand sichern. Die neuen Felder sind optional. Alte Revisionen bleiben unverändert, ein Index lässt sich nach Serverstopp durch Umbenennen von .git/aih-index.sqlite neu aufbauen. Alte Tests ohne explizite Ausgrenzung zählen als verbindlich. Unvollständige Fälle ergänzen oder ausnehmen und bei geänderter Basis erneut freigeben. Alte Berichte erhalten keine erfundene Sequenz. Ältere Clients mit striktem Schema können neue Felder ablehnen.
2. Automatisch abgeleitete Entscheidungen beruhen auf den deklarierten Beziehungen. Ein nicht deklarierter Einfluss bleibt unerkannt. Die lokale Testidentität ist frei wählbar. Kein Schutz gegen gezielt manipulierte Git-Historien. Die lokale Verarbeitung vertraut der installierten Anwendung, dem Server, den installierten Laufzeiten und der Git-Installation.
3. Der Pilot startet keine autonome Implementierung, führt keine fremden Projektbefehle aus und führt keine Branches zusammen. Mehrbenutzerverwaltung, Multi-Repository-Planung und der Nachweis geschäftlicher Wirkung sind offen.
