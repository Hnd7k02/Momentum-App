# Übergabe und Fortschritt

**20.12.2026 · V5** · Isoliertes Testprofil, ausschliesslich synthetische Daten. Der bestehende Export bleibt beim Nutzer. Keine Freigabe für den Livebetrieb.

| Etappe | Ergebnis zum Abhaken | Stand |
|---|---|---|
| 0 | Refs, Arbeitsbaum, Basis-Tests, Gym-Bilder vor Änderung, Backup-Fixture aus WP4 prüfen. Früh die echten Online-Schnittstellen und den Kameraweg auf technische Blocker prüfen. | Geprüft, Basisfehler siehe unten |
| 1 | Historische Fakten, Upgrade, Backup-Kompatibilität und isolierte Tests. Gym/Food-Wechsel inklusive laufender Trainings. | Upgrade bestanden |
| 2 | Tagesring, Eingabe, Standardplan, Makros, Mikros, Favoriten, eigene Meals und Kopieren. | Implementiert, Browserlauf grün |
| 3 | Schweizer Katalog, Produktdienste, Scanner, Bildspeicher, Offline- und Fehlerfälle. | Lokal und Scanner geprüft, reale Produkte offen |
| 4 | Erfolge ablösen, echte Singles, Blackout-Ansichten, Wischen, Historie und Auto-Hinweis. | Implementiert, V5-Prüfungen bestanden |
| 5 | Regression, Performance, Gerätecheckliste, Übersetzungen, Screenshots und Übergabe auf V5. | [V5-Protokoll](https://github.com/Hnd7k02/Momentum-App/blob/codex/momentum-v5/docs/v5/STATUS.md), Sammellauf unvollständig |
| 6 | Separater Körperversuch mit Vorher/Nachher und Empfehlung. V5 behält den bisherigen Körper. | Vergleich abgeschlossen, keine Übernahme empfohlen |

## Pro Etappe fortschreiben

| Git-Stand und Datum | Tatsächlich erledigt | Prüfung und Exitcode | Bild oder Log | Offen und nächster Schritt |
|---|---|---|---|---|
| ea41848 | Ausgangspunkt für das Briefing | Noch keine V5-Tests | [Designvorlagen](referenzen/README.md) | Etappe 0 |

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

### Etappe 6 · nur codex/momentum-v5-body, ab 47f9405

Eigener Worktree nach bestätigter Fast-Forward-Abstammung. Ausgangspunkt wie ea41848, SHA-256 b47c392b9aefa9438efe6760a6a9befac731b704d402e8643192705f0a274de1, 50’152 Dreiecke, 706’392 Byte, 13/14 Vergleichsmasse. 4-mm-Relief, Schnittkanten und DPR 2 beibehalten. Kopf A und B gegen die Studie betrachtet. Die rechte Tafel verlangt eine neue, durchgehende Vorderfläche. Nur Glätten liess Nase und Lippen sichtbar. Kandidat über 2’832 Punkte im Kopfbereich, analytische Kontur mit Übergang zur Schläfe. Das Quellmodell bleibt unverändert. Vergleich über den Dev-Viewer, keine Änderung des produktiven Startpfades.

Tatsächliche GLB-Prüfung mit tools/validate-body-glb.mjs Exit 0. 25’078 Punkte, 50’152 Dreiecke, 706’392 Byte, zehn Regionen plus neutrale Zone, geschlossen. Digest und Ausgangsdatei durch tools/body/study.py geprüft. Nur der Dev-Viewer kennt die Beleuchtungs- und Stoffvariante. Änderungen an den Produktionsbildern sind bis zu einer positiven Bewertung ausgeschlossen. Vergleich von vorn, seitlich, hinten und bei 322° im Viewer. Zwei-Finger-Zoom im Licht- und Stoffvergleich. Vorderfläche am Kiefer etwas zu flach, Licht akzentuiert Brustkante, Glanz an den Schultern stärker. Erster Versuch «nah» mit Scrollrad hatte den Zoom nicht verändert, deshalb nicht als Nahaufnahme gewertet.


### Etappe 6 · Kandidat 7418e34 und Messreihe

**Empfehlung** · Freigegebenes Modell behalten. [26 Vergleichsbilder, Rohdaten und Anleitung](screenshots/body/README.md). Bester Einzelversuch ist die differenziertere Brustkante durch Beleuchtung. Schulterglanz, Schläfen und Kiefer genügen für eine Übernahme noch nicht. Keine automatische Übernahme der Teilvariante.

- Erneute Erzeugung und GLB-Prüfung, Typcheck, 109/109 Tests in acht Viewer-Testdateien, study und study-picking jeweils Exit 0. 10/10 direkte Touch-Treffer, auch beide Seiten der Shorts. Drehen, Zwei-Finger-Zoom, Rückkehr und reduzierter Bewegungsmodus im aktiven Modell. Bei allen vier Varianten keine weiteren Zeichenaufrufe während der gemessenen Sekunde. Keine iPhone-Bildzeit, keine Freigabe für 3×.
- Separater Produktionsbuild mit derselben Test-DB-Einstellung wie V5, Exit 0. Alle ausgelieferten JS-, CSS-, HTML-, Bild- und Modell-Dateien bytegleich. Source-Maps vom Vergleich ausgenommen. Der Worker hat die gleiche Revision und die gleichen Assets in abweichender Reihenfolge. Die experimentelle Geometrie und die Shader-Variante gelangen nicht ins Paket.
- Die erneute Nahaufnahme ersetzt den unbrauchbaren Scrollradversuch. [Workout-Fenster](screenshots/gym/393x852-de-CH-single.png), [Abschluss auf dem identischen App-Stand](https://github.com/Hnd7k02/Momentum-App/blob/949a6f322b6ece6fbbf18721029eacc95e62087f/docs/v5/screenshots/gym/393x852-de-CH-abschluss.png) und [Ersatzbild](screenshots/gym/393x852-de-CH-fortsetzen.png) verbleiben auf der Basis. Keine neuen Standbilder oder beleuchteten Ausschnitte für den verworfenen Kandidaten erstellt.
- App-Fortschritt nach dem Abzweig siehe [Hauptprotokoll](https://github.com/Hnd7k02/Momentum-App/blob/codex/momentum-v5/docs/v5/STATUS.md). Die Branches bleiben getrennt.

### Zweite Körperstudie · nach e731023

Nur auf codex/momentum-v5-body. Neue gekrümmte Querschnitte für Kiefer, Übergang zur Schläfe und Stirn, mit sanfterem Hauptlicht und geringerem Gegenlicht. Original und erste Studie bleiben reproduzierbar. Erster Lauf der ursprünglichen Variante mit dem neuen Generator meldete eine abweichende Länge des Normalenarrays. Korrigiert, der alte Digest ist wieder identisch. Die erste neue Version bestand den GLB-Validator und die 109 Viewer-Tests. Eine zusätzliche Prüfung der exportierten Koordinaten fand vier Dreiecke ohne Fläche und zehn mit einer Abweichung der Flächennormale über 90°. Diese Version verworfen.

Mit verringerter Verformung prüft der Generator jetzt alle 5’976 betroffenen neutralen Dreiecke nach der Quantisierung. Keine kollabierte Fläche und keine Drehung um 90° oder mehr. Die Körperdaten unterhalb des Kinns sind identisch. Zweite Sicht- und Touch-Prüfung ausschliesslich am neuen Kandidaten. Die App beider Branches behält das freigegebene Modell.

### Neutraler Bund · zweite Studie auf 3e2ef84

Im Bild mit markierten Bauchmuskeln färbte sich der Bund grün. Die Schattierung der zweiten Studie hält den Bund und den Stoff über dem Rumpf neutral. Auswahl und Leistungsfarbe der Oberschenkel bleiben sichtbar. Keine neuen Flächen oder Änderungen am Trefferbereich. Typprüfung, 109/109 Viewer-Tests, 10/10 Touch-Treffer und WebGL-Aufnahmen mit Drehung und Zoom Exit 0. Kein weiterer Zeichenaufruf in der gemessenen Sekunde im Stillstand. Die Seitenansicht hat noch eine sichtbare Kante am Kinn. Empfehlung bleibt beim freigegebenen Körper.

**Bildnachweis zu 8174795** · [Zweite Studie und Rohdaten](screenshots/body/README.md) mit [umschaltbaren Ansichten](screenshots/body/vergleich.html). Alle 18 Kombinationen aus Perspektive und Modell mit Touch ausgewählt und decodiert. Keine horizontale Überbreite bei 320 px, Exit 0. Das Testprofil der App und das Vergleichsverzeichnis bleiben getrennt. Keine Übernahme.

### Dritte Körperstudie · nach 720bbb6

Die neue Referenz zeigt neutralen Stoff und einen kurzen, durchgehenden Saum. In der zweiten Studie färbten aktive Oberschenkel beide Hosenbeine mit. Die neue Variante hebt den Saum um 38 mm am Modell an, übernimmt Kopf und Licht aus Studie 2 und deckt auch die Leuchtfarbe unter dem Stoff ab. Nur im Entwicklungsviewer des separaten Body-Branches. Unveränderte Geometrie und Trefferflächen.

- Vergleich mit der nachgereichten Referenz unter gleichen Leistungsfarben. Die erste Nahaufnahme zeigte einen grünen Keil bis zum Hals. Die Brustmarkierung endet jetzt entlang der Schlüsselbeine. Selektionsfarbe und Abdunklung des Halses sind gekoppelt. [Studie und Messwerte](screenshots/body/README.md) und [Vergleich](screenshots/body/vergleich.html) mit 36 Ansichten. Umschalten und Bilddekodierung für alle Kombinationen über Touch geprüft. Keine horizontale Überbreite bei 320 px.
- Chromiums WebGL-Software-Renderer, 393 × 852, DPR 2. Drehen, Zoom mit zwei Fingern, Rückkehr und 10/10 direkte Treffer sowie beide Oberschenkel auch auf freier Haut geprüft. Alle acht Stichproben à 44 × 76 Pixel auf dem Stoff zeigten gegenüber dem unmarkierten Modell eine maximale Kanalabweichung von 0. Auf beiden Beinen darunter blieb die Farbe sichtbar. Keine weiteren Zeichenaufrufe während einer Sekunde Stillstand. Alle Durchgänge Exit 0.
- 109/109 Viewer-Tests, beide GLB-Prüfungen, Typcheck und Vite-Build erfolgreich. Gegenüber dem bisherigen Vergleichsbuild auf diesem Branch sind alle 38 Dateien ausser dem Worker bytegleich, Source-Maps ausgenommen. Im Worker weicht nur die Reihenfolge der Assets ab. Das freigegebene Modell bleibt unverändert.
- Das Referenzbild zeigt stärkere Konturen an Brust und Bauch. Die Auswahl unter dem Stoff bleibt möglich, die sichtbare Markierung der hinteren Beinregion wird kleiner. Die Studie bleibt separat. Echte Bildrate, Speicherdruck, Wärme und visuelle Freigabe am iPhone stehen aus.

### Eigenständige 3D-Studie · nach 6608b7f

Auf Wunsch getrennt von der App. Neue Form aus Querschnitten, weichen Übergängen und lokal modellierten Muskelpartien nach dem Referenzbild. Keine Eingabe aus dem App-Modell, keine Registrierung in der App, keine Verbindung mit Profilen oder der Datenbank. Erste Testoberfläche mit 142’000 Dreiecken. Die sichtbaren Proportionen, Farben und Materialien werden am eigenständigen Viewer überprüft.

- [Neue Körperstudie und Reproduktion](../../tools/sculpt/README.md). Erster Durchgang mit zu flacher Bauchpartie, eckigen Farbübergängen und unruhiger Saumkante. Neue Querschnitte und Lichtführung, Farbkanten im Fragmentshader. Die Detailansicht läuft unter den Bedienelementen weich aus. Bei einer Zwischenfassung zeigte die Topologieprüfung Verbindungen zwischen den Fingern. Nach Korrektur der Fingerabstände eine geschlossene, orientierte Oberfläche ohne solche Verbindungen.
- 64’002 Punkte, 128’000 Dreiecke, 3’329’716 Byte. Erneute Erzeugung bytegleich. Eigene Geometrieprüfung und Khronos glTF-Validator ohne Fehler oder Warnungen. [Vorne](screenshots/sculpt/front.webp), [Detail](screenshots/sculpt/detail.webp), [Bein vorn](screenshots/sculpt/Quadrizeps.webp), [Bein hinten](screenshots/sculpt/Beinbeuger.webp). Die Rückseite ist frei modelliert. Hände, Ohren und Übergang zur Schulter bleiben stilisiert.
- Im eigenständigen WebGL-Viewer 10/10 Muskelgruppen ausgewählt, Farben aus und an, Drehen, Zwei-Finger-Zoom und Reset. Keine weiteren Zeichenaufrufe in einer Sekunde Stillstand. Chromium mit SwiftShader, 393 × 852 mit 59/34 px Sicherheitsabstand, 320 × 568, 852 × 393 und 1100 × 860. Der Browser blockiert direkte file-URLs. Das vollständige HTML wurde daher in einem leeren Offline-Dokument geladen und ohne externe Anfragen gerendert. Browserprüfung und Dateivergleich Exit 0. Auf dem iPhone sind Gesten, Darstellung und Wärme offen.
- Originalmodell, Viewer der App und alle bisherigen Vergleichsbilder bleiben unberührt. Kein Merge und kein Deployment.

### Körperstudie II · Form und Licht

Die erste eigenständige Studie bleibt unter `78c52a9` vergleichbar. Ziel dieser Runde sind die athletische Silhouette aus Referenz 06, ein natürlicher Nacken, definierte Waden und ein ruhiger Rücken ohne strahlenförmige Furchen. Als anatomische Grundlage dienen die CC0-Rohdaten aus `tools/body/makehuman`. Das App-Modell und die Apps bleiben unverändert. Erste Prüfung der neutralen Grundform in Front, Profil und Rücken abgeschlossen.

Zwischenstand der zweiten Studie. Eigenes Volumen aus gestelltem CC0-Netz, glattem Kopf und neu geformten Schultern. Modellierte Reliefs, anatomisch unterschiedlich hohe Wadenköpfe, Kontaktabschattung per Embree und separate Muskelmasken. Im Export 64’002 Punkte und 128’000 Dreiecke. Netztest auf Zusammenhang, Orientierung, Kanten, Euler-Zahl, zehn Masken und blickdichte Shorts bestanden. Erste vier Chromium-Ansichten gerendert. Brustprofil, Bauchflächen und Detailausschnitt werden nochmals an Referenz 06 abgeglichen.

Beim Neutralvergleich zeigten sich gestreckte Dreiecke am Nacken. Die Halsform ändert jetzt ihren Radius entlang der Wirbelsäule. Ein zusätzlicher Schnitt-Test fand unter den Achseln 100 von fremden Kanten durchstossene Dreiecke. Die Verformung läuft nun vor der Achselfalte aus. Im anschliessenden Kontrolllauf keine Durchstösse und keine umgekippten Flächen. Die Bauchdecke wird über durchgehende Flächen statt über die unregelmässige Grundform modelliert.

Zweiter Formdurchgang. Die Oberflächen werden vor der letzten Reduktion nochmals unterteilt, die Normalen nach den Eckwinkeln gemittelt. Brust, Rumpf, Hals, Knie und Achillessehne sind an der Front-, Profil- und Dreiviertelansicht abgeglichen. Das Studiolicht verwendet eine von oben gewichtete Abschattung aus 256 Richtungen. Der längere Kameraabstand hält die Hände in der Detailansicht im Bild. GLB-Prüfung und Khronos glTF-Validator ohne Befund.

**Abschluss der zweiten Studie** · `92910d0` für den neuen Aufbau, `fd2cd5a` für Form, Licht, Kamera und zusätzliche Tests. [Gegenüberstellung der beiden Studien](../../tools/sculpt/README.md) mit den tatsächlich im Browser gerenderten Bildern. [Detail](screenshots/sculpt2/detail.webp) · [Rücken](screenshots/sculpt2/back.webp) · [Waden](screenshots/sculpt2/Waden.webp).

- Die neue GLB hat 3’329’776 Byte. Zwei vollständige Durchläufe ergaben bytegleiche GLB- und HTML-Dateien. SHA-256 der GLB ist `1f6530e223c3f31e0eb2ea90944a8b90db490d352c4afbc49ab02bd4dc869b8f`. Alle Geometrieprüfungen, Ruff und glTF-Validator bestanden. Der Schnitt-Test erfasst Durchstösse, keine koplanaren Berührungen.
- Chromium und SwiftShader haben die separate Vorschau geprüft. Alle zehn Muskelgruppen einschliesslich Waden reagierten am erwarteten Ort. Ein Tipp auf die Shorts wählte weder vorn noch hinten einen Muskel aus. Drehen, Pinch-Zoom, Detail, Neutralansicht, Reset und eine Sekunde Stillstand ohne Zeichnen bestanden. Gerendert und geprüft mit 393 × 852 inklusive 59/34 px Sicherheitsabstand, 320 × 568, 852 × 393 und 1100 × 860. Eigenständige HTML-Datei in leerem Offline-Dokument ohne weitere Netzwerkanfragen geprüft.
- Die erste Studie bleibt erhalten. Keine Änderungen an App, Daten, Live-Branch oder App-Modell. Keine Übernahme, kein Merge und kein Deployment. Die Rückseite ist eigenständig gestaltet. Die Vorlage zeigt keine Rückenansicht. Ohren, Achseln und Hände bleiben stilisiert. Am iPhone sind insbesondere Lichtwirkung bei Drehung, Detailausschnitt, Gesten, Bildrate und Wärme offen.

### Körperstudie III · Review gegen Referenz 06

Studie II bleibt unter `0190604` erhalten. Im Vergleich bei ähnlicher Ausgabegrösse weichen vor allem der Brustansatz, die Kontur der Schulter, der Kiefer und die Handhaltung ab. Überarbeitung ausschliesslich in `tools/sculpt`. Profil und Rücken zusätzlich zur farbigen und neutralen Front prüfen.

- Proportionen in Stand und Dreiviertelansicht mit Referenz 06 verglichen. Den Brustkorb über zweidimensional interpolierte Tiefenprofile modelliert, Schlüsselbein und Bauch neu aufgebaut, Schulterhöhe und Handhaltung variiert und Knieabstand korrigiert. Die ruhigen Flächen an den Schulterblättern bleiben erhalten.
- Der erste Stand mit schmalerer Beinstellung zeigte im Netztest ein nach innen gerichtetes Dreieck am Kinn. Die punktuelle Kinnkorrektur ist verworfen. Der Übergang zum Hals wird beim Glätten separat berücksichtigt.
- Das Auffüttern der Finger entlang der Normalen führte bei engem Griff zu Überschneidungen. In der gewählten Fassung laufen die Finger über eine gemeinsame Verformung der Hand zusammen. Ausgewähltes Netz aus dem vollständigen Neuaufbau mit 64’002 Punkten und 128’000 Dreiecken. Eine geschlossene orientierte Fläche, Euler-Zahl 2, keine erkannten Durchstösse, keine umgedrehten Dreiecke. Der glTF-Validator meldet 0 Fehler und 0 Warnungen.
- Mit `c0a3afb` ist die Geometrie separat gesichert. Farbverlauf und Konturen des grossen Brustmuskels, der Schulterkappe und des Bizeps auf die neue Oberfläche abgestimmt. Schatten am Rippenbogen, Reflexe und Stoffübergänge im Viewer überarbeitet. Identische Grenzkurven für GLB und Bildschirmauswahl. Die Kamera dreht beim Aufruf von «Detail» um 41° und hebt die Blickachse um 5,85° an. Die Beine blenden vor dem Bedienhinweis aus.
- Zweimal aus den Rohdaten gebaut. Die GLB ist mit beiden Builds bytegleich, 3’329’776 Byte, SHA-256 `919654ef4f46459ab6b8aab16d4e544e9ae21275d479510ce2d7a8e8ebf8a7fe`. Das nach dem letzten CSS-Feinschliff erneut gepackte HTML ist ebenfalls reproduzierbar. Ruff, Prettier, Netztest und glTF-Validator mit Exitcode 0.
- `052cb5c` enthält Kamera, Licht, Material, Farbfelder und den erweiterten Browsertest. Chromium mit SwiftShader und Touch-Ereignissen hat den letzten Durchlauf mit Exitcode 0 abgeschlossen. Zehn Gruppen, verdeckte Oberschenkel beidseitig, Brust, Schulter und Bizeps im gedrehten Detail, Drehen, Pinch, Neutralansicht, Reset, Stillstand und die eigenständige Offline-Datei ohne Netzwerkanfragen geprüft. Bei der Entwicklung des Reset-Tests wichen 15 Pixel am Farbschalter minimal ab. Der Test prüft die Farbkanäle nach Dekodierung. Im letzten Lauf waren Start- und Resetbild bytegleich.
- [Gerenderter Direktvergleich mit Referenz 06](screenshots/sculpt3/vorlage.webp) und [acht Ansichten der Studie](../../tools/sculpt/README.md). Die Detailansicht ist ein WebGL-Ausschnitt bei 616 × 1216 Bildpunkten. Viewer bei 393 × 852 mit Sicherheitsabständen 59/34, 320 × 568, 852 × 393 und 1100 × 860 kontrolliert. Persönliche Vorschau unter `/studie-3/` einschliesslich beider Bildvergleiche mit dem lokalen Build verglichen. Prüfsumme der zweiten Studie unverändert.
- Offen bleiben die Beurteilung der Fingerspitzen, der Achsel und der seitlichen Bauchpartie in Bewegung sowie Bildrate und Wärme auf dem iPhone. Der separate Export bleibt mit 3,33 MB über dem Ziel für die App. Kein Austausch des App-Modells, keine Änderungen an App oder Nutzerdaten, kein Merge und kein Deployment.
