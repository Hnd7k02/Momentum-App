# Momentum Lab für iPhone

Eigener Gerätetest nach [V8 · 03](../docs/v8/03-ios.md). Die PWA funktioniert separat. Dieser Prototyp ist auf Linux bis zum Web-Bundle, den Datenregeln und der Swift-Syntax geprüft. Der erste Xcode-Build, Signierung, WKWebView und echte Gerätefreigaben stehen noch aus.

## Direkt in Xcode 15.2 öffnen

Für den ersten Simulatorlauf gibt es das vorbereitete Archiv `Momentum-Xcode-15.zip`. Den ganzen Ordner entpacken und `MomentumLab.xcodeproj` per Doppelklick öffnen. Oben `MomentumLab` und einen iPhone-Simulator mit iOS 17.2 auswählen. Mit ⌘R starten. XcodeGen und Homebrew werden für dieses Archiv nicht benötigt. Der Simulator hat eigene, anfangs leere App-Daten. Die Prüfung auf einem echten iPhone folgt separat.

## Aus dem Quellpaket mit XcodeGen starten

Das ZIP enthält den fertigen lokalen Web-Build und die Swift-Quellen. Zum Bauen braucht es einen Mac mit Xcode und [XcodeGen](https://github.com/yonaskolb/XcodeGen). XcodeGen lässt sich mit Homebrew über `brew install xcodegen` installieren. Nach dem Entpacken im Terminal im Ordner `Momentum-Lab-iOS` den Befehl `sh prepare.command` ausführen. Das Skript erzeugt das Xcode-Projekt aus `project.yml` und öffnet es. Danach Team und Kennungen wie unten einrichten. Die ZIP-Datei enthält keine signierte App und kein Benutzerprofil.

## Aus dem Repository bauen

Auf einem Mac mit Xcode, XcodeGen, Node und installiertem iOS-SDK im Hauptverzeichnis ausführen. Das eingecheckte Porträt lässt sich mit `CHROMIUM_PATH=… node tools/render-widget.mjs` aus dem integrierten Modell neu erzeugen.

```sh
npm ci
VITE_MOMENTUM_DB=momentum-gym-ios-prototype npm run build -- --mode ios --base / --outDir ios/Web --sourcemap false
cd ios
mkdir -p Generated
xcodegen generate
xcodebuild -project MomentumLab.xcodeproj -scheme MomentumLab -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
```

In Xcode die Einstellung `MOMENTUM_IDENTIFIER` auf einen eigenen eindeutigen Bezeichner und das Team für beide Targets setzen. Die App Group `group.$(MOMENTUM_IDENTIFIER)` für beide Targets registrieren. Nur die App benötigt HealthKit. Auf einem Testgerät ab iOS 17 die App aus Xcode starten. Kein App-Store- oder TestFlight-Schritt.

## Welche Daten wohin gehen

- Lokale Web-Oberfläche und GLB aus dem signierten App-Paket. Der Host erlaubt nur das mitgelieferte Hauptdokument. Die Schnittstelle prüft Hauptframe, WebView, Schema, Host, Pfad und erlaubte Nachrichten. Im Browser-Build entfallen die Anbindung und die Einstellungszeilen. Ohne Freigabe bleiben beide Optionen aus.
- Der native Prototyp hat eine eigene Datenbank. Ausschliesslich ein synthetisches V8-Profil über Einstellungen importieren. Der Import ersetzt das Zielprofil. Die native Kopie ist ab dann die Quelle für diesen Test. Zwischen Safari, installierter PWA und Prototyp gibt es keine laufende Synchronisation. Beim Import und beim Löschen schaltet der Host beide Freigaben aus und entfernt die Widget-Zahlen.
- In Einstellungen → iPhone kann das Lesen von Körpergewicht eingeschaltet werden. Erst dann erscheint der Systemdialog. Die Abfrage erfasst die vier abgeschlossenen Wochen, auf Tagesgrenzen in der Zeitzone der Messung begrenzt. Ohne Metadaten gilt die aktuelle Gerätezone. Pro Tag gewinnt die letzte Messung. Gleichstände werden über Quelle und UUID aufgelöst. Nur Tag und Gramm gehen an den temporären Wochenbericht. Eigene Werte gewinnen immer. Neue Abfragen ersetzen die vorherige Auswahl. Keine Health-Schreibrechte, keine Änderung früherer Trainings, keine Health-Daten in Backup, App Group, Logs oder Produktanfragen. Ausschalten beendet den Abruf. Die Systemfreigabe selbst verwaltet iOS.
- Das [Porträt](Widgets/Portrait.png) ist ein eigener statischer Render. Das kleine Widget öffnet Gym. Das mittlere Widget verlinkt Gym und Scanner getrennt. Standardmässig sind nur die Einstiege sichtbar. Bei Zustimmung gehen Datum, Zeitstempel, Trainingstage, optionales Wochenziel, laufendes Training als Ja/Nein und die verfügbaren Kaloriensummen in die App Group. Mitternacht erhält einen eigenen Eintrag ohne Zahlen. Die nächste Aktualisierung plant iOS. Bei offenem Formular oder Training behält die laufende Eingabe Vorrang.

## Vor Gerätefreigabe

1. iOS-Version und Gerät notieren. Erststart, Safe Areas, Tastatur, Kamera und kalten Offline-Start prüfen. Für den lokalen WebKit-Ursprung insbesondere IndexedDB-Persistenz, Sicherheitsursprung der Nachrichten, Modul- und GLB-Laden sowie Kamera-Fallback auf Gerätesuche und Barcode-Eingabe prüfen.
2. Eine synthetische V8-Sicherung mit offener Session importieren. IDs, Mengen, Singles, Zielhistorie und manuelle Gewichte mit der Quelle vergleichen, erneut öffnen und exportieren. Der Export über den iOS-Dateidialog ist noch unbestätigt.
3. Ohne Health, mit abgelehntem Zugriff, mit lesbaren Messungen und nach Entzug testen. Gleichen Tag in kg und lb, Korrektur, Löschung, manuelles Überschreiben, Zeitreise und wiederholtes Öffnen abdecken. Abschalten und Verlauf vergleichen.
4. Beide Widgetgrössen im privaten und freigegebenen Modus, grosse Schrift, Tönung und helle/dunkle Hintergründe fotografieren. Ohne Ziel, über Ziel, bei Tages- und Wochenwechsel sowie mit abgelaufener Session prüfen. Aktualisierungsverzögerungen nach dem Ausschalten dokumentieren.
5. Kalt und warm öffnen. Bei aktivem Training keine zweite Session starten. Offene Eingaben erhalten. Die Scannerseite darf nie allein durch den Link buchen. Testen, ob Signierung und App Group eine sichere Datenübergabe erlauben. Bis zur Geräteabnahme bleibt der Prototyp separat.
