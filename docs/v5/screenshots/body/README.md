# Isolierte Körperstudie

**Entscheidungsvorschlag** · Bestehenden Körper beibehalten. Die neue Kontur nimmt die Gesichtszüge zurück und die Shorts bleiben bei jeder Perspektive an der Oberfläche. Der Übergang an Schläfen und Kinn wirkt insbesondere in der Vergrösserung noch technisch. Das Licht macht die Brustunterkante etwas deutlicher, die Oberseite der Schulter zugleich sehr hell. Ein durchgängiger Gewinn gegenüber dem freigegebenen Modell ist nicht belegt.

## Dritter Versuch · Rückmeldung vom 20.12.2026

[Alle 36 Kombinationen vergleichen](vergleich.html). Unter «Farben» und «Detail» haben Brust, Bizeps und Schultern dieselben Zustände wie im zuletzt zugeschickten Entwurf. Das sind reproduzierbare WebGL-Aufnahmen aus dem lokalen Entwicklungsviewer mit Testdaten. Der erste Versuch mit dieser Belegung zeigte einen grünen Keil am Hals. Die Markierung endet nun an den Schlüsselbeinen. Am stärksten weichen noch die Form der Brust und die schwächere Bauchkontur vom Entwurf ab.

| Ansicht | Studie 2 | Studie 3 |
|---|---|---|
| Vergleichsfarben | [Front](393x852-de-CH-vorlage-front-contour.png) | [Front](393x852-de-CH-vorlage-front-shorts.png) |
| Schulter und Hals | [Detail](393x852-de-CH-vorlage-nah-contour.png) | [Detail](393x852-de-CH-vorlage-nah-shorts.png) |
| Bein vorn | [Auswahl](393x852-de-CH-touch-quadriceps-contour.png) | [Auswahl](393x852-de-CH-touch-quadriceps-shorts.png) |
| Bein hinten | [Auswahl](393x852-de-CH-touch-hamstringsGlutes-contour.png) | [Auswahl](393x852-de-CH-touch-hamstringsGlutes-shorts.png) |

Die Höhenlinie für den Saum steigt am 1,75 m grossen Modell von 748 auf 786 mm. Die Shorts bleiben ein Teil der Oberflächenschattierung. Dieselbe Maske unterbricht Muskelfarbe und Leuchten. Der Schatten bleibt erhalten. An der Silhouette und der Zuordnung der Dreiecke ändert sich nichts. Treffer unter dem Stoff bleiben möglich.

[Messung](393x852-de-CH-daten-shorts.json) in Chromium mit SwiftShader, 393 × 852, DPR 2. Im Software-Renderer unter Last 29,2 s bis zur Sichtbarkeit, keine zusätzlichen Zeichenaufrufe während einer Sekunde Stillstand. Aussage zur Geschwindigkeit auf dem iPhone erst nach Geräteprüfung. Zur Wiederholung zuerst beide Modelle wie unten erzeugen, Vite auf Port 4380 starten und dann aus dem Repository ausführen.

```sh
node tools/body/study.mjs shorts
node tools/body/study-picking.mjs --shorts
node tools/body/study-fabric.mjs
node tools/body/study.mjs --reference shorts contour sport basis
node tools/body/study-picking.mjs --basis
```

## Zweiter Versuch vom 20.12.2026 · 3e2ef84 und 8174795

[Browser-Vergleich](vergleich.html) im selben Verzeichnis wie die Bilder lokal öffnen. Die ersten drei Schalter zeigen die freigegebene Basis, den ersten und den zweiten Versuch mit derselben Kamera. Das sind Aufnahmen aus dem aktiven Viewer. Die Studie ist in der App deaktiviert.

| Blickwinkel | Zweiter Versuch | Befund |
|---|---|---|
| Von vorn und gedreht | [Front](393x852-de-CH-front-contour.png) · [322°](393x852-de-CH-drehung-contour.png) | Gleichmässiger an den Schläfen, Schulter weiterhin hell |
| Profil und Zoom | [Seite](393x852-de-CH-seite-contour.png) · [Nah](393x852-de-CH-nah-contour.png) | Kinnkante im Profil erkennbar |
| Rücken und Beinregionen | [Rücken](393x852-de-CH-ruecken-contour.png) · [Vorn](393x852-de-CH-quadriceps-contour.png) · [Hinten](393x852-de-CH-hamstringsGlutes-contour.png) | Kein Spalt zwischen Stoff und Haut |
| Leistungsfarben | [Vorn](393x852-de-CH-toene-0-contour.png) · [Hinten](393x852-de-CH-toene-2-contour.png) | Bund neutral bei grünem Bauch |
| Direkte Auswahl | [Quadrizeps](393x852-de-CH-touch-quadriceps-contour.png) · [Beinbeuger und Gesäss](393x852-de-CH-touch-hamstringsGlutes-contour.png) | Auswahl unter dem Stoff bleibt sichtbar |

Neue Querschnitte an Kiefer und Schläfe, weicheres Licht und grauer Bund. SHA-256 `f44bcc893005a57425e54bd39934b87123e4b972a3d155e2b6ded71dbde002da`, 706’392 Byte bei 50’152 Dreiecken. Nach der Quantisierung sind alle 5’976 geprüften Flächen am Kopf positiv gross und ihre Normalen um weniger als 90° gedreht. Die Geometrie unter dem Kinn bleibt gleich. GLB-Prüfung, Typecheck, 109 Viewer-Tests und 10 direkte Touch-Treffer bestanden.

[Messung](393x852-de-CH-daten-contour.json) mit gleichem Versuchsaufbau wie unten. 18’296 ms bis zur Anzeige im Software-Renderer, keine weiteren Zeichenaufrufe während einer Sekunde Stillstand. Die Messung erlaubt keine Aussage über die Geschwindigkeit am iPhone.

Zur Wiederholung nach der Installation unten `python3 tools/body/study.py --contour` und `node tools/validate-body-glb.mjs tools/body/out/contour.glb` aufrufen. Bei laufendem Vite auf Port 4380 im zweiten Terminal mit gesetztem CHROMIUM_PATH erst `node tools/body/study.mjs contour`, dann `node tools/body/study-picking.mjs --contour` ausführen.

## Erster Versuch

**Versuchsaufbau** · codex/momentum-v5-body, Ausgangspunkt 47f9405, Kandidat 7418e34. Chromium 156, SwiftShader, 393 × 852 CSS-Pixel bei DPR 2, de-CH, Bühne 360 × 480, reduzierte Bewegung, gleiche Kamera und Pose. Fixture empty für Form, mixed für die Touch-Stichprobe. Native Ausschnitte des laufenden WebGL-Viewers. Kein Standbild als Modell. Kein zusätzlicher Produktionsdownload.

- Geometrie und Grenzen der [Pipeline](../../../../tools/body/README.md) und [Messwerte](../../../../tools/body/MEASURES.md) gelten weiterhin. Der verifizierte GLB der App dient als Eingabe und bleibt exakt erhalten. Nur die neue Stirn-Kiefer-Kontur, die Normalen und die vorhandene Schattierung des Gesichts ändern sich im abgeleiteten GLB. Die Tiefe folgt einer konvexen Fläche mit weichem Übergang. Ohr, Schädeldecke, Hals und Muskelregionen bleiben am selben Ort. Keine zusätzliche Geometrie, keine anklickbare Kleidung, keine Änderung des 4-mm-Reliefs.
- Kandidat 0bf294f9b3eea048d374dfee0eeb5c405c857fbbbe9fc901ebc12f839c6c0553. Beide 706’392 Byte, 25’078 Punkte, 50’152 Dreiecke, 10’408 Byte unter der Grenze. Validator einschliesslich Symmetrie, Hülle, geschlossener Fläche und Ray-Checks Exit 0. Die historisch ungeprüfte Schritthöhe wurde bewusst belassen. Typprüfung und 109 Viewer-Tests bestanden.
- Das ruhigere Umgebungslicht, gerichtete Hauptlicht, Rücklicht und etwas geringere Rauheit wurden zuerst isoliert verglichen. Der Grauton ist eine räumlich begrenzte Abtönung des Materials mit Bund und Saum. Die Leistungsfarben durchscheinen den Stoff. Es gibt keine aufgesetzten Flächen oder neuen Draw Calls für die Shorts.
- Keine Veröffentlichung. Beide Produktionspfade laden weiter die [bestehenden Standbilder](../../../../src/features/body/assets) und deren beleuchtete Ausschnitte. [Workout-Fenster](../gym/393x852-de-CH-single.png) und Abschluss müssen bei einer späteren Übernahme aus derselben freigegebenen Geometrie und Beleuchtung neu gerendert und geprüft werden. Die Studie umfasst keine Freigabe dieser Ableitungen. Weder die 3×-Variante noch ein permanenter Renderloop wurden eingeführt.

## Reproduktion

```sh
npm ci
python3 tools/body/study.py
node tools/validate-body-glb.mjs tools/body/out/study.glb
npm run typecheck
npm run test -- src/features/body
VITE_MOMENTUM_DB=momentum-gym-v5-body-test npx vite --host 127.0.0.1 --port 4380 --strictPort
```

Python mit NumPy. Im zweiten Terminal mit `CHROMIUM_PATH` zum lokalen Browser nacheinander `node tools/body/study.mjs basis light sport head` und `node tools/body/study-picking.mjs`. Die Dateien unter tools/body/out werden lokal erzeugt. Der interaktive Vergleich läuft nur im Dev-Harness unter `/Momentum-App/?world=stage&fixture=mixed&stage=360x480&study=sport&model=tools/body/out/study.glb#/dev/body`. Der normale App-Aufruf bleibt davon unabhängig.

## Sichtvergleich

Nach erneuter Aufnahme mit identischer Zwei-Finger-Geste hat der Zoom bei Basis und Sport den Faktor 1,65 überschritten. Die Wahl der Ansichten geschah direkt im Viewer. Die letzte Zeile zeigt den Rohdatensatz der jeweiligen Sitzung. Kein Bild in dieser Tabelle ist das Ersatzbild.

| Aktives Modell | Ausgang | Nur Licht und Material | Dazu Kopf | Dazu Shorts |
|---|---|---|---|---|
| Brust und Schulter | [basis](393x852-de-CH-front-basis.png) | [light](393x852-de-CH-front-light.png) | [head](393x852-de-CH-front-head.png) | [sport](393x852-de-CH-front-sport.png) |
| Profil | [basis](393x852-de-CH-seite-basis.png) | – | [head](393x852-de-CH-seite-head.png) | [sport](393x852-de-CH-seite-sport.png) |
| Rücken | [basis](393x852-de-CH-ruecken-basis.png) | – | [head](393x852-de-CH-ruecken-head.png) | [sport](393x852-de-CH-ruecken-sport.png) |
| Drehung auf 322° | [basis](393x852-de-CH-drehung-basis.png) | [light](393x852-de-CH-drehung-light.png) | [head](393x852-de-CH-drehung-head.png) | [sport](393x852-de-CH-drehung-sport.png) |
| Zwei-Finger-Zoom | [basis](393x852-de-CH-nah-basis.png) | [light](393x852-de-CH-nah-light.png) | [head](393x852-de-CH-nah-head.png) | [sport](393x852-de-CH-nah-sport.png) |
| Quadrizeps | [basis](393x852-de-CH-quadriceps-basis.png) | – | – | [sport](393x852-de-CH-quadriceps-sport.png) |
| Beinbeuger und Gesäss | [basis](393x852-de-CH-hamstringsGlutes-basis.png) | – | – | [sport](393x852-de-CH-hamstringsGlutes-sport.png) |
| Messdaten | [basis](393x852-de-CH-daten-basis.json) | [light](393x852-de-CH-daten-light.json) | [head](393x852-de-CH-daten-head.json) | [sport](393x852-de-CH-daten-sport.json) |

**Erkennbarkeit unter dem Stoff** · Vergleich mit identischen Leistungsfarben von [vorn](393x852-de-CH-toene-0.png) und [hinten](393x852-de-CH-toene-2.png). Der Helligkeitsunterschied bleibt bei [Quadrizeps](393x852-de-CH-touch-quadriceps.png) und [Beinbeuger/Gesäss](393x852-de-CH-touch-hamstringsGlutes.png) sichtbar. Die Auswahl dunkelt die anderen Regionen ab. Die grüne Markierung über dem Bund lässt die Shorts beim aktiven Modell stellenweise grünlich erscheinen. Die Testpunkte kamen über die Touch-Schnittstelle des Browsers. Direkte Treffer 10/10 auf Brust, Rücken, Schultern, Bizeps, Trizeps, Unterarme, Bauch, Quadrizeps, Beinbeuger/Gesäss und Waden. Rückkehr auf 0° bestanden. Diese Stichprobe ersetzt keine dichte Flächenprüfung.

**Messung** · Alle vier Varianten hatten nach dem ersten Bild über eine Sekunde 0 weitere Aufrufe von drawElements. Im letzten Durchlauf vom Browseraufruf bis zum sichtbaren Modell 15’498 ms für die Basis und 9’710 ms für Sport. Die ergänzenden Aufnahmen von Licht und Kopf liefen bei anderer Rechnerlast. Im Vergleich derselben Drehung über 70 CSS-Pixel mit neun Schritten lagen zwischen GL-Zeichenaufrufen 2–1’935 ms bzw. 2–1’795 ms. Diese Intervalle können mehrere Aufrufe desselben Bildes enthalten. Das sind weder GPU-Bildzeiten noch eine belastbare Beschleunigung. Beide Läufe auf dem Software-Renderer sind zu langsam für Rückschlüsse auf flüssiges Wischen. Bildzeiten, Leistungsaufnahme und Wärme auf dem iPhone sind offen.

**Beste Teilvariante** · Die Beleuchtung allein betont die untere Brustkante und den Übergang am Oberarm. An den Schultern fallen helle Spitzlichter auf. Für die Schärfe bleibt die Begrenzung auf 2× bestehen. Proportionen und Relief erhalten. Die Abweichung im Schritt und die schmale Kieferplatte sprechen gegen einen Austausch. Normales Gym, die beleuchteten Ausschnitte, der WebGL-Ersatz und der Abschluss stammen in beiden Produktionspfaden aus der unveränderten Basis. Weil die Studie nicht für die Übernahme empfohlen wird, sind keine neuen Produktionsbilder erzeugt worden.
