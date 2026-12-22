# 02 · Food im Alltag

[Übersicht](README.md) · [Oberfläche](01-design.md) · [Datenquellen](04-technik.md) · [Ziele und Meals](referenzen/02-ziele-mikros-meals.webp) · [Suche und Makros](referenzen/03-suche-makros-ausblick.webp)

> **V9 · 22.12.2026** · Tag, Suche, Eintragen, Wochenverlauf und Ziele sind neu gestaltet; es gelten D262, D263, D265, D267 und D270 in den [Entscheiden](../decisions.md). Was hier über Werte, Quellen und fehlende Angaben steht, gilt weiter.

## Tagesansicht

1. Datum mit «Heute», Vor- und Zurücknavigation. Alle Einträge und Änderungen betreffen den gewählten lokalen Kalendertag. Beim Nachtragen bleibt das Datum sichtbar.
2. Ringfüllung zeigt gegessene Energie im Verhältnis zum Ziel, auf 0–100 % begrenzt. In der Mitte steht die Differenz «760 kcal übrig», darunter «1’640 von 2’400 kcal». Bei Überschreitung «120 kcal über Ziel» und voller Ring. Bei fehlendem Ziel die erfasste Energie und «Ziel festlegen» anzeigen. Kein Zwangsprofil.
3. Protein, Kohlenhydrate und Fett mit Ist, Ziel, Einheit und Balken. Tipp öffnet die jeweilige Aufschlüsselung. Zwei gut sichtbare Zugänge «Vitamine & Mineralien» und «Ziele».
4. Frühstück, Mittagessen, Abendessen und Snacks als kompakte Zeilen mit Summe und Plus. Antippen zeigt Zutaten mit editierbarer Menge, Verschieben und Entfernen samt Rückgängig. Eine leere Zeile zeigt einen Strich. Darunter «Meine Meals».
5. «Suche · Scannen · Favoriten» bleibt über der Safe Area erreichbar. Kein Wasser, Streak, Ranking, Strafrot oder Kalorienbonus durch Training. Der gemeinsame Rückblick im dritten Bild ist nur eine Zukunftsidee.

## Eintragen ohne Umwege

- **Suche** durchsucht sofort zuletzt verwendete Mengen, Favoriten, eigene Produkte, Meals, Synonyme und den Schweizer Grundkatalog. Marken und Varianten mit Portion oder 100-g-Basis unterscheidbar machen. «Online nach … suchen» startet gezielt eine Websuche. Leere Treffer, Abbruch, Ratenlimit, Offline und Timeout führen zur lokalen Suche oder manuellen Eingabe.
- **Scan** öffnet nach Tipp direkt die rückwärtige Kamera, bei Bedarf mit Systemfreigabe. Kein zweiter Startknopf im Normalfall. Ein Scan pro eindeutigem Treffer. Erkennung während Lookup und Mengenwahl pausieren, Kamera nach Treffer und beim Verlassen beenden. Bei unbekanntem Code manuell anlegen und die Zuordnung lokal wiederverwenden. Bei verweigerter oder fehlender Kamera Barcode eintippen, Foto lokal auswerten oder suchen. Keine Bilder hochladen.
- **Produktblatt** zeigt Name, Marke, Quelle, Favoritenherz, Mahlzeit, editierbare Menge und Einheiten, Energie und Makros. Beispiel «½ Becher / 1 Becher» nur bei bekannter Grösse. Eine vorher über Plus gewählte Mahlzeit bleibt gesetzt. Sonst Tageszeit als änderbarer Vorschlag. Nur der abschliessende Tipp «126 kcal hinzufügen» schreibt den Eintrag. Abbrechen schreibt keine Mahlzeit. Doppeltipps und verspätete Antworten dürfen keine Doppelbuchung auslösen.
- **Zuletzt** enthält erkannte Produkte. Für die schnelle Wiederholung die letzte bestätigte Portion je Produkt verwenden. Plus trägt sie mit einem Tipp ein und bietet Rückgängig. Auswahl des Namens öffnet die Mengenwahl. Herz fügt Produkte oder Meals unabhängig vom Verlauf zu den Favoriten hinzu.
- **Manuell** unterstützt kcal allein oder kcal und bekannte Makros. Produkte wahlweise je 100 g, 100 ml oder Portion erfassen. Fehlende Werte bleiben unbekannt. Gespeicherte Ergänzungen und Korrekturen nie durch späteren Lookup still überschreiben.
- **Meine Meals** speichert Name, Zutaten mit Menge und Rezeptausbeute. Zutaten aus denselben Eingabewegen übernehmen. Halbe, ganze oder mehrere Portionen in einem Vorgang loggen. Bestehende Mahlzeit als Meal sichern und ganze Mahlzeit von gestern kopieren. Vorschau, Favorit, Bearbeiten und Entfernen. Spätere Rezeptänderungen lassen frühere Tage unverändert. Keine automatische KI-Bebilderung.

## Ziele

| Modus | Verhalten |
|---|---|
| Manuell | kcal, Protein, Fett und Kohlenhydrate einzeln einstellbar, auch nur kcal und Protein. Optional «Rest als Kohlenhydrate». Fehlende Ziele bleiben leer. |
| Berechnen | Kurzer freiwilliger Assistent für Erwachsene mit Alter, Grösse, aktuellem Gewicht, Formelparameter Geschlecht, Zielgewicht, Alltag, Sport und gewünschtem Tempo. Vorhandenes Gym-Gewicht nur als sichtbarer Vorschlag. |
| Vorschau | Verständliche Annahmen, geschätzter Erhaltungsbedarf, vorgeschlagene Tagesenergie und Makros, danach frei editierbar. Nur nach «Ziele speichern» wirksam. Kein ungefragtes Nachregeln. |

Standardannahme für das Rechenmodell ist [Mifflin–St Jeor](https://pubmed.ncbi.nlm.nih.gov/2305711/) für die Ruheenergie. Für Aktivitätsfaktoren, Zieltempo, Makroverteilung und sichere Gültigkeitsgrenzen vor Einbau verlässliche Quellen mit Version und Einheiten belegen. Ein gemeinsamer Aktivitätsfaktor berücksichtigt Beruf und Sport genau einmal. Zielgewicht allein bestimmt kein tägliches Defizit. Keine automatische Empfehlung für ungeeignete Profile, extreme Ziele oder unplausible Eingaben. Manuelles Tracking bleibt verfügbar. Keinen medizinischen Anspruch formulieren.

Für die optionale Restverteilung gilt näherungsweise (kcal − 4 × Protein in g − 9 × Fett in g) / 4. Bei negativem Rest eine verständliche Korrektur anbieten. Deklarierte Energie von Lebensmitteln beibehalten, auch wenn die Makros wegen Rundung, Ballaststoffen oder anderen Bestandteilen davon abweichen. Zieländerungen mit Gültigkeitsdatum speichern. Frühere Tage behalten ihre Ziele.

## Nährwerte mit ehrlichen Lücken

- Fett in gesättigt, einfach und mehrfach ungesättigt sowie weitere oder unbekannte Bestandteile aufteilen. Kohlenhydrate nach Zucker, bekannter Stärke sowie weiteren oder unbekannten Anteilen gliedern. Kohlenhydrate abzüglich Zucker sind kein belastbarer Stärkewert. Zucker ist nicht automatisch zugesetzter Zucker. Ballaststoffe separat ausweisen. Proteinquellen nach bekanntem Beitrag zeigen.
- Nicht zwischen Gramm und Millilitern ohne bekannte Dichte wechseln. Einheit der Referenzmenge, tatsächliche Portion und Quellenbezug speichern. Mit ungerundeten Werten summieren und erst zur Anzeige runden. Inkonsistente Summen kennzeichnen, keine negativen Restmengen erfinden.
- «Vitamine & Mineralien» öffnet eine kurze Übersicht mit «Alle Nährstoffe». Vitamin A, B6, B12, C, D, E, Folat sowie Magnesium, Calcium, Eisen, Zink, Kalium, Jod und Selen berücksichtigen, soweit Quellen und passende Referenzwerte vorliegen. [BLV-Referenzwerte](https://www.blv.admin.ch/de/naehrstoffzufuhr) nach Alters- und Profilgruppe mit Einheit und Stand belegen. Ohne passende Referenz bekannte Mengen und optional Profil ergänzen zeigen.
- Datenabdeckung **je Nährstoff** ermitteln, auch bei zusammengesetzten Meals. Vollständig bekannte Null ist 0. Bei teilweise bekannten Daten z. B. «mindestens 68 % · 7 von 10 Zutaten». Ganz unbekannt «–», bei fehlendem Ziel keine Prozentzahl. Keine Diagnose oder Mangelwarnung. Generische Schätzwerte nie heimlich einem Markenprodukt zuordnen.
