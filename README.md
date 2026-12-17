# AIH Studio

Lokaler Pilot einer AI Engineering Harness. Eine BA konkretisiert eine Anforderung, Produkt und Entwicklung entscheiden über konkrete Fassungen, QA hält Beobachtungen fest. Die Übergabe funktioniert ohne Chatverlauf.

[Prüfbericht Iteration 3](docs/iteration-3.md) · [Klärung](docs/screens/klaerung.png) · [Konflikt](docs/screens/konflikt.png) · [Übergabe](docs/screens/frische-sitzung.png)

## Start

Erprobt mit Node 22.18, npm 10.9, Git und Microsoft Edge unter Windows. Im Projektverzeichnis ausführen.

```sh
npm ci
npm run build
npm start
```

[Arbeitsbereich öffnen](http://127.0.0.1:4173). Der Server bindet nur an 127.0.0.1. PORT ist optional. Nach Änderungen am Client erneut bauen. Kein Modellschlüssel erforderlich.

Bei leerem Arbeitsbereich erzeugt der Server einmalig ein eigenständiges Git-Repository unter `.workspace/Demo`. Über **Neues Projekt** startet man leer. Als BA nacheinander Ziel, Epic und Story anlegen. Den Stift zum Bearbeiten verwenden. „Später“ hält Formulardaten im selben Browser-Tab vor. Das Projektmenü öffnet vorhandene Projekte. Über AIH_HOME kann ein anderer übergeordneter Ordner mit lokalen Git-Projekten gewählt werden, z. B. in PowerShell `$env:AIH_HOME='C:\Arbeit\AIH'`. Nur vertrauenswürdige Projekte mit eigenem .git-Verzeichnis und aih/-Ordner verwenden.

## Rundgang durch die Demo

1. **BA** öffnet S1 und wählt „Leerzeichen gelten als leer.“. In der Kontextvorschau Empfänger und Daten prüfen, Vorschläge erstellen, zuerst Kriterium und dann Test über „Prüfen & übernehmen“ speichern. Für den ausführbaren Beispiellauf die vorgeschlagenen Felder unverändert lassen. Alternativ eigene Varianten erarbeiten und als Entwurf speichern.
2. **Product Owner** gibt in Refinement die Story frei. Zur **BA** wechseln und das Kriterium freigeben. Das eigene Epic-Kriterium über die vollständige Bestätigung bleibt offen.
3. **Entwicklung** wählt T2, dann „Übernehmen“. Markdown und JSON aufklappen. „An Noah übergeben“ startet die zweite lokale Demo-Identität. T3 zeigt, warum T1 und T2 zuerst technisch geprüft werden müssen. T4 bleibt unabhängig.
4. **QA** öffnet Abnahme, erfasst optional einen manuellen Befund und wählt „Test ausführen“. Erwartet sind zwei Feldhinweise und 0 / 0 / 1 Aufrufe des kontrollierten Request-Callbacks. Es erfolgt kein Netzwerkversand an ein Backend. Die **Entwicklung** prüft unter Arbeitsplan T2 und kann die Implementierung freigeben.
5. Als **BA** in Abnahme K2 bearbeiten, z. B. Folgeanträge ausnehmen. Die frühere Erwartung bleibt in den Details erhalten. Freigabe und Test sind veraltet. Auch die technische Entscheidung in T2 gilt nur noch historisch. Die unveränderte Story behält ihre eigene PO-Freigabe. Die Wirkung bleibt bis zur Messung im Betrieb offen.

[Refinement](docs/screens/refinement.png) · [Übergabe](docs/screens/uebergabe.png) · [Abnahme nach Änderung](docs/screens/abnahme.png)

## CLI und Prüfungen

```powershell
npm run aih -- init MeinProjekt
npm run aih -- demo Beispiel
npm run aih -- validate Beispiel
npm run aih -- handoff Beispiel T2
npm run aih -- handoff Beispiel T2 --json
npm run typecheck
npm run lint
npm test
npm run build
npm run e2e
npm run bench
$env:OPENSPEC_TELEMETRY='0'
npm run spec
```

E2E und Benchmark verwenden Edge headless, alternativ den installierten Browserkanal über AIH_BROWSER auswählen. E2E aktualisiert die Browserbilder unter docs/screens. Der Benchmark erzeugt ein eigenes temporäres Git-Repository mit 10.000 Dateien und mehreren Indexkopien. Tests verwenden frische temporäre Git-Projekte. [Prüfprotokoll und Zuordnung](docs/verification.md) · [OpenSpec-Änderung](openspec/changes/build-local-workflow/proposal.md) · [Folgeänderungen](docs/roadmap.md)

## Betrieb und Grenzen

- Testidentitäten sind frei wählbar. Keine produktive Authentifizierung. Der Standardbetrieb verwendet lokale Demo-Adapter. Der optionale Textzugang ist unten beschrieben. Projektdateien sind eine lokale Vertrauensgrenze. Wer Schreibzugriff auf Git hat, kann auch Historien manipulieren.
- Jede Revision und jede Entscheidung liegt separat unter aih/ als Markdown mit einzeiligen JSON-Metadaten zwischen Trennlinien. Git-Commits, Review und Merge bleiben in menschlicher Hand. Keine automatische Ablage von Übergabedateien. Die CLI kann das Paket ausgeben. Die Versionsbasis umfasst das gesamte Projekt, ein Konflikt verlangt einen expliziten Vergleich vor erneutem Speichern.
- Den laufenden Server mit Strg+C beenden. Nach hartem Abbruch eine verbliebene aih/.write erst nach Prüfung auf aktive Schreiber manuell entfernen. Bei ungültigen Dateien zeigt die CLI Validierungsfehler. Vor Wiederherstellung aus Git ungesicherte Bearbeitungen sichern.
- Die lokale Testausführung ist auf den fest eingebauten Demotest begrenzt. Die Quelldatei liegt jetzt in src/demo/example.ts. Der frühere Projektbezug src/example.ts#submit bleibt als logischer Name erhalten.
- Der SQLite-Index liegt im jeweiligen Git-Verzeichnis unter .git/aih-index.sqlite. Zum Neuaufbau den Server beenden, die Indexdatei umbenennen und das Projekt erneut öffnen. Die Markdown-Dateien bleiben maßgeblich. Node 22.18 kennzeichnet SQLite als experimentell.
- OpenSpec 2.0.0 ist als Entwicklungswerkzeug fixiert. Der npm-Override hebt cross-spawn auf 7.1.2 an. Die verwalteten Git-Projekte benötigen kein OpenSpec.

## Übersicht, Graph und Nachweise

Die Übersicht wechselt mit der Testrolle. Über eine blockierte Aufgabe führt der Graph zu den Voraussetzungen. Hierarchie zeigt Eltern und Kinder, Traceability führt zu Kriterien, Tests, Quellen und dem Verlauf.

Für eigene Prüfungen als BA ein Kriterium mit Beispiel und Gegenbeispiel sowie einen Test mit Vorbedingung, Handlung, Erwartung, Datenstand und Quelldatei anlegen. Projektpfade mit Schrägstrichen relativ zum Projektstamm angeben, mehrere Dateien mit Komma trennen. Testdateien, Datendateien und Laufzeitprofil bei Bedarf ergänzen. Unbekannte oder fehlende Quellen verhindern einen aktuellen Nachweis. Nach einer Kriterienänderung prüft die BA die angezeigten Testrevisionen und bestätigt die Zuordnung erneut.

Unter **Abnahme** kann QA einen Befund ohne Bewertung festhalten. Für einen manuellen Nachweis die Beobachtung im Test erfassen und ein Urteil wählen. Für JUnit vor Ausführung die angezeigte Basis an den vertrauenswürdigen Berichtersteller übergeben. Er muss sie bereits beim Lauf in den Testfall schreiben. Keine alten Berichte nachträglich ergänzen.

```xml
<testsuite>
  <testcase name="P1" aih-basis="BEIM_LAUF_ERFASSTE_BASIS"/>
</testsuite>
```

Das XML in das Eingabefeld kopieren und **JUnit importieren** wählen. Unterstützt werden testsuite und testsuites mit direkt enthaltenen Suiten, eine eindeutige Test-ID, maximal 200.000 Zeichen und keine DTD. Fehler, fachliches Scheitern und übersprungene Tests bleiben unterscheidbar. Bei wiederholten Läufen zusätzlich am testcase die stabile Quelle, eine eindeutige Lauf-ID, die aufsteigende ganzzahlige Quellsequenz und optional die Ausführungszeit setzen. Zum Beispiel `aih-source="build" aih-run="build-42" aih-sequence="42" timestamp="2026-01-03T12:00:00Z"`. Dieselbe Sequenz darf innerhalb einer Quelle nicht für unterschiedliche Läufe wiederverwendet werden. Widersprüche ohne vergleichbare Reihenfolge bleiben ungeklärt. Der Importzeitpunkt und ein XML-Datum entscheiden die Reihenfolge nicht. Die Metadaten sind nicht signiert. Der lokale Pilot setzt vertrauenswürdige Berichte voraus.

[Prüfbericht zur Stabilisierung](docs/stabilisierung.md)

## Rundgang durch Iteration 3

1. Für ein frisches Beispiel mit `npm run aih -- demo Pilot3` ein Projekt anlegen und nach dem Start **Pilot3** öffnen. Als BA die Story **Bestätigung anzeigen** bearbeiten. Als Titel „Kopie der Antragsbestätigung“ und als Beschreibung „Als Vermittler möchte ich eine Kopie der Antragsbestätigung erhalten, um den Abschluss zu dokumentieren.“ speichern. Nutzen und Ausschlüsse des Beispiels fachlich prüfen.
2. Unter **Versand und Zustellung** jede Frage mit Begründung bestätigen. Als synthetische Beispiele eignen sich Versand auf Wunsch, Profiladresse, Hinweis bei fehlender Adresse und sichtbare Fehlermeldung. Für ein anderes Beispiel „Sportplatz stornieren“ verwenden und den Fragenkatalog **Frist und Ausnahme** wählen. Bei abweichenden Festlegungen im Epic zeigt die Story beide Quellen. Antworten über „ändern“ korrigieren.
3. **Vorschläge erstellen** und einzeln bearbeiten. Zuerst Story und Kriterium, danach die drei Tests und den Task übernehmen. In jedem Test den tatsächlichen Quellpfad und Testdatenstand ergänzen. Ein Test ohne diese Angaben lässt sich als Entwurf ausgrenzen. Mindestens ein vollständiger verbindlicher Test bleibt erforderlich. Die Demo-Formularprüfung belegt die neuen Regeln nicht.
4. Als Product Owner die Story prüfen und freigeben. Als BA die Beispiele und verbindlichen Tests prüfen und das Kriterium freigeben. Neu laden, Projekt wieder auswählen und als Entwicklung den neuen Task öffnen. **Übernehmen** zeigt die Vorschau. **An Noah übergeben** gibt nur die ausgewählten Einträge an den zweiten lokalen Adapter. Fehlende Beobachtungen und die Wirkung bleiben offen.
5. Als BA unter **Bestehenden Code verstehen** den Ordnernamen eines Git-Projekts direkt unter AIH_HOME und eine darin versionierte TypeScript-Datei angeben. Der Bereich liest eine Datei aus HEAD. Eine ausgewählte Story kann einen Hinweis als bearbeitbaren Kriterienentwurf aufnehmen. Beim Öffnen ohne vorhandenes AIH-Projekt erzeugt der Server für die Oberfläche ein separates Demo-Projekt.

## Optionaler externer Textzugang

Der lokale Rundgang benötigt keinen Schlüssel. Für einen freigegebenen Betrieb auf dem Server **ANTHROPIC_API_KEY** aus der eigenen Geheimnisverwaltung in die Prozessumgebung geben und **AIH_EXTERNAL** auf `claude-haiku-4-5` setzen. Keine Schlüssel in Projektdateien oder die UI eintragen. Im Refinement explizit Anthropic auswählen, Empfänger und Versandinhalt prüfen und Daten und Kosten für genau diesen Aufruf freigeben. Nur den externen Regel- und Testentwurf unterstützt dieser Adapter. Der Fragekatalog und die Übergabe bleiben lokal.

Die Deno-Abhängigkeit wird durch npm installiert. Ohne bestandene Isolationsproben bleibt der Versand gesperrt. Kein automatischer Wiederholungsversuch. Ein Abbruch kann eine bereits versandte Anfrage oder Kosten beim Anbieter nicht zurücknehmen. Eine Markierungsprüfung ersetzt keine Datenfreigabe. Für die optionale kostenpflichtige Integrationsprobe erst nach Freigabe zusätzlich **AIH_LIVE** auf `synthetic-approved` setzen und `node_modules/.bin/tsx --test tests/provider.test.ts` ausführen. Anschließend die Freigabevariable entfernen. Im normalen Testlauf muss sie fehlen.
