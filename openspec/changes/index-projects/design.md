## Context

Aufbau auf generalize-verification.

## Decisions

Abgeleiteter lokaler Cache mit explizitem Abgleich für externe Änderungen.

## Risks / Trade-offs

Wiederholtes Einlesen belastet Interaktionen. Die Gegenprobe in der Spezifikation schützt den bisherigen Ablauf.

## Umsetzung und Grenzen

SQLite unter .git speichert abgeleitete Dokumente, Dateistempel, Inhaltswerte und Hierarchie. Die Anwendung importiert eigene Schreibvorgänge einzeln. Externe Ereignisse markieren den Stand zum Abgleich. Der Schreibschutz prüft die alte Datei auch synchron. Öffnen, Übernehmen und Entscheidungen gleichen Quellen neu ab. Die HTTP-Antwort enthält weiterhin den Gesamtstand. Kaltstart und Speichern werden getrennt von Browserzeiten gemessen.
