## Context
Externe Textvorschläge benötigen Isolation und eine exakte Vorschau.

## Decisions
Getrennter Prozess ohne Projektzugriff, Transport nur durch festen Serveradapter. Kein Versand bei fehlender Isolation.

Ein Worker mit verweigerten Deno-Berechtigungen prüft den Auftrag und verarbeitet die Antwort. Ausschließlich der Server vermittelt die konfigurierte HTTPS-Anfrage. Jede Freigabe bindet die Vorschau bytegenau. Keine Wiederholung ohne neue Freigabe.

## Risks / Trade-offs
Der erste Anbieter ist Anthropic Messages. C prüft mit synthetischen Daten und lokalem Server. Eine reale Übertragung braucht Serverkonfiguration und menschliche Zustimmung.

Grenzen und Gegenproben dokumentiert der Prüfbericht in docs/iteration-3.md.
