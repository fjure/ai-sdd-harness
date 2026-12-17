## ADDED Requirements

### Requirement: Bestand erklären
AIH SHALL Bestand erklären unterstützen. Nur ausgewählte Git-Objekte statisch lesen. Keine Ausführung.

#### Scenario: Bestand erklären 1
- **WHEN** ein TypeScript-Ausschnitt eine externe Funktion aufruft
- **THEN** Commit, Pfad, Symbol und fehlender Beleg erscheinen ohne neue Sollregel
