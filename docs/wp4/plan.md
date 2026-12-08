# WP4 – Plan der Blöcke 1 bis 6

Stand: 7. Dezember 2026, Block 0. Ein Vorschlag: Er bestätigt die Blöcke des Auftrags
(`prompts/prompt-wp4-gym-rework.md`, Abschnitt 5) und korrigiert sie dort, wo das Inventar
([`inventar.md`](inventar.md)) es verlangt. Dario nimmt ihn mit Frage 27 an oder ändert ihn.

## 1. Was das Inventar am Plan ändert

| Befund | Folge für den Plan |
|---|---|
| Der Rückbau ist gross: Im Kern fallen 30 von 47 Dateien (62 % der Zeilen), in den Screens 33 von 80, in der Speicherung 19 von 38. Von den 44 Browser-Suites verlieren 17 ihren Gegenstand, 23 werden neu geschrieben, und 40 richten ihr Gerät über das Onboarding von heute ein. Und er hat eine Reihenfolge: Die neuen Wirte (Home, Pläne, Einstellungen) müssen stehen, bevor die alten Screens fallen. | **Block 1 wird zwei Sessions:** zuerst die neue Hülle, dann der Rückbau. |
| Der Datenweg (O6) hat im Auftrag keinen Block. Mit der Empfehlung (eigene Datenbank) kennt die neue App nur eine Kennzahl und ein Nachtrag-Fenster. Käme er später, müsste jeder Block dazwischen die alten Ären tragen, und die Prüfdaten der Vorschau gingen beim Wechsel verloren. | **Der Datenweg kommt in Block 1b**, mit dem Rückbau der Speicherung. |
| Das Onboarding von heute hat sieben Schritte, wählt Bereiche und schreibt Mind-Fragen. Ohne Mind kann es nicht bleiben, bis Block 5 es ersetzt. | **Das Onboarding in drei Schritten kommt in Block 1b.** Sein Einheit-Schritt setzt die Einstellung, die es heute schon gibt. |
| Home zeigt in Block 2 «die vier Kennzahlen», darunter die Streak. Die Regeln der Streak (K4) stehen im Auftrag erst in Block 5. | **Der Kern von K4 kommt in Block 2a.** Block 5 behält den Screen «Erfolge» und die Meilensteine. |
| K1, K2 und K3 sind je für sich gross (K2: 134 Einträge brauchen eine Verteilung, und der Satz muss sie als Tatsache tragen; K3: Regel, Zustände, Verblassen und Pause haben heute keinen Baustein). Dazu kommen Körperfarben, Schimmer, Home und Muskel-Detail. | **Block 2 wird zwei Sessions:** zuerst der Kern mit Tests und Prüfdaten, dann die Oberfläche. |
| Der Trainings-Screen zeigt heute alle Übungen untereinander und speichert beim Verlassen eines Felds. Der Entwurf zeigt eine Übung und bestätigt mit einem Tap. Dazu kommen der Zeit-Typ (neu in Katalog, Satz, Eingabe, Kennzahl), die Einheit pro Übung, Rekord, Rückfrage und Abschluss. | **Block 3 wird zwei Sessions:** zuerst der Screen und die Eingabe, dann Rekord, Rückfrage und Abschluss. |
| Kein Prüfprofil zeigt die fünf Zustände, das Verblassen, eine Pause oder eine Streak mit gehaltenen Wochen. | Block 2a baut ein Prüfprofil für K3 und K4; Block 5 ergänzt es um Meilensteine. |
| `verify-wp3.yml` läuft nur für den Branch von WP3. Die meisten seiner Prüfungen beschreiben Screens, die fallen. | Ab Block 1a gibt es `verify-wp4.yml` für `claude/momentum-wp4`; jeder Block hängt seine Prüfungen an (Inventar, Teil 3). |
| Den Namen der Einheit pro Übung, den Rekord über die ganze Zeit und «zuletzt genutzt» gibt es heute nirgends; sie brauchen je einen eigenen kleinen Baustein. | In den Blöcken unten benannt. |

Nach jeder Session steht ein STOP mit Bericht und Vorschau. Die STOPs in der Mitte eines Blocks
(1a, 2a, 3a) sind kurz: ein Stand, eine Vorschau, höchstens zwei Fragen; «weiter» genügt.

## 2. Die Blöcke

### Block 1a – Neue Hülle, eine Gestaltung, randlos

Voraussetzung: STOP 0 abgenommen (die Antworten auf die Fragen, mindestens 5, 6, 8, 24 und 27).

1. Die Entscheide von STOP 0 als D205 und folgende in `docs/decisions.md`; `vertrag.md` vom
   Vorschlag zum Vertrag.
2. Die Tokens des Vertrags (§2 bis §4): ein Satz statt zweier Welten, die Bühne, die Zustandsfarben
   unter ihrem neuen Namen. Die Schrift nach O8. `contrast.test.ts` und `designRules.test.ts` dafür
   neu gefasst.
3. Die Hülle: Home mit Bühne und Dock, Einstellungen oben rechts, die Orte Pläne, Erfolge,
   Muskelgruppen. Home zeigt den Körper und die Zeilen mit den Daten und Regeln von heute.
4. Die bestehenden Bausteine ziehen um, ohne dass sich ihr Verhalten ändert: der Start eines
   Trainings ins Dock, die Trainingspläne nach «Pläne», Wochenziel, Pause, Einheit, Backup, Sprache,
   Messanzeige und Credits in die Einstellungen. «Erfolge» ist ein leerer Zustand.
5. Randlos (K13): Statusleiste über der Bühne, die Bühne bis hinter die Kamera-Insel, das Dock
   schwebend. Das neue Standbild des Körpers für die neue Bühne.
6. Die Reiter Heute, Verlauf, Rang und Bereiche sind aus der Oberfläche verschwunden. Ihr Code
   liegt noch da.
7. `verify-wp4.yml` mit Typprüfung, Tests, Build und den Browser-Prüfungen der neuen Hülle
   (Breiten, Kontrast an den Pixeln, Tippflächen, die Zwei-Tap-Tabelle, nichts unter dem Dock,
   der Körper ohne WebGL).

**STOP 1a.** Vorschau-Build, Bilder bei 320, 393 und 430. Dario prüft auf dem iPhone: die Bühne
hinter der Insel, die Schrift der Statusleiste, das Dock über dem Home-Balken, und ob die
installierte App den neuen Stil ohne neues Hinzufügen übernimmt.

### Block 1b – Rückbau, Datenweg, Onboarding

1. Der Rückbau in der Reihenfolge des Inventars (Teil 2): in der Oberfläche Laufen, Mind und
   Verlauf, Rang und Boss, Heute, Bereiche und Hub; danach in der Speicherung die Dienste der
   Wertung, Check-in und Konfiguration; danach Wertung, Ränge, Abklingen und Ledger im Kern,
   zuletzt Mind im Kern und die Texte. Nach jedem Schritt ist `tsc -b` grün und `npm run test`
   endet mit 0.
2. Der Datenweg nach der Antwort auf O6 ([`datenweg.md`](datenweg.md)): die neue Datenbank, das
   Schema, das Backup-Format, die Zeile «Daten der früheren Version sichern», was ein altes Backup
   beim Import bewirkt.
3. Das Onboarding in drei Schritten nach Mockup 10: Willkommen, Wochenziel, Einheit; nichts
   vorausgewählt.
4. Die Prüfungen, die ihren Gegenstand verloren haben, fallen mit ihm; was an ihre Stelle tritt,
   steht im Inventar, Teil 3. Die Golden-Dateien und Fixtures ohne Test fallen mit.
5. `CLAUDE.md` und `HANDOVER.md` nachgeführt für alles, was entfernt ist: die Produktregeln zu
   Boss, Rängen, Bereichen, Mind, Laufen und Food, die zwei Welten.

**STOP 1.** Vorschau-Build mit der neuen Datenbank, Liste des Entfernten mit Zahlen, Stand der
Tests. Dario prüft: frische Installation, Onboarding, ein Training erfassen wie bisher.

### Block 2a – Kern: Kennzahl, Verteilung, Zustand, Streak

Nur Kern und Tests, keine neue Oberfläche.

1. **K1:** Übungswert als Mittel der Arbeitssätze, höchstens die drei besten. Der Rekord einer
   Übung über die ganze Zeit.
2. **K2:** die Verteilung je Übung im Katalog, Summe 100, Schwelle 20; der Satz trägt die
   Verteilung, unter der er erfasst wurde, als Tatsache. Die Regel für eigene Übungen nach O4.
3. **K3:** Trend, Wert der Gruppe, die fünf Zustände, das Band, das Verblassen zwischen Tag 10 und
   21, die Pause, die alles einfriert, nach den Antworten auf O2, O9 und O11. An einer Stelle.
4. **K4:** gehalten, voll, Streak, volle Wochen, die Woche mit Pause.
5. Ein Prüfprofil, das alle fünf Zustände, das Verblassen, eine Pause und eine Streak mit
   gehaltenen und vollen Wochen zeigt. Die neuen Golden-Dateien dazu.

**STOP 2a.** Kein Gerätetest. Der Bericht legt die Stichprobe von zwanzig Übungen mit ihrer
Verteilung vor und zeigt die Zahlen des Prüfprofils als Tabelle.

### Block 2b – Oberfläche: Körper, Home, Muskel-Detail

1. Der Körper trägt die Zustandsfarben des Vertrags (§7, §8). Zuerst die Messung: was Schimmer und
   Lichtfleck in der Szene kosten, und ob das Licht für die dunklere Bühne nachgestellt werden muss.
2. Die Muskelfarben in Punkt, Sparkline, Chart, Balken.
3. Home fertig nach `final-home`: die vier Kennzahlen, der Umschalter, die Karte «Muskelgruppen»,
   der leere Zustand.
4. Muskel-Detail fertig nach `final-muskel`; «Alle Muskelgruppen» nach Mockup 08.
5. Die Prüfung im Browser: Körper, Zeile, Muskel-Detail und Home zeigen für jede Gruppe dieselbe
   Zahl und denselben Zustand.

**STOP 2.** Vorschau-Build mit dem Prüfprofil. Dario prüft auf dem iPhone die Farben am Körper,
den Schimmer und die Bildrate.

### Block 3a – Trainings-Screen und Eingabe

1. Der Screen nach `final-training`: kleine Bühne mit Verteilungsbalken und Ausschnitt, eine Übung,
   Satzzeilen in den drei Zuständen, «Als Nächstes» (noch ohne Ziehen).
2. Vorausgefüllte Werte, ein Tap bestätigt. Die Speicherlogik von heute (Schreibschlange,
   Entwürfe, «Rückgängig») bleibt darunter.
3. **K8:** die drei Übungstypen; die Liste der Übungen, die zu Zeitübungen werden.
4. **K7:** kg und lb am Satz, je Übung gemerkt; ein in lb eingegebener Wert erscheint unverändert.
5. Laufendes Training: bleibt offen, Home zeigt «Training fortsetzen».

**STOP 3a.** Vorschau-Build. Kurz: Dario erfasst drei Sätze je Typ.

### Block 3b – Rekord, Rückfrage, Abschluss

1. Rekord live mit dem Effekt aus `design.md`, Abschnitt 7.
2. Die Plausibilitätsfrage nach O3.
3. Der Abschluss-Screen nach Mockup 07; ein freies Training als Plan speichern.
4. Ein gespeichertes Training erscheint sofort in Chart und Körper.

**STOP 3.** Vorschau-Build. Dario erfasst ein ganzes Training auf dem iPhone, einhändig.

### Block 4 – Pläne, Katalog, Suche

Wie im Auftrag:

1. Pläne-Screen und Plan-Editor nach den Mockups 03 und 04; die Planwahl nach Mockup 02.
2. Sortieren per Ziehen, im Editor und im laufenden Training; Löschen per Wischen mit
   «Rückgängig»; beides auch ohne Geste (Vertrag §13).
3. Suche mit Filtern für Muskel und Gerät, zuletzt genutzte zuerst, mehrere auf einmal hinzufügen
   (Frage 30).
   Die Prüfung im Browser für den Fokus im Suchfeld bleibt.
4. Eigene Übung nach O4.
5. Was im Katalog fehlt (Muscle-Up für K5).
6. Keine Vorlage-Pläne. Die Obergrenze der Pläne nach O7.

Der Block ist gross. Dauert das Ziehen auf dem iPhone länger als geplant, endet die Session nach
Punkt 2 mit einem kurzen STOP 4a, und die Suche folgt in einer zweiten.

**STOP 4.** Vorschau-Build. Dario legt einen Plan mit sechs Übungen an und stoppt die Zeit.

### Block 5 – Meilensteine, Erfolge, Pause, Nachtragen, Einstellungen

1. **K5:** Meilensteine nach der abgenommenen Liste (O1), abgeleitet aus den Sätzen.
2. Der Screen «Erfolge» nach Mockup 06.
3. **K10:** Pause als Schalter, nach der Antwort auf O10.
4. **K11:** Nachtragen bis sieben Tage, nach Mockup 12.
5. Einstellungen nach Mockup 09, mit Körpergewicht, «Daten der früheren Version sichern» (nur mit alter Datenbank) und «Daten dieser App löschen».
6. Das Prüfprofil um erreichte und offene Meilensteine ergänzt.

Onboarding (jetzt 1b) und der Kern der Streak (jetzt 2a) sind nicht mehr hier.

**STOP 5.** Vorschau-Build mit dem Prüfprofil.

### Block 6 – Härtung und Release-Kandidat

Wie im Auftrag. Dazu aus dem Inventar:

- die Probe des Updates: Eine installierte App vom heutigen Live-Stand wird zum Kandidaten; die
  alte Datenbank ist danach, was sie war, und die neue App öffnet das Onboarding;
- `docs/device-tests.md` für Darios Prüfung, darunter alles, was der Vertrag im Anhang als «nur im
  Browser der Session geprüft» nennt.

**STOP 6.** Nichts wird zusammengeführt. Den Merge und das Go-live ordnet Dario an, und nur er.

## 3. Übersicht

| Session | Inhalt | K | Was Dario am STOP tut |
|---|---|---|---|
| 1a | Hülle, Gestaltung, randlos | K12, K13 | iPhone: Rand, Insel, Dock |
| 1b | Rückbau, Datenweg, Onboarding | K14 | frische Installation |
| 2a | Kern: Kennzahl, Verteilung, Zustand, Streak | K1, K2, K3, K4 | Stichprobe der Verteilungen lesen |
| 2b | Körper, Home, Muskel-Detail | K3 | iPhone: Farben, Schimmer |
| 3a | Trainings-Screen, Typen, kg und lb | K6, K7, K8 | drei Sätze je Typ |
| 3b | Rekord, Rückfrage, Abschluss | K6 | ein ganzes Training, einhändig |
| 4 | Pläne, Katalog, Suche | K9 | ein Plan mit sechs Übungen, Zeit stoppen |
| 5 | Meilensteine, Erfolge, Pause, Nachtragen, Einstellungen | K5, K10, K11 | Prüfprofil ansehen |
| 6 | Härtung, Release-Kandidat | alle | Liste auf dem iPhone |

Neun Sessions statt sechs. Die Reihenfolge der Inhalte bleibt die des Auftrags, bis auf die drei
Vorzüge (Datenweg, Onboarding, Kern der Streak).

## 4. Was jede Session braucht

| Session | Braucht |
|---|---|
| alle | `docs/wp4/vertrag.md` und den STOP-Bericht davor (im Repo unter `docs/wp4/stop-berichte/`) |
| 1a | Darios Antworten auf STOP 0. Das Repo `Hnd7k02/Momentum-preview` in der Session (es besteht und ist beschreibbar, muss aber angehängt werden); die Vorschau bekommt eine eigene Datenbank, damit sie auf Darios iPhone die Daten der WP3-Vorschau nicht berührt. |
| 2a | die Antworten auf O2, O4, O9, O11 |
| 2b | Darios iPhone-Modell und iOS-Version, für die Messung der Bildrate |
| 3a | die Antworten auf O3 und auf die Fragen 15 und 16 |
| 4 | die Antworten auf O4 und O7 |
| 5 | die Antworten auf O1 und O10 |
| 6 | nichts Neues |

## 5. Was der Plan nicht ändert

- Nicht in WP4: Frauen-3D-Modell, Social, Ernährung, Coach, Pausen-Timer, Begleitfiguren, Haptik.
- Ein Block, ein STOP. Kein Merge, kein Pull Request, kein Push auf den Default-Branch.
- Die Architekturregeln aus `CLAUDE.md`: gespeichert wird, was geschah; alles andere wird jedes Mal
  abgeleitet. Streak, Meilensteine, Rekorde und Zustände sind abgeleitet und stehen in keinem
  Store.
