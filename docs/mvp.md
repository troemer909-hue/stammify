# MVP – Erste marktfähige Version

**Ziel:** Eine Version, die den Kernnutzen liefert und echte Zahlungsbereitschaft testet.

---

## Priorisierung nach Nutzen

Die Reihenfolge folgt dem Onboarding-Erlebnis, nicht dem Funktionsumfang.

| Priorität | Funktion | Warum |
|---|---|---|
| 1 | Interviewmodus (Audio + Text) | Erstes Erlebnis, höchste Emotion, schnellstes Ergebnis |
| 2 | Personenprofil | Verknüpft die Geschichte mit einer echten Person |
| 3 | Fotoarchiv mit Beschriftung | Zweiter niedrigschwelliger Einstieg |
| 4 | Stammbaum-Grundfunktion | Verbindet Personen, Fotos und Geschichten |
| 5 | Einladung und Rollen | Kollaborationsbasis für die Familie |
| 6 | Chronik-Export als PDF | Erster Zahlungsanreiz, beweist Produktwert |

---

## Im Scope

- Familienbereich mit Einladungen und Rollen (Bearbeiten / Ergänzen / Lesen)
- Personenprofile mit Basisdaten, Fotos, Dokumenten und Quellenangaben
- Stammbaum-Ansicht, Listenansicht, einfache Zeitachse
- Interviewmodus mit geführten Fragen (Audio + Text, automatisches Transkript)
- Fotoarchiv mit Scan-Funktion und Beschriftungsvorschlägen
- Offene Recherchefragen als Aufgabenliste
- Export: Stammbaum-Datei (GEDCOM) und einfache Familienchronik als PDF

---

## Nicht im Scope (v1)

| Funktion | Begründung |
|---|---|
| DNA-Integration | Zu komplex für Produkt, Datenschutz und Aufklärung |
| Externe Datenbanksuche | Erfordert umfangreichen eigenen Datenbestand |
| Automatische Familienzusammenführung | Datenqualität unkontrollierbar ohne eigenen Bestand |
| Video-Interviews | Speicherkosten zu hoch in der Frühphase |
| Gedrucktes Buch | Logistik; PDF-Export reicht als erster Zahlungstest |
| Mehrere Familienprojekte | Zu komplex für erste Nutzer |
| B2B-Funktionen | Separater Vertriebskanal, eigenes Pricing |

---

## Technische Mindestanforderungen

- Web-App (responsive), native Mobile-App als v1.1
- Ende-zu-Ende-Verschlüsselung für private Familienbereiche
- DSGVO-konforme Datenhaltung in der EU
- Exportfunktion für alle eigenen Daten (GDPR Art. 20)
- Quellenbasiertes Datenmodell von Anfang an – nachträglicher Umbau ist kostspielig

---

## Erfolgsmetriken MVP

- Activation: Mindestens eine Geschichte oder ein Foto pro registriertem Nutzer innerhalb von 7 Tagen
- Retention: Mindestens ein Familienmitglied eingeladen innerhalb von 30 Tagen
- Conversion: Anteil zahlender Nutzer (Familienbuch-Export) innerhalb von 90 Tagen
- NPS: Messbar positiv nach 3 Monaten

---

## Offene technische Entscheidungen

- [ ] Tech-Stack (Web-Framework, Backend, Datenbankmodell)
- [ ] Hosting und Speicherarchitektur für Audio/Fotos
- [ ] Transkriptions-API (Whisper, Deepgram, eigene Lösung)
- [ ] Bildverbesserung (extern oder intern)
- [ ] GEDCOM-Export-Bibliothek
- [ ] PDF-Rendering für Chronik-Export
