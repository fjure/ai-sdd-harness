## ADDED Requirements

### Requirement: Agentenlauf vorbereiten
AIH SHALL Agent, Modell, Rolle, Auftrag und Umgebung trennen und Fähigkeiten vor dem asynchronen Lauf prüfen.

#### Scenario: Regression 6
- **WHEN** ein Demoauftrag abgebrochen wird, fehlschlägt oder eine Fähigkeit fehlt
- **THEN** folgt ein strukturiertes Ergebnis ohne externe Übertragung oder Prozessstart.
