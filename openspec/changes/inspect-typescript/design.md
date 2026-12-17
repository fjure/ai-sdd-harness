## Context
BA benötigt belegbare Hinweise aus bestehenden Projekten.

## Decisions
Nur ausgewählte Git-Objekte statisch lesen. Keine Ausführung.

Der Benutzer wählt ein direkt unter AIH_HOME liegendes Repository und einen relativen Pfad. Git liefert das Objekt aus HEAD. Die Analyse nutzt ausschließlich den Syntaxbaum und lädt keine Projektkonfiguration.

## Risks / Trade-offs
E prüft eine geänderte Arbeitskopie und eine fehlende Funktion. Das Limit von 100 KB pro Quelle begrenzt die synchrone Arbeit.

Grenzen und Gegenproben dokumentiert der Prüfbericht in docs/iteration-3.md.
