# WP4 – STOP 1a

Stand: 8. Dezember 2026. Block 1a nach `plan.md`: neue Hülle, eine Gestaltung, randlos. Grundlage
sind die Empfehlungen von STOP 0 mit den Ausnahmen des Nachtrags vom 8. Dezember
(`nachtrag-2026-12-08.md`), festgehalten als D205 bis D212 in `docs/decisions.md`.

Zwei Dinge vorweg:

- **Das Modell.** Diese Session lief auf Opus 5.5, nicht auf Fable 5.2, das der Auftrag nennt. In
  keinem Commit steht ein Modell.
- **Der Branch.** Die Dokumente von WP4 nennen `claude/momentum-wp4`. Diese Session arbeitet auf
  `claude/charming-goodall-d8qf92`, das auf `56ff114` aufsetzt, dem Stand von
  `claude/momentum-wp4`. Dort ist nichts gepusht (Frage 2).

## 1. Was gebaut ist

1. **Ein Satz Tokens statt zweier Welten** und die Bühne in den Farben des App-Icons, an den Pixeln
   gemessen; die Zustandsfarben unter den Namen des Vertrags; die Muskelfarben nach O5 (D206 bis
   D209).
2. **Home:** die Bühne mit «Momentum», den Einstellungen oben rechts, dem Körper und links
   Leistungstrend, Diese Woche und Stärkster; darunter die Karte «Muskelgruppen» mit «Alle 10» und
   ein schwebendes Dock mit «Pläne», «Training starten» und «Erfolge» (D210).
3. **Vier Orte mit Adresse:** Pläne, Erfolge, Einstellungen, Muskelgruppen. Die Reiterleiste ist
   weg; der Code von Heute, Verlauf, Rang und Bereiche liegt noch da, bis 1b ihn entfernt.
4. **Randlos:** Die Statusleiste ist `black-translucent`, jede Seite beginnt mit der violetten
   Bühne oder Kopfzeile, ein Band hält beim Scrollen Violett hinter der Uhr, und Home hat ein
   eigenes Standbild des Körpers (D211).
5. **Prüfungen und Vorschau:** `wp4-shell.mjs` mit 180 Prüfungen in vier Breiten,
   `verify-wp4.yml` bei jedem Push, die Vorschau mit eigener Datenbank `momentum-gym-preview-1a`
   und dem Satz «Dein Körper zeigt, wo du stehst.» (D212).

Unter `src/core` und `src/storage` ist nichts geändert (`git diff 56ff114 -- src/core src/storage`
ist leer). Home zeigt die Daten und Regeln von heute; Streak, Kennzahl und Zustände kommen mit
Block 2a und 2b.

## 2. Wo man es sieht

**Die Vorschau:** <https://hnd7k02.github.io/Momentum-preview/>. Der Build liegt im Repo
`Hnd7k02/Momentum-preview` auf dem Branch `claude/charming-goodall-d8qf92` (Commit `e18cbe8`,
gebaut aus `4733bd0`; die Commits danach ändern nur Prüfungen und Dokumente). **GitHub Pages
veröffentlicht dort nur `main`.** Bis du den Branch in `main` mergst (ein Vorspulen, `main` steht
auf dem Commit davor), zeigt die Adresse noch den Build von WP3 (Frage 3). Die Vorschau öffnet
ihre eigene Datenbank und beginnt deshalb leer, mit dem Onboarding von WP3; ein Backup lässt sich
in den Einstellungen einlesen.

**Die Bilder** liegen in [`bilder-1a/`](bilder-1a/), bei 320, 393 und 430 px, jeweils doppelt
aufgelöst:

| Bild | Was |
|---|---|
| `{breite}-home-empty` | Home vor dem ersten Training |
| `{breite}-home` und `-home-end` | Home mit Verlauf, oben und am Ende der Seite |
| `{breite}-home-sheet` | das Sheet einer Muskelgruppe über Home |
| `{breite}-plaene`, `-erfolge`, `-einstellungen`, `-muskelgruppen` | die vier Orte |
| `{breite}-workout` | ein Training mit seiner violetten Kopfzeile |
| `393-home-flat` | Home ohne WebGL: der flache Körper |
| `320-home-solid`, `430-home-solid` | Home mit «Transparenz reduzieren» |

![Home bei 393 px, mit Verlauf](bilder-1a/393-home.webp)
![Home bei 393 px, vor dem ersten Training](bilder-1a/393-home-empty.webp)

**Der Code:** Branch `claude/charming-goodall-d8qf92` in `Hnd7k02/Momentum-App`, die Commits ab
`f351464`.

## 3. Was geprüft ist und wie

| Was | Wie | Ergebnis |
|---|---|---|
| Typprüfung | `tsc -b` | endet mit 0 |
| Tests | `npm run test`, gelesen am Exit-Code | endet mit 0: 150 Testdateien, 2 übersprungen; 2499 Tests, 7 übersprungen. Bei STOP 0 waren es 2546: Die Tests der zwei Welten sind mit ihrem Gegenstand gegangen, die Kontrastprüfung ist neu gefasst, die von Home und den Adressen sind dazugekommen |
| Kontraste der Tokens | `contrast.test.ts`, neu gefasst | jede Paarung auf ihrem Grund, die Bühne an jedem Stopp ihres Verlaufs, das Vollton-Glas mit weisser Schrift (5,16:1), das Dock über dem dunkelsten Stopp |
| Regeln der Gestaltung | `designRules.test.ts` | kein Farbwert ausserhalb `tokens.css`, kein `backdrop-filter`, kein `data-world` ausser im alten Onboarding |
| Die Hülle im Browser | `wp4-shell.mjs` in Chromium bei 320, 360, 393 und 430 px, gegen den Build, wie Pages ihn ausliefert | 180 von 180. Je Breite und Ort: nicht breiter als der Screen, nichts seitlich abgeschnitten, jede Bedienfläche 44 px, jede Schrift an ihren Pixeln über die ganze Seite. Dazu: nichts unter dem Dock, die Zwei-Tap-Tabelle aus Vertrag §15 Tap für Tap, die alten Adressen führen nach Home, «Transparenz reduzieren», der Körper ohne WebGL, «Training starten» mit zurückgehaltenem Modell |
| Kontrast an den Pixeln | dieselbe Prüfung | kleine Schrift überall ab 4,5:1; der tiefste Wert auf den Orten 4,74 (Muskelgruppen), auf Home vor dem ersten Training 4,79. Der tiefste Wert auf Home mit Verlauf, 4,25 bis 4,33, ist der Leistungstrend in Mint bei 40 px: grosse Schrift, Schwelle 3:1 |
| Onboarding und Probe | `onboarding-7e.mjs` gegen den Vorschau-Build | 120 von 120: endet auf Home, die Probe aus den Einstellungen schreibt nichts |
| Körper | `body.mjs` gegen den Dev-Server | 97 von 97 |
| Alle drei zusammen | `ONLY=wp4-shell,onboarding-7e,body npm run verify`, wie der Workflow sie ausführt | endet mit 0 |
| Die Vorschau selbst | Playwright gegen das Repo `Momentum-preview`, ausgeliefert wie Pages | öffnet nur `momentum-gym-preview-1a` (Schema 5), Onboarding bis Home, «Einführung ansehen» in den Einstellungen, «Training starten» öffnet ein Training; kein Fehler auf der Seite, keine fehlende Datei |
| Workflow | `verify-wp4.yml` bei jedem Push auf den Branch: Typprüfung, Tests, Build, die drei Suites | der erste Lauf, auf `b709c87`, ist grün (GitHub Actions, Lauf `48166514177`): Typprüfung, 150 Testdateien, Onboarding 120 von 120, Hülle 180 von 180, Körper 97 von 97 |

**Nur im Session-Browser geprüft, nicht auf einem iPhone:**

- **Die Kamera-Insel und den Home-Balken gibt es dort nicht.** In Chromium ist
  `env(safe-area-inset-*)` null. Die Bühne hinter der Insel habe ich nur nachgestellt, mit
  `--safe-top` auf 59 px, und angeschaut, nicht gemessen. Den Abstand des Docks zum Home-Balken
  habe ich nicht gesehen.
- **`black-translucent` wirkt nur in einer App auf dem Home-Bildschirm von iOS.** Die weisse Uhr
  gibt es im Session-Browser nicht; ihr Kontrast ist aus den Farbwerten gerechnet (weiss auf
  `#6858e5`: 5,10:1), nicht gemessen.
- **Die Schrift.** Unter Linux gibt es SF nicht; die Prüfungen setzen Inter an ihre Stelle.
  Breiten und Zeilenumbrüche können auf dem iPhone anders fallen.
- **Nur Chromium, kein WebKit.** «Transparenz reduzieren» ist in Chromium nachgestellt, nicht die
  Einstellung von iOS. Drehen und Zoomen sind mit nachgestellten Berührungen geprüft
  (`body.mjs`), nicht mit dem Finger; die Bildrate nicht.
- **Ob die installierte Vorschau den neuen Stil ohne neues Hinzufügen übernimmt**, lässt sich nur
  auf deinem iPhone sehen.

**Nicht gelaufen:** die Browser-Suites von WP3. Von den 29 Suites in `run-all.mjs` laufen in 1a
drei (`wp4-shell`, `onboarding-7e`, `body`). Die übrigen habe ich nicht laufen lassen: Nach dem
Lesen erreichen fast alle ihren Screen über die Reiter oder eine alte Adresse und scheitern am
ersten Schritt. `npm run verify` ohne Auswahl ist deshalb rot, bis 1b jede Suite neu baut oder mit
ihrem Gegenstand entfernt (`inventar.md`, Teil 3). Das steht auch in `scripts/verify/README.md`.

## 4. Abweichungen

1. **Drei Werte der Bühne weichen vom Nachtrag ab**, jeder nach seiner Regel 3 (messen; den Grund
   vertiefen, nie die Schrift verkleinern) (D209):
   - Der erste Stopp ist `#6858e5` statt `#7262ea`. Auf dem Entwurf liest kleine Schrift in Weiss
     zu 92 % 4,08:1, auf `#6858e5` 4,60.
   - Der helle Hauch oben links bleibt im Band der Statusleiste. In der Grösse des Entwurfs lag er
     unter dem Titel; dort steht nach Regel 1 nur Schrift auf genug dunklem Grund.
   - Der Dunst unten links hat 0,2 statt 0,34. Der Umschalter Vorne, Seite, Hinten steht darin;
     «Seite» las bei 430 px 4,33:1, jetzt 4,89.
2. **Das Vollton-Glas ist `#675dd2`.** Der Vertrag nennt es für «Transparenz reduzieren», ohne
   Wert. Es ist die Mitte des Glases über dem dritten Stopp: weisse Schrift 5,16:1; über dem zweiten
   wären es 3,99. Schrift auf dem Glas hält nur über dem dunkleren Teil des Verlaufs. Für Block 3:
   «Beenden» auf der Bühne des Trainings muss dort gemessen werden, wo es steht.
3. **Die Kopfzeile ist violett, nicht dunkel.** Der Plan nennt für Training, Übungsdetail und das
   alte Onboarding «eine dunkle Kopfzeile». Seit dem Nachtrag ist die Bühne violett; die weisse Uhr
   liest darauf 5,10:1. Training, Übungsdetail und Plan-Editor tragen die violette Kopfzeile, das
   alte Onboarding ein violettes Band hinter der Statusleiste.
4. **Keine Prüfung der Schrift ohne Netz** (Plan, Schritt 8) und kein DM Sans im STOP: Frage 8 ist
   mit der Systemschrift beantwortet, es wird keine Schrift geladen.
5. **Home zeigt drei Kennzahlen statt vier.** Der Streak kommt mit Block 2a (Plan); bis dahin
   steht er nicht da, auch nicht als Platzhalter.
6. **Mind und Laufen sind nicht mehr erreichbar.** Ihre Fragen und das Wochenziel von Laufen bietet
   keine Einstellung mehr an; beide gehen mit WP4 (Konzept §2). Ihre Daten bleiben, bis 1b den
   Datenweg baut.
7. **Das Icon der Vorschau ist neu.** Die Vorschau trägt das Icon, wie es in der App ist (D203);
   die Vorschau von WP3 trug das von D198. Das ist keine Änderung von 1a, aber ein anderes Bild auf
   deinem Home-Bildschirm, sobald du die Vorschau neu hinzufügst.
8. **Ein Plan hat noch keine Adresse** (Annahme A16). Der Plan-Editor kommt unverändert aus WP3 und
   hat keinen Eintrag im Verlauf: Die Zurück-Geste darin führt aus Pläne nach Home, und ein neuer
   Plan, der noch nicht gesichert ist, geht verloren. In WP3 war es aus dem Hub ebenso (Frage 4).

## 5. Fragen

Antworte mit den Nummern. «Alle Empfehlungen» genügt, wo du einverstanden bist.

1. **Die Werte der Bühne.** `#6858e5` als erster Stopp, der Hauch im Band der Statusleiste, der
   Dunst bei 0,2 und das Vollton-Glas `#675dd2` (Abweichungen 1 und 2). Empfehlung: so lassen.
   Wirkt das Violett oben auf dem iPhone zu dunkel, sag es; heller geht nur mit weniger kleiner
   Schrift oben auf der Bühne.
2. **Der Branch.** Darf ich `claude/momentum-wp4` auf den Stand dieses Branchs vorspulen? Es ist
   ein Vorspulen ab `56ff114`, nichts geht verloren, und die Dokumente stimmen dann wieder.
   Empfehlung: ja. Sonst beginnt 1b auf `claude/charming-goodall-d8qf92`.
3. **Die Vorschau auf `main`.** Pages veröffentlicht `Momentum-preview` nur aus `main`, und ich
   pushe nur auf den Branch der Session. Darf eine Session von WP4 den Vorschau-Build direkt auf
   `main` von `Momentum-preview` pushen? Empfehlung: ja, nur dort. Das Repo hält nur Builds und
   wird nach der Prüfung gelöscht. Für diesen STOP: Merge `claude/charming-goodall-d8qf92` in
   `main`.
4. **Die Zurück-Geste im Plan-Editor** (Abweichung 8). Empfehlung: Der Plan bekommt seine Adresse
   in Block 4, mit dem neuen Pläne-Screen (A16); bis dahin bleibt es wie in WP3. Willst du es
   früher, kann 1b dem Editor einen Eintrag im Verlauf geben, wie ihn ein Sheet hat.
5. **«Training fortsetzen» nach «Fertig».** Das Dock sagt «Training fortsetzen», sobald der Tag
   eine Session hat, auch nach «Fertig». Das stimmt mit dem, was der Tipp heute tut: Ein Tag hat
   eine Session, und der Tipp öffnet sie wieder (D137). Das Konzept sagt «Training fortsetzen» nur
   für ein laufendes Training. Empfehlung: so bis Block 3a; der baut das Training neu und
   entscheidet dort, ob nach «Fertig» wieder «Training starten» steht.

## 6. Was der nächste Block braucht

Der nächste Block ist **1b: Rückbau, Datenweg, Onboarding** (`plan.md`).

- **Deine Antworten** auf die Fragen oben, vor allem 2 und 3, und was das iPhone zeigt (unten).
  Die Antworten auf O6 und die Fragen 12 und 13 hat 1b aus STOP 0 und dem Nachtrag (D205): eine
  eigene Datenbank, alte Backups abgelehnt, die App ohne Pläne. Das Onboarding ist Variante A des
  Nachtrags (§3), mit Glas und Weichzeichner als benannter Ausnahme.
- **Den ganzen Verlauf des Repos.** Auch dieser Klon war flach (80 Commits); die Prüfung des
  Updates braucht `e30becd`, den Stand, der live ist (`plan.md`, Abschnitt 4).
- **Das Repo `Hnd7k02/Momentum-preview` in der Session**, wie in 1a.
- **Eine frische Session** auf dem Branch aus Frage 2, mit der ersten Nachricht: «Lies
  `docs/wp4/prompts/prompt-wp4-gym-rework.md`, `docs/wp4/plan.md` und
  `docs/wp4/stop-berichte/stop-1a.md` und führe Block 1b aus.» Darunter deine Antworten.

## 7. Auf dem iPhone prüfen

Wenn die Vorschau auf `main` ist (Frage 3):

1. **Zuerst ohne neues Hinzufügen:** Öffne die Vorschau, die schon auf deinem Home-Bildschirm
   liegt. Reicht das Violett bis hinter die Insel, oder steht oben ein heller oder schwarzer
   Balken? Das sagt, ob eine installierte App den neuen Stil der Statusleiste ohne neues
   Hinzufügen übernimmt. Für die installierte Live-App lässt sich das erst nach dem Go-live prüfen.
2. **Die Bühne hinter der Insel:** auf Home und auf jedem Ort, auch beim Scrollen. Hinter der Uhr
   steht immer Violett, nie der helle Grund.
3. **Die Schrift der Statusleiste:** Uhr, Empfang und Akku weiss und gut lesbar auf dem Violett.
4. **Das Dock über dem Home-Balken:** Es schwebt frei darüber, nichts davon liegt unter dem
   Balken, und am Ende der Seite liegt keine Zeile verdeckt darunter.
5. Dann die Vorschau entfernen, neu hinzufügen, 2 bis 4 noch einmal ansehen. Sag mir bei 1, was du
   gesehen hast.
