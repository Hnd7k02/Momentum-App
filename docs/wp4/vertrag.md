# Momentum WP4 – Vertrag über Aussehen, Zustände und Wörter

Stand: **Vertrag**, angenommen am STOP 0 (8. Dezember 2026, D205), mit dem
[Nachtrag vom 8. Dezember](nachtrag-2026-12-08.md). Block 1a hat ihn nachgeführt: Wo eine Frage
beantwortet ist, steht hier die Antwort, und was der Nachtrag ändert, steht im Abschnitt «Was der
Nachtrag ändert» und an seiner Stelle unten. Wo die beiden noch auseinanderliegen, gilt der
Nachtrag. Die Entscheide stehen als D205 bis D212 in `docs/decisions.md`.

Dieser Vertrag legt fest, wie die Gym-App aussieht und spricht. Die Blöcke 1 bis 6 bauen danach,
und Tests setzen ihn durch (§16). Er folgt dem Muster von `docs/wp3/vertrag.md` und sagt in §1,
welche Paragrafen davon er ersetzt.

Hinter jeder Regel steht, woher sie kommt:

| Vermerk | Heisst |
|---|---|
| (Entwurf) | steht in `konzept.md` oder `design.md` und ist von Dario freigegeben |
| (bleibt, Dxxx) | ein bestehender Entscheid, der weiter gilt |
| (Vorschlag) | von Block 0; mit dem Vertrag am STOP 0 angenommen (D205) |
| (Frage N) | eine Frage aus [`offene-punkte.md`](offene-punkte.md), am STOP 0 nach der Empfehlung beantwortet, wo der Nachtrag nichts anderes sagt (D205) |
| (Nachtrag) | der [Nachtrag vom 8. Dezember](nachtrag-2026-12-08.md); er geht dem Vorschlag, den Entwürfen und den Mockups vor |

Belege sind die drei freigegebenen Entwürfe unter [`design/`](design/) und die zwölf Mockups unter
[`mockups/`](mockups/README.md) (Bilder in 393, 430 und 320 px Breite). Wo der Vertrag von den drei
Entwürfen abweicht, steht es im Anhang.

## Was seit dem Dezember gilt

Dieser Vertrag beschreibt die Gym-App vom Dezember 2026. V5 bis V9 haben einzelne Stellen ersetzt.
Wo diese Tabelle etwas anderes sagt als der Text darunter, gilt die Tabelle; die Gründe stehen in
`docs/decisions.md`.

| Stelle | Gilt heute | Entscheid |
|---|---|---|
| §1, §15: Orte | «Gym» und «Food» sind der Titel des Bildschirms und der Wechsel zwischen den beiden | D256 |
| §2.3, §7: Zustand | Sechs Zustände. Grün heisst stärker (ab +1,8 %), an einem Abend oder Schritt für Schritt über drei Wochen. Orange bis Rot heisst eine ganze Woche schwächer (ab −2,6 %) oder überfällig (ab 15 Tagen); «hält» und «neu» sind neutral | D259, D274, D278 |
| §2.4: Muskelfarben | Die Brust ist pflaumenfarben, damit kein Muskel wie ein Zustand aussieht | D259 |
| §2.4: weitere Farben | Drei Makrofarben in Food; Graphit und Stahl in der Hall of Fame, nur dort | D260, D264 |
| §5: Bedienelemente | Ein Umschalter für alle Orte; ein Hauptknopf, der wartet, ist grau; die Leiste ist deckend weiss | D260 |
| §6: Diagramme | Ein Diagramm für Muskel und Übung, als weiche Linie, ohne zweite Zahl am Ende | D268 |
| §8: Bühne und Körper | Porzellanfigur, nur Veränderung hat Farbe, kein Schimmer um einen Muskel; «Muskeln» statt «Stärkster» | D257, D259, D268 |
| §10: Training | Knöpfe unter der Zeile füllen den Satz; die Leiste führt zur nächsten Übung; Listen nach Stand; «Übung tauschen» | D266 |
| §10: Abschluss | «Heute gegen letztes Mal» statt der Rekorde; der Körper zeigt grün, was in diesem Training besser war, und nie rot; der Trend steht daneben und heisst so | D269, D273 |
| §14: Wörter | «überfällig» ist neu, «verblasst» ist weg; ein Zustand vor dem ersten Vergleich heisst «Noch keine Farbe» | D259, D268 |

## Was der Nachtrag ändert

Darios Antworten zu STOP 0 und zwei Änderungen am Design (Nachtrag, §1 bis §4). Die Stellen unten
sind nachgeführt; diese Tabelle sagt, wo.

| Stelle | Vorschlag von Block 0 | Gilt |
|---|---|---|
| §1, §2.2, §2.5, §8: die Bühne | Navy `#14152a` mit violettem Schimmer oben links | der Verlauf des App-Icons, weisse Schrift, weisse Marken, Knöpfe als heller Verlauf; die Werte in §2.2, gemessen in Block 1a (Nachtrag §2, D209) |
| §2.2: der Grund | warm, `#f3f2ef` | `#f4f4f8`, wie bisher; Zeile und Spur im selben kühlen Grau (Nachtrag §2, D206) |
| §3: die Schrift | DM Sans, mitgeliefert, mit einer Ersatzregel für Zahlenspalten | die Systemschrift (SF); die Ersatzregel entfällt (Frage 8, D205) |
| §10: der Rekord | verglichen mit dem besten Satz bisher | so, und zusätzlich ein leiser Vermerk, wenn ein Satz denselben Satz des letzten Mals übertrifft (Frage 34) |
| §14, §15: vergangene Trainings | «Training nachtragen» | «Letzte 7 Tage», zum Nachtragen und Korrigieren (Frage 18) |
| §16, §17: die Einführung | Mockup 10 | Variante A (Nachtrag §3), mit Glas und Weichzeichner als benannter Ausnahme, nur dort (Block 1b) |
| Daten (Fragen 6 und 12) | frischer Start, alte Backups abgelehnt | so, und die App bleibt ohne Pläne; kein Import, und nichts davon im Code vorbereitet |
| Einstellungen, Körpergewicht (Block 5) | – | eine Linie über alle Einträge und die Differenz zum letzten Eintrag, beide neutral; das Körpergewicht geht in keine Wertung ein (Nachtrag §4) |

## §1 Leitbild und Geltung

**Leitbild** (Entwurf; die Farbe der Bühne nach dem Nachtrag). Heller, ruhiger Grund. Darüber
eine Bühne im Violett des App-Icons, auf der der 3D-Körper steht. Zahlen wie in einem Finanzprodukt, Bedienung weich und rund. Farbe kommt aus drei Quellen,
die sich nie mischen (§2.1). «Sophisticated, not spectacular», aber nicht langweilig.

Was vermieden ist (Entwurf): Grün und Schwarz gleichzeitig in Körper und Oberfläche, Farbwolken im
hellen Hintergrund, viele schwarze Kacheln, kantige Knöpfe und harte Aktionen.

**Geltung.** Der Vertrag gilt für jeden Screen der App, auch für die Einführung. Sie hat eine
benannte Ausnahme: Glas mit Weichzeichner, weil dort kein Körper läuft (Nachtrag §3, ab Block 1b);
sonst keine. Über ihm stehen Darios Wort, `konzept.md` und `design.md`, und die
Architekturregeln in `CLAUDE.md`. Der Vertrag ändert keine Zahl, die die App berechnet; wie
gerechnet wird, steht in `konzept.md` (K1 bis K5).

**Was er vom Vertrag von WP3 ersetzt:**

| WP3 | Dort galt | Hier |
|---|---|---|
| §1 Leitbild | heller Körper auf Graphit, zwei Welten | §1 |
| §2.1, D154, D160 | Linien und Balken mit einem Wert sind neutral | §2.1, §6: Sie tragen die Muskelfarbe |
| §2.2, D145, D148 | Mind hell, Gym dunkel, `[data-world]` | §2.2: eine Gestaltung, heller Grund und eine Bühne im Violett des Icons |
| §2.3, D123 | Statusskala mit vier Stufen, Rot für «zurückgegangen» | §2.3: Grün, Hellgrün, Amber; Rot nur für Gefahr |
| §2.4, D154 | die Muskelfarbe nur als Punkt | §2.4: Punkt, Linie, Balken, Verteilungsbalken |
| §2.5, D154 | Mint verlässt Gym; seine Stellen werden neutral | entfällt: Mint kommt nicht zurück; was es trug, trägt nach §2.1 der Akzent, der Zustand oder die Muskelfarbe |
| §2.6 | Rangabzeichen als feste Grafik | entfällt mit dem Rang; das App-Icon bleibt (D198, D203) |
| §2.7, D146 | Glas auf hellen Karten; Knöpfe auf der Bühne deckend | §2.5: Glas nur auf der Bühne, als fester Verlauf oder deckend (`design.md`). Dass über dem beweglichen Körper nichts weichzeichnet, bleibt. |
| §3 | Skala 34, 22, 17, 15, 13, 11; Systemschrift | §3 |
| §4, §5 | Karte 22 px, Zeile 54 px, Tab-Leiste | §4, §5: Karte 26 px, Satzzeile 58 px, Dock |
| §4, D160 | ein Seitenrand von 16 px auf jedem Screen | §4: 16 px für Karten, 20 px für freien Text, 24 px auf der Bühne von Home |
| §5, D160 | vier Stufen der Knöpfe | §5: dazu «Umriss» und «Auf der Bühne» (Entwurf) |
| §6, Farbe aus D152 | neutrale Linie ohne Fläche, neutrale Volumenbalken | §6 |
| §7, D153, D161, D180 | fünf Zustände, «gehalten» weiss, «zurückgegangen» rot, Band −2 bis +1 %, ganze Prozent | §7; eine Nachkommastelle (Annahme A1) |
| §7, D167, D179 | Farbstärke ab 2,5 %, aus Weiss gemischt | §7, §8: ab dem Rand des Bands, aus der Körperfarbe (Frage 11) |
| §8, D182, D184 | Bühne 55 % unter der Kopfzeile, Leiste mit drei Zellen, Tasten oben | §8 |
| §9, D185 | ein Sheet so hoch wie sein Inhalt, ausser dem Muskel-Sheet | §9: dazu die Übungssuche mit fester Höhe |
| §5, D173 | der markierte Aufwärmsatz: Nummer in der Farbe einer gewählten Option, «Aufwärmsatz» über der Zeile | §10: «A» an der Stelle der Nummer |
| §10 | Bewegung: Tokens, nach Zeit statt nach Bildern, weniger Bewegung | §11 |
| §11, D160 | Laden, leer, Fehler | §12 |
| §12 | Barrierefreiheit | §13 |
| §13 | «Verbessert», «Gehalten», «Zurückgegangen», «Zu wenig Vergleichsdaten» | §14 |
| §14 | Was Tests durchsetzen | §16 |
| §15 | Zuordnung zu den Blöcken von WP3 | §17, die Blöcke von WP4 |
| §16, D190 bis D193 | vier Ausnahmen des Onboardings, die Eröffnungsseite mit «Screen antippen», die Systemschrift als Regel | entfallen (D190, D191, D193; von D192 die Eröffnungsseite). Es bleibt: Nichts ist vorausgewählt, und «Weiter» wartet und sagt, worauf (D192, D197; §5, K4). |
| D148, D163, D202 | Statusleiste `default`, in der Farbe des Grunds | §8: Die Bühne läuft hinter die Statusleiste (K13) |

**Was ausdrücklich bleibt:** kein Weichzeichner über dem beweglichen Körper (D146, D185); der
Körper ohne Tonabbildung, sein Licht als Tokens (D165); das Modell wird gebaut, nie bearbeitet
(D165, D167); ein Tipp dreht den Körper nie, Treffen mit zwölf Pixeln Toleranz, Zoom mit zwei
Fingern (D182); das Muskel-Sheet mit zwei Höhen, deckend über dem Körper (D185); Zurück schliesst
jedes Sheet und verliert nichts Getipptes (D187, D200); das echte Minuszeichen und das geschützte
Leerzeichen vor dem Prozentzeichen (D163); das Arbeitsvolumen wird gezeigt und nie gewertet (D152);
die Messanzeige als Werkzeug (D181).

## §2 Farbe

### 2.1 Drei Rollen

Farbe hat genau drei Rollen (Entwurf):

| Rolle | Farbe | Wo |
|---|---|---|
| **Bedienen und Sammeln** | Violett (Akzent) | Als Fläche: Start-Knopf, «Satz bestätigen», der gewählte Tag, die Marke des Wochenziels, Streak, Wochenbalken, Fortschritt im Training, die Meilensteine (Vorschlag). Als Schrift: Links und das Wort der gewählten Seite eines Segments (§5) |
| **Zustand** | Grün, Hellgrün, Amber | am 3D-Körper, an der Prozentzahl, am Zustands-Chip, am Rekord-Satz, am Endpunkt einer Verlaufslinie |
| **Identität** | eine feste Farbe pro Muskelgruppe | Punkt vor dem Namen, Sparkline, Verlaufslinie und Balken im Muskel-Detail, Verteilungsbalken einer Übung |

- Grün heisst immer «du hast dich verbessert». Ein erledigter Satz ohne Rekord bekommt ein
  neutrales Häkchen (Entwurf).
- Die Muskelfarbe sagt, welcher Muskel es ist. Sie bewertet nichts und erscheint nie am Körper.
  Der Körper trägt nur Zustandsfarben (Entwurf).
- Alles andere ist neutral: Text, Flächen, Trennlinien (Entwurf).
- **Rot ist keine Zustandsfarbe mehr.** Es steht nur für Gefahr: in der Bestätigung einer
  zerstörenden Aktion und in einer Fehlermeldung (Vorschlag).

### 2.2 Eine Gestaltung, zwei Gründe

Es gibt keine Welten mehr und kein `[data-world]`. Ein Screen hat einen hellen Grund und oben eine
Bühne in den Farben des App-Icons; beide stehen in `:root` (Entwurf; die Farben nach dem Nachtrag,
§2). **Die Werte der Entwürfe sind Richtwerte: Gibt es
im Repo ein passendes Token, gilt das Token** (Entwurf, `design.md`, Abschnitt 3). Darum stehen
hier das Grün, das Violett der Schrift und die Textfarben der App von heute, nicht die Zahlen der
Entwürfe.

**Hell**

| Token | Wert | Heute | Anmerkung |
|---|---|---|---|
| `--surface-base` | `#f4f4f8` | gleich | der Grund, kühl wie bisher (Nachtrag §2; der Entwurf warm, `#f3f2ef`) |
| `--surface-elevated` | `#ffffff` | gleich | Karte, eigenständige Zeile |
| `--dock-surface` | `#ffffff` | neu | das Dock (§5): deckend, seit D260 |
| `--surface-secondary` | `#f1f1f5` | gleich | Zeile in der Karte, zum Beispiel ein erledigter Satz (der Entwurf warm, `#f6f5f2`; D206) |
| `--surface-input` | `#e6e6ec` | `#f2f2f7` | Spur eines Segments, eines Schalters und eines Balkens, wartender Knopf, neutrales Häkchen: der Vorschlag `#e7e6e1` in seiner Helligkeit, im kühlen Grau des Grunds (D206) |
| `--separator` | `rgba(60, 60, 67, 0.09)` | gleich | Trennlinie |
| `--text-primary` | `#1c1c1e` | gleich | Entwurf `#17181C` |
| `--text-secondary` | `#5e5e68` | gleich | Entwurf `#5E5F6B` |
| `--accent` | `#5e5ce6` | gleich | Fläche des Hauptknopfs, Marken |
| `--accent-pressed` | `#4a48cf` | gleich | |
| `--accent-tint` | `#ecebfd` | gleich | Fläche der zweiten Stufe und einer gewählten Marke |
| `--accent-edge` | `rgba(94, 92, 230, 0.35)` | neu | Rand des Umriss-Knopfs (Entwurf) |
| `--accent-ring` | `rgba(94, 92, 230, 0.1)` | neu | Hof von 4 px um die aktive Satzzeile (Entwurf) |
| `--accent-ink` | `#5654e5` | gleich | Schrift in Violett. Entwurf `#4340C9`; das Token hält 4,5:1 überall, wo es steht. |
| `--text-on-accent` | `#ffffff` | gleich | |
| `--sheet-grabber` | `#8a8a94` | gleich | Greifer, Ziehgriff einer Zeile, Pfeil einer Zeile |
| `--scrim` | `rgba(10, 11, 28, 0.45)` | `rgba(16, 24, 40, 0.28)` | Schleier hinter einem Sheet (Vorschlag: Über der Bühne sieht man 28 % nicht) |
| `--toast-surface`, `--toast-text`, `--toast-action` | `#1c1c1e`, `#ffffff`, `#b4b3ff` | gleich | «Rückgängig» |

Es gibt zwei Textstufen. `--text-tertiary` entfällt; wo es stand, steht `--text-secondary`
(Vorschlag; die beiden Werte lagen schon fast gleich, WP3 §3).

**Bühne** (Nachtrag §2, gemessen in Block 1a, D209)

| Token | Wert | Anmerkung |
|---|---|---|
| `--stage-surface` | `#6858e5` | die oberste Farbe des Verlaufs: `theme-color`, das Manifest und die flache Fläche unter den Schichten. Der Entwurf beginnt mit `#7262ea`; darauf erreicht zweitrangige Schrift nur 4,09:1, darum ist die Farbe vertieft (Regel 3) |
| `--stage-gradient` | `linear-gradient(160deg, #6858e5 0%, #5e4fe0 38%, #4539c8 72%, #2c2591 100%)` | der Verlauf des App-Icons |
| `--stage-light` | radial, `rgba(247, 220, 255, 0.34)`, oben links | der Aufheller, so hoch wie das Band der Statusleiste: Dort steht kein Text der App (Regel 1). In der Grösse des Entwurfs lag er unter dem Titel |
| `--stage-haze` | radial, `rgba(159, 188, 251, 0.2)`, unten links | der Hauch. Im Entwurf 34 %: Darin lasen die Wörter des Ansichtsschalters bei 430 px 4,33:1, mit 20 % 4,89 (Regel 3) |
| `--stage-text` | `#ffffff` | Schrift, Symbole |
| `--stage-text-secondary` | `rgba(255, 255, 255, 0.92)` | Beschriftungen, Unterzeilen |
| `--stage-accent` | `#ffffff` | Marken, Wochenbalken, Fortschritt im Training (statt `#a39dff`) |
| `--stage-track` | `rgba(255, 255, 255, 0.2)` | leere Marke im Wochenbalken und in der Streak |
| `--stage-line` | `rgba(255, 255, 255, 0.14)` | Linie zwischen zwei Kennzahlen |
| `--stage-glass` | Verlauf von 26 % auf 10 % Weiss | Fläche eines Knopfs auf der Bühne |
| `--stage-glass-edge` | `rgba(255, 255, 255, 0.34)` | sein Rand |
| `--stage-glass-solid` | `#675dd2` | das Glas bei «weniger Transparenz» (§13) und der Zurück-Knopf im Muskel-Detail (§2.5): die Mitte des Glases (18 % Weiss) über der dritten Farbe des Verlaufs. Weisse Schrift hält darauf 5,17:1; über der zweiten Farbe wären es 3,99 |
| `--stage-primary` | `linear-gradient(180deg, #7466f0, #5143dc)`, heller Innenrand oben | «Training starten»: eine Kapsel; ihr Wort steht, wo der Verlauf mindestens so dunkel ist wie seine Mitte |
| `--stage-figure-up` | `#a3f5cb` | Minz: eine Zahl in der Farbe von «steigt» auf der Bühne, nur ab 24 px (Regel 2) |

**Drei Regeln für die Bühne** (Nachtrag §2):

1. Kleine Schrift auf der Bühne ist weiss und steht nur, wo der Grund mindestens so dunkel ist wie
   `#6f5fe8`. Der Aufheller bleibt oben links, wo kein Text steht.
2. Eine Zahl in einer Zustandsfarbe steht auf der Bühne nur gross (ab 24 px, etwa der
   Leistungstrend auf Home), in Minz statt im Grün der Karten. Kleine Zahlen auf der Bühne sind
   weiss; ihren Zustand zeigen der Körper und die Zeilen darunter.
3. Gemessen wird mit `werkzeug/kontrast.py` und an den gerenderten Pixeln
   (`scripts/verify/wp4-shell.mjs`). Reicht es nicht, wird der Verlauf an der Stelle dunkler, nie
   die Schrift kleiner.

**Schrift auf dem Glas** (gemessen in Block 1a, D209): Die Mitte des Glases trägt weisse Schrift
nur über dem dunkleren Teil des Verlaufs; über seinen Farben bei 0 und 38 % hält sie 3,66 und
3,99:1. Ein Knopf mit Wörtern auf der Bühne wird darum an seinem Ort gemessen. In Block 1a ist es
einer, der Ansichtsschalter unten links auf Home (4,89:1 bei 430 px). Ein Knopf mit Symbol hält
3:1 überall.

Die `--stage-*`-Tokens der Bühne von Rang und Boss (D16) liest bis Block 1b noch das Onboarding von
WP3; was hier nicht steht, entfällt mit Rang und Boss (§2.6).

### 2.3 Zustand

| Zustand | Am Körper und als Zahl auf der Bühne | Zahl und Wort auf Hell | Fläche auf Hell | Chip |
|---|---|---|---|---|
| steigt | `--stage-up` `#3ddc8c` | `--state-up-ink` `#00734a` | `--state-up` `#00b85b` | `--state-up-tint` `#dcf5e8`, Schrift `--state-up-ink` |
| hält, neu | `--stage-hold` `#bfefd6` | `--text-primary`, mit dem Wort | – | neutral: `--surface-secondary`, Schrift `--text-secondary` |
| fällt | `--stage-down` `#f2b441` | `--state-down-ink` `#965800` | `--state-down` `#f2b441` | `--state-down-tint` `#fbefd6` (Vorschlag), Schrift `--state-down-ink` |
| Gefahr (kein Zustand) | – | `--danger-ink` `#c8183a` | – | `--danger-tint` `#ffe6ea` |

- **Woher die Werte kommen.** `--state-up`, `--state-up-ink` und `--state-up-tint` sind die Werte
  von `--status-strong`, `--status-strong-ink` und `--status-strong-tint` (D123) unter neuem Namen:
  Die vierstufige Statusskala fällt mit Mind weg, übrig bleibt ihr Grün. `--danger-*` sind die Werte
  von `--status-weak-ink` und `--status-weak-tint`. Die drei Farben der Bühne und das Amber
  `#f2b441` sind neu (Entwurf). Die Fläche des Chips «fällt», `--state-down-tint`, ist neu und von
  Block 0: Der Entwurf zeichnet keinen solchen Chip (Vorschlag).
- **`--state-down-ink` ist `#965800`, nicht `#A05E00`** (Vorschlag). Der Richtwert des Entwurfs
  hält überall, wo der Entwurf ihn setzt (5,13:1 auf Weiss, 4,58:1 auf dem Grund), aber nicht auf
  der Fläche des Chips, die dieser Vertrag dazu vorschlägt (`#fbefd6`: 4,497:1). `#965800` erreicht
  dort 4,99:1.
- **Fällt ist ein Hinweis, keine Strafe:** Amber, nie Rot (Entwurf, K3).
- **Auf Hell steht die Füllfarbe eines Zustands nie allein.** `#00b85b` erreicht auf Weiss 2,62:1
  und `#f2b441` 1,85:1, beides unter den 3:1 einer Marke. Neben dem Endpunkt einer Linie steht
  deshalb immer der Wert, neben dem Rahmen eines Rekords das Wort, beide in der Schriftfarbe
  (Vorschlag).
- **Das Häkchen eines Rekords ist dunkel auf Grün** (`--text-primary` auf `--state-up`, 6,49:1).
  Weiss auf diesem Grün erreicht 2,62:1; der Entwurf zeichnet es weiss (Vorschlag).
- **Die Rekordzeile** (Entwurf, mit dem Grün der App): Fläche `--state-up-surface` `#eaf8f0`, Rahmen
  1 px `--state-up`, darum ein Hof von 4 px in `--state-up-ring` `rgba(0, 184, 91, 0.14)`. Der
  Rahmen erreicht auf dieser Fläche 2,40:1 und trägt nie allein: «Rekord +1» steht daneben.

### 2.4 Identität: die zehn Muskelfarben

| Gruppe | Token | Wert | Mit O5 |
|---|---|---|---|
| Brust | `--muscle-chest` | `#d9654e` | |
| Rücken | `--muscle-back` | `#2e6fb7` | |
| Schultern | `--muscle-shoulders` | `#e8a33d` | `#e07606` |
| Bizeps | `--muscle-biceps` | `#7b5ac9` | `#a443c2` |
| Trizeps | `--muscle-triceps` | `#c45d9e` | |
| Rumpf | `--muscle-core` | `#c9a227` | `#a89f1c` |
| Quadrizeps | `--muscle-quadriceps` | `#1f9e94` | bleibt |
| Beinbeuger und Gesäss | `--muscle-hamstrings-glutes` | `#8c6239` | |
| Waden | `--muscle-calves` | `#4fb3e8` | |
| Unterarme | `--muscle-forearms` | `#6e7b8b` | |

- Es gelten die Werte der Spalte «Mit O5» (Frage 5, D207); die Messung steht in
  `offene-punkte.md` und in `mockups/bilder/o5-muskelfarben.webp`.
- **Wo die Muskelfarbe steht:** im Punkt vor dem Namen (10 px, in einer Legende 8 px), in der
  Sparkline einer Zeile, in der Verlaufslinie und den Volumenbalken des Muskel-Details, im
  Verteilungsbalken einer Übung, als Punkte neben dem Namen einer Übung in «Als Nächstes» und im
  Plan-Editor und als Punkte neben dem Namen eines Plans in der Planwahl und im Nachtragen.
  Nirgends sonst, und nie am Körper (Entwurf).
- **Eine Muskelfarbe steht nie allein.** Als Marke auf Weiss erreichen nicht alle zehn 3:1 (Waden
  2,35, Rumpf 2,42, Schultern 2,16; mit O5 Rumpf 2,75 und Schultern 3,10). Der Name der Gruppe
  steht darum immer daneben oder darüber, und ein Verteilungsbalken hat seine Legende mit Namen und
  Zahl. Auf der Bühne steht eine Muskelfarbe nur als Punkt vor einem weissen Namen (auf Home vor
  dem stärksten Muskel); sie trägt dort nichts allein (Vorschlag; die Werte zur Navy-Bühne des
  Vorschlags gelten nicht mehr).
- **Eine benannte Ausnahme** (Vorschlag): Die Punkte neben dem Namen einer Übung in «Als Nächstes»
  und im Plan-Editor und neben dem Namen eines Plans in der Planwahl und im Nachtragen stehen ohne
  die Namen der Gruppen (Entwurf). Sie sind eine Beigabe zum Namen, nicht sein Inhalt. Vorlesehilfen
  hören die Namen («Bankdrücken, Brust und Trizeps»); sehend stehen sie mit Namen im Kopf des
  Trainings, sobald die Übung dran ist, in der Übungssuche und, für einen Plan, auf «Pläne». Das ist eine Ausnahme von «Farbe ist nie der einzige Träger» in `CLAUDE.md`, und
  Dario entscheidet sie mit dem Vertrag.

### 2.5 Glas, Schimmer, Tiefe

- **Auf Hell gibt es kein Glas mehr.** Karten sind deckend weiss mit weichem Schatten und ohne
  Rahmen (Entwurf). `backdrop-filter` steht nirgends mehr im Produkt, ausser in der Einführung
  (Nachtrag §3, ab Block 1b); die Tokens `--glass-*` und der Verlauf `--ground` entfallen
  (Vorschlag; in Block 1a entfernt, D206).
- **Glas auf der Bühne ist ein fester Verlauf**, `--stage-glass` mit `--stage-glass-edge`, ohne
  Weichzeichner (Entwurf, `design.md` Abschnitt 5: «deckend oder tragen einen festen Verlauf»;
  die Werte nach dem Nachtrag, §2.2). Das weitet
  D146, das die Knöpfe auf der Bühne deckend will: Ein fester Verlauf zeichnet nichts weich, lässt
  aber die Bühne durchscheinen. Was bleibt: Über dem beweglichen Körper wird nichts weichgezeichnet
  (D146, D185).
- **Der Zurück-Knopf im Muskel-Detail ist deckend**, `--stage-glass-solid` mit
  `--stage-glass-edge` (Entwurf, `design.md` Abschnitt 5: «gebaut wird er deckend»). Er steht über
  dem Körper, der zur Gruppe fährt.
- **Aufheller und Hauch der Bühne** sind Verläufe, kein Bild und kein Weichzeichner (Nachtrag
  §2; der Entwurf hatte einen violetten Schimmer oben links). Wo sie stehen, sagt §2.2. Der Schimmer um einen leuchtenden Muskel und der Lichtfleck unter den Füssen entstehen
  in der Szene des Körpers; wie, klärt Block 2 mit einer Messung (§8).
- **Was eine Karte sagt, ändert sich nicht unter ihr** (bleibt, D199, jetzt für die Knöpfe und
  Zellen auf der Bühne): Ein Text, der später kommt, wird als neues Element eingesetzt.

### 2.6 Was wegfällt

Mit den Bereichen, dem Rang und den zwei Welten fallen diese Tokens weg, und ein Test sucht danach
(§16):

- **umbenannt** (der alte Name verschwindet): `--status-strong`, `--status-strong-ink` und
  `--status-strong-tint` (jetzt `--state-up*`), `--status-weak-ink` und `--status-weak-tint`
  (jetzt `--danger-*`), `--body-held` (jetzt `--body-base`);
- **Status und Daten:** `--status-weak`, `--status-mixed`, `--status-good`, `--status-empty`, je
  samt `-ink`, `-tint` und `-on`, dazu `--status-strong-on`, `--status-weak-on`, `--status-track`,
  `--sky-*`, `--data-ink`, `--data-track`, `--data-met`;
- **Grund und Glas:** `--glass-*`, `--ground`, `--surface-tinted`, `--surface-raised`,
  `--surface-selected`, `--text-tertiary`, `--separator-strong` (es gibt eine Trennlinie),
  `--status-bar` (`theme-color` liest `--stage-surface`, §8);
- **Bühne von Rang und Boss:** `--stage-ground`, `--stage-ground-hero`, `--stage-flash`,
  `--stage-text-tertiary`, `--stage-chip`, `--stage-data-ink`, `--stage-data-track`,
  `--shadow-stage`;
- **Form und Schrift:** `--radius-inner`, `--radius-control`, `--row-height-compact` (§4),
  `--type-figure-xl` (§3), `--shadow-raised` («Rückgängig» trägt `--shadow-dock`),
  `--shadow-selected`, `--shadow-figure`, `--switch-track` (die Spur ist `--surface-input`);
- **Navigation und Onboarding:** `--tab-bar-*`, `--onboarding-line*`;
- **Körper:** `--body-dimmed`, `--body-inert` (§8 nennt die Nachfolger);
- der ganze Block `[data-world="gym"]`.

Es bleiben unter anderem `--switch-knob`, `--shadow-knob`, `--row-height` (§4), die Abstände
`--space-*`, die Ebenen `--layer-*`, die sicheren Bereiche und das Licht des Körpers (D165). Was
Block 1a sonst ohne Leser findet, nennt er im Bericht, bevor er es streicht (Vorschlag).

### 2.7 Ausnahmen

Kein Farbwert steht ausserhalb von `tokens.css`. Die Ausnahmen sind das App-Icon als feste Grafik
(bleibt, D198, D203) und der Entwickler-Screen `BodyDevPage.tsx`. Das Rangabzeichen entfällt.

## §3 Schrift und Zahlen

- **Schrift** (Frage 8, Nachtrag §1): die Systemschrift, auf dem iPhone SF. Kein Stylesheet lädt
  eine Schrift oder setzt eine eigene Familie (bleibt, D191). Der Vorschlag DM Sans ist
  verworfen.
- **Schriftskala** (Vorschlag, Frage 24): **40, 28, 22, 17, 15, 13, 11 px.** Kein Text unter 11 px
  (bleibt, D160). Die Entwürfe benutzen daneben 10, 12, 14, 16 und 24 px; sie fallen auf die
  nächste Stufe.

| Stufe | Token | Wofür |
|---|---|---|
| 40 px | `--type-figure-hero` | die eine Hauptzahl auf einer Bühne, in Gewicht 300; die Zahl im Kopf des Muskel-Details, in Gewicht 600 (Entwurf). Unter 375 px Breite steht sie in 28 px. |
| 28 px, Gewicht 600 | `--type-large-title` (heute 34), `--type-figure-l` | Titel eines Screens auf der Bühne, Name der Übung im Training, Name im Kopf des Muskel-Details (Entwurf), grosse Zahl im Kopf eines anderen Sheets |
| 22 px, Gewicht 500 bis 600 | `--type-title`, `--type-figure-m` (heute 20) | Titel eines anderen Sheets, Kennzahl auf der Bühne, die Werte einer Satzzeile |
| 17 px | `--type-headline`, `--type-body` | Hauptknopf, Titel in der Kopfzeile, Eingabefeld |
| 15 px | `--type-subhead` | Zeile, Name, Fliesstext, zweite Knopfstufe |
| 13 px | `--type-footnote` | Zusatz unter einem Namen, Hinweis, Legende |
| 11 px | `--type-caption` | Beschriftung auf der Bühne, Chip, Dock |

  `--type-figure-xl` (34 px) entfällt.
- **Zahlen** (Entwurf): gross und leicht auf der Bühne (Gewicht 300), kräftig auf Hell (600 bis
  700).
- **Beschriftungen auf der Bühne** (Entwurf, die Grösse Vorschlag): Versalien, gesperrt um 0,1 em,
  in `--stage-text-secondary` und **11 px**. Der Entwurf setzt sie in 10 px.
- **Ziffern mit fester Breite, wo Zahlen untereinander stehen** (Entwurf). `font-variant-numeric:
  tabular-nums` bleibt gesetzt; die Systemschrift hat solche Ziffern. Die Ersatzregel für
  Zahlenspalten aus O8 entfällt mit DM Sans (Nachtrag §1).
- **Eine Veränderung trägt immer ihr Vorzeichen** und eine Nachkommastelle: «+4,2 %», «−2,4 %»,
  «0,0 %» ohne Vorzeichen (Annahme A1 in `offene-punkte.md`). Deutsch mit Komma, Englisch mit Punkt.
  Echtes Minuszeichen, geschütztes Leerzeichen vor «%» (bleibt, D163).
- **Tausender** mit Apostroph («3’980 kg») im Deutschen, mit Komma im Englischen (Vorschlag).
- **Einheit und Zusatz** («kg», «Wdh.», «/ 4», «Wochen») stehen kleiner und in der zweiten
  Textstufe (bleibt, WP3 §3).
- **Ein Satz liest sich Last zuerst:** «80 kg × 8» (Frage 20).

## §4 Form, Abstand, Tiefe

| Token | Wert | Heute | Wofür |
|---|---|---|---|
| `--radius-stage` | 36 px | neu | die Bühne, nur unten |
| `--radius-sheet` | 34 px | neu | ein Sheet, nur oben |
| `--radius-card` | 26 px | 22 px | Karte |
| `--radius-row` | 20 px | neu (`--radius-inner` 16 px entfällt) | eigenständige Zeile, Satzzeile |
| `--radius-pill` | 999 px | gleich | Knöpfe, Segmente, Chips, Schalter, Felder, das Dock. `--radius-control` (14 px) entfällt. |
| `--shadow-card` | `0 1px 2px rgba(20, 21, 42, 0.05), 0 8px 24px rgba(20, 21, 42, 0.06)` | 4 % und 5 %, kühler | Karte |
| `--shadow-row` | `0 1px 2px rgba(20, 21, 42, 0.05)` | neu | eigenständige Zeile, Feld |
| `--shadow-button` | `0 6px 18px rgba(94, 92, 230, 0.4)` | `0 4px 14px` bei 28 % | der eine Hauptknopf |
| `--shadow-dock` | `0 10px 30px rgba(20, 21, 42, 0.12)` | neu | das Dock, «Rückgängig» |
| `--shadow-sheet` | `0 -20px 60px rgba(8, 9, 24, 0.55)` | `0 -8px 40px` bei 14 % | ein Sheet (Entwurf) |

- **Rundungen** (Entwurf): Bühne 36 bis 40 px, Karten 26 bis 30 px, Zeilen 20 px, Knöpfe und
  Schalter als Pille. Der Vertrag nimmt je den unteren Wert (Vorschlag, Anhang): Home zeichnet die
  Bühne mit 40 px, das Training mit 36; die Karte der Übung hat 30 px, jede andere 26.
- **Tiefe** (Entwurf): Karten mit weichem Schatten bei 5 bis 7 % Deckkraft, kein harter Rahmen.
- **Rand** (Entwurf): 16 px für Karten (`--page-gutter`), 20 px für freien Text. Auf der Bühne von
  Home stehen Titel und Kennzahlen 24 px vom Rand. Das ersetzt den einen Seitenrand von 16 px auf
  jedem Screen (D160, §1).
- **Karte:** Innenabstand 16 px (`--card-pad`, bleibt). Keine Karte in einer Karte (bleibt).
- **Zeile:** in einer Karte mindestens 46 px hoch, mit einer feinen Linie zur nächsten; mit einer
  zweiten Textzeile mindestens 50 px (Vorschlag; `--row-height-compact` mit 40 px entfällt). Eine
  eigenständige Zeile (Plan, Übung in «Als Nächstes») ist 54 px hoch, `--row-height` wie heute, und
  trägt `--shadow-row`; eine Satzzeile ist 58 px hoch (Entwurf). Die Tippfläche ist die ganze Zeile.
- **Sichere Bereiche** (Entwurf, K13): Die Bühne beginnt am oberen Rand des Bildschirms; ihr Inhalt
  beginnt unter `--safe-top`. Das Dock schwebt 26 px über dem unteren Rand, über dem Home-Balken
  (Entwurf; das sind 8 px weniger als `--safe-bottom`). Nichts Bedienbares liegt unter der
  Kamera-Insel oder dem Home-Balken.

## §5 Bedienelemente

**Eine Rangfolge der Knöpfe**, auf jedem Screen dieselbe (D160, erweitert um «Umriss» und «Auf der
Bühne» aus dem Entwurf; die Werte neu):

| Stufe | Aussehen | Beispiel |
|---|---|---|
| Primär, höchstens eine je Screen | `--accent`, Schrift `--text-on-accent`, 50 px hoch (im Dock 52 px, Entwurf), Pille, `--shadow-button` | «Training starten», «Fertig», «Weiter» |
| Zweite Stufe | `--accent-tint`, Schrift `--accent-ink`, 44 px | «+ Satz», «Neuer Plan», «800 kg stimmt» |
| Umriss | `--surface-elevated` mit 1 px `--accent-edge`, Schrift `--accent-ink`, 50 px | «+ Übung hinzufügen» |
| Text | `--accent-ink`, ohne Fläche | «Alle 10», «Plan duplizieren» |
| Ruhig | `--text-secondary`, ohne Fläche | «Plan löschen», «Daten dieser App löschen» (Frage 14) |
| Auf der Bühne | `--stage-glass` mit `--stage-glass-edge`, Schrift `--stage-text`; rund 44 px oder Pille | zurück, Einstellungen, «Beenden» |

- **Ein wartender Hauptknopf** steht in `--surface-input` mit Schrift in `--text-secondary` und
  sagt, worauf er wartet («Wähl dein Wochenziel.»). Er ist nie ausgegraut ohne Grund (bleibt, D192).
- **Eine zerstörende Aktion ist nie das auffälligste Element.** Sie ist ruhig; die Sicherheit
  kommt vom «Rückgängig». Wo eine Bestätigung nötig ist («Daten dieser App löschen»), trägt erst sie
  `--danger-ink` (bleibt, D160).
- **Rückfrage statt Verbot** (Entwurf, K6): Die Plausibilitätsfrage ist ein Sheet mit dem Wert in
  gross. Primär ist die sichere Antwort, «Korrigieren»; die zweite Stufe bestätigt den Wert mit
  seiner Zahl («800 kg stimmt»).
- **Dock** (Entwurf): schwebt 16 px vom Rand über dem Inhalt, 68 px hoch, als Pille, weiss mit
  `--shadow-dock`. Links «Pläne», rechts «Erfolge» (Symbol über Wort in 11 px, `--text-secondary`),
  in der Mitte der Hauptknopf «Training starten». Läuft ein Training, steht dort «Training
  fortsetzen». Der Entwurf setzt das Dock in 90 % Weiss mit Weichzeichner und feinem Rand; der
  Vertrag nimmt `--dock-surface`, deckendes Weiss, ohne Weichzeichner: So steht `backdrop-filter`
  nirgends im Produkt. Bis D260 waren es 94 %, und die Zeilen darunter schienen durch die Wörter
  des Docks. Das Dock steht nur auf Home (Vorschlag; Entwurf und K12 sagen es
  nicht).
- **Segment:** Spur in `--surface-input`, 36 px hoch, als Pille; die gewählte Seite weiss
  (`--surface-selected`) mit `--shadow-selected` und halbfetter Schrift in `--accent-ink`, wie der
  Schalter kg / lb im Training. Ein Segment sieht überall gleich aus (`Segmented`); die violette
  Fläche bleibt dem Hauptknopf, dem gewählten Tag und der Marke des Wochenziels (Durchgang vom
  21. Dezember 2026; bis dahin war die gewählte Seite violett mit weisser Schrift und sah aus wie
  ein Hauptknopf). Auf der Bühne: Spur `--stage-glass`, die gewählte Seite in `--stage-text` mit
  Schrift in `--stage-surface`. Tippfläche 44 px.
- **Reihe aus sieben** (Wochenziel): sieben runde Marken in einer Zeile, die nie umbricht; gewählt
  in `--accent`. Unter 375 px ist die Tippfläche einer Marke 44 px hoch und ihren Anteil der Zeile
  breit (bleibt, D163). Dieselbe Ausnahme gilt für die sieben Tage im Nachtragen (Vorschlag; D163
  nennt nur das Wochenziel).
- **Schalter:** 52 × 32 px, Spur `--surface-input`, an in `--accent`.
- **Chip:** 26 px hoch, 11 px in Gewicht 700; Zustand aus §2.3, sonst neutral.
- **Filter:** Pille 34 px, weiss mit `--shadow-row`; gewählt in `--accent-tint` mit `--accent-ink`.
- **Feld:** 48 px, Pille, weiss mit `--shadow-row`; mit Fokus ein violetter Ring von 1,5 px. In
  einer weissen Karte steht es auf `--surface-secondary`, ohne Schatten: Weiss auf Weiss sähe man
  es nicht.
- **Ziehgriff:** sechs Punkte in `--sheet-grabber` am Anfang einer Zeile. Er ist ein Knopf mit
  Namen und hat einen zweiten Weg ohne Geste (§13).
- **Tippflächen** mindestens 44 × 44 px. Ein kleineres Element erreicht sie mit einem fest
  eingerückten `::before`, nie aus einer Rahmenbreite gerechnet (bleibt, D163).

## §6 Diagramme

- **Linie** (Entwurf): in der Muskelfarbe mit runden Enden. In einer Zeile 2,2 px, darunter eine
  Fläche in derselben Farbe mit 14 % Deckkraft (`--line-fill`, `0.14`, neu); im Diagramm des
  Muskel-Details 2,8 px, darunter ein Verlauf von 24 % auf null (`--chart-fill`, `0.24`, neu). Das ersetzt die neutrale Linie ohne Fläche von WP3.
- **Sparkline in einer Zeile:** 84 × 26 px (Entwurf), bei 320 px Breite 64 × 26. Alle Zeilen einer
  Liste teilen eine Skala von −8 % bis +8 %, die Nulllinie in der Mitte; was darüber hinausgeht,
  bleibt am Rand stehen, und die Zahl daneben nennt den Wert (bleibt, D163, D180). Das gilt auch auf
  Home: Der Entwurf zeichnet dort jede Linie auf ihre eigene Höhe (Anhang). Alle Linien einer Liste
  stehen in einer Spalte (bleibt, D169).
- **Was eine Linie zeigt** (bleibt, D187, für die Regel von K3): der Wert der Gruppe oder der
  Übung an jedem ihrer Trainingstage, gerechnet, als wäre dieser Tag der letzte. Sie endet deshalb
  immer bei der Zahl, die daneben oder darüber steht. Sie beginnt auf der Grundlinie ihres ersten
  Tages (bleibt, D170). Wie viele Punkte das unter der neuen Regel sind, hängt an O9 und O2 (offen,
  Fragen 2 und 9).
- **Diagramm im Muskel-Detail** (Entwurf): die Linie mit Fläche; eine gestrichelte Linie am oberen
  Rand der Skala mit ihrer Beschriftung, eine feine Nulllinie mit «0 %», unten die Monate; der
  Endpunkt (Radius 4 px, mit einem Ring in der Farbe der Fläche) und der Endwert daneben in der
  Zustandsfarbe. Der Rand der Skala ist 8 % und wächst in Schritten von 4 %, wo eine Reihe weiter
  geht; nichts wird abgeschnitten (bleibt, D175, D180). Der Entwurf zeigt «+6 %» als Rand.
- **Endpunkt:** `--state-up` für «steigt», `--state-down` für «fällt», `--text-primary` für «hält».
  Der Wert daneben steht in der Schriftfarbe des Zustands (§2.3).
- **Der Zeitraum-Schalter** (4 Wochen, 3 Monate, 1 Jahr) betrifft nur das Diagramm und das
  Arbeitsvolumen. Zahl, Chip und Körper folgen immer der Regel von K3 (Entwurf).
- **Arbeitsvolumen pro Woche** (Entwurf): Balken in der Muskelfarbe, die laufende Woche kräftig,
  die früheren mit 28 % Deckkraft, mit dem Vermerk «nicht gewertet». Bis fünf Wochen trägt jeder
  Balken seinen Wert und seine Kalenderwoche; die Balken beginnen bei null; eine Woche ohne
  Arbeitssatz ist eine Lücke (bleibt, D163, D186). Kein Balken trägt eine Zustandsfarbe (bleibt,
  D152).
- **Verteilungsbalken einer Übung** (Entwurf): ein Balken von 6 px Höhe, in Stücken in den
  Muskelfarben, so breit wie ihr Anteil, mit 3 px Abstand; darunter die Legende mit Punkt, Name und
  Zahl («Brust 70»).
- **Marken zum Sammeln** (Entwurf): Der Wochenbalken hat so viele Stücke wie das Wochenziel; die
  Streak zeigt die letzten Wochen als Marken, ganz gefüllt für «voll», halb für «gehalten», leer
  für «offen». Auf «Erfolge» stehen die Wochen als Kacheln (Entwurf), zwölf mit denselben drei
  Füllungen, dazu schraffiert für eine Woche mit Pause; die laufende Woche hat einen Rahmen in
  `--accent`, ihre Füllung zeigt den Stand (Vorschlag). Gefüllt wird in Violett. Auf «Erfolge» steht die Legende als Wort daneben;
  auf Home steht neben den Marken die Zahl der Wochen in Folge, und die Füllungen unterscheiden sich
  in der Form, nicht nur in der Farbe (Vorschlag).
- **Fortschritt zu einem Meilenstein:** ein Balken in `--accent` auf `--surface-input`, mit dem
  eigenen Besten und dem Fehlenden als Zahl.
- **Ohne Messwert kein Diagramm** (Entwurf): Dann sagt ein Satz, was fehlt. Eine Leiste voller
  Striche wird nicht gezeigt; eine einzelne Kennzahl ohne Wert zeigt einen Strich (Entwurf, Home
  leer).
- Diagramme in Zeilen sind für Vorlesehilfen unsichtbar, weil die Zeile alles in Worten sagt; ein
  grosses Diagramm trägt eine Beschreibung (bleibt).

## §7 Muskelzustand

Fünf Zustände (Entwurf, K3). **Eine einzige Stelle im Code macht aus einer Zahl einen Zustand**
(heute `features/gym/muscleState.ts`); Körper, Zeile, Chip, Sheet, Home und der Abschluss lesen
dort, keiner rundet oder vergleicht selbst (bleibt, D153, D164).

| Zustand | Regel | Deutsch | Englisch | Am Körper | In der Zeile |
|---|---|---|---|---|---|
| steigt | Wert über +2 % | steigt | rising | Grün mit Schimmer, stärker mit dem Wert | Linie, Zahl in Grün |
| hält | −2 % bis +2 % | hält | holding | Hellgrün | Linie, Zahl in Textfarbe, darunter «hält» |
| fällt | Wert unter −2 % | fällt | falling | Amber | Linie, Zahl in Amber |
| neu | trainiert, aber zu wenig Vergleich | neu | new | Hellgrün | keine Linie, das Wort «neu» und die Zahl der Einheiten |
| nicht trainiert | noch nie, oder seit über 21 Tagen nicht | noch nicht trainiert, nicht trainiert | not trained yet, not trained | Körperfarbe | Punkt blass, ein Strich |

- **Die Regel** (Entwurf, K3; Fragen 2 und 9): Trend einer Übung = letzte 3 Einheiten gegen
  die 3 davor; Wert der Gruppe = Mittel der Trends ihrer Übungen, gewichtet mit dem Muskelanteil.
  Der Satz dazu steht dort, wo die Zahl gross steht: «Letzte 3 Einheiten gegen die 3 davor».
- **Das Band folgt der gezeigten Zahl** (Frage 9c): Gezeigt wird mit einer Nachkommastelle,
  «steigt» beginnt bei einem gezeigten +2,1 %, «fällt» bei −2,1 %. Zahl und Farbe können so nie
  auseinanderfallen (bleibt, D164). Die Rundung selbst ändert sich: eine Nachkommastelle statt
  ganzer Prozent (D153, Annahme A1).
- **Die Farbstärke bei «steigt»** (Frage 11): wächst gleichmässig vom Rand des Bands
  (gezeigt +2,1 %) bis +8 % und bleibt darüber gleich. Das ändert den Anfang: Heute beginnt die
  Abstufung bei 2,5 % (D179). Was bleibt: Sie beginnt bei drei Zehnteln der vollen Stärke (D167)
  und ist bei 8 % voll (D179). «Hält» und «neu» tragen das eine Hellgrün, «fällt» das eine Amber,
  beide ohne Abstufung.
- **Verblassen** (Entwurf): Zwischen Tag 10 und Tag 21 ohne Training geht die Farbe am Körper
  stufenlos zur Körperfarbe zurück. Die Zahl bleibt, wie sie war; in der Zeile steht «verblasst»
  neben «vor 14 Tagen». Ab Tag 22 ist die Gruppe «nicht trainiert».
- **Pause friert alles ein** (Entwurf, K10): Während einer Pause zählt kein Tag zum Verblassen.
- **Ab dem ersten Training ist ein Muskel sofort hellgrün** (Entwurf).
- **Leistungstrend** auf Home: das Mittel der Werte aller gewerteten Gruppen, gleich gewichtet,
  mit demselben Band und derselben Farbe (Entwurf).
- **Stärkster:** die Gruppe mit dem höchsten Wert unter denen, die steigen; steigt keine, ein
  Strich (bleibt, D184).
- **Legende** unter der Liste aller Gruppen, als Satz: «Grün steigt, Amber fällt, ‹hält› liegt
  zwischen −2 % und +2 %. ‹neu› heisst: Für einen Trend braucht es mindestens vier Einheiten.»
- **«uneinheitlich»** (Frage 33): Liegen die Übungen einer Gruppe, wie gezeigt, mehr als zehn
  Punkte auseinander, steht das Wort im Muskel-Detail neben dem Chip, in `--text-secondary`; es ist
  kein Zustand und färbt nichts (bleibt, D186, wenn Dario es behält).
- Rot-Grün-Schwäche wird nicht eigens berücksichtigt (Darios Entscheid, K3). Unabhängig davon steht
  jeder Zustand auch als Zahl mit Vorzeichen oder als Wort da (§13).

## §8 Bühne und Körper

- **Jeder Screen beginnt mit einer Bühne** (Vorschlag, Frage 31). Die Statusleiste von iOS liegt
  über der App (`black-translucent`), ihre Schrift ist dann weiss; ein Screen mit hellem oberem
  Rand wäre dort unlesbar. Die Bühne ist auf Home gross, sonst eine Kopfzeile mit Titel.
  `theme-color` und die Hintergrundfarbe des Manifests sind `--stage-surface`, damit auch ein
  Browser mit eigener Leiste oben dunkel beginnt (Vorschlag; ersetzt D148, D163, D202).
- **Home** (Entwurf): Die Bühne nimmt rund 59 % der Höhe ein (500 von 852 px) und läuft bis hinter
  die Kamera-Insel. Rechts der Körper, links vier Kennzahlen untereinander, durch feine Linien
  getrennt: Leistungstrend, Diese Woche, Streak, Stärkster. Unten links der Umschalter Vorne, Seite,
  Hinten; oben «Momentum» und rechts die Einstellungen. Das ersetzt die Bühne von 55 % unter einer
  Kopfzeile, die Leiste mit drei Zellen und die Tasten oben (D182, D184). Darunter die Karte
  «Muskelgruppen» mit «Alle 10»: Sie zeigt die vier Gruppen, die sich am stärksten verändert haben,
  steigend oder fallend, nach der Grösse der Änderung (Vorschlag; der Entwurf zeigt genau diese
  vier und nennt keine Regel). Die Seite scrollt unter dem Dock.
- **Training:** eine kleine Bühne (rund 226 px) mit der Kopfzeile, dem Namen der Übung, dem
  Verteilungsbalken und rechts einem Ausschnitt des Körpers (Entwurf).
- **Muskel-Detail:** der herangezoomte Körper, die gewählte Gruppe leuchtet, die übrigen sind
  abgedunkelt; darüber das Sheet (§9).
- **Körperfarben.** Ein Körper hat eine Körperfarbe, `--body-base` (`#e9e9ee`, heute
  `--body-held`): für jede Gruppe ohne Farbe und für die neutrale Zone aus Kopf mit Hals, Händen
  und Füssen. Der eigene Ton der neutralen Zone (D166) wird damit überflüssig. Wo der Körper eine
  Auswahl zeigt, steht der Rest in `--body-rest` (`#c4c4ce`, neu): im Muskel-Detail, im Abschluss
  (die heute trainierten Gruppen) und im Ausschnitt des Trainings (die Gruppe der Übung; Vorschlag). Die drei Zustandsfarben am Körper sind die der
  Bühne (§2.3), gemischt aus der Körperfarbe (Vorschlag; heute aus Weiss, D167).
- **Ohne Tonabbildung, das Licht als Tokens** (bleibt, D165). Ob das Licht für die Bühne
  nachgestellt werden muss, misst Block 2 am gerenderten Körper.
- **Schimmer und Lichtfleck** (Entwurf): Um die Muskeln, die steigen, liegt ein Schimmer in ihrem
  Grün, unter den Füssen ein Lichtfleck in 30 % Weiss (Nachtrag §2; der Entwurf violett). Beides entsteht in der Szene des Körpers, nicht
  als Weichzeichner im Layout (bleibt, D146). Die Szene hat heute zwölf Zeichenaufrufe und eine
  Scheibe unter den Füssen, deren Farbe ausläuft (D182); Block 2 misst, was der Schimmer kostet,
  bevor er gebaut wird.
- **Der Rahmen ist einer** (bleibt, D182): Der Blickwinkel der Kamera ist fest, damit das Standbild
  genau dort steht, wo der Körper gezeichnet wird. Die neue Bühne braucht ein neues Standbild; es
  steht vom ersten Bild an, und «Training starten» ist tippbar, bevor der Körper geladen ist
  (Entwurf, K12).
- **Bedienung** (bleibt, D182, D184): Ein Tipp dreht den Körper nie und öffnet das Muskel-Detail
  der getroffenen Gruppe, mit zwölf Pixeln Toleranz; Kopf, Hände und Füsse wählen nichts. Seitlich
  ziehen dreht, mit Schwung und weichem Auslaufen; ein Zug, der nach oben oder unten beginnt,
  gehört der Seite. Zwei Finger zoomen zwischen 1,0 und 1,8. Der Umschalter setzt die Ansicht.
- **Der Ausschnitt im Training** ist ein gehaltener Körper: Er zeichnet ein Bild, wenn sich ändert,
  was er zeigt (die Übung, ein Rekord), und sonst keines (bleibt, D182). Er ist nicht bedienbar.
  Für das Aufleuchten bei einem Rekord wird er für `--duration-reveal` freigegeben, zeichnet nur
  dieses Aufleuchten und hält danach wieder; mit «weniger Bewegung» bleibt er gehalten (Vorschlag;
  erweitert D182, das einem gehaltenen Körper ein Bild je Änderung erlaubt). Was es kostet, misst
  Block 3b.
- **Ohne 3D** bleibt die flache Figur der Ersatz, und die Zeilen sind der Weg für Vorlesehilfen
  (bleibt).
- **Die Messanzeige** bleibt, standardmässig aus (bleibt, D181, D184).

## §9 Sheets und das Muskel-Detail

- **Ein Sheet** ist `--surface-base` mit `--radius-sheet` oben; Karten und Zeilen darin sind weiss.
  Über hellem Grund dunkelt `--scrim` den Hintergrund ab, ohne Weichzeichner (Entwurf).
- **Ein Sheet ist so hoch wie sein Inhalt und bewegt sich nicht**, und ein Greifer steht nur dort,
  wo man ziehen kann: am Muskel-Detail (bleibt, D185). **Die Übungssuche ist die zweite Ausnahme**
  (Vorschlag): Sie hat eine feste Höhe bis 10 px unter den sicheren Bereich oben, damit das Feld
  nicht springt, während sich die Treffer beim Tippen ändern. Sie lässt sich nicht ziehen und hat
  keinen Greifer.
- **Das Muskel-Detail** ist das Muskel-Sheet von heute: zwei Höhen (zwei Drittel und 92 %),
  deckend, ohne Abdunkeln und ohne Unschärfe, während der Körper zur Gruppe fährt (bleibt, D185).
  Der Entwurf beginnt das Sheet bei rund 236 von 852 px, also etwas höher als zwei Drittel; es gilt
  das Token.
- **Inhalt in dieser Reihenfolge** (Entwurf): Punkt in der Muskelfarbe, Name, Schliessen; die
  Prozentzahl gross in der Zustandsfarbe, der Chip, der Zeitraum-Schalter; der Satz zur Lesart; das
  Diagramm; die Übungen mit Sparkline und Prozentzahl; das Arbeitsvolumen pro Woche. Über der Falz
  stehen Name, Zahl, Zeitraum und Diagramm (bleibt).
- **Eine Übung hat eine Veränderung**, im Sheet und im Übungsdetail dieselbe (bleibt, D176, D186).
  Das Übungsdetail liegt über dem Sheet, und Zurück geht Schritt für Schritt (bleibt, D185).
- **«neu»:** kein Diagramm. Ein Satz sagt, wie viele Einheiten es gibt und ab wann ein Trend
  erscheint; darunter, was erfasst ist (bleibt, WP3 §9, mit den neuen Wörtern).
- **Nicht trainiert:** ein Satz, wann die Gruppe zuletzt trainiert wurde oder dass sie es noch nie
  wurde, und die eine Aktion «Training starten».
- **Zurück** schliesst jedes Sheet, mit der Geste, dem Kreuz, einem Tipp auf den Grund dahinter und
  Escape; die Adresse ändert sich dafür nicht, und ein Sheet mit Feldern verliert bei der
  Zurück-Geste nichts Getipptes (bleibt, D187, D200).

## §10 Training

- **Kopf** (Entwurf): zurück; «Push A · 2 von 6» mit einer Marke je Übung, erledigt und laufend in
  `--stage-accent`; «Beenden». Darunter der Name der Übung in 28 px, der Verteilungsbalken mit
  Legende und rechts der Ausschnitt des Körpers. **Keine andere Navigation** (Entwurf, K12).
- **Karte der Übung** (Entwurf): «Zuletzt: 80 × 8 · 80 × 7 · 80 × 7» und der Schalter kg / lb;
  darunter die Satzzeilen und «+ Satz».
- **Satzzeile**, 58 px, drei Zustände (Entwurf):

| Zustand | Fläche | Rahmen | Rechts |
|---|---|---|---|
| erledigt | `--surface-secondary` | keiner | neutrales Häkchen: Kreis 40 px in `--surface-input`, Haken in `--text-primary` |
| Rekord | `--state-up-surface` | 1 px `--state-up`, Hof von 4 px in `--state-up-ring` | «Rekord +1» in `--state-up-ink`, Kreis in `--state-up` mit dunklem Haken |
| aktiv | `--surface-elevated` | 1,5 px `--accent`, Hof von 4 px in `--accent-ring` | Bestätigen-Knopf: Kreis 44 px in `--accent` |

- **Vorausgefüllt** (Entwurf, K6): Die aktive Zeile zeigt die Werte vom letzten Mal; ein Tipp auf
  den Bestätigen-Knopf speichert sie. Ein Tipp auf einen Wert öffnet seine Eingabe.
- **Die drei Übungstypen** (Entwurf, K8: Gewicht, Körpergewicht mit Zusatzlast, Zeit). Die
  Schreibweise ist ein Vorschlag: Gewicht «80 kg × 8 Wdh.»; Körpergewicht «+5 kg × 5 Wdh.», die
  Zusatzlast immer mit Vorzeichen, mit dem Satz «Dein Körpergewicht (78,4 kg) zählt mit.»; Zeit
  «60 Sekunden». Eine Zeitübung hat keinen Schalter kg / lb.
- **Aufwärmsatz:** Die Satznummer ist der Schalter (bleibt, D173). Markiert steht dort «A» auf
  `--accent-tint`; Vorlesehilfen hören «Aufwärmsatz» (Vorschlag). Das ändert D173, wo die Nummer
  die Farbe einer gewählten Option trägt und das Wort «Aufwärmsatz» über der Zeile steht: Die
  Satzzeile hat mit 58 px keinen Platz für eine zweite Zeile, und der Entwurf zeigt keinen
  Aufwärmsatz. Der Hinweis unter den Sätzen steht, bis einmal ein Satz markiert wurde, und danach
  nie wieder (bleibt, D175).
- **Rekord** (Entwurf): Die Zeile wird grün, ihr Rahmen pulsiert einmal, und der Muskel im
  Ausschnitt leuchtet auf. Der Vermerk sagt, worum der beste Satz bisher übertroffen ist (K1):
  «Rekord +1» für eine Wiederholung bei derselben Last, «+2,5 kg» bei mehr Last, sonst «Rekord»
  (Frage 34; der Entwurf vergleicht mit dem letzten Mal).
- **Besser als das letzte Mal** (Nachtrag §1, Frage 34): Übertrifft ein Satz denselben Satz des
  letzten Mals, ohne Rekord zu sein, steht neben ihm ein leiser Vermerk, «+1» für mehr
  Wiederholungen oder «+2,5 kg» für mehr Last, in kleiner Schrift in `--state-up-ink`. Kein
  Effekt, kein Rahmen, keine Farbe der Zeile.
- **Als Nächstes** (Entwurf): die übrigen Übungen als eigenständige Zeilen mit Ziehgriff, Name,
  Punkten in den Muskelfarben und «3 × kg». Wischen nach links entfernt, unten erscheint
  «Rückgängig». Darunter «+ Übung hinzufügen».
- **Abschluss** (Entwurf): der Körper mit den heute trainierten Muskeln auf der Bühne, die Rekorde,
  der Stand der Woche und «Fertig». Wie sie stehen, ist ein Vorschlag: Dauer, Sätze und Rekorde als
  drei Kennzahlen; die Rekorde als Zeilen; ein neuer Meilenstein als Zeile in Violett; der Stand
  der Woche mit ihrem Balken und einem Satz. Nach einem freien
  Training steht darüber «Als Plan speichern» als zweite Stufe.

## §11 Bewegung

- **Tokens** (bleibt, D160): `--duration-fast` 130 ms, `--duration-base` 240 ms, `--duration-sheet`
  320 ms, `--duration-reveal` 900 ms, eine Kurve `--ease-standard`. Keine Dauer steht anderswo.
- **Der Körper** dreht fliessend, nach Zeit und nie nach Bildern (bleibt, D182; `MOTION`).
- **Sheets** fahren in `--duration-sheet` hoch (Entwurf).
- **Rekord** (Entwurf): Der Rahmen der Zeile pulsiert einmal über `--duration-reveal`, der Muskel
  im Ausschnitt leuchtet einmal auf. Kurz und einmalig, nie in einer Schleife.
- **Sortieren** (Entwurf): Die gezogene Zeile hebt sich leicht ab (grösserer Schatten, 2 %
  grösser), die anderen rücken in `--duration-base` nach.
- **Löschen** (Entwurf): Die Zeile gleitet in `--duration-base` weg, unten erscheint «Rückgängig».
- **Weniger Bewegung** (Entwurf): Wer das in iOS eingestellt hat, bekommt keine Animation. Der
  Körper läuft nicht aus, Ansichten springen, Sheets erscheinen ohne Fahrt, der Rekord pulsiert
  nicht; die grüne Zeile und das Wort bleiben.

## §12 Laden, leer, Fehler

- **Laden** (bleibt, D160): Ein Screen hält sein Layout. Wo Inhalt fehlt, steht eine ruhige Fläche
  in `--surface-secondary`, ohne Schimmer. Der Körper zeigt bis zum ersten Bild sein Standbild.
- **Leer** (Entwurf; bleibt, D163): ein Satz, was fehlt, und die eine Aktion, die es liefert. Home
  ohne Training: Körper in der Körperfarbe, die Kennzahlen zeigen einen Strich, die Karte sagt in
  einem Satz, dass nach dem ersten Training hier der Fortschritt steht. Pläne ohne Plan: «Noch kein
  Plan» und «Ersten Plan erstellen». Erfolge ohne Daten: wann die Streak beginnt.
- **Nichts gefunden** (Vorschlag; kein Mockup zeigt es): Findet die Übungssuche nichts, sagt ein
  Satz, wonach gesucht wurde, und darunter steht «Eigene Übung anlegen», mit dem Suchwort als
  Name.
- **Fehler** (bleibt): Ein Laden, das scheitert, sagt es und lässt sich wiederholen
  (`LoadFailure`); nie eine Ladefläche für etwas, das nicht kommt.

## §13 Barrierefreiheit

- Kontrast 4,5:1 für Text, auch den kleinsten; 3:1 für grosse Schrift und für Marken, die etwas
  allein tragen (bleibt). Die Rechnung für jede Paarung dieses Vertrags steht in
  `werkzeug/kontrast.py`. Die benannten Fälle unter 3:1 sind nie alleinige Träger: die Füllfarben
  Grün und Amber auf Hell, auch der Rahmen eines Rekords (§2.3); einzelne Muskelfarben auf Weiss
  und im Schimmer der Bühne (§2.4); die leere Marke eines Wochenbalkens, auf der Bühne unter 3:1 und
  auf Weiss 1,25:1 (der Stand steht als Zahl daneben, «2 / 4»); die Spur von Schalter und Segment
  (1,15:1 auf einer Zeile in der Karte; beim Schalter tragen die Lage des Knopfs und die Fläche in
  `--accent`, beim Segment das halbfette Wort in `--accent-ink`); der Rand des Umriss-Knopfs (1,64:1; seine Schrift trägt).
- Kein Text unter 11 px. Tippflächen 44 px (bleibt).
- **Farbe ist nie der einzige Träger** (bleibt): Jeder Zustand steht auch als Zahl mit Vorzeichen
  oder als Wort da, jede Muskelfarbe neben ihrem Namen (mit der Ausnahme aus §2.4), jede Marke
  einer Woche mit ihrer Legende oder, auf Home, mit der Zahl der Wochen (§6).
- **Jede Geste hat einen zweiten Weg** (Vorschlag, Annahme A13): Der Ziehgriff ist ein Knopf mit
  Namen («Bankdrücken verschieben»), der mit Tastatur und Vorlesehilfe nach oben und unten
  verschiebt; Entfernen gibt es auch als Aktion der Zeile für Vorlesehilfen. Sichtbare Pfeile gibt
  es nicht (Entwurf, K9).
- Der Weg für Vorlesehilfen führt über die Zeilen, nicht über den Körper (bleibt).
- Weniger Bewegung wird beachtet (§11). **Weniger Transparenz:** Durchscheinend sind das Dock
  (94 %) und das Glas der Bühne (`--stage-glass`). Das Dock wird dann deckend weiss, das Glas
  `--stage-glass-solid` (Vorschlag). Linien und leere Marken der Bühne (`--stage-line`,
  `--stage-track`) sind keine Flächen, hinter denen etwas liegt, und bleiben. Vergrössern der Seite
  wird nie gesperrt (bleibt).
- Kein seitliches Überlaufen bei 320, 360, 393 und 430 px (bleibt).

## §14 Wörter

Deutsch ist die Quelle; Englisch ist dagegen getippt (bleibt). Die englischen Wörter sind ein
Vorschlag.

| Deutsch | Englisch | Ersetzt |
|---|---|---|
| steigt | rising | Verbessert |
| hält | holding | Gehalten |
| fällt | falling | Zurückgegangen |
| neu | new | Zu wenig Vergleichsdaten |
| noch nicht trainiert, nicht trainiert | not trained yet, not trained | Noch nicht trainiert |
| verblasst | fading | neu |
| Leistungstrend | Performance trend | bleibt |
| Letzte 3 Einheiten gegen die 3 davor | Last 3 sessions against the 3 before | Bester Arbeitssatz · letzte 30 Tage |
| Einheit (ein Trainingstag einer Übung) | session | Übungstag |
| Diese Woche | This week | bleibt |
| Streak · Wochen in Folge | Streak · weeks in a row | neu |
| voll, gehalten, offen, Pause (eine Woche) | full, held, open, paused | neu |
| Volle Wochen | Full weeks | neu |
| Stärkster | Strongest | bleibt |
| Erfolge, Meilensteine | Achievements, Milestones | Rang |
| Rekord | Record | neu |
| Training starten, Training fortsetzen | Start workout, Continue workout | Training erfassen |
| Freies Training | Free workout | Freie Session |
| Als Nächstes | Up next | neu |
| Beenden, Fertig | Finish, Done | «Beenden» neu, «Fertig» bleibt |
| Stimmt das? · Korrigieren | Is that right? · Correct it | neu |
| Letzte 7 Tage | Last 7 days | neu; zum Nachtragen und Korrigieren (Frage 18, Nachtrag §1) |
| Aufwärmsatz | Warm-up set | bleibt |
| uneinheitlich | mixed | bleibt, wenn Dario es behält (Frage 33) |
| Arbeitsvolumen pro Woche · nicht gewertet | Work volume per week · not scored | bleibt |
| Rückgängig | Undo | bleibt |
| Wdh., Sekunden | reps, seconds | bleibt; «Sekunden» neu |

- Die Wörter «Einheit» für kg und lb und «Einheit» für einen Trainingstag stehen nie im selben
  Satz. Wo es zu verwechseln wäre, heisst die erste «Gewichtseinheit» (Vorschlag).
- Die Namen der zehn Gruppen sind die der App: «Rumpf», «Beinbeuger und Gesäss», «Unterarme»
  (Frage 22; der Entwurf schreibt «Core», «Hamstrings und Gesäss», «Unterarm»).
- **Kein technisches Wort in der Oberfläche**, mit der einen benannten Ausnahme der Messanzeige
  (bleibt, D181).
- Es fallen weg: Boss, Rang, Bereiche, Heute, Verlauf, Mind, Laufen, Rating, XP, Abkühlphase und
  jedes Wort, das nur dort stand.

## §15 Zwei Taps von Home

**Jede Funktion ist höchstens zwei Taps von Home entfernt. Kein Menü im Menü** (Entwurf, K12).
Gezählt wird bis zu dem Screen oder Sheet, in dem man die Funktion bedient; Schritte innerhalb
eines Ablaufs zählen nicht (Frage 19).

| Funktion | Weg | Taps |
|---|---|---|
| Körper drehen, Ansicht wechseln | auf Home | 0 bis 1 |
| Training mit Plan starten | «Training starten», dann der Plan | 2 |
| Freies Training starten | «Training starten», dann «Freies Training» | 2 |
| Training fortsetzen | «Training fortsetzen» | 1 |
| Muskel-Detail | Tipp auf den Muskel oder die Zeile | 1 |
| Alle Muskelgruppen | «Alle 10» | 1 |
| Übungsdetail | Muskel, dann die Übung | 2 |
| Pläne | «Pläne» | 1 |
| Plan bearbeiten, duplizieren, starten, neu anlegen | «Pläne», dann der Plan oder sein Knopf | 2 |
| Erfolge: Streak, Meilensteine, Rekorde | «Erfolge» | 1 |
| Einstellungen | das Symbol oben rechts | 1 |
| Wochenziel, Pause, Gewichtseinheit, Sprache, Messanzeige | Einstellungen, dann direkt in der Zeile | 2 |
| Körpergewicht, «Letzte 7 Tage», Backup, Daten der früheren Version sichern (nur mit alter Datenbank, Frage 13), Credits, Daten dieser App löschen (Frage 14) | Einstellungen, dann die Zeile | 2 |

**Orte und Adressen** (Vorschlag, Annahmen A14 und A16): Eine Adresse haben Home, Pläne, ein Plan,
Erfolge, Einstellungen und «Alle Muskelgruppen», damit Zurück Schritt für Schritt geht. Ein Sheet
und das Training sind keine Orte (bleibt, D185). Die App öffnet nach jedem Neuladen auf Home; eine
unbekannte oder alte Adresse führt nach Home.

Innerhalb eines Ablaufs, nicht gezählt: eine Übung suchen und hinzufügen (im Plan oder im
Training), eine eigene Übung anlegen, einen Satz eintragen, die Bestätigung einer zerstörenden
Aktion.

## §16 Was Tests durchsetzen

Jede Zeile nennt die Prüfung von heute, die bleibt oder umgebaut wird, oder eine neue. Welche
Prüfung von WP3 ihren Sinn verliert, steht in [`inventar.md`](inventar.md), Teil 3.

| Regel | Prüfung | Block |
|---|---|---|
| Kein Farbwert, keine Schriftgrösse, keine Ebene und keine Dauer ausserhalb von `tokens.css`, ausser §2.7 | `designRules.test.ts` (bleibt) | 1a |
| Die Tokens aus §2.6 und `[data-world]` kommen nicht mehr vor | `designRules.test.ts`, neue Suche | 1a, 1b, 2b |
| Keine Schrift unter 11 px, keine Grösse ausserhalb der Skala | `designRules.test.ts` | 1a |
| Jede Paarung aus §2 hält ihren Kontrast | `contrast.test.ts`, neu gegen den einen Satz Tokens | 1a |
| Jeder sichtbare Text hält 4,5:1 an den gerenderten Pixeln, bei 320, 360, 393 und 430 px | `design-system.mjs`, umgebaut auf die neuen Screens | 1a, dann je Block |
| Kein Screen ist breiter als sein Fenster; keine Tippfläche unter 44 px | Browser-Suite bei vier Breiten | 1a, dann je Block |
| Nichts Bedienbares und kein Text liegt unter dem Dock, wenn die Seite am Ende steht | neue Browser-Prüfung | 1a |
| Ohne WebGL zeigt Home die Ersatzdarstellung des Körpers, und «Training starten» bleibt tippbar | `gym-muscles.mjs`, umgebaut | 1a |
| `backdrop-filter` steht nirgends | `designRules.test.ts`, neue Suche | 1a |
| ~~Die Schrift lädt aus dem Paket und ohne Netz~~ | entfällt: die Systemschrift (Frage 8, Nachtrag §1) | – |
| Jede Funktion aus §15 ist in höchstens zwei Taps erreicht | neue Browser-Prüfung, die die Tabelle abläuft | 1a, 5 |
| Zustand folgt der gezeigten Zahl; Band, Mindestdaten, Verblassen, Pause | `muscleState.test.ts`, umgebaut | 2a |
| Körper, Zeile, Sheet und Home zeigen dieselbe Zahl und denselben Zustand | `muscle-sheet.mjs`, umgebaut | 2b |
| Die Muskelfarbe steht nie am Körper; der Körper trägt nur die drei Zustandsfarben und die Körperfarbe | `farbregeln.mjs`, dazu `body.mjs`, das die gezeichneten Farben zurückliest | 2b |
| Eine Linie endet bei ihrer Zahl | `muscle-sheet.mjs`, `exerciseDetailChart.test.tsx` | 2b |
| Nichts Wertendes liest das Arbeitsvolumen | `volumeUnscored.test.ts`, mit der neuen Ordnerliste | 1b |
| Ein Tipp dreht nie; ein Bild ohne Änderung zeichnet nichts; kein Weichzeichner über dem Körper | `body.mjs`, `gym-muscles.mjs` | 1a, 2b |
| «Training starten» ist tippbar, bevor der Körper geladen ist | neue Browser-Prüfung mit verzögertem Modell | 1a |
| Ein in lb eingegebener Wert erscheint unverändert wieder | neuer Test der Speicherung | 3a |
| Die Rückfrage erscheint über der Schwelle und speichert vorher nichts | neuer Test, Browser-Prüfung | 3b |
| Ein Rekord färbt die Zeile; ohne Bewegung pulsiert nichts | Browser-Prüfung, `access`-Prüfung | 3b |
| Ziehen sortiert, Wischen entfernt mit «Rückgängig», beides auch ohne Geste | Browser-Prüfung | 4 |
| Das Suchfeld behält den Fokus (K9) | `sheet.test.tsx`, Browser-Prüfung (bleibt) | 4 |
| «bauch», «ziehen», «maschine», «eigengewicht» finden ihre Übungen | `search.test.ts` (bleibt) | 4 |
| Streak, gehalten, voll, die Woche mit Pause | neue Tests im Kern | 2a |
| Ein Meilenstein verschwindet mit seinem Satz; er steht in keinem Store | neue Tests im Kern | 5 |
| Weniger Bewegung, weniger Transparenz, Vergrössern nie gesperrt | `access`-Prüfung, umgebaut | 6 |
| Deutsch und Englisch haben dieselben Schlüssel und Platzhalter; Minuszeichen und Leerzeichen | `catalogue.test.ts`, `typography.test.ts` (bleiben) | je Block |

## §17 Zuordnung zu den Blöcken

Die Blöcke sind die aus [`plan.md`](plan.md).

| Block | Paragrafen |
|---|---|
| 1a Hülle, Gestaltung, randlos | §1, §2 ohne den Körper, §3, §4, §5 für Dock und Knöpfe, §8 für die Bühne als Fläche und die Statusleiste, §12, §13, §15, §16 |
| 1b Rückbau, Datenweg, Onboarding | §2.6 ohne die Tokens, die Körper, Zeilen und Muskel-Sheet lesen; §5 für die Reihe aus sieben und den wartenden Knopf; §12 und §14 für das Onboarding |
| 2a Kern | §7 als Regel: die eine Stelle, das Band, das Verblassen |
| 2b Körper, Home, Muskel-Detail | §2.3, §2.4, der Rest von §2.6, §6, §7, §8, §9 |
| 3a Trainings-Screen | §5, §10: Kopf, Karte der Übung, Satzzeilen, Vorausfüllen, die drei Übungstypen, Aufwärmsatz, «Als Nächstes» |
| 3b Rekord, Rückfrage, Abschluss | §5 für die Rückfrage, §10: Rekord und Abschluss, §8 für das Aufleuchten, §11 |
| 4 Pläne, Katalog, Suche | §5 für Filter, Feld und Ziehgriff, §9 für die Sheets, §11 für Sortieren und Löschen, §12 für «nichts gefunden», §13 für den zweiten Weg |
| 5 Meilensteine, Erfolge, Pause, Nachtragen, Einstellungen | §5 für Schalter und Zeilen, §6 für die Marken, §14, §15 |
| 6 Härtung | §13 auf dem Gerät, §16 als Ganzes |

## Anhang

**Abweichungen von den drei freigegebenen Entwürfen.** Jede ist ein Vorschlag und fällt weg, wenn
Dario sie nicht will.

| Entwurf | Vertrag | Warum |
|---|---|---|
| Grün `#16B36B`, `#0B7A48`, `#DDF4E7`; Violett der Schrift `#4340C9`; Text `#17181C`, `#5E5F6B` | die Tokens der App: `#00b85b`, `#00734a`, `#dcf5e8`; `#5654e5`; `#1c1c1e`, `#5e5e68` | `design.md`, Abschnitt 3: Gibt es ein Token, gilt das Token |
| «fällt» auf Hell `#A05E00` | `#965800` | `#A05E00` erreicht auf der vorgeschlagenen Chip-Fläche `#fbefd6` nur 4,497:1; überall, wo der Entwurf ihn setzt, hält er |
| Beschriftungen in 10 px; daneben 12, 14, 16, 24 px | die Skala aus §3, nichts unter 11 px | D160; eine Skala statt zwölf Grössen |
| Zahlen mit Punkt («+4.2 %») | mit Komma im Deutschen («+4,2 %») | de-CH |
| weisses Häkchen auf Grün | dunkles Häkchen | 2,62:1 gegen 6,49:1 |
| Zurück-Knopf im Muskel-Detail weichgezeichnet | deckend, `--stage-glass-solid` | D146, D185; so steht es in `design.md`, Abschnitt 5 |
| Dock in 90 % Weiss mit Weichzeichner und feinem Rand | 94 % ohne Weichzeichner und ohne Rand | kein `backdrop-filter` im Produkt (§2.5, §5) |
| Sparklines auf Home je auf ihre eigene Höhe gezeichnet | eine Skala von −8 % bis +8 % für alle Zeilen | D163, D180: Eine kleine Veränderung sieht klein aus, und dieselbe Gruppe sieht auf Home aus wie in «Alle Muskelgruppen» |
| Spur des Schalters kg / lb `#F3F2EF` | `--surface-input` | auf der weissen Karte braucht die Spur mehr Abstand (§2.2) |
| Greifer `rgba(20, 21, 42, 0.22)` | `--sheet-grabber` | Gibt es ein Token, gilt das Token; ein Greifer ist ein Bedienelement (D185) |
| Bühne unten 40 px auf Home, 36 im Training; Karte der Übung 30 px | 36 px und 26 px überall | je der untere Wert aus `design.md`, Abschnitt 5: eine Rundung je Art |
| Sheet des Muskel-Details ab rund 236 px | zwei Drittel der Höhe | das Token von D185 |
| «Core», «Hamstrings und Gesäss», «Unterarm» | «Rumpf», «Beinbeuger und Gesäss», «Unterarme» | die Namen der App (Frage 22) |
| Rand der Skala «+6 %» | 8 %, in Schritten von 4 % | D180: Körper und Linien sprechen auf einer Skala |

**Mockups** (`mockups/`): zwölf Seiten mit ihren Zuständen, je in 393, 430 und 320 px, dazu die
Seite zu O5. Die Körperbilder kommen aus dem Modell der App, mit dem Licht des Viewers und ohne
Tonabbildung. Der Schimmer ist dort ein weichgezeichnetes zweites Bild; in der App entsteht er in
der Szene (§8).

**Nur im Browser der Session geprüft, nicht auf einem iPhone:** alles in diesem Vertrag. Die
Mockups sind in Chromium gerendert und dort auf Überlaufen, Schriftgrösse, abgeschnittenen und
verdeckten Text und Tippflächen geprüft; die Kontraste sind gerechnet. Auf dem Gerät bleibt zu prüfen: die Bühne hinter
der Kamera-Insel und die weisse Schrift der Statusleiste, das Dock über dem Home-Balken, der
Schimmer am Körper und die Bildrate, das Ziehen und Wischen mit dem Finger. (DM Sans in Safari
entfällt mit Frage 8.)

**Beantwortet am STOP 0** (D205): die Fragen in [`offene-punkte.md`](offene-punkte.md), nach den
Empfehlungen, mit den Ausnahmen des Nachtrags. Die Paragrafen, die an einer Frage hingen, nennen
sie weiter.
