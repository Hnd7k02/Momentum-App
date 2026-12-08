# WP4 – Inventar

Stand: 7. Dezember 2026, Block 0, gelesen am Commit `f42823f` (D204). Kein Produktcode ist
geändert. Datei- und Zeilenangaben gelten für diesen Stand.

Das Inventar hat drei Teile:

1. Was es von K1 bis K14 schon gibt, was teilweise und was fehlt.
2. Was in `src/` und in den Tests wegfällt, bleibt oder sich ändert, und in welcher Reihenfolge.
3. Welche Prüfungen ihren Sinn verlieren und was an ihre Stelle tritt.

Grössen: **S** ein paar Stunden, **M** ein Teil einer Session, **L** eine Session oder mehr. Was
daraus für die Blöcke folgt, steht in [`plan.md`](plan.md); was Dario entscheiden muss, in
[`offene-punkte.md`](offene-punkte.md).

---

## Teil 1 – K1 bis K14

### Übersicht

| | Entscheid | Stand | Grösse | Das Wichtigste |
|---|---|---|---|---|
| K1 | Kennzahl | teilweise | M | Der Satz-Score steht. Der Tageswert ist heute der beste Satz, nie ein Mittel. Einen Rekord gibt es nirgends. |
| K2 | Muskelverteilung | teilweise | L | Der Katalog kennt nur Rollen (Haupt- und Nebenmuskel); die Anteile werden daraus gerechnet. 134 Einträge brauchen Werte. |
| K3 | Zustand und Farbe | teilweise | L | Eine Stelle macht aus der Zahl einen Zustand, und Körper, Zeile und Sheet lesen sie. Die fünf Zustände gibt es schon; neu sind die Regel, die Wörter und Farben von «hält», «fällt» und «neu», «nicht trainiert» nach 21 Tagen und das Verblassen. |
| K4 | Wochen-Streak | teilweise | M | Wochenziel 1 bis 7 und der Wochen-Ledger stehen. «Gehalten», «volle Wochen» und die Pause-Woche fehlen. |
| K5 | Meilensteine | teilweise | M | Es gibt einen leeren Store und fünf Ids, die mit der Liste nichts zu tun haben. Abgeleitet wird nichts. |
| K6 | Training erfassen | teilweise | L | Entwürfe, «Rückgängig» und der Start-Ablauf stehen. Der Screen zeigt alle Übungen als Karten und speichert beim Verlassen des Felds; «+ Satz» wiederholt den Satz davor mit einem Tap; Bestätigen, Vorausfüllen aus dem letzten Training, Rekord, Abschluss und Rückfrage fehlen. |
| K7 | kg und lb | teilweise | M | Die Einheit ist eine Einstellung für die ganze App. Die Speicherung in Gramm hält; pro Übung und am Satz gibt es nichts. |
| K8 | Übungstypen | teilweise | L | Gewicht und Körpergewicht stehen, dazu «Hilfsgewicht», das K8 nicht nennt. Zeit fehlt ganz. |
| K9 | Pläne, Katalog, Suche | teilweise | L | Plan-Dienst, Katalog (134) und Suche mit Synonymen stehen. Der Pläne-Screen, Ziehen, Wischen, Filter und «zuletzt genutzt» fehlen. |
| K10 | Pause | teilweise | M | Die Speicherung kennt ein offenes Ende schon. Schalter, Rückwirkung und die zwei neuen Leser (Streak, Verblassen) fehlen. |
| K11 | Nachtragen | teilweise | M | Eine Regel, eine Stelle (`closure.ts`), heute ein Tag zurück. Sieben Tage brauchen eine neue Ära und einen neuen Einstieg. |
| K12 | Navigation | teilweise | L | Heute drei Ebenen: Reiter, Bereich, Abschnitt. Die Mechanik darunter (Zurück-Schichten, Sheets, Start-Ablauf) bleibt. |
| K13 | Randlos | teilweise | M | Der Statusbalken ist dreimal auf «nicht randlos» entschieden worden. Prüfen lässt es sich nur auf dem iPhone. |
| K14 | Daten und Start | teilweise | L | Lokal, Backup und Offline stehen. Onboarding hat sieben Schritte statt drei und keinen für die Einheit. Der Datenweg steht in [`datenweg.md`](datenweg.md). |

### K1 – Kennzahl

| Teil | Stand | Entscheid | Stelle im Code |
|---|---|---|---|
| Satz-Score `Last × (1 + Wdh. ÷ 30)` | vorhanden | D150, D172 | `src/core/gym/performance.ts:145-147` |
| Aufwärmsatz von Hand markiert, zählt nicht | vorhanden | D151, D175 | `GymSetRecord.warmUp`; `bestWorkingSet` in `performance.ts:161-171` |
| Übungswert = Mittel der besten drei Arbeitssätze | fehlt | ersetzt D150 | heute der beste Satz: `performance.ts:222-240` |
| Neue Ära in `scoring.gymMetric` | teilweise | D150, D178 | `src/core/gym/metric.ts:41-52` liest nur `repsDivisor` und `comparison`, nie eine Kennung; der Schritt, der die Ära einschaltet, kann keine dritte beginnen (`src/storage/configService.ts:406-454`) |
| Rekord einer Übung | fehlt | – | kein Treffer; der Index `gymSets.by_exercise` steht bereit |

Was im Weg steht: Der Wächtertest `volumeUnscored.test.ts` verbietet in allem, was wertet, die
Namen des Arbeitsvolumens (auch `isWorkingSet` in `performance.ts`) und wird rot, sobald eines
seiner Muster keine Datei mehr trifft: elf Ordner unter `core/`, eine Zeile mit sieben Diensten,
zwei Dateien und zwei Ordner der Anzeige. 38 Golden-Dateien unter `.github/fixtures/wp3-golden/` halten
die Boss- und Gym-Werte von heute fest; 16 davon hängen an der Kennzahl von Stage 5b.

Zwei Fälle löst auch das Mittel der besten drei nicht (gerechnet):

| Fall | bester Satz (heute) | beste drei (K1) |
|---|---|---|
| Schwerer, aber die hinteren Sätze fallen ab (80 × 8/8/8 wird 82,5 × 8/6/5) | +3,1 % | −1,4 % |
| Nur noch der beste Satz wird gemacht (80 × 8/7/6 wird 80 × 8) | 0 % | +2,7 %, obwohl weniger getan ist |

### K2 – Muskelverteilung

| Teil | Stand | Entscheid | Stelle im Code |
|---|---|---|---|
| Rollen je Übung (`muscles`, `primary`) | vorhanden | D87, D93, D171 | `src/core/gym/catalogue.ts:104-280` |
| Anteile aus den Rollen: 100, 70/30, 70/15/15, Kreuzheben 35/35/30 | vorhanden | D92 | `src/core/gym/muscles.ts:61-79` |
| Feste Verteilung je Übung, Summe 100 | fehlt | – | 134 Einträge: 68 mit einer Gruppe, 39 mit zwei, 27 mit drei |
| Schwelle 20 | fehlt | – | mit den heutigen Anteilen lägen 52 Anteile in 26 Übungen darunter |
| Anteil auf dem Satz gespeichert | fehlt | D87, D92 | der Satz trägt heute Gruppen und Hauptgruppen, kopiert vom gespeicherten Übungs-Datensatz, nicht vom Katalog |
| Eigene Übung: Haupt- und Nebenmuskeln | teilweise | D92, D93 | `src/features/gym/ExercisePicker.tsx:237-309`: beliebig viele Muskeln, mehrere Hauptmuskeln |

Was im Weg steht: `ensureExerciseCatalogue` überschreibt einen gespeicherten Übungs-Datensatz nie.
Heute beantworten drei Lesarten die Frage «gehört diese Übung zur Gruppe» (Frage 17): Zustand,
Zählung, Übungsliste, Trend und «zuletzt trainiert» im Zeitraum lesen die Rollen des letzten Tags im
Zeitraum (`exerciseGroups`, `muscleState.ts:148-186`); das Arbeitsvolumen die Rollen des jeweiligen
Tags (`core/gym/volume.ts:78-90`); «zuletzt trainiert» vor dem Zeitraum die Gruppen jedes Satzes
(`gymService.ts` `lastTrainedBefore`).

### K3 – Muskelzustand und Farbe

| Teil | Stand | Entscheid | Stelle im Code |
|---|---|---|---|
| Eine Stelle macht aus der Zahl einen Zustand | vorhanden | D153, D164, D186 | `src/features/gym/muscleState.ts`; Körper, Zeile, Sheet und Übungsdetail lesen sie |
| Trend: letzte 3 gegen die 3 davor | fehlt | ersetzt D172–D175 | heute Median der letzten gegen Median der ersten Tage **im Zeitraum** (30 oder 90 Tage) |
| Band ±2 % | teilweise | ersetzt D180 | heute −2 % bis +1 % auf der gerundeten Zahl (`muscleState.ts:47-49`); die fallende Seite ist schon dieselbe, auf der steigenden zählt heute +2 % schon als «steigt» |
| Zustände | teilweise | D153, D161 | heute: nicht trainiert, zu wenig Vergleich (himmelblau), verbessert (Grün `#00b85b`), gehalten (weiss), zurückgegangen (rot) |
| «Hält» hellgrün, «fällt» Amber, «neu» | fehlt | ersetzt D153, D161 | `src/styles/tokens.css` (`--status-*`, `--body-*`), `STATE_COLOR` in `src/features/body/tokens.ts:126-132` |
| Über 21 Tage «nicht trainiert», Verblassen Tag 10 bis 21 | fehlt | – | die Abstinenz von heute rechnet je Bereich, nicht je Muskel (`core/scoring/abstinence.ts`) |
| Pause friert ein | fehlt | – | kein Leser |
| Farbstärke wächst mit der Verbesserung | vorhanden | D167, D179 | `stateIntensity()` in `features/body/tokens.ts:288-299` |
| Zeitraum 1 Jahr für die Charts | fehlt | – | heute 30 und 90 Tage |
| Leistungstrend | vorhanden | D164, D182 | `shownPerformance()` |

Was im Weg steht: rund 210 Testfälle in 14 Dateien, 11 Golden-Dateien und drei Browser-Prüfungen
(291 Checks) halten die heutige Regel fest. `drawnState` (`bodyVisuals.ts:71-81`) liest den
Zustand aus der Farbe zurück und kann zwei gleichfarbige Zustände («hält» und «neu») nicht
trennen. Die WebGL-Seite liest nur die hellen Werte (`statusPalette.ts`). Ein Prüfprofil mit
allen fünf Zuständen der heutigen Regel gibt es (`seedSheetProfile`, `scripts/verify/lib.mjs:701`,
geprüft in `muscle-sheet.mjs:190`). **Keines zeigt die Zustände nach K3, eine Pause, die der Körper
liest, oder das Verblassen;** Block 2 braucht eines.

### K4 – Wochen-Streak

| Teil | Stand | Entscheid | Stelle im Code |
|---|---|---|---|
| Wochenziel 1 bis 7, nichts vorausgewählt | vorhanden | D192, D197 | Datensatz des Bereichs `gym` (`settings.targetPerWeek`), `OnboardingFlow.tsx:477-511` |
| Woche Montag bis Sonntag | vorhanden | – | `src/core/dates/` |
| Zieländerung gilt ab nächster Woche | teilweise | D127 | der Wochen-Ledger nimmt den Snapshot des Montags (`historyService.ts:409-447`); die Wochenkarte liest das Ziel von heute (`checkInService.ts:275-283`) |
| «Gehalten» (Hälfte, aufgerundet), «voll» | fehlt | – | `src/core/streaks/index.ts:62-74` kennt nur erfüllt und laufend |
| Streak aus gehaltenen Wochen | fehlt | – | die heutige Streak verlangt jedes Wochenziel ganz, samt Laufen, und steht nur auf dem Rang-Screen |
| «Volle Wochen» | fehlt | – | – |
| Woche mit Pause neutral | fehlt | ersetzt D116 teilweise | – |

Was im Weg steht: Die Woche, in der ein Bereich beginnt, trägt heute kein Ziel (D127); bei einem
frischen Start ist das die erste Woche jedes Nutzers (Annahme A9).

### K5 – Meilensteine

| Teil | Stand | Entscheid | Stelle im Code |
|---|---|---|---|
| Aus den Sätzen abgeleitet | fehlt | – | Store `tombstones` leer und ohne Schreiber (D121); der Kommentar am Repository geht von gespeicherten Freischaltungen aus (`src/storage/repositories/journal.ts:27-31`) |
| Liste | fehlt | O1 | `TombstoneId` hat fünf Ids, die mit der Liste nichts gemein haben (`src/core/model/index.ts:975-982`) |
| Übungen der Liste im Katalog | teilweise | – | Muscle-Up fehlt; «Schulterdrücken (Langhantel)» ist `ex_overhead_press`, deutsch «Overhead Press» |
| Nur freie und Körpergewicht-Übungen | teilweise | D188 | das Gerät steht am Katalogeintrag; eine eigene Übung hat keines |

### K6 – Training erfassen

| Teil | Stand | Entscheid | Stelle im Code |
|---|---|---|---|
| Training als Entwurf bis zum ersten Satz | vorhanden | D128, D137 | `src/features/gym/useTrainingLauncher.tsx:34-135`, `gymService.ts` |
| Entfernen mit «Rückgängig» | vorhanden | D131 | `GymSessionScreen.tsx`, `Toast.tsx` |
| Ohne Pläne öffnet «Starten» direkt das freie Training | vorhanden | – | `useTrainingLauncher.tsx:86-88` |
| Eine Übung aufs Mal, Satzzeilen in drei Zuständen | fehlt | – | `GymSessionScreen.tsx` (1189 Zeilen) zeigt alle Übungen als Karten |
| Vorausgefüllt, ein Tap bestätigt | teilweise | – | «+ Satz» speichert mit einem Tap den Satz davor noch einmal (`repeatLastSet`, `gymService.ts:618`); die erste Zeile trägt die Werte vom letzten Mal nur als grauen Platzhalter, gespeichert wird beim Verlassen des Felds |
| Rekord live | fehlt | – | – |
| Umsortieren per Ziehen | fehlt | – | im Repo gibt es keinen Baustein fürs Ziehen |
| «Training fortsetzen» auf Home | teilweise | D129 | der Knopf heisst schon so, sobald heute eine Session besteht, auch nach «Fertig» (`TrainingCard.tsx:101-102`) |
| Abschluss-Screen, freies Training als Plan speichern | fehlt | – | – |
| Sofort in Chart und Körper | vorhanden | D194 | `scripts/verify/today-in-charts.mjs` |
| Plausibilitätsfrage | fehlt | O3 | – |

Was im Weg steht: Das Training ist ein Overlay ohne eigenen History-Eintrag. Die Zurück-Geste des
Browsers nimmt den Screen darunter samt Training weg. Solange es offen ist, wird der Screen
darunter ausgehängt; ist das künftig Home, wird der 3D-Körper bei jedem Training abgebaut und
danach neu aufgebaut.

### K7 – kg und lb

| Teil | Stand | Entscheid | Stelle im Code |
|---|---|---|---|
| Sätze in ganzen Gramm, Einheit nur Anzeige | vorhanden | D84, D130 | `src/core/gym/weight.ts`, `settings.weightUnit` |
| Nur ein geänderter Wert wird geschrieben | vorhanden | D130 | `GymSessionScreen.tsx:250-267` |
| Umschalter am Satz | fehlt | D163 (Backlog) | nur in den Einstellungen (`AreasScreen.tsx:514-520`) |
| Einheit pro Übung | fehlt | – | kein Feld auf Übung, Satz oder Einstellung |
| Ein lb-Wert erscheint unverändert | **hält mit einer Dezimalstelle, sonst nicht** | D130 | `weight.ts:26-33` zeigt lb mit einer Dezimale |

Gerechnet mit den Funktionen des Repos: Alle 6000 lb-Werte von 0,1 bis 600 in Zehntelschritten
kommen unverändert zurück, alle 8000 kg-Werte in Schritten von 0,05 ebenso. Von 400
Viertelpfund-Werten bis 100 lb erscheinen 200 verändert (jedes x,25 und x,75). Die Ursache ist die
einstellige Anzeige, nicht die Speicherung: Mit zwei Dezimalstellen kämen alle zurück. Ein in kg
getippter Wert, in lb gezeigt und neu gelesen, behielte seine Gramm nur in 17 von 800 Fällen;
darum schreibt die App schon heute nur, was sich geändert hat. Folge: Frage 15.

### K8 – Übungstypen

| Teil | Stand | Entscheid | Stelle im Code |
|---|---|---|---|
| Gewicht | vorhanden | D84 | `src/core/gym/load.ts:84-96` |
| Körpergewicht mit Zusatzlast, Körpergewicht am Tag des Satzes | vorhanden | D91 | `load.ts` (`bodyweightOn`, `effectiveLoadGrams`) |
| Hilfsgewicht (zwei Einträge) | vorhanden, in K8 nicht genannt | D91 | `ExerciseLoadType` `assisted` |
| Zeit in Sekunden | fehlt | – | `ExerciseRecord.durationSeconds` ist reserviert und immer leer; ein wertbarer Satz braucht Wiederholungen und Last über null |
| Plank als Zeit | fehlt | gegen D171 | steht als Körpergewicht mal Wiederholungen im Katalog, festgehalten durch `catalogue.test.ts` |
| Körpergewicht eingeben | teilweise | – | nur im Trainings-Screen; das Repository liegt in der Food-Datei (`src/storage/repositories/food.ts:52-86`) |

### K9 – Pläne, Katalog und Suche

| Teil | Stand | Entscheid | Stelle im Code |
|---|---|---|---|
| Plan = Name und geordnete Liste | vorhanden | WP2 | Store `gymPlans`, `src/storage/services/trainingPlanService.ts` |
| Duplizieren | vorhanden | WP2 | nur im Editor eines bestehenden Plans |
| Mit einem Tap starten | teilweise | WP2 | aus der Planwahl; aus der Liste der Pläne lässt sich nichts starten |
| Obergrenze fünf | vorhanden, ohne Entscheid-Nummer | O7 | `GYM.MAX_PLANS` (`src/core/config/constants.ts:226`) |
| Sortieren per Ziehen | fehlt | – | heute Pfeile, begründet mit Tastatur und Screenreader (`PlanEditor.tsx:21-23`) |
| Löschen per Wischen mit «Rückgängig» | fehlt | – | heute Minus-Knopf und «Wirklich löschen?» |
| Katalog | vorhanden | D171, D188 | 134 Übungen; **«Frontheben» ist seit WP3 dabei** (`catalogue.ts:155`) |
| Suche mit Synonymen | vorhanden | D188 | `src/core/gym/search.ts` |
| Filter für Muskel und Gerät | fehlt | – | die Angaben stehen auf jeder Zeile; ein Kommentar sagt, bewusst nicht als Filter (`ExercisePicker.tsx:20-24`), ein Entscheid dazu besteht nicht |
| Zuletzt genutzte zuerst | fehlt | – | aus den Sätzen herleitbar |
| Mehrere Übungen auf einmal hinzufügen | nicht verlangt | – | steht weder in K9 noch in `design.md` §8; heute schliesst das Sheet nach jeder Wahl. Frage 30 |
| Fokus-Fehler in der Suche | **behoben und gesichert** | WP3, B1 | `src/components/index.tsx:487-488`, `:561-588`; `sheet.test.tsx:70`; `scripts/verify/wp3-sheets.mjs` tippt Zeichen für Zeichen, auch in WebKit |

Was im Weg steht: Ein Toast aufs Mal; ein zweites Löschen nimmt dem ersten das «Rückgängig», und
ein Sheet, das sich öffnet, blendet den Toast aus. `exercise-search.mjs` füllt das Feld auf einen
Schlag und kann den Fokus-Fehler nicht sehen; die Prüfung, die ihn hält, läuft heute nur für den
Branch von WP3.

### K10 – Pause

| Teil | Stand | Entscheid | Stelle im Code |
|---|---|---|---|
| Pause als gespeicherter Zeitraum | vorhanden | D116 | Store `pausePeriods`, `src/core/pause/index.ts` |
| Offenes Ende | teilweise | – | `PausePeriodRecord.to` darf leer sein; nur `validateDraft` (`pause/index.ts:105`) verbietet es |
| Schalter | fehlt | – | heute ein Formular mit zwei Daten |
| Rückwirkend | fehlt | gegen D116 | – |
| Streak bricht nicht, nichts verblasst | fehlt | gegen D116 | alle heutigen Leser gehören zu Rating, Boss und Laufen |

### K11 – Nachtragen

| Teil | Stand | Entscheid | Stelle im Code |
|---|---|---|---|
| Eine Regel an einer Stelle | vorhanden | D132, D133 | `src/core/config/closure.ts:142-153` |
| Reichweite als Ära im Snapshot | vorhanden | D132 | `scoring.sessionWindowDays` wird je Tag als Zahl gelesen (`closure.ts:66-68`, `:148-152`); nur der Schritt, der die Ära beginnt, prüft die blosse Anwesenheit (`configService.ts` `marked()`, `ensureSessionWindowEra`) und kann auf einem markierten Gerät keine zweite beginnen |
| Sieben Tage | fehlt | ersetzt D132, D133 | `SESSION_WINDOW_DAYS = 1` |
| Einstieg im Menü | fehlt | – | heute «Heute | Gestern» auf dem Reiter Heute |

Was im Weg steht: Vor dem ersten Snapshot und an Tagen, an denen Gym ausgeschaltet war, ist heute
nichts schreibbar. Ein nachgetragener Satz kann einem späteren den Rekord nehmen; das ist richtig,
weil der Rekord abgeleitet wird.

### K12 – Handling und Navigation

| Teil | Stand | Entscheid | Stelle im Code |
|---|---|---|---|
| Höchstens zwei Taps | fehlt | – | vier Reiter (`src/app/TabBar.tsx`), darunter Bereich und Abschnitt (`src/app/route.ts:46-51`) |
| Öffnet auf Home | teilweise | – | ohne Adresse öffnet «Heute»; mit Adresse der genannte Ort |
| Dock mit Plänen, Start und Erfolgen | fehlt | – | «Pläne» ist ein Abschnitt des Hubs, «Erfolge» gibt es nicht |
| Einstellungen oben rechts | fehlt | – | am Fuss von «Bereiche» (`AreasScreen.tsx:446-538`) |
| Tap auf Muskel oder Zeile öffnet das Detail | vorhanden | D185, D186 | `MuscleModule.tsx`, `GymProgress.tsx` |
| Start tippbar vor dem Körper | teilweise | D182 | der Viewer lädt getrennt; vor dem ersten Screen wartet die App aber auf vier Vorbereitungsschritte (`configurationService.ts:70-101`) |
| Zurück schliesst Schicht um Schicht | vorhanden | D185, D187, D200 | `src/app/backLayer.ts` |

Was bleibt, unabhängig von Reitern: `backLayer.ts`, `stillness.ts`, `Sheet` mit zwei Höhen und
Entwurf, die Mechanik von `useRoute`, `useTrainingLauncher`, die Grenze, hinter der der Körper
lädt. Was ganz an Reitern und Welten hängt: `Route` und sein Parser, `TabBar`, `MainApp`,
`world.ts`, `hubIntent.ts`. Der Körper-Screen leiht heute Klassen von «Bereiche» und «Verlauf»;
wer diese Ordner entfernt, nimmt ihm das Layout.

### K13 – Randlos

| Teil | Stand | Entscheid | Stelle im Code |
|---|---|---|---|
| Viewport unter Insel und Home-Balken | vorhanden | – | `index.html:13` (`viewport-fit=cover`) |
| Kein Balken oben | fehlt | ersetzt D148, D163, D202 | `index.html:17`: Stil `default` |
| Bühne bis an den Rand | fehlt | ersetzt D182 teilweise | `muscleModule.css:22-30`: 55 % der Höhe, unter Kopfzeile und Streifen |
| Dock schwebt | fehlt | – | die Leiste steht im Fluss (`appShell.css:22-32`) |
| Sichere Bereiche als Tokens | vorhanden | – | `tokens.css:449-452` |

Was im Weg steht: Mit randlosem Balken ist die Uhr des iPhones immer weiss; jeder Screen braucht
oben Dunkel (Frage 31). Die Prüfung in der Session sieht die sicheren Bereiche nicht; ob etwas
unter der Insel liegt, zeigt nur das iPhone. Ein neuer Rahmen für den Körper heisst ein neues
Standbild.

### K14 – Daten und Start

| Teil | Stand | Entscheid | Stelle im Code |
|---|---|---|---|
| Lokal, Backup, Offline, Update nur auf Wunsch | vorhanden | D163, D200, D204 | `src/storage/db.ts`, `backupService.ts`, `src/sw/serviceWorker.js` |
| Nichts wird gelöscht | vorhanden | D140, D122 | kein Weg im Produkt löscht einen Store, ausser dem Import |
| Die neue App liest nur, was sie braucht | fehlt | O6 | [`datenweg.md`](datenweg.md) |
| Onboarding in drei Schritten | teilweise | D190–D193, D197 | heute sieben Schritte; der für das Ziel besteht, einer für die Einheit fehlt |
| «Zurücksetzen» | fehlt | – | nur im Auftrag genannt (Block 6) |

---

## Teil 2 – Was wegfällt, bleibt, sich ändert

Gelesen ist jede Datei unter `src/`: 230 Quelldateien (ohne die zwei Bilder des Körpers), dazu
`index.html` und das Manifest, zusammen 232, und 149 Testdateien. **Fällt** heisst: Die
Datei wird gelöscht. **Bleibt** heisst: unverändert, oder nur ihr Aufbau im Test wird angepasst.
**Ändert sich** heisst: Ein Teil fällt, ein Teil bleibt oder wird neu geschrieben. Zeilen sind
gezählt, nicht geschätzt, ausser wo «rund» steht.

Die Urteile setzen die Empfehlung zu O6 **nicht** voraus. Was die eigene Datenbank daran ändert,
steht unter «Was der Datenweg daran ändert».

### Übersicht

| Bereich | Quelldateien / Zeilen | fällt | bleibt | ändert sich | fällt innerhalb von «ändert sich» |
|---|---|---|---|---|---|
| Kern ohne Gym (`src/core` ohne `gym`, `src/domains`) | 47 / 8126 | 30 / 5020 | 7 / 293 | 10 / 2813 | rund 725 |
| Gym, Körper, Messanzeige (`core/gym`, `features/gym`, `features/body`, `features/measure`, `components/BodyRenderer`) | 67 / 15 042 | 6 / 781 | 23 / 3743 | 38 / 10 518 | rund 400 |
| Hülle und übrige Screens (`app`, `components`, `styles`, `i18n`, `sw`, `test`, `testing`, `features` ohne Gym, `main.tsx`, `index.html`, Manifest) | 80 / 16 874 | 33 / 6049 | 23 / 1878 | 24 / 8947 | nicht gezählt: 299 von 760 Texten je Sprache, das Onboarding (1765 Zeilen) wird neu gebaut |
| Speicherung (`src/storage`) | 38 / 8745 | 19 / 3639 | 6 / 1136 | 13 / 3970 | rund 920 |
| **Zusammen** | **232 / 48 787** | **88 / 15 489** | **59 / 7050** | **85 / 26 248** | über 2000 |

| Bereich | Testdateien / Zeilen | fallen | bleiben | werden angepasst oder neu geschrieben |
|---|---|---|---|---|
| Kern ohne Gym | 33 / 5943 | 26 / 5032 | 2 / 91 | 5 / 820 |
| Gym, Körper, Messanzeige | 35 / 7136 | 3 / 411 | 8 / 1465 | 24 / 5260 |
| Hülle und übrige Screens | 31 / 5262 | 9 / 1592 | 12 / 1441 | 10 / 2229 |
| Speicherung | 50 / 16 739 | 28 / 8841 | 5 / 1454 | 17 / 6444 |
| **Zusammen** | **149 / 35 080** | **66 / 15 876** | **27 / 4451** | **56 / 14 753** |

Drei Dinge sagt die Übersicht:

- **Mehr als ein Drittel des Quelltexts geht**, gut 17 500 von 48 800 Zeilen, dazu knapp die Hälfte
  der Tests. Am meisten verliert der Kern ohne Gym (62 % seiner Zeilen), am wenigsten der Gym-Teil
  (5 %).
- **Der Gym-Teil wird nicht gelöscht, sondern umgebaut:** 38 seiner 67 Dateien ändern sich. Dort
  liegt die Arbeit der Blöcke 2 bis 4.
- **In der Speicherung liegt die meiste Testarbeit:** 28 Testdateien fallen, 17 werden neu
  geschrieben. 29 der 50 importieren den Dienst des Rangs (`bossService`), auch Gym-Tests, die ihre
  Aussage über den Rang lesen.

### Was ganz wegfällt

| Ordner oder Datei | Zeilen | Was es war |
|---|---|---|
| `core/scoring` | 1699 | Kurve, 40/60, Ausdauerphase, Abklingen, Tageswert, Skala 1 bis 10, XP |
| `core/ranks`, `core/boss` | 590, 422 | die acht Ränge, die Beförderung in sieben Tagen, der Boss |
| `core/rating`, `core/ledger`, `core/decay` | 281, 88, 154 | Wertung, ihr Ledger, die Abkühlformel |
| `core/running`, `core/trends`, `core/food`, `core/migration` | 306, 170, 24, 178 | Laufen, Trendkurve des Verlaufs, Food, die Frage zum alten Sport-Log |
| `core/dates/editWindow.ts` | 52 | die Fenster der alten Ären; was die neue Regel braucht, steht in `closure.ts` |
| `domains/mental` | 769 | Fragen, Antworten, die Bibliothek der Fragen |
| `domains/sports/SessionSheet.tsx` mit Stil | 287 | Detail eines Laufs oder einer alten Sport-Einheit |
| `features/today`, `features/progress`, `features/ranking`, `features/running` | 1380, 1698, 1791, 424 | die Screens Heute, Verlauf, Rang und Laufen |
| aus `features/areas` | 378 | Bereichswahl, Terminal, Stand eines Bereichs, der Gym-Hub |
| aus `features/gym` | 781 | die Karten des Hubs (`GymOverview`, `MuscleEntryCard`, `TrainingCard`, `RunningWorkoutCard` mit `runningWorkout.css`) und `useGymRating` |
| aus `app` | 123 | `TabBar.tsx`, `hubIntent.ts`, `world.ts` |
| `features/onboarding/OnboardingHero.tsx` | 235 | die zwei Welt-Kacheln mit Beispielwerten |
| `i18n/domainNames.ts` | 20 | die Namen Mind und Gym |
| sieben Dienste der Speicherung | 2267 | `bossService`, `gymRatingService`, `runningRatingService`, `ratingService`, `historyService`, `legacySportService`, `promotionConfirmationService` |
| sechs Repositories | 475 | `answers`, `questions`, `running`, `sportsSessions`, `profile`, `rankEvents` |
| sechs Test-Fixtures | 897 | `legacyFood`, `profiles`, `progressionProfile`, `randomGym`, `replayOutputs`, `updateOutputs` |

Fünf Stores haben schon heute weder Leser noch Schreiber (`rankEvents`, `profile`, `foodEntries`,
`restDays`, `tombstones`); fünf weitere verlieren ihren Leser mit dem Rückbau (`questions`,
`answers`, `sportsSessions`, `runs`, `foodDays`). Neun braucht die Gym-App: `settings`, `domains`
(nur den Datensatz `gym`, er trägt das Wochenziel), `configSnapshots`, `exercises`, `gymPlans`,
`gymSessions`, `gymSets`, `weightEntries`, `pausePeriods`.

### Was bleibt, wie es ist

| Baustein | Stelle | Wofür die neue App ihn braucht |
|---|---|---|
| Zurück-Schichten, Stillstand unter einem Sheet, Update-Erkennung, Vorschau-Erkennung | `app/backLayer.ts`, `stillness.ts`, `serviceWorker.ts`, `preview.ts` | K12, D185, D187, D204. `preview.ts` ändert sich in 1b: Die Vorschau erkennt sich an einer Angabe des Builds, nicht mehr am Namen der Datenbank (`datenweg.md`). |
| Laden mit Halten des Layouts, das Änderungssignal, «heute» über Mitternacht | `app/useLoadable.ts`, `useDataVersion.ts`, `storage/changes.ts`, `app/useToday.ts` | jeder neue Screen |
| Sheet mit zwei Höhen, Entwurf eines Sheets, Toast mit «Rückgängig» | `components/sheetDetents.ts`, `sheetDraft.ts`, `Toast.tsx` | Muskel-Detail, K6, K9. `sheetDraft.ts` verliert beide Aufrufer und bleibt trotzdem: Ein neues Sheet mit Feld braucht ihn (D187). |
| Körper: Modell, Rahmung, Bewegung, Treffer, Licht, Standbild | 11 der 18 Dateien in `features/body`, `BodyRenderer` | Home, Training, Muskel-Detail |
| Messanzeige | `features/measure`, alle 6 Dateien | D181, D184; ihr Schalter zieht in die Einstellungen |
| Suche, Gewicht in Gramm | `core/gym/search.ts`, `weight.ts` | K9, K7. Filter und «zuletzt genutzt» sind Sache der Auswahl, nicht der Suche; `weight.ts` gibt lb mit einer Dezimale genau zurück (Frage 15). Der Katalog `catalogue.ts` bleibt nicht: Er bekommt Verteilung, Zeit und neue Einträge und ist unter «ändert sich» gezählt. |
| Trainingspläne | `storage/services/trainingPlanService.ts` | K9: erstellen, ändern, duplizieren, löschen stehen |
| Repositories für Übungen, Pläne, Sitzungen, Sätze, Snapshots | `repositories/gym.ts`, `configSnapshots.ts`, `base.ts` | der Speicher der neuen App |
| Die Rechnung einer Trainingswoche | `domains/sports/weekProgress.ts` | K4; «gehalten» kennt sie noch nicht |
| App-Icon, Service Worker, Dev-Harness des Körpers | `public/`, `src/sw/serviceWorker.js`, `main.tsx` (`#/dev/body`) | D198, D203; `body.mjs` prüft über den Harness |

### Die grössten Umbauten

| Datei | Zeilen | Was sich ändert | Block |
|---|---|---|---|
| `storage/services/gymService.ts` | 1230 | der Kern der neuen App: Tageswert als Mittel statt bester Satz (K1), die Verteilung auf dem Satz (K2), Rekord über die ganze Zeit (K6), Einheit je Übung (K7), Sekunden (K8), sieben Tage zurück (K11) | 2a, 3a, 5 |
| `features/gym/GymSessionScreen.tsx` | 1189 | zeigt heute alle Übungen und speichert beim Verlassen eines Felds; der Entwurf zeigt eine Übung und bestätigt mit einem Tap. Schreibschlange (`:552`), Entwürfe und «Rückgängig» (`:888-991`) stehen heute in der Komponente selbst; Block 3a löst sie heraus, bevor die Fläche neu entsteht. | 3a, 3b |
| `features/onboarding/OnboardingFlow.tsx` mit Stil | 1765 | sieben Schritte werden drei; neu gebaut | 1b |
| `i18n/de.ts`, `en.ts` | 1814 | 760 Texte je Sprache: 360 bleiben, 255 fallen, 101 werden neu gefasst, 44 sind schon heute ohne Leser | je Block, die fallenden zuletzt |
| `core/model/index.ts`, `core/backup/format.ts` | 986, 473 | hängt an O6 | 1b |
| `storage/services/checkInService.ts` | 674 | rund 160 Zeilen bleiben und ziehen um: die Schreibregel für Sätze und die Trainingswoche. Der Rest ist Mind, Lauf und altes Sport-Log. | 1b |
| `storage/db.ts` | 579 | ohne eigene Datenbank unverändert und darum unter «bleibt» gezählt; mit ihr neu (O6) | 1b |
| `features/areas/AreasScreen.tsx` | 573 | als «Bereiche» fällt er; Wochenziel, Pause, Backup, Sprache, Einheit, Messanzeige, Credits und der Probelauf der Einführung ziehen in die Einstellungen | 1a |
| `core/config/constants.ts` | 493 | rund 330 Zeilen fallen (Rang, Wertung, Laufen, Skala) | 1b |
| `storage/configService.ts`, `services/configurationService.ts` | 454, 336 | Food-Abschaltung, Boss-Gewichte, Fragen und Laufen fallen; der Schritt, der eine Ära anhängt, fällt mit eigener Datenbank (K1 und K11 stehen im ersten Snapshot) und bleibt ohne sie als Muster für K1 und K11 | 1b, 2a |
| `features/pause/PauseSection.tsx` | 326 | heute ein Planer mit zwei Daten und neun Fehlertexten, nur vorwärts; K10 will einen Schalter | 5 |
| `styles/tokens.css` | 598 | ein Satz statt zweier Welten; der Block der Gym-Welt (`:504-598`) fällt, die Bühne und die Zustandsfarben kommen dazu (Vertrag §2) | 1a |

### Was der Datenweg daran ändert

Mit der Empfehlung zu O6 (eigene Datenbank, [`datenweg.md`](datenweg.md)) wird an vier Stellen
kleiner, was ohne sie bliebe oder sich nur teilweise änderte:

| Stelle | Ohne eigene Datenbank | Mit eigener Datenbank |
|---|---|---|
| `db.ts` | 19 Stores und fünf Migrationen bleiben für immer | acht Stores, kein Upgrade; die fünf Migrationen und ihr Test (505 Zeilen) fallen |
| `core/model`, `backup/format.ts` | die Typen von Mind, Food, Laufen und Rang bleiben, weil der Export alle 19 Sammlungen fasst und fünf davon Pflicht sind, drei aus Mind und altem Sport: `questions`, `answers`, `sportsSessions` (`format.ts:371-375`) | nur die Typen der acht Sammlungen; der Export der alten Daten kopiert Zeilen, ohne sie zu deuten |
| Snapshot | trägt weiter Bereiche und Fragen, weil der Import beide Listen in jedem Snapshot verlangt, auch leer (`format.ts:288`); die Boss-Gewichte prüft der Import nicht, sie fallen in beiden Fällen | trägt Wochenziel, Kennzahl und Nachtrag-Fenster |
| Kennzahl und Schreibfenster | drei Ären der Kennzahl und zwei des Fensters für immer lesbar | eine Kennzahl, ein Fenster ab dem ersten Tag; die Vorschau wechselt dafür ihre Datenbank, wo K1 und K11 dazukommen (`plan.md`) |

Was in beiden Fällen gleich bleibt: Kein Store wird gelöscht, und die Datei, die der alte Build
schreibt, bleibt für ihn gültig.

### Was der Compiler nicht sieht

Der Rückbau hat Stellen, an denen `tsc -b` grün bleibt und trotzdem etwas bricht, und Stellen, an
denen ein Name in die Irre führt.

| Stelle | Was geschieht |
|---|---|
| `tsconfig.app.json` prüft die Tests mit und verbietet unbenutzte Importe | Eine Datei kann nur im selben Schritt gehen wie ihre Tests und alle, die sie importieren. Der Fall von `bossService` ist darum ein einziger Schritt mit 29 Testdateien. |
| `core/gym/volumeUnscored.test.ts:38-57` | Der Test zählt auf, was das Arbeitsvolumen nicht lesen darf: elf Ordner unter `core/`, eine Zeile mit sieben Diensten (`:51`), zwei Dateien und zwei Ordner der Anzeige. Für jedes Muster verlangt er mindestens eine Datei (`:73-77`). Mit der letzten Datei eines Musters wird `npm run test` rot, bei grünem Compiler: bei den Diensten mit `checkInService.ts` (Schritt 9). |
| CSS ist global | Bleibende Screens leihen Klassen aus fallenden Stylesheets, ohne sie zu importieren: `.areas__scroll` (`MuscleModule.tsx:127`), `.areas__addRow` (`TrainingPlansSection.tsx:94`), `.progress__ranges`. Dazu liest `SessionSheet.tsx` (fällt in Schritt 5) `.session-sheet__hint` aus `running.css` (fällt in Schritt 2). `.credits__links` liegt in `muscleModule.css:417`. `GymMusclesScreen.tsx:13-14` importiert `areas.css` und `progress.css`. |
| Ein fehlendes Stylesheet hinter `import './x.css'` | meldet der Compiler nicht; es fällt erst im Build und im Test auf. |
| `styles/contrast.test.ts:94` | wirft schon beim Laden, wenn der Block `[data-world="gym"]` fehlt. Tokens und Test ändern im selben Schritt. |
| `styles/designRules.test.ts` | hält sieben Dinge fest, die der Vertrag ändert: die Ausnahme für das Rangabzeichen (`:84`, `:109-116`), «eine Muskelfarbe ist ein Punkt und sonst nichts» (`:140-155`), nur die Systemschrift (`:197-217`, O8), den Kartenradius 22 px (`:244-250`), die Liste der Schriftgrössen (`:177-184`), die Ausnahmen des Onboardings (`:188-195`), die Farbwerte in `index.html` und im Manifest (`:118-127`). |
| Tests lesen aus `docs/` und Dateien | Von den 19 Prüfdateien unter `docs/wp3/` lesen Unit-Tests fünf (`stage5b`, drei aus `kurve`, eine aus `stage7d`), zwei Suites zwei derselben; `typography.test.ts:147-159` liest `RunningOverview.tsx` als Datei; `scripts/verify/update-live-outputs.mjs:47-50` kopiert `fixtures/updateOutputs.ts` zur Laufzeit und bricht, sobald die Datei fällt. |
| «Running» heisst zweierlei | `loadRunningWorkout`, `RunningWorkoutCard` und die Texte `workout.running.*` meinen das **laufende Training**, nicht das Laufen. Die Funktion und die Texte bleiben. |
| «Ledger» heisst zweierlei | `core/ledger` ist der Ledger der Wertung und fällt. Die Regel «das Wochenziel einer Woche kommt aus dem Snapshot ihres Montags» (D127) steht nur in `historyService.ts:409-447`, das auch fällt. K4 braucht sie; sie muss vorher in den Kern. |
| Die Schreibregel für Sätze wohnt beim Mind-Check-in | `gymService.ts:42` liest `assertSessionWritable` aus `checkInService.ts:194-216`. Die Datei kann nicht als Ganzes fallen. |
| Ein Satz braucht den Bereich `gym` | Speichern verlangt im Snapshot des Tages einen Eintrag `gym, enabled` (`checkInService.ts:184-191`). Der Datensatz trägt, auch wenn «Bereiche» als Screen weg ist. |
| Jeder neue Snapshot trägt Fragen und Boss-Gewichte | `configService.ts:29-43`, `core/config/snapshot.ts:67-132`. Jede neue Gym-Sitzung verweist auf einen Snapshot, der sie trägt; geschrieben wird er, wenn sich die Konfiguration geändert hat (`configService.ts:201-203`). |
| Das Körpergewicht liegt in der Food-Datei | `repositories/food.ts:52-85`. Die Datei fällt nicht, sie wird umbenannt. |
| Der Wochenziel-Wähler liegt beim alten Sport | `domains/sports/TargetPicker.tsx` mit den Texten `onboarding.sport.*`. Er bleibt und zieht um. |
| Der Streak-Code rechnet anders | `core/streaks/index.ts:34-74`: `mentalStreak` zählt Mind-Tage und fällt; `sportsStreak` zählt Wochen, in denen **alle** Quoten erfüllt sind, und kennt schon «die laufende Woche bricht nicht». Sein Aufrufer `ratingService.ts:132-140` fällt in Schritt 8. K4 schreibt die Regel neu und kann `sportsStreak` als Ausgangspunkt nehmen; darum ist die Datei unter «ändert sich» gezählt. |
| `replayPerformance.test.ts` fällt mit der Wertung | `CLAUDE.md` nennt ihn als Mass, bevor etwas zwischengespeichert wird. Für den Leseweg der Gym-Daten gibt es danach keine Messung; `lastTrainedBefore` liest alle Sätze (`gymService.ts:1203`). Block 2a misst neu. |
| `tombstones.test.ts:108-118` | wird rot, sobald irgendetwas ausserhalb der Speicherung Meilensteine liest oder schreibt. K5 leitet sie ab; der Test und der leere Store gehen mit dem Datenweg. |
| Drei Tests nageln Schema 5 und Format 3 als Zahl fest | `tombstones.test.ts:121-122`, `warmUp.test.ts:326-330`, `backupPlans.test.ts:46-47`. Sie werden mit Absicht rot, wenn O6 eine der Zahlen bewegt. |

### Reihenfolge des Rückbaus

Die Regel für jeden Schritt: Danach ist `tsc -b` grün, und `npm run test` endet mit 0. Die Schritte
gehen von der Oberfläche nach innen, weil jede Schicht von der darüber gelesen wird.

**Vorher, in Block 1a.** Die neuen Wirte stehen, bevor ein alter Screen fällt:

| | Was | Warum zuerst |
|---|---|---|
| a | Home trägt den Körper, die Zeilen, den Start eines Trainings und den Wochenstand; «Pläne» trägt die Trainingspläne; die Einstellungen tragen Wochenziel, Pause, Backup, Sprache, Einheit, Messanzeige, Credits und in der Vorschau «Einführung ansehen». | `AreasScreen.tsx` ist heute der einzige Wirt all dieser Dinge, `GymTerminal.tsx` der einzige der Pläne. |
| b | Die geliehenen Klassen liegen an einem bleibenden Ort; `features/gym` importiert kein Stylesheet von Bereiche oder Verlauf mehr. | sonst verliert das Muskel-Modul mit den Ordnern sein Layout. |
| c | Die Adressen nach Vertrag §15; die Reiterleiste und ihre Tokens sind weg (`gym.css:156-158`, `GymSessionScreen.tsx:663` lesen sie). | K12 |
| d | Ein Satz Tokens; `world.ts` und seine vier Aufrufer; `contrast.test.ts` im selben Schritt. | Vertrag §2 |

**Der Rückbau, in Block 1b:**

| Nr. | Schritt | Was im selben Schritt mitgeht |
|---|---|---|
| 1 | Was heute schon tot ist: zwei Sammeldateien ohne Leser (`core/scoring/index.ts`, `core/food/index.ts`), drei Konstanten, `sportsTargetOf`, drei Fenster-Funktionen in `dates/editWindow.ts`, `overlapsRange` | `dates.test.ts:294-330` |
| 2 | Laufen in der Oberfläche: `features/running`, `areas/RunningTerminal.tsx` | `breakTiles.test.tsx:10`, `typography.test.ts:147-159` |
| 3 | Mind-Terminal und Verlauf: Stand eines Bereichs, Bereichswahl; `features/progress`; danach `core/trends` | vier Tests der Screens, `trends.test.ts`, `designSystem.test.tsx:3-5`, `AreasScreen.tsx:48` ohne den Import von `progress.css`, die Zeile für `trends` in `volumeUnscored.test.ts` |
| 4 | Rang: `today/BossSummary.tsx`, dann `features/ranking` ohne `RankBadge.tsx` (das Onboarding liest es bis Schritt 7); `App.tsx` und `useMomentum.ts` ohne Boss-Gewichte | `rank.test.tsx` |
| 5 | Heute: `features/today`; `domains/sports/SessionSheet.tsx` | zwei Tests von Heute, `sheetBack.test.tsx` ohne Frage und Lauf, `pause.css:178-201` |
| 6 | Bereiche und Hub: der Rest von `AreasScreen.tsx`, `GymTerminal.tsx`, `hubIntent.ts`; die vier Karten des Hubs und `useGymRating.ts`; ihr Stil (`gymHub.css:1-187`, Teile von `gym.css`) | `hubPlans.test.tsx`, `gymHub.test.tsx`, `muscleCardFresh.test.tsx`, `breakTiles.test.tsx` |
| 7 | Onboarding in drei Schritten (K14), `OnboardingHero.tsx` weg; `applyOnboarding` nimmt Wochenziel und Einheit | `OnboardingFlow.test.tsx` neu; der Aufbau jedes Tests, der ein Gerät einrichtet (37 Testdateien der Speicherung, dazu `useMomentum.test.tsx` und `workoutScreen.test.tsx`) |
| 8 | Die Dienste der Wertung, in dieser Folge: `bossService` mit `replayOutputs` und `updateOutputs`; `gymRatingService` und `runningRatingService`; `promotionConfirmationService`; `ratingService`; `historyService`; `legacySportService` | bei `bossService` 20 fallende und 9 gekürzte Testdateien; danach `rating.integration`, `sports.verify`, `legacySport`, `history`, `food`, `wellbeing`, `legacySportReach`, dazu `backup.test.ts` und `backupCompat.test.ts` ohne `loadHistory`, `loadProgression` und `applyLegacySportChoice`; `configurationService.ts` ohne `ensurePromotionConfirmation` und `legacySportPrompt`; `useMomentum.ts` ohne `applyLegacySportChoice` und `LegacySportChoice`. **Vor `historyService`:** die Montags-Regel des Wochenziels (D127) in den Kern. |
| 9 | `checkInService.ts` teilen: Schreibregel und Trainingswoche an einen eigenen Ort, dann der Rest weg. Dazu die fallenden Teile von `core/config/closure.ts` und `dates/editWindow.ts` ganz. | `checkIn.test.ts` neu (55 Fälle, fast alle Mind); angepasst: `trainingPlans`, `warmUp`, `workoutFlow`, `gym`, `changes`, `gymMetricEra`, `pause`, `backup` und `resilience` (liest `saveAnswer` und die Repositories von Fragen und Antworten; bleibt ohne sie); die Zeile der Dienste in `volumeUnscored.test.ts` (`:51`) |
| 10 | Konfiguration: `configService`, `configurationService`, `core/config/snapshot.ts` ohne Boss-Gewichte und ohne `gymCurveOf`, der fallende Teil von `core/domains` und von `constants.ts` | `configuration.test.ts`, `keptBoundaries.test.ts`, `domains.test.ts`, `fixtures/trainingProfile.ts` |
| 11 | Der Kern der Wertung: `core/running`; `ledger`, `rating`, `decay`; `trainingRating`, `abstinence`, `endurance`, `decayTier`, `xp`; `performanceCurve` (zuerst `gymCurveOf`, `gymScoringKey` und `gymPerformanceInWindow` aus `core/gym` lösen, rund 90 Zeilen); `ranks/confirmation` mit `repositories/settings.ts` ohne `promotionConfirmation`, `ranks/progress`; `core/boss`; `ranks/index`; `dayScore`, `food/adherence`; `mentalStreak` aus `core/streaks` | die Tests dieser Ordner (der grösste Teil der 26 fallenden des Kerns); `migration.test.ts` ohne `runningPerformance`; mit der letzten Datei jedes Ordners seine Zeile in `volumeUnscored.test.ts`; `.github/fixtures/stage2/` verliert den letzten Leser |
| 12 | Mind und altes Sport-Log im Kern: `domains/mental` (sechs Dateien), `core/migration/legacySport.ts`, `core/scoring/scale.ts` (liest `AnswerControls.tsx`) | `questionLibrary.test.ts`; `migration.test.ts` ohne `yesterdayWordingOf` |
| 13 | Der Datenweg nach O6: Schema, `core/model`, `backup/format.ts`, `backupService`, die sechs Repositories, `food.ts` und `journal.ts` ohne ihre toten Teile | `storage.test.ts`, die drei Backup-Tests, `migration.test.ts`, `tombstones.test.ts` |
| 14 | Fixtures der Tests ohne Leser, dann die Mappen unter `.github/fixtures/` ohne Leser (Teil 3) | `changes`, `gymMetricEra`, `stage5bImportFile`, `stage5bProfiles` brauchen vorher ein Gerät ohne `profiles.ts` |
| 15 | Verwaistes: `StaleNotice`, `focusTarget`, die Kacheln der Wertung (`MetricBar`, `MetricTile`, `MetricBoard`), Icons ohne Nutzer, `RankBadge.tsx`, `i18n/domainNames.ts`, die Tokens aus Vertrag §2.6, die nichts mehr liest. Was Körper, Zeilen und Muskel-Sheet lesen (die Status-, Daten- und Körpertöne), fällt erst in 2b mit seinen Nachfolgern. | `noticeTargets.test.ts`, `format.test.ts`, die Ausnahme für das Rangabzeichen in `designRules.test.ts` |
| 16 | Die Texte, zuletzt: 255 fallende und 44 tote Schlüssel je Sprache | Der Typ der Schlüssel macht jeden vergessenen Leser zum Compilerfehler; darum geht dieser Schritt erst, wenn alles andere weg ist. |

Die Schritte 2 bis 5 sind voneinander unabhängig, bis auf `running.css`: Es bleibt in Schritt 2
stehen, bis `SessionSheet.tsx` in Schritt 5 fällt. Die Schritte 8 bis 12 gehen von der Speicherung
nach innen: erst die Dienste, dann Check-in und Konfiguration, die den Kern lesen, dann der Kern,
zuletzt Mind, dessen Bedienelemente die Skala lesen. Schritt 8 beginnt mit dem grössten Stück des
ganzen Rückbaus und lässt sich nicht kleiner schneiden: `bossService` importiert jeden anderen
Dienst der Wertung und wird selbst von 29 Testdateien importiert.

### Was beim Umbau im Gym-Teil auffällt

Diese Befunde ändern keinen Entscheid; sie sagen, wo ein Block mehr findet, als das Konzept nennt.

| Befund | Stelle | Betrifft |
|---|---|---|
| Zustand, Zahl, Linie und Lücke einer Gruppe hängen am geladenen Zeitraum (30 oder 90 Tage). K3 will den Zustand unabhängig vom Schalter. | `features/gym/useGymHistory.ts:84`, `muscleState.ts:214-219` | 2a, 2b |
| Sätze speichern Gruppen und Hauptgruppen, aber keinen Anteil. K2 braucht ein Feld auf dem Satz. | `gymService.ts:590-595` | 2a |
| Die Kennzahl-Ära wird an zwei Feldern erkannt, nie an einem Namen; jeder unbekannte Vergleich liest sich als Median. K1 braucht ein eigenes Merkmal: als erste Kennzahl der neuen Datenbank, damit eine spätere Änderung eine Ära sein kann, oder ohne eigene Datenbank als Ära. | `core/gym/metric.ts:41-52` | 2a |
| Ein Rekord über die ganze Zeit fehlt; es gibt nur «zuletzt». | `gymService.ts:409-427` | 2a, 3b |
| Der Weg über Pfund hält eine Dezimalstelle: 46,25 lb erscheint als 46,3. | `core/gym/weight.ts` | 3a (K7) |
| Der Typ «Hilfsgewicht» hat zwei Einträge im Katalog; K8 nennt ihn nicht (Frage 16). | `core/model/index.ts:570` | 3a |
| Ein Training pro Tag ist eingebaut. | `gymService.ts:848-850` | Annahme A3 |
| Den Umschalter der Ansicht, den Leistungstrend und das gewichtete Mittel einer Gruppe gibt es schon. | `BodyViewer.tsx:625-640`, `muscleState.ts:264-292`, `core/gym/performance.ts:457-462` | 2b wird kleiner |
| «Frontheben» steht im Katalog (`ex_front_raise`); das Konzept nennt es als fehlend. Muscle-Up fehlt. | `core/gym/catalogue.ts:155` | 4 |
| Das Standbild des Körpers gilt für eine Rahmung. Jede neue Bühne braucht ein neues; für den Ausschnitt im Training und die Nahsicht im Muskel-Detail gibt es keines. | `tools/render-body-preview.mjs:47`, `features/body/framing.ts:40-54` | 1a, 2b, 3a |
| Zwei Felder der Gym-Geschichte (`comparisons`, `recent`) liest kein Screen; nur Tests lesen die Kette «Tag gegen Vortag». | `gymService.ts:945-947`, `:1183-1184` | 2a räumt auf |

---

## Teil 3 – Prüfungen: was den Sinn verliert, was an die Stelle tritt

### Stand heute

| | Zahl | Quelle |
|---|---|---|
| Unit-Tests | 150 Dateien laufen, 2546 Tests; zwei Berichtsdateien sind übersprungen | Lauf dieser Session am 7.12.2026: `tsc -b` und `npm run test` enden mit 0 |
| Browser-Suites in `npm run verify` | 44, mit 5991 Prüfungen in Chromium | die Liste: `scripts/verify/run-all.mjs:74-110`; die Zahl: der letzte volle Lauf bei `a8c5f95` (5989, `docs/wp3/aufraeumen/README.md:272`) und zwei Prüfungen, die D204 in `release` dazugab |
| davon auch in WebKit | 6, mit 1287 Prüfungen beim Lauf von `e185f91` | `scripts/verify/lib.mjs:20` |
| Skripte im Ordner | 68 | 24 davon stehen nicht im Lauf: der Harness, dazu Bilder, Messungen und Einmal-Beweise einzelner Blöcke. Eines davon, `pruefdaten-plan.mjs`, ist ein Datenmodul, das Unit-Tests lesen (`fixtures/progressionProfile.ts:10`, `progressionProfile.test.ts:11`); es fällt erst nach ihnen. |
| Golden-Dateien und Fixtures | 61 Dateien, 6,4 MB | `.github/fixtures/` |
| Workflows | `verify-wp3.yml` (bei Push nur für den Branch von WP3, dazu von Hand), `deploy.yml` (startet bei zwei Branches und von Hand; veröffentlichen kann nur der Default-Branch) | `.github/workflows/` |

**Auf `claude/momentum-wp4` läuft heute bei einem Push kein Workflow.** Ein Push dorthin ist auf
GitHub ungeprüft, bis ein Workflow den Branch nennt; von Hand lässt sich `verify-wp3.yml` auf dem
Branch starten (`workflow_dispatch`, `:31`). Der Plan legt `verify-wp4.yml` darum in Block 1a.

### Die 44 Browser-Suites

| Urteil | Suites | Prüfungen | Welche |
|---|---|---|---|
| verliert den Gegenstand | 17 | 983 | `phase2`, `phase2-a11y`, `phase2-legacy`, `phase3`, `phase3-a11y`, `phase41`, `phase41-a11y`, `phase5`, `phase5-a11y`, `phase7`, `phase7-a11y`, `terminal`, `stage4-shots`, `wp2-2-shots`, `wp3-stage3`, `wp3-stage4`, `stage5b-import-check`. Die Regeln von `terminal` (Adressen) und `wp3-stage3` gehen in neue Prüfungen ein (unten, «Was an die Stelle tritt»). |
| wird neu geschrieben | 23 | 4454 | `phase4`, `phase4-a11y`, `muscle-sheet`, `muscle-card`, `onboarding-7e`, `phase8`, `phase8-a11y`, `geometry`, `release`, `release-proof`, `wp2-1-shots`, `wp3-reload`, `wp3-midnight`, `wp3-stage1`, `wp3-stage2`, `wp3-stage5b`, `design-system`, `back-sheets`, `update-in-place`, `gym-muscles`, `farbregeln`, `today-in-charts`, `access-wp3` |
| bleibt | 4 | 554 | `wp3-sheets`, `exercise-search`, `body-reach`, `body` |

Gezählt ist nach dem Lauf; die Zahl einer Suite ist die ihrer Prüfungen dort. Vier Suites stehen
unter «neu geschrieben», obwohl ihr Screen fällt oder bleibt: `muscle-sheet` hält Zeitraum,
neutrale Balken und das Band von heute fest, `phase4-a11y` den Trainings-Screen von heute und den
Hub, `muscle-card` die Regel D168/D199 (sie gilt auf Home weiter), `onboarding-7e` «nichts gewählt,
‹Weiter› wartet» (gilt weiter). Von den 330 Prüfungen in `wp3-sheets` fallen rund 140 mit den
Sheets von Mind und Laufen.

«Bleibt» heisst auch hier: Der Einstieg ändert. 40 der 44 Suites richten das Gerät über das
Onboarding von heute ein (`lib.mjs:79-107`), und der Weg zum Gym führt über den Reiter «Bereiche»
(`lib.mjs:265-270`). Nach Block 1a läuft darum keine Suite von WP3 mehr unverändert, ausser `body`,
das nur den Dev-Harness braucht.

Was aus den Suites von WP3 weitergetragen wird, weil es eine Regel prüft, die bleibt:

| Regel | Heute geprüft in | Trägt weiter als |
|---|---|---|
| Jedes Zeichen in jedem Feld eines Sheets kommt an, und der Fokus bleibt (K9) | `wp3-sheets` (330 Prüfungen, auch in WebKit; rund 140 davon in den Sheets von Mind und Laufen) | dieselbe Suite ohne Mind und Laufen, um die neuen Felder ergänzt |
| Körper, Zeile und Sheet zeigen dieselbe Zahl und denselben Zustand | `muscle-sheet`, Teil 1 | dieselbe Suite mit den Erwartungen von K3, dazu Home |
| Kein Weichzeichner über dem Körper; unter einem Sheet entsteht kein Bild; ohne WebGL die Ersatzdarstellung; ein verlorener Kontext | `gym-muscles`, `muscle-sheet` | eine Suite «Körper auf Home» |
| Zehn von zehn Gruppen sind tippbar, kein Tipp dreht | `body-reach`, `body` | unverändert; das Raster hängt an der neuen Bühne |
| Text hält 4,5:1 an den gerenderten Pixeln, nichts ist abgeschnitten, bei vier Breiten | `design-system` (`look()`), `geometry` | dieselbe Messung über die neuen Screens |
| Tippflächen, weniger Bewegung, weniger Transparenz, Vergrössern nie gesperrt | `access-wp3` | dieselbe Messung über die neuen Screens |
| Ein Entwurf schreibt nichts; «Rückgängig» setzt dieselben Zeilen zurück; «Fertig» | `wp3-stage2`, `wp2-1-shots` | Suite des Trainings |
| Was heute gespeichert ist, steht sofort im Chart | `today-in-charts`, `wp3-reload` | Suite des Trainings, mit dem Körper |
| Ein offenes Training über Mitternacht | `wp3-midnight`, Szenarien 7 und 8 | Suite des Nachtragens |
| Suche: Synonyme, Umlaute, zwei Wörter, Englisch | `exercise-search` | dieselbe Suite, dazu Filter und «zuletzt genutzt» |
| Kaltstart, Offline, Backup und Wiederherstellen, erster Besuch ohne Update-Hinweis (D204) | `release`, `release-proof` | Suite der Freigabe |
| Update unter einer Adresse, jeder Datensatz bleibt, ein zweites Laden schreibt nichts | `update-in-place` | neu nach O6: Die alte Datenbank ist nach dem Update unverändert |

Diese Prüfungen halten heute das **Gegenteil** dessen fest, was WP4 will, und werden mit Absicht
rot:

| Prüfung | Hält fest | WP4 |
|---|---|---|
| `wp3-reload.mjs:321-322`, `muscle-sheet.mjs:282`, `farbregeln.mjs:690` | Zahl und Zustand wechseln mit dem Zeitraum | K3: Der Schalter betrifft nur die Charts (Vertrag §7) |
| `muscle-sheet.mjs:227` | Die Balken des Volumens sind neutral | Balken in der Muskelfarbe (`design.md` §6.3, Vertrag §7) |
| `design-system.mjs:816` | Die Linie ist neutral, ohne Zahl daneben | Linie in der Muskelfarbe, der Endwert neben dem Endpunkt (`design.md` §6.3, Vertrag §7) |
| `release-proof.mjs:45`, `:179-187` | Vor Muskelgruppen lädt keine Adresse den Körper; die Muskelfarbe ist nur ein Punkt | Home ist der Körper; die Linie trägt die Muskelfarbe |
| `wp2-1-shots.mjs:135` | Eine Zeile wandert über einen benannten Pfeil nach oben | K9: Sortieren per Ziehen, keine Pfeile |
| `phase8.mjs:126-142` | Eine Pause, die gestern beginnt, wird abgelehnt; 29 Tage auch | K10, O10 |

### Der Harness

| Trägt unverändert | Stelle |
|---|---|
| Zählen und Schlusszeile, Start des Browsers, Chromium und WebKit | `lib.mjs:6-37` ohne die Liste `WEBKIT_SUITES` (`:20`), die `terminal` und `muscle-card` nennt und neu gefasst wird |
| Abgeschnittenes, Tippflächen, Warten bis nichts mehr läuft, Kontrast an den Pixeln | `lib.mjs:348-423`, `:878-974` |
| Ein Finger, der sich nach der Uhr bewegt; eine Geste mit geschriebenen Zeiten | `lib.mjs:284-312`, `muscle-sheet.mjs:169-183` (nur Chromium) |
| Was der Körper je Gruppe zeichnet | `muscle-sheet.mjs:156-157` |
| Lesen der Datenbank anhalten, freigeben oder scheitern lassen | `muscle-card.mjs:56-57` |
| Jeder Store als Zeilen; was im Cache des Workers liegt; zwei Builds unter einer Adresse | `update-in-place.mjs:58-103`; der Server der zwei Builds ist heute `vite preview` (`:63`), den `CLAUDE.md` für Prüfungen verbietet (D163, D200): Er wird auf `pages-server.mjs` umgestellt, bevor die Prüfung weiterträgt |
| Der Server, der wie GitHub Pages serviert; der Lauf mit Tabelle und Exit-Code | `pages-server.mjs`, `run-all.mjs` ohne die Liste |

| An das Heutige gebunden | Stelle | Folge |
|---|---|---|
| Einrichten über das Onboarding | `lib.mjs:47-107` | neu mit dem Onboarding in drei Schritten (Block 1b); bis dahin richtet 1a über das alte ein |
| Weg zum Hub und zu Muskelgruppen | `lib.mjs:126-129`, `:265-270` | neu in 1a |
| Seeds | `lib.mjs:426-770` | schreiben Antworten, Läufe und Sätze ohne Anteil je Gruppe (K2); die fünf Zustände des Sheet-Profils sind die der alten Regel |
| Name der Datenbank | 62 Stellen `indexedDB.open('momentum')` in 31 Dateien | jeder Seed, sobald O6 den Namen ändert; an eine Stelle ziehen |
| Der «Live»-Stand | `run-all.mjs:55` baut `e30becd` | Live ist seit dem 18.11.2026 der Release von WP3. Der Commit fehlt im Klon dieser Session; die zwei Suites, die ihn brauchen, lassen sich hier nicht bauen. |
| Feste Uhr | sechsmal kopiert (`berlinNoon()`) | an eine Stelle ziehen |
| Die Töne des Körperbilds in CIELAB | `body-tones.mjs:15-33` | an die Bühne von 7B gebunden (Bänder, der dunkle Grund der Gym-Karte) und teilt nach Grün und Rot; neu für die Bühne von 1a und für Amber |

### Golden-Dateien und Fixtures

| Mappe oder Datei | Dateien, Grösse | Nach dem Rückbau |
|---|---|---|
| `stage2/` | 5, 2,0 MB | ohne Leser; fällt |
| `stage4/activation.json` | 1 | ohne Leser; fällt |
| `wp3-golden/*.boss.json` | 27, 2,3 MB | ohne Leser; fallen |
| `wp3-update/` ohne das Profil | 4 | ohne Quelle; fallen |
| `wp3-golden/*.gym.json` | 11, 0,6 MB | **gemischt.** Sie halten Übungstage fest (das bleibt) und den gezeigten Zustand je Gruppe (das regelt K3 neu). Ohne Neufrieren überleben sie K3 nicht. |
| `stage5b/` | 8 und eine Notiz, 1,0 MB | ohne Leser; fallen. Ihr einziger Leser `stage5bLegacy.test.ts` liest `bossService` und `randomGym`, die in Schritt 8 fallen. |
| `rc2-export.json`, `rc2-synthetic.json` | 2 | behalten einen Leser, solange alte Backups eine Antwort bekommen (O6) |
| `README.md` der Mappe | 1 | wird neu geschrieben |
| `wp3-update/live-profile.json` | 1, 222 kB | **bleibt als Eingabe:** ein volles Altgerät mit jedem Store, für die Prüfung des Updates und des Exports der alten Daten |
| 19 Prüfdateien unter `docs/wp3/` | je 113 bis 237 kB | nicht unter den 61 gezählt. Unit-Tests lesen fünf, ihre Leser fallen mit der Wertung; `stage5bImportFile.test.ts` bleibt als Muster |

46 der 61 Dateien verlieren sicher jeden Leser (5,5 MB). Für die 11 gemischten gilt mit der
Empfehlung zu O6: Die neue Datenbank kennt keine Tage der alten Kennzahlen, also auch keinen Leser
für ihre Fixierung, und sie fallen mit. Ohne die Empfehlung bleiben sie, und die Zustandsspalte
wird in Block 2a neu gefroren.

**Neu in Block 2a:** ein Prüfprofil als Code und seine Golden-Dateien. Vorbild ist
`fixtures/trainingProfile.ts`, das 16 Wochen Gym erzeugt; die Datei selbst bleibt nicht, weil sie
Boss-Gewichte, Mind und Food schreibt und ein Backup im Format 3 baut. Das neue Profil hält: Übungswerte nach K1, Anteile nach K2, die fünf
Zustände mit Verblassen und Pause nach K3, Streak und volle Wochen nach K4. Block 5 ergänzt die
Meilensteine.

### Unit-Tests, die eine Regel von gestern halten

| Test | Regel von heute | Ersatz | Block |
|---|---|---|---|
| `designRules.test.ts` | sieben Stellen (Teil 2, «Was der Compiler nicht sieht») | dieselbe Datei gegen den Vertrag: ein Satz Tokens, die neue Skala, kein `backdrop-filter`, die Schrift nach O8 | 1a |
| `contrast.test.ts` | zwei Welten, je gegen ihren Grund | jede Paarung aus Vertrag §2; die Zahlen aus `werkzeug/kontrast.py` sind die Erwartung | 1a |
| `statusPalette.test.ts` | vier Statusfarben an einer Stelle | die vier fallen in 2b mit ihren Nachfolgern; dann drei Zustandsfarben an einer Stelle | 2b |
| `muscleState.test.ts`, `farbregeln.mjs` | Band −2 % bis +1 %, Rot für «fällt», die fünf Zustände der alten Regel | K3: Regel, Wörter und Farben der fünf Zustände, Band auf der gezeigten Zahl, Amber, Verblassen, Pause | 2a, 2b |
| `core/pause/pause.test.ts:75-94` | eine Pause beginnt nie in der Vergangenheit, braucht ein Ende, höchstens 28 Tage | K10, O10: Schalter, rückwirkend | 5 |
| `catalogue.test.ts:55` | Plank ist Körpergewicht | K8: Zeit (Frage 16) | 3a |
| `volumeUnscored.test.ts` | elf Ordner unter `core/`, eine Zeile mit sieben Diensten, zwei Dateien und zwei Ordner der Anzeige lesen das Volumen nicht | die Ordner, die es dann noch gibt; die Regel (D152) bleibt für alles, was einen Zustand bestimmt | 1b |
| `replayPerformance.test.ts` | was der Replay der Wertung kosten darf | was das Laden der Gym-Daten kosten darf | 2a |
| `p8Reversal.test.ts` | ein erlaubter Eintrag nimmt keine Belastung zurück | entfällt: Nichts wird mehr belastet. An seine Stelle tritt: Ein Nachtrag ändert Streak und Zustand so, als wäre er am Tag selbst erfasst (A11). | 5 |
| `tombstones.test.ts` | niemand liest oder schreibt Meilensteine | ein Meilenstein steht in keinem Store und verschwindet mit seinem Satz | 5 |
| `changes.test.ts`, «Laden schreibt nicht» | Rang, Verlauf und Heute schreiben beim Laden nichts | dasselbe für Home, Muskel-Detail, Pläne und Erfolge | 1b |

### Was an die Stelle tritt

Jede Zeile nennt eine Prüfung, die Konzept, Design oder Auftrag verlangen, und woraus sie wächst.
Die Liste der Regeln steht im Vertrag, §16; hier steht, was es dafür schon gibt.

| Prüfung | Wächst aus | Block |
|---|---|---|
| Typprüfung, Tests, Build und Browser-Suites in `verify-wp4.yml` für `claude/momentum-wp4` | `verify-wp3.yml`, `run-all.mjs` | 1a |
| Die neuen Screens bei 320, 360, 393 und 430: Breite, Kontrast, Schriftgrösse, Tippflächen | `design-system`, `geometry`, `access-wp3` | 1a, dann je Block |
| Nichts Bedienbares und kein Text liegt unter dem Dock, wenn die Seite am Ende steht | neu | 1a |
| Ohne WebGL zeigt Home die Ersatzdarstellung des Körpers, und «Training starten» bleibt tippbar | `gym-muscles` | 1a |
| Jede Funktion in höchstens zwei Taps von Home; die App öffnet auf Home; Zurück Schritt für Schritt | `terminal` (Adressen), `back-sheets` | 1a, 5 |
| «Training starten» ist tippbar, bevor der Körper geladen ist | `gym-muscles.mjs:702-736` hält das Modell zurück | 1a |
| Onboarding in drei Schritten, nichts vorausgewählt, «Weiter» wartet | `onboarding-7e` als Muster | 1b |
| Nach dem Update ist die alte Datenbank unverändert, und die neue App öffnet das Onboarding | `update-in-place`, `live-profile.json` | 1b, 6 |
| Eine alte Sicherung wird abgelehnt und ändert nichts; der Export der alten Daten gleicht der Datei des alten Builds | `stage7c-check-files.mjs`, `rc2-synthetic.json` | 1b |
| K1 bis K4 im Kern, mit Prüfprofil und Golden-Dateien | mit der eigenen Datenbank: der erste Snapshot statt einer Aktivierung; ohne sie `gymMetricEra.test.ts` (16 Tests des Aktivierungsschritts) als Muster; `catalogue.test.ts` | 2a |
| Körper, Zeile, Muskel-Detail und Home zeigen dieselbe Zahl und denselben Zustand; der Zeitraum ändert nur die Charts | `muscle-sheet`, `wp3-reload` | 2b |
| Die Farben am Körper: Grün, Hellgrün, Amber, Körperfarbe, Verblassen; die Muskelfarbe nie am Körper | `farbregeln`, dazu `body.mjs`, das die gezeichneten Farben zurückliest und dafür erweitert wird | 2b |
| Vorausgefüllt, ein Tap bestätigt; kg und lb am Satz, je Übung gemerkt; die drei Typen | `phase4`, `wp3-stage2`, `wp3-stage5b` | 3a |
| Rekord, Rückfrage, Abschluss, «als Plan speichern» | kein Vorläufer | 3b |
| Ziehen sortiert, Wischen löscht mit «Rückgängig», beides auch ohne Geste | die Geste aus `muscle-sheet.mjs:169-183`, das «Rückgängig» aus `wp3-stage2` | 4 |
| Filter und «zuletzt genutzt» in der Suche; keine Vorlage-Pläne | `exercise-search`, `wp2-1-shots` | 4 |
| Streak, volle Wochen und Meilensteine im Browser; Pause als Schalter; sieben Tage zurück | `phase8`, `wp3-stage3`, `wp3-midnight` | 5 |
| «Daten dieser App löschen» leert die neue Datenbank und lässt die alte stehen | kein Vorläufer, und heute keine Funktion (Frage 14) | 5 |
| Jeder Screen auf Englisch | `catalogue.test.ts` (Schlüssel), drei Suites mit einzelnen Screens | 6 |
| Offline, Update, Backup und Wiederherstellen am fertigen Build | `release`, `release-proof` | 6 |

### Was keine Prüfung der Session zeigt

- **Randlos.** Keine Suite setzt die sicheren Bereiche; ob etwas unter der Kamera-Insel oder dem
  Home-Balken liegt, zeigt nur das iPhone.
- **«Nichts überlappt».** Der Auftrag verlangt es (Block 6). Heute misst es nichts allgemein; für
  das schwebende Dock muss die Prüfung erst sagen, was als Überlappung gilt. Der Vorschlag für
  Block 1a: Kein bedienbares Element und kein Text liegt unter dem Dock, wenn die Seite am Ende
  steht (oben, «Was an die Stelle tritt»; Vertrag §16).
- **Update und Offline auf dem iPhone.** Die Vorschau hat keinen Service Worker; auf dem Gerät
  geht beides erst nach dem Go-live. Im Browser der Session geht es.
- **Ziehen und Wischen mit dem Finger.** Die Geste im Test ist eine geschriebene Folge von
  Berührungen in Chromium.
- **Bildrate und Schimmer am Körper.** Die Messanzeige zeigt sie auf dem Gerät; die Session misst
  nur ihren eigenen Rechner.

`body-reach` allein brauchte im letzten vollen Lauf 48 Minuten (2885 s,
`docs/wp3/aufraeumen/README.md:265`); `run-all.mjs:108` gibt ihm ein eigenes Limit von drei
Stunden, der Job auf GitHub hat 330 Minuten. Es bleibt und bestimmt die Laufzeit jedes Workflows
von WP4.
