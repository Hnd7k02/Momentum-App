# Momentum V10 · 45 Minuten Review

Zeitfenster in der Schweiz vom 22. Dezember 2026 um 23:42:38 Uhr bis zum 23. Dezember um 00:27:38 Uhr. Geprüft wurden Gestaltung, Bedienung, Berechnungen, gespeicherte Daten, Offlinebetrieb und Code.

## Was ich direkt behoben habe

### Bedienung

- Wischen — Die unsichtbare Fläche des 3D-Körpers fing auch seitliche Bewegungen über den Kennzahlen ab. Dort wechselt jetzt die Seite. Auf der Figur dreht sich der Körper weiter. Eine abgebrochene Wischbewegung lässt die Seite vollständig zurückgleiten.
- Makros — Wenn fast keine Kohlenhydrate mehr übrig waren, lagen die beiden Griffe übereinander. Der linke Griff liess sich kaum noch bewegen. Beim Auseinanderziehen entscheidet nun die Richtung. Der gewählte Griff bleibt bis zum Loslassen aktiv.
- Englisch — Der Knopf «Side» konnte je nach Schrift knapp schmaler als 44 Pixel werden. Er hat jetzt eine Mindestbreite. Das Zieldatum in der Zusammenfassung folgt der gewählten Sprache.

### Rechnen und Speichern

- Zieltermin — Ein Ziel von 45 auf 45,1 kg konnte bei sehr geringem Bedarf einen unmöglichen Termin anbieten. Ein Tag wäre zu schnell, zwei Tage lägen bereits unter 1’600 kcal. Die App zeigt in so einem Fall den geschätzten Bedarf und bietet kein unzulässiges Datum an.
- Rundung — Bei kleinen Änderungen über lange Zeit können Ziel und Bedarf gerundet gleich sein. Die App erklärt das direkt beim Datum.
- Barcode — Zu grosse externe Portionswerte oder umgerechnete Nährstoffwerte konnten eine spätere Wiederherstellung verhindern. Die App verwirft unzulässige Angaben. Fehlt dadurch die Energieangabe, übernimmt sie das Produkt nicht.

### Sicherheit

- Werkzeuge — Die erste Prüfung meldete neun betroffene Entwicklungspakete. Nach Updates unter anderem von Vite, Vitest und Happy DOM meldete npm audit bei der Neuinstallation null bekannte Treffer. Die Produktionsabhängigkeiten hatten bereits zuvor keine gemeldeten Treffer. Der Paketcheck ersetzt keine umfassende Sicherheitsprüfung.

## Was ich als Nächstes verbessern würde

### Zuerst auf dem iPhone ausprobieren

- PR — Die grosse Zahl und die ruhige Sammlung würde ich lassen. Beim ersten Öffnen mit zwei oder mehr Rekorden prüfen, ob jemand von selbst wischt. Nur wenn das übersehen wird, die nächste Karte am Rand leicht andeuten. Kein weiterer Erklärungstext.
- Training — «Wie zuletzt» und der Haken wirken jetzt ähnlich. Der erste Knopf füllt die Felder zur Korrektur, der Haken speichert sofort. Im Gym beobachten, ob die vorbereitende Funktion noch benutzt wird. Falls selten, beim nächsten Entwurf versuchsweise nur die Steigerungen stehen lassen.
- Ziele — Die Punkte sind klein, die berührbaren Flächen grösser. Bei einer einhändigen Bedienprobe prüfen, ob «fest ×» als Freigabe erkannt wird. Falls unklar, nur das aktive Wort durch «Lösen» ersetzen. Keine zusätzliche Reihe.
- Food — Die Restwerte stehen bei der Menge. Mit geöffneter iPhone-Tastatur prüfen, ob beides sichtbar bleibt. Bei wenig Höhe zuerst die Abstände verkürzen. Die Startseite braucht dafür keine weitere Kennzahl.

### Inhalt und Orientierung

- Suche — Unter 106 festgelegten Eingaben traf das erste Ergebnis vorher 97-mal und jetzt 98-mal das erwartete Wort. Sechs weitere Ergebnisse verwenden andere Bezeichnungen. Die nächste Messung sollte Synonyme und echte Verwechslungen getrennt zählen. Für Gouda und Spiegelei fehlen genauere Treffer.
- Zu Hause — Der Zug für den Rücken braucht einen sicheren Halt. Wer zu Hause keine tragfähige Halterung hat, sollte die Übung auslassen oder tauschen. Eine Alternative ohne Befestigung wäre ein sinnvoller späterer Zusatz. Die App sollte keine instabilen Möbel als Trainingsgerät empfehlen.
- iPad — Im Querformat liegen Namen und Gewichte in der Sammlung weit auseinander. Eine schmalere, mittig platzierte Liste würde das Zuordnen erleichtern. Das Portal selbst darf über die volle Breite gehen.
- Weniger — Pausenuhr, ein zusätzlicher Gewichtsblock auf Food und weitere Trainingsvorlagen bleiben draussen. Für einen späteren Timer lohnt sich ein Versuch auf dem Sperrbildschirm der nativen App.

## Technik und Nachweise

### Was im Test funktioniert hat

- Neuaufbau — Aus dem entpackten Code neu installiert. Typprüfung, 3D-Modellprüfung, Produktionsbuild, Vorschau und 2’641 Tests in 162 Dateien bestanden. Prüfdaten und iOS-Prototyp haben jeweils eine eigene Datenbank. Der iOS-Web-Build wurde geprüft. Xcode und Geräte fehlen hier.
- Update — In einem Browserprofil V9 durch V10 ersetzt. Alle Tabellen mit 210 Trainingssätzen und 215 Essenseinträgen blieben nach Bestätigung und Offline-Neustart identisch. Auf einem zweiten, leeren V10-Profil führte die V9-Sicherung zum selben Datenbestand. Auch ein neues V10-Ziel mit Datum und 2’440 kcal liess sich vollständig wiederherstellen.
- Mobil — 530 Einzelprüfungen in Chromium auf 320, 360, 393, 430 und 768 Pixeln in Deutsch und Englisch. In WebKit zusätzlich neun Ansichten auf drei Breiten. Die PR-Prüfung umfasste bis zu zwölf Rekorde, Versuch, Korrektur, Sortierung, Rückgängig und Tastatur.
- Training — 393 Prüfungen zu Plänen und 412 zum Training bestanden. Beim Löschen eines Plans lag «Rückgängig» auf schmalen Geräten fast am gleichen Ort. Acht Einzelversuche gelangen. Der Test wartet jetzt den vorhandenen Doppeltipp-Schutz ab.
- Körper — 2’179 Berührungen im 18-Pixel-Raster, Vorder- und Rückseite auf vier Breiten. Alle zehn Muskelgruppen waren jeweils erreichbar. Kein Antippen drehte die Figur. Auch nach 100 Offline-Wechseln zwischen Gym und Food blieben alle Einträge unverändert.
- Logik — Nach der Korrektur des frühesten Datums ergab der Vergleich von 559’794 Kombinationen aus Profilen und Terminen keinen Widerspruch zwischen Eingaberegeln und Berechnung. Das prüft die Formel, nicht den tatsächlichen Verlauf des Körpergewichts.

### Für die nächste technische Runde

- Startzeit — Die grössten JavaScript-Dateien für Körper, App und Food liegen vor Kompression bei rund 898, 811 und 562 kB. Vor einem Umbau auf einem älteren iPhone Start und ersten Wechsel zu Food messen. Danach gezielt prüfen, ob weniger 3D-Code beim Start geladen werden kann. Offline-Funktion erhalten.
- Tests — Den Wechsel von V9 auf V10 und die Prüfungen für Makros und Gesten bei künftigen Updates wiederholen. Für echte Kamera, Tastatur, VoiceOver und den Start über das Home-Symbol bleibt ein Gerätetest nötig. Die vollständige historische Testkette braucht die Git-Vorgeschichte, die dem ZIP fehlt.
