# WP4 – STOP 2b

Stand: 9. Dezember 2026. Block 2b nach `plan.md`: die Oberfläche zum Kern von 2a – Zustand und
Farbe am Körper, Home nach `final-home`, das Muskel-Detail nach `final-muskel`, «Alle
Muskelgruppen» nach Mockup 08, und die Prüfung im Browser, dass Körper, Zeile, Muskel-Detail und
Home für jede Gruppe dieselbe Zahl und denselben Zustand zeigen. Grundlage sind der Vertrag (§2,
§6 bis §9), der Nachtrag vom 8. Dezember und deine Antwort O11 (D205). Was der Block entschieden
hat, steht als D224 bis D229 in `docs/decisions.md`.

Fünf Dinge vorweg:

- **Das Modell.** Beide Blöcke, 2a und 2b, und beide Berichte hat **Claude Fable 5.2** gebaut, in
  einer Session, ohne Agenten für eine Entscheidung.
- **Die Vorschau von 2b ist veröffentlicht:** <https://hnd7k02.github.io/Momentum-preview/>,
  `e33b4ce` auf `main` von `Momentum-preview`, gebaut aus `a591d31`, als Vorspulen von `4b4e4d9`;
  beide Läufe von Pages dazu sind grün. Sie öffnet eine eigene Datenbank,
  `momentum-gym-preview-2b`, und beginnt deshalb mit der Einführung. **Die Prüfdaten lädst du
  selbst:** Einstellungen → «Prüfdaten laden» → «Ersetzen». Danach zeigt die App alle fünf
  Zustände und das Verblassen (Abschnitt 2). Die Seite selbst erreicht die Session nicht
  (`github.io` ist für sie gesperrt); geprüft sind die veröffentlichten Dateien, ausgeliefert wie
  GitHub Pages.
- **Die Fragen von STOP 2a waren beim Bauen unbeantwortet.** 2b baut nach meinen Empfehlungen;
  Abschnitt 5 führt die Fragen von 2a und 2b zusammen und durchnummeriert auf und sagt zu jeder
  von 2a, welche Stelle daran hängt und was sich ändert, wenn du anders antwortest.
- **Die sieben Fragen von STOP 1b sind unberührt.** Nichts an der Einführung, ihrem Grund, ihrer
  Schrift, am Pausenplaner oder am Service Worker der Live-App ist geändert. Eine Stelle habe ich
  berührt, ohne etwas zu ändern: Die Farbe der Warnung im Pausenplaner heisst jetzt
  `--danger-ink` statt `--status-weak-ink` – derselbe Wert, weil die alte Palette mit diesem
  Block geht (Abweichung 18).
- **Block 3a ist nicht begonnen.** Hier halte ich an, bis deine Review durch ist.

## 1. Was gebaut ist

1. **Der Körper trägt die Farben des Vertrags** (D225). Eine Körperfarbe für alles, was nichts
   sagt – nie trainiert, seit über 21 Tagen nicht, und die neutrale Zone aus Kopf, Händen und
   Füssen. Drei Zustandsfarben, die der Bühne, gemischt aus der Körperfarbe:
   - **steigt:** Grün, von drei Zehnteln bei +2,1 % gleichmässig bis ganz bei +8 %, darüber
     gleich (O11a). Dazu leuchtet die Fläche leicht aus sich, und **dahinter liegt ein Schimmer**
     in ihrem Grün, der mit dem Wert stärker wird.
   - **hält und neu:** das eine Hellgrün, ohne Schimmer (O11b).
   - **fällt:** das eine Amber, ob −2,1 % oder −12 % (O11b).
   - **Verblassen:** vom 10. bis zum 21. Tag ohne Training geht alles davon gleichmässig zur
     Körperfarbe zurück; die Zahl in der Zeile bleibt.
   - **Eine Auswahl hat keine Farbe:** Im Muskel-Detail behält die gewählte Gruppe ihre Farbe,
     alles andere tritt in einen dunkleren Ton zurück.
2. **Schimmer und Lichtfleck, gemessen vor dem Bau.** Der Schimmer ist kein Weichzeichner,
   sondern Geometrie in der Szene: hinter jeder steigenden Gruppe ein weicher Fleck, dessen Farbe
   zum Rand ausläuft. Alle Flecken sind **ein** Gitter: ein Zeichenaufruf mehr, wo etwas steigt
   (13 statt 12), keiner, wo nichts steigt. Der Lichtfleck unter den Füssen ist die Scheibe von
   WP3 mit 30 % Weiss und kostet nichts dazu. **Das Licht musste nicht nachgestellt werden**
   (Abschnitt 3).
3. **Zwei Farben, nie gemischt** (D226). Die **Muskelfarbe** zeichnet, was von einem Muskel zu
   sehen ist: den Punkt vor dem Namen, seine Linie mit der Fläche darunter, die Balken seines
   Arbeitsvolumens. Die **Zustandsfarbe** sagt, wie es steht: die Zahl, der Chip, der Endpunkt
   eines Charts. Die Vier-Stufen-Palette von WP2 und WP3, das Info-Blau und die neutrale
   Datenfarbe sind weg; ein Test schlägt an, wenn eine Datei sie wieder nennt.
4. **Home nach `final-home`** (D227): die Bühne mit dem Körper rechts und vier Kennzahlen links –
   **Leistungstrend** gross (mint, wenn er steigt, mit dem Zustand als Wort darunter), **Diese
   Woche** gegen das Ziel dieser Woche (das ihres Montags, nicht mehr das von heute) mit so
   vielen Marken wie das Ziel, **Streak** mit den letzten acht Wochen als Marken (voll, halb,
   leer – in der Form, nicht nur in der Farbe), **Stärkster** mit Punkt, Name und Zahl. Darunter
   die Karte «Muskelgruppen» mit den vier Gruppen, die sich am meisten geändert haben, und «Alle
   10». Ohne Training: der Körper in seiner Farbe, Striche statt Zahlen, ein Satz in der Karte.
5. **Das Muskel-Detail nach `final-muskel`** (D228): der Körper in Nahsicht, darüber das Sheet.
   Der Körper rückt dafür bis hinter die Statusleiste hinauf, die Kamera fährt auf die Gruppe.
   Das Sheet steht deckend auf dem hellen Grund mit weissen Karten: der Name in 28 px mit dem
   Punkt, eine weisse Schliessen-Scheibe; dann die Zahl gross, der Chip, daneben als Wort
   «uneinheitlich» und «verblasst», der Zeitraum («4 W», «3 M», «1 J» – vorgelesen als 4 Wochen,
   3 Monate, 1 Jahr), der Satz «Letzte 3 Einheiten gegen die 3 davor», das Chart in der
   Muskelfarbe mit dem Endpunkt in der Zustandsfarbe, die Übungen (Name, Linie, Zahl; eine
   ruhende ohne Farbe unter «ruht») und das Arbeitsvolumen pro Woche in der Muskelfarbe mit dem
   Vermerk «nicht gewertet».
6. **Dasselbe Detail aus der Liste.** «Alle Muskelgruppen» hat keinen Körper; dort bringt das
   Detail seine Bühne mit. **Das Standbild der Nahsicht:** Bis der Körper gezeichnet ist, steht
   das Standbild des ganzen Körpers genau in dem Ausschnitt, den die Kamera gleich zeigt – von
   vorn oder, für eine Gruppe am Rücken, von hinten. Es gibt dafür zwei Standbilder statt eines.
7. **«Alle Muskelgruppen» nach Mockup 08:** zehn Zeilen in einer Karte – Punkt, Name, darunter
   «vor 3 Tagen», «verblasst» oder was der Gruppe fehlt, die Linie, die Zahl. Oben wählst du die
   Reihenfolge: Trend, Name, Zuletzt. Unter der Liste die Legende als Satz.
8. **Eine ruhende Übung** (D224, Frage 2 von 2a, gebaut wie empfohlen): Eine Übung zählt für ihre
   Gruppe nur, solange sie in den 21 gezählten Tagen vor dem letzten Trainingstag der Gruppe
   trainiert wurde. Danach steht sie im Detail weiter, mit ihrer Zahl, ohne Farbe, unter «ruht».
9. **«Prüfdaten laden»** in den Einstellungen, nur in der Vorschau (D229): ersetzt nach einer
   Rückfrage die Daten des Geräts durch das Prüfprofil. Die Live-App hat diese Zeile nicht.
10. **Zwei neue Browser-Suites und drei umgestellte** (Abschnitt 3): neu `muscles` und
    `body-colours`; `body`, `body-reach` und `wp4-shell` auf den neuen Körper und die neuen
    Screens gestellt. Die acht geparkten Suites von WP3, die das README für diesen Block nannte,
    sind damit ersetzt.
11. **Aufgeräumt:** `loadTrainingWeek` und `weekProgress` (zählten gegen das Ziel von heute), die
    drei Grautöne des Körpers, die Karte `drawnAs`, die Screen-Reste von Muskelgruppen aus WP3
    (Streifen, Zeitraum über der Liste), tote Regeln in `gym.css`.

   | | bei STOP 2a | jetzt |
   |---|---|---|
   | Testdateien, Tests | 83, 1210 | 85, 1263 |
   | Browser-Suites, die laufen | 6 | 8 |
   | Entscheidungen | bis D223 | bis D229 |

## 2. Wo man es sieht

**Die Vorschau:** <https://hnd7k02.github.io/Momentum-preview/> – `e33b4ce` auf `main` von
`Momentum-preview`, gebaut aus `a591d31`. «Publish preview» und «pages build and deployment» sind
für diesen Stand grün durchgelaufen; die Seite selbst kann die Session nicht aufrufen.

So kommst du zu den Prüfdaten:

1. Die Vorschau öffnen. Sie beginnt mit der Einführung (neue Datenbank): durchgehen, Wochenziel
   und Einheit sind egal, die Prüfdaten ersetzen sie.
2. Oben rechts die Einstellungen, ganz unten «Prüfdaten laden», dann «Ersetzen».
3. Zurück zu Home.

Was du dann siehst – Zustand und Zahl sind an jedem Wochentag dieselben, weil das Profil in
Wochen vor «heute» geschrieben ist:

| Gruppe | Zustand | Zahl | Am Körper |
|---|---|---|---|
| Brust | steigt | +6,1 % | kräftiges Grün; ihr Schimmer zeigt sich erst von der Seite; **Stärkster** |
| Bizeps | steigt, uneinheitlich | +5,5 % | Grün mit Schimmer um die Oberarme |
| Trizeps | steigt | +3,0 % | helles Grün mit schwachem Schimmer (von hinten) |
| Quadrizeps | steigt, verblasst | +2,9 % | nur noch ein Hauch Grün: zuletzt vor 22 bis 28 Tagen, davon 7 Tage Pause, die nicht zählen – also Tag 15 bis 21. Ohne die Pause wäre die Gruppe «nicht trainiert» |
| Beinbeuger und Gesäss | hält, verblasst | +0,6 % | blasses Hellgrün: zuletzt vor 11 bis 17 Tagen (von hinten) |
| Rücken | hält | −0,9 % | Hellgrün (von hinten) |
| Schultern | fällt | −2,4 % | Amber |
| Waden | neu | – | Hellgrün (von hinten) |
| Rumpf | nicht trainiert | – | Körperfarbe |
| Unterarme | nicht trainiert | – | Körperfarbe |

**Wie stark die zwei verblasst sind, hängt vom Wochentag ab**, an dem du die Prüfdaten lädst (das
Profil ist in Wochen geschrieben, das Verblassen zählt Tage); Zustand und Zahl hängen nicht davon
ab. Die Bilder sind von einem Mittwoch: Quadrizeps Tag 17, Beinbeuger Tag 13.

**Home:** Leistungstrend +2,1 % (steigt), Diese Woche 1 / 4, Streak 7 Wochen, Stärkster Brust
+6,1 %. In der Karte: Brust, Bizeps, Trizeps, Quadrizeps.

**Im Detail von Rücken und Bizeps** steht «Rudern Maschine» mit +3,3 % ohne Farbe unter «ruht»
(Frage 2).

Die Bilder liegen unter `docs/wp4/stop-berichte/bilder-2b/`, aufgenommen am Vorschau-Build mit den
Prüfdaten, je bei 320, 393 und 430:

| Bild | Was es zeigt |
|---|---|
| `<breite>-home-leer.webp` | Home ohne Training: der Körper in seiner Farbe, Striche, ein Satz |
| `<breite>-home.webp` | Home mit den Prüfdaten, von vorn |
| `<breite>-home-hinten.webp` | dasselbe von hinten: Rücken, Trizeps, Beinbeuger, Waden |
| `<breite>-detail-brust.webp` | das Muskel-Detail von Home aus: Brust, steigt |
| `<breite>-detail-brust-ende.webp` | dasselbe, das Sheet hochgezogen und bis ans Ende |
| `<breite>-liste.webp` | «Alle Muskelgruppen» |
| `<breite>-detail-ruecken.webp` | das Detail aus der Liste: Rücken, von hinten, hält |
| `<breite>-detail-schultern.webp` | fällt |
| `<breite>-detail-quadrizeps.webp` | steigt und verblasst, «Letzte 2 Einheiten gegen die 2 davor» |
| `<breite>-detail-waden.webp`, `-detail-rumpf.webp` | neu, und nicht trainiert |

Nur bei 393:

| Bild | Was es zeigt |
|---|---|
| `393-liste-ganz.webp` | die ganze Liste mit der Legende |
| `393-standbild-home.webp` | Home, bevor der Körper gezeichnet ist: sein Standbild |
| `393-standbild-nahsicht-brust.webp`, `-ruecken.webp` | das Standbild der Nahsicht, von vorn und von hinten – zum Vergleich mit `393-detail-brust.webp` und `393-detail-ruecken.webp` |
| `393-einstellungen-pruefdaten.webp` | die Zeile «Prüfdaten laden» |
| `koerper-*.webp` | der Körper allein auf dem Violett der Bühne, wie ihn `body-colours.mjs` misst: in seiner Farbe, «hält», die Grüntöne von +2,1 % bis +8 %, das eine Amber bei −2,1 % und −12 %, das Verblassen, und eine Auswahl |

## 3. Was geprüft ist und wie

| Was | Wie | Ergebnis |
|---|---|---|
| Typprüfung | `tsc -b` | endet mit 0 |
| Tests | `npm run test`, gelesen am Exit-Code | endet mit 0: 85 Dateien, 1263 Tests, keiner übersprungen |
| **Eine Zahl, ein Zustand** | `muscles.mjs`, am Vorschau-Build mit den Prüfdaten | 169 von 169 – für alle zehn Gruppen: Der Körper sagt den Ton des Zustands, die Zeile auf Home und in der Liste Zustand und Zahl der Tabelle oben, das Detail von Home und aus der Liste dasselbe mit seinem Chip, und der Körper darüber zeichnet, was der Körper auf Home zeichnete. Leistungstrend ist das Mittel der gedruckten Zahlen, Stärkster die steigende Gruppe mit der höchsten. Ein anderer Zeitraum ändert keine Zahl. Die Zahl einer Übung in ihrer Zeile ist die am Kopf ihres Details. Auf Englisch dieselben Zehntel mit Punkt. Die Live-App bietet keine Prüfdaten an. |
| **Die Farben am Körper** | `body-colours.mjs`, am Bild des Körpers (Bühne 430 × 526) | 41 von 41 – je ein Fleck auf Brust, Rumpf, Oberschenkel und Schulter, in einem Zustand gezeichnet und in der Körperfarbe: Das Verhältnis je Farbkanal ist die Mischung des Vertrags samt dem Eigenleuchten, auf 0,06 genau – für «hält», beide Enden von «steigt», «fällt» bei −2,1 % und −12 % (ein Amber: Unterschied höchstens 0,04), eine zu einem Drittel verblasste Steigerung und den Rest-Ton neben einer Auswahl. Schimmer nur bei «steigt»; 12 Zeichenaufrufe ohne, 13 mit; der Lichtfleck unter den Füssen. |
| **Das Licht auf der violetten Bühne** | dieselbe Suite | **Nicht nachgestellt.** Nichts brennt aus (50 von 31 971 Bildpunkten des Körpers sind weiss, 0,16 %); die Brust liegt bei L* 94, das dunkelste Zehntel des Körpers bei L* 58, das hellste Violett der Bühne bei L* 46. Kein Licht-Token ist geändert. |
| **Was der Schimmer kostet** | dieselbe Suite, eine Drehung in 120 Schritten | ein Zeichenaufruf mehr. Im Session-Browser, der in Software zeichnet, liegt der Unterschied in der Streuung von Lauf zu Lauf: einmal 70 ms je Bild ohne Schimmer und 76 ms mit vieren, im nächsten Lauf 77 ms ohne und 75 ms mit. Das vergleicht die zwei miteinander und sagt nichts über ein iPhone. |
| Der Körper für sich | `body.mjs` | 98 von 98 – Bewegung nach Zeit, Tippen, Zoom, Zurücksetzen, Pause, verlorener Grafik-Kontext. Die Suite liest das Bild jetzt an der Deckkraft statt an der Helligkeit: Der Körper ist fast weiss. |
| Jede Gruppe antippbar | `body-reach.mjs`, vier Breiten, vorn und hinten | 12 von 12 – auf Homes Bühne, wo der Körper seit diesem Block steht: bei 320, 360, 393 und 430 alle zehn Gruppen erreicht, von vorn jede, die nach vorn zeigt, von hinten jede, die nach hinten zeigt; 5464 Taps, keiner hat den Körper gedreht. 40 Minuten. |
| Die Hülle und die neuen Screens | `wp4-shell.mjs`, 320, 360, 393, 430 | 263 von 263 – Home leer und mit Daten, jeder Ort, das Detail von Home und zweimal aus der Liste (mit Zahl, ohne Zahl): nicht breiter als der Bildschirm, nichts seitlich abgeschnitten, jede Tippfläche 44 px, **jeder Text an seinen Bildpunkten gemessen bei 4,5:1**, das Sheet unten und hochgezogen bis ans Ende. |
| Die Einführung, die Suche, das Update | `onboarding.mjs`, `exercise-search.mjs`, `update-in-place.mjs` | 358 von 358, 115 von 115, 31 von 31 |
| Die Dateien der Vorschau | `muscles.mjs` und `onboarding.mjs` an genau den Dateien, die veröffentlicht sind, unter `/Momentum-preview/` und ausgeliefert wie Pages | 169 von 169 und 358 von 358; kein `sw.js`, keine Sourcemaps; Icons, Manifest und Modell Byte für Byte die von Block 1a |
| **Alles zusammen** | **`npm run verify` ohne Auswahl**, ausgeliefert wie GitHub Pages | **endet mit 0: acht Suites, 1087 von 1087 Prüfungen**, knapp eine Stunde. Der erste Lauf ohne Auswahl war rot, an zwei Prüfungen und nicht an der App: `body-reach` suchte den Körper noch auf «Alle Muskelgruppen», und `muscles` las die Liste einmal, bevor sie geladen war. Beide sind umgestellt; gezählt ist der Lauf danach. |
| Workflow | `verify-wp4.yml` beim Push auf `claude/momentum-wp4` | **grün für `a591d31`** (Lauf 48334549850, 17 Minuten): `tsc -b`, `npm run test` mit 85 Dateien und 1263 Tests, die drei Builds und sieben Suites mit 1075 von 1075 Prüfungen – `muscles` 169 von 169, `body-colours` 41 von 41, `body` 98 von 98, `wp4-shell` 263 von 263, `onboarding` 358 von 358, `exercise-search` 115 von 115, `update-in-place` 31 von 31. `body-reach` lässt der Workflow aus; es ist in der Session gelaufen (oben). Der Commit danach ändert nur diesen Bericht, einen Satz in `decisions.md` und Kommentare. |

**Nur im Session-Browser geprüft, nicht auf einem iPhone:** alles. Was der Browser der Session
nicht zeigen kann, steht in Abschnitt 7: die Farben auf deinem Bildschirm, der Schimmer, die
Bildrate, die Sicherheitsbereiche, die Systemschrift (die Suites zeichnen Inter), WebKit.

**Nicht gelaufen:** die geparkten Suites unter `scripts/verify/wp3/`. Acht davon prüften
Screens, die in diesem Block ihre neue Form bekommen haben; was sie hielten, halten jetzt
`muscles.mjs`, `body-colours.mjs` und `wp4-shell.mjs` (`scripts/verify/README.md`, «Rebuilt in
block 2b»).

## 4. Abweichungen und Annahmen

Was am Körper zu sehen ist:

1. **Wie viel von jeder Farbe.** O11 und der Vertrag sagen: «steigt» von drei Zehnteln bis voll,
   «hält» und «neu» ein Hellgrün, «fällt» ein Amber. **Meine Zahlen dazu:** «steigt» mischt 30 %
   bis 100 % des Bühnen-Grüns in die Körperfarbe, «hält» und «neu» 90 % des Hellgrüns, «fällt»
   70 % des Ambers; dazu ein leichtes Eigenleuchten (0,05 bis 0,15 bei «steigt», 0,04 bei
   «fällt»). Gewählt nach dem Bild der Entwürfe. Stehen an einer Stelle (`BODY_MIX`).
2. **Die schwächste Steigerung und «hält» liegen am Körper nah beieinander** (gemessen: ΔE 3,7
   auf der Brust). Beides sind helle Grüns, so will es O11; der Schimmer unterscheidet sie. Nicht
   geändert – Frage 7.
3. **Der Körper hat vier Töne für fünf Zustände:** «hält» und «neu» teilen das Hellgrün
   (Vertrag §7). Die Prüfung im Browser vergleicht deshalb den Ton, nicht das Wort.
4. **Der Schimmer ist ein Fleck hinter der Gruppe**, kein weichgezeichnetes zweites Bild wie im
   Entwurf: Über oder unter dem Körper wird nichts weichgezeichnet (Vertrag §2.5, D206). Sichtbar ist davon
   nur, was über den Umriss des Körpers hinausreicht.
5. **Die Rückseite zeigt Home erst nach «Hinten»:** Trizeps, Rücken, Beinbeuger und Waden siehst
   du nur von hinten. Das ist kein Mangel der Daten.

Home:

6. **Unter dem grossen Leistungstrend steht der Zustand als Wort** («steigt»). Der Entwurf zeigt
   nur die Zahl; die Regel «Farbe ist nie der einzige Träger» verlangt das Wort.
7. **Der Knopf «Ansicht zurücksetzen»** steht auf Homes Bühne neben dem Umschalter. Der Entwurf
   zeigt ihn nicht; ohne ihn führt nach einem Zoom nur der Doppeltipp zurück.
8. **Die Streak zeigt acht Wochen als Marken.** Eine Woche mit Pause, die nicht gehalten war,
   steht auf Home als leere Marke; dass eine Pause sie deckte, sagt erst «Erfolge» (Block 5).
9. **Die vier Zeilen der Karte** sind die Gruppen mit der grössten Änderung, steigend oder
   fallend (Vertrag §8, Vorschlag). Eine Gruppe ohne Zahl steht dort nie.
10. **Auf einem kurzen Telefon scrollt Home**, statt die Kennzahlen über den Körper zu legen: Die
    Bühne ist nie niedriger, als die vier Kennzahlen brauchen. Unter 360 px Breite rückt der
    Körper etwas weiter nach rechts.

Muskel-Detail und Liste:

11. **Eine Form für das Detail von Home und aus der Liste:** dieselbe Bühne, dasselbe Sheet.
12. **Der Pfeil «zurück» auf der Bühne ist ein Bild.** Bedient wird das Schliessen mit der
    Scheibe im Sheet, einem Tipp auf die Bühne, Zurück oder Escape – die Bühne liegt unter dem
    Sheet ausser Reichweite der Vorlesehilfe.
13. **Der Zeitraum:** 4 Wochen, 3 Monate, 1 Jahr (28, 91, 365 Tage), zu Beginn 3 Monate; auf dem
    Screen abgekürzt, damit drei Felder neben Zahl und Chip passen. Bei 320 px Breite bricht er
    unter den Chip um.
14. **Die Zahl am Ende des Charts** steht von der Nulllinie weg – über einem Ende im Plus, unter
    einem im Minus –, ausser die Linie kommt von dort: Dann stünde sie auf der Linie (im Prüfprofil
    der Rücken, der von +1,5 % auf −0,9 % fällt). Sie steht auf einem kleinen weissen Feld: Über
    der Fläche unter der Linie erreicht die Zustandsfarbe nicht bei jeder Muskelfarbe 4,5:1
    (gerechnet 4,05:1 auf dem Violett des Bizeps). Der Grund ist geändert, nicht die Schrift.
15. **Das Standbild der Nahsicht ist weicher als der Körper:** Es ist das Standbild des ganzen
    Körpers, vergrössert auf den Ausschnitt. Es steht für den Bruchteil einer Sekunde, bis der
    Körper gezeichnet ist; ein eigenes Bild je Gruppe wären zwanzig Bilder mehr.
16. **Eine Übung zeigt in ihrer Zeile nur noch Name, Linie und Zahl**, nicht mehr «Bester
    Arbeitssatz» (`final-muskel`). Der beste Satz steht in ihrem eigenen Detail.
17. **Das Übungs-Detail hat noch die Form von WP3**, nur seine Linie trägt die Muskelfarbe. Der
    Plan nennt keinen Block, der ihm die neue Form gibt – Frage 9.
18. **Der Pausenplaner ist nicht angefasst.** Der Name der Farbe, die seine Warnung liest, heisst
    neu `--danger-ink`; der Wert ist derselbe.
19. **Die Reihenfolge der Liste:** «Trend» zuerst die Gruppen mit Zahl, die höchste oben, dann
    «neu», dann «nicht trainiert»; «Name» nach dem Alphabet der Sprache; «Zuletzt» die zuletzt
    trainierte oben. Was gleich ist, bleibt in der festen Reihenfolge der Gruppen.

Prüfdaten und Prüfungen:

20. **«Prüfdaten laden» ersetzt alles auf dem Gerät**, nach einer Rückfrage, über den Import wie
    jedes Backup. Nur in der Vorschau.
21. **Die Prüfungen bauen die Vorschau mit `momentum-gym-preview-2b`** – derselbe Name wie die
    veröffentlichte.
22. **Die Bildrate ist nicht gemessen.** Der Browser der Session zeichnet in Software. Gemessen
    ist, was sich messen lässt: ein Zeichenaufruf mehr. Deine Messung vom 17. November (12
    Aufrufe, rund 63 Bilder je Sekunde auf dem iPhone 15 Pro) ist der Vergleich – mit der
    Messanzeige in den Einstellungen.

## 5. Fragen

Die Fragen von 2a (1 bis 5) und von 2b (6 bis 9), zusammen. Bei denen von 2a steht, **was in 2b
daran hängt**.

1. **Die Stichprobe der Verteilungen** (`stop-2a.md`, Abschnitt 2). **Empfehlung:** annehmen.
   *Was daran hängt:* jede Zahl. Änderst du eine Verteilung, ändern sich die Zahlen der Gruppen,
   für die die Übung zählt; die Golden-Dateien des Prüfprofils und die Tabelle in `muscles.mjs`
   ziehe ich nach. Kein Screen ändert sich.
2. **Zählt eine Übung, die du nicht mehr trainierst, weiter für ihre Gruppe?** **Gebaut nach der
   Empfehlung: nein, sie ruht** (D224). *Was daran hängt:* ein Schalter
   (`EXERCISE_RESTS_AFTER_DAY`). Sagst du «sie zählt weiter» (K3 wörtlich): Der Rücken des
   Prüfprofils steht bei +0,5 % statt −0,9 %, der Bizeps bei +5,3 % statt +5,5 %, der
   Leistungstrend bei +2,3 % statt +2,1 %; keine Zeile sagt mehr «ruht»; das Wort und sein Stil
   im Muskel-Detail fallen weg. Willst du eine andere Zahl von Tagen, ist es dieselbe eine
   Konstante.
3. **«2 Einheiten» bei einer neuen Gruppe** zählt die Übung mit den meisten Einheiten.
   **Empfehlung:** so lassen. *Was daran hängt:* die Zeile unter dem Namen in «Alle
   Muskelgruppen» («2 Einheiten») und der Satz im Detail einer neuen Gruppe. Bei «alle zusammen»
   ändert sich dort eine Zahl, sonst nichts.
4. **Der Satz unter der Zahl sagt die wahre Zahl:** «Letzte 2 Einheiten gegen die 2 davor», wo es
   so ist. **Empfehlung:** so lassen. *Was daran hängt:* der Satz im Übungs-Detail und im
   Muskel-Detail. Für eine Gruppe steht «2» nur, wenn alle ihre Übungen zwei gegen zwei
   vergleichen; sonst die «3» der Regel. Sagst du «immer 3», ist es an beiden Stellen ein fester
   Satz.
5. **Die Zahlen von K3 sind Konstanten, kein Teil des Snapshots.** **Empfehlung:** so lassen.
   *Was daran hängt:* in 2b nichts.
6. **Der Umschalter Vorne, Seite, Hinten:** Tippst du «Hinten», springt die Marke zurück auf
   «Vorne», wandert über «Seite» und kommt erst am Ende auf «Hinten» an – sie folgt dem Winkel
   des Körpers, wie seit WP3. **Empfehlung:** Die getippte Ansicht bleibt markiert, solange der
   Körper dorthin dreht; dreht ihn der Finger, folgt die Marke weiter dem Winkel. Nicht
   entschieden, nicht gebaut.
7. **«steigt» knapp über dem Band und «hält» sind am Körper fast gleich hell** (Abweichung 2).
   Schau es dir auf dem iPhone an: Trizeps (+3,0 %, steigt) gegen Rücken (hält), beide von
   hinten. **Empfehlung:** erst ansehen. Ist es dir zu nah, mache ich «hält» und «neu» blasser
   (60 % statt 90 % des Hellgrüns) – deine Abstufung von «steigt» bleibt dann, wie du sie gesagt
   hast.
8. **Der Schimmer:** Stärke (55 % seines Grüns am Rand der Gruppe) und Reichweite (5 cm am
   Körper über die Gruppe hinaus) sind nach dem Bild des Entwurfs gewählt. **Empfehlung:** auf
   dem iPhone ansehen; beide sind je ein Token.
9. **Wann bekommt das Übungs-Detail seine neue Form?** Der Plan nennt es bei keinem Block.
   **Empfehlung:** in Block 3b, zusammen mit dem Rekord, den es zeigt.

## 6. Was Block 3a braucht

- **Deine Review von 2b** und dein Wort zum Weitermachen.
- Deine Antworten auf die Fragen oben, vor allem 2 (sie ändert Zahlen) und 6, 7, 8 (was du auf
  dem iPhone siehst).
- **Die sieben Fragen von STOP 1b** sind weiter offen; 3a hängt nicht daran.
- Für 3a selbst (`plan.md`): der Screen nach `final-training` mit der kleinen Bühne und dem
  Ausschnitt des Körpers – das Standbild der Nahsicht aus diesem Block ist dafür die Vorlage –,
  die Schreibweise eines Satzes nach Frage 20, K7 und K8.
- Aus diesem Block offen: Gewichte stehen noch mit Punkt («62.5 kg»); das gehört zu 3a.

## 7. Auf dem iPhone prüfen

Die Vorschau öffnen, die Einführung durchgehen, dann Einstellungen → «Prüfdaten laden».

1. **Die Farben am Körper auf Home:** Brust kräftig grün, Bizeps grün, Schultern amber, Rumpf und
   Unterarme in der Körperfarbe. Ist das Grün ein Grün und das Amber ein Amber, nicht ausgebleicht
   und nicht grell? Ist der Körper hell genug vor dem Violett?
2. **Der Schimmer:** ein weicher grüner Saum hinter dem Körper, dort wo eine steigende Gruppe an
   seinen Umriss reicht – von vorn an den Oberarmen (Bizeps), von der Seite an der Brust, von
   hinten am Trizeps. Zu stark, zu schwach, richtig? Flimmert oder springt er, wenn du den Körper
   drehst?
3. **«Hinten»** tippen: Rücken hellgrün, Trizeps helles Grün mit schwachem Schimmer, Beinbeuger
   blass, Waden hellgrün. **Unterscheidest du Trizeps (steigt) vom Rücken (hält)?** (Frage 7)
4. **Das Verblassen:** der Quadrizeps von vorn – nur noch ein Hauch Grün, und in «Alle 10» steht
   bei ihm +2,9 % und «verblasst».
5. **Die Bildrate:** den Körper drehen, werfen, mit zwei Fingern zoomen. Läuft es so flüssig wie
   vor diesem Block? Mit der Messanzeige (Einstellungen): 13 Zeichenaufrufe, wo etwas steigt, und
   die Bilder je Sekunde gegen deine rund 63 vom November.
6. **Der Umschalter** beim Tippen auf «Hinten»: die springende Marke (Frage 6).
7. **Die vier Kennzahlen auf Home:** gut lesbar, nichts über dem Körper, die Marken der Woche und
   der Streak erkennbar (voll, halb, leer)?
8. **Auf die Brust tippen** (am Körper oder in der Karte): Der Körper rückt hinauf und fährt
   heran, das Sheet steigt. Ruckelt etwas? Steht der Körper hinter der Uhr, und liest sich die
   Uhr?
9. **Das Sheet:** hochziehen, bis ans Ende scrollen, den Zeitraum wechseln (die Zahl oben bleibt
   dieselbe), eine Übung öffnen, mit Zurück Schritt für Schritt hinaus.
10. **«Alle 10»:** die Liste, die drei Reihenfolgen; eine Zeile öffnen – **steht sofort ein Bild
    des Körpers in Nahsicht da**, bevor der echte Körper erscheint, und an derselben Stelle?
11. **Rücken öffnen** (aus der Liste): Der Körper steht von hinten; im Sheet «Rudern Maschine»
    unter «ruht» (Frage 2).
12. **Waden und Rumpf öffnen:** «neu» mit dem Satz, was fehlt; «nicht trainiert» mit dem Datum
    und «Training starten».

Sag mir bei 1, 2, 3 und 5, was du gesehen hast.
