## Context

Aufbau auf separate-architecture.

## Decisions

Pfadprüfung mit Zyklenerkennung und erneuter Auswertung des aktuellen Nachweises.

## Risks / Trade-offs

Direkte Entscheidungen verdecken indirekte Sperren. Die Gegenprobe in der Spezifikation schützt den bisherigen Ablauf.

## Umsetzung und Grenzen

Die eigene Entscheidung und die Ausführbarkeit werden getrennt ermittelt. Ein Freigabeereignis bleibt unverändert gespeichert. Seine aktuelle Wirksamkeit verlangt einen passenden Stand, gültige Nachweise und erfüllte Vorgänger. Die Tiefensuche prüft nur requires, meldet Kreis oder Ursache pro direktem Ast und merkt sich erledigte Knoten. T2 bindet T1 direkt. T3 kann nach erneuter Freigabe von T2 wieder wirksam sein, weil die Revision von T2 unverändert blieb.
