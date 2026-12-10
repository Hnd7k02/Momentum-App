# WP4 – Plan der Blöcke 1 bis 6

Stand: 7. Dezember 2026, Block 0. Ein Vorschlag: Er bestätigt die Blöcke des Auftrags
(`prompts/prompt-wp4-gym-rework.md`, Abschnitt 5) und korrigiert sie dort, wo das Inventar
([`inventar.md`](inventar.md)) es verlangt. Dario nimmt ihn mit Frage 27 an oder ändert ihn.

## 1. Was das Inventar am Plan ändert

| Befund | Folge für den Plan |
|---|---|
| Der Rückbau ist gross: Im Kern ohne Gym fallen 30 von 47 Dateien (62 % der Zeilen, nur ganz gelöschte Dateien gezählt), in der Hülle und den übrigen Screens 33 von 80, in der Speicherung 19 von 38. Von den 44 Browser-Suites verlieren 17 ihren Gegenstand, 23 werden neu geschrieben, und 40 richten ihr Gerät über das Onboarding von heute ein. Und er hat eine Reihenfolge: Die neuen Wirte (Home, Pläne, Einstellungen) müssen stehen, bevor die alten Screens fallen. | **Block 1 wird zwei Sessions:** zuerst die neue Hülle, dann der Rückbau. |
| Der Datenweg (O6) hat im Auftrag keinen Block. Mit der Empfehlung (eigene Datenbank) beginnt die Live-App mit einer Kennzahl und einem Nachtrag-Fenster ab dem ersten Tag. Käme er später, müsste jeder Block dazwischen die alten Ären tragen. | **Der Datenweg kommt in Block 1b**, mit dem Rückbau der Speicherung. |
| Was die neue Datenbank von Anfang an trägt, entsteht in drei Blöcken: die Datenbank selbst in 1b, K1 und die Verteilung auf dem Satz (K2) in 2a, das Fenster von sieben Tagen (K11) in 5. Bis zum Go-live gibt es nur Daten der Vorschau. | **Die Vorschau wechselt ihre Datenbank in 1a, 1b, 2a und 5** (Abschnitt 2, «Die Datenbanken der Vorschau»). So kennt der Code nie eine Zwischenära, und die Live-App beginnt nach dem Go-live mit allem ab dem ersten Tag. |
| Das Onboarding von heute hat sieben Schritte, wählt Bereiche und schreibt Mind-Fragen. Ohne Mind kann es nicht bleiben, bis Block 5 es ersetzt. | **Das Onboarding in drei Schritten kommt in Block 1b**, als Schritt 7 des Rückbaus. Sein Einheit-Schritt setzt die Einstellung, die es heute schon gibt. |
| Home zeigt in Block 2 «die vier Kennzahlen», darunter die Streak. Die Regeln der Streak (K4) stehen im Auftrag erst in Block 5. | **Der Kern von K4 kommt in Block 2a.** Block 5 behält den Screen «Erfolge» und die Meilensteine. |
| K1, K2 und K3 sind je für sich gross (K2: 134 Einträge brauchen eine Verteilung, und der Satz muss sie als Tatsache tragen; K3: die neue Regel, das Verblassen und ein Leser der Pause fehlen; die Stelle, die einen Zustand macht, und die fünf Zustände bestehen und werden umgebaut). Dazu kommen Körperfarben, Schimmer, Home und Muskel-Detail. | **Block 2 wird zwei Sessions:** zuerst der Kern mit Tests und Prüfdaten, dann die Oberfläche. |
| Der Trainings-Screen zeigt heute alle Übungen untereinander und speichert beim Verlassen eines Felds. Der Entwurf zeigt eine Übung und bestätigt mit einem Tap. Dazu kommen der Zeit-Typ (neu in Katalog, Satz, Eingabe, Kennzahl), die Einheit pro Übung, Rekord, Rückfrage und Abschluss. | **Block 3 wird zwei Sessions:** zuerst der Screen und die Eingabe, dann Rekord, Rückfrage und Abschluss. |
| Das Training ist ein Overlay ohne eigenen Eintrag in der History; solange es offen ist, wird der Screen darunter ausgehängt. Ab 1a ist das Home mit dem 3D-Körper, der dann bei jedem Training abgebaut und neu aufgebaut würde. | Block 3a legt das Training über Home, ohne Home auszuhängen. |
| Kein Prüfprofil zeigt die Zustände nach K3, das Verblassen, eine Pause, die der Körper liest, oder eine Streak mit gehaltenen Wochen. | Block 2a baut ein Prüfprofil für K3 und K4; Block 5 ergänzt es um Meilensteine. |
| `verify-wp3.yml` läuft automatisch nur für den Branch von WP3, sonst von Hand. Von seinen 44 Suites verlieren 17 ihren Gegenstand, 23 werden neu geschrieben, 4 bleiben. | Ab Block 1a gibt es `verify-wp4.yml` für `claude/momentum-wp4`; jeder Block hängt seine Prüfungen an (Inventar, Teil 3). |
| Die Einheit pro Übung, den Rekord über die ganze Zeit und «zuletzt genutzt» gibt es heute nirgends; sie brauchen je einen eigenen kleinen Baustein. | In den Blöcken unten benannt. |

Nach jeder Session steht ein STOP mit Bericht. Die STOPs in der Mitte eines Blocks (1a, 2a, 3a)
sind kurz: ein Stand und, wo es eine neue Oberfläche gibt, eine Vorschau (2a hat keine). «Weiter»
genügt, wenn keine Frage offen ist.

## 2. Die Blöcke

### Die Datenbanken der Vorschau

Die Vorschau eines Blocks, der ändert, was die Datenbank von Anfang an trägt, öffnet eine eigene
Datenbank: in 1a `momentum-gym-preview-1a` (noch Schema 5, damit sie die Daten der WP3-Vorschau in
`momentum-preview` nicht berührt), in 1b `momentum-gym-preview-1b` (die neue Datenbank, Schema 6),
in 2a `momentum-gym-preview-2a` (K1, und jeder Satz trägt seine Verteilung; nur in den Prüfungen,
2a hat keine Vorschau veröffentlicht), in 2b `momentum-gym-preview-2b` (die veröffentlichte Vorschau
zu K1 bis K4, auf Darios Auftrag mit eigenem Namen, D229), in 3a `momentum-gym-preview-3a` (jeder
Satz mit Last trägt seine Einheit, ein Satz auf Zeit seine Sekunden, D231, D232), in 5
`momentum-gym-preview-nacht` (das Fenster von sieben Tagen ab dem ersten Tag; der Name ist der aus
Darios Auftrag zum Nachtlauf vom 9. Dezember 2026, D240), im Release-Kandidaten von Block 6
`momentum-gym-preview-rc` (ein freies Training trägt seine Reihenfolge an der Session, D245; die
Einstellungen halten fest, wann zuletzt gesichert wurde, D246; der Name ist der aus Darios Auftrag
vom 10. Dezember 2026) und danach `momentum-gym-preview-rc2` (ein Tag kann mehr als ein Training
halten, D250 – auf Darios Auftrag vom selben Tag eine neue Datenbank statt einer Migration). Eine
ältere Datenbank der Vorschau bleibt
auf dem Gerät liegen und wird nicht mehr geöffnet. Die Live-App öffnet `momentum-gym` erst nach
dem Go-live, mit K1, K2 und sieben Tagen ab dem ersten Tag (Vorschlag).

### Block 1a – Neue Hülle, eine Gestaltung, randlos

Voraussetzung: STOP 0 abgenommen (die Antworten auf die Fragen, mindestens 5, 6, 8, 19, 24, 27
und 28).

1. Die Entscheide von STOP 0 als D205 und folgende in `docs/decisions.md`; `vertrag.md` vom
   Vorschlag zum Vertrag.
2. Die Tokens des Vertrags (§2 bis §4) kommen dazu: ein Satz statt zweier Welten, die Bühne, die
   Zustandsfarben unter ihrem neuen Namen. Was Körper, Zeilen und Muskel-Sheet noch lesen (die
   Status-, Daten- und Körpertöne aus Vertrag §2.6), bleibt bis 2b. Die Schrift nach O8.
   `contrast.test.ts` und `designRules.test.ts` dafür neu gefasst.
3. Die Hülle: Home mit Bühne und Dock, Einstellungen oben rechts, die Orte Pläne, Erfolge,
   Muskelgruppen. Home zeigt den Körper und die Zeilen mit den Daten und Regeln von heute.
4. Die bestehenden Bausteine ziehen um, ohne dass sich ihr Verhalten ändert: der Start eines
   Trainings ins Dock, die Trainingspläne nach «Pläne», Wochenziel, Pause, Einheit, Backup, Sprache,
   Messanzeige, Credits und, in der Vorschau, «Einführung ansehen» in die Einstellungen. «Erfolge»
   ist ein leerer Zustand.
5. Randlos (K13): Statusleiste über der Bühne, die Bühne bis hinter die Kamera-Insel, das Dock
   schwebend. Das neue Standbild des Körpers für die Bühne von Home. Ein Screen, der seine neue
   Gestalt erst später bekommt (Training, Übungsdetail, das alte Onboarding), trägt bis dahin oben
   eine dunkle Kopfzeile, damit die weisse Uhr lesbar bleibt.
6. Die Reiter Heute, Verlauf, Rang und Bereiche sind aus der Oberfläche verschwunden. Ihr Code
   liegt noch da.
7. Die Vorschau öffnet `momentum-gym-preview-1a`. Der Satz unter dem Namen der App in `index.html`
   und im Manifest nach Frage 29.
8. `verify-wp4.yml` mit Typprüfung, Tests, Build und den Browser-Prüfungen der neuen Hülle
   (Breiten, Kontrast an den Pixeln, Tippflächen, die Zwei-Tap-Tabelle, nichts unter dem Dock,
   der Körper ohne WebGL, «Training starten» tippbar, bevor das Modell geladen ist, die Schrift
   ohne Netz).
9. `CLAUDE.md` nachgeführt für das, was 1a ändert: die zwei Welten, die Reiterleiste, der Verweis
   auf den Vertrag von WP3.

**STOP 1a.** Vorschau-Build, Bilder bei 320, 393 und 430. Dario prüft auf dem iPhone: die Bühne
hinter der Insel, die Schrift der Statusleiste, das Dock über dem Home-Balken, DM Sans in Safari
(wenn O8 ja), und, wenn die Vorschau auf seinem Home-Bildschirm liegt, ob sie den neuen Stil ohne
neues Hinzufügen übernimmt. Für die installierte Live-App lässt sich das erst nach dem Go-live
prüfen.

### Block 1b – Rückbau, Datenweg, Onboarding

1. Der Rückbau in den Schritten des Inventars (Teil 2): die Oberfläche (Schritte 1 bis 6); das
   Onboarding in drei Schritten nach Mockup 10, Willkommen, Wochenziel, Einheit, nichts
   vorausgewählt (Schritt 7); die Dienste der Speicherung, Check-in und Konfiguration (8 bis 10);
   der Kern der Wertung, dann Mind im Kern (11, 12); der Datenweg (13); Fixtures, Verwaistes und
   zuletzt die Texte (14 bis 16). Nach jedem Schritt ist `tsc -b` grün und `npm run test` endet
   mit 0.
2. Der Datenweg nach der Antwort auf O6 ([`datenweg.md`](datenweg.md)): die neue Datenbank, das
   Schema, das Backup-Format, die Zeile «Daten der früheren Version sichern», was ein altes Backup
   beim Import bewirkt. Die Vorschau erkennt sich an einer eigenen Angabe des Builds statt am Namen
   der Datenbank (`preview.ts`) und öffnet `momentum-gym-preview-1b`. Ihr erster Snapshot trägt,
   was es in 1b gibt: das Wochenziel, die Kennzahl und das Fenster von heute.
3. Die Prüfungen, die ihren Gegenstand verloren haben, fallen mit ihm; was an ihre Stelle tritt,
   steht im Inventar, Teil 3. Die Golden-Dateien und Fixtures ohne Test fallen mit. Die Prüfung des
   Updates (`update-in-place`) baut den Stand, der heute live ist (unten, Abschnitt 4).
4. `CLAUDE.md` und `HANDOVER.md` nachgeführt für alles, was 1b entfernt: Boss und Rang, Bereiche,
   Mind, Laufen und Food, Heute und Gestern, Hub und Absicht (D200), das Onboarding mit seinen
   Ausnahmen (D190 bis D193), Abklingen und Abstinenz («An absence is charged for once»), die
   Migrationen, und die Messung `replayPerformance.test.ts`, die `CLAUDE.md` in der
   Architekturregel nennt: Sie fällt mit `bossService`; die neue misst Block 2a.

**STOP 1.** Vorschau-Build mit der neuen Datenbank, Liste des Entfernten mit Zahlen, Stand der
Tests. Dario prüft: frische Installation, Onboarding, ein Training erfassen wie bisher.

### Block 2a – Kern: Kennzahl, Verteilung, Zustand, Streak

Nur Kern und Tests, keine neue Oberfläche.

1. **K1:** Übungswert als Mittel der Arbeitssätze, höchstens die drei besten. Der Rekord einer
   Übung über die ganze Zeit. Mit eigener Datenbank ist K1 keine neue Ära in `scoring.gymMetric`,
   wie der Auftrag sagt (Abschnitt 3 und Block 2), sondern die Kennzahl der neuen Datenbank ab
   ihrem ersten Tag. Der Snapshot nennt sie mit einem eigenen Merkmal, damit eine spätere Änderung
   eine Ära sein kann (Inventar, Teil 4). Beantwortet Dario O6 anders, wird K1 eine Ära, wie der
   Auftrag es will.
2. **K2:** die Verteilung je Übung im Katalog, Summe 100, Schwelle 20; der Satz trägt die
   Verteilung, unter der er erfasst wurde, als Tatsache. Was «zur Gruppe gehören» heisst, nach
   Frage 17. Die Regel für eigene Übungen nach O4.
3. **K3:** Trend, Wert der Gruppe, die fünf Zustände, das Band, das Verblassen zwischen Tag 10 und
   21, die Pause, die alles einfriert, nach den Antworten auf O2 und O9. An einer Stelle.
4. **K4:** gehalten, voll, Streak, volle Wochen, die Woche mit Pause. Eine Woche nimmt ihr Ziel
   vom Snapshot ihres Montags (D127).
5. Ein Prüfprofil, das alle fünf Zustände, das Verblassen, eine Pause und eine Streak mit
   gehaltenen und vollen Wochen zeigt. Die neuen Golden-Dateien dazu.
6. Die Messung, was das Laden und Ableiten der Gym-Daten kosten darf, an Stelle von
   `replayPerformance.test.ts`.
7. Aufgeräumt: die Felder `comparisons` und `recent` der Gym-Geschichte, die kein Screen liest.
8. Die Vorschau öffnet `momentum-gym-preview-2a`.

**STOP 2a.** Kein Vorschau-Build, kein Gerätetest. Der Bericht legt die Stichprobe von zwanzig
Übungen mit ihrer Verteilung vor und zeigt die Zahlen des Prüfprofils als Tabelle.

### Block 2b – Oberfläche: Körper, Home, Muskel-Detail

1. Der Körper trägt die Zustandsfarben des Vertrags (§7, §8), die Farbstärke nach O11. Zuerst die
   Messung: was Schimmer und Lichtfleck in der Szene kosten, und ob das Licht für die dunklere
   Bühne nachgestellt werden muss.
2. Die Muskelfarben in Punkt, Sparkline, Chart, Balken. Die Tokens aus Vertrag §2.6, die bis hier
   Körper, Zeilen und Muskel-Sheet lasen, fallen mit ihren Nachfolgern.
3. Home fertig nach `final-home`: die vier Kennzahlen, der Umschalter, die Karte «Muskelgruppen»,
   der leere Zustand. «Diese Woche» liest das Ziel der Woche, nicht das von heute.
4. Muskel-Detail fertig nach `final-muskel`, mit dem Standbild der Nahsicht; «Alle Muskelgruppen»
   nach Mockup 08.
5. Die Prüfung im Browser: Körper, Zeile, Muskel-Detail und Home zeigen für jede Gruppe dieselbe
   Zahl und denselben Zustand.

**STOP 2.** Vorschau-Build mit dem Prüfprofil. Dario prüft auf dem iPhone die Farben am Körper,
den Schimmer und die Bildrate.

### Block 3a – Trainings-Screen und Eingabe

1. Der Screen nach `final-training`: kleine Bühne mit Verteilungsbalken und Ausschnitt (mit seinem
   Standbild), eine Übung, Satzzeilen in den drei Zuständen, «Als Nächstes» (noch ohne Ziehen). Das
   Training liegt über Home, ohne Home auszuhängen; Zurück schliesst es wie eine Schicht (D185),
   und der Körper darunter bleibt gehalten.
2. Vorausgefüllte Werte, ein Tap bestätigt. Die Speicherlogik von heute (Schreibschlange,
   Entwürfe, «Rückgängig») bleibt darunter. Die Schreibweise eines Satzes nach Frage 20.
3. **K8:** die drei Übungstypen; die Liste der Übungen, die zu Zeitübungen werden.
4. **K7:** kg und lb am Satz, je Übung gemerkt; ein in lb eingegebener Wert erscheint unverändert.
5. Laufendes Training: bleibt offen, Home zeigt «Training fortsetzen».

**STOP 3a.** Vorschau-Build. Kurz: Dario erfasst drei Sätze je Typ.

### Block 3b – Rekord, Rückfrage, Abschluss

1. Rekord live mit dem Effekt aus `design.md`, Abschnitt 7.
2. Die Plausibilitätsfrage nach O3.
3. Der Abschluss-Screen nach Mockup 07; ein freies Training als Plan speichern (mit der Grenze aus
   O7).
4. Ein gespeichertes Training erscheint sofort in Chart und Körper.

**STOP 3.** Vorschau-Build. Dario erfasst ein ganzes Training auf dem iPhone, einhändig.

### Block 4 – Pläne, Katalog, Suche

Wie im Auftrag:

1. Pläne-Screen und Plan-Editor nach den Mockups 03 und 04; die Planwahl nach Mockup 02.
2. Sortieren per Ziehen, im Editor und im laufenden Training; Löschen per Wischen mit
   «Rückgängig»; beides auch ohne Geste (Vertrag §13).
3. Suche mit Filtern für Muskel und Gerät, zuletzt genutzte zuerst, mehrere auf einmal hinzufügen
   (Frage 30); die Wörter aus Festlegung 1e («Schulterdrücken Langhantel»). Die Prüfung im Browser
   für den Fokus im Suchfeld bleibt.
4. Eigene Übung nach O4.
5. Was im Katalog fehlt (Muscle-Up für K5).
6. Keine Vorlage-Pläne. Die Obergrenze der Pläne nach O7.

**STOP 4.** Vorschau-Build. Dario legt einen Plan mit sechs Übungen an und stoppt die Zeit.

### Block 5 – Meilensteine, Erfolge, Pause, Nachtragen, Einstellungen

1. **K5:** Meilensteine nach der abgenommenen Liste (O1), abgeleitet aus den Sätzen.
2. Der Screen «Erfolge» nach Mockup 06.
3. **K10:** Pause als Schalter, nach der Antwort auf O10.
4. **K11:** Nachtragen bis sieben Tage, nach Mockup 12 und Frage 18. Die Vorschau öffnet
   `momentum-gym-preview-5`.
5. Einstellungen nach Mockup 09, mit Körpergewicht, «Daten der früheren Version sichern» (nur mit
   alter Datenbank) und «Daten dieser App löschen» (Frage 14).
6. Das Prüfprofil um erreichte und offene Meilensteine ergänzt.

Onboarding (jetzt 1b) und der Kern der Streak (jetzt 2a) sind nicht mehr hier.

**STOP 5.** Vorschau-Build mit dem Prüfprofil.

### Block 6 – Härtung und Release-Kandidat

Wie im Auftrag. Dazu:

- die Probe des Updates im Browser der Session: Der Stand, der heute live ist, wird gebaut, mit
  Daten gefüllt und auf den Kandidaten aktualisiert; die alte Datenbank ist danach, was sie war,
  und die neue App öffnet das Onboarding. Auf dem iPhone geht die Probe erst nach dem Go-live: Die
  Vorschau hat keinen Service Worker.
- `docs/device-tests.md` (Auftrag, Block 6), darunter die Liste «Auf dem Gerät bleibt zu prüfen»
  aus dem Anhang des Vertrags.

**STOP 6.** Nichts wird zusammengeführt. Den Merge und das Go-live ordnet Dario an, und nur er.

## 3. Übersicht

| Session | Inhalt | K | Was Dario am STOP tut |
|---|---|---|---|
| 1a | Hülle, Gestaltung, randlos | K12, K13 | iPhone: Rand, Insel, Dock |
| 1b | Rückbau, Datenweg, Onboarding | K14 | frische Installation |
| 2a | Kern: Kennzahl, Verteilung, Zustand, Streak | K1, K2, K3, K4 | Stichprobe der Verteilungen lesen |
| 2b | Körper, Home, Muskel-Detail | K3 | iPhone: Farben, Schimmer |
| 3a | Trainings-Screen, Typen, kg und lb | K6, K7, K8 | drei Sätze je Typ |
| 3b | Rekord, Rückfrage, Abschluss | K6 | ein ganzes Training, einhändig |
| 4 | Pläne, Katalog, Suche | K9 | ein Plan mit sechs Übungen, Zeit stoppen |
| 5 | Meilensteine, Erfolge, Pause, Nachtragen, Einstellungen | K5, K10, K11 | Prüfprofil ansehen |
| 6 | Härtung, Release-Kandidat | alle | Liste auf dem iPhone |

Neun Sessions statt sechs. Die Reihenfolge der Inhalte bleibt die des Auftrags, bis auf fünf
Vorzüge und eine Abweichung. Vorgezogen sind der Datenweg und das Onboarding (1b), der Kern der
Streak (2a), der Workflow der Prüfungen (`verify-wp4.yml` ab 1a statt in Block 6) und das Löschen
der Daten dieser App (Block 5 statt «Zurücksetzen» in Block 6, Frage 14). Die Abweichung: Mit
eigener Datenbank ist K1 keine Ära, sondern die erste Kennzahl der neuen Datenbank (2a).

## 4. Was jede Session braucht

| Session | Braucht |
|---|---|
| alle | `docs/wp4/vertrag.md` und den STOP-Bericht davor (im Repo unter `docs/wp4/stop-berichte/`); das Repo `Hnd7k02/Momentum-preview` in der Session, für den Vorschau-Build (es besteht und muss angehängt werden) |
| 1a | Darios Antworten auf STOP 0, mindestens auf die Fragen 5, 6, 8, 19, 24, 27 und 28; die Antwort auf Frage 29 |
| 1b | die Antworten auf O6 und die Fragen 12 und 13; den ganzen Verlauf des Repos statt des flachen Klons, damit die Prüfung des Updates den Stand bauen kann, der live ist (`LIVE_COMMIT` in `run-all.mjs` zeigt heute auf `e30becd`, den Stand vor WP3, und der fehlt im Klon) |
| 2a | die Antworten auf O2, O4, O9 und Frage 17 |
| 2b | die Antwort auf O11. Modell und Messwerte des iPhones stehen in `HANDOVER.md` (15 Pro, iOS 26.3.1); Dario sagt nur, ob sich die iOS-Version geändert hat. |
| 3a | die Antworten auf die Fragen 15, 16 und 20 |
| 3b | die Antworten auf O3 und O7 |
| 4 | die Antworten auf O4, O7 und Frage 30 |
| 5 | die Antworten auf O1 und O10 und auf die Fragen 14 und 18 |
| 6 | den ganzen Verlauf des Repos, wie 1b |

## 5. Was der Plan nicht ändert

- Nicht in WP4: Frauen-3D-Modell, Social, Ernährung, Coach, Pausen-Timer, Begleitfiguren, Haptik.
- Eine Session, ein STOP. Kein Merge, kein Pull Request, kein Push auf den Default-Branch.
- Die Architekturregeln aus `CLAUDE.md`: gespeichert wird, was geschah; alles andere wird jedes Mal
  abgeleitet. Streak, Meilensteine, Rekorde und Zustände sind abgeleitet und stehen in keinem
  Store.
