# WP4 – STOP 3a

Stand: 9. Dezember 2026. Block 3a nach `plan.md`: der Trainings-Screen nach `final-training` und
die Eingabe – eine Übung auf einer kleinen Bühne, Satzzeilen, die mit den Werten vom letzten Mal
beginnen und mit einem Tap bestätigt werden (K6), kg und lb am Satz (K7), die drei Übungstypen
(K8), das laufende Training. Grundlage sind der Vertrag (§10), deine Antworten auf die Fragen 15,
16 und 20 (D205) und die Antworten von STOP 2b (D230). Was der Block entschieden hat, steht als
D231 bis D234 in `docs/decisions.md`.

Fünf Dinge vorweg:

- **Das Modell.** Den Block und diesen Bericht hat **Claude Fable 5.2** gebaut, in einer Session,
  ohne Agenten für eine Entscheidung.
- **Die Vorschau von 3a ist veröffentlicht:** <https://hnd7k02.github.io/Momentum-preview/>,
  `a88a83c` auf `main` von `Momentum-preview`, gebaut aus `f9dd16c`, als Vorspulen von
  `e33b4ce`; Pages hat sie ausgeliefert (einer der beiden Läufe dazu brauchte einen Neustart von
  Hand, Abschnitt 2). Sie öffnet eine eigene Datenbank, `momentum-gym-preview-3a`, und beginnt
  deshalb wieder mit der Einführung. Für ein «letztes Mal» ohne eine Woche Wartezeit:
  Einstellungen → «Prüfdaten laden» (Abschnitt 2). Die Seite selbst erreicht die Session nicht
  (`github.io` ist für sie gesperrt); geprüft sind die veröffentlichten Dateien, ausgeliefert wie
  GitHub Pages.
- **Was zu 3b gehört, ist nicht gebaut:** der Rekord, während er fällt (die grüne Zeile, «Rekord
  +1», das Aufleuchten im Ausschnitt), die Rückfrage bei einer unplausiblen Last, der
  Abschluss-Screen, «sofort in Chart und Körper», das neue Übungs-Detail. «Beenden» schliesst das
  Training und führt zurück.
- **Die sieben Fragen von STOP 1b sind unberührt.** Nichts an der Einführung, ihrem Grund, ihrer
  Schrift, am Pausenplaner oder am Service Worker der Live-App ist geändert.
- **Block 3b ist nicht begonnen.** Hier halte ich an.

## 1. Was gebaut ist

1. **Das Training liegt über dem Screen, von dem es gestartet wurde** (D233). Home, «Alle
   Muskelgruppen» und Erfolge bleiben darunter stehen – dieselben Elemente, auf Home derselbe
   3D-Körper, gehalten, ohne ein Bild zu zeichnen. Das Training ist eine Schicht: ein Eintrag in
   der History, die Adresse bleibt, **Zurück schliesst es** (die Geste wie der Knopf), und steht
   die Übungssuche offen, schliesst Zurück zuerst sie.
2. **Die Bühne** nach `final-training`: zurück, «Push A · 2 von 6» mit einer Marke je Übung,
   «Beenden»; darunter der Name der Übung, ihr **Verteilungsbalken** in den Muskelfarben mit der
   Legende in Worten («Brust 70 · Trizeps 20 · Schultern 10», jeder Anteil, auch die kleinen) und
   rechts der **Ausschnitt des Körpers** auf ihre Hauptgruppe – in 3a das Standbild des Körpers
   durch das Fenster, das die Kamera nähme (Abweichung 1).
3. **Die Karte der Übung:** «Zuletzt: 80 × 8 · 82,5 × 9», der Schalter kg | lb, die Satzzeilen.
   - **Erledigt:** grau, mit Nummer, Werten und einem neutralen Haken. Die Werte lassen sich in
     der Zeile korrigieren; die Nummer markiert den Aufwärmsatz («A»); der Haken nimmt den Satz
     wieder weg, mit «Rückgängig».
   - **Aktiv:** weiss mit violettem Rahmen und Hof, **vorausgefüllt**, mit dem violetten
     Bestätigen-Knopf. Darunter steht, woher die Werte kommen.
4. **Vorausgefüllt, ein Tap bestätigt** (K6). Die offene Zeile beginnt mit dem Arbeitssatz des
   letzten Mals an derselben Stelle; hat das letzte Mal dort keinen, mit dem Satz davor von
   heute; sonst leer. Ein Tap auf den Haken speichert genau das – ein Feld, in das niemand
   getippt hat, als die Gramm, mit denen es begann, nie als sein gerundeter Text. Eine Zeile steht
   von selbst offen, bis heute so viele Arbeitssätze stehen wie beim letzten Mal; danach fügt
   «Satz» eine weitere an. Eine leere Zeile sagt, was fehlt, und schreibt nichts.
5. **Nichts wird gespeichert, bevor ein Satz bestätigt ist** (D128, wie bisher): nicht das
   geöffnete Training, nicht die gewählte Übung, nicht die getippte Zeile. Darunter liegen die
   Schreibschlange, die Entwürfe und «Rückgängig» von WP3, unverändert bis auf eine Stelle: Ein
   Tap ist jetzt an das gebunden, worauf er wirkt. Vorher sperrte ein Tap den ganzen Screen, und
   «Übung entfernen» gleich nach einem Haken ging verloren.
6. **K8 – die drei Übungstypen** (D231):
   - **Gewicht:** «80 kg × 8 Wdh.»
   - **Körpergewicht:** «+5 kg × 10 Wdh.», die Zusatzlast mit Plus, leer heisst «nichts dazu»;
     mit Hilfe der Maschine «−20 kg × 8 Wdh.», und die Hilfe muss getippt sein, auch eine Null.
     In der Karte steht «Dein Körpergewicht (80 kg) zählt mit.» – oder, wo es fehlt, dass es
     fehlt, mit «Eintragen».
   - **Zeit:** «60 Sekunden», ohne Gewicht, ohne Wiederholungen, ohne den Schalter kg | lb. Ein
     Satz auf Zeit zählt mit seinen Sekunden – für den Wert des Tags, den Rekord, den Trend – und
     gibt kein Arbeitsvolumen.
   - **Die Liste der Zeit-Übungen:** heute eine, der **Plank**. Kein anderer Eintrag des Katalogs
     ist ein Halten auf Zeit. Der Vorschlag für weitere steht als Frage 1.
7. **K7 – kg und lb am Satz** (D232). Jeder Satz mit Last merkt sich die Einheit, in der er
   getippt wurde. Die Einheit einer Übung ist die ihres letzten Satzes; der Schalter in der Karte
   wählt sie für die nächste Zeile. **135 lb erscheinen als 135** – gespeichert als 61 235 g –,
   auch nach einem Neuladen, und eine Zeile, die damit vorausgefüllt ist, bestätigt dieselben
   Gramm. Pfund haben bis zu zwei Dezimalstellen (ein Viertelpfund bleibt 2,25). Ein Satz der
   anderen Einheit behält im Training seine eigene: «80 kg» steht neben «135 lb».
8. **Schreibweise** (Frage 20, und aus 2b offen): Last zuerst, «82,5 kg × 8», mit echtem Malzeichen
   – im Training, im Muskel-Detail und im Übungs-Detail. **Gewichte stehen auf Deutsch mit Komma**,
   auf Englisch mit Punkt; getippt wird beides gelesen.
9. **Die anderen Übungen** stehen unter «Als Nächstes» und, was davor liegt, unter «Davor»: Name,
   Punkte in den Muskelfarben, und «3 × kg» (so viele Sätze wie beim letzten Mal), «3 Sätze» (die
   von heute) oder nur die Einheit. Ein Tipp macht eine zur Übung auf der Bühne. Ziehen kommt in
   Block 4. Unten «Übung hinzufügen».
10. **Laufendes Training:** Zurück lässt es offen, und Home zeigt «Training fortsetzen». **Zurück
    behält, was getippt war** – die offenen Zeilen, die gewählte Einheit, die Übung auf der Bühne
    –, bis das Training des Tages das nächste Mal geöffnet wird; der Zurück-Knopf des Screens
    behält nichts. «Beenden» schliesst das Training ab; danach steht im Dock wieder «Training
    starten» (Frage 5).
11. **Unter der Oberfläche, gefunden beim Bau der Prüfung:** Eine Katalog-Übung wird so belastet,
    wie ihr Katalog-Eintrag es sagt – wie schon ihre Verteilung –, nicht wie die Kopie, die das
    Gerät einmal gespeichert hat. Ein Plan konnte eine Katalog-Übung nennen, bevor das Gerät den
    Katalog gespeichert hatte (das tut die Übungssuche beim ersten Öffnen); der Plank in einem
    solchen Plan fragte nach einem Gewicht.
12. **Weg ist** der Trainings-Screen von WP3 (`GymSessionScreen.tsx`), 40 seiner CSS-Regeln und 21
    Texte, die niemand mehr las.

## 2. Wo man es sieht

**Die Vorschau:** <https://hnd7k02.github.io/Momentum-preview/> – `a88a83c` auf `main` von
`Momentum-preview`, gebaut aus `f9dd16c`.

Pages hat `a88a83c` ausgeliefert: «pages build and deployment» ist grün (Lauf 48397477619). Der
eigene Lauf des Repositories, «Publish preview», scheiterte beim Push an seinem letzten Schritt:
Die Ablage, die er eben hochgeladen hatte, war für den Schritt danach noch nicht zu finden – ein
Fehler auf der Seite von GitHub Actions, nicht an den Dateien. Denselben Lauf zu wiederholen half
nicht (er hat dann zwei Ablagen und bricht daran ab); ich habe den Workflow deshalb einmal von
Hand neu gestartet, wie er es vorsieht: **grün für `a88a83c`** (Lauf 48397916180). An den Dateien
ist dabei nichts geändert, und es gibt keinen zusätzlichen Commit.

Die Datenbank ist neu (`momentum-gym-preview-3a`): Die Vorschau beginnt mit der Einführung, und
was du in der Vorschau von 2b eingetragen hast, bleibt auf dem Gerät liegen und wird nicht mehr
geöffnet.

**Drei Sätze je Typ:**

1. Einführung durchgehen. «Training starten» – ohne Plan öffnet sich ein freies Training.
2. «Übung hinzufügen» → **Bankdrücken** (Gewicht): Werte tippen, Haken. «Satz»: die Zeile ist mit
   dem Satz davor vorausgefüllt, ein Tap.
3. «Übung hinzufügen» → **Dips** oder **Klimmzüge** (Körpergewicht): nur Wiederholungen, oder mit
   Zusatzlast. In der Karte «Eintragen» für dein Körpergewicht.
4. «Übung hinzufügen» → **Plank** (Zeit): Sekunden.
5. Dazu einmal **lb**: bei einer Übung den Schalter auf lb, 135 tippen, bestätigen, das Training
   mit Zurück verlassen, die App neu laden, «Training fortsetzen».

**«Vorausgefüllt vom letzten Mal»** siehst du am ersten Tag nur mit Prüfdaten: Einstellungen →
«Prüfdaten laden» → «Ersetzen», dann «Training starten» → «Übung hinzufügen» → Bankdrücken. In
der Karte steht «Zuletzt: …», und die Zeile ist damit vorausgefüllt. (Ohne Prüfdaten: das
Training von heute beenden und morgen dieselbe Übung wählen.)

Die Bilder liegen unter `docs/wp4/stop-berichte/bilder-3a/`, aufgenommen von der Prüfung
`workout.mjs` am Build dieses Blocks, je bei 320, 393 und 430:

| Bild | Was es zeigt |
|---|---|
| `<breite>-training-leer.webp` | ein freies Training, eben geöffnet |
| `<breite>-training.webp` | Bankdrücken: ein Aufwärmsatz («A»), ein erledigter Satz, die aktive Zeile, vorausgefüllt vom Satz davor |
| `<breite>-training-breit.webp` | die breiteste Zeile, die es gibt: Klimmzüge assistiert in Pfund mit zwei Dezimalstellen, mit dem Hinweis zum Aufwärmsatz und der Zeile zum Körpergewicht |
| `<breite>-training-zeit.webp` | der Plank: Sekunden, kein Schalter kg \| lb |

Nur bei 393:

| Bild | Was es zeigt |
|---|---|
| `393-training-vorausgefuellt.webp` | eine Woche später: «Zuletzt: 80 × 8 · 82,5 × 9», der erste Satz bestätigt, die zweite Zeile steht von selbst offen |
| `393-training-pfund.webp` | «80 kg» und «82,5 kg» neben «135 lb» in einer Karte |
| `393-training-koerpergewicht.webp` | Dips mit «+5 kg» und «Dein Körpergewicht (80 kg) zählt mit.» |
| `393-training-hilfe.webp` | Klimmzüge assistiert: «−20 kg × 8 Wdh.» |
| `393-training-plan.webp` | ein Training nach Plan: «Oberkörper · 1 von 3», «Als Nächstes» |
| `393-training-zwei-listen.webp` | die zweite von drei Übungen: «Als Nächstes» und «Davor» |
| `393-home-fortsetzen.webp` | Home mit «Training fortsetzen» |

## 3. Was geprüft ist und wie

| Was | Wie | Ergebnis |
|---|---|---|
| Typprüfung | `tsc -b` | endet mit 0 |
| Tests | `npm run test`, gelesen am Exit-Code | endet mit 0: 88 Dateien, 1327 Tests, keiner übersprungen (2b: 85 und 1263) |
| **Das Training** | **`workout.mjs`**, neu, an zwei festen Tagen im Abstand einer Woche | **141 von 141** – nach jedem Schritt aus der Datenbank gelesen: Ein geöffnetes Training, eine gewählte Übung und eine getippte Zeile schreiben nichts (frei und nach Plan); der erste Haken legt Session und Satz an, mit Einheit, Verteilung und Belastungsart. Home darunter ist dasselbe Element mit demselben Grafik-Kontext, und während im Training getippt und gescrollt wird, geht **kein Zeichenaufruf** an den Körper. Zurück schliesst wie eine Schicht, die Suche zuerst. Die Zeile beginnt mit dem letzten Mal, ein Tap speichert es aufs Gramm. Der Haken einer erledigten Zeile und «Übung entfernen» kommen mit «Rückgängig» als dieselben Sätze zurück, ein Aufwärmsatz markiert. 135 lb bleiben 135 (61 235 g, `weightUnit: 'lb'`), über ein Neuladen. Je drei Sätze der drei Typen. Zurück behält das Getippte, der Knopf nicht. «Training fortsetzen» bis «Beenden». Ein Plan mit einer Zusatz-Übung: Der Plan bleibt, wie er war. |
| … an vier Breiten | dieselbe Suite, 320, 360, 393, 430, je drei Zustände | in der breitesten Zeile («−132,28 lb × 12 Wdh.»), mit Aufwärmsatz und offener Zeile, und beim Plank: nicht breiter als der Bildschirm, keine Zeile breiter als ihre Karte, nichts seitlich abgeschnitten, **jede Tippfläche 44 px**, **jeder Text an seinen Bildpunkten gemessen bei 4,5:1**, die Seite hinunter (niedrigster Wert 4,70) |
| Die Regeln der Zeile | `nextSet.test.ts` (12 Tests), `workoutScreen.test.tsx` (32 Tests am Screen), `setFacts.test.ts`, `setText.test.ts`, `weight.test.ts` | Teil von `npm run test`: womit eine Zeile beginnt und was ein Tap schreibt; die Einheit am Satz und die der Übung; 60 000 Hundertstelpfund kommen zurück, wie sie getippt wurden; ein Satz auf Zeit ist seine Sekunden und sonst nichts; die Belastungsart einer Katalog-Übung kommt aus dem Katalog |
| Die Hülle | `wp4-shell.mjs`, 320, 360, 393, 430 | 263 von 263 – liest den neuen Screen; die Zwei-Tap-Tabelle mit «Training starten», «mit Plan», «frei» und «fortsetzen» geht durch |
| Die Suche | `exercise-search.mjs` | 115 von 115, nach der Umstellung unten |
| Die Einführung, das Update | `onboarding.mjs`, `update-in-place.mjs` | 358 von 358, 31 von 31 |
| Körper und Zustände | `muscles.mjs`, `body.mjs`, `body-colours.mjs`, `body-reach.mjs` | 170 von 170, 98 von 98, 41 von 41, 12 von 12 – `body-reach` allein braucht 40 Minuten. `muscles` hat eine Prüfung mehr als in 2b: die Regel für «Leistungstrend» aus der Nacharbeit, das Mittel vor dem Runden |
| Die Dateien der Vorschau | `workout.mjs` und `onboarding.mjs` an genau den Dateien, die veröffentlicht sind, unter `/Momentum-preview/` und ausgeliefert wie Pages | 141 von 141 und 358 von 358, dazu `muscles.mjs` mit den Prüfdaten: 170 von 170. Kein `sw.js`, keine Sourcemaps; Icons, Manifest und Modell Byte für Byte die von Block 1a. Der Weg aus Abschnitt 2 an diesen Dateien: nach «Prüfdaten laden» steht bei Bankdrücken «Zuletzt: 67,5 × 8 · 67,5 × 8 · 67,5 × 7», die Zeile ist damit vorausgefüllt, und nach einem Tap steht die zweite von selbst da |
| **Alles zusammen** | **`npm run verify` ohne Auswahl**, ausgeliefert wie GitHub Pages | **endet mit 0: neun Suites, 1229 von 1229 Prüfungen**, 55 Minuten (2b: acht Suites, 1087). Gelaufen am Stand von `cd84c65`; `f9dd16c` danach ändert nur Dokumente |
| Workflow | `verify-wp4.yml` beim Push auf `claude/momentum-wp4` | **grün für `f9dd16c`** (Lauf 48397354844, 17 Minuten): `tsc -b`, `npm run test` mit 88 Dateien und 1327 Tests, die drei Builds und acht Suites mit 1217 von 1217 Prüfungen – `workout` 141 von 141, `wp4-shell` 263 von 263, `muscles` 170 von 170, `body` 98 von 98, `body-colours` 41 von 41, `onboarding` 358 von 358, `exercise-search` 115 von 115, `update-in-place` 31 von 31. `body-reach` lässt der Workflow aus; es ist in der Session gelaufen (oben). Der Commit danach bringt nur diesen Bericht und seine Bilder. |

**Prüfungen, die rot waren und die ich umgestellt habe statt der App** – bei keiner ist eine
Schwelle gesenkt:

1. **`exercise-search.mjs`, «eigengewicht» findet genau die Übungen, die es muss** (sechsmal: vier
   Breiten, der Plan-Editor, Englisch). Die Prüfung las ihre Liste aus dem Katalog als «jeder
   Eintrag mit der Belastungsart Körpergewicht» – 25 Übungen, seit der Plank eine Zeit-Übung ist.
   Die Suche fand 26, den Plank dazu: über sein Gerät «Eigengewicht», wie schon immer. Das ist
   richtig – wer «eigengewicht» sucht, will den Plank finden –, und `search.test.ts` nennt
   dieselben 26 von Hand. Die Liste der Prüfung heisst jetzt «mit dem eigenen Körper belastet
   oder gehalten»: dieselben 26 Übungen wie vor K8, weiterhin genau, keine mehr und keine
   weniger.
2. **`wp4-shell.mjs`** suchte den Screen von WP3 an seinen Klassen (`.gym-session`) und hätte ihn
   nicht mehr gefunden. Sie liest jetzt den neuen; was sie verlangt, ist gleich geblieben
   (nichts abgeschnitten, Text bei 4,5:1, die Zahl der Taps). Eine Prüfung verlangt etwas
   anderes als vorher: «Training fortsetzen» hielt früher «genau ein Übungskopf», jetzt «die
   Übung steht auf der Bühne, mit ihrem einen Satz, und keine zweite». Und der Scroll-Bereich,
   den sie misst, ist der oberste – unter dem Training steht ja Home.
3. **`exerciseDetailChart.test.tsx`** (dreimal) erwartete «10 × 62.5 kg»; die App schreibt nach
   Frage 20 «62,5 kg × 10». Die Erwartung ist die neue Schreibweise.
4. **`designRules.test.ts`** führt die Dateien, die eine Muskelfarbe lesen dürfen. Der neue Screen
   ist dazugekommen: Der Verteilungsbalken und die Punkte sind, «was von einem Muskel gezeichnet
   ist» (D226). Die Regel selbst ist unverändert.

Die Tests des alten Screens (`gym/workoutScreen.test.tsx`) sind mit ihm gegangen; was sie hielten
– der Entwurf, der nichts schreibt, die Session, die mit ihrem letzten Satz geht und mit dem
nächsten wiederkommt, beide «Rückgängig», der Aufwärmsatz, das Warten auf den laufenden
Schreibvorgang –, halten die 32 Tests des neuen.

**Nur im Session-Browser geprüft, nicht auf einem iPhone:** alles. Was der Browser der Session
nicht zeigen kann, steht in Abschnitt 7: die Tastatur über der Zeile, die Felder unter dem Finger,
die Zurück-Geste, die Sicherheitsbereiche, die Systemschrift (die Suites zeichnen Inter), WebKit.

**Auf Englisch** ist der Screen im Browser nicht geprüft; dass ein Gewicht dort mit Punkt steht
und die Texte dieselben Platzhalter haben, halten die Unit-Tests.

**Nicht gelaufen:** die geparkten Suites unter `scripts/verify/wp3/`. Sechs davon prüften das
Training von WP3; was sie hielten, hält `workout.mjs` (`scripts/verify/README.md`, «Rebuilt in
block 3a»). `today-in-charts` wartet auf 3b.

## 4. Abweichungen und Annahmen

Gegenüber dem Entwurf `final-training` und dem Vertrag §10:

1. **Der Ausschnitt ist ein Standbild, und die Gruppe leuchtet darin nicht.** Der Plan sagt für 3a
   «Ausschnitt (mit seinem Standbild)». Es ist das Standbild des Körpers (von vorn oder von
   hinten) durch das Fenster der Hauptgruppe, in der Körperfarbe. Der lebende Körper wäre ein
   zweiter Grafik-Kontext über dem gehaltenen von Home; das gehört mit dem Aufleuchten zu 3b und
   wird dort gemessen (Frage 7).
2. **Zwei Zustände der Satzzeile statt drei.** Erledigt und aktiv stehen; der dritte, «Rekord»,
   kommt mit dem Rekord in 3b.
3. **«Satz» steht nur, wenn keine Zeile offen ist.** Der Entwurf zeigt die offene Zeile und
   «+ Satz» gleichzeitig. Bei mir gibt es eine offene Zeile aufs Mal (Frage 3).
4. **Wann eine Zeile von selbst offen steht:** bis heute so viele Arbeitssätze stehen wie beim
   letzten Mal, ohne letztes Mal einer. Ein Aufwärmsatz verbraucht keinen Platz. Das Konzept sagt
   «jeder Satz zeigt die Werte vom letzten Mal»; wie viele Zeilen warten, sagt es nicht.
5. **Der Haken einer erledigten Zeile nimmt den Satz weg**, mit «Rückgängig». Der Entwurf nennt
   den Haken «Satz 1 erledigt» und sagt nicht, was ein Tipp tut; der Vertrag sagt nicht, wie ein
   Satz gelöscht wird (Frage 2).
6. **«Davor»** ist eine zweite Liste, die der Entwurf nicht hat; er zeigt nur «Als Nächstes». Ohne
   sie käme man zu einer früheren Übung nicht zurück. Die Zeilen haben noch keinen Ziehgriff
   (Block 4), und «3 × kg» zählt die Sätze des letzten Mals (Frage 4).
7. **«Übung entfernen»** ist ein leiser Textknopf unter der Karte, mit «Rückgängig». Der Vertrag
   sieht dafür das Wischen vor; das kommt mit dem Ziehen in Block 4.
8. **Die Zahl und ihre Einheit sind ein Feld.** «80 kg» ist eine Tippfläche von mindestens 44 px,
   nicht ein schmales Feld neben einem Wort; ein leeres Feld ist ein graues Kästchen, keine Null.
9. **Bei 320 px steht ein langer Wert kleiner:** Hat ein Wert fünf Zeichen oder mehr
   («132,28»), stehen die Zahlen dieser Zeile unter 375 px Breite in 17 px statt 22 px, damit die
   Zeile eine Zeile bleibt. Das ist die Stufe einer Zahl in einer Zeile (Vertrag §3), keine neue
   Grösse; «82,5 kg × 8 Wdh.» steht auch bei 320 in 22 px.
10. **Bei 320 px trennt ein langer Name:** «Bankdrü-cken» steht auf zwei Zeilen neben dem
    Ausschnitt (`320-training.webp`).
11. **Zeit:** in der Zeile «60 Sekunden» (Vertrag), in «Zuletzt» und in den Listen «60 Sek.».
12. **«Zuletzt» nennt die Einheit nur, wo sie abweicht:** «Zuletzt: 80 × 8 · 82,5 × 9» neben dem
    Schalter, wie im Entwurf; ein Satz der anderen Einheit steht dort mit ihr («135 lb × 5»).
13. **Das Körpergewicht** wird in der Karte der Übung eingetragen, als Eintrag von heute. Der
    Vertrag nennt nur den Satz «Dein Körpergewicht (78,4 kg) zählt mit.» (Frage 6).
14. **Im Muskel-Detail und im Übungs-Detail** steht ein Satz in der Einheit der Übung – der ihres
    letzten Satzes –, umgerechnet, wo er in der anderen getippt wurde. Im Training steht jeder
    Satz in seiner eigenen (Frage 8).
15. **Die Marken am Kopf:** eine je Übung; hell ist, was einen Satz hat, und die Übung auf der
    Bühne.
16. **Nach «Beenden»** gibt es keinen Abschluss-Screen (3b); das Training schliesst sich.
17. **Die Planwahl sagt noch «Freie Session»**, das Training «Freies Training». Die Planwahl
    bekommt ihre Form in Block 4.

Was sich darunter geändert hat:

18. **Der Plank ist eine Zeit-Übung** – die eine Ausnahme von «die 49 ältesten Einträge behalten
    ihre Belastungsart» (D171), nach deiner Antwort auf Frage 16. Seine Sätze von früher bleiben,
    was sie waren: Ein Satz ohne Sekunden wird als der Körpergewicht-Satz gelesen, als der er
    eingetragen wurde.
19. **Die Belastungsart einer Katalog-Übung kommt aus dem Katalog** (D231, oben 11). Die Kopie auf
    dem Gerät behält ihren Namen und wird nie überschrieben.
20. **Ein Backup der Vorschau von 2b nimmt 3a nicht an:** Seine Sätze sagen nicht, in welcher
    Einheit sie getippt wurden. Es gibt nur Vorschau-Daten; die Live-App beginnt mit allem davon
    ab dem ersten Tag. Das Format bleibt 4.
21. **Die Einstellung «Einheit»** gilt jetzt für Übungen ohne Satz, das Körpergewicht und das
    Arbeitsvolumen (15d). Wer sie umstellt, ändert keine Übung, die schon einen Satz hat.

## 5. Fragen

Alle acht sind nach der Empfehlung gebaut. Bei jeder steht, was sich ändert, wenn du anders
antwortest.

1. **Welche Übungen werden Zeit-Übungen?** Im Katalog von heute ist nur der Plank ein Halten auf
   Zeit. **Empfehlung:** In Block 4, wo der Katalog wächst, kommen fünf neue Einträge auf Zeit
   dazu: Seitstütz, Wandsitzen, Hängen an der Stange, L-Sitz, Hollow Hold. Farmer's Walk bleibt
   eine Gewichts-Übung. *Was daran hängt:* nur der Katalog; die Eingabe steht.
2. **Wie nimmt man einen Satz weg?** **Gebaut:** ein Tipp auf den Haken der erledigten Zeile, mit
   «Rückgängig». **Empfehlung:** so lassen. *Anders:* Der Haken tut nichts, und ein Satz wird wie
   eine Übung nach links weggewischt – das käme mit dem Wischen in Block 4.
3. **«Satz» nur, wenn keine Zeile offen ist?** **Empfehlung:** ja; eine offene Zeile aufs Mal.
   *Anders:* «+ Satz» steht immer unter den Zeilen wie im Entwurf und legt eine zweite offene
   Zeile an.
4. **«Als Nächstes» und «Davor», und ein Tipp wechselt die Übung?** **Empfehlung:** ja. *Anders:*
   eine einzige Liste in der Reihenfolge des Trainings, mit der laufenden Übung darin markiert.
5. **Was zeigt das Dock nach «Beenden»?** (Aus STOP 1a, D213.) **Gebaut:** «Training starten»;
   ein Tipp öffnet das Training des Tages wieder, und erst ein neuer Satz macht es wieder zum
   laufenden. **Empfehlung:** so. *Anders:* Nach «Beenden» ist das Training des Tages zu, und
   «Training starten» sagt das – dann lässt sich ein vergessener Satz heute nur über das
   Nachtragen von Block 5 ergänzen.
6. **Das Körpergewicht in der Karte der Übung eintragen?** **Empfehlung:** ja, bis Block 5 ihm in
   den Einstellungen seinen Platz gibt; danach bleibt in der Karte der Satz mit dem Wert und ein
   Verweis.
7. **Der Ausschnitt in 3b:** der lebende Körper, der beim Rekord aufleuchtet (ein zweiter
   3D-Körper über dem gehaltenen von Home), oder ein Bild, das aufleuchtet? **Empfehlung:** Ich
   messe in 3b zuerst, was der zweite Körper auf dem iPhone kostet, und lege dir das Ergebnis mit
   beiden Wegen vor. In 3a steht das Standbild.
8. **Die Einheit eines Satzes ausserhalb des Trainings.** K7 sagt: «Angezeigt wird in der
   Einheit, in der eingegeben wurde.» Im Training ist das so. Im Muskel-Detail und im
   Übungs-Detail steht ein Satz heute in der Einheit der Übung, umgerechnet, wo er in der anderen
   getippt wurde – dort stehen Sätze zum Vergleich untereinander. **Empfehlung:** mit dem neuen
   Übungs-Detail in 3b jeden Satz in seiner eigenen Einheit zeigen, K7 wörtlich; bis dahin so.

## 6. Was Block 3b braucht

- **Deine Review von 3a** und dein Wort zum Weitermachen.
- Deine Antworten auf die Fragen oben, vor allem 2, 3 und 5 (was du im Training in der Hand
  hast) und 7 (der Ausschnitt).
- **Die sieben Fragen von STOP 1b** sind weiter offen; 3b hängt nicht daran.
- Für 3b selbst (`plan.md`): der Rekord mit seinem Effekt und dem dritten Zustand der Zeile, der
  leise Vermerk «besser als das letzte Mal» (Nachtrag §1, Frage 34), die Rückfrage nach O3, der
  Abschluss-Screen nach Mockup 07 mit «Als Plan speichern», «sofort in Chart und Körper», das
  Übungs-Detail in seiner neuen Form (D230).

## 7. Auf dem iPhone prüfen

Die Vorschau öffnen, die Einführung durchgehen.

1. **Drei Sätze je Typ** (Abschnitt 2): Bankdrücken, Dips oder Klimmzüge, Plank. Geht das Tippen
   in die Felder leicht – triffst du Gewicht und Wiederholungen auf Anhieb, auch einhändig?
2. **Die Tastatur:** Steht die Zeile, in die du tippst, über der Tastatur und nicht darunter?
   Erscheint der Ziffernblock, beim Gewicht mit Komma? Bleibt nach «Fertig» auf der Tastatur
   alles an seinem Platz?
3. **Ein Tap bestätigt:** nach «Prüfdaten laden» Bankdrücken wählen – «Zuletzt: …», die Zeile
   vorausgefüllt, ein Tap auf den Haken. Steht danach die nächste Zeile von selbst da?
4. **Der Haken einer erledigten Zeile:** nimmt den Satz weg, unten «Rückgängig». Passiert dir das
   aus Versehen? (Frage 2)
5. **lb:** Schalter auf lb, 135 und 2,25 tippen. Stehen sie genau so da, auch nach einem
   Neuladen?
6. **Zurück:** die Wischgeste vom Rand schliesst das Training; Home steht sofort da, **der Körper
   ohne Neuaufbau**, und im Dock «Training fortsetzen». Getipptes steht beim Fortsetzen wieder
   da.
7. **Die Bühne des Trainings:** Liest sich die Uhr über dem Violett? Der Ausschnitt des Körpers –
   passt er zur Übung (Brust von vorn, Rücken von hinten)? Stört, dass nichts leuchtet? (Frage 7)
8. **«Als Nächstes» und «Davor»:** mit drei Übungen hin und her wechseln.
9. **«Beenden»:** Das Training schliesst sich, im Dock «Training starten». Ein Tipp darauf öffnet
   es wieder. (Frage 5)
10. **Bei einer Körpergewicht-Übung** «Eintragen»: dein Gewicht, «Gewicht sichern». Steht der
    Satz danach mit deinem Wert da?
11. **Das Muskel-Detail nach dem Training:** Home, eine trainierte Gruppe öffnen. Die Sätze
    stehen mit der Last zuerst und mit Komma.

Sag mir bei 1, 2, 4 und 6, was du erlebt hast.
