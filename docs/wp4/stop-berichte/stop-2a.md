# WP4 – STOP 2a

Stand: 9. Dezember 2026. Block 2a nach `plan.md`: der Kern – Kennzahl (K1), Verteilung (K2),
Zustand (K3) und Streak (K4) – mit Tests und ohne neue Oberfläche. Grundlage sind deine Antworten
in D205 (O2, O4, O9, Frage 17, A1, A7, A9, A11). Was der Block entschieden hat, steht als D219 bis
D223 in `docs/decisions.md`.

Fünf Dinge vorweg:

- **Das Modell.** Den Block und diesen Bericht hat **Claude Fable 5.2** gebaut, in einer Session,
  ohne Agenten für eine Entscheidung.
- **Kein Vorschau-Build, kein Gerätetest** – so will es der Plan für diesen STOP. Veröffentlicht
  ist weiter die Vorschau aus Teil 1 des Auftrags: `4b4e4d9` auf `main` von `Momentum-preview`,
  der Stand `d0c51b0` (D218) mit der Datenbank `momentum-gym-preview-1b`. Beide Läufe von GitHub
  Pages dazu sind grün («Publish preview» `48288540469`, «pages build and deployment»
  `48288538487`). Die Seite selbst erreicht die Session nicht (`github.io` ist für sie gesperrt).
- **Du musst hier nichts auf dem iPhone prüfen.** Zu entscheiden sind fünf Fragen (Abschnitt 5).
  Die eine, die eine Zahl am Bildschirm ändert, ist Frage 2.
- **Der Auftrag hält hier nicht an.** Block 2b baut auf meinen Empfehlungen weiter; `stop-2b.md`
  führt jede Stelle auf, die an einer davon hängt, und was sich ändert, wenn du anders antwortest.
- **Die sieben Fragen von STOP 1b sind unberührt.** Nichts an der Einführung, ihrem Grund, ihrer
  Schrift, am Pausenplaner oder am Service Worker der Live-App ist geändert.

## 1. Was gebaut ist

1. **K1 – der Wert eines Übungstags** (D219). Ein Satz zählt `effektive Last × (1 + Wdh ÷ 30)`.
   Der Wert des Tags ist das Mittel seiner Arbeitssätze, bei mehr als drei das der besten drei.
   Ein Aufwärmsatz zählt nie für den Wert, aber wie bisher für die Woche. Ein Tag, an dem eine
   Übung einen Arbeitssatz hat, ist eine **Einheit** dieser Übung. Der **Rekord** einer Übung ist
   ihr bester Satz aller Zeit, bei Gleichstand der frühere Tag; gemeldet wird er erst ab der
   zweiten Einheit (A7). Der Snapshot nennt die Kennzahl mit eigenem Merkmal (`meanTopSets`,
   Teiler 30, drei Sätze), damit eine spätere Änderung eine Ära sein kann.
2. **K2 – die Verteilung** (D220). Jeder der 134 Katalog-Einträge hat Anteile in ganzen Prozent,
   Summe 100: 68 mit einer Gruppe, 39 mit zwei, 27 mit drei. **Ab einem Anteil von 20 gehört eine
   Übung zu einer Gruppe** – für Zustand, Trend, «zuletzt trainiert», die Übungen im Detail und
   das Arbeitsvolumen (Frage 17); darunter gibt sie der Gruppe nichts. Der Satz trägt die
   Verteilung, unter der er erfasst wurde, als Tatsache. Eine eigene Übung hat eine Hauptgruppe
   und höchstens zwei weitere, und ihre Verteilung folgt aus der Wahl: 100, 70/30 oder 60/20/20
   (O4); niemand tippt eine Prozentzahl.
3. **K3 – Trend und Zustand, an einer Stelle** (D221, `core/gym/trend.ts`, `core/gym/state.ts`):
   - Der **Trend einer Übung** ist der Median ihrer letzten drei Einheiten gegen den Median der
     drei davor; mit vier oder fünf Einheiten zwei gegen zwei (von fünf ruht die älteste); mit
     weniger keiner. Kein Zeitfenster.
   - Der **Wert einer Gruppe** ist das Mittel der Trends ihrer Übungen, gewichtet mit ihrem
     Anteil. Gezeigt wird er mit einer Dezimale (A1), und **das Band liegt auf der gezeigten
     Zahl**: ab +2,1 % steigt sie, ab −2,1 % fällt sie, dazwischen hält sie. Zahl und Zustand
     können nie auseinanderfallen.
   - **Fünf Zustände:** steigt, hält, fällt, **neu** (trainiert, aber keine Übung mit den vier
     Einheiten für einen Trend), **nicht trainiert** (nie, oder seit über 21 Tagen nicht).
   - **Verblassen:** vom 10. bis zum 21. Tag ohne Training geht die Farbstärke gleichmässig auf
     null, die Zahl bleibt stehen. **Kein Tag einer Pause zählt** – weder fürs Verblassen noch für
     die 21 Tage.
   - **Leistungstrend** ist das gleich gewichtete Mittel der Gruppen mit Wert, **Stärkster** die
     steigende Gruppe mit dem höchsten. **«uneinheitlich»** ist ein Wort neben der Zahl, kein
     Zustand: wenn die Übungen einer Gruppe, wie gezeigt, mehr als zehn Punkte auseinanderliegen.
   - Die **Linie** einer Gruppe ist ihr Wert Trainingstag für Trainingstag, die einer Übung ihr
     Trend Einheit für Einheit. Der Zeitraum (30 oder 90 Tage) wählt nur noch, was ein Chart
     zeigt; Zustand und Zahl sind in jedem Zeitraum dieselben.
4. **K4 – die Wochen-Streak** (D222, `core/streaks`). Eine Woche nimmt ihr Ziel vom Snapshot
   ihres Montags. **Gehalten** ist sie ab der Hälfte des Ziels, aufgerundet, **voll** mit dem
   Ziel. Die Streak zählt die Wochen in Folge, die mindestens gehalten sind; die laufende Woche
   bricht sie nie; volle Wochen sind eine zweite Zahl, die ein Bruch nicht zurücksetzt. Eine Woche
   mit einem Pausentag ist weder Bruch noch Gewinn, ausser sie war trotzdem gehalten oder voll.
   Die Woche der Einrichtung bricht nie (A9). Nichts davon wird gespeichert (A11).
5. **Ein Ort setzt alles zusammen:** `overviewOf()` ist reine Rechnung aus Sätzen, Pausen und
   Kennzahl; `loadGymOverview()` ist dasselbe über den gespeicherten Zeilen. Kein Screen rundet,
   vergleicht oder zählt selbst.
6. **Die Screens von WP3 lesen den neuen Kern**, bis 2b ihnen ihre Form gibt: Muskelgruppen, das
   Muskel-Sheet, das Übungsdetail und die Zeilen auf Home zeigen Zahl und Zustand der neuen Regel,
   mit einer Dezimale und den Worten des Vertrags («steigt», «hält», «fällt», «neu», «nicht
   trainiert»). **Der Körper zeichnet noch mit den Farben von WP3** und verblasst noch nicht; das
   ist Block 2b.
7. **Ein Prüfprofil und seine Golden-Dateien** (`core/backup/checkProfile.ts`,
   `.github/fixtures/wp4-profile/`): ein Gerät, aufgeschrieben in Wochen vor «heute», das alle
   fünf Zustände, das Verblassen, eine Pause, «uneinheitlich», einen Trend von zwei gegen zwei,
   einen Rekord und eine Streak mit gehaltenen und vollen Wochen, einem Bruch und einem geänderten
   Ziel zeigt – an jedem Wochentag gleich. Fünf Golden-Dateien halten jede abgeleitete Zahl fest:
   am Tag selbst und 1, 7, 14 und 22 Tage später.
8. **Die Messung der Kosten** (`gymCost.test.ts`) an Stelle von `replayPerformance.test.ts`: drei
   Jahre mit vier Trainings je Woche, 14 928 Sätze.
9. **Aufgeräumt:** die Felder `comparisons` und `recent` der Gym-Geschichte, die alte Kennzahl
   (bester Arbeitssatz, Median im Fenster), das Fenster als Teil der Regel und sein zweiter
   Lader. 77 Dateien geändert, 8472 Zeilen dazu, 4959 weg.

   | | bei STOP 1b | jetzt |
   |---|---|---|
   | Quelldateien unter `src/` (ohne Tests) | 148 | 152 |
   | Zeilen darin | 26 988 | 27 310 |
   | Testdateien, Tests | 79, 1192 | 83, 1210 |
   | Katalog-Einträge mit Verteilung | – | 134 von 134 |

## 2. Wo man es sieht

Auf keinem Gerät: Dieser STOP hat keine Vorschau. Was der Kern rechnet, zeigen die drei Tabellen
hier, und jede Zahl darin hält ein Test fest.

### Die Stichprobe von zwanzig Übungen

Die Anteile aller 134 Einträge stehen in `core/gym/catalogue.ts`; diese zwanzig hält
`catalogue.test.ts` einzeln fest (`STOP_SAMPLE`). **Fett** ist, wofür die Übung zählt (ab 20).

| Übung | Verteilung |
|---|---|
| Bankdrücken | **Brust 70**, **Trizeps 20**, Schultern 10 |
| Schrägbank Langhantel | **Brust 60**, **Schultern 25**, Trizeps 15 |
| Liegestütze | **Brust 60**, **Trizeps 25**, Rumpf 15 |
| Latzug | **Rücken 75**, **Bizeps 25** |
| Langhantelrudern | **Rücken 70**, **Bizeps 20**, Unterarme 10 |
| Kreuzheben | **Beinbeuger und Gesäss 45**, **Rücken 40**, Unterarme 15 |
| Klimmzüge | **Rücken 70**, **Bizeps 30** |
| Klimmzüge Untergriff | **Rücken 60**, **Bizeps 40** |
| Overhead Press | **Schultern 65**, **Trizeps 25**, Rumpf 10 |
| Face Pulls | **Schultern 60**, **Rücken 40** |
| Seitheben | **Schultern 100** |
| Hammer Curls | **Bizeps 65**, **Unterarme 35** |
| Dips | **Trizeps 50**, **Brust 35**, Schultern 15 |
| Enges Bankdrücken | **Trizeps 55**, **Brust 30**, Schultern 15 |
| Kniebeuge | **Quadrizeps 60**, **Beinbeuger und Gesäss 30**, Rumpf 10 |
| Beinpresse | **Quadrizeps 70**, **Beinbeuger und Gesäss 30** |
| Bulgarian Split Squat | **Quadrizeps 55**, **Beinbeuger und Gesäss 45** |
| Rumänisches Kreuzheben | **Beinbeuger und Gesäss 75**, **Rücken 25** |
| Hanging Leg Raises | **Rumpf 85**, Unterarme 15 |
| Farmer's Walk | **Unterarme 70**, **Rumpf 30** |

Was die Schwelle im ganzen Katalog heisst:

| Gruppe | Übungen, die für sie zählen | davon mit ihr als grösstem Anteil | Übungen mit einem Anteil unter 20, die nichts geben |
|---|---|---|---|
| Brust | 20 | 15 | 0 |
| Rücken | 29 | 19 | 0 |
| Schultern | 19 | 15 | 10 |
| Bizeps | 28 | 11 | 0 |
| Trizeps | 26 | 14 | 3 |
| Rumpf | 16 | 15 | 6 |
| Quadrizeps | 11 | 11 | 0 |
| Beinbeuger und Gesäss | 26 | 14 | 0 |
| Waden | 10 | 10 | 0 |
| Unterarme | 12 | 10 | 11 |

Lies: Bankdrücken färbt die Schultern nicht mehr, Kniebeugen und Overhead Press den Rumpf nicht,
Rudern und Kreuzheben die Unterarme nicht. Das ist Frage 17, wie du sie beantwortet hast; die
Tabelle zeigt, wen es trifft (Frage 1).

### Das Prüfprofil am 9. Dezember 2026

Dreizehn Übungen in 23 Trainings über elf Wochen, eingerichtet am 29. September mit Wochenziel 3,
am 4. November auf 4 erhöht, eine Pause vom 16. bis 22. November.

| Gruppe | Zustand | Zahl | Farbstärke | Warum |
|---|---|---|---|---|
| Brust | steigt | +6,1 % | voll | Bankdrücken, zuletzt am Montag dieser Woche; **Stärkster** |
| Trizeps | steigt | +3,0 % | voll | Pushdown +2,4 % mit Anteil 100, Bankdrücken +6,1 % mit Anteil 20 |
| Schultern | fällt | −2,4 % | voll | Seitheben |
| Rücken | hält | +0,5 % | voll | Langhantelrudern +0,8 %, Latzug −2,5 %, Rudern Maschine +3,3 % – seit fünf Wochen nicht trainiert und zählt weiter (Frage 2) |
| Bizeps | steigt, uneinheitlich | +5,3 % | voll | Curls +8,5 %, Latzug −2,5 %: elf Punkte auseinander |
| Quadrizeps | steigt, verblasst | +2,9 % | 36 % | zuletzt am 15. November, das sind 24 Tage, davon 7 Pause: Tag 17 von 21 |
| Beinbeuger und Gesäss | hält, verblasst | +0,6 % | 73 % | zuletzt am 26. November: Tag 13 |
| Waden | neu | – | voll | zwei Einheiten |
| Rumpf | nicht trainiert | – | – | fünf Einheiten, die letzte am 26. Oktober |
| Unterarme | nicht trainiert | – | – | nie; Rudern gibt ihnen mit Anteil 10 nichts |

**Leistungstrend +2,3 % (steigt)**, das Mittel der sieben Gruppen mit Wert.

Die Übungen dazu:

| Übung | Einheiten | verglichen | Trend | zuletzt |
|---|---|---|---|---|
| Bankdrücken | 8 | 3 gegen 3 | +6,1 % | 7. Dezember |
| Bizeps-Curls | 6 | 3 gegen 3 | +8,5 % | 4. Dezember |
| Pushdown Seil | 6 | 3 gegen 3 | +2,4 % | 7. Dezember |
| Langhantelrudern | 6 | 3 gegen 3 | +0,8 % | 4. Dezember |
| Latzug | 4 | 2 gegen 2 | −2,5 % | 4. Dezember |
| Seitheben | 6 | 3 gegen 3 | −2,4 % | 4. Dezember |
| Rudern Maschine | 6 | 3 gegen 3 | +3,3 % | 5. November |
| Beinstrecker Maschine | 4 | 2 gegen 2 | +3,1 % | 15. November |
| Kniebeuge | 5 | 2 gegen 2 | +2,7 % | 15. November |
| Beinbeuger Maschine | 6 | 3 gegen 3 | 0,0 % | 26. November |
| Cable Crunch | 5 | 2 gegen 2 | +1,5 % | 26. Oktober |
| Wadenheben | 2 | – | – | 7. Dezember |
| Klimmzüge | 3 | – | – | 4. Dezember |

Die Wochen, von der Einrichtung bis heute (Trainings gegen Ziel):

| Woche | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| | 1/3 | 1/3 | 3/3 | 2/3 | 3/3 | 4/3 | 2/4 | 0/4 | 4/4 | 2/4 | 1/4 |
| | Einrichtung, bricht nie | **Bruch** | voll | gehalten | voll | voll | gehalten | Pause | voll | gehalten | läuft |

**Streak 7 Wochen, 4 volle Wochen.** Die Woche der Pause zählt nicht mit und bricht nicht; das
Ziel 4 gilt ab der Woche nach seiner Änderung (D127).

Dieselben Zeilen, später gelesen (je eine Golden-Datei): am 16. Dezember ist die Streak 0 und der
Quadrizeps nicht trainiert; am 23. Dezember auch Beinbeuger und Gesäss; am 31. Dezember alles.

## 3. Was geprüft ist und wie

| Was | Wie | Ergebnis |
|---|---|---|
| Typprüfung | `tsc -b` | endet mit 0 |
| Tests | `npm run test`, gelesen am Exit-Code | endet mit 0: 83 Testdateien, 1210 Tests, keiner übersprungen |
| K1 | `metric.test.ts`, `records.test.ts`, `gym.test.ts` | Satzwert, Mittel der besten drei, Aufwärmsätze ausgenommen, die feste Reihenfolge der Summen, Rekord ab der zweiten Einheit, bei Gleichstand der frühere Tag |
| K2 | `catalogue.test.ts`, `distribution.test.ts`, `volume.test.ts`, `gym.test.ts` | jede Verteilung ganze Prozent mit Summe 100; die Stichprobe einzeln; die Schwelle 20 für Zustand, Trend und Volumen; 100, 70/30, 60/20/20 und was O4 ablehnt; der Satz trägt seine Verteilung, und eine spätere Änderung an der Übung ändert keinen alten Satz |
| K3 | `trend.test.ts`, `state.test.ts`, `performance.test.ts`, `pause.test.ts` | 3 gegen 3, 2 gegen 2, die fünfte ruht; das Band auf der gezeigten Zahl an beiden Kanten (+2,0 hält, +2,1 steigt, −2,0 hält, −2,1 fällt); Tag 10, 21 und 22; eine Pause von 14 Tagen macht aus Tag 23 Tag 9; früher beendet zählt nur, was war |
| K4 | `streaks.test.ts`, `pause.test.ts`, `weekProgress.test.ts` | gehalten für jedes Ziel von 1 bis 7; die laufende Woche; Bruch; volle Wochen über einen Bruch; die Woche mit Pause in allen vier Fällen; die Woche der Einrichtung; das Ziel vom Montag |
| Das Prüfprofil | `checkProfile.test.ts` | importiert als Backup dieser App und exportiert dieselben Zeilen; dieselben Bytes für denselben Tag; **für jeden der sieben Wochentage** dieselben fünf Zustände, dasselbe Verblassen und dieselbe Streak; die Zahlen dieses Berichts; fünf Golden-Dateien |
| Arbeitsvolumen wertet nicht | `volumeUnscored.test.ts` | nichts, was einen Zustand macht oder den Körper färbt, liest es |
| Die Kosten | `gymCost.test.ts`, 14 928 Sätze, Median aus mehreren Läufen | ableiten 8,6 ms; laden und ableiten 127 ms (im Test mit einer nachgebauten Datenbank, die langsamer ist als die des Browsers); Arbeitsvolumen 23 ms; Streak 9 ms. Die halbe Geschichte kostet die Hälfte (4,0 gegen 8,0 ms): Es wächst gerade, nicht steiler. Die Grenzen im Test: 250 ms fürs Ableiten, 4 s fürs Laden |
| Die Screens von WP3 auf dem neuen Kern | die Tests unter `features/` und `i18n/` (27 Dateien, 321 Tests) | Zeile, Sheet, Streifen, Übungsdetail und Körper lesen dieselbe `ShownMuscle`; die Zahl hat eine Dezimale und ein echtes Minus |
| Browser, mit Auswahl | `ONLY=onboarding,exercise-search,update-in-place,wp4-shell,body npm run verify`, ausgeliefert wie GitHub Pages | endet mit 0: fünf Suites, 788 von 788 Prüfungen – `onboarding` 358, `exercise-search` 115, `update-in-place` 31, `wp4-shell` 187, `body` 97. Die Geräte der Suites sind mit Sätzen gefüllt, die ihre Verteilung tragen |
| Browser, alle | **`npm run verify` ohne Auswahl** | endet mit 0: sechs Suites, 800 von 800 Prüfungen – die fünf oben und `body-reach` mit 12 (jede der zehn Gruppen ist bei jeder Breite von vorn oder von hinten antippbar, kein Tipp dreht den Körper; 34 Minuten, allein). Gelaufen auf dem Commit `d0efea5` in einer zweiten Arbeitskopie, ausgeliefert wie GitHub Pages; beide Builds grün |
| Workflow | `verify-wp4.yml` beim Push auf `claude/momentum-wp4` | Lauf `48307509354` auf `d0efea5`: `success` nach 16 Minuten – Typprüfung, Tests, die drei Builds und die fünf Suites des Workflows (`body-reach` läuft dort nur von Hand mit) |

**Nur im Session-Browser geprüft, nicht auf einem iPhone.** Der Block hat keine neue Oberfläche
und keine Vorschau. Die Screens von WP3 zeigen die neuen Zahlen und Worte; wie das auf dem iPhone
aussieht, prüfst du erst mit Block 2b, wo sie ihre Form bekommen.

**Nicht gelaufen:** die geparkten Suites unter `scripts/verify/wp3/`. Acht davon baut Block 2b
neu (`scripts/verify/README.md`).

## 4. Abweichungen und Annahmen

1. **Die Worte des Vertrags und die eine Dezimale stehen schon jetzt auf den Screens von WP3**,
   nicht erst in 2b. Die alten Worte nannten eine Regel, die es nicht mehr gibt («in den letzten
   30 Tagen», «verbessert»); eine neue Zahl unter einem alten Satz wäre falsch gewesen.
2. **Ein Backup der Vorschau von 1b wird abgelehnt.** Seine Sätze tragen keine Verteilung, sein
   Snapshot die alte Kennzahl. Nach Plan ist das eine neue Datenbank der Vorschau, keine
   Migration: Es gibt nur Vorschaudaten.
3. **Die Einführung rechnet ihr «gehalten ab …» weiter selbst** (`Math.ceil(Ziel ÷ 2)`), statt den
   Kern zu fragen. Dieselbe Regel, zwei Stellen – weil die Einführung bis zu deinen Antworten auf
   STOP 1b nicht angefasst wird. Steht als Schuld in `HANDOVER.md`.
4. **Die Schwelle 20 gilt auch fürs Arbeitsvolumen** (Frage 17 nennt es). Kniebeugen geben dem
   Rumpf also auch kein Volumen.
5. **Wozu eine Übung gehört, sagt die Verteilung ihrer letzten Einheit**, wie bisher (D186). Das
   Volumen einer Woche liest dagegen die Verteilung jedes Tags selbst. Betrifft nur eigene
   Übungen, deren Gruppen man ändert.
6. **Die Regel von K3 steht als Konstanten im Code, nicht im Snapshot** (Frage 5).
7. **Eine Übung, die niemand mehr trainiert, zählt weiter für den Wert ihrer Gruppe** – K3
   wörtlich gelesen (Frage 2).
8. **«n Einheiten» einer neuen Gruppe** ist die höchste Zahl von Einheiten, die eine ihrer
   Übungen hat (Frage 3).
9. **Gewichte stehen noch mit Punkt** («62.5 kg»). Das ist die Schreibweise eines Satzes nach
   Frage 20 und gehört zu Block 3a.
10. **Die Prüfungen bauen die Vorschau mit `momentum-gym-preview-2a`**; veröffentlicht wird sie
    nicht.
11. **Das Mockup `01-home-pause`** gehört zu K10 und damit zu Block 5. Der Kern liest die Pause
    schon (Verblassen, Streak); einen Schalter gibt es noch nicht.
12. **Das Prüfprofil ist in Wochen vor «heute» geschrieben, nicht in Daten.** So zeigt es an jedem
    Wochentag dasselbe und taugt in 2b als Prüfdaten der Vorschau.

## 5. Fragen

1. **Die Stichprobe der Verteilungen.** Stimmen die zwanzig Zeilen oben für dich? **Empfehlung:**
   annehmen. Nenn mir die Übungen, bei denen du eine andere Zahl willst; ich ändere sie und sehe
   die verwandten Einträge mit durch. Bis zum Go-live kostet das nichts: Es gibt nur
   Vorschaudaten.
2. **Zählt eine Übung, die du nicht mehr trainierst, weiter für ihre Gruppe?** K3 sagt «Mittel der
   Trends ihrer Übungen» und nennt kein Ende. Wörtlich gelesen behält «Rudern Maschine» ihre
   +3,3 % für immer, solange du den Rücken mit anderem trainierst: Der Rücken steht im Prüfprofil
   bei +0,5 %, ohne sie bei −0,9 %. **Empfehlung:** Eine Übung zählt nur, solange sie in den 21
   gezählten Tagen vor dem letzten Trainingstag der Gruppe trainiert wurde – dieselben 21 Tage
   und dieselbe Pause wie bei «nicht trainiert». So ändert sich die Zahl einer Gruppe nur an einem
   Trainingstag und nie von allein, und ihre Linie endet weiter auf ihr. Im Muskel-Detail steht
   die Übung dann ohne Farbe mit dem Wort «ruht». Block 2b baut es so, als einen Schalter, der
   sich auf «wörtlich» zurückstellen lässt.
3. **«2 Einheiten» bei einer neuen Gruppe:** Gezählt ist die Übung der Gruppe mit den meisten
   Einheiten, weil vier Einheiten **einer** Übung den Trend bringen. Zwei Übungen mit je zwei
   Einheiten sind «2 Einheiten», nicht vier. **Empfehlung:** so lassen; der Satz darunter sagt
   «Für einen Trend braucht es mindestens vier Einheiten einer Übung.»
4. **Der Satz unter der Zahl einer Übung** sagt bei vier oder fünf Einheiten «Letzte 2 Einheiten
   gegen die 2 davor», sonst «Letzte 3 Einheiten gegen die 3 davor». Der Vertrag kennt nur den
   zweiten. **Empfehlung:** die wahre Zahl sagen.
5. **Die Zahlen von K3 (drei Einheiten, das Band, Tag 10 und 21) sind Konstanten, kein Teil des
   Snapshots.** Ein Zustand ist immer die Lesung von heute über die ganze Geschichte; eine
   geänderte Regel gälte also rückwirkend für jede Linie. **Empfehlung:** so lassen. Eine Ära
   bräuchte es erst, wenn eine Linie die Regel ihres Tages zeigen soll.

## 6. Was Block 2b braucht

- Deine Antworten braucht er nicht: Er baut nach den Empfehlungen oben und sagt in `stop-2b.md`,
  was an welcher hängt.
- Die Zustandsfarben am Körper nach Vertrag §7 und §8 und O11, mit dem Verblassen (`fadeOf`), das
  der Kern schon liefert. Vorher die Messung, was Schimmer und Lichtfleck kosten.
- Home nach `final-home`; «Diese Woche» liest das Ziel der Woche (`loadWeekStreak`), nicht das
  von heute.
- Das Muskel-Detail nach `final-muskel` und «Alle Muskelgruppen» nach Mockup 08.
- Die Prüfung im Browser, dass Körper, Zeile, Muskel-Detail und Home je Gruppe dieselbe Zahl und
  denselben Zustand zeigen, und die acht geparkten Suites neu.
- Die Vorschau mit `momentum-gym-preview-2b` und dem Prüfprofil als Prüfdaten.
- Die Marke des Umschalters Vorne, Seite, Hinten: als Frage an dich, nicht als Entscheid.

## 7. Auf dem iPhone prüfen

Nichts. Die Vorschau von Teil 1 (D218) bleibt, was sie ist; meldest du dazu etwas, geht das vor.
