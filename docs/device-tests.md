# WP4, Release-Kandidat – die Prüfung auf dem iPhone

Was nur das Telefon zeigen kann. Alles, was ein Browser beweisen kann, läuft in
`scripts/verify/` (`npm run verify`) und auf GitHub (`verify-wp4.yml`); diese Liste ist der Rest:
echtes Safari, die App vom Home-Bildschirm, ein Finger, die Bildschirmtastatur, VoiceOver.

Die Liste des Release-Kandidaten von WP3, die hier stand, ist Geschichte
(`git show 69276ce:docs/device-tests.md`); ihr Ergebnis steht in
[`release-candidates.md`](release-candidates.md).

**Geprüft wird** die Vorschau des Kandidaten, <https://hnd7k02.github.io/Momentum-preview/>, als
App vom Home-Bildschirm. Sie hält ihre Daten in einer eigenen Datenbank
(`momentum-gym-preview-rc2`) und hat keinen Service Worker: Offline und das Update lassen sich erst
nach dem Go-live prüfen (Teil F). Die Live-App, <https://hnd7k02.github.io/Momentum-App/>, ist bis
dahin unverändert die App vor WP4, und nichts in der Vorschau fasst ihre Daten an.

**Vorbereiten:** Die Vorschau öffnen, die Einführung durchgehen, dann Einstellungen →
«Prüfdaten laden» → «Ersetzen». Die Vorschauen davor hatten andere Datenbanken
(`momentum-gym-preview-nacht`, am Vormittag `momentum-gym-preview-rc`); was du dort eingetragen
hast, ist in dieser nicht zu sehen und bleibt, wo es war. Mit einem Backup aus der Vorschau von
heute Vormittag kommt es herüber.

| | |
|---|---|
| Gerät | |
| iOS | |
| Datum | |

**Melden:** je Punkt ✅ oder ❌ mit dem, was du getan hast, was geschah und was du erwartet
hast. Ein Bildschirmfoto oder eine Aufnahme schlägt jede Beschreibung.

## 0. Deine zwei Funde vom 10. Dezember – zuerst

Gebaut als D250 und D251; im Browser gehalten von `two-workouts.mjs` und `workout.mjs`. Auf dem
iPhone bleibt, was nur der Finger und Safari zeigen.

1. **Ein zweites Training am Tag** (D250). «Training starten» → «Pull» → zwei Sätze → «Beenden»
   → «Fertig». Noch einmal «Training starten»: Die Auswahl kommt wie immer – die Pläne und
   «Freies Training» – und darunter, unter «Heute», dein beendetes Pull. «Freies Training», eine
   Übung, ein Satz, «Beenden»: Der Abschluss nennt nur dieses Training. Auf Home zählt «Diese
   Woche» den Tag **einmal**. Über die Zeile unter «Heute» öffnet sich Pull wieder, mit seinen
   Sätzen.
2. **Ein laufendes Training geht weiter.** Ein Training mit einem Satz, nicht beendet, die App
   ganz schliessen und wieder öffnen: Das Dock sagt «Training fortsetzen» und öffnet genau dieses
   Training, ohne zu fragen.
3. **Am Tag danach, in «Letzte 7 Tage»:** Der Tag mit beiden Trainings trägt seinen Punkt, sein
   Name sagt «mit 2 Trainings», und beide stehen als Zeilen da, in der Reihenfolge, in der sie
   begannen; darunter, unter «Noch ein Training», die Pläne und «Freies Training».
4. **Die leere Zeile** (D251). Bankdrücken: Die Felder der offenen Zeile sind leer, die Zahlen
   vom letzten Mal stehen grau darin – gut lesbar, aber deutlich nicht getippt? Der Satz darunter
   sagt, was die grauen Zahlen sind. Ein Tipp auf den Haken der leeren Zeile speichert nichts und
   sagt, was fehlt; nur das Gewicht getippt und der Haken: Es sagt, dass die Wiederholungen
   fehlen.
5. **Nichts wird markiert.** Ein Tipp in ein Feld, in dem schon eine Zahl steht – ein
   gespeicherter Satz oder eine Zahl, die du eben getippt hast: Ist **nichts** markiert, und
   steht der Cursor rechts hinter der Zahl? Ein «Löschen» nimmt die letzte Ziffer weg. Im Gewicht
   und in den Wiederholungen, mit dem Daumen auf der linken und auf der rechten Hälfte der Zahl.
6. **Getippt und verlassen.** Gewicht und Wiederholungen tippen, «Fertig» auf der Tastatur: Der
   Satz ist gespeichert. Nur das Gewicht tippen und «Beenden»: Die App sagt, was fehlt, und das
   Training bleibt offen.

## A. Die zehn wichtigsten

1. **Der Körper nach einem Detail** (D236) **und das helle Band** (D242). Home: einen Muskel
   antippen, das Detail schliessen – mit dem Kreuz, mit einem Tipp auf die Bühne, mit Wischen
   nach unten, mit der Zurück-Geste vom Rand. Steht der Körper jedes Mal wieder ganz und so breit
   wie vorher, auch mit dem Daumen auf dem Körper? Und: Home kräftig nach unten ziehen – kommt
   über der Bühne Violett zum Vorschein, kein heller Streifen?
2. **Ein Satz bestätigt sich** (D237, D251). Training starten, Bankdrücken, Gewicht und
   Wiederholungen tippen, «Fertig» auf der Tastatur: Ist der Satz gespeichert, und steht die
   nächste Zeile da? Dasselbe mit einem Tipp auf eine andere Übung unter «Als Nächstes».
3. **Tippen und sofort «Beenden».** Gewicht und Wiederholungen tippen, die Tastatur offen
   lassen, «Beenden»: Der Abschluss zählt den Satz einmal. Beides tippen, auf «lb» der Zeile
   tippen, «Beenden»: Der Satz zählt mit. Ein Satz, den du nicht ganz getippt hast, ist nie
   gespeichert.
4. **Der Rekord.** Bankdrücken, 2,5 kg mehr als die graue Zahl und ihre Wiederholungen tippen,
   «Fertig»: Die Zeile wird grün und pulsiert einmal, der Ausschnitt des Körpers leuchtet auf.
   Ruckelt es? Steht «Rekord +2,5 kg» ganz in der Zeile?
5. **Die Rückfrage.** 800 und Wiederholungen tippen, «Fertig»: «Stimmt das?» steht über der
   Tastatur. Nach «Korrigieren» steht die Zeile noch mit 800 und lässt sich überschreiben. 800
   und Wiederholungen tippen und sofort «Beenden»: Die Frage kommt, und das Training ist
   dahinter nicht beendet.
6. **Die Pfeile über der Tastatur** (Frage 52, D244). In der Suche, im Namen eines Plans, im Sheet
   des Körpergewichts über einem Training: Führen ▲ und ▼ in ein Feld, das unter dem Sheet
   liegt? Sie dürfen nur zu Feldern des Sheets selbst führen.
7. **Ziehen und Wischen** (Plan und «Als Nächstes»). Die Zeile folgt dem Finger am Griff, ohne
   dass die Seite mitscrollt. Wischen nach links löst erst ab einem Drittel aus und kommt der
   Zurück-Geste vom linken Rand nicht in die Quere. Ein Tipp mit dem Daumen auf den Griff öffnet
   «Nach oben», «Nach unten», «Entfernen». Den Finger eine halbe Sekunde auf dem Griff ruhen
   lassen, dann ziehen: Es wird kein Wort markiert.
8. **Die Suche.** Die Tastatur kommt sofort. «Hinzufügen» liegt vermutlich unter der Tastatur,
   bis du eine Zeile antippst oder «Suchen» drückst – stört das? Die Filterzeilen scrollen
   waagrecht, ohne dass das Sheet mitgeht, auch vom linken Rand aus.
9. **Die Pause und «Letzte 7 Tage».** Einstellungen: Schalter ein, «Letzte Woche», aus – ruckelt
   die Karte? Home: «Pause seit …», «Beenden», «Rückgängig» steht nicht unter dem Dock.
   «Letzte 7 Tage»: Der Daumen trifft den richtigen Tag; «Freies Training» beginnt ein Training
   dieses Tages, und der Tag steht im Kopf. Danach stimmen auf Home Woche, Streak und Körper.
10. **Der Abschluss und die Reihenfolge eines freien Trainings** (D245). Ein freies Training mit
    drei Übungen, unter «Als Nächstes» umsortieren, die App schliessen und wieder öffnen: Die
    Reihenfolge steht noch. «Beenden»: Der Körper steht ganz in der Bühne, unter der Uhr;
    «Fertig» und «Als Plan speichern» sind mit dem Daumen erreichbar; der Plan hat die
    Reihenfolge des Tages.

## B. Aus dem Anhang des Vertrags: «Auf dem Gerät bleibt zu prüfen»

- **Die Bühne hinter der Kamera-Insel und die weisse Schrift der Statusleiste.** Auf Home und
  auf jedem Ort – Pläne, ein Plan, Erfolge, Einstellungen, Alle Muskelgruppen, das Training, der
  Abschluss, das Übungsdetail: Die Uhr steht weiss auf Violett, auch beim Scrollen, und nichts
  liegt unter der Insel.
- **Das Dock über dem Home-Balken.** Es schwebt über dem Balken, wird von ihm nicht
  angeschnitten, und am Ende von Home liegt nichts mehr unter ihm. «Training starten» und
  «Training fortsetzen» stehen ganz in ihrem Knopf, das Dreieck davor ganz oder gar nicht, der
  Knopf in der Mitte. Dann einmal mit «aA» die Seite auf 150 % zoomen, auf Deutsch und auf
  Englisch: Kein Wort ragt aus seinem Knopf; auf Englisch zeigen die beiden Seiten dort nur
  ihr Symbol (gemessen nur in Chromium, Fehler 29 bis 31 des Berichts).
- **Der Schimmer am Körper und die Bildrate.** Mit den Prüfdaten: Brust, Trizeps, Bizeps und
  Quadrizeps steigen und schimmern; drehe den Körper zehn Sekunden mit dem Finger. Ruckelt es?
  (Einstellungen → «Messanzeige beim Körper» zeigt daneben, wie schnell er zeichnet.)
- **Ziehen und Wischen mit dem Finger**: Punkt 7.

## C. Nach Screens

**Home**
- Nach «Prüfdaten laden»: «Diese Woche», die Streak und der Körper stehen sofort da.
- «Training starten» ist tippbar, bevor der Körper gezeichnet ist (die App ganz schliessen, neu
  öffnen, sofort tippen).
- «Training starten» öffnet die Planwahl; der zuletzt gestartete Plan steht zuoberst, «Freies
  Training» darunter. Nach «Beenden» fragt es wieder, und unter «Heute» steht das beendete
  Training (D250).
- Zwei Finger auf dem Körper zoomen, ein Doppeltipp setzt die Ansicht zurück; ein Tipp dreht den
  Körper nie.

**Training**
- Klimmzüge (Plan «Pull»): Die Karte sagt «Dein Körpergewicht (78,8 kg) zählt mit.» und
  «Ändern». Der Tipp öffnet das Sheet des Körpergewichts über dem Training; nach «Gewicht
  sichern» schliesst es sich, und die Karte sagt den neuen Wert.
- Die stille Notiz: Ein Satz mit einer Wiederholung mehr als beim letzten Mal trägt klein «+1»,
  ohne grüne Zeile.
- Die Einheit der Zeile (kg | lb) umschalten, während etwas getippt ist: Der Wert steht in der
  anderen Einheit und wartet; nichts ist gespeichert.
- Die Tastatur mit einem Wisch schliessen, nachdem Gewicht und Wiederholungen getippt sind:
  gespeichert oder nicht?
- Ein Training über «Zurück» schliessen, während etwas getippt ist: Beim Fortsetzen steht es
  wieder da, und kein Satz ist dazugekommen.
- Bei 320 Punkt Breite (iPhone SE): Die Nummer eines Satzes und das Gewichtsfeld daneben lassen
  sich einzeln treffen.

**Abschluss**
- Nach einem freien Training: «Als Plan speichern», Namen tippen – das Sheet steht über der
  Tastatur. Danach steht der Plan unter «Pläne».
- Nach «Pull» steht der Körper von hinten da, nach «Push» von vorn.
- Die Zurück-Geste schliesst den Abschluss.

**Muskelgruppe und Übung**
- Das Sheet einer Gruppe lässt sich am Griff auf 92 % ziehen und nach unten schliessen; der
  Körper darüber zeigt die Gruppe.
- Übungsdetail: Die Uhr bleibt beim Scrollen auf Violett. Ein Satz in Pfund steht in Pfund neben
  einem in Kilogramm.

**Pläne und Plan**
- Eine Karte nach links wischen: gelöscht, «Rückgängig» über dem Fuss.
- «Neuer Plan»: Namen tippen, zurück, «Neuer Plan» – der Name steht wieder da.
- Einen bestehenden Plan umbenennen und, die Tastatur noch offen, mit der Geste vom Rand zurück:
  Unter «Pläne» steht der neue Name.
- Zurück: Plan → Pläne → Home mit der Geste vom Rand, ohne dass ein Schritt übersprungen wird.

**Die eigene Übung**
- Verdeckt die Tastatur die Karte mit der Verteilung? Lässt sich bis zum Knopf scrollen?
- Zwei Übungen anhaken, «Nicht dabei? Eigene Übung anlegen», dann «Zurück zur Suche»: Die beiden
  sind noch angehakt.

**Erfolge**
- Titel, Streak und die zwölf Kacheln stehen sauber unter der Uhr; «gehalten» (halb gefüllt) und
  «Pause» (schraffiert) sind zu unterscheiden.
- «Als Nächstes» nennt Kniebeuge 100 kg; «6 von 46».

**Einstellungen**
- Das Wochenziel umstellen: Der Satz «Eine Änderung gilt ab nächster Woche» steht darunter.
- Körpergewicht: die Dezimaltastatur mit Komma, «Gewicht sichern» über der Tastatur erreichbar.
- «Backup exportieren»: Die Datei landet in «Dateien», und die Zeile sagt «Zuletzt gesichert am
  …» (D246). «Backup importieren» mit dieser Datei: Die Frage nennt die Zahl der Trainings und
  Sätze und die Spanne der Tage, und nichts ändert sich, bevor du «Ersetzen» tippst. (Dass es bei
  einem einzigen Training «1 Training» heisst, hält `release.mjs` fest – mit dem Prüfprofil sind
  es viele.)
- «Credits»: zwei Links, «MakeHuman ansehen» und «Lizenz», jeder für sich zu treffen.
- **«Daten dieser App löschen» bitte nur in der Vorschau**: zuerst das Backup, dann löschen – die
  Einführung kommt, und «Prüfdaten laden» lädt danach wieder alles.

**Englisch**
- Zuerst «Prüfdaten laden», dann Einstellungen → English (das Prüfprofil ist ein Backup wie
  jedes andere und bringt seine Sprache mit). Dann Home, Erfolge, «Last 7 days», ein Training,
  ein Plan: Bricht ein Wort, ist etwas deutsch geblieben? (Der Plan «Beine» der Prüfdaten heisst
  so; das ist ein Name, kein Text der App.)

## D. Bedienungshilfen

- **VoiceOver:** Home – die vier Zahlen, die vier Zeilen, das Dock. Eine Zeile öffnen: Das Sheet
  nennt seinen Namen; unter ihm ist nichts erreichbar (D244); nach dem Schliessen liegt der
  Fokus wieder auf der Zeile. Im Training: Eine Zeile sagt Gewicht, Wiederholungen und Nummer;
  ein Doppeltipp auf den Haken speichert den Satz einmal.
- **Bewegung reduzieren:** Nichts fährt; das Sheet steht, der Körper springt in die Nahansicht.
- **Transparenz reduzieren:** Die Einführung hat feste Karten; alles bleibt lesbar.
- **Grössere Schrift** (Anzeige & Helligkeit → Textgrösse, zwei Stufen grösser): Bricht etwas
  auf Home oder im Training?

## E. Worüber du entscheidest, wenn du es gesehen hast

Die Fragen der Review der Nacht, deren Empfehlung «auf dem iPhone ansehen» war:

- **Frage 8:** Der Ausschnitt im Training bleibt beleuchtet, solange die Übung heute einen
  Rekord hält. Oder zurück zum Standbild nach dem Aufleuchten?
- **Frage 14:** Das Übungsdetail hat kein Mockup. Fehlt etwas?
- **Frage 17:** die Verteilungen der sechs neuen Übungen (Muscle-up, Seitstütz, Hollow Hold,
  L-Sitz, Wandsitzen, Hängen an der Stange) durchsehen, bevor jemand sie trainiert.
- **Frage 18:** In der Suche im Training kostet eine einzelne Übung zwei Tipps (anhaken,
  «1 hinzufügen»). Stört der zweite?
- **Frage 49** ist mit V9 beantwortet (D276): Ein schneller Doppeltipp auf den Haken ist ein
  Tipp, der Satz bleibt. Zurücknehmen lässt es sich mit einem Wort in `app/useDoubleTap.ts`.

Und zu deinen zwei Funden (`stop-6.md`, Abschnitt 10):

- **«Heute» in der Auswahl** (D250): Die beendeten Trainings von heute stehen unter den Plänen,
  damit du sie korrigieren kannst. Brauchst du das, oder stört es?
- **Die grauen Zahlen** (D251): Sind sie auf einen Blick vom Getippten zu unterscheiden, auch
  draussen bei Licht?
- **Das Zusatzgewicht beim Körpergewicht** (D251): Ein leeres Feld heisst «nichts dazu», auch
  wenn grau «+5» darin steht. Merkst du, dass du «5» tippen musst?

## F. Erst nach dem Go-live möglich

Die Vorschau hat keinen Service Worker; diese vier Punkte gehen nur an der Live-App, und erst,
wenn du das Go-live angeordnet hast (`release-candidates.md`, «Was beim Go-live geschieht»).

1. **Vorher, in der Live-App von heute:** Bereiche → Einstellungen → «Backup exportieren», die
   Datei behalten. Das ist die Sicherung der alten Daten in der Form, die die alte App wieder
   einlesen kann.
2. **Das Update:** Die Live-App öffnen. «Neue Version verfügbar» erscheint; «Neu laden», einmal.
   Danach steht die Einführung der Gym-App – die App beginnt leer.
3. **Die alten Daten:** Nach der Einführung zeigt Einstellungen → Daten die Zeile «Daten der
   früheren Version sichern». Sie schreibt die Datei, die die alte App geschrieben hätte. Nichts
   davon ist in der Gym-App zu sehen, und nichts ist gelöscht.
4. **Flugmodus:** Die App einmal online öffnen, ganz schliessen, Flugmodus ein, wieder öffnen:
   Home steht, der Körper dreht sich, ein Satz lässt sich speichern.
