## ADDED Requirements

### Requirement: Kontext mit Herkunft
AIH SHALL Kontext mit Herkunft unterstützen. Relevante Revisionen und Dateihashes statt globalem Projektstand vergleichen. Budget in Zeichen.

#### Scenario: Kontext mit Herkunft 1
- **WHEN** eine referenzierte Quelle während der Analyse wechselt
- **THEN** Ergebnis verfällt, unabhängige README bleibt wirkungslos

#### Scenario: Kontext mit Herkunft 2
- **WHEN** das Budget knapp ist
- **THEN** Kürzungen und Pflichtlücken erscheinen in der Vorschau
