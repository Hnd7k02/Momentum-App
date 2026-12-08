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

## Was Block 0 dazugelegt hat

Vorschläge, bis Dario am STOP 0 antwortet. Der Einstieg ist der Bericht.

| Datei | Inhalt |
|---|---|
| [`nachtrag-2026-12-08.md`](nachtrag-2026-12-08.md) | **Zuerst lesen.** Darios Antworten zu STOP 0, die Bühne in den Farben des App-Icons, die Einführung (Variante A), das Körpergewicht mit Verlauf. Geht Vertrag und Mockups vor. |
| [`stop-berichte/stop-0.md`](stop-berichte/stop-0.md) | Der Bericht zum STOP 0: was vorliegt, was geprüft ist, die 34 Fragen als Liste. |
| [`inventar.md`](inventar.md) | Was es von K1 bis K14 schon gibt; was im Code wegfällt, bleibt oder sich ändert; welche Prüfungen ihren Sinn verlieren. |
| [`datenweg.md`](datenweg.md) | O6: wie die App frisch startet, ohne Bestehendes zu löschen. Drei Wege, eine Empfehlung. |
| [`vertrag.md`](vertrag.md) | Der Gestaltungsvertrag von WP4, als Vorschlag. |
| [`mockups/`](mockups/README.md) | Die noch nicht gezeichneten Screens als Seiten und Bilder, dazu die Muskelfarben (O5). |
| [`offene-punkte.md`](offene-punkte.md) | O1 bis O11 und 23 weitere Fragen, jede mit Empfehlung; 14 Annahmen (A2 und A12 wurden Fragen). |
| [`plan.md`](plan.md) | Die Blöcke 1 bis 6, bestätigt oder geteilt: neun Sessions. |
| [`werkzeug/`](werkzeug/) | Die Rechnungen hinter den Zahlen: Kontraste, Farbabstände, die Trendregeln an Prüfdaten. |
| [`bilder/`](bilder/) | Das Ergebnis der Trendregeln an Prüfdaten (O9) als Bild und als Zahlen. |
| `HANDOVER.md` (Wurzel) | Eine Notiz zum Stand von WP4, auf Englisch; sonst ist ausserhalb von `docs/wp4/` nichts geändert. |

## Was Block 1a dazugelegt hat

Die neue Hülle: Home mit Bühne und Dock, vier Orte, ein Satz Tokens, randlos. Entschieden als D205
bis D212 in `docs/decisions.md`; `vertrag.md` ist seither der Vertrag.

| Datei | Inhalt |
|---|---|
| [`stop-berichte/stop-1a.md`](stop-berichte/stop-1a.md) | Der Bericht zum STOP 1a: was gebaut und geprüft ist, die Abweichungen, fünf Fragen, was auf dem iPhone zu prüfen ist. |
| [`stop-berichte/bilder-1a/`](stop-berichte/bilder-1a/) | Home und die Orte bei 320, 393 und 430 px, aus der Prüfung `scripts/verify/wp4-shell.mjs`. |

## Start einer Session

Frische Session, Repo `Hnd7k02/Momentum-App`, Branch `claude/momentum-wp4`. Erste Nachricht:

> Lies `docs/wp4/prompts/prompt-wp4-gym-rework.md` und führe Block 0 aus.

Für jeden weiteren Block eine neue Session mit der Nummer des Blocks.

## Rangfolge bei Widersprüchen

1. Darios Wort in der Session.
2. `nachtrag-2026-12-08.md`: Darios Antworten zu STOP 0 und die Änderungen am Design vom 8.12.
3. `konzept.md` und `design.md` in diesem Ordner.
4. Der Vertrag von WP4 (`docs/wp4/vertrag.md`), sobald Block 0 ihn geschrieben und Dario ihn abgenommen hat.
5. Alles Ältere (`docs/wp3/vertrag.md`, frühere Entscheide), soweit WP4 es nicht ausdrücklich ersetzt.

Die Architekturregeln in `CLAUDE.md` («Store what happened. Derive everything else.», Konfiguration ist historisch, Abwesenheit ist kein Scheitern) gelten unverändert weiter. WP4 ändert das Produkt, nicht diese Regeln.

## Was die Bilder zeigen und was nicht

- Die Zahlen in den Entwürfen sind Beispielwerte.
- Der Körper ist im Entwurf ein Standbild aus `public/models/momentum-body.glb`. In der App bleibt er drehbar.
- Die Farbwerte in den Entwürfen sind Richtwerte. Wo es im Repo ein passendes Token gibt, gilt das Token (siehe `design.md`, Abschnitt 3).
