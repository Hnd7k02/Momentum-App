# V9 · Körper, Farben, Food und Hall of Fame

Stand 22. Dezember 2026, Branch `claude/funny-johnson-p2gnqe`. Nicht auf dem
Hauptzweig und nicht veröffentlicht. Schema 8 und Backup 6 bleiben: Eine
Sicherung aus V8 lässt sich einlesen, und an gespeicherten Trainings und
Einträgen ändert sich nichts.

Der Auftrag: das 3D-Modell nach der Vorlage neu bauen, die Farblogik
überarbeiten, die ganze App durchgehen und gezielt verbessern, am meisten in
Food, und die PR-Seite zu einem Raum machen, in dem die besten
Einzelversuche ausgestellt sind.

| Bereich | Was sich geändert hat | Wo man es sieht | Entscheid |
|---|---|---|---|
| Körper | Neu gebaut nach der Vorlage: glatte Porzellanfigur, klare Grenzen, Shorts aus Stoff, weiches Studiolicht | Home, Detail einer Muskelgruppe | [D257](../decisions.md), [Beschrieb](01-koerper.md) |
| Farben | Grün heisst stärker, am selben Abend oder Schritt für Schritt über drei Wochen. Orange bis Rot heisst eine ganze Woche schwächer oder überfällig, alles andere bleibt neutral | Körper, Muskelgruppen, Übung | D259, D274, D278 |
| Home | «Gym» und «Food» sind der Titel und der Wechsel. «Muskeln» zählt, was steigt, fällt und wartet | Home | D256, D268 |
| Training | Ein Satz mit zwei Tipps, die nächste Zeile bleibt im Blick, die Leiste führt zur nächsten Übung, «Übung tauschen», ein Doppeltipp zählt einmal | Training starten | D266, D275, D276, D279 |
| Abschluss | «Heute gegen letztes Mal», und auf dem Körper grün, was besser war | Training → Beenden | D269, D273 |
| Übung suchen | Versteht andere Namen, zwei Wörter in einem und Tippfehler; die Taste bleibt über der Tastatur | Plan, Training, Hall of Fame | D271 |
| Pläne | Der Plan, der dran ist, steht oben. Zehn Vorlagen | Pläne, Training starten | D261 |
| Letzte 7 Tage | Auch ein vergessenes Sixpack-Workout lässt sich nachtragen | Einstellungen | D272 |
| Diagramme | Ein Diagramm für Muskel und Übung, als weiche Linie | Detail einer Muskelgruppe und einer Übung | D268 |
| Food, der Tag | Ring und Balken in drei Makrofarben, Mahlzeiten mit Inhalt, «Wie gestern» mit einem Tipp | Food | D262 |
| Food, die Suche | Versteht Alltagswörter, Mengen und kleine Tippfehler, trägt «Brot mit Butter und Konfi» mit einem Tipp ein und bleibt offen, bis man fertig ist | Food → Eintragen | D267, D275 bis D277 |
| Food, eintragen | Alltagsportionen statt 100 g, eigene Lebensmittel in der Reihenfolge der Packung | ein Lebensmittel öffnen | D263 |
| Food, die Woche | Sieben Tage auf einen Blick, gegen das Ziel | Food → Wochenverlauf | D270 |
| Eigene Daten | Vier Fragen mit Lineal zum Schieben, ein Vorschlag, eine Seite mit den Zielen | Food → Ziele, Einstellungen → Körpergewicht | D265 |
| Hall of Fame | Ein Raum aus Graphit und Stahl. Ausgestellt ist das Eisen selbst, geladen wie beim Versuch | Hall of Fame | [D264](../decisions.md), [Beschrieb](../v5/03-pr.md) |

Was beim Durchgehen der App auffiel und was daraus wurde, steht in den
[Notizen](NOTIZEN.md), auch was offen blieb und dein Entscheid ist. Was nur ein
iPhone zeigen kann, steht in einer [kurzen Liste](02-iphone.md).

## Die Vorschau bauen

```sh
VITE_MOMENTUM_PREVIEW=1 VITE_MOMENTUM_DB=momentum-gym-v9 npx vite build --base=./ --outDir <Ordner>
node tools/preview-page.mjs <Ordner>
```

Der Ordner lässt sich danach als eine private Seite anlegen (D258).
Dort fehlen die Kamera, die Onlinesuche und das Speichern einer Sicherung; alles
andere läuft wie in der App.

Sie ist zum Ansehen da und nicht zum Trainieren: Safari behandelt eine
eingebettete Seite als Dritten und behält ihre Daten nur, bis man es schliesst
([WebKit](https://webkit.org/tracking-prevention/)). Zum echten Gebrauch gehört die
App an eine eigene Adresse.
