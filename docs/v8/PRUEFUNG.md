# V8 lokal prüfen

> Ein Bericht zu V8. Den heutigen Stand beschreibt [V9](../v9/README.md).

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

## Körper und iPhone-Paket

Im selben Terminal mit den Variablen von oben den gebauten V8-Stand prüfen. Für die Bilder des 3D-Modells zusätzlich den Vite-Server in einem zweiten Terminal mit `npm run dev -- --port 5173 --strictPort` starten. Für den letzten Test das [lokale iPhone-Webpaket](../../ios/README.md) unter `ios/Web` bauen.

```sh
node scripts/verify/v8-estimate.mjs
node scripts/verify/v8-workout-header.mjs
node scripts/verify/v8-icon.mjs
GL=1 DPR=2 node scripts/verify/v8-touch.mjs
node scripts/verify/v8-body.mjs
node scripts/verify/v8-native.mjs
```

Der letzte Test prüft die Trennung der Builds und dass ein gewöhnlicher Web-Ursprung keinen Zugriff erhält. Aufrufe an HealthKit und WidgetKit sind ausschliesslich im iPhone-Projekt möglich.

## Am iPhone

1. Den Einstieg mit und ohne Vorname bei grösserer Schrift und geöffneter Tastatur prüfen. Den Namen offline ändern und löschen.
2. Gym → Pläne → Vorlagen mit leerer und gefüllter Planliste testen. Übungen kontrollieren, eine Kopie umsortieren, löschen und erneut öffnen. Der laufende Satz und frühere Trainings bleiben erhalten.
3. Vom Web-Einstieg `?open=gym` mit und ohne laufendes Training starten. `?open=scan` mit Kamera und ohne Zugriff öffnen. Zurück, Hintergrund, Offline-Neustart und Tageswechsel prüfen. Die beiden Widgetgrössen und die App Group separat im signierten iPhone-Projekt prüfen.
4. Optional im synthetischen Profil unter Brust → Bankdrücken die letzte Leistung 89 kg × 6, vier vergleichbare Tage mit 0 % und alle sechs Tage mit −10 % kontrollieren. Vorbelastung ändern und wieder auf Automatisch stellen. Der manuelle Single liegt bei 110 kg. Beim Drehen soll der gewählte Tag sichtbar bleiben.
5. Food → Ziele → Wochenverlauf muss im Erstellungszeitraum des Profils 2’400 kcal pro bestätigtem Tag und +0,2 kg pro Woche zeigen. Testeintrag bestätigen und Menge ändern. Bestätigung erneut prüfen. Wochenverlauf ausschalten und Ziele vergleichen.
6. Die eigene V8-Testsicherung erstellen, in einem zweiten leeren V8-Profil wiederherstellen und Trainings, Korrekturen, Mahlzeiten, Wochenverlauf und PR prüfen.
7. In Gym die [drei Ansichten](screenshots/forma-ansichten.webp) mit der Studie vergleichen. Drehen, Zoomen, Zurücksetzen und Auswählen aller zehn Muskelgruppen prüfen. Shorts bleiben neutral. Im leeren Profil hat der Körper noch keine Trainingsfarben.
8. Bei gefüllter Muskelliste in beide Richtungen scrollen. Füsse und Dock kontrollieren. Brust- und Beindetails schliessen, laufendes Training und Abschluss vergleichen. Im Flugmodus neu öffnen, Training fortsetzen und zu Food und zurück wechseln. Auf verzögertes Laden, Ruckeln und Wärme achten.

Noch offen sind die medizinische Prüfung vor automatischen Zielvorschlägen und der native Test mit HealthKit, WidgetKit, Gerätefreigabe, Datenschutz und sicherer Datenübernahme gemäss [03](03-ios.md). Der [iPhone-Prototyp und sein Prüfablauf](../../ios/README.md) liegen vor. Unter Linux wurden Webpakete und Swift-Syntax geprüft. Die Ausführung der nativen Komponenten auf iOS steht aus.


### Nachtest der vier iPhone-Rückmeldungen

1. In Gym eine Muskelgruppe am Körper und dann aus der Liste öffnen und jeweils auf das X tippen. Die Zeile soll keinen Rahmen behalten. Bei Tastaturbedienung muss der Fokus sichtbar bleiben.
2. In Food unter Ziele eine Berechnung prüfen. Ein gültiges Ziel im neuen BMI-Bereich zeigt die Vorschau. Erst «Ziele speichern» verändert das Tagebuch. Unvollständige Angaben sollen den Grund benennen.
3. Push A starten und am oberen Rand den Fortschritt, Zurück und Beenden auf Abstand und Schärfe prüfen.
4. In Safari die aktualisierte App öffnen und «Zum Home-Bildschirm» aufrufen. Vor dem Bestätigen auf das Sternsymbol achten. Bestehende Installationen mit Daten behalten.

### Wischen und Geräteabstand

1. In der normalen V8-Vorschau direkt auf der Gym/Food-Kapsel nach links oder rechts wischen. Auch die jeweils andere Seite antippen. Die Kapsel soll ihre Position behalten und pro Geste genau einmal wechseln.
2. In Food über der Kapsel senkrecht scrollen. Auf dem Körper horizontal drehen. Beides muss im aktuellen Bereich bleiben. Die Einstellungen und die iOS-Randgesten separat prüfen.
3. In Safari und vom Home-Bildschirm aus die obere Kante, die Schrift und die Tasten im Hoch- und Querformat prüfen. Im Training die Fortschrittsanzeige kontrollieren. Die iOS-Statusleiste und deren Weichzeichnung kann der emulierte Bildschirm nicht darstellen.

### Adaptive Ziele mit synthetischem Verlauf

Die isolierte Auswertung verlangt sowohl einen eigenen Build-Modus als auch den eigenen Datenbanknamen. Die Beispieldaten entstehen beim ersten Öffnen im leeren Testprofil. Der Test startet relativ zur aktuellen Woche. Nach einem Wochenwechsel kann die neue Vorwoche fehlen. In diesem Fall für einen erneuten Durchlauf einen separaten leeren Browserkontext verwenden.

```sh
VITE_MOMENTUM_DB=momentum-gym-v8-lab npx vite build --mode adaptive-lab --base /v8-lab/ --outDir .artifacts/adaptive --sourcemap false
DIST_APP=.artifacts/adaptive node scripts/verify/v8-adaptive.mjs
```

1. Testprofil öffnen → Ziele → Adaptiv. «Halten» wählen, Eignung der Beispielperson bestätigen und «Wochen auswerten» antippen. Mit Alter 17 muss die Schaltfläche gesperrt bleiben.
2. Vier Wochen mit 28 Tagen und 12 Messungen ergeben im Beispiel +0,2 kg pro Woche bei durchschnittlich 2’400 kcal. Der Vorschlag zeigt 2’300 kcal. Bis zur Zustimmung zu 233 statt 258 g Kohlenhydraten bleibt «Übernehmen» gesperrt.
3. Zurück zur Tagesansicht und den Hinweis öffnen. Bestätigen, dann «Rückgängig». Am Vortag stehen weiterhin 2’400 kcal. «Beibehalten» blendet den Hinweis für diese Woche aus, auch nach einem Offline-Neustart. «Manuell fortfahren» beendet die Auswertung. Der Verlauf bleibt erhalten.
4. «Erhöhen» mit 0,2 kg pro Woche ergibt für dasselbe unveränderte Beispiel keinen Änderungsbedarf. Keine persönlichen Daten importieren. Freigabe für individuelle Empfehlungen steht aus.
