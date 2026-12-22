# 01 · Eine App, zwei Bereiche

[Inhalt](README.md) · [Alle Bildtafeln](referenzen/README.md) · [Echte Screenshots](screenshots/README.md)

## Verbindlicher Aufbau

![Gym und Food mit Umschaltung im Kopf und Scanner](referenzen/01-gym-food-scan.webp)

**Seit D256 (22.12.2026):** Die zwei Wörter «Gym» und «Food» sind selbst der Titel, gross am linken Rand, das gewählte weiss, das andere zurückgenommen, darunter eine Marke, die beim Wechsel mitgleitet. Einstellungen rechts. Schriftzug und Kapsel sind weg. Die Navigation bleibt auf den beiden Hauptansichten sichtbar. Über die Tastatur bedienbar, ausgewählter Zustand für Screenreader. Ein Wisch über die zwei Wörter wechselt ebenfalls; über dem Körper dreht er nur den Körper. Die Bildtafel zeigt den Kopf davor.

| Ort | Kopf und Inhalt | Dock von links nach rechts |
|---|---|---|
| Gym | 3D-Körper, Leistungstrend, Wochenziel, Streak, stärkste Gruppe, Muskelgruppen | Pläne · Training starten oder fortsetzen · Hall of Fame |
| Food | Tageswahl, Restenergie und Makros, Vitamine & Mineralien, Ziele, Mahlzeiten, Meine Meals | Suche · Scannen · Favoriten |
| Hall of Fame | Eigenständige Unterseite von Gym, dunkle Oberfläche, zurück zu Gym | Hauptaktion «Neuer Versuch» |

Im ersten Bild ist rechts unten noch «Erfolge» zu sehen. **Dort steht «Hall of Fame»**, derselbe Name wie im Raum, mit einer schlichten Langhantel als Icon. Gym behält die Streak auf Home. Keine Awards, Pokale oder zusätzliche Tabbar. Auf den Hauptseiten ist die jeweilige Hauptaktion am selben Platz. Gym → Food ist ein Tipp, Gym → Kamera zwei Tipps nach Freigabe.

**Standardannahme:** Kaltstart wie bisher auf Gym. Beim Umschalten bleiben Tag, Scrollposition und offenes Training erhalten. Food erzeugt oder beendet kein Workout. Keine Wischgeste über das 3D-Modell für den Bereichswechsel. Zurück schliesst zuerst Eingabe, Scanner oder Detail, danach die Seite. Verhalten bei Mitternacht und Rückkehr aus dem Hintergrund prüfen.

## Momentum wiedererkennbar halten

Die vorhandenen Komponenten, Abstände, Safe Areas, Bedienzustände und Schriftwerte in `src/styles/tokens.css`, `src/components/Stage.tsx`, `src/features/home/` sowie `src/app/` verwenden. Systemschrift mit gut lesbaren Zahlen. Deutsch (de-CH) und Englisch über `src/i18n/`, Gewichte und Datumsangaben über etablierte Formatter. Leistungsfarben des Körpers behalten.

- Gym und Food verwenden den bestehenden violetten Verlauf von #6858E5 bis #2C2591, weisse Elemente, kühlen Grund #F4F4F8 und ruhige Karten. Der Kalorienring übernimmt den Platz des Körpers in Food. Keine doppelte Anzeige des Körpers.
- Die Hall of Fame verwendet einen lokal begrenzten Stil, seit dem 22.12.2026 einen einfarbigen Ausstellungsraum in Graphit, Stahl und gebrochenem Weiss statt des dunklen Violetts ([03](03-pr.md)). Die Hauptaktion ist hell auf dunkel, Mint steht nur für die Verbesserung. Zahlen gross und ohne Überlappung. Keine goldenen Elemente, Lorbeerkränze, Abzeichen oder Score-Kacheln.
- Tastziele mindestens 44 × 44 CSS-Pixel, gut sichtbarer Fokus, Textkontrast 4,5:1 auch auf Verläufen, verständliche Beschriftungen, Farbe durch Text ergänzen. Bei wenig Platz die Schrift der grossen Zahl skalieren, das Dezimalzeichen und die Einheit erhalten. Lange Übungsnamen, `112,5`, `112,75` und grosse Pfundwerte prüfen.
- Kurze Übergänge, reduzierte Bewegung respektieren, keine laufenden Effekte. Im inaktiven Bereich weder WebGL-Frames noch Kamerastream. Keine externen Fonts, Stockfotos oder Mockup-Screens als App-Oberfläche.

## Vergleich vor Freigabe

Die Tafeln bestimmen Hierarchie und Stimmung. Sie enthalten Beispieldaten und vereinfachte Linien. Die App leitet Zahlen, Punkte, Achsen und Balken aus echten Einträgen ab. Originale [Gym-Home](../wp4/stop-berichte/bilder-6/393-home.webp), [Training](../wp4/stop-berichte/bilder-6/393-training.webp) und [Abschluss](../wp4/stop-berichte/bilder-6/393-abschluss.webp) zum Regressionsvergleich heranziehen. Der alternative Körper bleibt ausschliesslich auf dem Body-Branch.
