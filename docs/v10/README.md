# Momentum V10

Basis ist die V9 aus dem Auftrag. Die Entscheidungen D280 bis D287 gelten vor älteren Regeln. Der PR-Entwurf ist A, Portal. Der Datenbankname der normalen App bleibt unverändert. Die Vorschau verwendet eine getrennte Datenbank.

## Abschluss vom 23. Dezember 2026

- Auf der Trainingskarte steht «Zuletzt» ohne Minus. Über «Übung tauschen» und «Entfernen» lässt sich die aktive Übung weiter entfernen. «Rückgängig» holt sie zurück.
- Bei einem frühen Zieldatum kannst du den vorgeschlagenen Termin antippen oder «Empfehlung übersteuern» wählen. Dann bleibt dein Datum stehen. Die App zeigt separat an, wann das Ziel mit dem berechneten Tageswert voraussichtlich erreichbar ist. «Rückgängig» hebt die Auswahl auf. Heute und vergangene Tage sind keine gültigen Termine.
- Die Auswahl gilt für diese Berechnung. Ändern sich Eingaben, braucht es eine neue Bestätigung. Das Tagesziel ändert sich erst mit «Als Ziel übernehmen». Die bisherigen Kaloriengrenzen bleiben bestehen.

| Trainingskarte | Termin wählen | Wunschdatum behalten |
| --- | --- | --- |
| ![Kniebeuge mit dem letzten Satz links oben](ansichten/training.png) | ![Neben dem empfohlenen Datum steht die Schaltfläche Empfehlung übersteuern](ansichten/zieldatum.png) | ![Der Wunsch bleibt stehen, darunter folgen Schätzung und Rückgängig](ansichten/wunschdatum.png) |

Die Bilder zeigen Beispieldaten am 22. Dezember 2026. Alle 2’648 Tests aus 162 Testdateien, die 413 Browserprüfungen fürs Training und die 51 Release-Prüfungen sind bestanden. Beim Update mit Prüfdaten blieben alle 210 Trainingssätze und 215 Food-Einträge erhalten, auch nach Offline-Neustart und Wiederherstellung aus einem Backup. Das [Review](Review.md) dokumentiert den Stand vor den beiden Abschlusskorrekturen.

## Rechenbeispiele

Für den Wechsel von 78,8 kg auf 75 kg ergibt die Näherung 3,8 × 7’700 = 29’260 kcal. In 147, 70 oder 56 Tagen sind das rund 199, 418 oder 523 kcal weniger pro Tag. Das Tagesziel wird auf Zehner gerundet und nie unter dem Ruhebedarf ausgegeben. Das Datum ist eine Planungshilfe und keine Garantie. Bestehende Tagesziele bleiben bis zur ausdrücklichen Übernahme unverändert.

- [NHS zum Abnehmen](https://www.nhs.uk/live-well/healthy-weight/managing-your-weight/tips-to-help-you-lose-weight/) nennt 0,5 bis 1 kg pro Woche als Orientierung. Die App begrenzt die Rechnung auf 1’000 kcal Defizit pro Tag, rechnerisch rund 0,91 kg pro Woche. Ein langsameres Tempo ist möglich.
- [NHS zum Zunehmen](https://www.nhs.uk/live-well/healthy-weight/managing-your-weight/healthy-ways-to-gain-weight/) nennt für Erwachsene ungefähr 300 bis 500 zusätzliche kcal täglich. Die App lässt auch kleinere Überschüsse zu. Die 7’700 sind eine grobe Näherung für beide Richtungen, keine NHS-Vorgabe.
- Die bisherigen Grenzen für Alter, Gewicht, BMI, maximal 15 Prozent Änderung, 1’600 bis 4’000 kcal und Ruhebedarf gelten zusätzlich. Eine unvollständige Makrovorgabe darf unter dem Tagesziel liegen. Bei vollständigen Angaben toleriert die App 20 kcal Rundungsdifferenz. 160 g Protein, 383 g Kohlenhydrate und 102 g Fett ergeben 3’090 kcal. Für 2’300 kcal bleiben bei gleichem Protein und Fett rund 186 g Kohlenhydrate.

## Suche und Packungen

Vor dem Umbau wurden 106 Eingaben mit erwarteten Wörtern festgehalten. Im Projektordner läuft der Vergleich mit `node scripts/verify/search-v10.mjs`. Die Dateien suche.txt, vorher.txt und nachher.txt enthalten alle Eingaben und ersten Treffer. Der automatische Wortvergleich steigt von 97 auf 98. Das ist kein Prozentwert für die allgemeine Suchqualität. Thon, Garnele, Greyerzer, Käse in Salzlake, Wein rot und Linse treffen die erwarteten Wörter nicht wörtlich. Bei Gouda und Spiegelei bleiben allgemeine oder ähnliche Einträge. Bei Proteinpulver ist das Produkt entscheidend. Der Scan ersetzt hier eine ungesicherte Standardangabe.

Die 14 öffentlichen Datensätze in off.json sind Auszüge aus [Open Food Facts](https://world.openfoodfacts.org/), Open Database License (ODbL). Abfrage über /api/v2/product/{code}.json. Die Tests prüfen die Mengen, mit getrennten Testwerten für die Nährstoffe. Zusätzlich wurden eine Mehrfachpackung und 500 g geprüft. Für die Browserbilder wurde die Originalantwort zu 3017620422003 lokal wiedergegeben. Keine physische Kamera und keine Garantie für die Vollständigkeit fremder Angaben.

## Vorlagen

Die bisherigen zehn Vorlagen wurden auf Aufteilung, Dopplungen und Übungsarten geprüft. Push/Pull/Beine A und B, Ober- und Unterkörper sowie Ganzkörper A und B bleiben bestehen. Die neue Vorlage deckt Kniebeuge, Drücken, Hüftstreckung, Ziehen, Schultern, Waden und Rumpf ab. Für Rudern mit dem eigenen Gewicht nur eine tragfähige, sichere Halterung verwenden. Fehlt sie, die Übung tauschen oder entfernen.

## Prüfen

Node.js 24 LTS wird empfohlen. Im Projektordner laufen nacheinander `npm ci`, `npm run typecheck`, `npm run test`, `npm run build`. Die lokale Vorschau startet mit `VITE_MOMENTUM_PREVIEW=1 VITE_MOMENTUM_DB=momentum-gym-review npm run dev`. In den Einstellungen lassen sich nach der Einführung Prüfdaten laden. Nur in der separaten Vorschau verwenden. Die vollständigen Browserprüfungen der V9 setzen teils frühere Bedienung und die Git-Geschichte voraus.

### Zusätzliche Browserprüfungen

Für die V10-Prüfungen eine getrennte Vorschau mit der Datenbank `momentum-gym-review` erstellen. Die Prüfdaten ersetzen den Inhalt dieser Vorschau. Niemals gegen eine echte Datenbank ausführen. Auf dem Mac die Browserpfade an die eigene lokale Installation anpassen.

```sh
VITE_MOMENTUM_PREVIEW=1 VITE_MOMENTUM_DB=momentum-gym-review npm run build -- --outDir dist-review
node scripts/verify/pages-server.mjs --port 4174 --dir dist-review
```

Im zweiten Terminal aus demselben Projektordner mit installiertem Chromium und Playwright WebKit prüfen.

```sh
export URL_PREVIEW=http://127.0.0.1:4174/Momentum-App/
export DB_NAME=momentum-gym-review
export CHROMIUM_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PIXELS=1 LANGUAGES=de,en node scripts/verify/v10.mjs
node scripts/verify/v10-webkit.mjs
```

Für den Wechsel von V9 zu V10 benötigt `node scripts/verify/v10-upgrade.mjs` zusätzlich `V9_DIR` und `DIST_PREVIEW`. Beide müssen auf getrennte Build-Ordner mit gleicher Vorschau-Datenbank und gleichem Basispfad zeigen. Der Test startet seinen eigenen lokalen Server.

Die Entwicklungswerkzeuge wurden wegen der Sicherheitsmeldungen aktualisiert. Für die Testprojekte gilt die Konfiguration in vite.config.ts mit den drei Projekten aus vitest.workspace.ts. Ein Versionswechsel an der Produktivdatenbank ist nicht erforderlich.
