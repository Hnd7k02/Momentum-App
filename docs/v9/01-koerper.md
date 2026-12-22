# 01 · Der Körper (Forma IV)

[Übersicht](README.md) · [Vorlage](../v5/referenzen/06-koerper-studie.webp) · [Wie er gebaut wird](../../tools/body/forma/README.md)

Ersetzt Forma III und den Auftrag in [docs/v5/05-body.md](../v5/05-body.md).
Die Vorlage vom 21. Dezember bestimmt Umriss, Licht und Haltung; kein Pixel
davon ist im Modell.

| | Forma III | Forma IV |
|---|---|---|
| Oberfläche | 50’140 Dreiecke, Kanten an Brust, Knie und Kopf sichtbar | 107’602 Dreiecke, dort dicht, wo sich die Form biegt; keine Kante im Bild |
| Datei | 706 KB | 580 KB |
| Kopf | kantig, die Flächen einzeln zu sehen | glatt, ohne Gesicht, mit Ohren und klarem Kiefer |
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
| Porzellan | gehalten, oder noch zu wenig Einheiten |
| Orange bis Rot | eine ganze Woche schwächer, oder überfällig |
| Porzellan, einen Ton matter | hier trainierst du noch nicht |

**Nur eine Veränderung hat eine Farbe.** Lavendel für «hält» sah aus wie der
Akzent der Bühne, Stahlblau wie ein eigener Zustand; beides ist weg. Kopf,
Hände und Füsse sind aus demselben Porzellan wie ein gehaltener Muskel. Wer
noch nie trainiert hat, sieht eine einzige ruhige Figur. Der grüne Schein
hinter dem Körper ist ebenfalls weg: Er war nur neben Armen und Beinen zu
sehen und wirkte dort wie ein Fleck. Was die Farben zählen, steht daneben in
Worten («3 steigen · 1 fällt · 2 überfällig»).

## Tippen

Die feinere Oberfläche hätte jeden Tipp gebremst. Eine Suche in Paketen von
64 Dreiecken (`surface.ts`) findet den Punkt unter dem Finger; bei 900
geprüften Strahlen kam dasselbe heraus wie bei der bisherigen Suche.

## Geprüft

Modell zweimal aus dem Nichts gebaut, beide Male Byte für Byte gleich.
79 von 79 Prüfpunkten liegen auf der richtigen Muskelgruppe, die Oberfläche
ist geschlossen. **Offen:** Wärme und Bildrate auf dem iPhone. Hier läuft nur
ein nachgestellter Grafikchip.

## Lizenz

Nur die freien MakeHuman-Daten (CC0), wie bisher. Kein gekauftes Modell, kein
Scan, nichts aus einem Bilddienst.
