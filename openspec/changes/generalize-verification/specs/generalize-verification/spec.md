## ADDED Requirements

### Requirement: Prüfverfahren öffnen
AIH SHALL Kontrollierte lokale, manuelle und JUnit-Prüfung mit expliziter Revisionsbindung und Neuzuordnung anbieten.

#### Scenario: Regression 4
- **WHEN** nach einer Kriterienänderung ein früherer Bericht eintrifft
- **THEN** bestätigt er die neue Fassung nie. Erst erneute Zuordnung und Prüfung können sie bestätigen. Passed, Failed, Unknown, Stale, NotExecuted und Skipped bleiben unterscheidbar.
