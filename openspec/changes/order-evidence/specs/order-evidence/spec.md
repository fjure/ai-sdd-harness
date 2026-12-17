## ADDED Requirements

### Requirement: Wirksame Nachweise
AIH SHALL Wirksame Nachweise unterstützen. Quellsequenz vor Importzeit. Konflikte ohne Reihenfolge bleiben offen. Optionale Metadaten erhalten Altdaten.

#### Scenario: Wirksame Nachweise 1
- **WHEN** älterer Erfolg nach Fehler eintrifft
- **THEN** Fehler und technische Sperre bleiben, Duplikat erzeugt keinen Eintrag

#### Scenario: Wirksame Nachweise 2
- **WHEN** notrun, suppressed oder widersprüchliche Angaben vorliegen
- **THEN** kein Erfolg zählt, ein gewöhnlicher gültiger Fall ist zulässig

#### Scenario: Wirksame Nachweise 3
- **WHEN** ein Titel neben einem vollständigen Test steht
- **THEN** BA muss ergänzen oder ausgrenzen, mindestens ein verbindlicher Test bleibt
