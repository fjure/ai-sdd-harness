# Implementierungsauftrag für AIH · Erster durchgängiger Entwicklungsablauf

Arbeite im aktuellen Repository als verantwortlicher Softwareentwickler. Spezifiziere mit OpenSpec und implementiere anschließend einen lauffähigen, getesteten ersten Stand. Führe die Arbeit bis zur Verifikation aus. Eine Planung allein erfüllt diesen Auftrag nicht.

## 1. Einstieg und Entscheidungsgrundlage

Lies die geltenden Repository-Anweisungen, prüfe Git-Status, vorhandene Architektur, Tests und OpenSpec-Konfiguration. Suche AIH-Entscheidungen.md und AIH_Implementierungskonzept_v2.md im Projekt, insbesondere unter docs/aih/. Die Entscheidungen N01–N12 und F01–F12 sind fachlich maßgeblich. Technische Vorschläge im Konzept sind Arbeitshypothesen. Fehlen die Dokumente, nutze den hier beschriebenen ersten Umfang und benenne die Lücke. Bewahre laufende Änderungen und bestehende Projektkonventionen. Arbeite lokal, kein Push oder Merge.

Nutze den im Projekt verfügbaren OpenSpec-Workflow. Prüfe die lokal unterstützten Befehle. Erstelle oder ergänze eine passende Änderung für den ersten Ablauf mit fachlichem Vorschlag, Design, überprüfbaren Szenarien und kleinen Aufgaben. Lege vor dem Produktcode die erwarteten Ergebnisse und Gegenbeispiele fest. Halte die Spezifikation bei der Umsetzung aktuell. Falls die CLI nicht verfügbar ist, erstelle die entsprechenden Dateien und kennzeichne die noch ausstehende Validierung. Erfinde keine Freigaben.

OpenSpec organisiert die Entwicklung von AIH. Die von Anwendern verwalteten Projektdaten bleiben unabhängig von OpenSpec. Vermische weder die beiden Datenbestände noch ihre Aufgabenlisten.

## 2. Zielbild

AIH ist eine Git-native, modellunabhängige Entwicklungsplattform für Softwareteams. BA und Entwicklung sollen dasselbe Produktziel verstehen. Bei einem Wechsel von Mensch oder Modell muss der nächste Bearbeiter ohne Chatverlauf und ohne handgeschriebenen Übergabeprompt weiterarbeiten können. Die UI zeigt, was gewünscht, umgesetzt, nachgewiesen und fachlich noch offen ist.

Langfristig gehören Greenfield und Brownfield, echte isolierte Agentenläufe, mehrere Repositories, visuelle A/B-Vergleiche mit menschlicher Entscheidung und der fortlaufende Zielabgleich dazu. Implementiere zuerst den folgenden vertikalen Schnitt. Halte spätere Fähigkeiten als priorisierte Folgeänderungen fest.

## 3. Die erste Lieferung

Eine BA öffnet ein neues Projekt, beschreibt ein Produktziel und arbeitet mit einem Assistenten aus einer fachlichen Anforderung prüfbare Kriterien heraus. Der Product Owner genehmigt die Anforderung. Die BA bestätigt die Kriterien. Ein Entwickler übernimmt einen Task und sieht ohne manuelle Kontextarbeit alle relevanten Entscheidungen. Das Team erkennt später, welche Nachweise nach einer Änderung fehlen.

Verwende als austauschbare Beispieldaten ein Antragsformular. Ziel ist weniger Rückfragen. Ein Epic verlangt eine vollständige Bestätigung. Eine Story verhindert das Absenden bei fehlender E-Mail. Ein Task bindet die REST-Schnittstelle im Frontend an. Nichts davon darf im Produktkern fest codiert sein.

Implementiere diesen Ablauf vollständig:

1. Projekt initialisieren oder vorhandenes AIH-Projekt öffnen. Ziel, Epic, Story und Tasks anlegen und bearbeiten. Epic und Story haben jeweils eigenen Nutzen, Umfang, Ausschlüsse, Verantwortliche, Zielbezug und eigene Akzeptanzkriterien. Unvollständige Entwürfe dürfen gespeichert werden.
2. Assistent stellt eine konkrete Rückfrage, etwa zum Umgang mit Leerzeichen. Er schlägt Kriterien und direkt verknüpfte Testfälle mit Vorbedingungen, Handlung und beobachtbarem Ergebnis vor. BA kann jeden Vorschlag ändern, übernehmen oder verwerfen. Verwende einen deterministischen Demo-Adapter, der auch mit veränderten Eingaben arbeitet. Kennzeichne den Demomodus. Kein API-Schlüssel für den lokalen Erststart.
3. Freigaben im Kern prüfen und an konkrete Revisionen binden. Product Owner genehmigt Anforderungen, BA Akzeptanzkriterien, Entwickler Implementierungen. QA liefert Befunde. Agenten dürfen keine Freigaben erteilen. Für die lokale Demo sind klar gekennzeichnete Testidentitäten zulässig. Keine produktive Zugriffssicherheit behaupten.
4. Eine fokussierte Abhängigkeitsansicht zeigt direkte Blocker und die Ursache. Nur echte Voraussetzungen blockieren. Navigierbare Querverweise dürfen Zyklen bilden. Zyklen harter Abhängigkeiten nachvollziehbar melden.
5. Die Aktion „Übernehmen“ erzeugt aus dem aktuellen Projektstand ein lesbares und maschinenlesbares Übergabepaket. Enthalten sind Ziel, Task, relevante Kriterien mit Revisionen, Entscheidungen, Referenzen auf Code und Tests, Änderungen, offene Fragen und nächster Prüfschritt. Fehlende Informationen ausdrücklich markieren. Bei geänderter Basis vor Wiederaufnahme warnen. Übergabe an einen zweiten Demo-Adapter ohne Chatverlauf testen.
6. Einen Beispieltest tatsächlich ausführen und Ergebnis mit Test-ID, geprüfter Revision, Kriterium und Testdatenstand zuordnen. Belege ohne passende Zuordnung bleiben ungeklärt. Einen Entwurf, eine manuelle Angabe und einen tatsächlich ausgeführten Test sichtbar unterscheiden. Keine beliebigen Befehle aus geöffneten Projekten starten. Verwende hierfür ein kontrolliertes Testprojekt.
7. Kriterienänderung demonstrieren. Betroffene alte Freigaben und Nachweise bleiben historisch sichtbar und gelten als veraltet. Unabhängige Tasks laufen weiter. Ein bestandener Test beweist noch keine Verringerung der Rückfragen. Für das Produktziel bleibt die Wirkung offen.

## 4. Architektur und Bedienung

Übernimm einen geeigneten vorhandenen Stack. Bei leerem Repository nutze als reversible Vorgabe TypeScript, Node.js, eine lokale React-Weboberfläche und einen modularen Monolithen. Dokumentiere wichtige Abweichungen kurz. Trenne Fachlogik, Anwendungsfälle, Git-Dateizugriff, Modelladapter und UI. Eine kleine CLI für Validierung und Übergabe nutzt dieselben Anwendungsfälle.

Speichere fachliche Artefakte in sichtbaren, getrennten Markdown-Dateien mit validierten Metadaten unter aih/ im verwalteten Projekt. Nutze stabile IDs und typisierte Beziehungen. Vermeide eine globale Aufgaben- oder Spezifikationsdatei. Prüfe beim Schreiben die erwartete Revision und verhindere stilles Überschreiben. Keine automatischen Commits fremder Änderungen. Der Index muss aus den Dateien rekonstruierbar sein. Lege ein separates Demo-Repository für die Tests an.

Entwirf eine hochwertige, schnelle Arbeitsoberfläche auf Deutsch. Zeige pro Rolle die wichtigste Entscheidung, ihren Grund und eine eindeutige nächste Aktion. Fachlicher Klartext steht im Vordergrund. Details und Quellen sind aufklappbar. Nutze verständliche leere Zustände, Fortschritt, Fehlerbehebung, Tastaturbedienung und sichtbaren Fokus. Verliere bei Navigation oder Fehlern keine Eingaben. Prüfe die tatsächliche Darstellung im Browser und verbessere erkennbare Probleme vor Abschluss.

Externe Modelle sind für den späteren Regelbetrieb vorgesehen. Definiere jetzt den Adaptervertrag und eine Vorschau des tatsächlich ausgewählten Kontexts mit Empfänger und Zweck. Im Demoablauf bleiben Daten lokal. Echte Modellaufrufe und Agentenausführung erst mit separater Sandbox, kontrollierten Werkzeugen, Projektregeln und geprüftem ausgehendem Kontext aktivieren. Ein Worktree allein isoliert keine Prozesse.

## 5. Nachweise vor Abschluss

Schreibe automatisierte Tests für folgende Fälle und dokumentiere die Zuordnung zu den OpenSpec-Szenarien.

- Ungültige Rollen und Agenten können Freigaben auch über direkte API-Aufrufe nicht setzen.
- Leere oder nur aus Leerzeichen bestehende E-Mail erzeugt im Beispiel keinen Request. Eine gültige Adresse bei sonst vollständigem Formular erzeugt genau einen.
- Ein alter Testlauf wird nach Änderung eines Kriteriums auch bei verspätetem Import nicht als aktueller Nachweis akzeptiert.
- Ein veralteter Schreibversuch überschreibt keine neuere Änderung. Ein Neustart und der Neuaufbau des Index erhalten IDs, Beziehungen und Freigabehistorie.
- Ein harter Zyklus blockiert nur die betroffene Planung. Eine unabhängige Story bleibt bearbeitbar.
- Die zweite Demo-Identität übernimmt ohne Chatverlauf. Ein Modellfehler lässt Entwürfe und UI bedienbar.
- Ein Browser-E2E-Test deckt den Weg vom Ziel bis zum veralteten Nachweis ab. Halte Screenshots von Refinement, Übergabe und Abnahme fest.

Führe Build, Typprüfung, Lint, Tests und verfügbare OpenSpec-Validierung aus. Behebe Fehler innerhalb des Auftrags. Falls praktikabel, miss die Reaktionszeit und das Öffnen einer Story mit 10.000 Artefakten. Vorläufige p95-Ziele sind 100 ms für sichtbares Eingabefeedback und 300 ms für eine indizierte Story. Dokumentiere Hardware und Messverfahren. Nicht durchgeführte Last-, Langzeit- und Nutzertests bleiben offen.

## 6. Übergabe

Liefere ein startbares Projekt mit README, reproduzierbaren Installations- und Startbefehlen, Demo-Daten und einem kurzen Rundgang. Gib zum Abschluss die geänderten Bereiche, tatsächliche Testergebnisse, Grenzen des Demomodus und offene Entscheidungen an. Priorisiere die nächsten OpenSpec-Änderungen für Sandbox und externe Modelle, lesende Brownfield-Codeanalyse mit Quellen, Multi-Repository-Nachweise und visuelle A/B-Vergleiche. Markiere nur nachweislich umgesetzte Aufgaben als erledigt.
