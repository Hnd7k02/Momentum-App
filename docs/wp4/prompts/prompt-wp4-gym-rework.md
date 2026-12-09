# Prompt WP4 – Momentum wird eine Gym-App

Für frische Sessions mit Fable 5.2, sofern Dario in der Startnachricht nichts anderes sagt. Repo `Hnd7k02/Momentum-App`, Branch `claude/momentum-wp4`.
Start: «Lies `docs/wp4/prompts/prompt-wp4-gym-rework.md` und führe Block N aus.» Ein Block pro Session.
Geschrieben am 7.12.2026 gegen den Commit `f42823f` (D204). Datei- und Symbolnamen sind Wegweiser, keine Adressen. Was seither geändert wurde, gilt.

## 1. Worum es geht

Momentum ist eine lokale Web-App fürs iPhone. Heute trackt sie Mind und Gym, wertet beides in einem Rang und zeigt im Gym-Bereich einen drehbaren 3D-Körper. Dario, der Eigentümer, macht daraus eine reine Gym-App: Mind, Laufen, Ränge und Punkte fallen weg. Der 3D-Körper wird zur Startseite, ein Training zu erfassen dauert Sekunden, und die Bedienung wird so einfach, dass niemand suchen muss.

Was die App künftig tut, steht in `docs/wp4/konzept.md`. Wie sie aussieht, steht in `docs/wp4/design.md` und in den Bildern unter `docs/wp4/design/`. Dieser Prompt sagt nur, in welcher Reihenfolge und unter welchen Regeln gebaut wird.

Die wichtigsten Eigenschaften des Ergebnisses:

- **Home ist der Körper.** Die App öffnet immer dort. Unten gibt es zwei Werkzeuge und den Start-Knopf.
- **Jede Funktion ist höchstens zwei Taps von Home entfernt.** Kein Menü im Menü.
- **Grün heisst Fortschritt und sonst nichts.** Violett heisst bedienbar. Jede Muskelgruppe hat ihre eigene Farbe in Punkt, Sparkline und Chart.
- **Körper, Zeile und Muskel-Detail zeigen dieselbe Zahl und denselben Zustand**, weil alle an derselben Stelle lesen.
- **Nichts Abgeleitetes wird gespeichert.** Streak, Zustand, Trend, Rekord und Meilenstein werden bei jedem Laden aus den Sätzen neu gerechnet.

## 2. Arbeitsweise

- **Modell.** Dieser Auftrag ist für Fable 5.2 geschrieben. Läufst du als anderes Modell, sag es in der ersten Zeile deiner ersten Antwort.
- **Subagenten.** Nur für reine Such- und Leseläufe über viele Dateien. Jede Gestaltungsentscheidung und jede Änderung machst du selbst.
- **Branch.** Du committest und pushst auf `claude/momentum-wp4`. Kein anderer Branch, kein Pull Request, kein Merge, kein Push auf den Default-Branch. Was live ist, bleibt bis zu Darios ausdrücklichem Wort unberührt.
- **Vorschau.** Wie in WP3 über das Repo `Hnd7k02/Momentum-preview`, falls es noch besteht und deine Session darauf schreiben darf. Sonst sagst du Dario am STOP, was du dafür brauchst, und lieferst die Bilder.
- **Am STOP jedes Blocks (Daueranweisung, Darios Antworten 2 und 3 auf STOP 1a, 9.12.2026).** Arbeitet die Session auf einem eigenen Branch, spult sie `claude/momentum-wp4` auf ihren Stand vor. Sie pusht den Vorschau-Build mit eigener Datenbank direkt auf `main` von `Hnd7k02/Momentum-preview`, damit Pages ihn veröffentlicht. Beides nur als Vorspulen (`--ff-only`, nie erzwungen); geht eines nicht, hält sie an und sagt Dario, warum. `main` von `Momentum-preview` ist der einzige `main`, auf den eine Session von WP4 pushen darf.
- **Commits.** Kleine, benannte Commits im Stil der bestehenden Historie, englisch.
- **Sprache.** Chat und STOP-Bericht auf Deutsch in Schweizer Schreibweise. `docs/decisions.md`, `HANDOVER.md`, `CLAUDE.md`, Code-Kommentare und Commit-Nachrichten englisch wie bisher.
- **Entscheide festhalten.** Jeder Entscheid von WP4 bekommt eine Nummer in `docs/decisions.md` ab D205, mit Verweis auf den Abschnitt in `konzept.md` oder `design.md`. Ein Entscheid, der einen älteren ersetzt, nennt ihn.
- **Ein Block, ein STOP.** Du arbeitest den Block zu Ende und hältst am STOP an. Hindernisse diagnostizierst und umgehst du. Vorher hältst du nur an, wenn eine Voraussetzung fehlt oder ein Punkt aus `konzept.md`, Abschnitt 19, den Block blockiert.
- **Nichts erfinden.** Wo `konzept.md` «Vorschlag» sagt oder schweigt, legst du Dario am STOP eine Frage mit deiner Empfehlung vor. Was dieser Auftrag nicht nennt, bleibt, wie es ist.

## 3. Was bleibt, was auch immer geschieht

Die Regeln in `CLAUDE.md` unter «The architectural rule everything else follows», «Configuration is historical» und «Absence is not failure» gelten unverändert. Daraus folgt für WP4:

- Ein Satz speichert, was geschah, so wie heute (D84, D130, D151): die Last, die Wiederholungen, die Art der Last, Aufwärmsatz ja oder nein, die Muskelgruppen zum Zeitpunkt des Eintrags. Neu kommt der Anteil jeder Muskelgruppe dazu (K2). Der Satz-Score, der Übungswert, der Trend, der Zustand, die Streak, der Rekord und jeder Meilenstein sind abgeleitet.
- Die neue Kennzahl (K1) ist eine neue Ära in `scoring.gymMetric`. Alte Tage werden nicht umgeschrieben.
- Das Wochenziel ist Konfiguration mit Datum. Eine Änderung wirkt vorwärts.
- «Nicht trainiert», «zu wenig Vergleich» und «ein echtes schlechtes Ergebnis» bleiben drei verschiedene Dinge. Keines davon ist eine Null.
- Migrationen sind nicht zerstörend. Kein bestehender Datensatz wird gelöscht.
- Die Produktregeln in `CLAUDE.md` unter «Product rules that are settled», die Boss, Ränge und Bereiche betreffen, verlieren mit WP4 ihre Geltung. Du führst `CLAUDE.md` in dem Block nach, der den jeweiligen Teil entfernt, und nicht vorher.

## 4. Was du in jedem Block zuerst liest

1. `docs/wp4/README.md`, `docs/wp4/konzept.md`, `docs/wp4/design.md`. Sieh dir die drei Bilder unter `docs/wp4/design/` an.
2. `CLAUDE.md` ganz.
3. `HANDOVER.md`: «Repository state», «Invariants future changes must preserve», «Risks and known debt», «Next work», dazu die Abschnitte von WP4, sobald es sie gibt.
4. `docs/decisions.md`: die Einträge ab D205 und jene, die dein Block ersetzt.
5. Ab Block 1: `docs/wp4/vertrag.md` und den STOP-Bericht des Blocks davor.

## 5. Die Blöcke

### Block 0 – Bestandsaufnahme, Vertrag, fehlende Screens

Kein Produktivcode. Am Ende weiss Dario, was der Umbau kostet, und hat alles gesehen, was gebaut wird.

1. **Inventar.** Zwei Tabellen in `docs/wp4/inventar.md`. Erstens für jeden Entscheid K1 bis K14 aus `konzept.md`: gibt es schon, gibt es teilweise, fehlt, jeweils mit dem Entscheid und der Stelle im Code (zum Beispiel D128 für Entwürfe, D130 für kg und lb, D131 für «Rückgängig», D188 für Katalog und Suche, die Blöcke 7B und 7C für Körperbühne und Muskel-Sheet). Zweitens: welche Teile von `src/core`, `src/features`, `src/storage` und der Tests wegfallen, bleiben oder sich ändern. Nenn, was an Prüfungen (`npm run verify`, `verify-wp3.yml`, Golden-Dateien) mit dem Rückbau seinen Sinn verliert und was an seine Stelle tritt.
2. **Datenweg (O6).** Vorschlag, wie die App frisch startet, ohne Bestehendes zu löschen: Schema-Version, Backup-Format, was ein altes Backup beim Import bewirkt. Mit Empfehlung.
3. **Vertrag.** `docs/wp4/vertrag.md` nach dem Muster von `docs/wp3/vertrag.md`: Farbe mit den drei Rollen, Tokens (bestehende zuerst, neue benannt), Schrift, Form, Tiefe, Bewegung, Wörter, was Tests durchsetzen. Er nennt, welche Paragraphen des alten Vertrags er ersetzt.
4. **Fehlende Screens.** Die Screens aus `design.md`, Abschnitt 8, als Mockups unter `docs/wp4/mockups/` (HTML und Bild bei 393 px, die wichtigsten auch bei 320 und 430), im Stil der drei finalen Screens. Der Körper kommt aus dem echten Viewer oder aus den Bildern unter `docs/wp4/design/img/`.
5. **Muskelfarben (O5).** Zwei bis drei Varianten für Schultern, Quadrizeps und Bizeps als Bild, nebeneinander mit Grün, Amber und Akzent.
6. **Offene Punkte.** O1 bis O11 aus `konzept.md` als Fragen mit Empfehlung. Für O9 zeigst du an Prüfdaten, wie sich die neue und die bestehende Trendregel unterscheiden.
7. **Plan.** Bestätige oder korrigiere die Blöcke 1 bis 6 dieses Auftrags aus dem, was das Inventar zeigt. Wenn ein Block zu gross für eine Session ist, teil ihn.

**STOP 0.** Bericht mit den Fragen als nummerierte Liste, sodass Dario mit Nummern antworten kann.

### Block 1 – Rückbau und neue Navigation

Voraussetzung: STOP 0 abgenommen.

1. Mind, Laufen, Rang, Boss, XP, Gewichtung, Domain Terminal und die Reiter Heute, Verlauf, Rang, Bereiche verschwinden aus der Oberfläche. Aus dem Code verschwindet, was nichts mehr liest, in der Reihenfolge des Inventars.
2. Neue Hülle: Home, Dock mit Pläne, «Training starten» und Erfolge, Einstellungen oben rechts. Home zeigt in diesem Block den Körper mit den Daten, die es schon gibt.
3. Eine Gestaltung statt zweier Welten, nach dem Vertrag von WP4.
4. Randlos (K13): die Bühne bis hinter die Kamera-Insel, das Dock schwebend. Auf dem iPhone geprüft wird am STOP.
5. `CLAUDE.md` und `HANDOVER.md` nachgeführt für alles, was dieser Block entfernt hat.

**STOP 1.** Vorschau-Build, Bilder bei 320, 393 und 430, Liste des Entfernten, Stand der Tests.

### Block 2 – Kennzahl, Muskelverteilung, Zustand und Farbe

Zuerst der Kern mit Tests, dann die Oberfläche.

1. **K1:** Übungswert als Mittel der Arbeitssätze, höchstens die drei besten. Neue Ära in `scoring.gymMetric` (`src/core/gym/metric.ts`).
2. **K2:** Verteilung pro Übung im Katalog (`src/core/gym/catalogue.ts`), Summe 100, Schwelle 20. Du schlägst die Werte vor und legst eine Stichprobe von zwanzig Übungen zur Kontrolle in den STOP-Bericht.
3. **K3:** Trend, Wert der Muskelgruppe, die fünf Zustände, Verblassen zwischen Tag 10 und 21, Pause friert ein. An einer Stelle gerechnet (`src/features/gym/muscleState.ts` oder dessen Nachfolger), von Körper, Zeile und Muskel-Detail gelesen.
4. Der Körper trägt die Zustandsfarben des Vertrags. Die Muskelfarben erscheinen in Punkt, Sparkline und Chart.
5. Home fertig nach `final-home`: die vier Kennzahlen, Umschalter Vorne, Seite, Hinten, die Karte «Muskelgruppen», der leere Zustand.
6. Muskel-Detail fertig nach `final-muskel`.

Eine Prüfung im Browser hält fest, dass Körper, Zeile und Muskel-Detail für jede Gruppe dieselbe Zahl und denselben Zustand zeigen.

**STOP 2.** Vorschau-Build mit Prüfdaten, die alle fünf Zustände zeigen, auch das Verblassen.

### Block 3 – Training erfassen

1. Der Trainings-Screen nach `final-training`: Bühne mit Verteilungsbalken, Satzzeilen in den drei Zuständen, «Als Nächstes».
2. Vorausgefüllte Werte, ein Tap bestätigt.
3. **K7:** kg und lb am Satz, Einheit pro Übung gemerkt, auf dem aufgebaut, was D130 schon leistet.
4. **K8:** die drei Übungstypen.
5. Rekord live mit dem Effekt aus `design.md`, Abschnitt 7.
6. Plausibilitätsfrage (O3).
7. Laufendes Training: bleibt offen, Home zeigt «Training fortsetzen».
8. Abschluss-Screen nach dem Mockup aus Block 0. Ein freies Training lässt sich als Plan speichern.
9. Ein gespeichertes Training erscheint sofort in Chart und Körper.

**STOP 3.** Vorschau-Build. Dario erfasst ein ganzes Training auf dem iPhone, einhändig.

### Block 4 – Pläne, Katalog, Suche

1. Pläne-Screen und Plan-Editor nach den Mockups aus Block 0.
2. Sortieren per Ziehen, im Editor und im laufenden Training. Löschen per Wischen mit «Rückgängig».
3. Suche mit Synonymen, Filtern für Muskel und Gerät, zuletzt genutzte zuerst. Der Fokus-Fehler in Sheets (im Screening von WP3 als B1 geführt) ist behoben und durch eine Prüfung im Browser gesichert.
4. Eigene Übung: Hauptmuskel und Nebenmuskeln wählen, die App verteilt (O4).
5. «Frontheben» und was im Katalog sonst fehlt.
6. Keine Vorlage-Pläne.

**STOP 4.** Vorschau-Build. Dario legt einen Plan mit sechs Übungen an und stoppt die Zeit.

### Block 5 – Streak, Meilensteine, Erfolge, Einstellungen, Onboarding

1. **K4:** Wochenziel, gehalten und voll, Streak, volle Wochen.
2. **K5:** Meilensteine nach der abgenommenen Liste (O1), abgeleitet aus den Sätzen.
3. Erfolge-Screen nach dem Mockup aus Block 0.
4. **K10:** Pause als Schalter. Ob sie auch rückwirkend für die letzte Woche gilt, hat Dario am STOP 0 entschieden (O10).
5. **K11:** Nachtragen bis sieben Tage, im Menü.
6. Einstellungen nach dem Mockup.
7. Onboarding in drei Schritten, nichts vorausgewählt.

**STOP 5.** Vorschau-Build mit Prüfdaten für eine Streak mit gehaltenen und vollen Wochen und für erreichte und offene Meilensteine.

### Block 6 – Härtung und Release-Kandidat

1. Alle Screens bei 320, 393 und 430. Kein Text abgeschnitten, nichts überlappt.
2. Der Start: «Training starten» ist tippbar, bevor der 3D-Körper geladen ist. Der Körper fällt ohne WebGL auf die bestehende Ersatzdarstellung zurück.
3. Offline, Update der installierten App, Backup, Import, Zurücksetzen.
4. Englisch vollständig.
5. Die Prüfungen, die nach dem Inventar an die Stelle der alten treten, laufen in einem Workflow.
6. `HANDOVER.md` und `CLAUDE.md` vollständig nachgeführt, `docs/device-tests.md` mit der Liste für Darios Prüfung auf dem iPhone, `docs/release-candidates.md` mit dem Kandidaten.

**STOP 6.** Nichts wird zusammengeführt. Den Merge und das Go-live ordnet Dario an, und nur er.

## 6. Der STOP-Bericht

Kurz und so, dass Dario mit Nummern antworten kann:

1. **Was gebaut ist**, in fünf Zeilen.
2. **Wo man es sieht:** Adresse der Vorschau, Bilder.
3. **Was geprüft ist und wie.** Was nur im Browser der Session geprüft ist und nicht auf einem iPhone, sagst du ausdrücklich.
4. **Abweichungen** von `konzept.md`, `design.md` oder dem Vertrag, mit Grund.
5. **Fragen**, nummeriert, jede mit deiner Empfehlung.
6. **Was der nächste Block braucht.**

## 7. Was nicht in WP4 gehört

Frauen-3D-Modell, Social, Ernährung, Coach, Pausen-Timer, Begleitfiguren, Haptik. Stösst du auf etwas davon, notier es unter «Next work» in `HANDOVER.md` und bau es nicht.
