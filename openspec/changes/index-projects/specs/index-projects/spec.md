## ADDED Requirements

### Requirement: Projekte inkrementell indizieren
AIH SHALL Einen rekonstruierbaren SQLite-Index inkrementell aus Git und Markdown aktualisieren.

#### Scenario: Regression 5
- **WHEN** 10.000 persistierte Artefakte geöffnet, geändert, durchsucht und im Graph navigiert werden
- **THEN** liegen Messwerte vor. Einzeländerungen erfordern keinen erneuten Vollimport und ein Neuaufbau erhält die Historie.
