## Context
Startprompt und N01–N12/F01–F12 begrenzen den ersten Schnitt. Git ist die führende Quelle. OpenSpec verwaltet ausschließlich AIH-Änderungen.

## Goals / Non-Goals
Durchgängiger lokaler Rollenwechsel mit beobachtbaren Gegenproben. Kein Agentenprozess, kein automatisches Zusammenführen, keine Aussage über Geschäftswirkung.

## Decisions
- TypeScript-Monolith mit gemeinsamem Fachkern für HTTP und CLI. Lokaler Webclient für kurze Iterationen (N03/N12).
- Getrennte Markdown-Versionen je ID mit JSON-Metadaten. Append-only unter exklusiver Schreibsperre, Vergleich des gelesenen Stands vor Veröffentlichung. Rekonstruierbarer Speicherindex statt zweiter Datenquelle.
- Abhängige Entscheidungen über konkrete Revisionen ableiten. Harte Task-Kanten getrennt von Querverweisen. Fachkontext über Elternbeziehungen.
- Modelle erhalten ausschließlich Vorschauobjekte. Fest eingebauter Test mit Request-Beobachter und versionierten Daten, keine Projektskripte.
- Ein lokales Projektverzeichnis pro Arbeitsbereich, keine freien Dateipfade im Browser.

## Risks / Trade-offs
Testrollen sind umschaltbar. Dateien setzen vertrauenswürdige lokale Bearbeiter voraus. Vollständiges Einlesen kostet bei großen Historien Zeit. Sandbox und externe Weitergabe bleiben gesperrt.

## Migration Plan
Leeres Projekt oder separates Demo-Git initialisieren. Rückbau durch Entfernen der Anwendung bei Erhalt der Projektdaten.
