# 05 · Isolierter 3D-Versuch

> **Abgelöst am 22.12.2026** durch [Forma IV](../v9/01-koerper.md) (D257). Was unten steht, ist die Vorgeschichte.

[Inhalt](README.md) · [Zielstudie](referenzen/06-koerper-studie.webp) · [Messprotokoll](screenshots/body/README.md)

**Nur auf `codex/momentum-v5-body`.** Ausgangspunkt ist der geprüfte V5-Stand. Der normale Entwicklungsbranch behält das vorhandene Modell und seine Bilder. Das KI-Bild ist eine Stilreferenz, keine technische Zusage und kein Ersatz für die interaktive Geometrie.

## Bestehende Arbeit schützen

Lies [Modellpipeline](../../tools/body/README.md), [Vermessung](../../tools/body/MEASURES.md), [Kandidaten](../../tools/body/candidates.json), [Validierung](../../tools/validate-body-glb.mjs), `src/features/body/`, `src/features/gym/BodyStage.tsx` und `tools/render-body-lit.mjs`. Vorherige [Kopfalternativen](../design/wp3/7a-gate/koepfe-heute-a-b.jpg) vergleichen. Keine Glättung als fertiges gesichtsloses Modell verkaufen.

| Ausgangsgrösse bei ea41848 | Konsequenz |
|---|---|
| 50’152 Dreiecke, 706’392 Byte bei 700 KiB Maximum | Nur 10’408 Byte Reserve. Bestehende Grenzen und reproduzierbaren Build respektieren. |
| Zehn Muskelgruppen plus neutraler Bereich mit Kopf, Hals, Händen und Füssen | Keine zusätzliche anklickbare Gruppe, keine veränderten Trefferflächen unter den Shorts. |
| 13 von 14 projektinternen Proportionskriterien erfüllt | Silhouette gezielt vergleichen. Eine Abweichung von ungeprüften Richtwerten rechtfertigt keinen globalen Umbau. |
| Relief aktuell auf 4 mm begrenzt und geglättet | Die frühere 9-mm-Variante verursachte Falten. Kein pauschales Hochdrehen. |
| Canvas bis 2× Pixeldichte | 3× ergibt 2,25-mal so viele Pixel pro Bild. Erst messen, dann entscheiden. |

## Reihenfolge mit getrennten Vergleichsbildern

1. Gleicher Datensatz, Blickwinkel, Zoom, Beleuchtung und Breite. Ausgangsbilder und Vergleichswerte aufnehmen. Unterscheide die Lade- und Ersatzbilder vom aktiven WebGL-Modell.
2. Zuerst Licht, Material, Schatten und Schärfe untersuchen. Gezielte Klarheit an unterer Brustkante, Schulteransatz, Oberarm, Rumpf und Oberschenkel. Keine künstlichen Furchen, kein extremes Muskelvolumen. Höhere Auflösung im Stillstand nur als messbares Experiment, keine permanenten Render-Loops.
3. Eine neutrale, glatte Kopfform mit plausibler Kieferlinie, Ohren und Halsübergang entwickeln. Bestehendes `smooth_face` ist ein Ausgangspunkt. Kontrolliere Profil und Dreiviertelansicht. Keine Gesichtsauswahl.
4. Kurze, eng anliegende, mittelgraue Sportshorts mit sauberem Bund. Zuerst eine Oberflächenlösung auf vorhandener Topologie prüfen. Bei Auswahl müssen Quadrizeps und Beinbeuger/Gesäss weiterhin erkennbar und antippbar bleiben. Keine schwebenden Kanten oder Durchdringungen.
5. Nur bei Bedarf lokale Änderungen an Proportionen und Relief. Oberfläche und Regionen neu validieren. Reproduzierbare Quellen, Digests, Standbilder, beleuchtete Ausschnitte, Trainingsfenster und Abschlussdarstellung zusammen prüfen. Nicht bloss eine neue GLB austauschen.

**Übernahme nur nach separater Freigabe.** Tests für 10/10 Muskelgruppen, Rotation, Zoom, Rückkehr, Bewegungseinstellungen, WebGL-Ausfall, Grösse, Symmetrie und Performance bestehen lassen. Bei schlechterem Ergebnis Basis behalten, Befund und beste Teilvariante dokumentieren. Ohne echte Messung auf dem Zielgerät bleibt die iPhone-Performance offen. Keine Zeitgarantie, keine neue Modelllizenz oder externe Modellbeschaffung ohne Freigabe.
