# Übergabe und Fortschritt

**20.12.2026 · V5** · Isoliertes Testprofil, ausschliesslich synthetische Daten. Der bestehende Export bleibt beim Nutzer. Keine Freigabe für den Livebetrieb.

| Etappe | Ergebnis zum Abhaken | Stand |
|---|---|---|
| 0 | Refs, Arbeitsbaum, Basis-Tests, Gym-Bilder vor Änderung, Backup-Fixture aus WP4 prüfen. Früh die echten Online-Schnittstellen und den Kameraweg auf technische Blocker prüfen. | Geprüft, Basisfehler siehe unten |
| 1 | Historische Fakten, Upgrade, Backup-Kompatibilität und isolierte Tests. Gym/Food-Wechsel inklusive laufender Trainings. | Upgrade bestanden |
| 2 | Tagesring, Eingabe, Standardplan, Makros, Mikros, Favoriten, eigene Meals und Kopieren. | Implementiert, Browserlauf grün |
| 3 | Schweizer Katalog, Produktdienste, Scanner, Bildspeicher, Offline- und Fehlerfälle. | Scanner geprüft, vier reale Artikel laut iPhone-Rückmeldung OK |
| 4 | Erfolge ablösen, echte Singles, Blackout-Ansichten, Wischen, Historie und Auto-Hinweis. | Implementiert, V5-Prüfungen bestanden |
| 5 | Regression, Performance, Gerätecheckliste, Übersetzungen, Screenshots und Übergabe auf V5. | V5 geprüft, grosse Browser-Regression unvollständig |
| 6 | Separater Körperversuch mit Vorher/Nachher und Empfehlung. V5 behält den bisherigen Körper. | 720bbb6 auf codex/momentum-v5-body, bisheriges Modell beibehalten |

## Pro Etappe fortschreiben

| Git-Stand und Datum | Tatsächlich erledigt | Prüfung und Exitcode | Bild oder Log | Offen und nächster Schritt |
|---|---|---|---|---|
| ea41848 | WP4 als Ausgangspunkt | Vorher-Bild, Exit 0 | [Vorlagen](referenzen/README.md) | Reproduzierbare Testdaten |
| 6514225 | Migration und Format 5 | Upgrade 0 | [Vergleich](screenshots/gym/README.md) | Geräteprüfung |
| c902111 · d544d85 | Food und Bereichswechsel | Food und Scan 0 | [Food](screenshots/food/README.md) | Kamera, Produkte, OFF |
| 5875e6e | Rekorde aus Singles | PR 0 | [PR](screenshots/pr/README.md) | Randgesten, Tastatur |
| b06a8fd · 819ff05 | Korrekturen und reale Schnittstellen | Build, Units, off-smoke 0 | [Quellen](QUELLEN.md) | Browser-Identifikation |
| 47f9405 · 949a6f3 | Wiederherstellung, Offline, Rezept und Gesten | Release 0, verify 130 | [Wiederholung](PRUEFUNG.md) | Vollständige Browser-Suiten und iPhone |
| 7418e34 · e731023 | Getrennte Studie | Modell, Viewer und Touch 0 | [Vergleich](https://github.com/Hnd7k02/Momentum-App/tree/e731023/docs/v5/screenshots/body) | Bisheriges Modell belassen |

Zwischen «bestanden», «fehlgeschlagen», «blockiert», «offen» und «nur simuliert» unterscheiden. Beim Fortsetzen zuerst mit Git und den vorhandenen Tests abgleichen. Keine Testresultate aus dem WP4-Protokoll auf V5 übertragen.

### 20.12.2026 · Etappe 0 · d730c36

Frischer sauberer Klon von Hnd7k02/Momentum-App. Beide Codex-Refs d730c36, Default und WP4 ea41848. Alle sechs Tafeln visuell verglichen. Node 24.22.3, Chromium 156, isolierte Profile, momentum-gym-v5-test. npm ci und tsc -b Exit 0. Basis-Tests treffen auf fest kodierten Produktionsnamen in Assertions und EPERM für Unterprozesse. Eigener alter Build unter .artifacts/wp4, reproduzierbare synthetische Datei aus dessen Service. OFF v3 3017620422003 und Search-a-licious skyr HTTP 200 mit CORS, BLV 7.1 Excel erreichbar und mit Quellenangabe nutzbar. Geräteprüfung ausstehend.

Basislauf Exit 1 (1623 bestanden, 31 fehlgeschlagen, 11 übersprungen). Reproduktion mit BASELINE=1 node scripts/verify/upgrade-v5.mjs Exit 0, [Gym vorher](screenshots/gym/393x852-de-CH-vorher.png), Dock nach 429 ms im Einzelversuch. Schema 7 legt ausschliesslich fünf neue Stores an. Format 5 validiert auch verschachtelte Zutaten. Format 4 verlangt Schema 6 und initialisiert neue Sammlungen leer. Export liest einen gemeinsamen Transaktionsstand. Erstlauf gezielt 118/119, irrtümlich veränderte Ziel-Assertion wiederhergestellt.
Gezielte Wiederholung Backup, Storage, Resilienz und Legacy inkl. Formatwechsel 120/120 Exit 0. Modellvalidierung 10/10.

### Etappe 1 · 6514225

Build und node scripts/verify/upgrade-v5.mjs Exit 0. Im selben Chromium-Origin Schema 6→7, alle acht Stores tief identisch, Wochenwerte und vier sichtbare Muskelgruppen identisch. Messung Dock 777/632 ms einzeln, keine Aussage zum iPhone. Etappe 2 Rechenkern und Routing 18/18 Exit 0. BLV-Referenzblatt Juni 2022 geprüft, Vergleich optional 25–64, bei unbestimmtem Phytat-/Menopausenstatus kein pauschales Zink- bzw. Eisen-Ziel. Katalog 1246 eindeutige IDs.

### Etappen 2 und 3 · c902111 + Arbeitsstand

Gemeinsamer Kopf, eigene Docks, Tagesnavigation, Katalog, Eingabe, Ziele, Rezepte, Makro- und Mikroseiten, OFF, Kamera und lokaler Fotoweg. Decoder ZXing JS statt WASM ohne CDN. Online erst nach Datenhinweis per Tipp. Vite-Build und 93 gezielte Tests Exit 0 nach Aktualisierung der WP4-Regel gegen das Wort Food und typografischem Fix. Gym 220,54 kB gzip, Food 104,21 und Decoder 117,58 separat. Erster Mobiltest mit Software-WebGL Timeout bei Wiederaufnahme, Wiederholung mit Ersatzbild. Visuell Ring und Kopf nahe Tafel 01, Ziel-Checkbox und Ring-Nullpunkt nach Vergleich korrigiert.

### Etappe 4 · auf d544d85

Einzelwiederholungen aus dem Training bleiben abgeleitet. Neue Sätze und Vergleich vor Meldung in einer Transaktion, historische Tagesfolge, manuelle Versuche und Favorit. Menü, Verlauf und Rücksprung zum Quellsatz. Alte Abschlussmeldungen entfernt. Der alte Hash bleibt als Adresse bestehen.

- Integration scripts/verify/v5.mjs Exit 0 mit Ersatzbild. Laufendes Training samt Satz blieb erhalten, Tageswechsel, 258 g, 760 kcal übrig, Doppeltipp, verweigerte Kamera, Offline-Neustart und lokale Suche geprüft. Bilder bei vier Breiten verglichen.
- scan-v5.mjs Exit 0 mit tatsächlicher EAN-Dekodierung aus Canvas-Stream, synthetischer OFF-Antwort und Kontrolle der Tracks bei später Freigabe. Kein Beleg für eine iPhone-Kamera.
- Voller Unitlauf Exit 1 mit 1671/1673. Farbvariablen und zeitliche Reihenfolge korrigiert. Gezielte Wiederholung mit neuen Prüfungen 66/66 und tsc -b Exit 0. PR-Browserlauf deckte verdecktes Menü auf. Stapelreihenfolge korrigiert und Platz für längsten Titel reserviert. Neue Gesamtläufe gestartet.

### Etappe 5 · 5875e6e und Korrekturen

- Gebündelter Browserlauf mit isolierter DB, Vite und Chromium. pr-v5, scan-v5, v5 und upgrade-v5 nacheinander Exit 0. Wiederholte Randwechsel bei 4 und 12 Übungen, 16 Einträge ohne Gym-Session, Favorit nach erneutem Öffnen. Deutlich dunklerer Kopf gemäss Textvorgabe. Überlagerung behoben. [PR](screenshots/pr/393x852-de-CH-favorit.png).
- food-v5 Exit 0. 120 kcal über Ziel, Ziele erst nach Bestätigung, verspäteter Suchtreffer verworfen, Favorit, Offline-Fehler und lokaler Katalog, EN 320 mit Safe Areas und reduzierter Bewegung. [Food](screenshots/food/393x852-de-CH-ueber.png). Schichtenprüfung beanstandet direkten z-index, auf Token umgestellt.
- Echter REST-Test mit finalen Parametern zuerst HTTP 422 für Volltext. App-Parameter dort entfernt. off-smoke.mjs mit Origin https://hnd7k02.github.io im Chromium Exit 0, 19 akzeptierte Treffer von 20 bei skyr, 1 exakter Treffer bei 3017620422003. [Quellen und Grenzen](QUELLEN.md).
- verify am Zwischenstand. WP3 update-in-place 31/31, keine Veränderung an momentum. Timeout beim Klick auf sichtbaren Start bzw. Einstellungen in exercise-search und onboarding unter parallelem Software-WebGL. Separate Wiederholung mit Ersatzbild. Am Gym-Schalter 4,13:1 gemessen, Hintergrund nachgedunkelt. Vollständiger Lauf noch ohne Freigabe.

### Etappe 5 · b06a8fd / 819ff05

- [Reproduktion, Rückweg und iPhone-Liste](PRUEFUNG.md). Bildnachweise [Gym](screenshots/gym/README.md), [Food](screenshots/food/README.md) und [PR](screenshots/pr/README.md). Aufnahme unter Software-WebGL kam beim Vergleich teils vor den Farben. Upgrade-Skript wartet nun auf das eingefärbte Modell.
- Wiederholung exercise-search mit Ersatzbild 212/212 Exit 0. 19 Messungen mobile-v5 ohne zu kleine Ziele, horizontalen Beschnitt oder Kontrast unter 4,5. Gym mindestens 5,09 und Food 5,07 auf den vier Breiten. Pfund-Korrektur, Löschen und Undo erfolgreich. Danach Timeout Exit 1 durch falsche Testannahme zur Route nach Reload. Gemäss A14 Neustart auf Gym, im Test PR wieder öffnen.
- Unit-Zwischenlauf 1675/1676, Exit 1 wegen Schichtentoken, korrigiert. Fehler im Typcheck der neuen Gruppierung bereits in 819ff05 behoben. Vollständige Wiederholung und Build aktiv.

### Etappe 5 · 47f9405 · Integration nach den Korrekturen

- `npm run build -- --outDir .artifacts/final` einschliesslich tsc -b und validate:body, dann food-v5.mjs, scan-v5.mjs, v5.mjs und pr-v5.mjs nacheinander Exit 0. Isolierte DB momentum-gym-v5-test. Browser-Fallback im Workout, tatsächliche Kamera-Pixel aus synthetischem Canvas und lokaler Foto-Decoder. Vom PR zum [Quellsatz](screenshots/gym/393x852-de-CH-quelle.png), kein zusätzliches Training und kein manueller Versuch. [Abschluss](screenshots/gym/393x852-de-CH-abschluss.png) behält die regulären Satzvergleiche.
- mobile-v5.mjs auf demselben Build Exit 0. 19 Ansichten geprüft. Dezimalangabe in lb präzise in Gramm gespeichert, Korrektur auf 240 lb über Löschen, Undo und Reload wiedergefunden. Alle untersuchten Texte ab 4,65:1 und alle vom Prüfhelfer erfassten Bedienelemente mindestens 44 × 44. Das ersetzt weder die VoiceOver-Prüfung noch echtes Pinch-Zoom.
- Wiederholung mit aktivem WebGL unter Last zuerst Timeout am sichtbaren Einstellungen-Knopf, dann ERR_ABORTED beim Seitenwechsel unmittelbar nach dem WP4-Import. Überprüfung auf die tatsächliche Wiederherstellungsbestätigung umgestellt. Kein Fehler am Datenbestand in den abgeschlossenen Vergleichen.

**Gesamtergebnis des Unitlaufs** · `npm run test` auf 819ff05, Exit 0, 110 Dateien mit 1’677/1’677 Tests in 830,53 s. Im Log stehen React-act-Warnungen aus bestehenden Tests. Die Tests zur Speicherung und die echte Wiederherstellung prüfen synthetische Profile. Das Privatbackup wurde nie verwendet. Im Vite-Build liegen Hauptcode bei 223,93 kB, Food bei 101,52 kB, der lokale Decoder bei 117,58 kB und der unveränderte Viewer bei 241,60 kB gzip. Die Warnung zu Chunks über 500 kB unkomprimiert bleibt. Kein externer Katalog wird beim Gym-Start kontaktiert. Die statischen Chunks werden vom Worker für Offline-Nutzung vorgehalten. Software-WebGL unter Last ist kein Belastungstest des iPhones.

| Matrix | Nachweis | Grenze |
|---|---|---|
| G1–G2 | v5 mit und ohne WebGL, upgrade-v5, update-in-place, release | Reale Geräte, Speicher, App-Wechsel und Wärme offen |
| D1–D3 | upgrade-v5, v5.test, Backup-, Storage- und Resilienztests | Keine Wiederherstellung auf dem privaten Gerät |
| F1–F5 und F7 | food-v5, v5, recipe-v5, scan-v5, nutrition.test, v5.test | Tageswechsel und Sommerzeit zusätzlich auf iOS durchspielen |
| F6 | scan-v5, off.test, food-v5, off-smoke | Echte Kamerafreigabe und Händlerabdeckung, alle Fehler im realen Browser, Bildlizenzen bei Veröffentlichung |
| P1–P4 | pr-v5, mobile-v5, v5, singles.test, v5.test, two-workouts, achievements | iOS-Randgesten und reale Tastatur prüfen |
| B1 | Nur codex/momentum-v5-body ab 47f9405 | Kein Transfer |

### Abschluss der Integrationsprüfung · 20.12.2026

- Die Wiederholung von upgrade-v5 mit WebGL und reduzierter Bewegung ist mit Exit 0 abgeschlossen. [WP4](screenshots/gym/393x852-de-CH-vorher.png) und [V5](screenshots/gym/393x852-de-CH-nachher.png) zeigen das eingefärbte Modell. Alle acht bisherigen Stores und die ausgewerteten Gym-Texte sind identisch. Einzelmessung des Docks unter hoher Last 965 / 7’363 ms. Wegen gleichzeitig laufender Software-Renderer und der Streuung gegenüber dem ersten Paar bleibt die Startzeit auf dem Gerät offen.
- F3 im neuen recipe-v5.mjs Exit 0. [Rezept mit 1’200 kcal](screenshots/food/393x852-de-CH-rezept.png) für vier Portionen, [1,5 Portionen](screenshots/food/393x852-de-CH-anderthalb.png) mit 450 kcal am 28. März. Ausbeute auf zwei geändert, Eintrag am 29. März über den Zürcher Sommerzeitwechsel kopiert und auf 0,5 Portionen zum Abendessen geändert. Undo und Reload erhielten beide Einträge samt Originalzutaten, Favorit und geändertes Rezept getrennt.
- Der WP4-Sammellauf auf einem Zwischenstand wurde nach Timeouts manuell beendet, Exit 130. Kein grüner Gesamtlauf. update-in-place 31/31. Erneut ohne WebGL mit Ersatzbild exercise-search 212/212 und onboarding 358/358, Exit 0. Bei 393 CSS-Pixeln two-workouts 67/67 und plans 91/91, Exit 0. achievements zuerst 48/49, Exit 1 wegen 4,15:1 am Schalter im älteren Preview. Nach neuem Preview-Build aus derselben Quelle 49/49, Exit 0 einschliesslich Jahreswechsel. Die Fallback-Läufe ersetzen die ausstehenden WebGL-Regressionen nicht.
- Settings bei 393 px 153/153 Exit 0. Prüfung über Mitternacht, Körpergewicht, Wiederherstellung der Eingabefähigkeit, Pause, eigene Daten löschen und WP3-Datenbank unverändert. Ausschliesslich das isolierte Profil wurde gelöscht.


### 949a6f3 · Release- und WebGL-Prüfung

- **release.mjs 50/50 Exit 0**, einzeln auf der fertigen V5-App und neu gebauter Preview. Geprüft wurden die Builds und ihre Offline-Listen, fünf Erststarts, Training, Reload, Offline-Modell, zehn Muskelgruppen, Pläne, PR, Food und ein weiterer Satz ohne Netz. Null fehlgeschlagene Anfragen im Offline-Abschnitt. Das zweite Browserprofil lehnte fremde und abgeschnittene Dateien ab. Alle Stores nach Wiederherstellung identisch, Export bei gleicher Uhr bytegleich mit 66’513 Zeichen. Löschen, erneute Einrichtung und Import erfolgreich. Die WP3-Datenbank blieb unverändert.
- **v5.mjs mit GL=1 Exit 0** auf Chromium 156 mit Software-WebGL und reduzierter Bewegung. Beim Wechsel von Gym auf Food kein Canvas oder Video und in der Messsekunde keine weiteren Zeichenaufrufe. Beim Zurückgehen genau ein Canvas auf Gym, ein gespeicherter Satz, eine Session und null manuelle Versuche. Kein externer HTTP-Aufruf im Ablauf. [Start](screenshots/gym/393x852-de-CH-start.png) und [Fortsetzen nach Offline-Start](screenshots/gym/393x852-de-CH-fortsetzen-webgl.png). Die Aufnahmen von PR-Hinweis, Abschluss und Quellsatz sind bytegleich zum Fallback-Lauf.
- **3D-Studie** nur auf [codex/momentum-v5-body](https://github.com/Hnd7k02/Momentum-App/tree/e731023/docs/v5/screenshots/body) mit 7418e34 und e731023. 109/109 Viewer-Tests und 10/10 direkte Touch-Treffer einschliesslich Shorts. Vor allem Schläfen und Kinn wirken zu kantig. Empfehlung für die App bleibt das bisherige Modell. Beide Produktionsbuilds liefern identisches JS, CSS, HTML, GLB und identische Bilder aus. Im Worker weicht nur die Reihenfolge einzelner gleich benannter Bilddateien ab. Keine Übernahme, keine Veröffentlichung.

### Wiederholung ohne parallele Browserläufe

`BUILT=1 DIST_APP=.artifacts/final node scripts/verify/upgrade-v5.mjs` mit vorbereiteter ea41848-Kopie im isolierten Profil, Chromium 156, 393 × 852, reduzierte Bewegung, Software-WebGL, Worker blockiert. Neues Dokument je Schritt, identische Cache-Header. Ein MutationObserver misst vom ersten Testskript im Dokument bis zum sichtbaren, aktivierten Startknopf. Die äussere Zeit enthält die Anfahrt im Browser sowie die Wartezeit der Teststeuerung. Das ist keine Messung der ersten tatsächlich abgeschlossenen Touch-Aktion.

| Schritt | Im Dokument | Ausserhalb | Daten |
|---|---:|---:|---|
| WP4 mit eingespielter Fixture | 183 ms | 5’142 ms | Schema 6 |
| Erstes V5-Öffnen einschliesslich Upgrade | 322 ms | 597 ms | Schema 7, alle acht alten Stores identisch |
| V5 erneut geöffnet | 176 ms | 442 ms | Alle 13 Stores identisch |

Exit 0. Erster Gegenlauf 125/336 ms im Dokument bzw. 379/569 ms ausserhalb für WP4/V5. Die hohe Streuung der Teststeuerung betraf auch WP4. Die zusätzliche Zeit des ersten V5-Aufrufs zeigte sich im Folgestart nicht mehr. Keine belastbare Hochrechnung auf iOS. Beide echten Upgrade-Bilder blieben beim erneuten Vergleich bytegleich.

**Offen** · Vollständiger ununterbrochener verify-Lauf einschliesslich wp4-shell, workout, der dichten 3D-Flächenprüfung sowie aller Sprach- und Bildschirmkombinationen. Zusätzlich iPhone-Messung von Start, Animationen, Speicher, Kamera, Hintergrund und Offline-Start. Die [Geräteliste](PRUEFUNG.md) und die [Quellen und Nutzungsbedingungen](QUELLEN.md) bleiben vor einer Veröffentlichung massgeblich. Keine reale Handelsquote aus den Testdaten ableiten.

### Gerätenachtest d9d567d · 20.12.2026

Rückmeldung vom iPhone mit Versionsangabe 27.2.1, 44 von 45 Punkten als OK markiert, darunter Kamera und vier Schweizer Produkte. Keine allgemeine Erfolgsquote. Gemeldeter Fall 52,5 kg manuell und 60 kg im Training war laut Rückfrage ein Satz mit mehreren Wiederholungen. Die Ein-Wiederholungs-Regel bleibt bestehen. Folgeschritt ist eine sichtbare Erklärung, eine direkte Übungssuche in der Rekordsammlung und eine flüssigere Zielerfassung. Keine Änderungen an Trainingsdaten oder an der Modellstudie.

### Verbesserung nach dem iPhone-Test · auf d9d567d

- Blackout beibehalten. Leere Sammlung mit Schnellzugriff zuerst auf zuletzt trainierte Übungen, bei leerem Verlauf auf Bankdrücken, Kniebeuge und Kreuzheben. Neue Suchansicht mit Name, Muskel oder Gerät und bisherigem Rekord. Wechsel innerhalb eines Versuchs lässt beim Abbrechen die Eingabe stehen. Die Sammlung zeigt die Anzahl, Verbesserung und die Ein-Wiederholungs-Regel. Ein schwererer letzter Arbeitssatz mit mehreren Wiederholungen bleibt Kontext und geht nicht in die Kurve ein.
- Browser-Reproduktion mit synthetischem Profil. 52,5 kg manuell, 60 kg × 3 als Arbeitssatz, Abschluss und PR-Prüfung. Stand 52,5 kg. Neues Training 60 kg × 1, genau +7,5 kg, zwei Kurvenpunkte, weiterhin ein manueller Eintrag. Erste Wiederholung wegen zwei gleich benannter freier Trainings im Testselektor abgebrochen, präzisiert und wiederholt. Kein Wechsel auf geschätzte Rekorde.
- Food mit kompakten Eingabefeldern, antippbaren Optionen und einer Vorschau direkt aus der bestehenden Berechnung. Bei geändertem Zielgewicht wird das Vorzeichen angezeigt. Ohne ausdrückliche Bestätigung wird kein Ziel gespeichert. Angaben zur Person bleiben flüchtig. Keine Schema- oder Modelländerung.
- Erster Typcheck der neuen Auswahlfelder meldete uneindeutige Typen, behoben. Build inkl. Typcheck und Modellvalidierung Exit 0, 182/182 gezielte Tests Exit 0. pr-v5, food-v5, mobile-v5 und v5 mit zusätzlichem Gerätetestfall in Chromium mit Ersatzbild Exit 0. Alle 30 Messungen auf den geprüften Breiten ohne horizontalen Beschnitt, Ziele unter 44 px oder Textkontrast unter 4,5. Das iPhone-Feedback bezog sich auf d9d567d, die geänderten Ansichten sind am Gerät noch zu prüfen.

### Nachprüfung 0cb4960

Persönliche Vorschau auf Port 3000 in einem isolierten Browser von d9d567d auf 0cb4960 aktualisiert. Nach «Neu laden» identische 13 Stores, weiterhin 52,5 kg. Suche und Offline-Start des Rechners erfolgreich, Exit 0. Bei 320 px war der Text der zweiten Aktion zweizeilig, bei 12 Rekorden stand die Anzahl allein. Beschriftung gekürzt, bei schmalen Displays die Lupe in der bereits beschrifteten Aktion ausgeblendet. Die Browserprüfung kontrolliert jetzt beide Umbrüche explizit.

### Abschluss des Nachtests im Browser · 087665c

- Vite-Build, pr-v5 und food-v5 in Chromium sowie 182/182 gezielte Tests erneut erfolgreich, jeweils Exit 0. Zähler und Suchaktion bleiben bei 320, 360, 393 und 430 CSS-Pixeln einzeilig. [Sammlung und Übungssuche](screenshots/pr/README.md) · [Rechner und Vorschlag](screenshots/food/README.md)
- Persönliche Vorschau von 0cb4960 auf 087665c mit der Update-Funktion neu geladen. Alle 13 Datensammlungen im synthetischen Profil vor und nach dem Wechsel identisch. Der Rekord mit 52,5 kg, die Suche und die Offline-Ansicht der Ziele geprüft, Exit 0.
- Sechs separate iPhone-Prüfpunkte in der persönlichen Vorschau. Fortschrittsanzeige, lokales Wiederöffnen und Kopieren mit Fehlernotiz bei 320 px geprüft, Exit 0. Die 45 ursprünglichen Antworten behalten ihren eigenen Speicherbereich.
- Noch am iPhone zu prüfen sind bestehende Favoriten und Rekorde, Suche mit Abbruch, 60 kg × 3, 60 kg × 1, direkte Vorschau der Tagesziele sowie die ausdrückliche Übernahme. Der vollständige WP4-WebGL-Lauf bleibt offen. 3D-Studie, Live-Branch und Datenformat unverändert.

### iPhone-Rückmeldung zum Rand und zur PR-Eingabe · auf 6c7bb26

- Beim Ziehen bewegte sich auf den iPhone-Bildern auch das Dock. D218, D242, D252 und D253 hatten bereits Flächen am inneren Scrollbereich und an der App eingefärbt. Jetzt liegt die App fest im Sichtbereich. Der Höhenausgleich der installierten App gilt am Rahmen. Das Dokument bekommt keine zusätzliche Höhe. Die inneren Seiten behalten natives Scrollen, horizontale Gesten und Zoom. Keine neuen Touch-Listener.
- Erster Vite-Build und 151 Tests für Darstellung, Navigation und Einführung Exit 0. Chromium mit Safe-Area-Vorgaben und echten Touch-Ereignissen. Nach Korrektur des DevTools-Befehls, des vertraglichen Dockabstands und einer im Test mitverschobenen Statusleiste lief die Farbprobe bei 320, 360, 393 und 430 px durch, Exit 0. Die freigelegten Flächen werden im Test gezielt verschoben. Chromium erzeugt selbst kein iOS-Federn.
- Bei der Bildprüfung blieb an der Grenze zum festen Band eine kleine Stufe von 8 RGB-Stufen. Angleichung der Farben am Übergang, Glanz nur noch im Band. Der ResizeObserver und dessen Layoutmessung entfallen. Die Food-Detailseiten erhalten denselben Schutz. Erneute Prüfung mit trainiertem Profil und unterster Pixelzeile des Bands.
- Der neue Produktentscheid ersetzt die Schrittweitenwahl und die automatische Erhöhung im manuellen Versuch durch direkte Dezimaleingabe. Änderungen getrennt von der Randkorrektur. Kein Eingriff in Trainingsgewichte, Bestwertregeln, Schema oder 3D.

**Randprüfung** · Nach Auswahl des sichtbaren Bands im gestapelten Food-Bereich alle neun Farbproben einschliesslich der letzten Bandzeile ohne RGB-Abweichung. Getestet an Gym, Food, Tageszielen und Einstellungen. Touch in beide Richtungen mit gefülltem Profil, festes Dock und Dokumentposition erfolgreich. Dieser Browserlauf mit Ersatzbild bestätigt die gerenderten Ebenen. Die Darstellung der iOS-Systemleiste und das native Federn bleiben am Gerät zu beurteilen.

### Direkte PR-Eingabe · nach b189f2c

Neuer Versuch ohne Vorgabewert, sichtbare Eingabelinie mit Dezimaltastatur und Differenz. Eingabeende schliesst nur die Tastatur. Speichern erfolgt mit «Geschafft» oder «Nicht geschafft». Beim Bearbeiten bleiben die ursprünglichen Gramm erhalten, wenn die Pfundanzeige unverändert ist. Aus der siebenstelligen Pfundprobe mit drei Nachkommastellen folgt ein zusätzlicher Test für eine reine Datumskorrektur.

Erster Build einschliesslich Modellvalidierung, PR-Browserlauf und 30 mobile Messungen Exit 0. 110 kg auf 118,75 kg mit +8,75 kg und auf 111.25 kg mit +1,25 kg geprüft. Nach Kontrolle der gerenderten Ansichten die eckige Fläche am deaktivierten «Nicht geschafft» entfernt. Der abschliessende Durchlauf umfasst zusätzlich die überarbeitete Statusleiste.

### b189f2c und f95f0ab · Querformat und aktualisierte App

- `wp4-shell` am Zwischenstand mit festem App-Rahmen, WIDTHS=393, WebGL, 97/97 Exit 0. Einzeln mit separatem Testprofil. Keine Aussage über die gesamte WP4-Matrix. Typecheck und 199/199 gezielte Tests bestanden.
- `npm run build`, pr-v5, mobile-v5, v5 und food-v5 am Stand f95f0ab Exit 0. Alle 30 Messungen bestanden, auch das Abrunden der Pfundanzeige nach Datumskorrektur lässt 511’994 Gramm unverändert. Die persönliche Vorschau hat den Wechsel ab 087665c mit allen 13 Sammlungen, 52,5-kg-Testwert, abgebrochenem Versuch und Offline-Neustart unverändert übernommen.
- Neuer Querformattest erst rot. Bei einer seitlichen Safe Area von 59 px reichten die Food-Navigation, Zurück bei Zielen und PR-Kopf, Eingabe und Erfolg bis 16 bzw. 24 px an den Rand. Seitliche Abstände an das gemeinsame Raster gebunden. Alle fünf Fälle und die neun Farbproben mit aktivem WebGL bestanden, Exit 0. PR und 30 Messungen danach erneut Exit 0.
- In den gerenderten Querformatbildern überlagerte das Food-Dock einen Teil der Makros. Die Tagesübersicht steht auf kurzen, breiten Displays in zwei Spalten. Kontrollbilder mit 568 × 320, 812 × 375 und 852 × 393, keine Überlagerung der Aktionen im Kopf und keine Überbreite. Vite, edges-v5 mit Ersatzbild, food-v5 und 123/123 Tests für Stile und Ernährung Exit 0. Keine Änderung an der Berechnung.

### 2fe207b · Rand, Eingabe und Rotation mit gefülltem Profil

- Persönliche Testvorschau von f95f0ab auf 2fe207b per «Neu laden» aktualisiert. Alle 13 Sammlungen nach dem Wechsel identisch. Der manuelle Rekord mit 52,5 kg blieb erhalten. Leere Eingabe, 53,75 kg mit +1,25 kg, Abbruch ohne Schreibzugriff und Ziele nach Offline-Neustart geprüft, Exit 0. Keine Änderung an Schema 7, Backup 5 oder dem bisherigen Körper.
- Aufnahmen von [Gym mit freigelegtem Hintergrund](screenshots/gym/393x852-de-CH-rand.png), [PR mit leerem Feld](screenshots/pr/393x852-de-CH-eingabe.png) und [Food im Querformat](screenshots/food/852x393-de-CH-quer.png). Bei 568, 812 und 852 px stehen Makros und Ring nebeneinander. Zurück bei 393 px stehen die Makros unter dem Ring. Mit 1’640 von 2’400 kcal vor und nach Rotation und nach einem Offline-Neustart 760 kcal übrig. Die drei Querformate sind mit gefülltem Profil im Test edges-v5 verankert, Exit 0.
- Vollständiger Lauf von Vitest mit drei Workern, 1’678/1’678 in 110 Dateien, Exit 0. Bestehende React-Warnungen zu asynchronen Zustandswechseln in Tests für Pläne, Körpergewicht und Abschluss. Modellvalidierung, Typprüfung und Build Exit 0. Vite meldet weiterhin grosse Pakete für den Einstieg und den bei Bedarf geladenen Viewer, komprimiert 225,14 bzw. 241,60 kB.
- [Zweite Studie mit Bildvergleich](https://github.com/Hnd7k02/Momentum-App/tree/720bbb6/docs/v5/screenshots/body) ausschliesslich auf codex/momentum-v5-body. 3e2ef84 und 8174795 mit Kontur, Licht und neutralem Bund. 109/109 Viewer-Tests und 10/10 direkte Treffer. Die sichtbare Kinnkante im Profil spricht für das bisherige Modell. Keine Übernahme.
- [Am iPhone nachprüfen](PRUEFUNG.md) in Safari und auf dem Home-Bildschirm. Vor allem das native Federn unter der Statusleiste, die Dezimaltastatur im PR-Versuch und die Abstände nach dem Drehen sind gerätespezifisch. Chromium unter Linux liefert dazu nur die Ebenen und Pixel der Webseite. Die früheren 45 Rückmeldungen betreffen d9d567d.

**Wiederholung mit dem finalen Build von 2fe207b** · upgrade-v5, scan-v5, recipe-v5 und v5 nacheinander Exit 0. WP4 mit Schema 6 und V5 mit Schema 7 auf derselben Testadresse, alle acht übernommenen Sammlungen identisch. Anschliessend 13/13 Sammlungen beim erneuten Laden identisch. [Vorher](screenshots/gym/393x852-de-CH-vorher.png) und [nachher](screenshots/gym/393x852-de-CH-nachher.png) mit WebGL. Dock im Dokument nach 70, 204 und 101 ms bei WP4, Upgrade und erneutem Start, Einzelmessung mit SwiftShader. Alle 35 Offline-Dateien und die Worker-Revision entsprechen der persönlichen Vorschau. Die Reihenfolge der Worker-Liste kann abweichen. Der synthetische Kamera-Stream wurde lokal als EAN-13 gelesen. Die Kopie des Rezepts über den Sommerzeitwechsel behielt 450 kcal. Nach einem manuellen 52,5-kg-Rekord hielt 60 × 3 die Marke und 60 × 1 brachte +7,5 kg. Die Prüfbilder wurden erneut gesichtet.

### Training und PR nach der Wiederholung

- `WIDTHS=393 ONLY=workout npm run verify -- --no-build` mit Testdatenbank und aktivem WebGL 208/208 in 483 s, Exit 0. Der zuvor unter Last abgebrochene Trainingstest lief über freie und geplante Workouts, kg/lb, Eigengewicht, Assistenz, Zeit, Bestätigung, Korrektur, Abschluss, Verlauf und Körperfarbe. [PR-Bilder](screenshots/pr/README.md) in einem separaten pr-v5-Lauf erneuert, Exit 0. Dateigrössen in Pixeln und Verlinkung aller 54 Gym-, Food- und PR-Aufnahmen kontrolliert. Der gesamte WP4-Sammellauf und der dicht abgetastete 3D-Test stehen aus.
- Während der Arbeit kamen 93992b1 und 2ef24e9 mit der separaten V8-Roadmap auf GitHub hinzu. Die lokalen V5-Commits wurden vor dem ersten erfolgreichen Push darauf neu aufgebaut. Vergleich mit dem getesteten Stand zeigt identischen App-Code, identische Assets und Testskripte. Die weiteren V8-Versuche bleiben vom V5-Build und seiner Datenbank getrennt. Kein Merge, kein Deployment.

### Unterer Bildschirmrand · nach aca17fe

Die iPhone-Aufnahmen zeigen einen etwa 59 CSS-Pixel hohen Bereich über dem Dock bei 393 × 852. Die bisherige Prüfung untersuchte nur den oberen Rand. Wiederherstellung der vollen Dokumenthöhe im installierten Modus nach D218, eigener Scrollbereich für die Inhalte und unveränderte feste Positionierung für Safari. Der neue Test phone-frame verkürzt zusätzlich die Ausgangshöhe um die Statusleiste und prüft die Trefferfläche am unteren Rand. Der erste Durchgang zeigte zudem bei 320 × 568 und 375 × 667 zu wenig Platz für «Weiter» beim Start. Dort gibt der Stern nun Platz frei.

- Die erste Fassung des kompakten Einstiegs las die Seitenabstände direkt aus. Nach Verwendung der gemeinsamen Randwerte alle 216/216 betroffenen Tests in 16 Dateien grün. TypeScript, Vite mit Testdatenbank, `scripts/verify/phone-frame.mjs` und `scripts/verify/edges-v5.mjs` mit Exit 0. Keine Änderung am Datenmodell oder an der PR-Regel.
- [Gym mit geladenem WebGL-Körper](screenshots/gym/393x852-de-CH-dock.png) und [kleiner Einstieg](screenshots/gym/320x568-de-CH-einstieg.png). Chromium, de-CH, DPR 1, 320 × 568 bis 430 × 932, Drehung auf 852 × 393. Bei 393 × 852 und simulierten 59/34 px läuft die App bis 852 px. Der Startknopf endet 34 px darüber und trifft am unteren Ende. Kein Scrollbedarf im ersten Schritt. Keine Farbabweichung am oberen Rand im Zugtest. Wiederholung mit `GL=1` für das Dock ebenfalls Exit 0.
- Bestehende private Vorschau über «Neu laden» aktualisiert. Im synthetischen Profil vor und nach Update und Offline-Neustart alle 13 Sammlungen identisch. Browserprobe mit verkürzter CSS-Ausgangshöhe und simulierten Sicherheitsabständen. Native WebKit-Höhe, Federn und Heimleiste in der iPhone-App noch offen.
