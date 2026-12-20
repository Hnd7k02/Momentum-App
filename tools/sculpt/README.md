# Körperstudie III · eigenständiger Viewer

Die dritte Studie auf `codex/momentum-v5-body` orientiert sich an [Referenz 06](../../docs/v5/referenzen/06-koerper-studie.webp). Das eigenständige Modell nutzt die [CC0-Rohdaten von MakeHuman / MPFB2](../body/makehuman/LICENSE.md) für Gelenke und Körperhaltung. Form, Material, Farbfelder und Betrachter werden ausserhalb der App erzeugt. Die App-GLB bleibt unverändert. Die Studie liest keine Trainingsdaten und gehört weder ins App-Verzeichnis `public` noch in den App-Build.

| Ansicht | Erste Studie · `78c52a9` | Zweite Studie · `0190604` | Dritte Studie |
| --- | --- | --- | --- |
| Vorne | [I](../../docs/v5/screenshots/sculpt/front.webp) | [II](../../docs/v5/screenshots/sculpt2/front.webp) | [III](../../docs/v5/screenshots/sculpt3/front.webp) |
| Detail | [I](../../docs/v5/screenshots/sculpt/detail.webp) | [II](../../docs/v5/screenshots/sculpt2/detail.webp) | [III](../../docs/v5/screenshots/sculpt3/detail.webp) |
| Neutral | [I](../../docs/v5/screenshots/sculpt/neutral.webp) | [II](../../docs/v5/screenshots/sculpt2/neutral.webp) | [III](../../docs/v5/screenshots/sculpt3/neutral.webp) |
| Seite | [I](../../docs/v5/screenshots/sculpt/side.webp) | [II](../../docs/v5/screenshots/sculpt2/side.webp) | [III](../../docs/v5/screenshots/sculpt3/side.webp) |
| Rücken | [I](../../docs/v5/screenshots/sculpt/back.webp) | [II](../../docs/v5/screenshots/sculpt2/back.webp) | [III](../../docs/v5/screenshots/sculpt3/back.webp) |
| Quadrizeps | [I](../../docs/v5/screenshots/sculpt/Quadrizeps.webp) | [II](../../docs/v5/screenshots/sculpt2/Quadrizeps.webp) | [III](../../docs/v5/screenshots/sculpt3/Quadrizeps.webp) |
| Beinbeuger | [I](../../docs/v5/screenshots/sculpt/Beinbeuger.webp) | [II](../../docs/v5/screenshots/sculpt2/Beinbeuger.webp) | [III](../../docs/v5/screenshots/sculpt3/Beinbeuger.webp) |
| Waden | – | [II](../../docs/v5/screenshots/sculpt2/Waden.webp) | [III](../../docs/v5/screenshots/sculpt3/Waden.webp) |

## Vergleich mit der Vorlage

[Entwurf und gerenderte WebGL-Detailansicht nebeneinander](../../docs/v5/screenshots/sculpt3/vorlage.webp)

Die Standansicht links in Referenz 06 bestimmt die Proportionen von Kopf, Schultern, Taille und Beinen. Die rechte Ansicht zeigt die Tiefe der Brust und die Übergänge an Hals, Armen und Shorts. Für den Vergleich öffnet **Detail** eine um 41° gedrehte Ansicht mit leicht nach oben gerichteter Kamera. Reset bringt die Figur in die ursprüngliche Frontalansicht zurück. Die Rückseite ist frei modelliert.

Die Brustfläche wird aus einem Gitter von Tiefenwerten über den Brustkorb interpoliert. Die Zeilen folgen der Höhe unter dem Scheitel, die Spalten dem seitlichen Abstand vom Brustbein. Die Oberkante läuft ins Schlüsselbein aus. An der Unterkante folgt der Übergang zum Rippenbogen einem eigenen Bogen. Änderungen an Farbkanten in `viewer/light.js` auch in `export.py` übernehmen, damit die Trefferflächen in der GLB zu den angezeigten Flächen passen.

## Erzeugen und prüfen

Im Wurzelverzeichnis dieses Branches mit Python 3.12, Node und den Abhängigkeiten aus dem Lockfile arbeiten. Die folgenden Schritte schreiben nur lokale Artefakte. Bei installiertem Chromium dessen Pfad für die Browserprüfung angeben.

```sh
npm ci
python3 -m venv .artifacts/venv-sculpt
. .artifacts/venv-sculpt/bin/activate
python3 -m pip install -r tools/sculpt/requirements.txt
mkdir -p .artifacts/sculpt
python3 tools/sculpt/shape.py
python3 tools/sculpt/export.py
python3 tools/sculpt/validate.py
sh tools/sculpt/build.sh
CHROMIUM_PATH=/usr/bin/chromium node tools/sculpt/verify.mjs
```

Die eigenständige Datei `.artifacts/Momentum-Studio.html` enthält Geometrie, Material, Viewer und den Lizenzhinweis von Three.js. Für den Webserver nur `index.html`, `study.css`, `study.js`, `forma.glb` und `three-license.txt` aus `.artifacts/sculpt` verwenden. Das NumPy-Zwischenformat bleibt lokal. Die GLB lässt sich separat öffnen. Andere Programme verwenden deren eingebettete Grundfarben und ihre eigene Beleuchtung. Die feinen Nähte, das Studiolicht und die bedienbaren Muskelmarkierungen entstehen im Viewer.

## Aufbau und Grenzen

- `shape.py` stellt das Grundnetz über das Skelett, passt die Proportionen an und tastet die Oberfläche mit Strahlen ab. Kopf, Kiefer, Ohren, Hals und Schulterkappen entstehen als eigene Volumen. Marching Cubes erzeugt eine zusammenhängende Oberfläche.
- `anatomy.py` formt unter anderem Schlüsselbein, Brust, Rippenbogen, Bauch, Schulterblätter, Waden und Achillessehnen. Zwischen zwei Reduktionsschritten wird die Oberfläche unterteilt. So bleiben feine Konturen bei 128’000 Dreiecken und 16-Bit-Indizes erhalten.
- `export.py` berechnet pro Punkt die Abschattung aus bis zu 256 Richtungen mit stärkerer Gewichtung von oben. Es schreibt zehn Auswahlmasken, die Stofffläche und die neutralen bzw. farbigen Grundwerte. Embree wird nur bei der Erzeugung benötigt.
- `viewer/light.js` kombiniert diese Abschattung mit bewegungsabhängigen Reflexen und berechnet die Kanten der Farbfelder, Bund und Säume pro Bildpunkt. Die Shorts bilden eine blickdichte Materialzone mit modelliertem Relief. Die Figur ist stehend modelliert und hat im Export kein Animationsskelett.
- `validate.py` prüft Zusammenhang, Kanten, Orientierung, Euler-Zahl, Normalen, Muskelmasken und Stoff. Der zusätzliche Schnitt-Test erkennt Durchstösse von Kanten durch das Innere fremder Dreiecke. Koplanare Überlappungen und reine Berührungen sind damit nicht ausgeschlossen.
- `verify.mjs` prüft WebGL, Touch-Auswahl einschliesslich der verdeckten Oberschenkel, Gesten, Auswahl im gedrehten Detail, Rückkehr zum gleichen Bildausschnitt, Stillstand und die eingebettete Datei ohne Netzwerk. Die Software-GPU erlaubt keine Aussage zur Bildrate am iPhone. Bei 3,33 MB übersteigt die Datei das Grössenbudget des App-Modells.
