# AIH Studio

Lokaler Pilot einer AI Engineering Harness. Eine BA konkretisiert eine Anforderung, Produkt und Entwicklung entscheiden über konkrete Fassungen, QA hält Beobachtungen fest. Die Übergabe funktioniert ohne Chatverlauf.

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

```sh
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
npm run spec
```

E2E und Benchmark verwenden Edge headless, alternativ den installierten Browserkanal über AIH_BROWSER auswählen. E2E aktualisiert die drei Screenshots. Tests verwenden frische temporäre Git-Projekte. [Prüfprotokoll und Zuordnung](docs/verification.md) · [OpenSpec-Änderung](openspec/changes/build-local-workflow/proposal.md) · [Folgeänderungen](docs/roadmap.md)

## Betrieb und Grenzen

- Testidentitäten sind frei wählbar. Keine produktive Authentifizierung, keine echten Modelle, Agentenprozesse oder externen Übertragungen. Projektdateien sind eine lokale Vertrauensgrenze. Wer Schreibzugriff auf Git hat, kann auch Historien manipulieren.
- Jede Revision und jede Entscheidung liegt separat unter aih/ als Markdown mit einzeiligen JSON-Metadaten zwischen Trennlinien. Git-Commits, Review und Merge bleiben in menschlicher Hand. Keine automatische Ablage von Übergabedateien. Die CLI kann das Paket ausgeben. Die Versionsbasis umfasst das gesamte Projekt, ein Konflikt verlangt einen expliziten Vergleich vor erneutem Speichern.
- Den laufenden Server mit Strg+C beenden. Nach hartem Abbruch eine verbliebene aih/.write erst nach Prüfung auf aktive Schreiber manuell entfernen. Bei ungültigen Dateien zeigt die CLI Validierungsfehler. Vor Wiederherstellung aus Git ungesicherte Bearbeitungen sichern.
- Der Test führt ausschließlich die eingebaute Formularfunktion aus. Neue Regeln, Testversionen und echte REST-Integrationen benötigen einen passenden geprüften Runner. Manuelle Angaben bleiben ungeklärt. Ein grüner Test ersetzt keine fachliche Entscheidung.
- Das Laufzeitmodell ist auf kleine lokale Projekte ausgelegt. Bei Zugriffen liest der Server die Markdown-Historie neu ein und bildet eine Prüfsumme über Projektdateien außerhalb von .git, aih, dist und node_modules. Eine Codeänderung entwertet konservativ alle technischen Belege dieses Projekts. Das Paket enthält Dateinamen und Hashes, keinen anwendbaren Git-Patch. Offene Fragen und fehlende Zuordnungen sind sichtbar.
- OpenSpec 2.0.0 ist als Entwicklungswerkzeug fixiert. Der npm-Override hebt cross-spawn auf 7.1.2 an. Die verwalteten Git-Projekte benötigen kein OpenSpec.
