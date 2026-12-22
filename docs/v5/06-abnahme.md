# 06 · Prüfen und übergeben

[Inhalt](README.md) · [Arbeitsstand](STATUS.md) · [Bildnachweise](screenshots/README.md)

## Ausgangspunkt und Befehle

Auf einem isolierten Testprofil die Versionen und einen Basislauf protokollieren. Die relevanten Befehle aus [package.json](../../package.json) und der [Prüfanleitung](../../scripts/verify/README.md) vor Ausführung abgleichen.

```sh
npm ci
npm run typecheck
npm run test
npm run validate:body
npm run build
npm run verify
```

Für Zwischenstände gezielte Suiten wie `ONLY=wp4-shell,workout npm run verify`. Der abschliessende vollständige Lauf kann lange dauern. Exitcodes prüfen, auch bei grüner Zusammenfassung. Fehler zuordnen und reproduzierbar beheben. Zeitlimit, fehlende Browser/History oder Netzsperre als solche melden. Kein Test gilt allein wegen seiner Existenz als bestanden.

Der vorhandene Update-Test nutzt bei ea41848 die historische Referenz f42823f. Genügend Git-Historie bereitstellen. Den bisherigen WP3-Schutz erhalten und **zusätzlich** ein echtes Upgrade von WP4 Schema 6 auf V5 am gleichen Test-Origin prüfen. Bestehende Suiten zu Erfolge, Navigation, Workout-Abschluss, zwei Trainings, Release und Screenshots bewusst auf die neuen Erwartungen umstellen, gleichwertige Prüfungen ergänzen. Frühere Guards weder pauschal entfernen noch abschwächen.

## Prüfmatrix mit synthetischen Daten

| ID | Prüffall | Erwartung |
|---|---|---|
| G1 | Laufendes Workout verlassen, Food öffnen, Datum wechseln, zurück und fortsetzen | Ein Training, alle gespeicherten Sätze und Reihenfolge erhalten. Kein zweiter WebGL-Kontext, kein Hintergrund-Scan. |
| G2 | Gym starten und ohne Netzwerk neu laden | Bestehendes Gym, Pläne, Streak, Muskelansichten, PR und lokal verfügbare Food-Daten nutzbar. Kein externer Request aus Gym. |
| D1 | Szenario aus [04](04-technik.md) vor/nach Upgrade vergleichen | Alle acht bisherigen Sammlungen mit identischen fachlichen Fakten, Beziehungen und IDs. WP3-DB unverändert. |
| D2 | Backup 4 öffnen, V5 exportieren und bei gleicher Uhr erneut importieren | Alter Stand lesbar. Alle neuen Fakten einschliesslich manueller PRs, Ziele, Favoriten und Rezepte bleiben reproduzierbar. Keine doppelten PRs. |
| D3 | Abgeschnittenes, fremdes, zu neues Backup, Transaktionsabbruch und blockiertes Upgrade | Verständliche Reaktion, kein partielles Überschreiben. Löschen nur am Testprofil prüfen. |
| F1 | 2’400 kcal, 180 g Protein, 72 g Fett, Rest automatisch | 258 g Kohlenhydrate. 1’640 kcal gegessen zeigen 760 übrig und ca. 68 % Ring. 2’520 kcal zeigen 120 über Ziel. |
| F2 | Scanner-Fixture mit 63 kcal und 9 g Protein pro 100 g, 200 g Becher | 126 kcal und 18 g. Halber Becher 63 kcal. Doppelte Kameraerkennung und zweiter Bestätigungstipp erzeugen nur einen Eintrag. |
| F3 | Meal mit 1’200 kcal, Ausbeute vier Portionen, davon 1,5 loggen | 450 kcal. Rezept nachträglich ändern, gestern bleibt gleich. Kopieren, Bearbeiten und Rückgängig prüfen. |
| F4 | Magnesium 204 mg bei synthetischem Vergleichswert 300 mg, sieben von zehn Zutaten bekannt | Mindestens 68 % mit Datenabdeckung. Alle unbekannt ergibt Strich. Bekannte Null bleibt Null. Keine pauschale Hochrechnung. |
| F5 | Unbekannte Stärke, fehlende ungesättigte Fette, unplausible Summen, mg/µg und g/ml | Keine erfundene Aufteilung. Getrennte Einheiten, korrekte Umrechnung, Rest klar bezeichnet. |
| F6 | Kamera verweigert, kein Decoder, Bild fehlt, 404, 429, Timeout, Offline, spätes Suchresultat | Manuell weiterarbeiten, keine falsche Zuordnung oder Buchung, Streams beendet. Favoriten und bekannte lokale Codes offline erreichbar. |
| F7 | Automatik und manuell, Wechsel des Zielprofils, fehlende Angaben, Tageswechsel und Sommerzeit | Annahmen und Quellen sichtbar, keine doppelte Aktivität, heutige Ziele verändern die Vergangenheit nicht. |
| P1 | 0, 1, 4 und 12 Übungen, in beide Richtungen bis über den Rand wischen | Anfang und Ende statt Endlosschleife, am Rand kein Zurück des Browsers, korrekte Position, «Ganz nach vorne» beim Wiederöffnen, Tap und Scroll getrennt, kein Autoplay. |
| P2 | 110 × 1, 115 × 2, 120 × 1 Warm-up, 112,5 × 1 als Arbeitssatz, Gleichstand, 115 kg Fehlversuch | Höchstwert 112,5 kg. Ein nicht blockierender Hinweis für die Verbesserung +2,5 kg. Keine Bestätigung, kein zweiter Eintrag. |
| P3 | Zwei Trainings am selben Tag, kg/lb, Nachtrag, Korrektur, Löschen, Rückgängig und Reload | Stabile zeitliche Folge und korrekter Höchstwert. Kein erneutes Feiern. Ein manueller PR löst kein Training aus. |
| P4 | Neuer Versuch aus der Seite eines Stücks, Eingabe 111,25 bei bisher 110, «Geschafft» und «Nicht geschafft» | Leeres Feld mit dem Rekord in Grau, «1,25 kg mehr als dein Rekord». Drei Lampen nur bei neuer Bestleistung. Fehlversuch verändert den Rekord nicht. Alles mit einem Tipp rückgängig. |
| B1 | Nur Body-Branch, gleicher Vergleichsaufbau | Alle Kriterien aus [05](05-body.md) dokumentiert. Kein automatischer Transfer. |

## Mobile Abnahme

- 320, 360, 393 und 430 CSS-Pixel, auch 320 × 568, lange Namen, de-CH und EN, Safe Areas, vergrösserte Schrift, Zoom und reduzierte Bewegung. Labels, Fokusreihenfolge, Kontrast, Touch-Ziele und Zurücknavigation prüfen. Auf echter Oberfläche die [Screenshots](screenshots/README.md) ansehen und Abweichungen korrigieren.
- Kaltstart, erste bedienbare Gym-Aktion, Datenbank-Upgrade, Scrollen, Karussell, Scanstart, aktive Tracks, Speicher und Ruheverhalten im gleichen Versuchsaufbau vor und nach Änderung vergleichen. Laufzeiten und Bundle-Grössen mit Messumgebung festhalten. Auffällige Regressionen untersuchen. Chromium-Emulation ersetzt keine Messung auf dem iPhone.
- **Reale Abnahme durch den Nutzer:** Safari und installierte PWA, Rückkamera, Berechtigung verweigern und neu erlauben, Drehen/Zoomen, Training fortsetzen, Offline-Start. Mit Artikeln von Migros, Coop, Aldi und Lidl getrennt notieren, ob Code erkannt, Produkt korrekt gefunden, Portion und Werte plausibel waren. Keine Erfolgsquote aus simulierten Treffern. Keine echten privaten Daten in Screenshots.
- Abschlussbericht je Branch mit tatsächlichen Commits, bestandenen und offenen Tests, Änderungen am Datenformat, reproduzierbaren Pfaden und verbleibenden Entscheidungen. Kein Merge und keine Veröffentlichung.
