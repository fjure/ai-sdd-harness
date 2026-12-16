## ADDED Requirements

### Requirement: Revisionssichere Projekte
AIH SHALL Entwürfe und typisierte Beziehungen getrennt in Git-Projekten speichern.

#### Scenario: S1 Wiederaufbau
- **WHEN** zwei Bearbeiter denselben Stand ändern und der Index neu startet
- **THEN** scheitert der zweite Schreibversuch und IDs, Links sowie Freigaben bleiben erhalten

### Requirement: Menschliche Entscheidungen
AIH SHALL Anforderungen nur durch PO, Kriterien durch BA und Implementierungen durch Entwicklung freigeben lassen.

#### Scenario: S2 Direkter Aufruf
- **WHEN** QA, Agent oder falsche Rolle eine Freigabe anfordert
- **THEN** verweigert der Kern diese auch über HTTP

### Requirement: Fokussierte Planung
AIH SHALL nur explizite Voraussetzungen als Blocker auswerten.

#### Scenario: S3 Zyklus
- **WHEN** harte Kanten einen Kreis bilden
- **THEN** erscheint der Pfad und unabhängige Stories sowie zyklische Querverweise bleiben nutzbar

### Requirement: Refinement und Übergabe
AIH SHALL lokale Kontextvorschau, veränderbare Vorschläge und revisionierte Übergabe ohne Chat anbieten.

#### Scenario: S4 Wechsel
- **WHEN** ein zweiter Adapter einen Auftrag übernimmt
- **THEN** erhält er Ziel, Entscheidungen, Kriterien, Quellen, Änderungen, Lücken und Prüfschritt und eine geänderte Basis erzeugt eine Warnung

#### Scenario: S5 Störung
- **WHEN** der Adapter fehlschlägt
- **THEN** bleiben Eingaben und Navigation verfügbar

### Requirement: Nachweisbindung
AIH SHALL nur passend zugeordnete ausgeführte Tests als technische Nachweise zählen.

#### Scenario: S6 Kontrolliertes Formular
- **WHEN** die Adresse leer, nur Leerraum oder gültig ist
- **THEN** beobachtet der Test null, null beziehungsweise genau einen Request und bei fehlender Adresse einen Hinweis

#### Scenario: S7 Verspätetes Ergebnis
- **WHEN** ein Kriterium nach dem Lauf geändert und der alte Lauf erneut eingelesen wird
- **THEN** bleiben frühere Entscheidungen und Ergebnisse historisch, die aktuelle Abnahme und die Wirkung offen

#### Scenario: S8 Browser
- **WHEN** das Team vom Ziel über Refinement und Übernahme zum Test und zur Änderung navigiert
- **THEN** zeigt die Abnahme den veralteten Nachweis und die unabhängige Arbeit bleibt zugänglich
