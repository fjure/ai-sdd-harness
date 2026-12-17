## Context
QA benötigt verlässliche Laufstände. BA bestimmt den verbindlichen Testumfang.

## Decisions
Quellsequenz vor Importzeit. Konflikte ohne Reihenfolge bleiben offen. Optionale Metadaten erhalten Altdaten.

Der Importzeitpunkt bleibt at. source, runId, sequence, executedAt und digest ergänzen die Ausführungsbasis. Die bestehende Sperre umfasst auch den Vergleich auf identischen Digest. Ein ungeklärter Lauf kann keine technische Entscheidung stützen.

## Risks / Trade-offs
A1 bis A4 und V1 prüfen die Reihenfolge, Wiederholungen, widersprüchliche Attribute und Wiederaufbau. Vorhandene Tests sind standardmäßig verbindlich.

Grenzen und Gegenproben dokumentiert der Prüfbericht in docs/iteration-3.md.
