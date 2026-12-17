## ADDED Requirements

### Requirement: Kontrollierter Modellzugang
AIH SHALL Kontrollierter Modellzugang unterstützen. Getrennter Prozess ohne Projektzugriff, Transport nur durch festen Serveradapter. Kein Versand bei fehlender Isolation.

#### Scenario: Kontrollierter Modellzugang 1
- **WHEN** Ziel, Fähigkeit, Markierung oder Isolation unzulässig ist
- **THEN** der Versand unterbleibt

#### Scenario: Kontrollierter Modellzugang 2
- **WHEN** die Antwort verspätet oder ungültig ist
- **THEN** kein Entwurf wird gespeichert und Abbruch bleibt möglich

#### Scenario: Externer Auftrag ohne passende Fähigkeit
- **WHEN** der vermittelte Adapter eine Übergabe statt einer Textanalyse anfordert
- **THEN** erfolgt auch bei einer entsprechend weit gefassten Agentenrolle kein Aufruf
