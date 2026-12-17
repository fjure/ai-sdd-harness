## Context

Aufbau auf scope-evidence.

## Decisions

Adapter liefern typisierte Ergebnisse. QA dokumentiert, BA entscheidet über die Zuordnung.

## Risks / Trade-offs

Eine einzelne Formularprüfung genügt nicht. Die Gegenprobe in der Spezifikation schützt den bisherigen Ablauf.

## Umsetzung und Grenzen

Der BA bestätigt nach einer Änderung die exakten Testrevisionen. QA kann einen manuellen Befund ohne Prüfaussage speichern oder mit Beobachtung und Urteil einen Nachweis erzeugen. JUnit benötigt eine eindeutige Test-ID und die beim Lauf erfasste Basis. Alte und ungebundene Berichte werden abgewiesen. Fehler im Testsystem bedeuten Unknown. Nur Passed belegt einen Test.
