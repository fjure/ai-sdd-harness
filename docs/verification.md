# Erstiteration · 17. Dezember 2026

[Prüfbericht der zweiten Iteration mit echten Projektdateien](stabilisierung.md). Die Bilder unter screens zeigen den aktuellen Browserlauf.

Bezug ist [build-local-workflow](../openspec/changes/build-local-workflow/specs/local-workflow/spec.md). Die automatisierten Prüfungen verwenden wechselnde temporäre Projekte und lokale Testrollen. Die Prüfungen erteilen keine fachliche Freigabe für den Pilotbetrieb.

| Szenario | Automatisierte Gegenprobe | Ergebnis |
| --- | --- | --- |
| S1 | tests/core.test.ts · konkurrierender Schreibversuch, neuer Store, Bearbeitung bei gleicher Revisionsnummer | Alte Basis abgewiesen, Historie und Links erhalten, Inhaltsänderung erkannt |
| S2 | tests/core.test.ts · sechs direkte HTTP-Anfragen einschließlich QA, Agent und ungültiger Rolle | Keine Freigabe gespeichert |
| S3 | tests/core.test.ts · T1 → T3 → T1, zyklische Story-Links | Pfad gemeldet, S2 und T4 verfügbar |
| S4 | tests/core.test.ts · zweiter Adapter und danach geänderter Arbeitsbaum | Paket ohne Chat lesbar, alte Basis abgelehnt |
| S5 | tests/core.test.ts und tests/browser.ts · geänderte Antwort, Modellfehler, Tabwechsel | Antwort erhalten, weiterer Vorschlag möglich |
| S6 | tests/core.test.ts · tatsächlicher Aufruf des Beispielcodes | Kein Request bei leerer Eingabe oder Leerzeichen, einer bei gültiger Adresse |
| S7 | tests/core.test.ts · manueller Befund, falsche Zuordnungen, Kopie eines alten Laufs nach Regeländerung | Kein falscher aktueller Beleg, technische und BA-Freigabe historisch |
| S8 | tests/browser.ts · Desktop-Ablauf in Edge und neues Projekt mit 390 px Breite | [Refinement](screens/refinement.png), [Übernahme](screens/uebergabe.png), [Abnahme](screens/abnahme.png) |

## Messung

Windows, AMD Ryzen 7 7800X3D, 31 GiB gemeldeter Arbeitsspeicher, Edge 159.0.4402.55 headless. Aufruf über `npm run bench`. Synthetischer Projektstand mit insgesamt 10.000 Artefakten, bereits geladen und im Browser indiziert. Die Navigation zeigt höchstens 40 Treffer. Fünf Aufwärmrunden und 50 Messungen je Aktion. Die Messung reicht vom synthetischen Input bzw. Klick bis zum zweiten requestAnimationFrame mit Prüfung von Feldwert bzw. Storytitel. Median und p95 sind die 25. und 48. sortierte Beobachtung.

| Aktion | Median | p95 | Vorläufiges Ziel p95 |
| --- | ---: | ---: | ---: |
| Eingabe | 12,2 ms | 17,4 ms | 100 ms |
| Story öffnen | 12,6 ms | 19,0 ms | 300 ms |

Diese Einzelmessung schätzt die Reaktion des bereits geladenen Clients. Die API liefert im Messlauf vorbereitete Daten. Keine Aussage über die physische Bildausgabe, 10.000 Dateien auf der Festplatte oder gleichzeitige Indexierung. Kaltstart, Speichern inklusive Git, Suche, Graphnavigation unter Last, achtstündiger Betrieb, erzwungene Neustarts, echte Nutzerstudien und tatsächliche Verringerung der Rückfragen bleiben offen.
