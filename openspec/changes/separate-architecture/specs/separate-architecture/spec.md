## ADDED Requirements

### Requirement: Schichten trennen
AIH SHALL Domain und Anwendung über Ports von Infrastruktur, Oberfläche und Demo trennen. Einstieg und Ansichten modularisieren.

#### Scenario: Regression 1
- **WHEN** ein Import vom Kern zur Demo hinzukommt
- **THEN** scheitert die Architekturprüfung. Bestehende Markdown-Historien bleiben lesbar.
