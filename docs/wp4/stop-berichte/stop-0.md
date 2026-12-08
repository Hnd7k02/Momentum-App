# WP4 – STOP 0

Stand: 8. Dezember 2026, nach der Gegenprüfung. Block 0 nach
`prompts/prompt-wp4-gym-rework.md`: Bestandsaufnahme, Vertrag, fehlende Screens. Kein
Produktivcode. Nichts hier ist entschieden, bis Dario antwortet.

## 1. Was gebaut ist

1. **Inventar** ([`inventar.md`](../inventar.md)): für K1 bis K14, was steht, was teilweise steht
   und was fehlt, mit Entscheid und Stelle im Code; jede Datei unter `src/` gelesen und je Bereich
   gezählt, was fällt, bleibt oder sich ändert (Dateien und Zeilen), mit einer Reihenfolge für den
   Rückbau; jede Prüfung von heute mit dem, was an ihre Stelle tritt.
2. **Datenweg** ([`datenweg.md`](../datenweg.md)): drei Wege im Vergleich, mit Empfehlung.
3. **Vertrag** ([`vertrag.md`](../vertrag.md)) als Vorschlag: drei Farbrollen, ein Satz Tokens,
   Schrift, Form, Bedienelemente, Diagramme, die fünf Muskelzustände, Bühne, Training, Wörter, und
   was Tests durchsetzen. Die Kontraste sind gerechnet (`werkzeug/kontrast.py`).
4. **Zwölf Mockups** ([`mockups/README.md`](../mockups/README.md)) mit ihren Zuständen, je in 393,
   430 und 320 px, dazu die Muskelfarben (O5) als Bild. Die Körper kommen aus dem Modell der App.
5. **34 Fragen, 14 Annahmen** ([`offene-punkte.md`](../offene-punkte.md)), O9 an Prüfdaten
   gerechnet, und der **Plan** ([`plan.md`](../plan.md)) in neun Sessions statt sechs.

Was der Umbau kostet, in drei Zahlen: Von 232 Quelldateien fallen 88, 85 ändern sich, 59 bleiben.
Gut ein Drittel des Quelltexts und knapp die Hälfte der Tests gehen. Von 44 Browser-Suites bleiben
4, 23 werden neu geschrieben, 17 verlieren ihren Gegenstand.

## 2. Wo man es sieht

Einen Vorschau-Build gibt es in Block 0 nicht. An seiner Stelle steht eine Seite mit allen zwölf
Screens und ihren 28 Zuständen bei 393 px, zum seitlichen Blättern, am Ende die Muskelfarben:
<https://claude.ai/artifact/6EvDLS7CUyuszfELoUcRiq>. Sie ist privat, nur für Dario sichtbar, zeigt
den Stand nach der Gegenprüfung und Entwürfe mit Beispielwerten, keine App.

Dieselben Bilder im Repo:

- alle Screens bei 393 px auf einer Seite: `docs/wp4/mockups/README.md`
- jedes Bild einzeln, auch bei 430 und 320 px: `docs/wp4/mockups/bilder/`
- die Muskelfarben: `docs/wp4/mockups/bilder/o5-muskelfarben.webp`
- die Trendregeln im Vergleich: `docs/wp4/bilder/o9-trendregel.svg`
- die Zustände am Körper und das Verblassen: `docs/wp4/mockups/img/`

Die Seiten selbst (`docs/wp4/mockups/*.html`) lassen sich im Browser öffnen; ein Zustand steht
hinter `#` in der Adresse.

## 3. Was geprüft ist und wie

| Was | Wie | Ergebnis |
|---|---|---|
| Am Code ist nichts geändert | `git diff f42823f` ausserhalb von `docs/wp4/` | nur eine Notiz in `HANDOVER.md`; unter `src/`, `scripts/`, `tools/` und `public/` nichts |
| Ausgangsstand der Tests | `tsc -b` und `npm run test` am 7.12.2026 | beide enden mit 0; 150 gelaufene Testdateien (149 unter `src/`, 3 unter `tools/`, 2 übersprungen), 2546 Tests |
| Die Mockups | in Chromium gerendert bei 320, 393 und 430 px (`mockups/werkzeug/screenshots.mjs`); gemessen: Überlaufen, abgeschnittener Text, Text unter 11 px, Tippflächen unter 44 px, und neu verdeckter Text und Text, den ein Rand abschneidet, nachdem jede scrollende Fläche an ihrem Ende steht | 28 Seitenzustände in drei Breiten, alle ohne Befund. Vor der neuen Messung waren es 14 Befunde: Text unter Dock, Fuss oder Fussleiste bei 320 px, Listen, die nicht scrollten |
| Kontraste des Vertrags | gerechnet nach WCAG aus den Farbwerten (`werkzeug/kontrast.py`) | jede Paarung, die der Vertrag für Text vorsieht, hält 4,5:1 |
| Muskelfarben (O5) | Farbabstand ΔE 2000 gerechnet (`werkzeug/o5-farbabstand.py`) | Tabelle in Frage 5 |
| Trendregel (O9) | an zwei Prüfdateien des Repos gerechnet; die bestehende Regel über die Funktionen der App (`werkzeug/o9-trendregel.ts`) | Tabellen in Frage 9 |
| Das Inventar | zwölf Leseläufe über den ganzen Code | Teil 1 bis 3 von `inventar.md` |
| Gegenprüfung | neun Leseläufe, je mit dem Auftrag, ein Dokument zu widerlegen: Inventar Teil 1, Teil 2, Teil 3, Datenweg, offene Punkte, Vertrag, Plan, Mockups, Querbezüge; jeder Befund mit Stelle im Code oder in der Quelle | 203 Befunde: 9 hoch, 98 mittel, 96 tief. Jeden habe ich an der Quelle nachgelesen; wo er stimmte, ist das Dokument korrigiert, und zwei neue Fragen sind daraus entstanden (33, 34). Was sich am meisten geändert hat, steht unter der Tabelle |

Was die Gegenprüfung am meisten geändert hat:

- **Datenweg:** Die Abweichung von K14 ist jetzt offen benannt (Frage 13). Wer die App neu zum
  Home-Bildschirm hinzufügt, verliert auf iOS auch die alte Datenbank; das steht jetzt dort, mit
  dem Weg, sie vorher zu sichern. Die neue App erkennt die alte Datenbank, ohne sie anzulegen, und
  ohne Angabe heisst ihre eigene `momentum-gym`, nie `momentum`. Nachtragen reicht nicht vor den
  Tag der Einrichtung (A10 umgedreht).
- **Vertrag:** Linien, Flächen und Balken haben die Werte der Entwürfe; jede Abweichung steht im
  Anhang (14); neue Werte sind als Token benannt; die Tabelle nennt jeden Abschnitt des Vertrags von
  WP3, den sie ersetzt.
- **Mockups:** Namen, Geräte, Gruppen und die 15 Treffer für «bauch» stehen wie im Katalog; die
  Rekorde vergleichen wie K1; Wochenziel als sieben runde Marken; Home mit laufender Pause;
  Satznummern und Ziehgriffe als Knöpfe von 44 px.
- **Plan:** Voraussetzungen je Block, die vorgezogenen Teile und die Datenbanken der Vorschau je
  Block.

**Nur im Browser der Session geprüft, nicht auf einem iPhone: alles.** Die Mockups sind Seiten
mit Beispielwerten, kein Stück der App. Kein Kontrast ist an gerenderten Pixeln gemessen, nur
gerechnet. `npm run verify` ist nicht gelaufen, weil kein Code geändert ist. Auf dem Gerät offen
bleiben: die Bühne hinter der Kamera-Insel, die Schrift der Statusleiste, das Dock über dem
Home-Balken, DM Sans in Safari, Schimmer und Bildrate am Körper, Ziehen und Wischen.

## 4. Abweichungen

Alles Vorschläge. Jede fällt weg, wenn du sie nicht willst.

**Von den drei freigegebenen Entwürfen** (alle 14 im Anhang des Vertrags):

| Entwurf | Vorschlag | Grund |
|---|---|---|
| Grün `#16B36B`, Violett der Schrift `#4340C9`, Text `#17181C` | die Werte der App: `#00b85b`, `#5654e5`, `#1c1c1e` | `design.md`, Abschnitt 3: Gibt es ein Token, gilt das Token |
| «fällt» auf Hell `#A05E00` | `#965800` | 4,50:1 auf der eigenen Fläche hat keinen Spielraum |
| Beschriftungen in 10 px; 12, 14, 16, 24 px | die Skala 40, 28, 22, 17, 15, 13, 11; nichts unter 11 px | eine Skala statt zwölf Grössen (Frage 24) |
| «+4.2 %» | «+4,2 %» | de-CH |
| weisses Häkchen auf Grün | dunkles | 2,62:1 gegen 6,49:1 |
| Zurück-Knopf im Muskel-Detail weichgezeichnet | deckend (`--stage-glass-solid`) | über dem Körper wird nichts weichgezeichnet (D146, D185); so steht es schon in `design.md` |
| Dock in 90 % Weiss mit Weichzeichner und Rand | 94 % Weiss, ohne Weichzeichner und Rand | kein `backdrop-filter` im Produkt |
| jede Sparkline auf ihrer eigenen Höhe | eine Skala von −8 % bis +8 % für alle | eine kleine Änderung sieht klein aus (D163, D180) |
| Sheet des Muskel-Details ab rund 236 px | zwei Drittel der Höhe | das Mass von D185 |
| Rundungen 40 und 36 px an der Bühne, 30 px an der Karte | 36 und 26 px überall | eine Rundung je Art |
| Spur des Schalters kg / lb und der Greifer in eigenen Werten | `--surface-input`, `--sheet-grabber` | Gibt es ein Token, gilt das Token |
| «Core», «Hamstrings und Gesäss», «Unterarm» | «Rumpf», «Beinbeuger und Gesäss», «Unterarme» | die Wörter der App (Frage 22) |
| Rand der Skala +6 % | 8 %, in Schritten von 4 | Körper und Linien auf einer Skala (D180) |
| «Rekord +1» gegen den gleichen Satz des letzten Mals | gegen den besten Satz bisher | K1 (Frage 34) |

**Vom Konzept:**

| Konzept | Vorschlag | Grund |
|---|---|---|
| O4: 60/25/15 | 60/20/20 | Mit der Schwelle 20 zählte der zweite Nebenmuskel sonst nie (Frage 4) |
| K3: Trend aus dem Mittel der letzten drei Einheiten gegen das Mittel der drei davor | der mittlere der drei Werte (Median) statt ihres Mittels | Ein einzelner leichter Tag verschiebt das Mittel: an den Prüfdaten +13,1 % statt +8,2 % (Frage 9b) |
| K1: Aufwärmsätze zählen nicht | für die Meilensteine zählen sie | Bewegt ist bewegt; für Kennzahl, Trend und Rekord gilt K1 weiter (Frage 1a) |
| O3: das 1,5-Fache des Rekords | das 1,5-Fache der höchsten Last; ohne früheren Satz ab 200 kg; bei Zeit das Doppelte | Der Rekord ist ein Satz-Score, die Frage aber gilt einer Last (Frage 3) |
| K14 und O6: alte Daten bleiben im Backup-Export | eigene Datenbank; das Backup der neuen App trägt nur ihre Daten; eine eigene Zeile sichert die alten als Datei, die nur die bisherige App lesen kann | Ein Backup mit beidem bräuchte das alte Format in der neuen App für immer (Fragen 6 und 13) |
| K11: bis sieben Tage zurück nachtragen | ab dem Tag der Einrichtung | Vor dem ersten Snapshot gibt es keinen Tag, in den man schreiben kann (A10) |
| O11: Farbstärke wie vorgeschlagen | dazu 11a (ab der Schwelle des Bands) und 11b («fällt» in einer Stärke) | Der Vorschlag lässt beides offen (Frage 11) |
| K8: drei Typen | drei Typen, und «Hilfsgewicht» bleibt, was es ist | zwei Einträge im Katalog tragen es (Frage 16) |
| «Frontheben fehlt» | steht schon im Katalog | `core/gym/catalogue.ts:155`; es fehlt der Muscle-Up |
| O5: Schultern, Quadrizeps, Bizeps | Schultern, Bizeps und Rumpf ändern, der Quadrizeps bleibt | gemessen: Der Quadrizeps ist schon klar getrennt, der Rumpf liegt mit 8,8 zum Amber ebenfalls unter 10, die Schultern mit 5,2 (Frage 5) |
| «Kopf» in den Einstellungen | keine Zeile | im Code gibt es keine Kopf-Varianten (Frage 21) |

**Von Entscheiden, die heute gelten** (sie gelten erst, wenn du den Vertrag und die Fragen
annimmst; die D-Nummern schreibt Block 1a):

| Heute | Vorschlag | Wo |
|---|---|---|
| D116: Eine Pause deutet keinen gelebten Tag um | rückwirkend bis zum Montag der Vorwoche | Frage 10a |
| D180: Band einseitig, −2 % bis +1 %, ganze Prozent | Band auf der gezeigten Zahl mit einer Dezimalstelle, «steigt» ab +2,1 %, «fällt» ab −2,1 % | Frage 9c, A1 |
| D167, D179: Farbstärke ab 2,5 %, aus Weiss | ab der Schwelle des Bands, aus der Körperfarbe | Frage 11, Vertrag §7, §8 |
| D127: die Startwoche ist keine Angabe | Sie ist nie ein Bruch und zählt, wenn sie gehalten oder voll ist | A9 |
| D173: der Aufwärmsatz in der Farbe einer Wahl, das Wort über der Zeile | «A» an der Stelle der Nummer | Vertrag §10 |
| D182: ein gehaltener Körper zeichnet ein Bild je Änderung | für das Aufleuchten bei einem Rekord freigegeben, danach wieder gehalten | Vertrag §8 |
| D146: Glas nur auf hellen Karten, Knöpfe auf der Bühne deckend | Glas auf der Bühne als fester Verlauf | Vertrag §2.5 |
| D185: nur das Muskel-Sheet hat eine feste Höhe | dazu die Übungssuche | Vertrag §9 |
| «Farbe ist nie der einzige Träger» (`CLAUDE.md`) | eine benannte Ausnahme: die Punkte ohne Namen in «Als Nächstes», im Plan-Editor, in der Planwahl und im Nachtragen | Vertrag §2.4 |
| D163: nur das Wochenziel ist eine Reihe aus sieben | dazu die sieben Tage im Nachtragen | Vertrag §5 |
| D148, D163, D202: Statusleiste in der Farbe des Grunds | Die Bühne läuft hinter die Statusleiste | K13, Vertrag §8 |
| Eine Kennzahl wechselt als Ära (D150, D172) | K1 ist keine Ära, sondern die erste Kennzahl der neuen Datenbank | `plan.md`, Block 2a |
| `preview.ts`: Vorschau ist, was nicht `momentum` heisst | eine eigene Angabe des Builds und eine Datenbank je Block der Vorschau | `datenweg.md`, `plan.md` |

**Vom Auftrag:**

| Auftrag | Vorschlag | Grund |
|---|---|---|
| sechs Blöcke | neun Sessions: 1a, 1b, 2a, 2b, 3a, 3b, 4, 5, 6 | die Blöcke 1, 2 und 3 sind je zu gross für eine Session (Frage 27) |
| Datenweg ohne Block; Onboarding in Block 5 | beides in 1b | Ohne Mind kann das Onboarding von heute nicht bleiben, und jeder Block dazwischen trüge sonst die alten Daten |
| Streak in Block 5 | ihr Kern in 2a | Home zeigt sie in Block 2 |
| der Workflow der Prüfungen in Block 6 | `verify-wp4.yml` ab 1a | Auf `claude/momentum-wp4` läuft sonst bis zum Schluss nichts |
| «Zurücksetzen» in Block 6 | «Daten dieser App löschen» in Block 5, mit den Einstellungen | gehört zu den Zeilen, die Block 5 baut (Frage 14) |
| die Screens aus `design.md`, Abschnitt 8 | dazu zwei weitere: 11 (die drei Satzarten und die Rückfrage) und 12 (Nachtragen) | K6, K8 und K11 wären sonst nirgends gezeichnet |
| Code-Kommentare englisch | Die Werkzeuge und Mockups unter `docs/wp4/` sind deutsch kommentiert, wie die Dokumente, zu denen sie gehören | Sie sind Teil der deutschen WP4-Dokumente, kein Produktcode; Produktcode bleibt englisch |
| Push nur auf `claude/momentum-wp4` | derselbe Stand liegt auch auf `claude/epic-meitner-t4r8m3` | Die Umgebung dieser Session gibt diesen Branch vor; beide zeigen auf denselben Commit |

## 5. Fragen

Antworte mit den Nummern. «Alle Empfehlungen» genügt, wo du einverstanden bist. Die Begründung
jeder Frage steht in [`offene-punkte.md`](../offene-punkte.md) unter derselben Nummer.

**O1 bis O11**

1. **Meilensteine (O1).** Empfehlung: die Liste aus dem Konzept, 46 Marken. Eine Marke gilt ab
   einer Wiederholung bei dieser Last, in Kilogramm, auch in einem Aufwärmsatz; Klimmzüge, Dips
   und Muscle-Up ohne Hilfsgewicht; relativ zum Körpergewicht nur mit Gewichtseintrag; jede Marke
   zählt nur die Übung, die sie nennt.
2. **Mindestdaten für einen Trend (O2).** Empfehlung: wie vorgeschlagen, 2 gegen 2 ab vier
   Einheiten, 3 gegen 3 ab sechs. Darunter heisst die Gruppe «neu».
3. **Plausibilitätsfrage (O3).** Empfehlung: ab dem 1,5-Fachen der höchsten je erfassten Last der
   Übung; ohne früheren Satz ab 200 kg; bei Zeit ab dem Doppelten.
4. **Eigene Übungen (O4).** Empfehlung: 100, 70/30, 60/20/20; ein Hauptmuskel, höchstens zwei
   Nebenmuskeln.
5. **Muskelfarben (O5).** Empfehlung: Schultern `#e07606`, Bizeps `#a443c2`, Rumpf `#a89f1c`; der
   Quadrizeps bleibt. Bild: `mockups/bilder/o5-muskelfarben.webp`.
6. **Bestehende Daten (O6).** Empfehlung: eine eigene Datenbank für die neue App. Die alte wird
   nie angefasst und nie gelöscht. Jede Installation startet nach dem Update im Onboarding.
   **Trainings aus der bisherigen App erscheinen in der neuen nicht.** Wer die App auf dem iPhone
   neu zum Home-Bildschirm hinzufügt, verliert auch die alte Datenbank; vorher sichern (Frage 13).
7. **Obergrenze der Pläne (O7).** Empfehlung: Sie fällt weg.
8. **Schrift (O8).** Empfehlung: DM Sans, mitgeliefert. Sie hat keine Ziffern fester Breite;
   Zahlen in einer Spalte stehen rechtsbündig, das Komma nicht immer exakt untereinander.
9. **Trendregel (O9).** Empfehlung: die neue Regel von K3, mit dem Median statt des Durchschnitts,
   und dem Band auf der gezeigten Zahl («steigt» ab +2,1 %, «fällt» ab −2,1 %).
10. **Pause rückwirkend (O10).** Empfehlung: ja, bis zum Montag der Vorwoche; keine Obergrenze,
    Home sagt, seit wann sie läuft.
11. **Farbstärke am Körper (O11).** Empfehlung: wie vorgeschlagen. «Steigt» wächst von der
    Schwelle des Bands bis +8 %, «hält» und «neu» hellgrün, «fällt» Amber in einer Stärke.

**Aus der Bestandsaufnahme**

12. **Alte Backups.** Empfehlung: Die neue App lehnt sie mit einem Satz ab und ändert nichts.
13. **Alte Daten sichern.** Empfehlung: die Zeile «Daten der früheren Version sichern», nur auf
    Geräten mit alter Datenbank; sie schreibt die Datei, die die bisherige App bei ihrem letzten
    Öffnen geschrieben hätte, und lesen kann sie nur die bisherige App. Das weicht vom Vorschlag in
    K14 ab: Das Backup der neuen App trägt die alten Daten nicht.
14. **«Daten dieser App löschen».** Empfehlung: ja, als letzte Zeile der Einstellungen, in zwei
    Schritten, mit dem Angebot, vorher zu sichern; gelöscht wird nur die neue Datenbank.
15. **Einheit pro Übung.** Empfehlung: Der Satz merkt sich die Einheit, in der er eingegeben
    wurde; die Einheit einer Übung ist die ihres letzten Satzes. lb mit bis zu zwei Dezimalstellen.
16. **Zeit-Übungen.** Empfehlung: Plank und die anderen Halteübungen werden Zeit-Übungen (die
    Liste kommt in Block 3a); «Hilfsgewicht» bleibt.
17. **«Zur Gruppe gehören».** Empfehlung: eine Regel für alles, ab einem Anteil von 20.
18. **Vergangene Trainings.** Empfehlung: in WP4 keine Liste; die letzten sieben Tage über
    «Training nachtragen», Älteres im Detail der Übung.
19. **Zwei-Tap-Regel.** Empfehlung: Sie zählt bis zum Screen oder Sheet, in dem man die Funktion
    bedient (Vertrag §15).
20. **Schreibweise eines Satzes.** Empfehlung: Last zuerst, «80 kg × 8».
21. **«Kopf» in den Einstellungen.** Empfehlung: keine Zeile in WP4.
22. **Namen der Gruppen.** Empfehlung: die Wörter der App («Rumpf», «Beinbeuger und Gesäss»,
    «Unterarme»).
23. **Eigene Übung ändern oder löschen.** Empfehlung: bleibt in WP4, wie es ist (geht nicht).
24. **Schriftgrössen.** Empfehlung: die Skala 40, 28, 22, 17, 15, 13, 11; kein Text unter 11 px.
25. **Die zwölf Mockups.** Empfehlung: abnehmen, mit den Antworten auf die übrigen Fragen (5 ändert
    die Farben, 30 die Auswahl in 05). Nenn die Nummer des Screens, wo nicht.
26. **«Backup-Schutz»** (aus D202). Empfehlung: nicht in WP4, ausser du sagst, was er sein soll.
27. **Der Plan.** Neun Sessions statt sechs; Datenweg und Onboarding in Block 1, der Kern der
    Streak in Block 2, der Workflow der Prüfungen ab 1a. Empfehlung: ja.
28. **Der Vertrag.** Empfehlung: annehmen. Nenn den Paragrafen, wo du etwas anders willst.
29. **Der Satz unter dem Namen der App.** Empfehlung: «Dein Körper zeigt, wo du stehst.» statt
    «Sieh, wohin dein Leben steuert.»
30. **Mehrere Übungen auf einmal hinzufügen** (zeigt Mockup 05, nennt das Konzept nicht).
    Empfehlung: ja, antippen setzt einen Haken, ein Knopf fügt alle hinzu.
31. **Oben auf Pläne, Erfolge und Einstellungen.** Empfehlung: die dunkle Bühne wie auf Home, damit
    die weisse Uhr lesbar bleibt.
32. **Wann ein Plan gespeichert wird.** Empfehlung: jede Änderung sofort, Löschen mit
    «Rückgängig»; heute gibt es einen Knopf «Speichern».
33. **«uneinheitlich».** Empfehlung: Das Wort bleibt im Muskel-Detail neben dem Chip, mit derselben
    Schwelle wie heute (mehr als zehn Punkte zwischen den Übungen einer Gruppe), und färbt nichts.
34. **Womit ein Rekord vergleicht.** Empfehlung: wie K1 mit dem besten Satz bisher, nicht mit dem
    letzten Mal wie im Entwurf. Der Vermerk sagt, worum: «Rekord +1» bei derselben Last, «+2,5 kg»
    bei mehr Last, sonst «Rekord».

Dazu 14 Annahmen (A1 bis A16 ohne A2 und A12, die Fragen wurden; `offene-punkte.md`, Teil C).
Sie gelten, wenn du nichts dazu sagst. Die vier, die man am ehesten anders erwartet:
Prozentzahlen mit einer Dezimalstelle (A1), ein Training pro Tag (A3), kein Nachtragen vor dem Tag
der Einrichtung (A10), und die App öffnet nach jedem Neuladen auf Home (A14).

## 6. Was der nächste Block braucht

Der nächste Block ist **1a: neue Hülle, eine Gestaltung, randlos** (`plan.md`).

- **Deine Antworten**, mindestens auf die Fragen 5, 6, 8, 19, 24, 27 und 28. Ohne sie beginnt 1a
  nicht. Die übrigen braucht erst der Block, der sie baut (`plan.md`, Abschnitt 4).
- **Eine frische Session** auf `claude/momentum-wp4` mit der ersten Nachricht:
  «Lies `docs/wp4/prompts/prompt-wp4-gym-rework.md`, `docs/wp4/plan.md` und
  `docs/wp4/stop-berichte/stop-0.md` und führe Block 1a aus.» Darunter deine Antworten.
- **Das Repo `Hnd7k02/Momentum-preview` in dieser Session**, für den Vorschau-Build. Es besteht
  und ist aus dieser Session beschreibbar; die Session von 1a muss es angehängt bekommen.
- Für später (Block 2b, Bildrate): Modell und iOS stehen in `HANDOVER.md` (15 Pro, iOS 26.3.1);
  sag nur, ob sich die iOS-Version geändert hat.

Zwei Dinge solltest du wissen, bevor 1a beginnt:

- **Auf `claude/momentum-wp4` läuft kein Workflow.** `verify-wp3.yml` nennt nur den Branch von
  WP3. Block 1a legt `verify-wp4.yml` an.
- **Die Vorschau bekommt je Block eine eigene Datenbank** (`momentum-gym-preview-1a` und
  folgende), damit sie auf deinem iPhone weder die Daten der WP3-Vorschau noch die der live App
  berührt.
