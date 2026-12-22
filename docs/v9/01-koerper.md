# 01 · Der Körper (Forma IV)

[Übersicht](README.md) · [Vorlage](../v5/referenzen/06-koerper-studie.webp) · [Wie er gebaut wird](../../tools/body/forma/README.md)

Ersetzt Forma III und den Auftrag in [docs/v5/05-body.md](../v5/05-body.md).
Die Vorlage vom 21. Dezember bestimmt Umriss, Licht und Haltung; kein Pixel
davon ist im Modell.

| | Forma III | Forma IV |
|---|---|---|
| Oberfläche | 104’488 Dreiecke, Kanten an Brust, Knie und Kopf sichtbar | 107’602 Dreiecke, dort dicht, wo sich die Form biegt; keine Kante im Bild |
| Datei | 706 KB | 580 KB |
| Kopf | Augenhöhlen und Kiefer mit Falten | glatt, ohne Gesicht, mit Ohren und klarem Kiefer |
| Shorts | aufgemalt, mit harter Kante | eigener Stoff mit Bund, Naht und Saum |
| Grenzen der Muskeln | gezackt | glatte Linien entlang der Muskeln |
| Licht | ein Hauptlicht | weiches Studiolicht, zwei Kantenlichter, Schatten in den Mulden |
| Boden | bräunlicher Fleck | Schatten unter jeder Sohle in der Farbe der Bühne |

## Was gleich bleibt

- Zehn Muskelgruppen, antippbar wie bisher, auch zwölf Pixel daneben. Kopf,
  Hals, Hände, Füsse und Shorts gehören niemandem und tragen keine Farbe.
- Drehen, Zoomen, Doppeltipp, Vorne/Seite/Hinten und die Nahaufnahme.
- Keine Bilder ohne Anlass: Wer nichts tut, dessen iPhone zeichnet nichts.

## Farben auf dem Körper

| Ton | Heisst |
|---|---|
| Grün, umso kräftiger, je grösser | stärker als zuletzt |
| Hell | gehalten, oder noch zu wenig Einheiten |
| Orange bis Rot | schwächer als zuletzt, oder überfällig |
| Grau wie Kopf und Hände | noch nie oder zu selten trainiert |

Hell statt Lavendel oder Stahlblau: Lavendel sah aus wie der Akzent der
Bühne, Stahlblau wie ein eigener Zustand. Der grüne Schein hinter dem Körper
ist weg. Er war nur neben Armen und Beinen zu sehen und wirkte dort wie ein
Fleck; das Grün auf dem Muskel selbst trägt die Aussage.

## Tippen

Die feinere Oberfläche hätte jeden Tipp gebremst. Eine Suche in Paketen von
64 Dreiecken (`surface.ts`) findet den Punkt unter dem Finger; bei 900
geprüften Strahlen dasselbe Ergebnis wie die bisherige Suche.

## Geprüft

Modell zweimal aus dem Nichts gebaut, beide Male Byte für Byte gleich.
79 von 79 Prüfpunkten liegen auf der richtigen Muskelgruppe, die Oberfläche
ist geschlossen. **Offen:** Wärme und Bildrate auf dem iPhone. Hier läuft nur
ein nachgestellter Grafikchip.

## Lizenz

Nur die freien MakeHuman-Daten (CC0), wie bisher. Kein gekauftes Modell, kein
Scan, nichts aus einem Bilddienst.
