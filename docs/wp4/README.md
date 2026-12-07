# WP4 – Momentum wird eine Gym-App

Stand: 7. Dezember 2026. Auftraggeber und Eigentümer: Dario.

Dieses Paket beschreibt das Rework von Momentum zu einer reinen Gym-App. Es ist das Ergebnis eines Austauschs zwischen Dario und Claude vom 7.12.2026 und ersetzt keine Datei im Repo: `CLAUDE.md`, `HANDOVER.md` und `docs/decisions.md` bleiben gültig, bis die Blöcke von WP4 sie Punkt für Punkt nachführen.

## Die Dateien

| Datei | Inhalt |
|---|---|
| [`konzept.md`](konzept.md) | Was die App künftig tut und was wegfällt. Alle fachlichen Entscheide (K1–K14) und die offenen Punkte mit Vorschlag (O1–O11). |
| [`design.md`](design.md) | Das freigegebene Design: Farbrollen, Formen, die drei gezeichneten Screens, die noch zu zeichnenden Screens. |
| [`design/`](design/) | Die drei finalen Screens als Bild (`final-*.png`, 393 × 852 bei 2×) und als eigenständige HTML-Datei (`final-*.html`). |
| [`prompts/prompt-wp4-gym-rework.md`](prompts/prompt-wp4-gym-rework.md) | Der Auftrag für Claude Code, in sieben Blöcken mit STOP nach jedem Block. |

## Start einer Session

Frische Session, Repo `Hnd7k02/Momentum-App`, Branch `claude/momentum-wp4`. Erste Nachricht:

> Lies `docs/wp4/prompts/prompt-wp4-gym-rework.md` und führe Block 0 aus.

Für jeden weiteren Block eine neue Session mit der Nummer des Blocks.

## Rangfolge bei Widersprüchen

1. Darios Wort in der Session.
2. `konzept.md` und `design.md` in diesem Ordner.
3. Der Vertrag von WP4 (`docs/wp4/vertrag.md`), sobald Block 0 ihn geschrieben und Dario ihn abgenommen hat.
4. Alles Ältere (`docs/wp3/vertrag.md`, frühere Entscheide), soweit WP4 es nicht ausdrücklich ersetzt.

Die Architekturregeln in `CLAUDE.md` («Store what happened. Derive everything else.», Konfiguration ist historisch, Abwesenheit ist kein Scheitern) gelten unverändert weiter. WP4 ändert das Produkt, nicht diese Regeln.

## Was die Bilder zeigen und was nicht

- Die Zahlen in den Entwürfen sind Beispielwerte.
- Der Körper ist im Entwurf ein Standbild aus `public/models/momentum-body.glb`. In der App bleibt er drehbar.
- Die Farbwerte in den Entwürfen sind Richtwerte. Wo es im Repo ein passendes Token gibt, gilt das Token (siehe `design.md`, Abschnitt 3).
