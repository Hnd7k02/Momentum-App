# WP4 – Design

Stand: 7. Dezember 2026. Von Dario freigegeben: die Richtung «Final» (Basis D1) mit den drei Screens Home, Training und Muskel-Detail. Die übrigen Screens sind beschrieben, aber noch nicht gezeichnet (Abschnitt 8).

Die Bilder liegen in [`design/`](design/):

| Screen | Bild | HTML |
|---|---|---|
| Home | [`final-home.png`](design/final-home.png) | [`final-home.html`](design/final-home.html) |
| Training | [`final-training.png`](design/final-training.png) | [`final-training.html`](design/final-training.html) |
| Muskel-Detail | [`final-muskel.png`](design/final-muskel.png) | [`final-muskel.html`](design/final-muskel.html) |

Die HTML-Dateien sind Entwürfe mit festen Massen bei 393 × 852. Sie sind Vorlage für Aufbau, Abstände und Farben, kein Code zum Übernehmen.

## 1. Leitbild

Heller, ruhiger Grund. Darüber eine dunkle Bühne, auf der der 3D-Körper steht. Zahlen wie in einem Finanzprodukt, Bedienung weich und rund. Farbe kommt aus drei Quellen, die sich nie mischen (Abschnitt 2).

Leitsatz bleibt: «Sophisticated, not spectacular». Aber nicht langweilig. Die Muskelfarben, der violette Schimmer der Bühne und der leuchtende Körper sind bewusst gesetzt, damit die App lebt.

Was Dario an früheren Entwürfen nicht mochte und hier vermieden ist:

- Grün und Schwarz gleichzeitig in Körper und Oberfläche.
- Farbwolken im hellen Hintergrund.
- Zu viele schwarze Kacheln.
- Kantige Knöpfe und harte Aktionen.

## 2. Die drei Farbrollen

| Rolle | Farbe | Wo |
|---|---|---|
| **Bedienen und Sammeln** | Violett (Akzent) | Start-Knopf, «Satz bestätigen», gewählte Option, Links, Streak, Wochenbalken, Fortschritt im Training |
| **Zustand** | Grün, Hellgrün, Amber | am 3D-Körper, an der Prozentzahl, am Zustands-Chip, am Rekord-Satz, am Endpunkt einer Verlaufslinie |
| **Identität** | eine feste Farbe pro Muskelgruppe | Punkt vor dem Namen, Sparkline, Verlaufslinie und Balken im Muskel-Detail, Verteilungsbalken einer Übung |

Regeln dazu:

- Grün heisst immer «du hast dich verbessert». Ein erledigter Satz ohne Rekord bekommt ein neutrales Häkchen.
- Die Muskelfarbe sagt, welcher Muskel es ist. Sie bewertet nichts und erscheint nie am Körper.
- Der Körper trägt nur Zustandsfarben.
- Alles andere ist neutral: Text, Flächen, Trennlinien.

**Das ersetzt Regeln des Vertrags von WP3:** D154 (die Identitätsfarbe erscheint nur als Punkt), D160 (Linien und Balken mit einem Wert sind neutral) und von D152 den Teil zur Farbe (die Balken des Arbeitsvolumens sind neutral). Dass das Arbeitsvolumen gezeigt und nie gewertet wird, bleibt. Dario will die Muskelfarben wieder in den Charts, so wie sie ihm in der früheren App gefallen haben. Ebenfalls ersetzt: die zwei Welten Mind und Gym (§2.2 des Vertrags). Es gibt nur noch eine Gestaltung.

## 3. Farbwerte

Die Werte der Entwürfe sind Richtwerte. Gibt es im Repo ein passendes Token, gilt das Token. Neue Tokens kommen in `src/styles/tokens.css`, nie als Literal in eine Komponente.

| Zweck | Wert im Entwurf | Im Repo |
|---|---|---|
| Grund | `#F3F2EF` | neu; `--surface-base` ist heute `#f4f4f8` |
| Karte | `#FFFFFF` | `--surface-elevated` |
| Zeile in der Karte (erledigter Satz) | `#F6F5F2` | neu oder `--surface-secondary` |
| Bühne | `#14152A` | neu |
| Schimmer der Bühne oben links | `rgba(94, 92, 230, 0.42)` radial | aus `--accent` |
| Text | `#17181C` | `--text-primary` |
| Text zweitrangig | `#5E5F6B` | `--text-secondary` |
| Text auf der Bühne | `#F4F3F8`, zweitrangig `#B3B4CC` | Werte der bisherigen Gym-Welt |
| Akzent | `#5E5CE6` | `--accent` |
| Akzent auf der Bühne | `#A39DFF` | `--accent` der bisherigen Gym-Welt |
| Akzent-Fläche | `#ECEBFD`, Schrift `#4340C9` | `--accent-tint`, `--accent-ink` |
| Steigt, Fläche | `#16B36B` | `--status-strong` (`#00b85b`) |
| Steigt, Schrift auf Hell | `#0B7A48` | `--status-strong-ink` (`#00734a`) |
| Steigt, Fläche hell | `#DDF4E7` | `--status-strong-tint` |
| Steigt, auf der Bühne | `#3DDC8C` | neu oder dunkle Variante |
| Hält, auf der Bühne | `#BFEFD6` | neu |
| Fällt, auf der Bühne | `#F2B441` | neu (Amber, kein Rot) |
| Fällt, Schrift auf Hell | `#A05E00` | neu |

**Muskelfarben**, unverändert aus `tokens.css`:

| Gruppe | Token | Wert |
|---|---|---|
| Brust | `--muscle-chest` | `#d9654e` |
| Rücken | `--muscle-back` | `#2e6fb7` |
| Schultern | `--muscle-shoulders` | `#e8a33d` |
| Bizeps | `--muscle-biceps` | `#7b5ac9` |
| Trizeps | `--muscle-triceps` | `#c45d9e` |
| Core | `--muscle-core` | `#c9a227` |
| Quadrizeps | `--muscle-quadriceps` | `#1f9e94` |
| Hamstrings und Gesäss | `--muscle-hamstrings-glutes` | `#8c6239` |
| Waden | `--muscle-calves` | `#4fb3e8` |
| Unterarm | `--muscle-forearms` | `#6e7b8b` |

## 4. Ein Punkt zum Nachschärfen (O5)

Drei Muskelfarben liegen nahe an Farben mit anderer Bedeutung:

- Schultern (`#e8a33d`) nahe am Amber für «fällt».
- Quadrizeps (`#1f9e94`) nahe am Grün für «steigt».
- Bizeps (`#7b5ac9`) nahe am Akzent.

Vorschlag: diese drei leicht verschieben, bis sie sich nebeneinander klar unterscheiden. Block 0 legt Dario zwei, drei Varianten als Bild vor. Ohne seinen Entscheid bleiben die Werte, wie sie sind.

## 5. Schrift, Form, Tiefe

- **Schrift:** Die Entwürfe sind in DM Sans gesetzt. Ob die App DM Sans bekommt oder bei der Systemschrift bleibt, entscheidet Dario am STOP 0 (O8 in `konzept.md`; in WP3 hat er DM Sans wieder herausgenommen, D191). Kommt DM Sans, dann als mitgelieferte Datei. Die App lädt nichts aus dem Netz.
- **Zahlen:** gross und leicht (Gewicht 300) auf der Bühne, kräftig (600) auf Hell. Ziffern mit fester Breite, wo Zahlen untereinander stehen.
- **Beschriftungen auf der Bühne:** 10 px, Versalien, gesperrt (wie «LEISTUNGSTREND» in der bisherigen App).
- **Rundungen:** Bühne unten 36 bis 40 px, Karten 26 bis 30 px, Zeilen 20 px, Knöpfe und Schalter als Pille.
- **Tiefe:** Karten mit weichem Schatten (`0 1px 2px` und `0 8px 24px` bei 5 bis 7 % Deckkraft), kein harter Rahmen. Auf der Bühne Glas: heller Verlauf von 14 % auf 4 % Weiss mit feinem hellem Rand.
- **Über dem beweglichen 3D-Körper wird nichts weichgezeichnet** (D146 und D185 bleiben). Knöpfe auf der Bühne sind deckend oder tragen einen festen Verlauf. Der Entwurf des Muskel-Details zeichnet den Zurück-Knopf weich; gebaut wird er deckend.
- **Tippflächen:** mindestens 44 × 44 px.
- **Abstand zum Rand:** 16 px für Karten, 20 bis 24 px für freien Text.

## 6. Die drei gezeichneten Screens

### 6.1 Home

Bühne über die oberen rund 500 px, bis hinter die Kamera-Insel, unten gerundet.

- **Rechts:** der 3D-Körper, gross, mit Schimmer um die grünen Muskeln und einem violetten Lichtfleck unter den Füssen. Antippen eines Muskels öffnet das Muskel-Detail.
- **Links:** vier Kennzahlen untereinander, durch feine Linien getrennt: Leistungstrend, Diese Woche (mit Balken), Streak (mit Wochen-Marken: ganz gefüllt = voll, halb = gehalten, leer = offen), Stärkster (Muskelfarbe als Punkt).
- **Unten links:** Umschalter Vorne, Seite, Hinten.
- **Oben:** «Momentum» links, Einstellungen rechts.

Darunter auf hellem Grund eine Karte «Muskelgruppen»: pro Zeile Punkt in der Muskelfarbe, Name, Sparkline in der Muskelfarbe mit heller Fläche darunter, Prozentzahl in der Zustandsfarbe. Vier Zeilen sichtbar, «Alle 10» öffnet die ganze Liste.

Ganz unten das schwebende Dock: Pläne, in der Mitte «Training starten» (Violett), Erfolge.

Leerer Zustand: Körper neutral, die Kennzahlen zeigen einen Strich, die Karte sagt in einem Satz, dass nach dem ersten Training hier der Fortschritt steht.

### 6.2 Training

Kleine Bühne oben (rund 226 px) mit:

- zurück, «Push A · 2 von 6» mit sechs Marken (erledigt und laufend in Violett), «Beenden»
- Name der Übung
- **Verteilungsbalken** in den Muskelfarben mit Legende (Brust 70, Trizeps 20, Schultern 10)
- rechts ein Ausschnitt des Körpers; nach einem Rekord leuchtet der Muskel dort auf

Darunter eine Karte:

- «Zuletzt: 80 × 8 · 80 × 7 · 80 × 7» und der Schalter kg / lb
- Satzzeilen: erledigt (neutral, graues Häkchen), Rekord (grüner Rahmen, «Rekord +1», grünes Häkchen), aktiv (violetter Rahmen, vorausgefüllt, violetter Bestätigen-Knopf)
- «+ Satz»

Darunter «Als Nächstes» mit Ziehgriff, Name, Punkten in den Muskelfarben und Sätzen mit Einheit. Unten «+ Übung hinzufügen».

### 6.3 Muskel-Detail

Oben der herangezoomte Oberkörper auf der Bühne, der gewählte Muskel leuchtet, die übrigen sind abgedunkelt. Darüber fährt ein helles Sheet hoch (ab rund 236 px):

- Punkt in der Muskelfarbe, Name, Schliessen
- grosse Prozentzahl in der Zustandsfarbe, Chip («Steigt»), Zeitraum-Schalter
- Satz zur Lesart: «Letzte 3 Einheiten gegen die 3 davor»
- **Chart:** Linie in der Muskelfarbe mit heller Fläche, gestrichelte Linie am oberen Rand der Skala, Endpunkt und Endwert in der Zustandsfarbe
- Übungen mit Sparkline in der Muskelfarbe und Prozentzahl
- Arbeitsvolumen pro Woche als Balken in der Muskelfarbe, die laufende Woche kräftig, mit dem Hinweis «nicht gewertet»

Ohne Messwert kein Diagramm: Dann sagt ein Satz, was fehlt.

## 7. Bewegung

- Der Körper dreht fliessend und organisch.
- Sheets fahren weich hoch. Über hellem Grund wird der Hintergrund abgedunkelt. Über dem Körper steht das Sheet deckend, ohne Abdunkeln und ohne Unschärfe, wie heute (D185).
- Rekord: der Rahmen der Zeile pulsiert einmal, der Muskel im Ausschnitt leuchtet auf. Kurz und einmalig.
- Sortieren: die Zeile hebt sich beim Ziehen leicht ab, die anderen rücken weich nach.
- Löschen: Wischen, die Zeile gleitet weg, unten erscheint «Rückgängig».
- Wer in iOS weniger Bewegung eingestellt hat, bekommt keine Animation.

## 8. Noch nicht gezeichnet

Block 0 zeichnet diese Screens im selben Stil und legt sie Dario vor, bevor Code entsteht:

| Screen | Inhalt |
|---|---|
| Planwahl | Sheet nach «Training starten»: die eigenen Pläne und «Freies Training» |
| Pläne | Liste der Pläne, neuer Plan, duplizieren |
| Plan-Editor | Name, Übungen mit Ziehgriff, Übung hinzufügen |
| Übungssuche | Suchfeld, Filter für Muskel und Gerät, zuletzt genutzt, eigene Übung anlegen |
| Erfolge | Streak mit Wochenkacheln, volle Wochen, Vitrine der Meilensteine (erreicht klar, offen verschleiert), letzte Rekorde |
| Abschluss | Körper mit den heute trainierten Muskeln, Rekorde, Stand der Woche, «Fertig» |
| Alle Muskelgruppen | die zehn Zeilen, sortierbar |
| Einstellungen | Wochenziel, Pause, Einheit, Körpergewicht, Nachtragen, Sprache, Backup, Kopf, Credits |
| Onboarding | Willkommen, Wochenziel, Einheit |
| Leere Zustände | Home, Pläne und Erfolge ohne Daten |

## 9. Randlos

- Die Bühne füllt den Bildschirm bis an den oberen Rand und läuft hinter die Kamera-Insel.
- Statusleiste: Uhrzeit und Akku liegen über der Bühne.
- Unten schwebt das Dock über dem Inhalt. Der Home-Balken von iOS liegt darunter frei.
- Bedienbares bleibt innerhalb der sicheren Bereiche.
- Geprüft wird bei 393 × 852 und 430 × 932, mit 320 px als untere Grenze.
