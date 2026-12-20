# Körperstudie · eigenständiger Viewer

Diese Studie auf `codex/momentum-v5-body` erzeugt Körper und Material aus eigenen Querschnitten. Der Viewer lädt ausschliesslich die lokale Geometrie und Three.js. Er hat keine Verbindung zu Trainingsdaten, App-Routen oder Service-Workern. Er gehört weder in das App-Verzeichnis `public` noch in den App-Build. Die Farben der Anfangsansicht stammen aus der Designvorlage.

[Front](../../docs/v5/screenshots/sculpt/front.webp) · [Detail](../../docs/v5/screenshots/sculpt/detail.webp) · [Neutral](../../docs/v5/screenshots/sculpt/neutral.webp) · [Seite](../../docs/v5/screenshots/sculpt/side.webp) · [Rücken](../../docs/v5/screenshots/sculpt/back.webp) · [Quadrizeps](../../docs/v5/screenshots/sculpt/Quadrizeps.webp) · [Beinbeuger](../../docs/v5/screenshots/sculpt/Beinbeuger.webp)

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

- `shape.py` interpoliert Querschnitte entlang der Körperhöhe. Lokale Vertiefungen und Wölbungen formen Muskeln, Hände und Gesicht. Weiche Übergänge verbinden die Teile in einem Volumen. Marching Cubes erzeugt die Oberfläche. Glättung und anschliessende Reduktion erhalten eine geschlossene Figur mit 16-Bit-Indizes.
- `export.py` berechnet die Abschattung aus 96 Richtungen und zehn Auswahlmasken. `validate.py` prüft die exportierte Datei auf geschlossene Kanten, Orientierung, Zusammenhang, unerwünschte Verbindungen zwischen Fingern, Normalen und verdeckte Muskeln.
- `viewer/light.js` berechnet Grenzen für die Brust, Schulter, Oberarme und Shorts pro Bildpunkt. Die Shorts sind eine blickdichte Materialzone auf der Oberfläche. Die Figur ist für die stehende Ansicht gebaut und hat kein Animationsskelett.
- `verify.mjs` prüft WebGL, Touch-Auswahl, Gesten, Ansichten, Stillstand und die eingebettete Datei ohne Netzwerk. Die Software-GPU erlaubt keine Aussage zur Bildrate am iPhone. Bei 3,33 MB übersteigt die Datei das Grössenbudget des App-Modells. Eine Übernahme ist kein Bestandteil dieser Studie.
