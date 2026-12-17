## Context

Aufbau auf index-projects.

## Decisions

Lokale Ausführungsgrenze und Abbruchsignal, bestehende Kontextvorschau erhalten.

## Risks / Trade-offs

Synchrone Adapter kennen keinen Abbruch. Die Gegenprobe in der Spezifikation schützt den bisherigen Ablauf.

## Umsetzung und Grenzen

Ein Auftrag benennt Agent, Rolle, Fähigkeit, Zweck, Eingabe und lokale Umgebung. Der asynchrone Modelladapter benennt seine Fähigkeiten. Der Dispatcher erlaubt ausschließlich Demo ohne Netzwerk und Prozesse. Ein AbortSignal beendet das Warten und informiert den Adapter. Es gibt keine Prozessisolation und keine garantierte Beendigung fremden Codes. Deshalb bleiben externe Adapter ausgeschlossen.
