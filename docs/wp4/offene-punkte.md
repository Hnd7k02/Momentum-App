# WP4 – Offene Punkte für den STOP 0

Stand: 7. Dezember 2026, Block 0. Nichts hier ist entschieden. Jede Frage trägt eine Nummer und
eine Empfehlung; antworte mit den Nummern. «Alle Empfehlungen» genügt, wo du einverstanden bist.

- **Teil A:** O1 bis O11 aus `konzept.md`, Abschnitt 19. Die Frage trägt die Nummer des Punkts.
- **Teil B:** Fragen 12 bis 34, die erst die Bestandsaufnahme und ihre Gegenprüfung aufgeworfen
  haben.
- **Teil C:** Annahmen A1 bis A16. Sie gelten, wenn du nichts dazu sagst.

Woher die Befunde stammen, steht in [`inventar.md`](inventar.md).

---

## Teil A – O1 bis O11

### 1 · O1 – Liste der Meilensteine

Die Tabelle aus `konzept.md`, Abschnitt 8, ergibt 46 Marken: Bankdrücken 9, Kniebeuge 5,
Kreuzheben 6, Schulterdrücken 4, Klimmzüge 5, Dips 2, Muscle-Up 2, relativ zum Körpergewicht 6,
Streak 4, volle Wochen 3.

Befund:

- Einen Muscle-Up gibt es im Katalog nicht; er kommt dazu.
- «Schulterdrücken (Langhantel)» heisst im Katalog «Overhead Press». Die Suche nach
  «Schulterdrücken Langhantel» findet heute nichts.
- Der Store `tombstones` ist leer und ruht (D121): Nichts schreibt ihn, und ausser dem Backup liest
  ihn nichts.

**Empfehlung: die Liste so übernehmen,** mit diesen Festlegungen:

| | Festlegung |
|---|---|
| 1a | Eine Gewichtsmarke ist erreicht mit einem Satz von mindestens einer Wiederholung bei mindestens dieser Last. Auch ein Aufwärmsatz zählt: Bewegt ist bewegt. Das hebt für die Meilensteine den Satz aus K1 auf, Aufwärmsätze zählten nicht; für Kennzahl, Trend und Rekord gilt er weiter. |
| 1b | Die Marken sind Kilogramm, auch wenn die Übung in lb erfasst wird (220 lb sind 99,79 kg und reichen nicht für 100 kg). |
| 1c | Klimmzüge, Dips und Muscle-Up zählen nur ohne Hilfsgewicht; Zusatzlast ist erlaubt. |
| 1d | Eine Marke relativ zum Körpergewicht braucht einen Gewichtseintrag am oder vor dem Tag des Satzes. Ohne Eintrag bleibt sie offen, und die Vitrine sagt, was fehlt. |
| 1e | Der Katalogname «Overhead Press» bleibt (Namen sind fest, D171); die Suche lernt «Schulterdrücken Langhantel». |
| 1f | Meilensteine werden aus den Sätzen abgeleitet und nie gespeichert. Der ruhende Store bleibt unberührt. |
| 1g | Jede Marke zählt nur die eine Übung, die sie nennt: Bankdrücken `ex_bench_press`, Kniebeuge `ex_squat`, Kreuzheben `ex_deadlift`, Schulterdrücken `ex_overhead_press`, Klimmzüge `ex_pull_up`, Dips `ex_dip`, Muscle-Up der neue Eintrag. Kurzhantel, Smith Machine, enges Bankdrücken, Front- und Goblet-Kniebeuge, Klimmzüge im Untergriff und Bankdips zählen nicht; eine eigene Übung auch nicht. |

### 2 · O2 – Mindestdaten für einen Trend

Vorschlag im Konzept: 2 gegen 2 ab vier Einheiten, 3 gegen 3 ab sechs.

Befund aus den Prüfdaten (Abschnitt 9): Mit dieser Regel verschwinden die Zahlen, die heute aus
zwei oder drei Trainingstagen entstehen (in der Prüfdatei «+100 %» beim Quadrizeps und «−10 %»
beim Rumpf). Diese Gruppen heissen dann «neu».

**Empfehlung: ja, wie vorgeschlagen.** Eine Einheit ist ein Tag, an dem die Übung mit mindestens
einem Arbeitssatz erfasst ist. Bei fünf Einheiten gilt 2 gegen 2; die älteste ruht.

### 3 · O3 – Schwelle der Plausibilitätsfrage

Vorschlag im Konzept: mehr als das 1,5-Fache des Rekords.

Befund: Der Rekord (K1) ist ein Satz-Score, die Regel aber vergleicht eine Last. Beim ersten Satz
einer Übung gibt es nichts zu vergleichen, und gerade dort schaltet ein Tippfehler wie «1000» alle
Meilensteine auf einmal frei.

**Empfehlung: 1,5 bleibt,** so gelesen:

| | Festlegung |
|---|---|
| 3a | Verglichen wird die eingegebene Last mit der höchsten Last, die für diese Übung je erfasst wurde. Bei Körpergewicht-Übungen zählt Körpergewicht plus Zusatzlast. |
| 3b | Hat die Übung noch keinen Satz, fragt die App ab 200 kg nach. Das kostet einen Tap, wenn es stimmt. |
| 3c | Bei Zeit-Übungen fragt sie ab dem Doppelten der längsten bisherigen Zeit nach (ein Sprung um die Hälfte ist bei einer Plank normal). |
| 3d | Die Frage hat zwei Antworten: «Korrigieren» (Vorgabe) und «800 kg stimmt». Gespeichert wird erst nach der Antwort. Bild: `mockups/bilder/11-training-frage-393.webp`. |

### 4 · O4 – Verteilung bei eigenen Übungen

Vorschlag im Konzept: 100, 70/30, 60/25/15.

Befund: Mit der Schwelle von 20 aus K2 zählt bei 60/25/15 der zweite Nebenmuskel nie. Wer ihn
auswählt, erwartet aber, dass er zählt. Heute erlaubt das Formular beliebig viele Muskeln und
mehrere Hauptmuskeln; dafür nennt der Vorschlag keinen Wert.

**Empfehlung: 100, 70/30, 60/20/20.** Genau ein Hauptmuskel, höchstens zwei Nebenmuskeln. So
zählt jeder gewählte Muskel. Bild: `mockups/bilder/05-uebungssuche-eigene-393.webp` (zeigt noch
60/25/15 und wird mit deiner Antwort nachgezogen).

### 5 · O5 – Muskelfarben

Bild: [`mockups/bilder/o5-muskelfarben.webp`](mockups/bilder/o5-muskelfarben.webp), Seite
`mockups/o5-muskelfarben.html`. Gemessen ist der Farbabstand ΔE 2000 mit
`werkzeug/o5-farbabstand.py`: Unter etwa 10 liest man zwei Farben nebeneinander leicht als
dieselbe, ab etwa 15 klar als zwei. Gemessen ist gegen die Farben, die `vertrag.md`, §2, vorschlägt:
das Grün und das Violett der App von heute (`design.md`, Abschnitt 3: Gibt es ein Token, gilt das
Token), das Amber neu.

| Gruppe | heute | Abstand zur nächsten Farbe mit anderer Bedeutung | Variante A | Variante B |
|---|---|---|---|---|
| Schultern | `#e8a33d` | **5,2** zum Amber | `#ee8a2a` → 14,2 | **`#e07606` → 18,3** |
| Quadrizeps | **`#1f9e94`** | **20,2** zum Grün der Zahl | `#0f888a` → 18,5 | `#0d8b9c` → 25,1 |
| Bizeps | `#7b5ac9` | **6,8** zum Akzent | `#a05fd8` → 12,4 | **`#a443c2` → 15,3** |
| Rumpf | `#c9a227` | **8,8** zum Amber | `#b3a514` → 15,3 | **`#a89f1c` → 17,3** |

Befund:

- Schultern und Bizeps liegen wirklich zu nah.
- **Der Quadrizeps ist mit 20,2 schon heute klar getrennt.** Variante A brächte ihn näher ans Grün,
  Variante B gewinnt fünf Punkte und rückt dafür näher an die Unterarme (17,2 statt 23,3). Mit den
  Richtwerten aus `design.md` (`#16B36B`) läge er bei 17,3, also ebenfalls über der Schwelle.
- **Der Rumpf steht nicht in O5, liegt aber mit 8,8 ebenfalls unter 10 am Amber** (die Schultern:
  5,2), und heute nur 9,5 von den Schultern. Er ist darum im Bild dabei.
- «Beinbeuger und Gesäss» (`#8c6239`) liegt 8,1 von der Schriftfarbe für «fällt» auf hellem Grund.
  Diese Farbe steht nur in Zahlen und Wörtern, die Muskelfarbe nie; das Braun bleibt.
- Alle zehn bleiben nach der Änderung untereinander mindestens 13,8 auseinander (das engste Paar
  ist dann Rücken und Unterarme; heute sind es Schultern und Rumpf mit 9,5, was die Empfehlung
  ebenfalls behebt).
- Als Marke auf Weiss erreichen nicht alle zehn 3:1 (Waden 2,35, Rumpf 2,75 mit Variante B). Der
  Vertrag hält darum fest: Eine Muskelfarbe steht nie allein, der Name steht immer daneben.

**Empfehlung: Schultern B, Bizeps B, Rumpf B. Der Quadrizeps bleibt, wie er ist.**

### 6 · O6 – Umgang mit bestehenden Daten

Vorschlag im Konzept: «nicht löschen, nicht mehr lesen, im Export behalten»; K14: Bestehende Daten
«bleiben im Backup-Export enthalten». Ausführlich in [`datenweg.md`](datenweg.md), mit drei Wegen
im Vergleich.

**Empfehlung: Die neue App bekommt eine eigene Datenbank (`momentum-gym`) mit acht Stores und
fasst die alte nie an.** Jede bestehende Installation startet nach dem Update wie eine neue, im
Onboarding. Die alten Daten bleiben auf dem Gerät. Schema 6, Backup-Format 4. **Das weicht vom
Vorschlag ab:** Die alten Daten stehen nicht im Backup der neuen App, sondern in einer eigenen Datei
(Frage 13). Dazu gehören die Fragen 12 bis 14.

### 7 · O7 – Obergrenze von fünf Plänen

Befund: Die Grenze stammt aus WP2 und hat keine Entscheid-Nummer. Sie wird nur beim Anlegen und
Duplizieren geprüft, nicht beim Import. Ein verbreiteter Split (Push, Pull, Beine, je A und B)
braucht sechs Pläne, und «Freies Training als Plan speichern» (K6) stiesse an dieselbe Grenze.

**Empfehlung: Die Grenze fällt weg.** Die Planwahl zeigt die zuletzt gestarteten Pläne zuerst und
scrollt, wenn es viele sind.

### 8 · O8 – Schrift

Vorschlag im Konzept: DM Sans, als Datei mitgeliefert (36 932 Bytes).

Befund, gemessen an der Datei: **DM Sans hat keine Ziffern fester Breite.** Die «1» ist nicht
halb so breit wie die «0», und der Schalter dafür bewirkt nichts (die Schrift bringt das Merkmal
nicht mit). `design.md`, Abschnitt 5, verlangt aber «Ziffern mit fester Breite, wo Zahlen
untereinander stehen». Das hat WP3 schon festgehalten, als DM Sans aus dem Onboarding ging (D191).

Dafür spricht: Die freigegebenen Entwürfe und alle Mockups sind in DM Sans gesetzt, und mit einer
mitgelieferten Schrift sollte das iPhone dieselben Breiten zeigen, die die Prüfung in der Session
misst (auf dem Gerät ungeprüft).
Mit der Systemschrift misst die Session eine andere Schrift, als das iPhone zeigt.

**Empfehlung: DM Sans, mit einer Ersatzregel.** Zahlen in einer Spalte stehen rechtsbündig in
einer Zelle fester Breite; das Komma steht dann nicht in jeder Zeile exakt untereinander (bei
17 px bis rund 6 px versetzt). So sehen es die Mockups schon. Wenn dir das Untereinander wichtiger
ist als die Schrift der Entwürfe, bleibt die Systemschrift; dann weichen Breiten und Zeilenfall
vom Entwurf ab.

### 9 · O9 – Trendregel

Gerechnet mit `werkzeug/o9-trendregel.ts` an zwei Prüfdateien des Repos. Die bestehende Regel
läuft über die Funktionen der App; die neue ist daneben gerechnet, so wie K1, K3 und O2 sie
beschreiben, mit der Schwelle von K2 (ein Anteil unter 20 zählt nicht für die Gruppe), aber noch
mit den Anteilen von heute (70/30 nach Rolle), weil die festen Verteilungen von K2 noch fehlen. Die
Zahlen stehen auch in `bilder/o9-trendregel.json`.

![Dieselben Trainings, drei Lesarten: Brust, Quadrizeps und Bizeps jeden Sonntag](bilder/o9-trendregel.svg)

**Erstens: ein Tagebuch über knapp acht Wochen (Training vom 30.9. bis 21.11.), am Tag des letzten
Trainings.**

| Gruppe | bestehend, 30 Tage | bestehend, 90 Tage | neu |
|---|---|---|---|
| Brust | +3 % | +9 % | +5,0 % |
| Rücken | +6 % | +10 % | +6,1 % |
| Schultern | +3 % | +9 % | +5,7 % |
| Bizeps | +11 % | +21 % | +10,8 % |
| Trizeps | +4 % | +12 % | +7,1 % |
| Rumpf | +5 % | +11 % | nicht trainiert |
| Quadrizeps | +6 % | +11 % | +9,3 % |
| Beinbeuger und Gesäss | +6 % | +10 % | +5,6 % |
| Waden | +8 % | +14 % | +7,4 % |
| Unterarme | +6 % | +11 % | nicht trainiert |
| **Leistungstrend** | **+6 %** | **+12 %** | **+7,1 %** |

Unter der bestehenden Regel heissen alle Gruppen «steigt», unter der neuen alle ausser Rumpf und
Unterarme. Die zwei trainiert dieses Tagebuch nur mit Anteilen von 15 (Schulterdrücken und
Kniebeuge für den Rumpf, Rudern für die Unterarme); unter der Schwelle von K2 zählt keine dieser
Übungen für sie, also heissen sie «nicht trainiert». Ob das richtig ist, hängt an den festen
Verteilungen, die K2 für jede Übung festlegt (Block 2a). Die neue Zahl liegt meist zwischen den
beiden bestehenden, bei Bizeps, Beinbeugern und Waden knapp unter der 30-Tage-Zahl. Und sie ist
eine einzige: Heute hängt die Zahl davon ab, welchen Zeitraum man gewählt hat.

**Zweitens: dasselbe Tagebuch, nachdem niemand mehr trainiert** (Brust, jeden Sonntag; ihr letztes
Training war am 18.11.).

| Stand | Tage ohne Training | bestehend, 30 Tage | bestehend, 90 Tage | neu |
|---|---|---|---|---|
| 22.11. | 4 | +3 % steigt | +9 % steigt | +5,0 % steigt |
| 29.11. | 11 | +2 % steigt | +9 % steigt | +5,0 % steigt, zu 9 % verblasst |
| 06.12. | 18 | +2 % steigt | +9 % steigt | +5,0 % steigt, zu 73 % verblasst |
| 13.12. | 25 | «zu wenig» | +9 % steigt | nicht trainiert |
| 20.12. | 32 | nicht trainiert | +9 % steigt | nicht trainiert |

Hier liegt der eigentliche Unterschied. Die 90-Tage-Lesart zeigt einen Monat nach dem letzten
Training immer noch «+9 % steigt». Die 30-Tage-Lesart lässt die Zahl von selbst schrumpfen, obwohl
niemand schwächer geworden ist. Die neue Regel hält die Zahl fest, lässt die Farbe verblassen und
sagt nach drei Wochen «nicht trainiert».

**Drittens: eine Datei mit wenigen Daten** (Stand 18.11.).

| Gruppe | bestehend (30 und 90 Tage) | neu |
|---|---|---|
| Brust | +2 % steigt | +2,2 % steigt |
| Rücken | +3 % steigt | neu |
| Schultern | nicht trainiert (30) · +10 % steigt (90) | nicht trainiert (44 Tage) |
| Bizeps | «zu wenig» | neu |
| Trizeps | +4 % steigt | +4,6 % steigt |
| Rumpf | −10 % fällt | neu |
| Quadrizeps | +100 % steigt | neu |
| Beinbeuger und Gesäss | 0 % hält | neu |
| Waden | «zu wenig» | neu |
| Unterarme | +6 % steigt | neu |

Die neue Regel nennt erst ab vier Einheiten eine Zahl. Ausreisser aus zwei Trainingstagen
verschwinden; dafür steht anfangs öfter «neu».

**Viertens: was sich mit K1 und ±2 % sonst ändert.**

- Der Tageswert aus den besten drei Sätzen statt aus dem besten ändert an diesen Daten wenig
  (höchstens 0,5 Punkte je Gruppe). Er wirkt dort, wo jemand die hinteren Sätze auffüllt.
- Eine Wiederholung mehr in **einem** von drei Sätzen ist rund +0,9 % und liest sich als «hält»
  (hellgrün). Heute liest sich eine Wiederholung mehr im besten Satz als «steigt» (dein Entscheid
  D180). Für «steigt» braucht es neu etwa eine Wiederholung mehr in allen drei Sätzen.
- Mehr Last bei weniger Wiederholungen in den hinteren Sätzen (80 × 8/8/8 wird 82,5 × 8/6/5)
  ergibt −1,4 % und liest sich als «hält». Das ist die Folge des Mittels und gewollt.

**Empfehlung:**

| | Festlegung |
|---|---|
| 9a | **Die neue Regel von K3.** Sie braucht kein Zeitfenster, zeigt überall dieselbe Zahl und beantwortet die Frage «trainiere ich noch?» über die Farbe statt über eine schrumpfende Zahl. |
| 9b | **Der mittlere der drei Werte (Median) statt ihres Durchschnitts.** Ein einzelner leichter Tag verschiebt den Durchschnitt über sechs Einheiten: Im Tagebuch steht die Kniebeuge wegen eines leichten Tags bei +13,1 % statt +8,2 %. Der Median fängt das ab, ohne Regel für leichte Wochen, und bewegt sich an den Prüfdaten fast so oft wie der Durchschnitt (44 von 48 neuen Übungstagen gegen 47 von 48). Du hast ihn am STOP 5b schon einmal gewählt (D175). Bei 2 gegen 2 sind beide gleich. |
| 9c | **Das Band gilt auf der gezeigten Zahl:** «steigt» ab +2,1 %, «fällt» ab −2,1 %, dazwischen «hält». So können Zahl und Farbe nie auseinanderfallen. |

### 10 · O10 – Pause rückwirkend

Befund: Heute gilt eine Pause nur vorwärts, höchstens 28 Tage, mit festem Enddatum (D116). Ein
offenes Ende kennt die Speicherung schon; nur die Prüfung beim Anlegen verbietet es. Alles, was
eine Pause heute liest, gehört zu Rating, Boss, Laufen und dem Screen Heute und fällt weg. Neu lesen sie nur die
Streak und das Verblassen.

**Empfehlung:**

| | Festlegung |
|---|---|
| 10a | **Ja, rückwirkend, begrenzt auf die Vorwoche.** Beim Einschalten wählt man «Heute» oder «Letzte Woche»; dann läuft die Pause ab dem Montag der Vorwoche. Das ersetzt den Satz aus D116, eine Pause dürfe keinen gelebten Tag umdeuten. Gespeichert wird nur die Pause selbst; die Streak wird wie immer neu gerechnet. Bild: `mockups/bilder/09-einstellungen-pause-393.webp`. |
| 10b | **Keine Obergrenze.** Die Pause ist ein Schalter mit offenem Ende. Damit niemand sie vergisst, sagt Home, seit wann sie läuft. Ein Training in der Pause zählt wie sonst und beendet sie nicht. |

### 11 · O11 – Farbstärke am Körper

Vorschlag im Konzept: Die Abstufung bleibt für «steigt»; «hält» und «neu» tragen das helle Grün.
Heute beginnt die Abstufung bei 2,5 % und gilt auch für einen Rückgang (`stateIntensity()`,
`features/body/tokens.ts:288-299`).

**Empfehlung:** wie vorgeschlagen, und dazu zwei Festlegungen, die der Vorschlag offen lässt:

| | Festlegung |
|---|---|
| 11a | «Steigt» wächst stufenlos **von der Schwelle des Bands** bis +8 %, statt von 2,5 %, mit der Anfangsstärke von heute (dein Wert aus D167). |
| 11b | «Fällt» ist ein Amber **in einer einzigen Stärke**: ein Hinweis, der nicht lauter wird. Heute wird auch ein Rückgang mit seiner Grösse kräftiger. |

Das Verblassen (Tag 10 bis 21) legt sich über alle drei. Bild: `mockups/img/koerper-zustaende.webp` und
`koerper-verblassen-10` bis `-21`.

---

## Teil B – Weitere Fragen aus der Bestandsaufnahme

### Zu den Daten

**12 · Alte Backups.** Ein Backup aus der bisherigen App (Format 1 bis 3) enthält die Antworten
von Mind, die Bereiche, die Konfiguration und die Trainings; den Rang rechnet die alte App daraus.
**Empfehlung:** Die neue App lehnt sie ab, sagt in einem Satz warum und ändert nichts. Ein
Umwandler wäre später möglich; in WP4 ist er nicht vorgesehen.

**13 · Alte Daten sichern.** Der Vorschlag in K14 lässt die alten Daten im Backup-Export der App.
Die Empfehlung weicht davon ab (`datenweg.md`, Ende von Abschnitt 3): Das Backup der neuen App
trägt nur die neuen Daten.
**Empfehlung:** In den Einstellungen steht nur auf Geräten mit alter Datenbank die Zeile «Daten
der früheren Version sichern». Sie schreibt die Datei, die die bisherige App bei ihrem letzten
Öffnen geschrieben hätte. Lesen kann diese Datei danach nur die bisherige App.

**14 · «Daten dieser App löschen».** Der Auftrag nennt «Zurücksetzen» (Block 6), das Konzept
nicht, und im Code gibt es heute nichts dergleichen.
**Empfehlung:** Ja, als letzte Zeile der Einstellungen, in zwei Schritten, mit dem Angebot,
vorher zu sichern. Gelöscht wird nur die neue Datenbank; darum heisst die Zeile nicht «Alle Daten
löschen», solange alte Daten auf dem Gerät liegen.

### Zu Kennzahl und Übungen

**15 · Einheit pro Übung (K7).** Die Speicherung in Gramm hält: Jeder lb-Wert mit einer
Dezimalstelle kommt unverändert zurück (6000 von 6000 geprüft). Nicht aber Viertelpfund (2,25 lb
erscheint als 2,3), und die App weiss nicht, in welcher Einheit ein Satz getippt wurde.
**Empfehlung:**

| | Festlegung |
|---|---|
| 15a | Der Satz merkt sich als Tatsache die Einheit, in der er eingegeben wurde. |
| 15b | Die Einheit einer Übung ist die ihres letzten Satzes; es braucht kein zweites Feld. |
| 15c | lb werden mit bis zu zwei Dezimalstellen gezeigt. |
| 15d | Die Einstellung «Einheit» gilt für Übungen ohne Satz, für das Körpergewicht und für das Arbeitsvolumen. |

**16 · Zeit-Übungen (K8).** Plank steht heute als Körpergewicht mal Wiederholungen im Katalog,
und die Belastungsart der 49 ältesten Einträge gilt als unveränderlich (D171).
**Empfehlung:** K8 geht vor. Plank und die anderen Halteübungen werden Zeit-Übungen; welche genau,
schlage ich in Block 3 als Liste vor. Übungen mit Hilfsgewicht (zwei Einträge) bleiben, was sie
sind: Körpergewicht minus Hilfe.

**17 · Was «zur Gruppe gehören» heisst (K2).** Heute gibt es dafür drei Lesarten: Zustand,
Zählung, Übungsliste, Trend und «zuletzt trainiert» im Zeitraum lesen die Rollen des letzten Tags
im Zeitraum (`exerciseGroups`); das Arbeitsvolumen liest die Rollen des jeweiligen Tags; «zuletzt
trainiert» vor dem Zeitraum (`lastTrainedBefore`) liest die Gruppen jedes Satzes, ohne Rollen.
**Empfehlung:** Eine Regel: Eine Übung gehört zu einer Gruppe ab einem Anteil von 20. Das gilt für
Zustand, Trend, «trainiert», die Übungen im Muskel-Detail und das Arbeitsvolumen. Der
Verteilungsbalken einer Übung zeigt alle Anteile, auch die kleinen.

### Zur Bedienung

**18 · Vergangene Trainings.** Das Konzept kennt keine Liste vergangener Trainings; der Reiter
«Verlauf» fällt weg. K11 nennt einen «Verlauf» aber als möglichen Einstieg ins Nachtragen
(«Einstellungen oder Verlauf»); die Empfehlung wählt dafür die Einstellungen.
**Empfehlung:** In WP4 keine Liste. Die letzten sieben Tage erreicht man über «Training
nachtragen» (ein Tag mit Training öffnet dieses Training), ältere Sätze sieht man im Detail der
Übung.

**19 · Die Zwei-Tap-Regel.** Backup importieren braucht Einstellungen, «Importieren», Datei,
Bestätigen. Eine eigene Übung entsteht mitten im Plan-Editor.
**Empfehlung:** Die Regel zählt bis zum Screen oder Sheet, in dem man die Funktion bedient.
Schritte innerhalb eines Ablaufs zählen nicht. Die Tabelle dazu steht in `vertrag.md`, §15.

**20 · Schreibweise eines Satzes.** Der Entwurf schreibt «80 kg × 8», die App heute überall
«8 × 80 kg».
**Empfehlung:** Der Entwurf: Last zuerst.

**21 · «Kopf» in den Einstellungen.** `design.md` führt «Kopf» auf, `konzept.md` spricht von
Kopf-Varianten. Im Code gibt es keine: Der Körper hat einen Kopf.
**Empfehlung:** Keine Zeile «Kopf» in WP4.

**22 · Namen der Gruppen.** `design.md` schreibt «Core», «Hamstrings und Gesäss», «Unterarm»; die
App sagt «Rumpf», «Beinbeuger und Gesäss», «Unterarme».
**Empfehlung:** Die Wörter der App.

**23 · Eigene Übung ändern oder löschen.** Geht heute nicht, und das Konzept schweigt.
**Empfehlung:** Bleibt in WP4 so; notiert für später.

### Zur Gestaltung

**24 · Schriftgrössen.** Die Entwürfe nutzen 10, 12, 14, 16 und 24 px; der Vertrag von WP3
erlaubt keinen Text unter 11 px.
**Empfehlung:** Die Skala 40, 28, 22, 17, 15, 13, 11 aus `vertrag.md`, §3. Kein Text unter 11 px;
die Versalien-Beschriftung auf der Bühne wird 11 statt 10 px. Die Mockups sind schon so gesetzt.

**25 · Die zwölf Mockups.** `mockups/README.md` zeigt alle bei 393 px.
**Frage:** Sind sie so abgenommen? Nenn die Nummer des Screens, wo du etwas anders willst.
**Empfehlung:** Ja, mit den Antworten auf die übrigen Fragen (Frage 5 ändert die Farben in 05,
Frage 30 die Auswahl in 05).

**26 · «Backup-Schutz».** Du hast den randlosen Statusbalken in D202 «zusammen mit dem
Backup-Schutz» auf nach dem Go-live gelegt. K13 zieht den Balken jetzt vor; was der Backup-Schutz
ist, steht nirgends.
**Empfehlung:** Nicht in WP4, ausser du sagst, was er sein soll.

### Zum Plan

**27 · Aufteilung der Blöcke.** [`plan.md`](plan.md) teilt die Blöcke 1, 2 und 3 in je zwei
Sessions (neun statt sechs, jede mit einem STOP; die in der Mitte eines Blocks sind kurz). Drei
Dinge zieht er vor: den Datenweg und das Onboarding in Block 1, weil die App ohne Mind sonst nicht
starten kann, und den Kern der Streak in Block 2, weil Home sie dort schon zeigt. Dazu wechselt
die Vorschau ihre Datenbank in 1a, 1b, 2a und 5, und mit eigener Datenbank ist K1 keine Ära, wie
der Auftrag sagt, sondern die erste Kennzahl der neuen Datenbank.
**Frage:** Einverstanden?
**Empfehlung:** Ja.

### Zum Vertrag

**28 · Der Vertrag.** [`vertrag.md`](vertrag.md) ist ein Vorschlag. Sein Anhang nennt vierzehn Stellen,
an denen er von den drei freigegebenen Entwürfen abweicht. Die sichtbarste: Grün und Violett sind
die Werte der App von heute (Grün `#00b85b`, in Schrift `#00734a`; Violett der Schrift `#5654e5`),
nicht die der Entwürfe (`#16B36B`, in Schrift `#0B7A48`; `#4340C9`), weil `design.md` sagt, dass ein
bestehendes Token gilt. Die Mockups sind schon so gesetzt.
**Frage:** Nimmst du den Vertrag an? Nenn den Paragrafen, wo du etwas anders willst.
**Empfehlung:** Ja.

### Zum Auftritt

**29 · Der Satz unter dem Namen der App.** `index.html` und das Manifest beschreiben die App mit
«Sieh, wohin dein Leben steuert.» Der Satz stammt aus der Zeit von Mind und Gym.
**Empfehlung:** «Dein Körper zeigt, wo du stehst.» Angelehnt an den ersten Satz der Leitidee
(`konzept.md`, Abschnitt 1: «Der 3D-Körper zeigt, wo du stehst.») und wörtlich die Überschrift des
Willkommens im Mockup 10.

### Zur Übungssuche

**30 · Mehrere Übungen auf einmal hinzufügen.** Das Mockup 05 zeigt es, K9 und `design.md` §8
nennen es nicht. Heute schliesst die Auswahl nach jeder Übung.
**Empfehlung:** Ja, in der Suche: antippen setzt einen Haken, ein Knopf unten fügt alle gewählten
hinzu. Ein Plan mit sechs Übungen braucht so einen Weg in die Suche statt sechs. Im Training gilt
dasselbe Sheet.

### Zur Gestaltung der Screens ohne Körper

**31 · Was oben auf Pläne, Erfolge und Einstellungen steht.** `design.md` zeigt nur Home, Training
und das Muskel-Detail. Randlos (K13) ist die Uhr des iPhones immer weiss; über hellem Grund wäre
sie unlesbar. D163 nennt dafür zwei Wege: eine dunkle Fläche oben oder einen dunklen Verlauf.
**Empfehlung:** Jeder Screen beginnt oben mit der dunklen Bühne, wie in den Mockups 03, 06 und 09:
eine Gestaltung für alle Screens, und der Titel steht dort, wo er auf Home steht.

**32 · Wann ein Plan gespeichert wird.** Heute hat der Plan-Editor einen Knopf «Speichern»
(`PlanEditor.tsx:189-191`). Das Mockup 04 hat keinen.
**Empfehlung:** Jede Änderung wird sofort gespeichert; Löschen lässt sich mit «Rückgängig»
zurückholen. So geht nichts verloren, wenn man den Editor mit der Zurück-Geste verlässt.

### Zum Muskel-Detail

**33 · «uneinheitlich».** Heute steht das Wort im Muskel-Sheet neben der Zahl, wenn die Übungen
einer Gruppe, wie gezeigt, mehr als zehn Punkte auseinanderliegen (`isUneven`, D186). Es ist kein
Zustand und färbt nichts. K3, `design.md` und der Entwurf des Muskel-Details nennen es nicht.
**Empfehlung:** Es bleibt, neben dem Chip, in `--text-secondary`, mit derselben Schwelle. Die Zahl
der Gruppe ist ein gewichtetes Mittel (K3); über der Falz steht nur sie, die Übungen stehen
darunter. Ein Wort sagt, dass das Mittel eine steigende und eine fallende Übung verdeckt.

### Zum Rekord

**34 · Womit ein Rekord vergleicht.** K1 sagt: Ein Satz ist ein Rekord, wenn er den höchsten je
erfassten Satz-Score der Übung übertrifft. Der Entwurf des Trainings (`design/final-training.html`)
setzt «Rekord +1» an einen Satz, der den gleichen Satz des letzten Mals um eine Wiederholung
übertrifft. Beides zugleich geht nicht: Nach K1 ist 80 × 8 nach einem früheren 80 × 8 kein Rekord,
nach dem Entwurf wäre es einer, wenn das letzte Mal 80 × 7 war.
**Empfehlung:** K1 gilt, verglichen wird mit dem besten Satz bisher. Der Vermerk sagt, worum er
übertroffen ist: bei derselben Last wie der beste Satz die Wiederholungen («Rekord +1»), bei mehr
Last die Kilo («+2,5 kg»), sonst nur «Rekord». Was das letzte Mal war, steht weiter in «Zuletzt».
So sind die Mockups gezeichnet: 80 × 9 ist ein Rekord, weil der beste Satz 80 × 8 war.

---

## Teil C – Annahmen

Sie gelten ohne Gegenwort. Jede beantwortet eine Lücke, die das Konzept offen lässt, mit dem, was
heute schon gilt oder am wenigsten überrascht.

| Nr. | Annahme | Grund |
|---|---|---|
| A1 | Prozentzahlen stehen mit einer Dezimalstelle («+4,2 %»), wie im Entwurf. | Heute ganze Prozent (D153); der freigegebene Entwurf geht vor. |
| A2 | → Frage 31 | Ein Gestaltungsentscheid, darum eine Frage. |
| A3 | Ein Training pro Tag. Ein zweiter Start am selben Tag setzt das Training des Tages fort. | Gilt heute; eine Woche zählt Trainingstage. |
| A4 | Ein geöffnetes Training wird erst mit dem ersten bestätigten Satz gespeichert. Vorausgefüllte Zeilen, die niemand bestätigt, sind beim Beenden nicht da. | D128; nur was geschah, wird gespeichert. |
| A5 | Ein Training, das an einem früheren Tag nie beendet wurde, gilt als beendet. «Training fortsetzen» gibt es nur für heute. | D129: Der Zeitpunkt wird nie nachgetragen. |
| A6 | Ein Plan kennt weiterhin keine Satzzahl. «3 × kg» unter «Als Nächstes» ist die Zahl vom letzten Mal. | K9: Ein Plan ist ein Name und eine Liste. |
| A7 | Ein Rekord wird erst ab dem zweiten Trainingstag einer Übung gemeldet. Der erste Tag setzt die Marke. | Sonst wäre am ersten Tag jeder bessere Satz ein Rekord. |
| A8 | Das Körpergewicht fragt die App beim ersten Satz einer Körpergewicht-Übung, nicht im Onboarding. Ändern lässt es sich in den Einstellungen. | K14 hält das Onboarding bei drei Schritten. |
| A9 | Die Woche, in der man die App einrichtet, zählt für die Streak, wenn sie gehalten oder voll ist, und nie als Bruch. | Wie eine Woche mit Pause (K4). D127 bleibt darin: Die Startwoche ist nie ein Bruch. Neu ist nur, dass sie zählt, wenn sie gehalten oder voll ist; heute ist sie keine Angabe. |
| A10 | Nachtragen reicht bis sieben Tage zurück, aber nicht vor den Tag der Einrichtung. | Gilt heute: Ein Nachtrag in einen Tag, an dem der Bereich nicht eingeschaltet war, wird abgelehnt (D133, deine Antwort 10). Ein Tag davor hat auch keine Konfiguration, gegen die er gerechnet würde («Configuration is historical»). K11 ersetzt nur das Fenster; wer die Tage davor will, sagt es. |
| A11 | Die Streak wird nach jedem Nachtrag neu gerechnet. Eine Woche, die am Montag als Bruch erscheint, kann durch einen Nachtrag wieder gehalten sein. | Nichts Abgeleitetes wird gespeichert. |
| A12 | → Frage 32 | Heute speichert der Plan-Editor mit einem Knopf; das zu ändern ist eine Frage. |
| A13 | Ziehen und Wischen haben einen zweiten Weg ohne Geste: Der Ziehgriff ist ein Knopf, der sich mit der Tastatur und mit VoiceOver bedienen lässt. Sichtbare Pfeile gibt es nicht. | K9 will keine Pfeile; ohne zweiten Weg wäre der Editor für manche nicht bedienbar. |
| A14 | Die App öffnet nach jedem Neuladen auf Home, auch wenn die Adresse einen anderen Screen nennt. | K12: «öffnet immer auf Home». Heute öffnet eine Adresse den Ort, den sie nennt (`inventar.md`, Teil 1). |
| A15 | «Einführung ansehen» bleibt, wie heute, nur in der Vorschau: ein Probelauf des Onboardings, der nichts speichert. In der Live-App gibt es die Zeile nicht. | D191; `design.md` nennt sie bei den Einstellungen nicht. |
| A16 | Home, Pläne, ein Plan, Erfolge, Einstellungen und «Alle Muskelgruppen» haben eine Adresse, damit die Zurück-Geste Schritt für Schritt geht. Ein Sheet und das Training haben keine. Eine alte Adresse (zum Beispiel ein Lesezeichen auf «Bereiche») führt nach Home. | D185; das Konzept nennt keine Adressen. |
