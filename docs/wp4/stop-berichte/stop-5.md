# WP4 – STOP 5

Stand: Nacht vom 9. auf den 10. Dezember 2026, im Nachtlauf ohne Halt. Block 5 nach `plan.md`:
Meilensteine aus den Sätzen (K5), der Screen «Erfolge», die Pause als Schalter (K10, O10),
sieben Tage zurück über «Letzte 7 Tage» (K11, Frage 18), die Einstellungen in ihrer neuen Form
mit Körpergewicht und «Daten dieser App löschen», das Prüfprofil ergänzt. Was der Block
entschieden hat, steht als **D240** in `docs/decisions.md`.

Kurz vorweg:

- **Das Modell.** Gebaut hat **Claude Fable 5.2**, in einer Session, ohne Agenten für eine
  Entscheidung.
- **Es wurde nicht angehalten** (dein Auftrag). Die Fragen unten sind nach meiner Empfehlung
  gebaut; bei jeder steht, was sich ändert, wenn du anders antwortest.
- **Block 6 ist nicht begonnen.**
- **Die Vorschau** wird am Ende des Nachtlaufs veröffentlicht (`review-nacht-2026-12-10.md`).
  Sie öffnet eine neue Datenbank, `momentum-gym-preview-nacht`: Das Fenster von sieben Tagen
  gilt dort ab dem ersten Tag.
- **Die Commits von 5:** `12b9185` (Meilensteine, Pause als Schalter, sieben Tage,
  Einstellungen), `0081d36` (Prüfprofil, Tests zu Erfolgen und «Letzte 7 Tage»), `c26ed85` (die
  beiden Suites und was sie gefunden haben), `35a4583` (D240, die Regeln des Blocks, zwei
  Korrekturen aus den Bildern), dazu der Commit mit diesem Bericht und den Bildern.
- **Nachgeholt nach dem Block** (eigenes Review, D241): Antwort 6 auf STOP 3a – die Karte einer
  Körpergewicht-Übung sagt den Wert und öffnet das eine Sheet «Körpergewicht», statt ein eigenes
  Feld zu tragen. Das hätte in diesen Block gehört und fehlte bis dahin.

## 1. Was gebaut ist

1. **Meilensteine** (K5, O1). 46 Marken in zwölf Reihen, deine Liste: Bankdrücken, Kniebeuge,
   Kreuzheben und Schulterdrücken nach Last; Klimmzüge, Dips und Muscle-Up nach Wiederholungen
   in einem Satz; drei Reihen relativ zum Körpergewicht; Streak (4, 12, 26, 52 Wochen) und
   Volle Wochen (10, 25, 50). **Nichts davon ist gespeichert**: Bei jedem Laden werden die
   Marken aus den Sätzen, den Gewichtseinträgen und der Streak gerechnet
   (`core/gym/milestones.ts`). Ist der Satz gelöscht oder korrigiert, ist die Marke wieder
   offen. Die Marken sind Kilogramm, egal in welcher Einheit der Satz getippt wurde; eine
   relative Marke liest das Körpergewicht, das am Tag des Satzes galt, und sagt, was fehlt, wo
   keines eingetragen ist.
2. **«Erfolge»** (Mockup 06). Auf der Bühne: die Wochen in Folge, die letzten zwölf Wochen als
   Kacheln – voll, gehalten, Pause, offen, die laufende –, jede mit ihren Worten für den
   Screenreader, darunter eine Legende; «Volle Wochen» und «Diese Woche» gegen das Ziel der
   Woche. Darunter: «Als Nächstes» (die offene Marke, der du am nächsten bist), «6 von 46»,
   je Reihe eine Kachel – die höchste erreichte Marke mit ihrem Tag, oder die Reihe unter einem
   Schleier mit Schloss und dem Wort «offen» –, und «Letzte Rekorde»: die drei jüngsten Tage,
   an denen ein Rekord fiel, mit dem Satz und dem, was er mehr war. Wer noch nichts trainiert
   hat, sieht, warum der Screen leer ist, und «Training starten».
3. **Der Abschluss nennt die Meilensteine des Trainings**: je Reihe die höchste Marke, die an
   dem Tag zum ersten Mal erreicht wurde.
4. **Die Pause ist ein Schalter** (K10, O10). Ein: eine Pause ab heute, ohne Ende und ohne
   Obergrenze. Am Tag des Einschaltens lässt sich der Beginn auf «Letzte Woche» stellen – den
   Montag der Vorwoche – und zurück. Aus: Die Pause endet mit gestern, heute zählt wieder; eine
   Pause, die erst heute begann, hinterlässt nichts. Am selben Tag wieder ein: dieselbe Pause
   läuft weiter. Home zeigt «Pause seit …» mit «Beenden» und «Rückgängig». Ein Training lässt
   sich während einer Pause eintragen wie sonst und beendet sie nicht. Der Planer von WP3
   (zwei Daten, höchstens 28 Tage, nur voraus) ist weg, samt 31 Texten je Sprache.
5. **Sieben Tage zurück** (K11). Das Schreibfenster ist sieben Tage, ab der ersten
   Konfiguration der Datenbank; die Regel selbst (D132, D133) ist unverändert. Der Einstieg
   steht in den Einstellungen und heisst **«Letzte 7 Tage»** (Frage 18), zum Nachtragen und
   zum Korrigieren. Das Sheet (Mockup 12) zeigt die sieben Tage vor heute, gestern ist gewählt;
   ein Tag mit Training trägt einen Punkt **und sagt es im Namen**; sein Training öffnet sich
   als Zeile, ein Tag ohne Training bietet die Pläne und «Freies Training», ein Tag vor dem
   Einrichten sagt das und bietet nichts. Das Training eines anderen Tages nennt seinen Tag
   über dem Fortschritt («Montag, 16. November») – auch eines, das über Mitternacht offen
   blieb.
6. **Die Einstellungen** (Mockup 09). Training: Wochenziel mit den sieben Marken und dem Satz
   «Eine Änderung gilt ab nächster Woche», Pause, Einheit, «Letzte 7 Tage». Körper:
   Körpergewicht mit dem geltenden Wert in der Zeile. Daten: Export, Import, und – nur mit
   alter Datenbank – «Daten der früheren Version sichern». App: Sprache, Messanzeige, Credits.
   Am Fuss, leise: «Daten dieser App löschen» und «Momentum speichert alles nur auf diesem
   Gerät.»
7. **Körpergewicht mit Verlauf** (Nachtrag §4). Im Sheet: der geltende Wert, «−0,1 kg seit dem
   letzten Eintrag», eine Linie über alle Einträge, die letzten fünf Einträge. Linie und Zahl
   sind **neutral** – keine Zustandsfarbe, nicht der Akzent. Das Feld ist leer, bis du tippst;
   ein zweites Gewicht am selben Tag korrigiert den Eintrag. Zurück schliesst das Sheet und
   behält, was getippt war.
8. **«Daten dieser App löschen»** (Frage 14). Zwei Schritte: Der erste fragt und bietet
   «Zuerst ein Backup exportieren» an; nur «Alles löschen» ist rot. Danach sind alle Speicher
   dieser App leer und die Einführung beginnt – **in der Sprache, die eingestellt war**. Die
   Datenbank der früheren Version wird nicht berührt.
9. **Das Prüfprofil** zeigt das Neue: drei Pläne (das Training vom letzten Freitag ist aus
   «Pull» gestartet), zehn Gewichtseinträge, sechs erreichte und vierzig offene Meilensteine,
   einen Rekord um eine Wiederholung und leise Notizen im Training vom Montag dieser Woche.
   Keine der festgeschriebenen Zahlen des Profils hat sich bewegt.

## 2. Was geprüft ist und wie

| Prüfung | Ergebnis |
|---|---|
| `npx tsc -b` | Exit 0 |
| `npm run test` | Exit 0 – 94 Dateien, 1471 Tests am Code des Blocks; mit den vier Fällen aus dem eigenen Review danach (D241) 1475 |
| `settings.mjs` (Browser, 320/360/393/430) – **neu** | 415 von 415 |
| `achievements.mjs` – **neu** | 228 von 228 |
| `wp4-shell.mjs` | 266 von 266 |
| `workout.mjs` | 277 von 277 |
| `plans.mjs` | 304 von 304 |
| `exercise-search.mjs` | 194 von 194 |
| `onboarding.mjs` | 358 von 358 |
| `muscles.mjs` | 170 von 170 |

Die acht Suites liefen in einem Lauf am Commit `35a4583`, an frischen Builds, ausgeliefert wie
Pages: **2212 von 2212, Exit 0**. Den vollen Lauf mit allen dreizehn Suites macht der Abschluss
des Nachtlaufs (`review-nacht-2026-12-10.md`).

**`settings.mjs`** übernimmt, was `wp3/phase8.mjs`, `wp3/phase8-a11y.mjs` und
`wp3/wp3-midnight.mjs` hielten, und prüft an einem festen Donnerstag: den Schalter der Pause –
ein, «Letzte Woche» und zurück, aus, am selben Tag wieder ein – und die eine Zeile, die jeder
Schritt speichert; dass ihre Zeile ein Status ist und nichts Modales aufgeht; ein Training
während einer Pause; Homes Karte mit «Beenden» und «Rückgängig»; «Letzte 7 Tage» mit einem
nachgetragenen Training, das dort wieder steht; ein Gerät, das heute eingerichtet wurde (nichts
angeboten); ein Training, das über Mitternacht offen bleibt (dieselbe Session, an ihrem Tag, mit
dem Tag im Kopf); das Körpergewicht (leer, Entwurf über Zurück, ein zweites Gewicht korrigiert);
das Löschen in zwei Schritten, mit einer Datenbank der früheren Version daneben, die unberührt
bleibt. Jeder Zustand bei 320, 360, 393 und 430: nichts abgeschnitten, kein Knopf mit Text, der
breiter ist als er selbst, jede Bedienfläche 44 px (ein Tag der Reihe nach seiner eigenen Regel),
**jeder Text an seinen Pixeln 4,5:1**.

**`achievements.mjs`** prüft «Erfolge» leer und mit dem Prüfprofil: sieben Wochen in Folge, vier
volle, zwölf Kacheln mit ihren Worten, die Legende, «Als Nächstes» (Kniebeuge 100 kg, «noch
15 kg»), «6 von 46», die erreichten Kacheln vor den offenen, die letzten Rekorde; dann **ein
Meilenstein, der fällt und wieder geht**: Plan «Push», Bankdrücken 80 kg × 5 – der Abschluss
nennt «Bankdrücken 80 kg» und «Körpergewicht bewegt», «Erfolge» zählt 8 von 46, der Satz wird
entfernt, es sind wieder 6; und kein Speicher hält ein Wort davon. Dazu, was das Prüfprofil von
Block 4 und 5 zeigt: die Planwahl in ihrer Reihenfolge, das Körpergewicht mit Verlauf und
neutraler Linie, ein Plan an einem vergangenen Tag.

Neu in den Unit-Tests: `milestones.test.ts` (Kern), `achievements.test.ts` (was «Erfolge»,
«Letzte 7 Tage» und das Löschen lesen), die Fälle der Pause als Schalter in den beiden `pause.test.ts`
(Kern und Speicher), das Fenster von sieben Tagen, das Prüfprofil mit seinen neuen Teilen.

**Fehler, die die Suites gefunden haben – alle in der App behoben:**

1. **Der Umschalter kg | lb in den Einstellungen war 39 und 35 px breit** – unter 44 px. Jede
   Seite ist jetzt mindestens 44 px breit.
2. **Ein Tag in «Letzte 7 Tage» war bei 320 px nur 36 px breit**, bei 360 px 42. Die Fläche
   eines Tages ist jetzt sein ganzer Anteil an der Reihe (die Flächen stossen aneinander): ab
   360 px mindestens 44 px breit, bei 320 px 41 px, immer 64 px hoch – Frage 7.
3. **«Letzte Woche» war bei 320 px abgeschnitten** («Letzte Woch»): Die beiden Seiten des
   Umschalters waren gleich breit. Jede ist jetzt so breit wie ihr Wort. Gefunden beim Ansehen
   der Bilder, nicht von der Prüfung; `settings.mjs` hält es seither fest (kein Knopf, dessen
   Text breiter ist als er selbst).
4. **Nach «Alles löschen» war die Sprache wieder Deutsch.** Die Einführung, die folgt, hat
   keinen Ort, an dem man eine Sprache wählt; die Sprache bleibt jetzt stehen (Frage 9).

Und ein Fehler im Text, nicht in der App: D239, `CLAUDE.md` und `stop-4.md` sagten, die
Planwahl zeige «Freies Training» zuoberst. Es steht unter den Plänen, wie im Mockup, und so war
es immer gebaut. Die drei Stellen sind berichtigt.

**Umgestellte Prüfungen – keine Schwelle gesenkt:**

1. **Zehn Unit-Tests in sieben Dateien** hielten ein Fenster von einem Tag fest
   (`closure.test.ts`, `storage.test.ts`, `configuration.test.ts`, `gym.test.ts`,
   `warmUp.test.ts`, `workoutFlow.test.ts`, `workoutScreen.test.tsx`). Sie lasen und lesen
   dieselbe Regel – ein Tag ist schreibbar, solange er im Fenster seiner eigenen Konfiguration
   liegt –, jetzt mit sieben Tagen: Der «geschlossene Tag» liegt acht Tage zurück statt zwei.
2. **`onboarding.mjs`**, «schreibt die erste Konfiguration»: Sie verglich die Konfiguration
   mit `sessionWindowDays: 1`; jetzt mit 7.
3. **`wp4-shell.mjs`**: Der Gang durch die Einstellungen las den Text «3× pro Woche» (den gibt
   es nach Mockup 09 nicht mehr; die Prüfung liest jetzt die gedrückte Marke), öffnete «Pause
   planen» (jetzt: der Schalter) und suchte die Zeile «3D-Körpermodell» (jetzt «Credits»).
   «Zwei Tipps: Erfolge» zählte den leeren Zustand in dem Moment, in dem der Ort stand – bevor
   gelesen war –, und liest jetzt die zwölf Wochen der Bühne. Neu im Zwei-Tipp-Gang: «Letzte 7
   Tage», Körpergewicht, «Daten dieser App löschen».
4. **`achievements.test.ts`, «alles löschen»**: erwartete keinen Einstellungs-Eintrag; jetzt
   den eines Geräts vor der Einführung, mit der Sprache von vorher (Fehler 4).
5. **`settings.mjs` und `achievements.mjs` (neu, in den ersten Läufen):** der Name des
   Gewichtsfelds über seine Rolle statt über das Label; «Diese Woche» als «1 / 4»; die
   Planwahl in der Reihenfolge des Mockups; die Kacheln in der Reihenfolge «erreicht, dann
   offen» (Mockup 06).

**Nur im Session-Browser geprüft** (Chromium): alles in diesem Block. Auf dem iPhone ungeprüft –
Abschnitt 5.

## 3. Bilder

Unter `docs/wp4/stop-berichte/bilder-5/`, am Build dieses Blocks, an einem festen Donnerstag
(19. November 2026):

| Bild | Was es zeigt | Mockup daneben |
|---|---|---|
| `393-erfolge.webp`, `393-erfolge-unten.webp` | «Erfolge» mit dem Prüfprofil, oben und unten | `mockups/bilder/06-erfolge-393.webp` |
| `393-erfolge-leer.webp` | «Erfolge» ohne Training | `06-erfolge-leer-393.webp` |
| `393-abschluss-meilensteine.webp` | der Abschluss mit zwei Meilensteinen | `07-abschluss-393.webp` |
| `393-einstellungen.webp`, `393-einstellungen-unten.webp` | die Einstellungen, oben und unten | `09-einstellungen-393.webp` |
| `393-einstellungen-pause.webp` | die Pause ein, mit «Beginn» | `09-einstellungen-pause-393.webp` |
| `393-home-pause.webp` | Home mit der Karte der Pause | `01-home-pause-393.webp` |
| `393-letzte-7-tage.webp` | «Letzte 7 Tage», ein Tag mit Training | `12-nachtragen-393.webp` |
| `393-letzte-7-tage-plaene.webp` | ein Tag ohne Training, mit den Plänen | `12-nachtragen-393.webp` |
| `393-letzte-7-tage-vor-einrichten.webp` | ein Tag vor dem Einrichten | – |
| `393-training-anderer-tag.webp` | ein Training vom Montag, mit seinem Tag im Kopf | – |
| `393-koerpergewicht.webp` | das Körpergewicht mit Verlauf | – (Nachtrag §4) |
| `393-koerpergewicht-leer.webp` | das Körpergewicht ohne Eintrag | – |
| `393-daten-loeschen.webp` | die Frage vor dem Löschen | – |

Dazu bei 320 und 430: `erfolge`, `erfolge-leer`, `einstellungen`, `einstellungen-pause`,
`home-pause`, `letzte-7-tage`, `koerpergewicht`, `daten-loeschen`, `abschluss-meilensteine`.

**Abweichungen von den Mockups:**

- **Bühne und Grund** sind die der App (D206): Violett und heller Grund, nicht das dunkle Blau
  der Entwürfe.
- **Mockup 06 verschleiert eine offene Marke mit einer Unschärfe.** In der App gibt es keine
  Unschärfe (Vertrag §2.5): Der Schleier ist eine Fläche, wo die Marke stünde, mit Schloss und
  dem Wort «offen».
- **Mockup 06 zeigt unter den offenen Kacheln auch «Bankdrücken»**, das oben schon erreicht
  steht – die nächste Marke derselben Reihe. Gebaut ist eine Kachel je Reihe, wie der Satz
  unter den Kacheln es sagt («Gezeigt ist je Reihe die höchste Marke»); die nächste Marke
  einer Reihe steht in «Als Nächstes», wenn sie die nächste von allen ist (Frage 3).
- **Mockup 06 zeichnet eine Medaille und eine Flamme**, gebaut sind ein Pokal und für die
  Wochen-Reihen ein Kalender: Die App hat keine Flamme, und ein Streak-Symbol mit Feuer gehört
  zu einer Art App, die Momentum nicht ist. Sag es, wenn du die Symbole des Entwurfs willst.
- **Mockup 09: «Backup exportieren – Zuletzt gesichert am 30. November».** Gebaut ist «Als
  Datei sichern»: Wann zuletzt gesichert wurde, steht nirgends und wäre eine neue gespeicherte
  Tatsache (Frage 8).
- **Mockup 09 nennt die Zeile «Training nachtragen».** Gebaut ist «Letzte 7 Tage», deine
  Antwort auf Frage 18.
- **Mockup 09: «Messanzeige – Zeigt Bildrate und Ladezeit des Körpers».** Gebaut sind die
  Worte von D181 («Messanzeige beim Körper», Alltagssprache); der Schalter ist derselbe.
- **Mockup 12 zeigt heute nicht**, und so ist es gebaut: die sieben Tage vor heute. Der
  Entwurf hat keinen Zustand für einen Tag vor dem Einrichten; gebaut ist ein Satz.

## 4. Annahmen und Fragen

Jede Frage ist nach der Empfehlung gebaut.

1. **Bleibt ein Streak-Meilenstein nach einem Bruch?** Gebaut: ja. «12 Wochen» ist erreicht,
   sobald zwölf Wochen in Folge standen, und bleibt gesammelt, auch wenn die Streak danach
   bricht – abgeleitet bleibt er trotzdem (ohne die Trainings ist er offen). Der Fortschritt zur
   nächsten Marke zählt die Streak, die jetzt läuft. **Anders:** Die Marke verschwindet mit dem
   Bruch – eine Zeile in `milestonesOf`; ein Meilenstein, der wieder geht, ist aber eher eine
   Anzeige als etwas Gesammeltes.
2. **Was heisst «Letzte Woche» bei der Pause?** Gebaut: der Montag der Vorwoche. Die ganze
   letzte Woche und die laufende bis heute sind dann Pause; keine von beiden bricht die Streak.
   **Anders:** sieben Tage zurück ab heute – dann wäre die Vorwoche je nach Wochentag nur
   teilweise gedeckt (für die Streak reicht ein Tag, für das Verblassen zählt jeder Tag
   einzeln). Eine Zeile in `pauseBeginDay`.
3. **«Als Nächstes» ist die offene Marke mit dem grössten Anteil** (was du hast, geteilt durch
   was sie braucht) – nicht die mit dem kleinsten Abstand in Kilogramm, sonst gewänne immer
   die Reihe mit den kleinsten Zahlen. **Anders:** die nächste Marke der zuletzt trainierten
   Übung, oder zwei Karten statt einer.
4. **Der Beginn der Pause lässt sich nur am Tag des Einschaltens umstellen.** Danach sind die
   Tage gelebt. **Anders:** solange die Pause läuft – dann könnte eine Pause, die seit drei
   Wochen läuft, nachträglich eine vierte Woche zurück bekommen; das wollte O10 begrenzen.
5. **Aus heisst: Die Pause endet mit gestern.** Heute zählt wieder zum Verblassen und zur
   Woche. **Anders:** Sie endet mit heute – der Tag des Ausschaltens wäre dann noch Pause, und
   ein Training am selben Abend fiele in eine Pausenwoche (es zählt trotzdem).
6. **Meilensteine sind Kilogramm, auch für wen in Pfund tippt** (O1): Die Kachel sagt
   «100 kg». **Anders:** die Pfund daneben in Klammern («100 kg (220 lb)») – ein Text, keine
   Regel. Empfehlung: so lassen, bis du es am Gerät störend findest.
7. **Ein Tag in «Letzte 7 Tage» ist bei 320 px 41 px breit** (64 hoch). Sieben in einer Reihe
   passen dort nicht mit 44 px; es ist dieselbe Ausnahme wie bei den sieben Marken des
   Wochenziels (D163), und ich habe sie auf diese Reihe ausgedehnt. **Anders:** unter 360 px
   zwei Reihen (vier und drei) – regeltreu, aber die Woche wäre zerrissen.
8. **«Zuletzt gesichert am …» fehlt** (Mockup 09). Dafür müsste die App festhalten, wann das
   letzte Backup exportiert wurde – eine neue gespeicherte Tatsache in den Einstellungen (wie
   «Aufwärm-Hinweis gesehen»), die auch im Backup stünde. Ich habe sie nicht ohne dich
   eingeführt. **Empfehlung: ja, einführen** – der Satz ist nützlich, und es ist eine Tatsache,
   nichts Abgeleitetes. Aufwand: klein, mit einer Zeile in der Prüfung der Backup-Datei.
9. **«Alles löschen» behält die Sprache.** **Anders:** wirklich alles – dann beginnt die
   Einführung für jemanden, der Englisch eingestellt hatte, auf Deutsch, ohne Ort zum
   Umstellen.
10. **Der Abschluss nennt je Reihe nur die höchste neue Marke.** Wer zum ersten Mal Bankdrücken
    einträgt und 100 kg drückt, liest «Bankdrücken 100 kg», nicht 40, 60, 80 und 100.
    **Anders:** alle – das wären bis zu neun Zeilen.
11. **Eine Pause darf vor dem Einrichten beginnen.** Wer in den ersten zwei Wochen «Letzte
    Woche» wählt, bekommt einen Beginn vor dem ersten Tag der App. Das ändert nichts (Wochen
    vor dem Einrichten haben kein Ziel), aber die Zeile nennt das Datum. **Anders:** der Beginn
    wird auf den ersten Tag der App gekürzt.
12. **«Credits» statt «Danksagungen»** und **kein «3× pro Woche» mehr neben dem Wochenziel** –
    beides nach Mockup 09; die gedrückte Marke sagt die Zahl.
13. **«Gewicht sichern» ist grau, solange kein Gewicht im Feld steht.** In der Einführung
    wartet ein Knopf und ist nie deaktiviert (D197); hier folgt das Sheet den anderen Sheets
    der App. Sag es, wenn die Regel der Einführung überall gelten soll.
14. **Das Körpergewicht bleibt Kilogramm oder Pfund nach der Einstellung**, wie bisher (D232);
    die Linie hat keine Achse und keine Zahlen ausser dem geltenden Wert.

## 5. Auf dem iPhone prüfen

1. **Erfolge:** Stehen Titel, Streak und die zwölf Kacheln sauber unter der Uhr? Sind
   «gehalten» (halb gefüllt) und «Pause» (schraffiert) als Kacheln zu unterscheiden?
2. **Der Schalter der Pause:** ein, «Letzte Woche», aus – ruckelt die Karte, wenn die Zeile
   «Beginn» kommt und geht?
3. **Home mit Pause:** «Beenden», dann «Rückgängig» – beides mit dem Daumen erreichbar, der
   Hinweis nicht unter dem Dock?
4. **«Letzte 7 Tage»:** Trifft der Daumen den richtigen Tag? Öffnet «Freies Training» das
   Training des gewählten Tages, und steht der Tag gut lesbar im Kopf?
5. **Ein Training nachtragen und danach Home:** Stimmen Woche, Streak und Körper sofort?
6. **Körpergewicht:** die Tastatur über dem Sheet (Dezimaltastatur mit Komma), «Gewicht
   sichern» über der Tastatur erreichbar, die Linie nach dem Sichern.
7. **Ein Meilenstein im Abschluss:** Bankdrücken mit der nächsten Marke eintragen, «Beenden» –
   steht die Karte «Meilenstein» über «Fertig», ohne Scrollen bei deinem Gerät?
8. **«Daten dieser App löschen»** bitte nur in der Vorschau: zuerst das Backup, dann löschen –
   kommt die Einführung, und lädt «Prüfdaten laden» danach wieder alles?
9. **Englisch:** Einstellungen → English, dann Erfolge und «Last 7 days» – bricht ein Wort?
