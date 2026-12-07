# WP4 – Konzept: Momentum als Gym-App

Stand: 7. Dezember 2026. Entschieden von Dario im Austausch mit Claude. Wo «Vorschlag» steht, hat Dario noch nicht entschieden; diese Punkte sind in Abschnitt 19 gesammelt und werden an einem STOP geklärt.

Das Konzept beschreibt das Ziel, nicht den Unterschied zu heute. Einiges davon kann die App schon ganz oder teilweise (zum Beispiel Entwürfe für freie Trainings, Entfernen mit «Rückgängig», den Katalog mit Suche, das Muskel-Sheet). Was fehlt und was nur umzubauen ist, ermittelt Block 0 des Auftrags.

## 1. Leitidee

Momentum wird eine reine Gym-App. Drei Sätze tragen sie:

- Der 3D-Körper zeigt, wo du stehst.
- Ein Training zu erfassen dauert Sekunden.
- Alles andere fliegt raus.

Der Grund für das Rework: Mind und Gym waren zwei Produkte in einer App. Für jemanden, der eine Gym-App sucht, macht der Mind-Teil die App unnötig kompliziert. Fällt er weg, fallen auch die Teile weg, die nur dazu da waren, beide Welten zusammenzuhalten.

Das Ziel ist ausdrücklich: einfach zu bedienen, modern, weich und hochwertig, mit Finance-Anmutung, und trotzdem etwas dunkel und gym-mässig. Nicht langweilig.

## 2. Was wegfällt

| Fällt weg | Bemerkung |
|---|---|
| Mind / Wellbeing (Fragen, Check-ins, Kategorien) | ganz |
| Food | war schon stillgelegt (D139) |
| Running / Laufen | ganz, auch als Teil von Gym |
| Ränge, Boss, XP, Rating, Beförderung, Rang-Leiter | ganz; es gibt keine Punkte mehr |
| Gewichtung der Bereiche, Domain Terminal, «Bereiche» | ganz |
| Heute / Verlauf / Rang / Bereiche als Reiter | ersetzt durch Home und zwei Werkzeuge (K12) |
| Zwei Welten (Mind hell, Gym dunkel) | ersetzt durch eine Gestaltung (siehe `design.md`) |
| Cooling-off und Abstinenz-Formel | ersetzt durch das Verblassen am Körper (K3) |
| Pausen-Timer zwischen Sätzen | kommt nicht |
| Die drei Begleitfiguren | zurückgestellt; kein Platzhalter im Rework |

## 3. Was bleibt

- Local-first: kein Konto, kein Server, alles auf dem Gerät. Backup, Export, Import und Offline bleiben.
- Der 3D-Körper mit seinen zehn Muskelgruppen (`chest`, `back`, `shoulders`, `biceps`, `triceps`, `core`, `quadriceps`, `hamstringsGlutes`, `calves`, `forearms`) und den Kopf-Varianten.
- Trainings, Sätze, Trainingspläne, der Übungskatalog.
- Die Charts und Sparklines. Dario findet sie «sensationell».
- Das Muskel-Detail mit Verlauf, Übungen und Arbeitsvolumen pro Woche.
- Das Körpergewicht-Log. Es wird für Übungen mit Körpergewicht gebraucht.
- Der Pause-Modus, neu als einfacher Schalter (K10).
- Deutsch (de-CH) zuerst, Englisch als zweite Sprache.

## 4. K1 – Kennzahl

- **Satz-Score** = Last × (1 + Wiederholungen ÷ 30). Unverändert.
- **Übungswert eines Tages** = Mittel der Satz-Scores der Arbeitssätze. Hat der Tag mehr als drei Arbeitssätze, zählen die drei besten.
- **Aufwärmsätze** markiert man selbst. Sie zählen nicht.
- **Rekord einer Übung** = der höchste Satz-Score, der je für diese Übung erfasst wurde. Ein Satz, der ihn übertrifft, ist ein Rekord (auch mehr Wiederholungen bei gleicher Last).
- **Meilensteine** (K5) messen das real bewegte Gewicht, nie einen Rechenwert.

Begründung: Der beste Einzelsatz übersieht den häufigsten Fortschritt, nämlich die hinteren Sätze aufzufüllen (80 × 8/7/6 wird 80 × 8/8/8). Das reine Mittel aller Sätze bestraft dagegen einen zusätzlichen vierten Satz. Das Mittel der besten drei löst beides.

Ersetzt die Kennzahl «bester Arbeitssatz» vom 11.11.2026. Als neue Ära in `scoring.gymMetric`, nicht als Umschreiben alter Tage.

## 5. K2 – Muskelverteilung pro Übung

- Jede Übung im Katalog trägt eine feste Verteilung auf Muskelgruppen, die zusammen 100 ergibt. Beispiel Bankdrücken: Brust 70, Trizeps 20, Schultern 10.
- Die Werte sind kuratierte Schätzwerte, keine Wissenschaft. Dario prüft Stichproben.
- Eine Übung zählt für eine Muskelgruppe erst ab einem Anteil von 20. Sonst wäre zum Beispiel der Unterarm dauernd «trainiert».
- Bei einer eigenen Übung wählt man Hauptmuskel und Nebenmuskeln. Die App verteilt automatisch (Vorschlag: 100, 70/30, 60/25/15). Niemand tippt Prozente.

## 6. K3 – Muskelzustand und Farbe am Körper

Die Farbe beantwortet eine einzige Frage: Wie läuft dieser Muskel? Regelmässig trainieren schaltet die Farbe ein, Fortschritt macht sie stärker.

**Trend einer Übung** = Mittel der Übungswerte der letzten 3 Einheiten gegen das Mittel der 3 Einheiten davor, in Prozent.

**Wert einer Muskelgruppe** = Mittel der Trends ihrer Übungen, gewichtet mit dem Muskelanteil der Übung.

| Zustand | Regel | Am Körper | Zahl |
|---|---|---|---|
| Steigt | Wert über +2 % | kräftiges Grün mit Schimmer | grün |
| Hält | Wert zwischen −2 % und +2 % | helles Grün | neutral, Wort «hält» |
| Fällt | Wert unter −2 % | Amber | amber |
| Neu | trainiert, aber zu wenig Vergleich | helles Grün | «neu» |
| Nicht trainiert | seit über 21 Tagen kein Training | neutral (Körperfarbe) | – |

- **Verblassen:** Zwischen Tag 10 und Tag 21 ohne Training geht die Farbe stufenlos zur Körperfarbe zurück.
- **Fällt ist ein Hinweis, keine Strafe.** Darum Amber und kein Rot.
- **Ab dem ersten Training ist ein Muskel sofort hellgrün.** Ein Trend erscheint erst mit genug Daten (Vorschlag für die Mindestdaten: 2 gegen 2 Einheiten ab vier Einheiten, 3 gegen 3 ab sechs).
- **Pause friert alles ein** (K10).
- Rot-Grün-Schwäche wird nicht eigens berücksichtigt (Darios Entscheid).
- Der Zeitraum-Schalter (4 Wochen, 3 Monate, 1 Jahr) betrifft nur die Charts. Der Zustand folgt immer der Regel oben.
- Heute ist «gehalten» am Körper weiss und «zurückgegangen» rot (D153, D161). Beides ändert sich mit diesem Entscheid: hellgrün und Amber.

**Leistungstrend** auf Home = Mittel der Werte aller gewerteten Muskelgruppen, gleich gewichtet.

## 7. K4 – Wochen-Streak

- Man wählt sein Wochenziel selbst (1 bis 7 Trainings). Nichts ist vorausgewählt.
- Die Woche läuft von Montag bis Sonntag.
- **Gehalten:** mindestens die Hälfte des Ziels, aufgerundet (Ziel 5 → 3, Ziel 4 → 2, Ziel 3 → 2).
- **Voll:** das Ziel ist erreicht.
- **Streak** = Anzahl Wochen in Folge, die mindestens gehalten sind. Die laufende Woche bricht die Streak nicht, solange sie noch läuft.
- **Volle Wochen** ist ein zweiter Zähler, der nie sinkt. Er schaltet eigene Meilensteine frei.
- Eine Zieländerung gilt ab der nächsten Woche.
- Eine Woche mit Pause zählt weder als Bruch noch als Zuwachs, ausser sie ist trotzdem gehalten oder voll.

Begründung: Wer fünf Trainings anpeilt und drei schafft, soll belohnt werden, nur weniger als bei erreichtem Ziel. Ein hohes Ziel darf nicht bestraft werden.

## 8. K5 – Meilensteine (Tombstones)

- Es gibt keine Ränge und keine Punkte mehr. Gesammelt werden nur einzelne Meilensteine.
- Feste Zahlen. Wer eine Marke schon schafft, hat sie eben freigeschaltet.
- Relativ zum Körpergewicht höchstens als zusätzliche Meilensteine.
- Nur für freie Übungen und Körpergewicht-Übungen. Maschinengewichte sind zwischen Gyms nicht vergleichbar.
- Die App erkennt einen Meilenstein selbst aus den erfassten Sätzen.
- Wird der Satz gelöscht oder korrigiert, verschwindet der Meilenstein wieder (er ist abgeleitet, nicht gespeichert).
- Lieber wenige starke als viele belanglose.

**Vorschlag für die Liste** (Dario entscheidet am STOP 0):

| Übung | Marken |
|---|---|
| Bankdrücken | 40, 60, 80, 100, 120, 140, 160, 180, 200 kg |
| Kniebeuge | 60, 100, 140, 180, 220 kg |
| Kreuzheben | 60, 100, 140, 180, 220, 260 kg |
| Schulterdrücken (Langhantel) | 40, 60, 80, 100 kg |
| Klimmzüge | 1, 5, 10, 15, 20 Wiederholungen in einem Satz |
| Dips | 10, 20 Wiederholungen in einem Satz |
| Muscle-Up | der erste, 5 in einem Satz |
| Relativ zum Körpergewicht | Bankdrücken 1× und 1,5×, Kniebeuge 1,5× und 2×, Kreuzheben 2× und 2,5× |
| Streak | 4, 12, 26, 52 Wochen |
| Volle Wochen | 10, 25, 50 |

## 9. K6 – Training erfassen

- **Vorausgefüllt:** Jeder Satz zeigt die Werte vom letzten Mal. Ein Tap bestätigt ihn.
- **Rekord live:** Übertrifft ein Satz den Rekord der Übung, wird die Zeile grün, und der Muskel leuchtet mit einem kleinen Effekt auf.
- **Abschluss-Screen:** Am Ende zeigt der Körper, was heute trainiert wurde, dazu die Rekorde und der Stand der Woche.
- Während des Trainings lassen sich Übungen hinzufügen, löschen und per Ziehen umsortieren.
- Ein laufendes Training bleibt offen. Home zeigt dann «Training fortsetzen» an der Stelle von «Training starten».
- Ein Training gibt es mit Plan oder frei. Ein freies Training kann man am Ende als Plan speichern.
- Ein eingetragenes Training erscheint sofort in Chart und Körper, nicht erst am nächsten Tag.
- **Plausibilität:** Liegt die Last weit über dem bisherigen Rekord (Vorschlag: mehr als das 1,5-Fache), fragt die App nach, bevor sie speichert. Ein Tippfehler wie 1000 statt 100 soll weder Chart noch Meilensteine verfälschen.

## 10. K7 – kg und lb

- Der Umschalter sitzt direkt beim Satz, nicht nur in den Einstellungen.
- Die App merkt sich die Einheit pro Übung. Ein Gerät in lb bleibt in lb.
- Angezeigt wird in der Einheit, in der eingegeben wurde, und zwar genau der eingegebene Wert. Charts, Trends und Meilensteine rechnen in kg.

Anlass: In Darios Gym sind manche Geräte in kg und manche in lb angeschrieben. Heute ist die Einheit eine einzige Einstellung für die ganze App (D130), und er rechnet im Training in Safari um.

Zur Speicherung: Heute liegen Sätze als ganze Gramm vor, und die Einheit ist reine Anzeige (D84, D130). Das darf so bleiben, solange ein in lb eingegebener Wert unverändert wieder erscheint. Block 0 prüft das und schlägt nur dann eine Änderung vor, wenn es nicht hält.

## 11. K8 – Übungstypen

| Typ | Eingabe | Satz-Score |
|---|---|---|
| Gewicht | Last und Wiederholungen | Last × (1 + Wdh. ÷ 30) |
| Körpergewicht | Wiederholungen, optional Zusatzlast | wie Gewicht, Last = Körpergewicht am Tag + Zusatzlast |
| Zeit | Sekunden (z. B. Plank) | Sekunden |

## 12. K9 – Pläne, Katalog und Suche

- Pläne erstellen muss einfach und schnell sein. Das ist Dario besonders wichtig.
- Ein Plan ist ein Name und eine geordnete Liste von Übungen. Er lässt sich duplizieren und mit einem Tap starten.
- **Suche:** Stichwörter mit Synonymen («Bauch», «ziehen»), Filter für Muskelgruppe und Gerät, zuletzt genutzte Übungen zuerst.
- Der Katalog bietet eine grosse Auswahl an Geräte- und Körpergewicht-Übungen für alle Muskelgruppen. «Frontheben» (Schultern) fehlt heute und kommt dazu.
- **Sortieren per Ziehen.** Keine Pfeile.
- **Löschen per Wischen mit «Rückgängig».** Nichts ist sofort weg.
- Hinzufügen per Tippen, nicht per Ziehen.
- Keine eingebauten Vorlage-Pläne und keine Vorschläge. Die App bleibt beim Teilen leer und sauber.
- Der Fokus-Fehler in der Suche (nach einem Buchstaben verliert das Feld den Fokus) muss behoben sein und bleiben.

## 13. K10 – Pause

- Ein einfacher Schalter in den Einstellungen (Ferien, Krankheit).
- Während der Pause verblasst nichts, und die Streak bricht nicht.
- Die Pause lässt sich rückwirkend für die letzte Woche setzen. Das widerspricht einer bestehenden Regel: Heute gilt eine Pause nur vorwärts und schützt keine Streak (D116). Darum ist der Punkt als O10 offen.
- Anders als heute ist eine Pause nicht auf 28 Tage mit festem Enddatum angelegt, sondern ein Schalter. Ob die Obergrenze bleibt, schlägt Block 0 vor.

## 14. K11 – Nachtragen

- Ein vergessenes Training lässt sich bis zu 7 Tage zurück nachtragen.
- Der Einstieg liegt im Menü (Einstellungen oder Verlauf), nicht auf Home. Niedrige Priorität.

Ersetzt die Regel «höchstens 1 Tag zurück» vom 10.10.2026 (D132, D133). Als neue Ära, nicht als Umschreiben gelebter Tage.

## 15. K12 – Handling und Navigation

- **Feste Regel:** Jede Funktion ist höchstens zwei Taps von Home entfernt. Kein Menü im Menü.
- Die App öffnet immer auf Home.
- Unten gibt es genau zwei Werkzeuge, **Pläne** und **Erfolge**, und in der Mitte den Knopf **Training starten**.
- Einstellungen oben rechts.
- Ein Tap auf einen Muskel am Körper oder auf eine Muskelzeile öffnet das Muskel-Detail.
- Im Training gibt es keine Navigation ausser «zurück» und «Beenden».
- «Training starten» ist tippbar, bevor der 3D-Körper geladen ist.
- Bedienung weich und rund wie bei Apple-Apps, nicht kantig.

Anlass: In der bisherigen App störten Dario die vielen Reiter und die Verschachtelung (unten rechts tippen, dann nochmals auf das Modell).

## 16. K13 – Randlos

Der Inhalt nutzt das ganze Display. Keine Balken oben und unten. Die Bühne läuft bis hinter die Kamera-Insel, nur die Insel selbst verdeckt das Bild. Bedienbares bleibt ausserhalb der Insel und des Home-Balkens.

## 17. K14 – Daten und Start

- Start frisch. Alte Daten müssen nicht übernommen werden. Dario hat die Daten der Live-App nicht mehr.
- Vorschlag: Bestehende Daten auf einem Gerät werden nicht gelöscht und bleiben im Backup-Export enthalten, aber die neue App liest nur noch, was sie braucht. Wie das am günstigsten und sichersten geht, schlägt Block 0 vor.
- Das Onboarding wird kurz: Willkommen, Wochenziel wählen (nichts vorausgewählt), Einheit wählen, fertig.

## 18. Nicht in diesem Rework

- Frauen-3D-Modell (vorgemerkt fürs nächste Mal)
- Social, Ernährung, Coach
- Die Begleitfiguren
- Haptik (geht als PWA auf dem iPhone praktisch nicht)

## 19. Offene Punkte mit Vorschlag

Diese Punkte entscheidet Dario am STOP 0. Bis dahin gilt der Vorschlag nicht als entschieden.

| Nr. | Punkt | Vorschlag |
|---|---|---|
| O1 | Liste der Meilensteine | Tabelle in Abschnitt 8 |
| O2 | Mindestdaten für einen Trend | 2 gegen 2 ab vier Einheiten, 3 gegen 3 ab sechs |
| O3 | Schwelle der Plausibilitätsfrage | mehr als das 1,5-Fache des Rekords |
| O4 | Verteilung bei eigenen Übungen | 100, 70/30, 60/25/15 |
| O5 | Drei Muskelfarben liegen nahe an anderen Farben (siehe `design.md`, Abschnitt 4) | Schultern, Quadrizeps und Bizeps leicht verschieben |
| O6 | Umgang mit bestehenden Daten | nicht löschen, nicht mehr lesen, im Export behalten |
| O7 | Obergrenze von fünf Plänen | Vorschlag von Block 0 |
| O8 | Schrift: Die Entwürfe sind in DM Sans gesetzt. Dario hat DM Sans in WP3 aus dem Onboarding genommen und wollte nach WP3 entscheiden, ob die App nachzieht (D191). | DM Sans, als Datei mitgeliefert (rund 37 kB), weil das freigegebene Design darauf gebaut ist. Kein Abruf aus dem Netz. |
| O10 | Pause rückwirkend für die letzte Woche setzen, obwohl D116 Pausen nur vorwärts erlaubt | Ja, auf die letzte Woche begrenzt. Betroffen ist nur noch die Streak, weil es kein Rating mehr gibt. |
| O11 | Heute wächst die Farbstärke am Körper stufenlos mit der Verbesserung, von 2,5 % bis 8 % (D167, D179). K3 nennt nur «kräftiges Grün». | Die Abstufung bleibt für «steigt». «Hält» und «neu» tragen das helle Grün. |
| O9 | Trendregel: K3 sagt «letzte 3 Einheiten gegen die 3 davor» mit ±2 %. Heute vergleicht die App im Fenster von 30 oder 90 Tagen und hält zwischen −2 % und +1 % (D172–D174, D180). | Die neue Regel von K3, weil sie ohne Zeitfenster auskommt und zum Satz im Muskel-Detail passt. Block 0 zeigt an Prüfdaten, wie sich beide unterscheiden. |
