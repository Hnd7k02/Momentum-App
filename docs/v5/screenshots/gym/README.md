# Gym und Navigation

[Zur Übersicht](../README.md) · [Abnahmekriterien](../../06-abnahme.md)

Leerer und befüllter Start, Gym/Food-Umschalter, kleines Display, PR im Dock, Streak, Training fortsetzen nach Food, dezenter automatischer PR-Hinweis über dem Workout, Abschluss ohne Meilensteine.

| Bildlink und Zustand | Commit | Breite, DPR und Sprache | Gerät oder Browser | Befund und Abweichung |
|---|---|---|---|---|
| [start](320x568-de-CH-start.png) | bd66104 | 320x568, 1×, de-CH | Chromium 156 | [Prüfmatrix](../../06-abnahme.md) |
| [abschluss](393x852-de-CH-abschluss.png) | bd66104 | 393x852, 1×, de-CH | Chromium 156 | Ohne Meilensteine |
| [fortsetzen](393x852-de-CH-fortsetzen.png) | bd66104 | 393x852, 1×, de-CH | Chromium 156 | Ersatzbild, fortsetzbares Training |
| [nachher](393x852-de-CH-nachher.png) | bd66104 | 393x852, 1×, de-CH | Chromium 156 | Dieselben Gym-Daten, Schema 7 |
| [quelle](393x852-de-CH-quelle.png) | bd66104 | 393x852, 1×, de-CH | Chromium 156 | Aus Verlauf zum Quellsatz |
| [single](393x852-de-CH-single.png) | bd66104 | 393x852, 1×, de-CH | Chromium 156 | Einmaliger Hinweis ohne Dialog |
| [start](393x852-de-CH-start.png) | 949a6f3 | 393x852, 1×, de-CH | Chromium 156 | WebGL nach der Einführung |
| [vorher](393x852-de-CH-vorher.png) | ea41848 | 393x852, 1×, de-CH | Chromium 156 | WP4, Schema 6 |
| [Fortsetzen mit 3D](393x852-de-CH-fortsetzen-webgl.png) | 949a6f3 | 393x852, 1×, de-CH | Chromium 156 | Nach Offline-Neustart, ohne neue Session |
| [Am Anfang](393x852-de-CH-oben.png) | bd66104 | 393x852, 1×, de-CH | Chromium 156 | Aktives WebGL, 59 px oben und 34 px unten |
| [Randprobe](393x852-de-CH-rand.png) | bd66104 | 393x852, 1×, de-CH | Chromium 156 | Aktives WebGL, Test verschiebt Inhalt um 170 px |
| [Gescrollt](393x852-de-CH-scroll.png) | bd66104 | 393x852, 1×, de-CH | Chromium 156 | Aktives WebGL, festes Dock und Statusband |

Die drei WebGL-Proben der Randkorrektur entstanden vor der letzten Änderung ausschliesslich am Querformat von Food. Der Test stellt die Abstände des iPhones im Browser ein. Das [Skript](../../../../scripts/verify/edges-v5.mjs) prüft Touch-Gesten und die Hintergrundfarben getrennt. Die Systemleiste und das elastische Ziehen sind am iPhone zu bestätigen.
