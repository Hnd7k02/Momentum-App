# V8 lokal prüfen

Getrennter Prototyp auf `codex/momentum-v8` ab `aca17fe`. [Arbeitsstand](STATUS.md) und [Roadmap](README.md). Für die Vorschau immer `/v8/` und eine eigene Testdatenbank verwenden. Die Sicherung aus V8 lässt sich in V5 nicht einlesen. Die V8-Vorschau übernimmt keine Daten aus einer installierten V5-App.

## Reproduzieren

Zwei Worktrees mit installierten Abhängigkeiten und einen Chromium-Browser verwenden. Im ersten Worktree von V5 auf aca17fe ein Paket **nur für den isolierten Migrationstest** bauen. Die gemeinsame Datenbankbezeichnung gilt ausschliesslich für diesen Test.

```sh
VITE_MOMENTUM_DB=momentum-gym-v8-test npx vite build --outDir .artifacts/for-v8
```

Dann in V8 mit einem eigenen Browserkontext je Skript ausführen. Bei anderer Ordnerstruktur V5_DIR anpassen.

```sh
export CHROMIUM_PATH=/usr/bin/chromium
export VITE_MOMENTUM_DB=momentum-gym-v8-test
export DB_NAME=momentum-gym-v8-test
export V5_DIR=../momentum/.artifacts/for-v8
export DIST_APP=.artifacts/v8
npm test -- --minWorkers=1 --maxWorkers=1
npm run build -- --base /v8/ --outDir "$DIST_APP"
for name in v8 v8-links v8-weekly v8-templates v8-name v8-upgrade v8-profile
do
  TZ=Europe/Zurich node "scripts/verify/$name.mjs" || exit 1
done
```

Die Skripte verwenden die lokalen Ports 4391 bis 4397. Der letzte Lauf erzeugt die synthetische Datei `.artifacts/Momentum-V8-Testprofil.json` relativ zum aktuellen Datum. Keine Testdatei ins Repo übernehmen. Den Import nur in einer leeren V8-Testvorschau ausprobieren. **Ersetzen überschreibt das geöffnete Profil.**

## Am iPhone

1. Den Einstieg mit und ohne Vorname bei grösserer Schrift und geöffneter Tastatur prüfen. Den Namen offline ändern und löschen.
2. Gym → Pläne → Vorlagen mit leerer und gefüllter Planliste testen. Übungen kontrollieren, eine Kopie umsortieren, löschen und erneut öffnen. Der laufende Satz und frühere Trainings bleiben erhalten.
3. Vom Web-Einstieg `?open=gym` mit und ohne laufendes Training starten. `?open=scan` mit Kamera und ohne Zugriff öffnen. Zurück, Hintergrund, Offline-Neustart und Tageswechsel prüfen. Eine App Group und die beiden nativen Widgets sind noch offen.
4. Optional im synthetischen Profil unter Brust → Bankdrücken die letzte Leistung 89 kg × 6, vier vergleichbare Tage mit 0 % und alle sechs Tage mit −10 % kontrollieren. Vorbelastung ändern und wieder auf Automatisch stellen. Der manuelle Single liegt bei 110 kg. Beim Drehen soll der gewählte Tag sichtbar bleiben.
5. Food → Ziele → Wochenverlauf muss im Erstellungszeitraum des Profils 2’400 kcal pro bestätigtem Tag und +0,2 kg pro Woche zeigen. Testeintrag bestätigen und Menge ändern. Bestätigung erneut prüfen. Wochenverlauf ausschalten und Ziele vergleichen.
6. Die eigene V8-Testsicherung erstellen, in einem zweiten leeren V8-Profil wiederherstellen und Trainings, Korrekturen, Mahlzeiten, Wochenverlauf und PR prüfen.

Noch offen sind die medizinische Prüfung vor automatischen Zielvorschlägen und der native Test mit HealthKit, WidgetKit, Gerätefreigabe, Datenschutz und sicherer Datenübernahme gemäss [03](03-ios.md). Auf dem Linux-Rechner wurden ausschliesslich die Web-Einstiege geprüft.
