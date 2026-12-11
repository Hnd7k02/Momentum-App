# STOP 6 – Härtung und Release-Kandidat

Donnerstag, 10. Dezember 2026. Auftrag: «Fix veröffentlichen, offene Antworten bauen, Block 6».
Gebaut auf dem Session-Branch `claude/momentum-wp4-nachtlauf-qd4jnb`; `claude/momentum-wp4` ist
auf denselben Stand vorgespult. **Nichts ist zusammengeführt, nichts ist live gegangen, es gibt
keinen Pull Request.** Der Aufbau folgt der Review der Nacht (`review-nacht-2026-12-10.md`).

## 0. Kurz vorweg

- **Deine zwei Funde vom iPhone sind gebaut** (Abschnitt 1): Nach «Beenden» fragt «Training
  starten» wieder, und die Wahl beginnt ein eigenes Training – ein Tag zählt weiter einmal
  (D250). Die offene Zeile ist leer, das letzte Mal steht grau darin, gespeichert wird nur, was
  getippt ist, und nichts wird markiert (D251). Geprüft im Browser, dein Gang als eigene Suite
  (`two-workouts.mjs`).
- **Der Kandidat ist `d448488`** – die Gym-App mit allen sechs Blöcken. Live ist weiter `f42823f`,
  die App vor WP4.
- **Vorschau:** <https://hnd7k02.github.io/Momentum-preview/> (`Momentum-preview` `5456972`),
  gebaut aus `d448488`, eigene Datenbank `momentum-gym-preview-rc2`, ohne Service Worker. Ein
  Gerät mit der Vorschau vom Nachmittag (aus `224cfa7`) behält, was es eingetragen hat – dieselbe
  Datenbank; eines mit einer früheren beginnt bei der Einführung, danach Einstellungen →
  «Prüfdaten laden».
- **`tsc -b`, `npm run test` und `npm run verify` ohne Auswahl enden mit 0** – 106 Dateien, 1665
  Tests; sechzehn Suiten im Browser, 3211 Prüfungen, `body-reach` eingeschlossen (Abschnitt 4).
  Der erste volle Lauf endete mit 1, an einer Prüfung, die zu früh las (Fehler 32).
- **Deine 52 Antworten sind gebaut, wo sie etwas zu bauen gaben** (Abschnitt 2, Tabelle): sieben
  Fragen, sieben Commits. Vier warten auf das iPhone, eine halbe (die Befehlsformen) hatte keine
  Empfehlung und kommt hier mit einer wieder.
- **Die Prüfdaten sind aus dem Live-Build heraus** (D248), und eine Prüfung liest die Dateien.
- **`scripts/verify/wp3/` ist leer.**
- **Block 6 hat zehn Fehler der App gefunden und behoben** (Abschnitt 7): die Prüfdaten im
  Live-Build, zwei falsche Wörter im Import, ein Sheet ohne sein Stylesheet, ein Ziel, das bei
  320 px in das Feld daneben reichte, drei Umbrüche bei 320 px, ein Rekord mit dem laufenden
  Jahr – und eine Vorschau, die weiss blieb, wenn die Datei der Prüfdaten nicht ankam. Acht
  fanden die neuen Prüfungen und ihre Bilder, zwei eine Review mehrerer Agenten am Ende. Dazu
  zwei Sätze in Dokumenten, darunter einer in `CLAUDE.md`, der mehr versprach, als der Code hält
  (D249).
- **Die Reviews deiner zwei Funde fanden achtzehn weitere, alle behoben** (Fehler 14 bis 31):
  unter anderem eine halb getippte Zeile, die jeden Tipp anhielt statt einen, die Karte eines
  Plans, die ein zweites laufendes Training begann, und das Dock, dessen Wort bei 320 px aus
  seinem Knopf ragte.
- **Die wichtigsten Fragen** stehen in Abschnitt 10 zuoberst; **die zehn wichtigsten Punkte
  für das iPhone** in Abschnitt 11 und ausführlich in `docs/device-tests.md`.
- **Das Modell:** Claude Fable 5.2, wie im Auftrag vorgesehen, bis zu deinem Wechsel am Vormittag;
  danach Claude Opus 5.5 mit «ultracode» (Abschnitt 14).

## 1. Deine zwei Funde vom iPhone (D250, D251)

Gemeldet am 10. Dezember, während der volle Prüflauf am ersten Kandidaten (`353b7fa`) lief. Der
Lauf ist angehalten, beides ist gebaut, und alle Prüfungen sind danach am neuen Kandidaten noch
einmal gelaufen (Abschnitt 4). Beide Entscheide nennen die alten, die sie ersetzen, und
`CLAUDE.md` ist nachgeführt (`2521bdc`).

### Ein zweites Training am Tag (D250)

**Was du gesehen hast:** «Pull» gestartet, beendet, wieder «Training starten» – und Pull öffnete
sich wieder. Das war Regel: Seit D128 hatte ein Tag ein Training, und ein zweiter Start setzte es
fort.

**Was jetzt gilt:**

- Ist das Training des Tages beendet, fragt «Training starten» wieder wie immer: die Pläne und
  «Freies Training». Die Wahl beginnt ein **eigenes Training mit eigener Session** – gespeichert
  wie immer erst mit dem ersten Satz.
- Ein laufendes Training (ein Satz, nicht beendet) wird fortgesetzt; «Training fortsetzen» bleibt.
  Das Wort des Docks und was sein Tipp tut, lesen dieselbe Funktion.
- Woche, Streak und die Meilensteine der Wochen zählen einen Tag **einmal**. Kennzahl, Trend und
  Rekord lesen einen Übungstag als **einen** Tag, mit den Sätzen aller Trainings des Tages.
- «Letzte 7 Tage» zeigt jedes Training eines Tages als eigene Zeile.
- Die Prüfung des Backups «ein Tag hat ein Training» ist weg; das Format bleibt 4.
- Die Vorschau hat eine neue Datenbank, `momentum-gym-preview-rc2`, und keine Migration.

**Was ich dazu entschieden habe, ohne dass dein Auftrag es sagt** – je eine Frage in Abschnitt 10:

- **«Heute» in der Auswahl.** Die beendeten Trainings von heute stehen unter «Freies Training»,
  je als Zeile, die es öffnet – sonst gäbe es heute keinen Weg mehr zu einem beendeten Training,
  um einen Tippfehler zu korrigieren. Ohne Plan fragt «Training starten» nur dann; sonst beginnt
  ein freies Training sofort, wie bisher (Frage 1).
- **Jeder Start setzt ein laufendes Training fort** – das Dock, die Karte eines Plans, der Screen
  eines Plans, «Freies Training», «Letzte 7 Tage». Hast du etwas anderes gewählt, sagt die App:
  «Heute läuft schon ein Training. Es geht dort weiter.» Der erste Bau liess die Karte eines
  Plans ein zweites laufendes Training beginnen, und das Dock fand das erste nicht mehr (die
  Review, Abschnitt 7).
- **«Letztes Mal» ist das letzte frühere Training mit dieser Übung** – am Abend das vom Morgen
  (Frage 2).
- **Ein Rekord misst sich am Tag:** Ein Satz am Abend sagt «Rekord» nur, wenn er auch jeden Satz
  vom Morgen schlägt (Frage 11).
- **Der Abschluss nennt die Meilensteine, die dieses Training erreicht hat und ohne es nicht
  erreicht wären.** Ein zweiter Abschluss am Tag wiederholt den ersten nicht.
- **Die Woche zählt Trainingstage, und ihre Sätze sagen es:** «Noch ein Trainingstag, und sie ist
  voll.» im Abschluss, «1 von 2 Trainingstagen» in Erfolge. Mit «Noch ein Training» hätte der
  Abschluss nach einem zweiten Training am Tag dasselbe noch einmal versprochen. Die Einführung
  («Ab 2 Trainings ist die Woche gehalten …») und der Hinweis in den Einstellungen sagen weiter
  «Trainings» (Frage 15).
- **«Letzte 7 Tage»:** jedes Training als Zeile, in der Reihenfolge, in der sie begannen; darunter
  die Pläne und «Freies Training» für ein weiteres – läuft an jenem Tag noch eines, geht es dort
  weiter, wie überall, und die Überschrift über den Wahlen sagt es schon vor dem Tipp
  (Frage 10). Tragen zwei Trainings eines Tages denselben Namen, nennt die Zeile, wann es
  begann – aber nur eine Uhrzeit jenes Tages; ein nachgetragenes sagt stattdessen «Training 2
  von 3».
- **Was die Zurück-Geste behält, gehört zu einem Training** – zu seiner Session, vor dem ersten
  Satz zu Tag und Wahl. Getipptes wandert nie von einem Training des Tages ins andere. Was sie
  behielt, zieht mit der Session um, sobald der erste Satz sie macht, und folgt jedem Schreiben,
  auf das sie nicht wartete; ein geleertes Training kommt mit seinem nächsten Satz als dasselbe
  zurück (D137).
- **Das Prüfprofil hat einen Tag mit zwei Trainings:** letzten Freitag «Pull» und am Abend ein
  freies Training mit Seitheben – dein Fall.

**Gebaut:** der Kern – die Reihenfolge der Trainings eines Tages, «letztes Mal», der Rekord am
Tag (`e0067e1`, `ee90561`); das Backup (`295eca6`); das Prüfprofil (`8b7028d`); die Datenbank
der Vorschau (`7735140`); die Auswahl mit «Heute» (`1d77083`); was Zurück behält (`5803753`);
die Suiten (`e2b5772`, `54c9288`, `5eae4fc`). Nach der Review: jeder Start setzt ein laufendes
fort (`487ef64`, `dd4f4bf`), das Dock liest `runningSessionOn` (`cc55000`), die Marken des
Abschlusses (`57e2243`), keine Uhrzeit eines anderen Tages (`463791c`), Trainingstage
(`d089eb9`), der Entwurf hinter Zurück (`61dcde1`, `8e1d4a4`, `167112f`, `3411aa6`), die
Überschrift in «Letzte 7 Tage» (`744cf21`) und die Suiten dazu (`203c816`, `cca82c3`,
`4d7c692`). Die Dokumente: `2521bdc`, `224cfa7`, `0970604`, `8adc9a3`, `f1300cd`, `6eacac8`,
`cf46d0e`.

**Geprüft:** **dein Gang als eigene Suite, `two-workouts.mjs`**, auf einem frischen Gerät an
festen Tagen: ein Plan «Pull», gestartet, drei Sätze, «Beenden»; am Abend fragt «Training
starten» wieder, unter «Heute» steht Pull; «Freies Training», zwei Sätze, «Beenden» – der
Abschluss nennt nur dieses Training. Dann Home («Diese Woche» zählt den Tag einmal), Erfolge,
die Streak; in der Datenbank zwei Sessions eines Tages. Am Tag danach «Letzte 7 Tage»: der Tag
«mit 2 Trainings», beide als Zeile, darunter der Plan und «Freies Training». Ein Backup, die
Frage vor dem Import («2 Trainings · 5 Sätze»), der Import auf einem zweiten frischen Gerät:
jeder Store Byte für Byte gleich, und Home, Erfolge und «Letzte 7 Tage» sagen dasselbe. Auswahl
und «Letzte 7 Tage» an ihren Pixeln gemessen, dazu auf Englisch. Weiter `plans.mjs` (die Karte
eines Plans, während eines läuft, und nach «Beenden»), `settings.mjs` (zwei Trainings eines
nachgetragenen Tages, eines davon laufend; über Mitternacht), `achievements.mjs`,
`release.mjs`, `screens.mjs` (die Auswahl mit «Heute», der Tag mit zwei Trainings, die
Überschrift eines Tages, an dem eines läuft) und die Unit-Tests von Kern, Backup, Start, Sheet
und Training. Die Zahlen stehen in Abschnitt 4.

### Die Felder einer Satzzeile (D251)

**Was du gesehen hast:** Ein Tipp ins Feld markierte die Zahl; die offene Zeile war mit dem
letzten Mal ausgefüllt, und ein Tipp auf den Haken speicherte es.

**Was jetzt gilt:**

- **Nichts wird markiert.** Ein Tipp in ein Feld setzt den Cursor hinter die Zahl – beim Fokus und
  noch einmal, wenn der Tipp endet, weil Safari dann seinen eigenen Cursor setzt. Nichts ruft
  `select()` auf.
- **Die offene Zeile ist leer.** Das letzte Mal steht nur grau als Platzhalter darin, in der
  Einheit der Übung. Kein Feld wird je aus dem Platzhalter gefüllt, und nichts liest ihn.
- **Gespeichert wird nur, was getippt ist:** jedes Feld, das die Zeile braucht, getippt, und der
  Haken oder die Zeile verlassen. Ein Haken auf einer leeren oder halb leeren Zeile speichert
  nichts und sagt, was fehlt. **Eine halb getippte Zeile, die du verlässt, sagt, was fehlt, und
  der Tipp, der sie verliess, geht nicht weiter** – wie bei der Rückfrage. Sonst nähme ein
  «Beenden» das Getippte unbemerkt mit.
- Der Satz unter der Zeile: «Die grauen Zahlen sind dein Satz vom letzten Mal.» oder «Die grauen
  Zahlen sind dein Satz davor.» «Ein Tipp bestätigt.» ist weg.
- Rekord, «+1», die stille Notiz und die Rückfrage bleiben; sie lasen immer gespeicherte Sätze,
  und ein gespeicherter Satz ist jetzt immer, was getippt ist.
- Die grauen Zahlen sind an ihren Pixeln gemessen (4,5 : 1), in jeder Suite, die Kontraste misst.

**Was ich dazu entschieden habe** – Fragen in Abschnitt 10:

- **Eine halb getippte Zeile hält einen Tipp an, einmal** (Frage 9). Der nächste Tipp daneben,
  ohne dass du inzwischen etwas getippt hast, geht durch, und das Getippte bleibt in der Zeile.
  Der erste Bau hielt jeden Tipp an, solange der Cursor im Feld stand – «Zurück» und «Beenden»
  waren nicht mehr zu erreichen (die Review, Abschnitt 7).
- **Ein leeres Zusatzgewicht heisst «nichts dazu»**, wie bisher (Frage 3).
- **Tippst du in Pfund genau die graue Zahl, gilt das Gewicht vom letzten Mal aufs Gramm.** Die
  graue Zahl ist auf zwei Stellen gerundet; neu gelesen wäre der Satz ein Gramm schwerer gewesen
  und hätte «Rekord» gesagt. Das ist das Einzige, was je von einer grauen Zahl gelesen wird, und
  kein Feld wird aus ihr gefüllt (D130).
- **Der Cursor** wird beim Fokus und noch einmal am Ende des Tipps hinter die Zahl gesetzt, mit
  einem Bild Verzögerung als Rückfall. Ob Safari ihn dort lässt, zeigt nur das iPhone.

**Gebaut:** die leere Zeile mit grauen Zahlen, ohne Markieren (`324f9e5`); die grauen Zahlen an
ihren Pixeln (`8984c43`); die Suiten tippen jeden Satz (`fcd9f68`, `89be8d5`). Nach der Review:
die graue Zahl in Pfund (`009a360`) und der eine angehaltene Tipp (`bd3696d`). Die Dokumente:
`2521bdc`, `0970604`.

**Geprüft:** in `workout.mjs`, wie du es verlangt hast: die offene Zeile leer, das letzte Mal
grau darin und der Satz darunter; ein Tipp in ein Feld – auch eines fertigen Satzes – markiert
nichts, der Cursor steht hinter der Zahl (Anfang und Ende der Auswahl gleich, nichts gewählt);
der Haken einer leeren und einer halb leeren Zeile speichert nichts und sagt, was fehlt; halb
getippt und «Beenden» – die Meldung, nichts gespeichert, ein zweiter «Beenden» beendet; neues
Tippen hält wieder an; ganz getippt und daneben getippt – einmal gespeichert; die Rückfrage bei
800 kg und der Rekord mit getippten Sätzen. Die grauen Zahlen misst jede Suite, die Kontraste
misst, an ihren Pixeln (4,5 : 1). Dazu `nextSet.test.ts` und `workoutScreen.test.tsx`: was als
getippt gilt, die Meldung je fehlendem Feld, der eine angehaltene Tipp auf allen drei Wegen, eine
Zeile zu verlassen, die Pfund aufs Gramm.

## 2. Was gebaut ist

### §1 – Die Vorschau mit D242

Veröffentlicht aus `7bae0c1` als `Momentum-preview` `acc0eb5` (07:14), Datenbank
`momentum-gym-preview-nacht` wie in der Nacht: Das helle Band über der Bühne beim Ziehen über den
Anfang hinaus ist weg. Geprüft an den Dateien – jede veröffentlichte Datei per `sha256` gegen
den Build, `sw.js` antwortet 404. Diese Vorschau ist inzwischen durch die des Kandidaten ersetzt.

### §2 – Deine Antworten (D243)

Festgehalten in `docs/decisions.md`, D243: alle Empfehlungen der 52 Fragen; **der Haken bleibt**
– ein Tipp pro Satz, und ein Satz, den niemand bestätigt oder getippt hat, wird nie gespeichert;
die sieben Fragen von STOP 1b bleiben offen; **die Einführung ist nicht berührt** (keine Zeile
unter `features/onboarding/` und keines ihrer Wörter); **der Flicken am Service Worker (D217)
kommt nicht in die App, die heute live ist** – er steckt nur im Worker des Kandidaten.

### §3 – Jede Empfehlung aus Abschnitt 9 der Review

«Nichts zu tun» heisst: Die Empfehlung war «so lassen», und es ist so gelassen.

| Frage | Empfehlung | Gebaut | Commit |
|---|---|---|---|
| 1 Ein Finger hält den Rückweg des Körpers nicht auf | so lassen | nichts zu tun | – |
| 2 Der Zurück-Knopf des Trainings speichert eine geänderte Zeile | so lassen | nichts zu tun | – |
| 3 Mehrere Rekordzeilen an einem Tag | so lassen | nichts zu tun | – |
| 4 Der Zusatz nennt die Last, wo sie höher ist | so lassen | nichts zu tun | – |
| 5 Die stille Notiz vergleicht mit dem Satz an derselben Stelle | so lassen | nichts zu tun | – |
| 6 O3 am ersten Tag einer Übung | so lassen | nichts zu tun | – |
| 7 Die Rückfrage sagt «bei dieser Übung» | so lassen | nichts zu tun | – |
| 8 Der Ausschnitt bleibt beleuchtet | auf dem iPhone ansehen | nein – wartet auf dein iPhone (Liste, A 4) | – |
| 9 Die Dauer ist die Zeit zwischen den Sätzen | so lassen | nichts zu tun | – |
| 10 «Sätze» zählt Aufwärmsätze mit | so lassen | nichts zu tun | – |
| 11 Die drei Zahlen des Abschlusses sind 28 px | so lassen | nichts zu tun | – |
| 12 Eine Gruppe ohne bewertbaren Satz am Abschluss | so lassen | nichts zu tun | – |
| 13 «Als Plan speichern» nimmt die Übungen mit einem Satz | so lassen | nichts zu tun | – |
| 14 Das Übungsdetail hat kein Mockup | ansehen und sagen, was fehlt | nein – wartet auf dich (Liste, E) | – |
| 15 256 KB für die Bilder des Aufleuchtens | so lassen | nichts zu tun | – |
| **16 Die Reihenfolge eines freien Trainings** | **ja, speichern** | **ja** (D245) | `ce979c2` |
| 17 Die Verteilungen der sechs neuen Einträge | durchsehen, bevor jemand sie trainiert | nichts zu bauen – die Werte stehen in der Review, Frage 17, und warten auf deinen Blick (Liste, E) | – |
| 18 Mehrfachwahl auch im Training | auf dem iPhone entscheiden | nein – wartet auf dein iPhone (Liste, A 8) | – |
| 19 Ein gespeicherter Plan darf leer werden | so lassen | nichts zu tun | – |
| 20 «Plan löschen» fragt nicht nach | so lassen | nichts zu tun | – |
| 21 Ein neuer Plan ist gespeichert, sobald er Namen und Übung hat | so lassen | nichts zu tun | – |
| 22 Die Karten in der Reihenfolge des Anlegens | so lassen | nichts zu tun | – |
| 23 Der Filter geht nach der Hauptgruppe | so lassen | nichts zu tun | – |
| 24 Vier Arten der Last als Filter | so lassen | nichts zu tun | – |
| **25 «Eigengewicht» und «Körpergewicht»** | **«Körpergewicht»** | **ja** (D247) | `705d705` |
| 26 Entfernen aus «Als Nächstes» nimmt die Sätze mit | so lassen | nichts zu tun | – |
| 27 «Davor» hat keine Griffe | so lassen | nichts zu tun | – |
| 28 Der zweite Weg ist der Tipp auf den Griff | so lassen | nichts zu tun | – |
| 29 Alle Sheets auf der Farbe des Grundes | so lassen | nichts zu tun | – |
| 30 Ein Streak-Meilenstein bleibt nach einem Bruch | so lassen | nichts zu tun | – |
| 31 «Letzte Woche» ist der Montag der Vorwoche | so lassen | nichts zu tun | – |
| 32 «Als Nächstes» ist die Marke mit dem grössten Anteil | so lassen | nichts zu tun | – |
| 33 Der Beginn der Pause nur am Tag des Einschaltens | so lassen | nichts zu tun | – |
| 34 Aus heisst: Die Pause endet mit gestern | so lassen | nichts zu tun | – |
| 35 Meilensteine sind Kilogramm | so lassen | nichts zu tun | – |
| 36 Ein Tag in «Letzte 7 Tage» ist bei 320 px 41 px breit | so lassen | nichts zu tun | – |
| **37 «Zuletzt gesichert am …»** | **einführen** | **ja** (D246) | `5fb428b` |
| 38 «Alles löschen» behält die Sprache | so lassen | nichts zu tun | – |
| 39 Der Abschluss nennt je Reihe die höchste neue Marke | so lassen | nichts zu tun | – |
| 40 Eine Pause darf vor dem Einrichten beginnen | so lassen | nichts zu tun | – |
| 41 «Credits», kein «3× pro Woche» | so lassen | nichts zu tun | – |
| 42 «Gewicht sichern» ist grau ohne Gewicht | so lassen | nichts zu tun | – |
| 43 Das Körpergewicht folgt der Einstellung | so lassen | nichts zu tun | – |
| 44 Die Symbole von «Erfolge» | so lassen | nichts zu tun | – |
| 45 Das Körpergewicht aus dem Training gilt für dessen Tag | so lassen | nichts zu tun | – |
| 46 Der Abschluss zeigt die Seite mit mehr Sätzen | so lassen | nichts zu tun | – |
| **47 «Tap» oder «Tipp»** | **«Tipp» überall** | **ja** (D247) | `ed7b763` |
| 47, zweite Hälfte: kurze oder lange Befehlsformen | keine – «sag, welche du willst» | nein – offen, Frage 4 in Abschnitt 10 | – |
| 48 Eine Pause von mehr als einer Stunde zählt nicht zur Dauer | so lassen | nichts zu tun | – |
| 49 Ein Doppeltipp auf den Haken | erst auf dem iPhone ansehen | nein – wartet auf dein iPhone (Liste, A 2) | – |
| **50 Eine Streak von null** | **«0 Wochen» auf beiden** | **ja** (D247) | `5e16342` |
| **51 Tage ohne Jahr** | **mit Jahr ab einem anderen Jahr** | **ja** (D247) | `e231050` |
| **52 Die Pfeile über der Tastatur erreichen Felder unter einer Ebene** | **in Block 6 als Erstes: sperren** | **ja** (D244) | `51fa000` |

Was die sieben Commits im Einzelnen tun:

- **52 (D244).** Jede stehende Ebene – jedes Sheet, das Training, sein Abschluss, das
  Übungsdetail – meldet, dass sie steht (`app/beneath.ts`), und alles darunter ist `inert`: aus
  der Tab-Reihenfolge, aus der Reichweite der Pfeile, eines Fingers und eines Screenreaders. Die
  Meldungen (Toast) stehen über allen Ebenen und bleiben. Der Fokus geht erst zurück, wenn die
  Ebene weg ist. Auf dem Stand davor nahm der Planname unter dem Training den Fokus an; das hält
  `plans.mjs` jetzt fest.
- **16 (D245).** Eine freie Session trägt `exerciseOrder`: die Übungen mit einem Satz, in der
  Reihenfolge der Seite, geschrieben von der Schreibschlange des Trainings nach jedem Schreiben.
  Gelesen vom Training, vom Abschluss und von «Als Plan speichern», von nichts, das wertet. Ein
  neues gespeichertes Feld: Es hat seinen Entscheid und **eine Zeile in der Prüfung des
  Backups** (eine Liste verschiedener Übungs-IDs, nie neben einem Plan-Abbild). Auf einer älteren
  freien Session fehlt es – das ist eine Ära und wird nicht nachgetragen.
- **37 (D246).** `settings.lastBackupAt` ist der Zeitpunkt der letzten Sicherung, wie ihn die
  Datei selbst nennt. Er steht in der Datei und, sobald sie dem Browser übergeben ist, auf dem
  Gerät – beide tragen dieselben Zeilen. Er geht nur vorwärts; bis zur ersten Sicherung steht
  «Noch nicht gesichert». Auch dieses Feld hat **seine Zeile in der Prüfung des Backups**. Ob der
  Browser die Datei behalten hat, weiss die App nicht; die Zeile verspricht es nicht.
- **25.** Die Suche und ihr Filter sagen «Körpergewicht», wie das Formular der eigenen Übung.
  «Eigengewicht» findet weiter dieselben 32 Übungen. Drei Übungen behalten das Wort im Namen
  (Frage 6 in Abschnitt 10).
- **47.** «Ein Tipp bestätigt.» Kein anderer deutscher Text trug das Wort «Tap».
- **50.** «Erfolge» sagt «0 Wochen in Folge», Home «0 Wochen»; «Volle Wochen» sagt «0». Der
  Strich steht nur noch, bis die Wochen gelesen sind.
- **51.** Ein Tag aus einem anderen Jahr als dem laufenden trägt sein Jahr: an einer Kachel, an
  einem Rekord, bei «Pause seit …», bei den Einträgen des Körpergewichts, im Muskel- und im
  Übungsdetail, bei «Zuletzt gesichert am …». Das laufende Jahr steht nie da. Bei 320 px bricht
  «13. Nov. 2026» in der Kachel nach dem Monat; nichts ist abgeschnitten (Bild in Abschnitt 3).

### §4 – Block 6, Punkt für Punkt

1. **Alle Screens bei 320, 393 und 430.** Neu: `scripts/verify/screens.mjs`. Auf einem
   Vorschau-Build mit dem Prüfprofil geht sie je Breite und Sprache durch rund sechzig Zustände
   der App – Home frisch und gefüllt, die Einstellungen mit jedem ihrer Sheets, Erfolge, Pläne,
   ein Plan, die Suche, die eigene Übung, die Planwahl, das Training mit Rekord, die Rückfrage,
   die Zeile, die sagt, was fehlt, der Abschluss, das Muskel- und das Übungsdetail, «Letzte
   7 Tage», die Pause, die Messanzeige – und hält jeden an dasselbe: nicht breiter als der
   Bildschirm, **kein Text abgeschnitten**, **kein Wort mitten in sich gebrochen**, **nichts
   überlappt**, **jedes Ziel 44 px** (sieben in einer Reihe nach ihrer eigenen Regel), **jeder
   Text an seinen Pixeln 4,5 : 1**. Ergebnis in Abschnitt 4.
2. **Der Start.** «Training starten» ist tippbar, bevor der 3D-Körper geladen ist, und ohne
   WebGL steht die flache Figur: `wp4-shell.mjs` hält beides seit Block 1a («opens a workout
   before the model has loaded», «without WebGL the flat figure stands on Home's stage») und
   läuft am Kandidaten grün. Kein neuer Code nötig.
3. **Offline, Update, Backup, Import, Zurücksetzen am fertigen Stand.** Neu:
   `scripts/verify/release.mjs`, an Stelle von `release` und `release-proof` aus WP3 – ein
   Kaltstart, fünf erste Besuche ohne «Neue Version verfügbar», eine ganze Reise mit Neuladen,
   **dasselbe offline** (Home mit dem 3D-Körper, die zehn Gruppen, ein Detail, Pläne, Erfolge,
   die Einstellungen, ein Satz – keine Anfrage scheitert, keine geht ins Netz), **ein Export und
   sein Import auf einem leeren Gerät, Byte für Byte** (jeder Store gleich, und die Datei, die
   das zweite Gerät zur selben Uhr schreibt, ist die erste Datei), «Daten dieser App löschen»
   mit der alten Datenbank daneben unberührt. **Das Update von dem, was live ist**, probt
   `update-in-place.mjs` in einem Browser an einer Adresse: der Stand `f42823f` gebaut und
   gefüllt, dann der Kandidat an seiner Stelle – der Hinweis, ein «Neu laden», die Einführung in
   `momentum-gym`, `momentum` Byte für Byte wie zuvor, die Datei der früheren Version Byte für
   Byte die des Live-Builds, ein altes Backup abgelehnt, und der Weg zurück.
4. **Englisch vollständig.** `screens.mjs` geht jeden Zustand auch auf Englisch durch und sucht
   in allem, was zu sehen ist oder vorgelesen wird – Text, Namen von Knöpfen, Platzhalter –,
   nach einem Wort, das im deutschen Katalog oder in einem deutschen Übungsnamen steht und in
   keinem englischen, und nach einem Umlaut. Die Wörter kommen aus den Katalogen der App selbst.
   Ergebnis in Abschnitt 4.
5. **Die Prüfdaten gehören nicht in den Live-Build (D248).** Bisher war die Zeile nur
   versteckt und alles mitgepackt. Jetzt schreibt der Build seine Aussage als Text in den Code
   (`vite.config.ts`, `PREVIEW_BUILD`), und eine einzige Stelle nennt die Prüfdaten – hinter
   einem `import()`, das es nur im Vorschau-Build gibt (`features/backup/previewOnly.ts`). Die
   Wörter der Zeile stehen bei der Zeile statt in den Katalogen. **Die Prüfung liest die
   Dateien** (`release.mjs`): Keine Datei des Live-Builds sagt «Prüfdaten» oder trägt eine Zeile
   des Profils, keine Source Map stammt aus den beiden Quelldateien – und der Vorschau-Build hat
   alles davon, damit die Merkmale etwas beweisen. Der erste Versuch (ein gewöhnlicher Import,
   nur ungenutzt) liess die Tabellen des Profils im Live-Build; gefunden an den Dateien.
6. **Die Suiten unter `scripts/verify/wp3/`.** `release` und `release-proof` sind als
   `release.mjs` neu gebaut. Der Rest war Quellmaterial für Blöcke, die ihre Suiten längst neu
   gebaut haben, oder Bilder, Importdateien und Kostenmessungen einzelner STOPs von WP3 – ihr
   Gegenstand steht nicht mehr. **Das Verzeichnis ist leer**; `scripts/verify/README.md` sagt für
   jede der dreiunddreissig Dateien, was aus ihr geworden ist, und die Quellen liegen im Verlauf
   (`git show 69276ce:scripts/verify/wp3/<name>.mjs`). Das Einzige, was noch gebraucht wurde –
   der Gang durch die Einführung der Live-App, für die Probe des Updates –, liegt jetzt in
   `scripts/verify/live-app.mjs`.
7. **Ein Workflow für alles.** `verify-wp4.yml` läuft bei jedem Push auf `claude/momentum-wp4`:
   `tsc -b`, `npm run test`, die drei Builds und `npm run verify` **ohne Auswahl** – also jede
   Suite, `body-reach` eingeschlossen. Ergebnis in Abschnitt 4.
8. **Die Dokumente.** `HANDOVER.md` und `CLAUDE.md` sind auf dem Stand des Kandidaten;
   `docs/device-tests.md` ist die Liste für dein iPhone (Deutsch, die zehn wichtigsten zuerst,
   die Liste «Auf dem Gerät bleibt zu prüfen» aus dem Anhang des Vertrags als Teil B);
   `docs/release-candidates.md` nennt den Kandidaten und was beim Go-live geschieht (hier in
   Abschnitt 12).

Dazu, aus `docs/wp4/plan.md`: **die Probe des Updates im Browser der Session** – das ist
`update-in-place.mjs`, oben unter Punkt 3.

## 3. Die Screens bei 320, 393 und 430

Aus dem letzten Durchgang von `screens.mjs` am Kandidaten, mit dem Prüfprofil, die Uhr auf dem
19. November 2026. Alle Bilder liegen unter `docs/wp4/stop-berichte/bilder-6/`.

| Bild | Was es zeigt | Mockup daneben |
|---|---|---|
| `393-home.webp` | Home mit dem Prüfprofil | `mockups/bilder/01-home-393.webp` |
| `393-dock-fortsetzen.webp` | das Dock, während ein Training läuft – bei 320 px ohne das Dreieck, das Wort ganz im Knopf (Fehler 29) | `01-home-laeuft-393.webp` |
| `393-training.webp` | das Training: die offene Zeile leer, das letzte Mal grau darin, darunter «Die grauen Zahlen sind dein Satz vom letzten Mal.» (D251) | `11-training-typen-393.webp` |
| `393-zeile-sagt-was-fehlt.webp` | eine halb getippte Zeile, verlassen: Sie sagt, was fehlt, und nichts ist gespeichert (D251) | – |
| `393-abschluss.webp` | der Abschluss eines Trainings | `07-abschluss-393.webp` |
| `393-auswahl-heute.webp` | «Training starten» nach «Beenden»: die Pläne, «Freies Training», darunter «Heute» mit dem beendeten Training (D250) | `02-planwahl-393.webp` |
| `393-letzte-7-tage-zwei-trainings.webp` | «Letzte 7 Tage», der Freitag des Prüfprofils mit zwei Trainings, jedes als Zeile (D250) | `12-nachtragen-393.webp` |
| `393-letzte-7-tage-eines-laeuft.webp` | ein Tag, an dem ein Training läuft: Die Überschrift über den Wahlen sagt, dass sie es fortsetzen (Fehler 28) | `12-nachtragen-393.webp` |
| `393-erfolge.webp` | Erfolge mit dem Prüfprofil: die Streak, die zwölf Wochen, volle Wochen, diese Woche, die Meilensteine | `06-erfolge-393.webp` |

Dieselben neun bei 320 und 430 (`320-…`, `430-…`) und auf Englisch bei 393 (`en-393-…`). Alle
anderen Zustände – 447 Bilder, jeder Ort, jedes Sheet, beide Sprachen, drei Breiten, dazu das
Dock bei sieben Breiten – liegen im Verzeichnis des vollen Prüflaufs, nicht im Repository.

**Abweichungen von den Mockups:** wie in den Berichten davor – Bühne und Grund sind die der App
(D206), keine Unschärfe (Vertrag §2.5). Neu: Die Mockups kennen keine leere Zeile mit grauen
Zahlen, kein «Heute» in der Auswahl und keinen Tag mit zwei Trainings; das sind deine Funde vom
iPhone. Das Dock bei 320 px zeigt «Training fortsetzen» ohne das Dreieck, das Mockup hat es bei
393 px.

## 4. Was geprüft ist und wie

Die App am Commit des Kandidaten, `d448488`; die Suiten am Stand danach, der nur Prüfungen und
Dokumente ändert – darunter `release.mjs` (Fehler 32). Gelesen sind die Exit-Codes, nicht die
Zusammenfassungen.

### Typen und Tests

| | |
|---|---|
| `npx tsc -b` | Exit 0 |
| `npm run test` | Exit 0 – 106 Dateien, 1665 Tests |

### Die Suiten im Browser

`npm run verify` ohne Auswahl: **Exit 0**. Die Builds werden serviert, wie GitHub
Pages sie serviert; die 3D-Suiten laufen einzeln.

| Suite | Prüfungen | Dauer |
|---|---|---|
| `onboarding` | 358/358 | 90 s |
| `exercise-search` | 212/212 | 76 s |
| `update-in-place` | 31/31 | 29 s |
| `wp4-shell` | 266/266 | 166 s |
| `workout` | 319/319 | 183 s |
| `plans` | 352/352 | 386 s |
| `settings` | 522/522 | 142 s |
| `achievements` | 299/299 | 117 s |
| `two-workouts` | 67/67 | 31 s |
| `body-reach` | 12/12 | 2625 s |
| `body` | 98/98 | 494 s |
| `body-return` | 22/22 | 65 s |
| `body-colours` | 41/41 | 62 s |
| `muscles` | 170/170 | 39 s |
| `release` | 49/49 | 41 s |
| `screens` | 393/393 | 882 s |

**16 Suiten, 3211 von 3211 Prüfungen** in Chromium, nichts übersprungen, nichts als bekannt rot
geführt; dazu die zwei Builds. Lauf vom 10./11. Dezember, 23:02 bis 00:32 UTC
(`.artifacts/verify/2026-12-10T23-02-49-334Z`, nicht im Repository).

**Der erste volle Lauf am selben Kandidaten endete mit Exit 1**: 3210 von 3211, rot war
«offline: «Alle Muskelgruppen» lists the ten groups» in `release.mjs`. Das war die Prüfung, nicht
die App (Fehler 32): Sie zählte die Zeilen, während der Ort noch lud. Behoben in `9aadef7`,
`release.mjs` danach fünfmal für sich grün, dann der ganze Lauf oben noch einmal, ohne dass
daneben etwas lief.

### Die Vorschau des Kandidaten

`main` von `Momentum-preview` ist auf `5456972` vorgespult, gebaut aus `d448488` mit
`--base=/Momentum-preview/`, `VITE_MOMENTUM_DB=momentum-gym-preview-rc2` und
`VITE_MOMENTUM_PREVIEW=1` – dieselbe Datenbank wie die Vorschau aus `224cfa7`: Was du dort
eingetragen hast, bleibt.

**Vor dem Veröffentlichen** lief der Klon, so serviert, wie Pages ihn serviert
(`pages-server.mjs`), durch vier Suiten: `screens.mjs` 387/393, `workout.mjs` 319/319,
`two-workouts.mjs` 65/67 und `muscles.mjs` 167/167 (ihr letzter Block braucht einen Live-Build
und lief hier nicht). Die acht roten Prüfungen sind alle dieselbe: «kein Fehler auf der Seite»
sieht den 404 auf `sw.js` – die Vorschau hat mit Absicht keinen Service Worker. Icons, Manifest
und Modell sind Byte für Byte die des Builds.

**Nach dem Veröffentlichen:** alle 37 Dateien auf <https://hnd7k02.github.io/Momentum-preview/>
per sha256 gleich denen des Commits; `sw.js` gibt 404.

### GitHub

`verify-wp4.yml` am Commit `cb699c5` – die App des Kandidaten `d448488`, dazu `release.mjs` und
Dokumente –, Lauf `48668759047`: **grün**. Typen, Tests, die Builds und `npm run verify` ohne
Auswahl, `body-reach` eingeschlossen. Gedauert hat er **2 h 42 min**, davon 2 h 40 min die
Prüfungen im Browser; in der Session waren es 1 h 30 min (Frage 7).

Das Vorspulen von `claude/momentum-wp4` auf den letzten Commit, der nur den Bericht ändert,
startet einen weiteren Lauf; er wartet, bis der vorige fertig ist, und war beim Schreiben nicht
fertig.

## 5. Was nur im Session-Browser geprüft ist

Der Browser der Session ist ein Chromium ohne Bildschirm, das in Software zeichnet. Er sagt
nichts über:

- **die sicheren Ränder** des iPhones, die weisse Uhr über der Bühne, das Dock über dem
  Home-Balken – Chromium hat keine Ränder; `onboarding.mjs` setzt sie nur dort, wo die App sie
  liest;
- **die Schrift**: Die Suiten zeichnen Inter, das iPhone SF. Jeder Umbruch und jedes «passt
  gerade noch» bei 320 px kann dort anders fallen – auch das Wort mit dem weichen Trennstrich
  (Fehler 6);
- **die Bildrate, den Schimmer, die Farben des Körpers** auf einem echten Grafikchip;
- **Ziehen und Wischen unter einem Finger**: Die Suiten schicken Berührungen, die sie selbst
  machen;
- **die Pfeile über der Tastatur** (D244): `inert` ist gemessen – nichts darunter nimmt den
  Fokus, die Tab-Taste bleibt in der Ebene –, aber dass WebKits Pfeile dasselbe achten, ist aus
  der Spezifikation gelesen und nicht gesehen;
- **die Tastatur selbst**: was sie verdeckt, wenn die Rückfrage oder die Suche steht;
- **das Update auf dem Gerät**: Die Vorschau hat keinen Service Worker. Die Probe läuft im
  Browser der Session (`update-in-place.mjs`); auf dem iPhone geht sie erst nach dem Go-live
  (`docs/device-tests.md`, Teil F);
- **«Englisch vollständig»** heisst: kein Wort des deutschen Katalogs und kein Umlaut in dem,
  was auf Englisch zu sehen ist. Ob ein englischer Satz gut klingt, hat niemand gelesen, der
  Englisch als Muttersprache spricht.

## 6. Was nicht gelaufen ist

Alles, was der Auftrag verlangt, ist gelaufen. Nicht gelaufen ist, was eine Session nicht
kann: das iPhone (Abschnitt 5 und 11) und das Update auf dem Gerät – die Vorschau hat keinen
Service Worker, die Probe des Updates läuft im Browser der Session (`update-in-place.mjs`).
Und was der Auftrag ausschliesst: kein Go-live, kein Zusammenführen, kein Pull Request.

## 7. Jeder Fehler, und ob er behoben ist

| # | Fehler | Gefunden durch | Behoben |
|---|---|---|---|
| 1 | **Die Prüfdaten lagen im Live-Build**, nur versteckt: die Zeile, ihre Wörter in beiden Katalogen, das ganze Profil. (Bekannt seit deinem Review von 2b.) Der erste Versuch, es zu beheben, liess 459 Zeilen des Profils im Bundle. | die Dateien des Builds | ja – D248, `5a6e414`; `release.mjs` und `previewOnly.test.ts` halten es |
| 2 | **«1 Trainings · 6 Sätze»** in der Frage vor dem Import und in der Meldung nach dem Sichern, für ein Gerät mit einem Training. | `release.mjs`, die die Frage liest | ja – `69276ce` (`backupWords.ts`) |
| 3 | **«19. November bis 19. November»** in derselben Frage, wenn alle Trainings an einem Tag liegen. | `release.mjs` | ja – `69276ce`: Ein Tag wird einmal genannt |
| 4 | **Das Sheet «Quellen» ohne sein Stylesheet.** Es lieh sich die Klassen eines Sheets aus WP3, das niemand mehr importiert; dessen Stylesheet war in keinem Build. Die zwei Links standen 20 px hoch, im Blau des Browsers, ohne Abstand («MakeHuman ansehenLizenz»). | `screens.mjs`, Ziele von 44 px | ja – `d27d8cf`: eigene Regeln in `places.css`, jeder Link 44 px in der Farbe des Akzents; das tote Sheet (`metrics.tsx`, `metrics.css`) ist gelöscht |
| 5 | **Bei 320 px reichte das Ziel der Satznummer 3 px in das Gewichtsfeld.** Ein Tipp an den linken Rand des Feldes markierte einen Aufwärmsatz. | `screens.mjs`, Überlappung | ja – `bf33ec3` |
| 6 | **«Körpergewic/ht»**: Bei 320 px brach der Name einer offenen Kachel («Bankdrücken zum Körpergewicht») mitten in der Silbe. Nicht abgeschnitten, aber nicht zu lesen. | die Bilder; danach als Messung in `screens.mjs` | ja – ``c6633f5``: ein weicher Trennstrich, es bricht als «Körper-/gewicht»; `screens.mjs` hält jetzt für jeden Zustand fest, dass kein Wort ohne Trennstrich auf zwei Zeilen steht |
| 7 | **`CLAUDE.md` sagte, eine Pause ändere keinen Trend und keine Zahl.** Sie kann die Zahl einer Gruppe ändern: Tage einer Pause zählen nicht dafür, dass eine Übung ruht (D224), und mit «Letzte Woche» (D240) kann eine heute eingeschaltete Pause eine ruhende Übung zurückholen. Am Prüfprofil, gelesen am 5. Januar 2027 mit einer Pause ab dem 28. Dezember: Rücken +0,5 % statt −0,9 %. | Lesen des Codes für Block 6 | der Satz ja – D249, `034feb8`, mit einem Test, der den Fall beim Namen nennt. **Der Code ist unverändert**: Er tut, was D224 entschieden hat. Ob das so bleiben soll, ist Frage 5 |
| 8 | `update-in-place.mjs` lieh sich den Gang durch die Einführung der Live-App aus dem geparkten Geschirr von WP3. | das Leeren von `wp3/` | ja – `2e4bc43`: `live-app.mjs` |
| 9 | **«Bankdrücke/n»**: Bei 320 px brach im Muskel-Sheet der Name einer Übung in seiner schmalen Spalte (rund 90 px) ohne Trennstrich. | die neue Messung aus Fehler 6, im ersten Durchgang | ja – `275c426`: Die Spalte trennt nach der Sprache der Seite (`hyphens: auto`), es bricht als «Bankdrü-/cken» |
| 10 | **«Freies Training · 1 / von 3»**: Bei 320 px stand der Kopf eines Trainings an einem früheren Tag auf vier Zeilen, die Zahl allein. | die Bilder von `screens.mjs` | ja – `d8f0a10`: geschützte Leerzeichen halten «1 von 3» zusammen, in beiden Sprachen |
| 11 | **Der Tag des Rekords im Übungsdetail trug immer sein Jahr** – auch das laufende («28. Oktober 2026»), gegen deine Antwort auf Frage 51 (D247). Die einzige Stelle, die `formatLongDate` noch las. | die Review am Ende (mehrere Agenten, je ein Bereich, jeder Fund von zwei weiteren angefochten) | ja – `9104b2e`: der Tag wie überall, mit dem Jahr nur aus einem anderen Jahr; `formatLongDate` ist gelöscht; der Test liest eine feste Uhr statt der des Rechners |
| 12 | **Kam die Datei der Prüfdaten nicht an, war die Vorschau weiss.** Die Zeile «Prüfdaten laden» ist seit D248 eine eigene Datei. Offline, oder in einer Vorschau, die offen blieb, während eine neue veröffentlicht wurde, scheiterte ihr Laden – und ohne Grenze für Fehler nahm React die ganze App vom Bildschirm. | dieselbe Review | ja – `115748a`: Eine Datei, die nicht ankommt, lässt die Zeile weg, und sonst nichts. Nur die Vorschau war betroffen; der Live-Build hat die Zeile nicht |
| 13 | **Die Liste fürs iPhone verlangte «1 Training» in der Frage vor dem Import** – auf einem Gerät mit dem Prüfprofil, dessen Datei viele Trainings hat. | dieselbe Review | ja – `353b7fa`: Der Schritt fragt nach der Zahl, der Spanne und danach, dass sich vor «Ersetzen» nichts ändert; die Einzahl hält `release.mjs` |
| 14 | **Eine halb getippte Zeile hielt jeden Tipp an**, solange der Cursor im Feld stand: «Zurück», «Beenden», eine andere Übung – nichts war zu erreichen, bis die Zeile leer oder ganz war. | die Review deiner zwei Funde (sechs Bereiche, je ein Agent) | ja – `bd3696d`: Sie hält einen Tipp an, einmal; neues Tippen hält wieder an (D251) |
| 15 | **In Pfund war die graue Zahl gerundet**: genau so getippt, war der Satz ein Gramm schwerer als letztes Mal und sagte «Rekord +0 lb». | dieselbe Review | ja – `009a360`: So getippt, gilt das Gewicht des Satzes, von dem die graue Zahl kommt, aufs Gramm (D130, D251) |
| 16 | **Die Karte eines Plans begann ein zweites laufendes Training**, während eines lief; das Dock setzte danach nur das spätere fort, das erste war nicht mehr zu erreichen. | dieselbe Review | ja – `487ef64`, `dd4f4bf`: Jeder Start eines Tages setzt ein laufendes Training fort und sagt es (D250) |
| 17 | **Zurück während des ersten Satzes**: Was getippt war, lag unter der Wahl statt unter dem Training, und das nächste Öffnen fand es nicht. | dieselbe Review | ja – `61dcde1` |
| 18 | **Ein geleertes Training, dann Zurück**: Der nächste Satz legte eine neue Session an statt dieselbe wieder (D137). | dieselbe Review | ja – `8e1d4a4` |
| 19 | **«begonnen um 14:05» für ein nachgetragenes Training** – die Uhrzeit des Nachtragens, Tage nach seinem Tag. | dieselbe Review | ja – `463791c`: «Training 2 von 3» statt einer Uhrzeit eines anderen Tages |
| 20 | **Ein wieder geöffnetes Morgentraining nannte einen Meilenstein**, den das Abendtraining auch erreicht hatte. | dieselbe Review | ja – `57e2243`: mit und ohne dieses Training, gelesen bis zum Ende seines Tages |
| 21 | **«Noch ein Training, und sie ist voll»** nach einem zweiten Training am selben Tag – das nichts an der Woche änderte; Erfolge sagte «1 von 2 Trainings» nach zwei. | dieselbe Review | ja – `d089eb9`, `4d7c692`: Die Sätze der Woche zählen Trainingstage (Frage 15) |
| 22 | **Das Dock las sein Wort nicht über `runningSessionOn`**, wie `CLAUDE.md` sagt – gleich war es nur, weil beide dieselbe private Funktion lasen. | dieselbe Review | ja – `cc55000` |
| 23 | **Eine Prüfung, die nicht scheitern konnte:** `settings.mjs` las über Mitternacht das Dock erst nach «Beenden», also ohne laufendes Training von gestern. | dieselbe Review | ja – `cca82c3`: Dock und Start werden geprüft, während das Training von gestern läuft; «Beenden» danach über «Letzte 7 Tage» |
| 24 | **Drei Sätze in Dokumenten**: die Zeile von `plans.mjs` im README der Suiten (das Gegenteil dessen, was sie prüft), der Körper im Abschluss in `CLAUDE.md` («die Gruppen von heute»), die alte Datenbank im Bericht. | dieselbe Review | ja – `153b3a8`, `0970604`, `3885c61` |
| 25 | **Ein Test der Pläne war unter Last unzuverlässig**: Er las die Zeilen eines Plans, sobald der Screen drei zeigte, während das Schreiben noch in der Schlange stand – drei Fehlschläge in sechs Läufen unter Last. Dieselbe Art zu warten stand in weiteren Tests der Pläne und des Trainings. | dieselbe Review | ja – `ebfce3c`: eine Art zu warten (`until`, `eventually`), nach Zeit statt nach Runden; danach 8 von 8 unter Last, 12 von 12 neben einem ganzen Testlauf |
| 26 | **«Achievements» stiess auf Englisch an den runden Rand des Docks** (1,6 px vom inneren Rand, wo die Rundung beginnt). | dieselbe Review | ja – `679fb28`: Jede Seite ist so breit wie das breitere Wort, beide gleich breit, der Start bleibt in der Mitte. Deutsch ist unverändert |
| 27 | **Zurück, während «Übung entfernen» noch schrieb**: Die entfernte Übung kam mit dem nächsten freien Training des Tages zurück, mit offener Zeile. Ebenso, älter: Leerte das Entfernen das Training nicht, stand die Übung beim Wiederöffnen als gewählte Zeile da. | die Review der Korrekturen (drei Agenten, jeder Fund von zwei weiteren angefochten) | ja – `167112f`, `3411aa6`: Was Zurück behielt, folgt jedem Schreiben, auf das es nicht wartete (D250); ein abgelehntes «Rückgängig» nimmt die Übung in seinem eigenen Schreiben von der Seite |
| 28 | **«Noch ein Training» über Wahlen, die keines beginnen**: In «Letzte 7 Tage» setzt an einem Tag, an dem eines läuft, jede Wahl dieses fort (Fehler 16) – die Überschrift versprach ein weiteres. | dieselbe Review | ja – `744cf21`: Dort steht «An diesem Tag läuft noch ein Training. Was du hier wählst, setzt es fort – ein weiteres beginnt nach «Beenden».»; «laufend» ist eine Regel (`workoutRuns`) für den Start und das Sheet |
| 29 | **Das Dock bei 320 px**: «Training fortsetzen» ragte 5,9 px aus seinem Knopf, «Continue workout» 2,0 px, und das Dreieck davor war auf 0 bis 2 px zusammengedrückt; auf Englisch ebenso bei 360 und 375 px, und «Achievements» ragte bei 320 px 2,9 bis 5,4 px aus seiner Seite. Älter als dieser Auftrag – `screens.mjs` sah es nicht, weil nichts abgeschnitten war. | die Messung zu Fehler 26 | ja – `514d2e7`, `d448488`: Der Start hält sein längstes Wort. Wo der Platz fehlt, geben zuerst die Ränder der Seiten nach, dann das Dreieck (ganz oder gar nicht), dann die eine Zeile des Starts, zuletzt die Seiten bis 44 px. Auf Deutsch bleibt das Wort ab 320 px auf einer Zeile; auf Englisch steht «Start workout» bei 320 px auf zwei. Bei 393 und 430 px ist das Dock wie vorher. `screens.mjs` misst jetzt in jedem Zustand, dass Wörter und Symbole jedes Knopfs in ihm bleiben (`aa8d761`, `b0b4e3d`) – auf `3411aa6` ist diese Messung rot |
| 30 | **Mit einer grösseren Mindestschrift oder bei einer Breite unter 275 px** (Seitenzoom 150 %) lief das englische Wort aus dem Start, der bis unter 44 px schrumpfte. | die Review des Dock-Fixes (zwei Agenten: einer im Browser über alle Breiten von 200 bis 440 px, einer an der Messung) | ja – `d448488`: Der Start wird nie schmaler als sein längstes Wort; reicht der Platz dann nicht für die Wörter der Seiten, zeigen beide nur ihr Symbol, mit ihrem Namen für VoiceOver. Geprüft bei 250 und 262 px und mit Mindestschrift 16 |
| 31 | **Zwei Lücken der neuen Messung**: Ein Symbol ganz ausserhalb seines Knopfs, und ein Wort, das ein Element innerhalb des Knopfs wegschneidet, sah sie nicht. | dieselbe Review | ja – `b0b4e3d`, mit Proben, die vorher grün waren und jetzt rot sind |
| 32 | **Drei Prüfungen von `release.mjs` lasen offline zu früh**: «Alle Muskelgruppen», «Pläne» und Erfolge zählten, sobald der Ort stand – noch während er seine ruhigen Flächen zeigte. Im ersten vollen Prüflauf am Kandidaten war eine davon rot (3210 von 3211, Exit 1), in einer von drei Wiederholungen eine andere. Die App war richtig: Die jeweils nächste Prüfung fand, was fehlte. | der volle Prüflauf | ja – `9aadef7`: Sie warten auf die zehnte Zeile, den Namen des Plans und die zwölfte Woche; danach fünf von fünf Läufen grün, und der ganze Prüflauf noch einmal (Abschnitt 4) |

**Nicht behoben, weil nicht meins zu entscheiden:** nichts. **Bekannt und gelassen:** was in
`HANDOVER.md` unter «Risks and known debt» steht.

## 8. Jede umgestellte Prüfung

Keine Schwelle ist gesenkt. Wo eine rote Prüfung umgestellt wurde statt der App, steht hier,
welche, was sie las, und warum.

| Prüfung | Was sie las | Was sie jetzt liest, und warum |
|---|---|---|
| `achievements.mjs`, frisches Gerät | einen Strich «–» für die Streak | «0 Wochen in Folge» und «0» volle Wochen: Das ist deine Antwort auf Frage 50. Dazu ein neuer Block nach einem Bruch, gegen Home. |
| `achievements.mjs`, Rekorde | die Tage der Rekorde ohne Jahr | einen neuen Block am 5. Januar 2027 bei 320 und 393: Marken des Vorjahrs mit «2026», Rekorde vom Januar ohne (Frage 51). Die bestehenden Prüfungen am 19. November sind unverändert. |
| `exercise-search.mjs` | «jede Zeile, die ‹eigengewicht› findet, sagt ‹Eigengewicht›» | dass jede dieser Zeilen das eine Wort des Screens sagt, «Körpergewicht», dass keine das alte neben ihren Gruppen sagt, und dass «körpergewicht» dieselben 32 findet (Frage 25) |
| `workout.mjs`, `workoutScreen.test.tsx` | «Ein Tap bestätigt.» | «Ein Tipp bestätigt.» (Frage 47) |
| `workout.mjs`, `plans.mjs`, `settings.mjs` | – | neu dazu: Unter einer stehenden Ebene nimmt nichts den Fokus, und nach ihr bleibt nichts gesperrt (D244). In `settings.mjs` wartet ein Schritt jetzt, bis die Meldung weg ist, bevor er weitergeht: Die Meldung steht über den Ebenen und fing den Klick des Schritts ab – ein Zeiger, der in der Prüfung auf ihr ruhte, hielt sie offen. Die App ist richtig; die Prüfung nimmt den Zeiger weg. |
| `trainingPlans.test.ts` | «schreibt nichts für eine Reihenfolge, die schon gilt, **und nichts für ein freies Training**»: `orderSessionExercises` liess eine freie Session Byte für Byte, wie sie war | **das Gegenteil, mit Absicht**: Seit D245 (deine Antwort auf Frage 16) speichert eine freie Session ihre Reihenfolge. Die Prüfung sagt jetzt, dass ein geplantes Training keine zweite Reihenfolge bekommt (`exerciseOrder` bleibt dort leer), und ein neuer Block von neun Tests hält die Reihenfolge eines freien Trainings: gespeichert und zurückgelesen, nie eine Übung ohne Satz, nichts geschrieben, wo sie schon gilt, Entfernen und «Rückgängig», eine Session, die mit ihrem letzten Satz ging und wiederkam |
| `backup.test.ts`, Hin und zurück | dass Gerät und Datei nach einem Export gleich sind | dasselbe, mit `lastBackupAt` auf beiden Seiten (D246), und dass das Feld nur vorwärts geht |
| `muscleGap.test.ts` | einen Tag ohne Jahr, ohne den laufenden Tag zu nennen | denselben Text; der Test übergibt jetzt den laufenden Tag, wie der Screen es tut (Frage 51) |
| `onboarding.mjs`, `muscles.mjs`, `achievements.mjs` | die Vorschau-Datenbank `momentum-gym-preview-nacht` als Vorgabe | `momentum-gym-preview-rc2`, den Namen des Kandidaten seit D250 (am Vormittag `momentum-gym-preview-rc`); dazu `run-all.mjs` |
| `update-in-place.mjs` | `onboard` aus `wp3/lib.mjs` | `onboardLive` aus `live-app.mjs` – derselbe Code, an einem Ort, der bleibt |
| `muscles.mjs` | «der Live-Build bietet keine Prüfdaten an» | unverändert – und `release.mjs` hält neu fest, dass er sie **nicht enthält** |
| `verify-wp4.yml` | zwölf Suiten, ohne `body-reach` | alle, `body-reach` eingeschlossen: Der Auftrag verlangt einen Workflow für alle Prüfungen |
| `exerciseDetailChart.test.tsx` | den Tag des Rekords mit Jahr – auf der Uhr des Rechners | den Tag ohne das laufende Jahr (Fehler 11), auf einer festen Uhr; ein neuer Test liest denselben Rekord aus dem nächsten Jahr und verlangt «2026». Die Prüfung hing vorher davon ab, in welchem Jahr sie lief |
| `workout.mjs` | den Kopf des Trainings, «1 von 3», mit gewöhnlichen Leerzeichen | dieselben Wörter, die geschützten Leerzeichen als Leerzeichen gelesen (Fehler 10) – an vier Stellen |
| `screens.mjs`, «kein Wort mitten in sich gebrochen» | jedes Wort, das auf zwei Zeilen steht, als Bruch | dasselbe, ausser in einem Element, das nach der Sprache trennt (`hyphens: auto`): Dort zeichnet der Browser den Trennstrich selbst, und das Messen der Zeilen sieht ihn nicht. Gefunden hatte die Messung zuerst «Bankdrü-cken» und «Langhantel-rudern» auf der Bühne des Trainings – richtig getrennt, aber für die Messung ein Bruch. Fehler 9 blieb ein Fund und ist behoben |
| `screens.mjs` (neu), während sie entstand | Überlappungen zwischen allem, was auf dem Bildschirm steht | nur zwischen dem, was sich zusammen bewegt: Das Dock schwebt mit Absicht über den Zeilen von Home (dass am Ende der Seite nichts unter ihm bleibt, hält `wp4-shell.mjs`), und eine Zeile der Suche, die halb unter dem Fuss des Sheets liegt, endet für die Messung an dieser Kante. Zwei falsche Funde einer neuen Prüfung, keine gesenkte Schwelle; die zwei echten Funde derselben Messung sind Fehler 4 und 5. |
| `workout.mjs` (D251), rund zwanzig Stellen | die offene Zeile mit dem letzten Mal ausgefüllt, «Vorausgefüllt vom letzten Mal. Ein Tipp bestätigt.», und ein Haken, der sie unberührt speicherte | **das Gegenteil, mit Absicht**: eine leere Zeile mit grauem Platzhalter und dem neuen Satz darunter; der Haken ohne Getipptes speichert nichts und sagt, was fehlt; halb getippt und «Beenden» – die Meldung, nichts gespeichert, das Training offen; ganz getippt und verlassen – einmal gespeichert. Jeder Satz der Suite wird getippt, auch die Rückfrage bei 800 kg und der Rekord |
| `achievements.mjs`, `settings.mjs`, `screens.mjs`, `release.mjs`, `plans.mjs` (D251) | einen Haken auf einer ausgefüllten Zeile | dieselben Sätze, getippt, über eine Hilfe in `lib.mjs`. `screens.mjs` leert nach dem Bild einer halb getippten Zeile diese Zeile wieder – sonst hielte sie den nächsten Tipp an |
| `lib.mjs`, `textContrast` (D251) | die Textknoten | dazu die Platzhalter leerer Felder, an ihren Pixeln, 4,5 : 1 – in jeder Suite, die Kontraste misst. Strenger, nicht lockerer; `contrast.test.ts` hält die Farbpaare dazu |
| `nextSet.test.ts`, `workoutScreen.test.tsx` (D251) | die ausgefüllte Zeile, «was wirklich getippt ist» (`rowChanged`), «ein Tipp bestätigt» | die Platzhalter, «ob etwas getippt ist» (`anythingTyped`), die Meldung je fehlendem Feld, und neu: halb getippt verlassen hält einen Tipp an |
| `gym.test.ts`, `trainingPlans.test.ts`, vier Tests (D250) | «ein zweiter Start am Tag nimmt dieselbe Session», «schreibt keinen zweiten Schnappschuss» | **das Gegenteil, mit Absicht**: Jeder Start eines Trainings ist eine eigene Session, die erste bleibt unberührt, jede mit ihrem Schnappschuss. Ob ein laufendes fortgesetzt wird, entscheidet der Start (`runningSessionOn`), nicht der Speicher |
| `backup.test.ts` (D250) | «lehnt zwei Trainings an einem Tag ab» | dort gelöscht – die Prüfung ist weg; neu: Ein Tag mit zwei Trainings geht Byte für Byte hin und zurück |
| `changes.test.ts`, `twoWorkouts.test.ts` (D250) | die Session eines Tages | jede Session eines Tages; das Testgerät hat einen Abend mit einem zweiten Training |
| `achievements.mjs`, `release.mjs` (D250) | «Training starten» nach «Beenden» öffnete das beendete Training | die Auswahl, mit dem beendeten Training unter «Heute»; seine Zeile öffnet es. Die Frage vor dem Import sagt weiter «1 Training · 6 Sätze» |
| `screens.mjs:518` (D250) | die Zeile des Trainings in «Letzte 7 Tage» | die erste davon: Der Freitag des Prüfprofils hat zwei |
| `two-workouts.mjs` (neu, D250) | – | dein Gang; die Prüfung der Knopfwörter überspringt, was unter einer Ebene liegt (`inert`), wie `screens.mjs` es tut |
| `plans.mjs` (D250) | ein zweiter Start setzt das laufende Training fort und sagt es; nach «Beenden» öffnet ein Plan das beendete wieder | die Karte eines Plans, während eines läuft, setzt es fort und sagt «Heute läuft schon ein Training. Es geht dort weiter.», eine Session; nach «Beenden» beginnt sie ein eigenes Training, still, und sein erster Satz macht die zweite Session des Tages. Der erste Bau von D250 hatte die erste Prüfung ins Gegenteil gedreht – das war Fehler 16 |
| `trainingLauncher.test.tsx` (D250) | dasselbe, im ersten Bau: ein Start, während eines läuft, beginnt ein eigenes | setzt es fort, sagt es, legt keine Session an; das Dock sagt nichts |
| `settings.mjs`, über Mitternacht (D250) | im ersten Bau: Dock und Start nach «Beenden» | Dock und Start, während das Training von gestern läuft; danach «Beenden» über «Letzte 7 Tage», es endet an seinem Tag (Fehler 23) |
| `settings.mjs`, zwei Trainings eines nachgetragenen Tages | «begonnen um HH:MM» | «Training 1 von 2», «Training 2 von 2» (Fehler 19) |
| `achievements.test.ts`, `milestones.test.ts` (D250) | die Marken der Trainings vor diesem | mit und ohne dieses Training, bis zum Ende seines Tages: Erreichen Morgen und Abend dieselbe Marke, nennt sie keiner (Fehler 20) |
| `achievements.mjs`, `two-workouts.mjs`, `workout.mjs` (D250) | «… von N Trainings», «Noch ein Training …» | «… von N Trainingstagen», «Noch ein Trainingstag …» (Fehler 21) |
| `workoutScreen.test.tsx`, Pfund (D251) | die graue Zahl in Pfund, genau so getippt: 60 001 g – «was getippt ist» | **das Gegenteil, mit Absicht**: 60 000 g, das Gewicht des Satzes, von dem die graue Zahl kommt, ohne «Rekord» und ohne Notiz (Fehler 15). `nextSet.test.ts` liest dieselbe Zahl ohne graue Zahl dahinter weiter als 60 001 g |
| `workout.mjs`, `workoutScreen.test.tsx`, halb getippt (D251) | – | neu: Ein zweiter Tipp geht durch, neues Tippen hält wieder an, der Haken sagt jedes Mal, was fehlt – acht Tests, acht Prüfungen im Browser (Fehler 14). Keine bestehende Prüfung geändert |
| `planScreens`, `workoutScreen`, `trainingLauncher` (Tests) | eine feste Zahl von Runden, dann die Behauptung | warten nach Zeit, bis der Screen oder der Speicher es sagt, und scheitern mit dem, worauf sie warteten (Fehler 25). Was gleich bleiben soll, liest weiter `quiet` |
| `lastDaysSheet.test.tsx`, ein Tag, an dem eines läuft | nur, dass die Wahl fortsetzt | dazu die Überschrift davor, die es sagt; neu: Ist das Training beendet, steht wieder «Noch ein Training» (Fehler 28) |
| `settings.mjs`, der Montag mit zwei Trainings | der Zustand «ein Tag mit zwei Trainings» | derselbe Zustand, jetzt «… eines läuft» genannt – das zweite läuft dort –, dieselben Messungen und eine Prüfung der Überschrift davor; dazu dieselbe Prüfung über Mitternacht |
| `screens.mjs`, ein freies Training eines früheren Tages | Satz, «Beenden», Abschluss | dazwischen: zurück, «Letzte 7 Tage» an jenem Tag, die neue Überschrift gemessen (`k4b`, beide Sprachen, drei Breiten), das Training aus seiner Zeile wieder geöffnet. Alles danach unverändert |
| `screens.mjs`, neu: «kein Wort über seinen Rand oder abgeschnitten, kein Symbol gestaucht, abgeschnitten oder draussen» | – | jeder sichtbare Knopf in jedem Zustand, beide Sprachen, drei Breiten; dazu das Dock bei 250, 262, 320, 360, 375, 393 und 430 px und mit Mindestschrift 16, beide Wörter des Starts. Zwei falsche Funde der ersten Fassung – ein Knopf, den die Seite unter den Rand der Bühne oder eines Sheets gescrollt hatte – fragt sie nicht mehr: Sie sieht nur, was *im* Knopf schneidet; was ihn von aussen schneidet, halten die Prüfungen auf Abschneiden und Überlappung. Strenger geworden ist sie beim Symbol: ein Seitenverhältnis auf 5 % genau, weil «nicht unter 60 %» allein 9,9 von 14 px durchliess. Keine Schwelle gesenkt |
| `dock.test.ts` (neu) | – | die Regeln, auf denen die Reihenfolge des Nachgebens im Dock steht |
| `release.mjs`, offline (Fehler 32) | die Zeilen von «Alle Muskelgruppen», den Plan und die Wochen im Augenblick, in dem der Ort stand | dieselben Zahlen, nachdem sie da sind – genau 10 Zeilen, «Oberkörper», genau 12 Wochen. Keine Schwelle gesenkt, nichts weggelassen |

## 9. Jede Annahme

1. **«Der Flicken am Service Worker kommt nicht in die Live-App»** lese ich so: Die App, die
   heute live ist, wird nicht geflickt. Im Worker des Kandidaten bleibt D217 – dort ist er seit
   Block 1b, und `update-in-place.mjs` prüft ihn mit.
2. **D244 gilt für jede Ebene**, nicht nur für die, bei denen Frage 52 es zeigte. Dass WebKits
   Pfeile `inert` achten, ist gelesen, nicht gesehen.
3. **D245:** Die Reihenfolge schreibt die Schreibschlange nach jedem Schreiben – zwei
   Schreibvorgänge, nicht einer. Stirbt die Seite dazwischen, bleibt die Reihenfolge von davor;
   jeder Leser überliest eine genannte Übung ohne Satz.
4. **D246:** «Noch nicht gesichert» ist mein Wortlaut; ebenso, dass ein importiertes Backup dem
   Gerät seinen eigenen Zeitpunkt mitgibt.
5. **Frage 25:** Die drei Übungsnamen mit «Eigengewicht» bleiben – ein Name ist kein Etikett.
6. **Frage 50:** Auch «Volle Wochen» sagt «0», nicht nur die Streak.
7. **Frage 51:** Ein Tag, der immer nah ist – «Letzte 7 Tage», der Tag des Trainings –, trägt
   nie ein Jahr, auch über den Jahreswechsel nicht.
8. **D248:** Die Zeile «Einführung ansehen» bleibt im Katalog und im Live-Build als toter Text:
   Der Auftrag nennt die Prüfdaten, und die Einführung ist nicht zu berühren. In der Vorschau
   erscheint «Prüfdaten laden» einen Augenblick nach dem Screen, weil ihre Datei für sich
   ankommt.
9. **`docs/device-tests.md` ist Deutsch.** Die Liste von WP3 war Englisch; diese ist für dich
   und dein iPhone.
10. **Der Workflow läuft bei jedem Push ganz**, auch die Dreiviertelstunde von `body-reach`
    (Frage 7).
11. **Die einmaligen Skripte von WP3** – Bilder, Importdateien, Kostenmessungen einzelner STOPs –
    sind gelöscht, nicht neu gebaut: Ihr Gegenstand steht nicht mehr. `body-measure` gab aus,
    was die Messanzeige in einem Browser ohne Bildschirm sagt; die Messanzeige selbst geht
    `screens.mjs` durch.
12. **Punkt 2 von Block 6** (der Start) brauchte keinen neuen Code und keine neue Prüfung:
    `wp4-shell.mjs` hält ihn.
13. **«Byte für Byte»** beim Import heisst: Jeder Store des zweiten Geräts ist gleich dem des
    ersten, und die Datei, die das zweite Gerät zur selben Uhr schreibt, ist Zeichen für Zeichen
    die erste.
14. **Der Kandidat ist der letzte Commit, der die App ändert** (`d448488`); die Commits danach
    ändern nur Dokumente, Bilder und eine Prüfung im Browser (`release.mjs`). `tsc -b` und
    `npm run test` liefen am Kandidaten; keine Datei, die sie lesen, hat sich danach geändert.
15. **«Englisch vollständig»** misst `screens.mjs` mit den Wörtern der Kataloge. Ein deutsches
    Wort, das auch englisch ist, oder eines aus den Daten («Beine», der Plan des Prüfprofils)
    ist kein Fund.
16. **D249:** Ich habe den Satz berichtigt und den Code gelassen.
17. **Das Sheet «Quellen»** hat jetzt Links als Textknöpfe in der Farbe des Akzents, 44 px –
    nach der Ordnung der Knöpfe im Vertrag; ein Mockup dafür gibt es nicht.
18. **Die Datenbank der Vorschau** heisst `momentum-gym-preview-rc2` (D250, eine neue statt einer
    Migration). Was du in den Vorschauen davor eingetragen hast – auch in der vom Vormittag,
    `momentum-gym-preview-rc` –, bleibt auf dem Gerät und wird nicht geöffnet; ein Backup von dort
    lässt sich importieren.
19. **Halb getippt hält einen Tipp an, je Zeile** (D251): Nur Tippen in diese Zeile macht sie
    wieder scharf – nicht der Haken, nicht der Wechsel kg/lb, nicht eine andere Zeile. Auch
    «Fertig» auf der Tastatur ist der eine angehaltene Tipp. Ein neues Öffnen des Trainings
    beginnt wieder scharf.
20. **«Genau so getippt, wie die graue Zahl sagt»** heisst: in der Genauigkeit der grauen Zahl –
    in Pfund zwei Stellen, also «132,28», «132.28» und «132,280» gleich; in Kilogramm ändert es
    nichts.
21. **Was Zurück vor dem ersten Satz behielt**, zieht mit der Session um, sobald ihr erster Satz
    geschrieben ist, und nach jedem weiteren Schreiben, auf das Zurück nicht wartete (Fehler 17,
    27). Ein geleertes Training gibt seine Id nur einem Öffnen desselben Tages und derselben Wahl
    zurück.
22. **Der Satz «Heute läuft schon ein Training. Es geht dort weiter.»** (oder «An diesem Tag …»)
    ist mein Wortlaut; das Dock sagt nichts, sein Wort sagt es schon. Ebenso «Training 2 von 3»
    für eine Zeile eines nachgetragenen Tages und die Überschrift aus Fehler 28.
23. **Die Marken des Abschlusses** werden bis zum Ende des Tages seines Trainings gelesen – ein
    Abschluss, Wochen später wieder angesehen, nennt keine Marke, die erst später fiel.
24. **«Trainingstage»** steht nur in den Sätzen, die eine Woche zählen (Abschluss, Erfolge). Die
    anderen Sätze mit «Training» habe ich gelesen und gelassen: Sie meinen ein Training.
25. **Das Dock, wo es eng wird:** Kann der Start sein längstes Wort nicht neben zwei Seiten mit
    ihren Wörtern halten (Englisch unter 275 px, etwa bei 150 % Seitenzoom, oder mit Mindestschrift
    16), zeigen beide Seiten nur ihr Symbol – lieber das als ein Start ausserhalb der Mitte oder
    ein abgeschnittenes Wort. Unter 230 px (Englisch) bzw. 239 px (Deutsch) ragt die rechte Seite
    über den Rand des Docks; abgeschnitten ist auch dort nichts. Die Wörter der Kataloge sind
    unverändert; «Start workout» steht bei 320 px auf zwei Zeilen.

## 10. Die Fragen, mit Empfehlung

### Zu deinen zwei Funden

1. **«Heute» in der Auswahl (D250).** Dein Auftrag sagt: Nach «Beenden» fragt «Training
   starten» wieder wie immer. Damit gäbe es heute keinen Weg mehr zu einem beendeten Training –
   «Letzte 7 Tage» beginnt bei gestern –, und ein Tippfehler liesse sich erst morgen
   korrigieren. Darum stehen die beendeten Trainings von heute unter «Freies Training», unter
   «Heute», je als Zeile, die es öffnet; ohne Plan fragt «Training starten» nur dann. *Anders:*
   die Auswahl genau wie immer, und korrigieren erst ab morgen. **Empfehlung: so lassen** – es
   ist der eine Weg, der vorher da war, zwei Tipps von Home.
2. **«Letztes Mal» im zweiten Training des Tages (D250).** Die grauen Zahlen, die offene Zeile
   und «besser als letztes Mal» lesen das letzte frühere *Training* mit dieser Übung – am Abend
   also das vom Morgen. *Anders:* den letzten früheren *Tag* – dann zeigte der Abend die Zahlen
   von vorgestern, obwohl du am Morgen dieselbe Übung gemacht hast. Kennzahl, Trend und Rekord
   lesen den Tag als einen, wie du es angeordnet hast. **Empfehlung: so lassen.**
3. **Das Zusatzgewicht beim Körpergewicht (D251).** Ein leeres Feld heisst «nichts dazu», wie
   bisher; nur die Wiederholungen müssen getippt sein. Steht grau «+5» darin, speichert ein
   leeres Feld trotzdem +0. *Anders:* auch das Zusatzgewicht muss getippt sein, «0» eingeschlossen
   – sicherer, aber ein Tipp mehr bei fast jedem Satz. **Empfehlung: so lassen**, und auf dem
   iPhone ansehen, ob die graue «+5» in die Irre führt.

### Weitere wichtige

4. **Kurze oder lange Befehlsformen?** In der App stehen beide: kurz «Trag die Werte ein», «Gib
   dem Plan einen Namen», «Leg deinen ersten Plan an», «Wähl einen Hauptmuskel»; lang «Wähle
   einen Tag», «Füge eine erste Übung hinzu», «Lege sie als eigene Übung an», «Tippe auf die
   Satznummer», «Versuche es noch einmal». **Empfehlung: kurz** – so steht es in deinem eigenen
   Satz der Einführung («Trag dein erstes Training ein.»), und so spricht man. Das sind zwölf
   Zeilen; zwei davon stehen in der Einführung («Wähle zuerst ein Wochenziel.», «Wähle zuerst
   eine Einheit.») und ändern sich nur, wenn du es ausdrücklich sagst.
5. **Soll eine Pause eine ruhende Übung zurückholen können (D249)?** Heute: ja. Tage einer Pause
   zählen für nichts, auch nicht dafür, dass eine Übung ruht – so ist D224 entschieden. Mit
   «Letzte Woche» kann darum das Einschalten einer Pause die Zahl einer Gruppe um ein paar
   Zehntel bewegen. *Anders:* Die Ruhe zählt Kalendertage – dann bewegt eine Pause keine Zahl,
   und eine Übung, die du vor den Ferien liegen liessest, ruht nach den Ferien. **Empfehlung: so
   lassen.** In den Ferien soll «lange nicht» nicht laufen; das ist der Sinn der Pause.
6. **Die drei Übungsnamen mit «Eigengewicht»** – «Rudern Eigengewicht», «Kniebeuge
   Eigengewicht», «Wadenheben Eigengewicht» – neben dem einen Wort «Körpergewicht» für Gerät und
   Last. *Anders:* umbenennen («Rudern mit Körpergewicht» …), eine Zeile je Name; ein Gerät, das
   sie schon gespeichert hat, behält den alten Namen. **Empfehlung: so lassen** – oder sag die
   drei Namen, die du willst.
7. **Soll jeder Push auf `claude/momentum-wp4` die ganze Prüfung laufen lassen?** Mit
   `body-reach` dauert ein Lauf auf GitHub **2 h 42 min** (gemessen am Kandidaten), und ein
   Push wartet, bis der Lauf davor fertig ist. *Anders:* `body-reach` nur auf Knopfdruck – der
   Knopf (`workflow_dispatch`) erscheint aber erst, wenn der Workflow auf dem Standard-Branch
   liegt, also nach dem Go-live. *Oder:* Ein Push, der nur Dokumente ändert, löst keinen Lauf
   aus (`paths-ignore`). **Empfehlung: bis zum Go-live so lassen, aber Pushes nur mit
   Dokumenten auslassen**; danach `body-reach` auf Knopfdruck und bei Änderungen am Körper.
   Gebaut ist davon nichts – der Auftrag verlangt einen Workflow für alle Prüfungen.
8. **Das Go-live.** Der Kandidat ist bereit, soweit eine Session das sagen kann. Was dann
   geschieht, steht in Abschnitt 12. **Empfehlung: erst die Liste auf dem iPhone**, mindestens
   Teil A, und vorher in der Live-App ein Backup exportieren.

### Weiter offen

9. **Eine halb getippte Zeile hält einen Tipp an (D251).** Verlässt du eine Zeile, in der nur das
    Gewicht steht, sagt die App, was fehlt, und ein «Beenden» oder eine andere Übung geht nicht
    weiter – sonst wäre das Getippte unbemerkt weg. Der zweite Tipp geht durch. Die Zurück-Geste
    schliesst das Training wie immer und behält es. **Empfehlung: so lassen.**
10. **«Letzte 7 Tage» bietet an einem Tag mit Training ein weiteres an (D250)**, unter «Noch ein
    Training». Läuft an jenem Tag noch eines – nachgetragen und nie beendet –, geht es dort
    weiter, und die Überschrift sagt es schon vor dem Tipp («An diesem Tag läuft noch ein
    Training. Was du hier wählst, setzt es fort – ein weiteres beginnt nach «Beenden».»); ein
    zweites beginnt erst nach «Beenden». Welche Zeile des Tages die laufende ist, zeigt das Sheet
    nicht eigens. **Empfehlung: so
    lassen** – so lässt sich ein vergessenes zweites Training nachtragen, und nie stehen zwei
    laufende Trainings eines Tages nebeneinander.
11. **Zwei Rekorde an einem Tag.** Beide Abschlüsse eines Tages können «Rekord» sagen, für
    verschiedene Sätze; Erfolge nennt den Rekord eines Übungstags einmal, wie bisher. **Empfehlung:
    so lassen.**
12. **Die sieben Fragen von STOP 1b** (`stop-1b.md`, Abschnitt 5) – die Einführung, ihr Grund,
   ihre Schrift, und ob der Flicken D217 in die Live-App soll. Nichts davon ist berührt.
13. **Was das iPhone zu den Fragen 8, 14, 17, 18 und 49 der Nacht zeigt** (Tabelle oben;
   `docs/device-tests.md`, Teil E).
14. **`Momentum-preview` nach dem Go-live:** behalten oder löschen – dein Repository, deine
   Sache (schon seit dem Aufräumen von WP3 offen).
15. **Trainings oder Trainingstage (D250)?** Seit ein Tag zwei Trainings haben kann, zählt die
    Woche Trainingstage. Der Abschluss und Erfolge sagen es so («Noch ein Trainingstag, und sie
    ist voll.», «1 von 2 Trainingstagen»); deine Einführung («Ab 2 Trainings ist die Woche
    gehalten, mit 3 voll.») und der Hinweis in den Einstellungen («Trainings pro Woche») sagen
    «Trainings». *Anders:* überall «Trainings» – dann verspricht der Abschluss nach einem zweiten
    Training am selben Tag noch einmal «Noch ein Training». **Empfehlung: so lassen**, und wenn du
    willst, sagt auch die Einführung «Trainingstage» – deine Wörter, deine Entscheidung.

## 11. Auf dem iPhone prüfen

Die ganze Liste ist `docs/device-tests.md`; deine zwei Funde stehen dort zuerst (Teil 0).
**Die zehn wichtigsten:**

1. **Zwei Trainings an einem Tag (D250).** «Pull» starten, einen Satz, «Beenden». «Training
   starten» fragt wieder, und unter «Heute» steht Pull. «Freies Training», einen Satz, «Beenden»:
   Der Abschluss nennt nur, was dieses Training tat. Home zählt den Tag einmal, Erfolge auch.
   Morgen in «Letzte 7 Tage»: der Tag «mit 2 Trainings», beide als Zeile. Ein Backup und sein
   Import behalten beide.
2. **Die Felder einer Satzzeile (D251).** Die offene Zeile ist leer, das letzte Mal steht grau
   darin, und der Satz darunter sagt es. Ein Tipp in ein Feld: **nichts markiert**, der Cursor
   hinter der Zahl – auch in einem fertigen Satz. Der Haken einer leeren Zeile sagt, was fehlt.
   Nur Gewicht, dann «Beenden»: Die App sagt, was fehlt; ein zweiter Tipp beendet. Beides getippt
   und daneben getippt: gespeichert, einmal.
3. **Der Körper nach einem Detail, und das Band über der Bühne.** Einen Muskel antippen, das
   Detail auf jede Art schliessen: Der Körper steht wieder ganz da. Eine Seite über ihren Anfang
   hinausziehen: Über der Bühne erscheint Violett, kein heller Streifen (D236, D242).
4. **Tippen und «Beenden».** Ein ganzes Training einhändig: Die Tastatur verdeckt nichts, was du
   brauchst, «Beenden» führt zum Abschluss. Passiert dir ein Doppeltipp auf den Haken (Frage 49
   der Nacht)?
5. **Der Rekord.** Die Zeile pulsiert einmal, der Muskel im Ausschnitt leuchtet auf und bleibt
   beleuchtet (Frage 8 der Nacht: so, oder zurück zum Standbild?).
6. **Die Rückfrage bei 800 kg.** Das Sheet steht über der Tastatur, «Korrigieren» ist der
   Hauptknopf und speichert nichts.
7. **Die Pfeile über der Tastatur (D244).** In der Suche und im Training, das aus einem Plan
   gestartet wurde: ▲ und ▼ dürfen kein Feld unter der Ebene erreichen. Das konnte ich nicht
   sehen.
8. **Ziehen und Wischen.** Eine Zeile am Griff ziehen, eine wegwischen – gegen das Scrollen der
   Seite und gegen die Zurück-Geste vom Rand. Ein Tipp auf den Griff öffnet das Sheet.
9. **Die Suche.** Sie steht hoch, der Fokus ist im Feld, die Tastatur ist da; mehrere anhaken,
   hinzufügen. Stört im Training der zusätzliche Tipp (Frage 18 der Nacht)?
10. **Die Pause und «Letzte 7 Tage».** Der Schalter, «Letzte Woche», Home sagt «Pause seit …».
    Die sieben Tage unter dem Daumen, ein Training nachtragen: Es nennt seinen Tag.

Dazu aus dem Anhang des Vertrags (Teil B der Liste): die Bühne hinter der Kamera-Insel mit
weisser Uhr, das Dock über dem Home-Balken, der Schimmer und die Bildrate, Ziehen und Wischen.

## 12. Was beim Go-live geschieht

Nur auf deine Anordnung. Dann:

1. **`claude/momentum-wp4` kommt auf den Standard-Branch** `claude/momentum-pwa-spec-j82dhm`.
   Der Stand, der live ist (`f42823f`), ist ein Vorfahre des Kandidaten: Es ist ein Vorspulen,
   kein Zusammenführen. `deploy.yml` baut diesen Commit – Typen, Tests, `npm run build`, ohne
   das Vorschau-Zeichen – und veröffentlicht ihn.
2. **Dein iPhone** zeigt beim nächsten Öffnen noch die alte App, bis der neue Worker
   installiert ist; dann steht «Neue Version verfügbar». **Ein** «Neu laden», und die Gym-App
   läuft.
3. **Die Gym-App startet in der leeren Datenbank `momentum-gym`** und zeigt ihre Einführung.
   Kein Training, kein Plan, keine Übung der alten App wird übernommen.
4. **Die alte Datenbank `momentum` bleibt unberührt.** Kein Build öffnet sie mit einer Version,
   nichts löscht sie, je. Wo ein Gerät sie hat, steht unter Einstellungen → Daten «Daten der
   früheren Version sichern»: Das schreibt **die Datei, die die alte App geschrieben hätte**
   (Format 3, Schema 5) – Zeilen kopiert, keine gedeutet.
5. **Ein altes Backup lehnt die Gym-App ganz ab**, mit einem Satz, und ändert nichts.
6. **Der Weg zurück** besteht, solange die alte Datenbank besteht: Die alte App, wieder
   serviert, findet `momentum`, wie sie es verlassen hat.

**Vorher, auf dem iPhone:** in der Live-App ein Backup exportieren (Bereiche → Einstellungen →
«Backup exportieren»). Es ist dieselbe Datei, die Punkt 4 danach schreibt – aber vorher gemacht,
hängt sie von nichts ab, was folgt. Und: Eine installierte App, die vom Home-Bildschirm gelöscht
wird, verliert ihre Daten, die alte Datenbank eingeschlossen.

**Was nicht mit live geht:** die Prüfdaten (D248) und ein Flicken an der App von heute (D217,
deine Anordnung).

## 13. Wo ich am unsichersten bin

1. **Die Pfeile über der Tastatur (D244).** `inert` ist gemessen, die Pfeile von WebKit nicht.
   Erreicht ▲ oder ▼ ein Feld unter einer Ebene, ist D244 auf dem iPhone nicht erfüllt – und
   das wäre der Fehler, den Frage 52 gezeigt hat.
2. **Die Umbrüche bei 320 px auf dem iPhone.** Gemessen ist mit Inter, das iPhone zeichnet SF.
   `screens.mjs` findet ein Wort, das ohne Trennstrich bricht – aber nur in der Schrift, in der
   sie läuft. Wo SF breiter ist, kann ein Name bei 320 px anders fallen; auf einem iPhone mit
   390 px oder mehr ist das unwahrscheinlich.
3. **D245, zwei Schreibvorgänge.** Die Reihenfolge eines freien Trainings wird nach dem Satz
   geschrieben, nicht mit ihm. Stirbt die Seite genau dazwischen, gilt die Reihenfolge davor –
   kein Verlust eines Satzes, aber eine Reihenfolge, die einen Augenblick alt ist.
4. **Das Englisch.** Vollständig heisst hier: kein deutsches Wort, kein Umlaut. Ob es gut klingt,
   hat niemand gelesen, der es als Muttersprache spricht.
5. **Die Dauer auf GitHub.** Ein Workflow, der bei jedem Push 2 h 42 min läuft, ist ein Preis
   (Frage 7). Warum der Runner fast doppelt so lange braucht wie die Session, habe ich nicht
   untersucht: Die Schritte sind dieselben, und alle sind grün.
6. **Der Cursor hinter der Zahl in Safari (D251).** Er wird beim Fokus gesetzt und noch einmal,
   wenn der Tipp endet, weil Safari dann seinen eigenen setzt. Chromium tut, was es soll; ob
   Safari danach nicht doch noch einmal markiert, sieht erst das iPhone.
7. **Der eine angehaltene Tipp (D251)** ist mit Klicks und mit Berührungen aus der Suite geprüft.
   Wie es sich anfühlt, wenn die Tastatur steht und der Daumen «Beenden» trifft, sagt erst dein
   Gerät.
8. **Zwei enge Wettläufe, älter als dieser Auftrag, nicht behoben:** Wird der Entwurf eines
   Plans wieder geöffnet, während sein erstes Schreiben nach Zurück noch läuft, kann ein zweites
   Training entstehen; und ein Doppeltipp in der Auswahl, während sie liest, ob eines läuft,
   könnte zweimal starten. Beides braucht Zehntelsekunden, die ich auf einem iPhone nicht
   gesehen habe. Ebenso eng: «Eigene Übung anlegen» im freien Training, und Zurück, bevor sie
   gespeichert ist – das nächste Öffnen kennt die gewählte Zeile nicht.
9. **Das Dock in Safari.** Die Reihenfolge, in der es nachgibt, steht auf Regeln von Flexbox,
   die nur in Chromium gemessen sind; in dieser Umgebung gibt es kein WebKit. Bei 393 px ist es
   wie vorher. Wo es eng wird – 320 px, 150 % Seitenzoom –, zeigt erst dein iPhone, ob Safari
   dasselbe tut (`docs/device-tests.md`, Teil B).

## 14. Das Modell

Den grössten Teil dieses Auftrags schrieb **Claude Fable 5.2** (`claude-fable-5-2`), für das er
geschrieben ist: §1 bis §3 und Block 6 bis und mit `034feb8` (D249). Am Vormittag hast du auf
**Claude Opus 5.5** (`claude-opus-5-5`) umgestellt, mit «ultracode»; laut der Auskunft der
Session lief von da an dieses Modell. Von ihm sind die Commits ab `5f5939e` (`screens.mjs`) –
die Umbrüche, die Review und ihre Funde, der volle Prüflauf, die Vorschau des Kandidaten und
dieser Bericht.

Die Review am Ende lief als Workflow: sieben Agenten, je einer für einen Bereich der Änderungen
dieses Auftrags (die Ebenen von D244, die Reihenfolge von D245, Backup und Wörter, die Tage von
D247, der Build von D248, die Prüfskripte, die Dokumente), und jeder Fund von zwei weiteren, die
ihn zu widerlegen hatten. Was sie fand, steht in Abschnitt 7 (Fehler 11 bis 13) und in
Abschnitt 8 (`trainingPlans.test.ts`).

Deine zwei Funde vom iPhone baute ein zweiter Workflow: ein Agent für D251, zwei für D250 (der
Kern, dann die Screens), dann sechs Agenten für eine Review je eines Bereichs. Ihre Funde –
dreizehn verschiedene – habe ich selbst an den Belegen geprüft, statt auf die Stimmen der
Anfechtung zu warten; alle waren echt (Fehler 14 bis 26). Behoben hat sie ein dritter Workflow
in drei Etappen nacheinander (die Zeilen, die Trainings eines Tages, das Kleine), gefolgt von
einer Review nur seiner Änderungen: drei Agenten, jeder Fund von zwei weiteren angefochten. Zwei
Funde blieben und sind behoben (Fehler 27, 28), zwei wurden widerlegt. Das Dock (Fehler 29 bis 31) baute ein vierter Workflow: ein Agent, zwei
zur Review, einer für die Reparatur. Die Reparatur ist nicht noch einmal angefochten; geprüft
ist sie mit Proben, bei denen die alte Messung grün und die neue rot ist, und mit dem vollen
Prüflauf.
