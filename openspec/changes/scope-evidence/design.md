## Context

Aufbau auf ensure-dependency-integrity.

## Decisions

Inhaltsfingerabdrücke je deklarierter Eingabe, globaler Stand nur für Schreibschutz und Übergabe.

## Risks / Trade-offs

Der globale Hash entwertet Belege auch bei Dokumentationsänderungen. Die Gegenprobe in der Spezifikation schützt den bisherigen Ablauf.

## Umsetzung und Grenzen

Die Testbasis enthält die gesamte Elternkette und Inhaltsfingerabdrücke. Explizite Pfade für Quellen, Prüfskripte und Daten, Datenstand, Laufzeitprofil sowie Node, System und Architektur bestimmen die technische Basis. Unaufgelöste Eingaben verhindern die Anerkennung. Der Arbeitsbaum bleibt Teil der Übergabe. Die Zuordnung ist eine menschlich gepflegte Erklärung, keine automatische Codeanalyse.
