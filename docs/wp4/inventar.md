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
| K2 | Muskelverteilung | fehlt | L | Der Katalog kennt nur Rollen (Haupt- und Nebenmuskel); die Anteile werden daraus gerechnet. 134 Einträge brauchen Werte. |
| K3 | Zustand und Farbe | teilweise | L | Eine Stelle macht aus der Zahl einen Zustand, und Körper, Zeile und Sheet lesen sie. Die Regel selbst, drei der fünf Zustände, das Verblassen und die Farben sind neu. |
| K4 | Wochen-Streak | teilweise | M | Wochenziel 1 bis 7 und der Wochen-Ledger stehen. «Gehalten», «volle Wochen» und die Pause-Woche fehlen. |
| K5 | Meilensteine | fehlt | M | Es gibt einen leeren Store und fünf Ids, die mit der Liste nichts zu tun haben. Abgeleitet wird nichts. |
| K6 | Training erfassen | teilweise | L | Entwürfe, «Rückgängig» und der Start-Ablauf stehen. Der Screen zeigt alle Übungen als Karten und speichert beim Verlassen des Felds; Bestätigen, Vorausfüllen, Rekord, Abschluss und Rückfrage fehlen. |
| K7 | kg und lb | teilweise | M | Die Einheit ist eine Einstellung für die ganze App. Die Speicherung in Gramm hält; pro Übung und am Satz gibt es nichts. |
| K8 | Übungstypen | teilweise | L | Gewicht und Körpergewicht stehen, dazu «Hilfsgewicht», das K8 nicht nennt. Zeit fehlt ganz. |
| K9 | Pläne, Katalog, Suche | teilweise | L | Plan-Dienst, Katalog (134) und Suche mit Synonymen stehen. Der Pläne-Screen, Ziehen, Wischen, Filter und «zuletzt genutzt» fehlen. |
| K10 | Pause | teilweise | M | Die Speicherung kennt ein offenes Ende schon. Schalter, Rückwirkung und die zwei neuen Leser (Streak, Verblassen) fehlen. |
| K11 | Nachtragen | teilweise | M | Eine Regel, eine Stelle (`closure.ts`), heute ein Tag zurück. Sieben Tage brauchen eine neue Ära und einen neuen Einstieg. |
| K12 | Navigation | fehlt | L | Heute drei Ebenen: Reiter, Bereich, Abschnitt. Die Mechanik darunter (Zurück-Schichten, Sheets, Start-Ablauf) bleibt. |
| K13 | Randlos | fehlt | M | Der Statusbalken ist dreimal auf «nicht randlos» entschieden worden. Prüfen lässt es sich nur auf dem iPhone. |
| K14 | Daten und Start | teilweise | L | Lokal, Backup und Offline stehen. Onboarding hat sieben Schritte statt drei und keinen für die Einheit. Der Datenweg steht in [`datenweg.md`](datenweg.md). |

### K1 – Kennzahl

| Teil | Stand | Entscheid | Stelle im Code |
|---|---|---|---|
| Satz-Score `Last × (1 + Wdh. ÷ 30)` | vorhanden | D150, D172 | `src/core/gym/performance.ts:145-147` |
| Aufwärmsatz von Hand markiert, zählt nicht | vorhanden | D151, D175 | `GymSetRecord.warmUp`, `performance.ts` (`isWorkingSet`) |
| Übungswert = Mittel der besten drei Arbeitssätze | fehlt | ersetzt D150 | heute der beste Satz: `performance.ts:222-240` |
| Neue Ära in `scoring.gymMetric` | teilweise | D150, D178 | `src/core/gym/metric.ts:41-52` liest nur `repsDivisor` und `comparison`, nie eine Kennung; der Schritt, der die Ära einschaltet, kann keine dritte beginnen (`src/storage/configService.ts:406-454`) |
| Rekord einer Übung | fehlt | – | kein Treffer; der Index `gymSets.by_exercise` steht bereit |

Was im Weg steht: Der Wächtertest `volumeUnscored.test.ts` verbietet in allem, was wertet, die
Namen des Arbeitsvolumens (auch `isWorkingSet` in `performance.ts`) und wird rot, sobald einer der
elf aufgezählten Ordner leer ist. 38 Golden-Dateien unter `.github/fixtures/wp3-golden/` halten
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
| Anteil auf dem Satz gespeichert | fehlt | D151 | der Satz trägt heute Gruppen und Hauptgruppen, kopiert vom gespeicherten Übungs-Datensatz, nicht vom Katalog |
| Eigene Übung: Haupt- und Nebenmuskeln | teilweise | D91, D92 | `src/features/gym/ExercisePicker.tsx:237-309`: beliebig viele Muskeln, mehrere Hauptmuskeln |

Was im Weg steht: `ensureExerciseCatalogue` überschreibt einen gespeicherten Übungs-Datensatz nie.
Heute beantworten drei Stellen die Frage «gehört diese Übung zur Gruppe» je anders (Frage 17).

### K3 – Muskelzustand und Farbe

| Teil | Stand | Entscheid | Stelle im Code |
|---|---|---|---|
| Eine Stelle macht aus der Zahl einen Zustand | vorhanden | D153, D164, D186 | `src/features/gym/muscleState.ts`; Körper, Zeile, Sheet und Übungsdetail lesen sie |
| Trend: letzte 3 gegen die 3 davor | fehlt | ersetzt D172–D175 | heute Median der letzten gegen Median der ersten Tage **im Zeitraum** (30 oder 90 Tage) |
| Band ±2 % | fehlt | ersetzt D180 | heute −2 % bis +1 % auf der gerundeten Zahl |
| Zustände | teilweise | D153, D161 | heute: nicht trainiert, zu wenig Vergleich (himmelblau), verbessert (Grün `#00b85b`), gehalten (weiss), zurückgegangen (rot) |
| «Hält» hellgrün, «fällt» Amber, «neu» | fehlt | ersetzt D153, D161 | `src/styles/tokens.css` (`--status-*`, `--body-*`), `src/features/body/bodyVisuals.ts` |
| Über 21 Tage «nicht trainiert», Verblassen Tag 10 bis 21 | fehlt | – | die Abstinenz von heute rechnet je Bereich, nicht je Muskel (`core/scoring/abstinence.ts`) |
| Pause friert ein | fehlt | – | kein Leser |
| Farbstärke wächst mit der Verbesserung | vorhanden | D167, D179 | `stateIntensity()` in `muscleState.ts` |
| Zeitraum 1 Jahr für die Charts | fehlt | – | heute 30 und 90 Tage |
| Leistungstrend | vorhanden | D184 | `shownPerformance()` |

Was im Weg steht: rund 210 Testfälle in 14 Dateien, 11 Golden-Dateien und drei Browser-Prüfungen
(291 Checks) halten die heutige Regel fest. `drawnState` (`bodyVisuals.ts:71-81`) liest den
Zustand aus der Farbe zurück und kann zwei gleichfarbige Zustände («hält» und «neu») nicht
trennen. Die WebGL-Seite liest nur die hellen Werte (`statusPalette.ts`). **Kein Prüfprofil zeigt
alle fünf Zustände, eine Pause oder das Verblassen;** Block 2 braucht eines.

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
| Vorausgefüllt, ein Tap bestätigt | fehlt | – | heute ein grauer Platzhalter in der ersten Zeile; gespeichert wird beim Verlassen des Felds |
| Rekord live | fehlt | – | – |
| Umsortieren per Ziehen | fehlt | – | im Repo gibt es keinen Baustein fürs Ziehen |
| «Training fortsetzen» auf Home | teilweise | D129 | der Knopf heisst schon so, sobald heute eine Session besteht, auch nach «Fertig» (`TrainingCard.tsx:101-102`) |
| Abschluss-Screen, freies Training als Plan speichern | fehlt | – | – |
| Sofort in Chart und Körper | vorhanden | – | `scripts/verify/today-in-charts.mjs` |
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
| Körpergewicht mit Zusatzlast, Körpergewicht am Tag des Satzes | vorhanden | D87 | `load.ts` (`bodyweightOn`, `effectiveLoadGrams`) |
| Hilfsgewicht (zwei Einträge) | vorhanden, in K8 nicht genannt | D87 | `ExerciseLoadType` `assisted` |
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
| Filter für Muskel und Gerät | fehlt | gegen D188 | die Angaben stehen auf jeder Zeile, bewusst nicht als Filter |
| Zuletzt genutzte zuerst | fehlt | – | aus den Sätzen herleitbar |
| Mehrere Übungen auf einmal hinzufügen | fehlt | – | das Sheet schliesst nach jeder Wahl |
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
| Reichweite als Ära im Snapshot | vorhanden | D133 | `scoring.sessionWindowDays`; die Marke von heute kann 1 nicht von 7 unterscheiden |
| Sieben Tage | fehlt | ersetzt D132 | `SESSION_WINDOW_DAYS = 1` |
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
| Sichere Bereiche als Tokens | vorhanden | D160 | `tokens.css:449-452` |

Was im Weg steht: Mit randlosem Balken ist die Uhr des iPhones immer weiss; jeder Screen braucht
oben Dunkel (Annahme A2). Die Prüfung in der Session sieht die sicheren Bereiche nicht; ob etwas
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

*Teil 2 und Teil 3 folgen unten.*
