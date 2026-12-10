# WP4 – STOP 3b

Stand: Nacht vom 9. auf den 10. Dezember 2026, im Nachtlauf ohne Halt. Block 3b nach `plan.md`:
der Rekord, während er fällt, die Rückfrage bei einer unplausiblen Last (O3), der Abschluss-Screen
nach Mockup 07 mit «Als Plan speichern», «ein gespeichertes Training steht sofort in Chart und
Körper» – dazu, aus deinem Auftrag, das Übungsdetail in seiner neuen Form mit jedem Satz in seiner
eigenen Einheit. Was der Block entschieden hat, steht als **D238** in `docs/decisions.md`.

Kurz vorweg:

- **Das Modell.** Gebaut hat **Claude Fable 5.2**, in einer Session, ohne Agenten für eine
  Entscheidung.
- **Es wurde nicht angehalten** (dein Auftrag). Die Fragen unten sind nach meiner Empfehlung
  gebaut; bei jeder steht, was sich ändert, wenn du anders antwortest.
- **Die Vorschau** wird am Ende des Nachtlaufs veröffentlicht, nicht je Block
  (`review-nacht-2026-12-10.md`).
- **Vor 3b** liegen die beiden Aufträge aus deiner Nachricht: der Körper steht nach einem Detail
  wieder ganz (D236, `f86428d`), und ein Satz bestätigt sich, wenn etwas getippt wurde (D237,
  `0d8998a`).
- **Die Commits von 3b:** `aa0310e` (der Block), `5c8b8ed` (Dokumente und Suite), `4e05161`
  (drei Prüfungen lesen die richtigen Elemente), dazu dieser Bericht mit seinen Bildern.

## 1. Was gebaut ist

1. **Der Rekord in der Zeile, in der er fällt** (K1, Vertrag §10 und §11). Schlägt ein Satz den
   Rekord, der vor dem Tag stand, **und** jeden Satz von heute vor ihm, wird seine Zeile grün:
   Fläche, Rand und Haken in der Farbe eines Anstiegs, ein Hof, dazu **«Rekord +2,5 kg»**. Die
   Zeile pulsiert einmal (900 ms, `--duration-reveal`; bei «Bewegung reduzieren» gar nicht) und
   bleibt dann stehen. Am ersten Tag einer Übung gibt es keinen Rekord – er setzt die Marke (A7).
   - **Der Zusatz nennt, was getippt wurde**: «+2,5 kg», wo die Last höher ist – auch bei
     weniger Wiederholungen –, «+1» für eine Wiederholung mehr bei gleicher Last, «+5 Sek.»; bei
     Hilfe der Maschine zählt weniger Hilfe. Weniger Last bei mehr Wiederholungen ist ein Rekord
     ohne Zusatz. (Hier stand bis zum Review des Nachtlaufs, mehr Last bei weniger
     Wiederholungen sei ein Rekord ohne Zusatz: ein Fehler des Berichts, nicht der App.)
   - Ab 375 px steht der Zusatz als Marke auf dem Rand der Zeile, wenn er nicht hineinpasst;
     darunter immer.
2. **Die stille Notiz** (Frage 34): Ist ein Satz kein Rekord, aber mehr als der Satz an derselben
   Stelle beim letzten Mal, steht klein «+1» oder «+2,5 kg» am Zeilenende – ohne Rahmen, ohne
   Farbe der Zeile. Für den Screenreader: «Mehr als beim letzten Mal: +1».
3. **Der Muskel leuchtet im Ausschnitt auf – als Bild** (D235, Antwort 7). Über dem Standbild
   liegt ein Bild der Hauptgruppe in der Farbe eines Anstiegs. Es leuchtet einmal auf, wenn der
   Rekord fällt, und bleibt stehen, solange die Übung heute einen Rekord hält. Kein zweiter
   3D-Körper. Die Bilder sind aus dem Körper selbst geschnitten (`tools/render-body-lit.mjs`): je
   Gruppe von vorn und von hinten in den drei Tönen des Körpers, 50 Dateien, 256 KB.
4. **Die Rückfrage** (K6, O3). Vor dem Speichern wird gefragt, wenn
   - die Last mehr als das **1,5-Fache** der höchsten ist, die die Übung je gesehen hat (bei
     Körpergewicht-Übungen zählt der Körper mit),
   - die Übung noch keinen Satz hat und die Last **200 kg oder mehr** ist – **und das gilt für
     den ganzen ersten Tag einer Übung**: Seine Sätze sind eine Rampe (40 kg zum Aufwärmen, dann
     62,5 kg) und keine Vorgeschichte, an der sich der nächste Satz messen liesse (Frage 4),
   - ein Halten **doppelt so lang** ist wie das bisher längste (ein erstes Halten wird nie
     gefragt).
   Das Sheet «Stimmt das?» zeigt den Satz gross und einen Satz dazu («Deine höchste Last bei
   dieser Übung: 82,5 kg. Das wäre mehr als neunmal so viel.»). **«Korrigieren»** ist der
   Hauptknopf und speichert nichts – die Zeile steht, wie sie getippt war –, **«800 kg stimmt»**
   speichert. Zurück und das Kreuz sind «Korrigieren». Auch ein erledigter Satz, der auf eine
   solche Last korrigiert wird, wird gefragt.
5. **Der Abschluss** (Vertrag §10, Mockup 07). Nach «Beenden» mit mindestens einem Satz steht in
   derselben Schicht: «Training beendet», der Name, **Dauer, Sätze, Rekorde**; rechts der Körper
   mit dem, was heute trainiert wurde; darunter je Rekord eine Zeile («Bankdrücken – 85 kg × 8 ·
   Rekord – +5 kg»), die **Woche gegen ihr Ziel** mit Balken und einem Satz, unten «Fertig» – und
   nach einem freien Training darüber **«Als Plan speichern»** (ein Name, die Übungen des Tages in
   ihrer Reihenfolge). «Fertig» und Zurück schliessen. Ein Training ohne Satz schliesst wie
   bisher ohne Abschluss.
6. **Nichts davon ist gespeichert.** Rekord, Notiz, Dauer und Woche werden beim Anzeigen aus den
   Sätzen gelesen (`setMarks`, `dayRecord`, `loadWorkoutSummary`, `loadWeekStreak`). Nimmst du
   den Satz weg, ist der Rekord der davor.
7. **Ein gespeichertes Training steht sofort in Chart und Körper**: Homes Zeile, der Ton des
   Körpers, das Muskel-Detail und das Übungsdetail lesen die Sätze von heute ohne Neuladen.
8. **Das Übungsdetail in neuer Form**: Bühne mit Zurück, Name und Gruppen; die eine Veränderung
   mit ihrem Zustand, «Zuletzt» und «Davor»; **«Rekord»** – der beste Satz aller Zeiten mit seinem
   Tag, ab der zweiten Einheit; «Verlauf» mit der Linie; **«Letzte Einheiten»** – je Einheit jeder
   Arbeitssatz, der Tag des Rekords mit dem Wort «Rekord».
9. **Jeder Satz steht in seiner eigenen Einheit** (K7, D235, Antwort 8): im Übungsdetail und im
   Muskel-Detail. Ein Satz, der in Pfund getippt wurde, steht in Pfund neben einem in Kilogramm.
10. **Die Obergrenze der Pläne ist weg** (O7).

## 2. Was geprüft ist und wie

| Prüfung | Ergebnis |
|---|---|
| `npx tsc -b` | Exit 0 |
| `npm run test` | Exit 0 – 91 Dateien, 1396 Tests |
| `workout.mjs` (Browser, 320/360/393/430) | 277 von 277 |
| `muscles.mjs` | 170 von 170 |
| `wp4-shell.mjs` | 263 von 263 |

Neu in `workout.mjs` (Block 3b): die Rekordzeile mit ihren Farben aus dem Vertrag, der Puls
(einmal, dann steht die Zeile), das Bild im Ausschnitt ohne zweiten 3D-Körper, die stille Notiz,
die Rückfrage («Korrigieren» speichert nichts, Zurück ebenso), der Abschluss am ersten Tag und
mit Rekord, «Als Plan speichern» (Zurück behält den Namen), und **«sofort in Chart und Körper»**
(übernommen aus `wp3/today-in-charts.mjs`). Jeder dieser Zustände wird bei 320, 360, 393 und 430
gemessen: nichts abgeschnitten, jede Bedienfläche 44 px, **jeder Text an seinen Pixeln 4,5:1**.

Neu in den Unit-Tests: `marks.test.ts` und `plausibility.test.ts` (Kern), 11 Fälle in
`workoutScreen.test.tsx` (Rekord, Rückfrage, Abschluss), 4 in `exerciseDetailChart.test.tsx`.

**Umgestellte Prüfungen – keine Schwelle gesenkt:**

1. `lib.mjs` und `muscles.mjs` tippten den Zurück-Knopf des Übungsdetails über die Klasse
   `gym-session__back`; das Detail hat jetzt den Zurück-Knopf der Bühne (`stage-button`). Die
   Prüfungen tippen denselben Knopf an seinem neuen Namen.
2. `exerciseDetailChart.test.tsx` las den Kopf des Details bis zur Überschrift «Bester
   Arbeitssatz pro Tag» und hielt fest, dass dort genau eine Prozentzahl steht. Die Überschrift
   des Charts heisst jetzt «Verlauf»; die Prüfung liest bis dorthin (der Rekord dazwischen ist ein
   Satz, keine Prozentzahl) und hält dasselbe fest.
3. `designRules.test.ts` hielt fest, dass `--duration-reveal` nicht mehr existiert (der einzige
   Leser, das Abzeichen des Rangs, war gegangen). Der Vertrag (§11) gibt dem Rekord genau diese
   Dauer; die Prüfung zählt jetzt vier Dauern und hält weiter fest, dass keine Dauer ausserhalb
   der Tokens steht.
4. `workout.mjs`: Wo eine Prüfung nach «Beenden» auf Home wartete, steht jetzt der Abschluss
   dazwischen («Fertig»). Zwei Screen-Tests warten ebenso auf den Abschluss statt auf das
   Schliessen.
5. `workout.mjs`, «ein laufendes Training wird als ‹Training fortsetzen› angeboten»: Die Prüfung
   las das Wort im Dock sofort nach dem Schliessen und war in einem von drei Läufen rot, obwohl
   das Wort eine Zehntelsekunde später stand (im Protokoll steht es richtig). Sie wartet jetzt
   bis zu drei Sekunden auf das Wort und prüft dann dasselbe wie vorher.
6. Drei der **neuen** Prüfungen lasen im ersten Lauf Elemente, die der Screen nicht hat (den Rand
   der Rekordzeile als `border` statt als inneren Schatten, den Haken unter einem falschen
   Klassennamen, den Namen der Übung am Abschluss als Element statt als Text). Korrigiert ist die
   Prüfung, nicht die App; was sie festhalten, ist gleich geblieben.

**Fehler, die die Prüfungen gefunden haben:** die Rückfrage am ersten Tag (oben, behoben durch
die Regel in Frage 4). Sonst keiner.

**Nur im Session-Browser geprüft** (Chromium, Touch-Eingabe über den Browser): der Puls, das
Aufleuchten, die Tastatur bei der Rückfrage. Auf dem iPhone ungeprüft – Abschnitt 5.

## 3. Bilder

Unter `docs/wp4/stop-berichte/bilder-3b/`, aus `workout.mjs` am Build dieses Blocks:

| Bild | Was es zeigt |
|---|---|
| `393-training-rekord.webp` | Rekordzeile «Rekord +2,5 kg», stille Notiz «+1», der Ausschnitt beleuchtet |
| `393-training-frage.webp` | die Rückfrage |
| `393-abschluss.webp` | der Abschluss mit Rekord, neben `mockups/bilder/07-abschluss-393.webp` |
| `393-abschluss-erster-tag.webp` | der Abschluss eines ersten Tages, frei: «Als Plan speichern» |
| `393-abschluss-plan.webp` | das Sheet «Als Plan speichern» |
| `393-uebungsdetail.webp` | das Übungsdetail in neuer Form |

Dazu bei 320 und 430: `320-training-rekord.webp`, `320-abschluss.webp`,
`320-uebungsdetail.webp`, `430-training-rekord.webp`, `430-abschluss.webp`.

**Abweichungen vom Mockup 07:** Die Bühne ist das Violett der App (D206), nicht das dunkle Blau
des Entwurfs. Die drei Zahlen sind 28 px statt 22 px, damit die mintfarbene Rekordzahl die Regel
«Zustandsfarbe auf der Bühne ab 24 px» hält. Die trainierten Gruppen tragen den Ton **ihres
Zustands** (Vertrag: «diese Gruppen tragen ihren Zustand»), nicht alle dasselbe Grün. Die Zeile
«Meilenstein: …» kommt mit Block 5.

## 4. Annahmen und Fragen

Gebaut nach der Empfehlung; je Frage steht, was sich sonst ändert.

1. **Mehrere Rekordzeilen an einem Tag.** Jeder Satz, der den Rekord von vor dem Tag und alle
   früheren Sätze von heute schlägt, ist grün. *Anders:* nur der beste Satz des Tages – dann wird
   eine Zeile nachträglich wieder grau, wenn ein besserer Satz folgt. Empfehlung: so lassen.
2. **Der Zusatz nennt die Last, wo sie höher ist** («+2,5 kg», auch bei weniger
   Wiederholungen), sonst die Wiederholungen bei gleicher Last («+1»), sonst nur «Rekord».
   *Anders:* nur, wo sich genau eines geändert hat – dann steht bei 80 kg × 5 nach 67,5 kg × 8
   nur «Rekord» (eine Zeile in `stepBetween`). Oder immer eine Zahl – das wäre ein Prozentwert
   des Satzwerts, eine zweite Prozentzahl der Übung (D176 verbietet sie ohne Namen). Empfehlung:
   so lassen.
3. **Die stille Notiz vergleicht mit dem Satz an derselben Stelle beim letzten Mal** (unter den
   Arbeitssätzen), nicht mit dem besten Satz des letzten Mals. *Anders:* weniger Notizen.
4. **Die Schwellen von O3:** 1,5-fach, 200 kg ohne Vorgeschichte, doppelt so lang beim Halten,
   ein erstes Halten nie. Drei Konstanten (`GYM_PLAUSIBILITY`). *Anders:* andere Zahlen, sonst
   nichts. **Dazu eine Lesart, die du bestätigen solltest:** O3 sagt «mehr als das 1,5-Fache der
   höchsten Last, die für diese Übung je erfasst wurde». Wörtlich gelesen fragt die App am
   **ersten Tag** einer Übung bei jedem Aufwärmen nach – 40 kg, dann 62,5 kg sind schon mehr als
   das 1,5-Fache. Das hat die eigene Browser-Prüfung gezeigt (sie blieb an diesem Sheet stehen).
   Gebaut ist: Am ersten Tag einer Übung zählen ihre Sätze von heute nicht als Vorgeschichte; es
   fragt nur die 200-kg-Regel. Ab dem zweiten Tag gilt O3 wörtlich, mit allen Sätzen. *Anders
   (O3 wörtlich):* eine Zeile in `gymService.ts` (`seen`), und am ersten Tag kommt die Frage bei
   jeder Steigerung über das 1,5-Fache.
5. **Der Satz der Rückfrage sagt «bei dieser Übung»**, nicht «im Bankdrücken» wie das Mockup:
   Der Artikel stimmt nicht für jeden Übungsnamen («im Klimmzüge»). *Anders:* je Übung ein
   Wortlaut – ein Text je Katalog-Eintrag.
6. **Der Ausschnitt bleibt beleuchtet**, solange die Übung heute einen Rekord hält; der Vertrag
   sagt «leuchtet einmal auf». Das Aufleuchten ist einmalig, das Bild bleibt. *Anders:* nach dem
   Aufleuchten zurück zum Standbild – eine Zeile CSS.
7. **Die Dauer ist die Zeit vom ersten bis zum letzten Satz**; «–» bei einem einzigen Satz und
   bei einem Training, das an einem anderen Tag eingetragen wurde. *Anders:* ab dem Öffnen des
   Trainings – dafür müsste der Start gespeichert werden (ein neues Feld an der Session; D128
   sagt, ein geöffnetes Training schreibt nichts). Empfehlung: so lassen.
8. **«Sätze» zählt Aufwärmsätze mit.** *Anders:* nur Arbeitssätze.
9. **Die Zahlen des Abschlusses in 28 px** (oben). *Anders:* 22 px wie im Mockup und die
   Rekordzahl weiss statt mint.
10. **Eine Gruppe ohne bewertbaren Satz** (Klimmzüge ohne eingetragenes Körpergewicht) steht am
    Abschluss in der Körperfarbe: Sie hat keinen Zustand. Sie wird im Text daneben genannt.
11. **«Als Plan speichern» nimmt die Übungen mit mindestens einem Satz**, in der Reihenfolge des
    Tages. *Anders:* auch gewählte Übungen ohne Satz.
12. **Das Übungsdetail hat kein Mockup.** Gebaut im Stil der anderen Orte: Bühne, Karten, die
    Liste der Einheiten. Die Sätze stehen mit der Last, mit der sie gewertet wurden (bei
    Klimmzügen Körper plus Zusatz), in der Einheit, in der sie getippt wurden. Aufwärmsätze sind
    gezählt («dazu 1 Aufwärmsatz»), nicht aufgelistet.
13. **256 KB mehr im Paket** für die 50 Bilder. *Anders:* nur der Ton eines Anstiegs (10 Bilder
    je Seite) – dann zeigt der Abschluss alle trainierten Gruppen in einem Grün wie das Mockup.

## 5. Auf dem iPhone prüfen

1. **Rekord:** Prüfdaten laden, «Training starten», Bankdrücken, beim ersten Satz 2,5 kg mehr
   tippen, «Fertig» auf der Tastatur. Die Zeile wird grün und pulsiert einmal; der Ausschnitt
   leuchtet auf. Ruckelt der Puls? Steht «Rekord +2,5 kg» ganz in der Zeile?
2. **Rückfrage:** 800 tippen, «Fertig». Kommt das Sheet, **ohne** dass die Tastatur es verdeckt?
   Nach «Korrigieren»: Steht die Zeile noch mit 800, und lässt sie sich gleich überschreiben?
3. **Abschluss:** «Beenden». Steht der Körper ganz in der Bühne, unter der Uhr? Lassen sich
   «Fertig» und «Als Plan speichern» mit dem Daumen erreichen? Wischen von links (Zurück)
   schliesst den Abschluss.
4. **Übungsdetail:** Muskelgruppe → Übung. Die Uhr bleibt beim Scrollen auf Violett.
