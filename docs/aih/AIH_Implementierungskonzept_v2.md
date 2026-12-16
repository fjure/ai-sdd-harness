# AIH · Implementierungskonzept v2.0

16. Dezember 2026 · Architekturentwurf für die Diskussion im Team. Grundlage sind die Entscheidungen N01–N12 und F01–F12. Technische Ausgestaltung und Reihenfolge sind Vorschläge. Es gibt noch keine Implementierung.

## 1. Produktversprechen

Ein Softwareteam formuliert gemeinsam, welche Wirkung eine Änderung haben soll. AIH hält diese Absicht vom ersten Gespräch bis zur Abnahme sichtbar. Bei einem Wechsel von Mensch, Agent oder Modell kann die nächste Person auf dem geprüften Stand weiterarbeiten, ohne einen Übergabeprompt zu schreiben.

Die erste Oberfläche beantwortet drei Fragen. Was wollen wir erreichen? Was ist davon belegt? Wer muss als Nächstes was entscheiden? BA, Entwicklung, QA, Design und Produktverantwortliche arbeiten an denselben versionierten Inhalten. Ein verständlicher Einstieg erklärt Nutzen, Begriffe, Beispiele, Entscheidungen und offene Konflikte. Technische Details sind bei Bedarf über Code und Tests erreichbar.

## 2. Fachmodell und Abschlussregeln

| Ebene | Inhalt | Was den Abschluss bestimmt |
|---|---|---|
| Produktziel | Zielgruppe, gewünschte Wirkung, Grenzen, Referenzen | Verantwortliche bewerten die Wirkung anhand vereinbarter Beobachtungen |
| Epic / Feature | Eigenes Ziel, Nutzen, Umfang, Ausschlüsse, eigene Akzeptanzkriterien, Beispiele, Verantwortliche und Bezug zum Produktziel | Erforderliche Stories und übergreifende Kriterien sind abgenommen |
| Story | Dieselben fachlichen Pflichtangaben auf Ebene eines konkreten Nutzerablaufs | Erforderliche Tasks, aktuelle Nachweise je Kriterium und Freigaben liegen vor |
| Task | Technischer Auftrag, Grenzen, Abhängigkeiten, erwartetes Ergebnis und Prüfschritte | Ergebnis und auftragsbezogene Prüfungen liegen vor |
| Ausführung | Bearbeiter, Eingangsrevisionen, Rechte, Budget, Änderungen und Ergebnis | Lauf ist beendet, fehlgeschlagen oder unterbrochen |

Die Oberfläche erlaubt Aufträge für Epic, Story und Task. Als technische Voreinstellung zerlegt AIH größere Aufträge in ausführbare Tasks. Ein Task kann mehrere Läufe haben. Optionale Subtasks bleiben möglich. Kleine Bugfixes brauchen keine künstliche Hierarchie. Ein grüner Task schließt keine Story automatisch ab.

Jedes Akzeptanzkriterium besitzt eine eigene stabile ID, eine Revision, eine fachliche Aussage, Beispiele, Gegenbeispiele und eine Prüfmethode. Mehrere Tests dürfen dasselbe Kriterium prüfen. Ein Test darf mehrere Kriterien belegen, wenn die jeweils relevante Beobachtung benannt ist. Auch manuelle Prüfungen sind zulässig.

## 3. Ein vollständiger Ablauf

**Beispiel für einen Pilotversuch:** Ein Team möchte Rückfragen zu fehlenden Angaben reduzieren. Die folgende Produktregel ist erfunden und dient nur der Veranschaulichung.

- **Epic E1:** Antrag vollständig erfassen. Kriterium E1-A verlangt, dass die Bestätigung alle übermittelten Pflichtangaben korrekt wiedergibt. Das erfordert eine Prüfung über mehrere Stories hinweg.
- **Story S1:** Als antragstellende Person möchte ich fehlende Pflichtfelder vor dem Absenden erkennen. Kriterium S1-A verlangt bei fehlender E-Mail einen sichtbaren Hinweis am Feld und verhindert den Versand.
- **Tasks:** T1 implementiert die Formularprüfung. T2 bindet die REST-Schnittstelle im Frontend an. T3 prüft den vollständigen Ablauf gegen das Backend.
- **Zweite Story S2:** Bestätigung anzeigen. Die Story ist für E1-A relevant. Ihre Textgestaltung kann bei einem Problem der REST-Anbindung weiterlaufen.

| Schritt | Person oder System | Sichtbares Ergebnis |
|---|---|---|
| Refinement | BA und Agent | Agent fragt, ob Leerzeichen als Eingabe gelten. BA bestätigt die Regel und prüft Beispiele. |
| Testentwurf | Agent und QA | Leere Eingabe und nur Leerzeichen erzeugen einen Feldhinweis und null Requests. Eine gültige Adresse bei sonst vollständigem Formular erzeugt genau einen Request. |
| Freigabe | Product Owner und BA | Der Product Owner bestätigt die Anforderung, der BA die zugehörigen Kriterien vor Beginn der Umsetzung. |
| Umsetzung | Entwickler oder Agent | T1 und T2 können bei bekanntem API-Vertrag parallel laufen. T3 wartet auf die erforderlichen Builds. |
| Übergabe | AIH | Nach Unterbrechung erhält der nächste Agent den tatsächlichen Diff, offene Prüfungen und den nächsten Schritt. |
| Prüfung | QA und BA | UI-Test und beobachtete Requests belegen S1-A. Die Bestätigung bleibt separat zu prüfen. |
| Technische Freigabe | Entwickler | Prüft Änderungen und Nachweise und gibt den konkreten Implementierungsstand frei. |
| Zielabgleich | Produktverantwortliche | Weniger Rückfragen lassen sich erst im Betrieb beurteilen. AIH zeigt hierfür „Wirkung offen“ an. |

**Änderungstest:** Wird die E-Mail für einen Antragstyp optional, zeigt AIH die alte Erwartung und die betroffenen Tests. Der Product Owner entscheidet über die geänderte Anforderung. Der BA bestätigt die angepassten Kriterien. Die bisherige Freigabe gilt weiterhin historisch. Ein unverändert grüner Test für den alten Pflichtfall deckt den neuen Ausnahmefall nicht ab.

## 4. Oberfläche und Zusammenarbeit

- **Zielbild:** Produktziele mit verknüpften Epics, offenen Entscheidungen und dem letzten fachlichen Abgleich. Ein Klick zeigt, worauf eine Bewertung beruht.
- **Refinement:** Fachtext neben konkreten Beispielen und vorgeschlagenen Testfällen. Menschen können Vorschläge einzeln annehmen, ändern oder zurückweisen. Ein Agent markiert Annahmen ausdrücklich.
- **Arbeitsansicht:** Nächste ausführbare Tasks, direkte Blocker und Änderungen seit der letzten Übergabe. Die Aktion „Übernehmen“ erstellt den aktuellen Kontext für die gewählte Rolle.
- **Abnahme:** Pro Kriterium Erwartung, beobachtetes Ergebnis, Revision, fehlender Beleg und zuständige Person. Eine technische Störung und ein fachlicher Fehler bleiben unterscheidbar.
- **Variantenvergleich:** Zwei gleichartig aufgenommene Varianten pro Runde, optional anonymisierte Reihenfolge. Mehrere Agenten kommentieren zunächst unabhängig nach denselben Kriterien. Menschen wählen A, B, beide verwerfen oder eine weitere Runde. Jede Wahl referenziert die konkreten Bilder samt Begründung. Ein Austausch des Bildes öffnet die Entscheidung erneut. Diese Bildvergleiche sind keine statistischen Nutzerexperimente.

**Performance vor Verpackung:** Erst einen gemeinsamen UI-Prototyp mit lokalem Index testen. Mit demselben Bestand und auf derselben Hardware Kaltstart, Öffnen einer Story, Suche, Graphnavigation und Speichern inklusive Git vergleichen. Als erste Versuchsgröße 10.000 Artefakte verwenden. Median und 95. Perzentil protokollieren. Ein Desktop-Prototyp lohnt sich bei messbaren Engpässen oder benötigten lokalen Funktionen. Indexierung und Agentenläufe blockieren die Eingabe nicht. Speichern bestätigt erst der persistierte Stand.

## 5. Architektur und Ausführung

Ein modularer Kern bedient UI, CLI und CI über dieselben Operationen. Git bleibt verbindlich für fachliche und organisatorische Inhalte. Kleine Markdown-Dateien mit typisierten Metadaten liegen getrennt im Projekt. Stabile IDs überstehen Umbenennungen. SQLite-Suche und Graph lassen sich aus Git neu erzeugen. Große Bilder, Logs und Videos liegen in einem Artefaktspeicher. Git enthält Prüfsumme, Bezug und Aufbewahrungsregel. Ein fehlendes Artefakt wird sichtbar.

**Einstieg.** Greenfield beginnt mit Zielbild, Glossar und erstem Epic. Brownfield liest einen gewählten Bereich, erkennt Schnittstellen und Tests und erstellt Vorschläge mit Quellen. Erst bestätigte Regeln werden verbindlich. Vorhandene Verzeichnisse bleiben erhalten. OpenSpec bleibt für die Entwicklung von AIH vorgesehen. Die unterstützten Importformate von AIH werden separat entschieden. Pro Inhalt gibt es eine führende Quelle.

**Kontext und Übergabe.** Der Kern lädt vom Task aus die genehmigten Ziele und Kriterien, einschlägige Entscheidungen, betroffene Codebereiche und aktuelle Nachweise. Pflichtinformationen haben Vorrang. Bei fehlendem Kontext wird die Lücke benannt. Das Übergabepaket enthält zusätzlich Basis-Commits je Repository, ungesicherte Änderungen als referenzierten Patch, offene Fragen, fehlgeschlagene Versuche und den nächsten reproduzierbaren Prüfschritt. Vor der Übernahme prüft AIH den aktuellen Stand. Bei Konflikten wird keine alte Änderung blind eingespielt.

**Abhängigkeiten.** Nur explizite Voraussetzungen blockieren die betroffenen Schritte. Fachliche Links liefern Kontext. Eine unbestätigte KI-Vermutung löst eine Prüfaufgabe aus. Ein Zyklus harter Voraussetzungen stoppt die betroffene Planung. Paralleländerungen am selben Artefakt erfordern einen Revisionsvergleich.

**Isolation.** Jeder Lauf erhält einen getrennten Arbeitsbereich und eine isolierte Laufzeit mit begrenzten Datei-, Prozess-, Netzwerk- und Ressourcenzugriffen. Agenten können geschützte Kriterien, Prüfregeln und Freigaben nicht selbst ändern. Der vertrauenswürdige Kern vermittelt Werkzeuge und führt die Abnahme getrennt aus. Sandbox und Datenweitergabe sind getrennte Entscheidungen. Externe Modelle sind der Regelfall. Die Übertragung richtet sich nach den Projektregeln in Abschnitt 7.

**Integrationen.** Vorhandene Werkzeuge für Workflows, Nachweise und Testausführung zuerst gegen denselben Beispielablauf prüfen. Eigenentwicklung konzentriert sich auf die gemeinsame Oberfläche, den Zielabgleich und die verlässliche Übergabe. Adapter müssen stabile IDs, Quellen und Revisionen erhalten. Eine doppelte Pflege desselben Kriteriums ist ein Ausschlussgrund für die jeweilige Integration.

## 6. Erste Lieferung und Abnahmetests

| Reihenfolge | Ergebnis | Gegenprobe |
|---|---|---|
| 1 | Zielbild, Epic, Story und Kriterien in der eigenen Oberfläche | Ein neues Teammitglied erklärt Ziel und Ausnahmefall ohne Codezugriff. Zwei parallele Bearbeitungen überschreiben sich nicht still. |
| 2 | Agent schlägt Tests vor, QA prüft und BA bestätigt Kriterien | Ein fehlender Negativfall bleibt vor der Implementierung sichtbar. Eine geänderte Erwartung benötigt neue Freigabe. |
| 3 | Isolierter Task und Übernahme durch zweiten Agenten | Lauf nach Codeänderung abbrechen. Zweiter Agent setzt ohne Chatverlauf und ohne manuell geschriebenen Übergabeprompt fort. |
| 4 | Nachweise, Abhängigkeiten und Zielabgleich | Veraltetes Backend im E2E-Test verhindert die betroffene Abnahme. Unabhängige Tasks laufen weiter. Das Produktziel bleibt bei fehlender Wirkungsmessung offen. |
| 5 | Brownfield-Einstieg und Bildvergleich | Ein beobachteter Fehler wird keine Sollregel. Zwei Agenten widersprechen sich zur Bildwahl. Der Mensch entscheidet. |

Der Pilot erfasst nebenbei die manuelle Übergabezeit und Fehlfreigaben. Ein eigenes Evaluationsdashboard hat geringe Priorität. Eine wiederkehrende Fehlentscheidung führt zu einem vorgeschlagenen Regressionstest mit Ursache und Review.

## 7. Verbindliche Produktentscheidungen und vorgeschlagene Abnahmetests

Die Rollen und Produktziele folgen N09 bis N12. Die folgenden Abläufe und Messwerte sind Entwurfsvorschläge für den Prototyp.

### Freigaben bleiben an den geprüften Stand gebunden

| Gegenstand | Freigabe | Sichtbare Entscheidungshilfe |
|---|---|---|
| Anforderung in Epic oder Story | Product Owner | Ziel, Umfang, Änderungen und betroffene Nutzer |
| Akzeptanzkriterien | Business Analyst | Beispiele, Gegenbeispiele und zugeordnete Tests |
| Implementierung | Entwickler | Diff, getestete Revisionen, Testergebnisse und offene Findings |

Ein Codewechsel verlangt eine neue technische Prüfung der betroffenen Implementierung. Unveränderte fachliche Entscheidungen bleiben erhalten. Ändert sich ein fachliches Ziel, zeigt AIH die abhängigen Kriterien zur erneuten Prüfung. Eine Änderung am Kriterium löst keine pauschale Sperre anderer Stories aus. QA liefert Befunde. Agenten dürfen Entwürfe vorbereiten. Eine technische Freigabe löst keinen automatischen Merge aus.

### Externe Modelle transparent einsetzen

Vor der ersten Übertragung zeigt AIH Anbieter, Modell, Zweck und die tatsächlich ausgewählten Inhalte in einer Vorschau. Beispieltext für die UI: „Für den Testentwurf gehen Story S1 und drei Akzeptanzkriterien an den ausgewählten Anbieter. Quellcode wird für diesen Auftrag nicht übertragen.“ Der Text wird aus dem tatsächlichen Auftrag erzeugt. Eine dauerhafte Anzeige kennzeichnet externe Verarbeitung. Anbieterwechsel und zusätzlicher Datenzugriff werden vor dem Versand sichtbar.

Vorschlag für den Pilotbetrieb: Die Projektrichtlinie begrenzt erlaubte Anbieter und Datenarten. Der Modellzugang prüft auch nachgeladene Tool-Ergebnisse, entfernt erkannte Geheimnisse und stoppt unzulässige Übertragungen. Test mit synthetischen Markierungen in einer ausgeschlossenen Datei und im Testlog. Keine Markierung darf im ausgehenden Auftrag erscheinen.

### Brownfield beginnt im Quellcode

Eine BA öffnet ein Repository ohne Spezifikationen und fragt „Wann wird ein Antrag tatsächlich versendet?“ AIH erfasst zunächst lesend den Commit, Einstiegspunkte, Module, Schnittstellen und Tests. Es verfolgt einen exemplarischen Ablauf von der Formularaktion über Validierung und REST-Aufruf bis zum Backend, soweit die Quellen reichen.

Die erste Ansicht erklärt den Ablauf in Alltagssprache. Aufklappbare Belege führen zu Symbolen, Dateien, Revisionen und Tests. AIH unterscheidet im Code erkennbare Bedingungen, zur Laufzeit beobachtetes Verhalten, fachlich bestätigte Regeln und offene Annahmen. Fehlt das Backend, endet die gesicherte Erklärung am API-Aufruf. Der Product Owner kann aus einem Befund eine Anforderung machen. Der BA kann daraus Kriterien ableiten. Die Analyse verändert die bestehende Codebasis nicht.

### Qualität der Oberfläche ab der ersten Lieferung

Die Startansicht priorisiert Entscheidungen anhand der Rolle. Jede Karte nennt Ziel, Änderungsgrund und eine konkrete Aktion. Bei einer Sperre führt sie direkt zur Ursache. Technische Details sind bei Bedarf erreichbar. Navigation erhält Auswahl, Filter und Entwürfe.

| Test im Prototyp | Vorläufiges Ziel |
|---|---|
| Fünf neue Nutzer je Kernrolle erledigen eine typische Freigabe und finden den Grund für eine Sperre | Mindestens vier je Rolle ohne Hilfestellung, keine versehentliche Freigabe |
| 10.000 Artefakte bei laufender Indexierung auf dokumentierter Referenzhardware | 95 % der Eingaben zeigen innerhalb von 100 ms eine Reaktion, 95 % der lokal indizierten Stories öffnen innerhalb von 300 ms |
| Modell-Timeout, gestoppter Agent, Git-Konflikt und unterbrochene Indexierung | Oberfläche bleibt bedienbar, kein stilles Überschreiben, nächster Schritt sichtbar |
| Acht Stunden gemischte Nutzung und gesonderter erzwungener Neustart | Keine ungeplanten Abstürze im Testlauf, bestätigte Daten bleiben erhalten, lokal gesicherte Entwürfe sind wiederherstellbar |

Diese Tests liefern überprüfbare Hinweise auf Stabilität. Eine Garantie für alle Betriebsbedingungen lässt sich daraus nicht ableiten.
