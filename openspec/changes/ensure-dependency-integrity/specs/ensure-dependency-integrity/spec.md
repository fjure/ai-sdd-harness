## ADDED Requirements

### Requirement: Abhängigkeiten absichern
AIH SHALL Nur harte Voraussetzungen transitiv prüfen und Freigabehistorie getrennt anzeigen.

#### Scenario: Regression 2
- **WHEN** nach Freigabe T1 bis T3 in der Kette T1 → T2 → T3 → T4 T1 geändert wird
- **THEN** scheitern Übernahme und Fortsetzung mit Ursachenpfad bis zur Wiederherstellung. Unabhängige Tasks bleiben frei.
