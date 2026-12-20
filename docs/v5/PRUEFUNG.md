# V5 · Wiederholung und Wiederherstellung

Alle Befehle aus dem Projektstamm mit einem eigenen, leeren Browserprofil. Auf diesem Rechner Node 24.22.3 und Chromium 156. Die V5-Skripte brechen bei abweichendem Testnamen ab. Nur `off-smoke` liest Produktdaten aus dem Internet. Die Scans und das Diary verwenden synthetische Daten, die tatsächliche Abdeckung im Handel ist unbekannt.

```sh
export VITE_MOMENTUM_DB=momentum-gym-v5-test
export DB_NAME="$VITE_MOMENTUM_DB"
export CHROMIUM_PATH=/usr/bin/chromium
npm ci
npm run typecheck
npm run test
npm run validate:body
npm run build
node scripts/verify/upgrade-v5.mjs
node scripts/verify/v5.mjs
node scripts/verify/scan-v5.mjs
node scripts/verify/food-v5.mjs
node scripts/verify/recipe-v5.mjs
node scripts/verify/pr-v5.mjs
node scripts/verify/mobile-v5.mjs
node scripts/verify/edges-v5.mjs
GL=1 SHOTS=.artifacts/rand-gl node scripts/verify/edges-v5.mjs
node scripts/verify/off-smoke.mjs
npm run verify
```

Die V5-Läufe starten eigene lokale Server unter dem Pages-Basispfad. Für ein getrenntes Ausgabeverzeichnis Vite mit `--outDir .artifacts/final` starten und `DIST_APP=.artifacts/final` setzen. Die älteren WP4-Suiten verwenden die vom Sammellauf gestarteten Server. Browser-Timeouts und fehlende Prüfungen sind keine bestandenen Prüfungen. `GL=1 SCREEN_ROOT=.artifacts/v5-gl node scripts/verify/v5.mjs` aktiviert in v5.mjs das Software-WebGL mit reduzierter Bewegung, misst die Zeichenaufrufe unter Food und legt die Aufnahmen getrennt ab. Kein Vergleich von Gerätegeschwindigkeit auf diesem geteilten Rechner.

## Rückweg

1. Vor einer späteren Freigabe Format 4 separat erhalten. Vor jedem Import aktuelle Daten mit Format 5 sichern. Im Fehlerfall zuerst Schreibzugriffe stoppen und alte Tabs schliessen. Bei blockierter Datenbank weder Website-Daten löschen noch den alten Build auf die neue Datenbank richten.
2. Auf demselben Origin einen geprüften Stand dieser Linie mit Schema 7 und Format 5 verwenden. Eine Korrektur muss alle fünf neuen Stores weiter unterstützen. In einem getrennten Testprofil den Export importieren und die Zusammenfassung, Tagesdaten, Ziele und PR-Verläufe sowie einen erneuten Export prüfen. Erst nach bestätigter Sicherung über eine Ersetzung entscheiden. Bei einer Dateiwiederherstellung ersetzt das Backup den gesamten Inhalt. Format 4 enthält keine Food-, Pin- oder Versuchsdaten.
3. Die unabhängige WP4-Wiederherstellung erfolgt ausschliesslich mit Format 4 und ea41848 an isolierter Adresse. `BASELINE=1 node scripts/verify/upgrade-v5.mjs` erzeugt die synthetische Datei aus dem WP4-Service, lädt sie per Einstellungen in einen frischen WP4-Browser und prüft Schema und Sätze. Ohne BASELINE vergleicht das Skript nach dem Originwechsel des Builds alle acht bisherigen Stores und die sichtbaren Kennzahlen. Für Format 5 prüft `src/storage/services/v5.test.ts` den Export, Löschen, Wiederherstellen und erneuten Export bei gleicher Uhr sowie Abbruch und beschädigte verschachtelte Daten. WP3 bleibt separat und unberührt.

## Abnahme am iPhone

- Oben Gym am linken Rand stark nach unten ziehen und langsam zurückfedern lassen. Danach nach oben scrollen. Zwischen Statusleiste und Kopfbereich muss die Fläche blau bleiben. Dock und sichtbare Bedienelemente prüfen. Bei Food, Zielen und Einstellungen wiederholen. Die Helligkeit der Systemleiste kann iOS selbst verändern.
- Gym, Food und PR in beide Querformate drehen. Kalorienring, Makros, Ziele und Zurück müssen neben dem Kameraausschnitt und über dem Dock erreichbar bleiben. Nach dem Drehen und dem Offline-Neustart stimmen Eintrag und Restwert weiterhin.
- PR-Versuch bei bisher 110 kg öffnen. Leeres Feld direkt mit 118,75 befüllen. Prüfe +8,75 kg, Eingabe mit Punkt und Komma, Tastatur schliessen, Abbruch und Korrektur. Ein Fehlversuch ändert den Rekord nicht.
- In Safari und der installierten PWA mit Safe Areas und grosser Schrift starten. Fokus, Zurück, Rotation, Schriften, Kamerafreigabe und Ablehnung, erneute Freigabe, Hintergrund und Track-Ende kontrollieren.
- Je einen Artikel von Migros, Coop, Aldi und Lidl prüfen. Erkennung, exakter Produktname, Bezugsgrösse, Portion und deklarierte Nährwerte getrennt notieren. Foto und manuelle Korrektur testen. Offline erneut suchen.
- Workout unterbrechen, im Food-Bereich Datum wechseln, fortsetzen und einen Single bestätigen. PR-Hinweis einmalig, anschliessend Wischen und Rücksprung zur Quelle. App offline neu starten. Export und Wiederherstellung in einem separaten Testprofil.
- 3D prüfen mit Rotation, Zoom, allen zehn Muskelgruppen und Rückkehr. Gerätespezifisch auf Ruhe, Speicher, Wärme und Startdauer achten. Experiment getrennt begutachten.
