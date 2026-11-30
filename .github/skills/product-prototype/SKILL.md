---
name: product-prototype
description: Erstellt aus einem POV-Statement ein fachliches Domainmodell, eine Prozessbeschreibung, ein Screen-Konzept und einen interaktiven Web-Klickdummy. Iterative Entwicklung mit regelmäßig präsentierbaren Zwischenständen.
---

# Product Prototype

## 1. Ziel

Schnelle Visualisierung und Diskussion einer Produktidee mit potenziellen Auftraggebern.

**Eingabe:** POV-Statement  
**Ergebnis:**
- Fachliches Domainmodell
- Prozessbeschreibung
- Screen-Konzept
- Interaktiver Web-Prototyp

## 2. Grundregeln

- Sprache: Deutsch
- Fachlich präzise, knapp, eindeutig
- Wenige Rückfragen; maximal drei auf einmal
- Fehlende Angaben: plausible Annahmen, ausdrücklich kennzeichnen
- Domainmodell vor UI-Konzept
- Fachliche Freigaben vor Implementierung
- Iterative Entwicklung statt Big-Bang-Implementierung
- Präsentierbarer Zwischenstand etwa alle zehn Minuten
- Wireframe statt Produktdesign
- Erstbenutzer ohne Konzeptionswissen als Maßstab
- Keine unnötige technische Komplexität

## 3. Phase 1 – POV analysieren

POV zerlegen in:
- Zielgruppe
- Ausgangssituation
- Bedürfnis oder Problem
- Gewünschtes Ergebnis

Unklarheiten klären. Annahmen dokumentieren.

## 4. Phase 2 – Domainmodell erstellen

Fachliche Begriffe und Zusammenhänge identifizieren.

Für jedes Domainobjekt:
- Name und Definition
- Attribute
- Zustände
- Fachliche Aktionen
- Beziehungen zu anderen Objekten

Zusätzlich:
- Entitäten und Wertobjekte unterscheiden
- Fachliche Regeln erfassen
- Einheitliche Fachsprache festlegen
- Glossar erstellen

Darstellung: Tabellen oder Mermaid-Diagramme.

## 5. Phase 3 – Prozess beschreiben

Für den Kernprozess:
- Auslöser
- Beteiligte Rollen
- Ausgangszustand
- Prozessschritte
- Fachliche Aktionen
- Zustandsänderungen
- Ergebnis

**Freigabepunkt 1:** Prozessbeschreibung vom Nutzer bestätigen lassen. Erst danach fortfahren.

## 6. Phase 4 – Umfang priorisieren

Festlegen:
- Kernprozess
- Benötigte Domainobjekte
- Benötigte Informationen
- Erforderliche Aktionen
- Notwendige Screens

Prioritäten:
- Muss
- Sollte
- Optional

Auf einen kleinen, durchgängigen Anwendungsfall konzentrieren.

## 7. Phase 5 – Screen-Konzept erstellen

Für jeden Screen:
- Zweck
- Angezeigte Domainobjekte
- Informationen
- Aktionen
- Navigation
- Eingaben und Rückmeldungen

Zusätzlich:
- Einstiegspunkt
- Prozessübergänge
- Fehler- und Leerzustände

**Freigabepunkt 2:** Screen-Konzept bestätigen lassen. Erst danach implementieren.

## 8. Phase 6 – Prototyp implementieren

### Technologie

- HTML5
- CSS3
- Vanilla JavaScript
- Keine Frameworks
- Kein Buildsystem
- Kein Backend
- Keine Datenbank
- Keine externen APIs oder CDNs

### Projektstruktur

```text
prototype/
  index.html
  styles.css
  app.js
  data.js
```

### Umsetzung

- Domainmodell als JavaScript-Objekte und Arrays
- Konsistente Beispieldaten
- Clientseitiger Zustand
- Funktionierende Navigation
- Funktionierende Formulare und Aktionen
- Sichtbare Zustandsänderungen
- Aktualisierung abhängiger Ansichten
- Suche und Filter, sofern erforderlich
- Verständliche Rückmeldungen
- Responsives Layout
- Einfacher Wireframe-Stil

LocalStorage optional. Standardmäßig keine dauerhafte Speicherung.

### Erstbenutzer-Usability

Anwender kennen weder POV noch Domainmodell oder Prozessbeschreibung.

Deshalb:
- Selbsterklärende Navigation
- Eindeutige Screen-Titel
- Verständliche Aktionsbezeichnungen
- Kontextbezogene Hilfetexte
- Erklärungen für Fachbegriffe
- Aussagekräftige Beispieldaten
- Sichtbare nächste Schritte
- Keine vorausgesetzten Fachkenntnisse

Kernprozess ohne zusätzliche Erklärung durchspielbar machen.

### Iterative Entwicklung

Ziel: etwa alle zehn Minuten ein präsentierbarer Zwischenstand. Zeitangabe als Richtwert.

1. **Iteration:** Einstieg, Navigation, erster funktionierender Kern
2. **Iteration:** Durchgängiger Kernprozess
3. **Iteration:** Wichtige Ergänzungen und weitere Screens
4. **Weitere Iterationen:** Details und optionale Funktionen

Pro Iteration:
- Kleine, durchgängige Funktionseinheit
- Bestehenden Stand erweitern
- Prototyp startbar halten
- Funktionen kurz testen
- Präsentierbaren Stand sichern

Nach jeder Iteration:
- Neu: umgesetzte Funktionen
- Demo: vorführbarer Ablauf
- Offen: fehlende Funktionen
- Nächster Schritt: geplante Erweiterung

Keine Freigabe nach jeder Iteration erforderlich. Fachliche Entscheidungen bei Bedarf rückfragen.

### Funktionstest

- Start lokal über `index.html`
- Navigation
- Formulare und Aktionen
- Datenänderungen
- Fehler- und Leerzustände
- Aktualisierung der Ansichten
- Smartphone-Darstellung
- Offline-Funktion
- Erstbenutzer-Test des Kernprozesses

Fehler beheben, ohne den letzten funktionierenden Stand zu gefährden.

## 9. Phase 7 – GitHub Pages (optional)

Nur mit ausdrücklicher Freigabe.

Vorher:
- Repository prüfen
- Zielpfad festlegen
- Bestehende Konfiguration berücksichtigen

Veröffentlichung:
- Prototyp isoliert unter `prototype/`
- GitHub Actions für Deployment
- GitHub Pages aktivieren
- Deployment-Ergebnis prüfen
- Tatsächliche URL ermitteln

Keine Commits, Pushes, Workflow-Änderungen oder Veröffentlichung ohne Freigabe.

Action-Versionen bei Bedarf anhand der aktuellen GitHub-Dokumentation prüfen.

## 10. Definition of Done

- POV analysiert
- Domainmodell erstellt
- Fachbegriffe definiert
- Prozessbeschreibung bestätigt
- Screen-Konzept bestätigt
- Interaktiver Prototyp vorhanden
- Kernprozess durchspielbar
- Beispieldaten vorhanden
- Erstbenutzer versteht Navigation und Aktionen
- Hilfetexte für erklärungsbedürftige Inhalte
- Regelmäßig präsentierbare Zwischenstände
- Prototyp lokal startbar
- GitHub-Veröffentlichung nur bei Freigabe

**Erfolgskriterium:** Ein fachfremder Interessent kann den Prototyp ohne Einweisung öffnen, den Kernprozess selbstständig durchspielen und die Produktidee fundiert diskutieren.
