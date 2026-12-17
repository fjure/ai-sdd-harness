## Context

Aufbau auf build-local-workflow.

## Decisions

Komposition am Einstieg, unveränderte Dateipfade der Projektdaten.

## Risks / Trade-offs

Demo-Importe erschweren unabhängige Prüfung. Die Gegenprobe in der Spezifikation schützt den bisherigen Ablauf.

## Umsetzung und Grenzen

Domain hält Schema und Graph. Application definiert Repository, Prüfungen und Aufträge. Infrastructure implementiert Dateizugriff und Import. Demo liefert Beispieldaten und lokale Modelle. Die Komposition in src/composition.ts verdrahtet sie. React nutzt eigene Ansichten für Refinement, Abnahme, Graph und Übersicht. Architekturtests prüfen die lokalen Importgrenzen. Änderungen am Projektformat sind additiv.
