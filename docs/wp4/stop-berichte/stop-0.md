# WP4 – STOP 0

Stand: 7. Dezember 2026. Block 0 nach `prompts/prompt-wp4-gym-rework.md`: Bestandsaufnahme,
Vertrag, fehlende Screens. Kein Produktivcode. Nichts hier ist entschieden, bis Dario antwortet.

## 1. Was gebaut ist

1. **Inventar** ([`inventar.md`](../inventar.md)): für K1 bis K14, was steht, was teilweise steht
   und was fehlt, mit Entscheid und Stelle im Code; jede Datei unter `src/` als «fällt», «bleibt»
   oder «ändert sich», mit einer Reihenfolge für den Rückbau; jede Prüfung von heute mit dem, was
   an ihre Stelle tritt.
2. **Datenweg** ([`datenweg.md`](../datenweg.md)): drei Wege im Vergleich, mit Empfehlung.
3. **Vertrag** ([`vertrag.md`](../vertrag.md)) als Vorschlag: drei Farbrollen, ein Satz Tokens,
   Schrift, Form, Bedienelemente, Diagramme, die fünf Muskelzustände, Bühne, Training, Wörter, und
   was Tests durchsetzen. Die Kontraste sind gerechnet (`werkzeug/kontrast.py`).
4. **Zwölf Mockups** ([`mockups/README.md`](../mockups/README.md)) mit ihren Zuständen, je in 393,
   430 und 320 px, dazu die Muskelfarben (O5) als Bild. Die Körper kommen aus dem Modell der App.
5. **32 Fragen, 14 Annahmen** ([`offene-punkte.md`](../offene-punkte.md)), O9 an Prüfdaten
   gerechnet, und der **Plan** ([`plan.md`](../plan.md)) in neun Sessions statt sechs.

Was der Umbau kostet, in drei Zahlen: Von 232 Quelldateien fallen 88, 85 ändern sich, 59 bleiben.
Gut ein Drittel des Quelltexts und knapp die Hälfte der Tests gehen. Von 44 Browser-Suites bleiben
4, 23 werden neu geschrieben, 17 verlieren ihren Gegenstand.

## 2. Wo man es sieht

Einen Vorschau-Build gibt es in Block 0 nicht. An seiner Stelle steht eine Seite mit allen zwölf
Screens und ihren Zuständen bei 393 px, zum seitlichen Blättern, am Ende die Muskelfarben:
<https://claude.ai/artifact/6EvDLS7CUyuszfELoUcRiq>. Sie ist privat, nur für Dario sichtbar, und
zeigt Entwürfe mit Beispielwerten, keine App.

Dieselben Bilder im Repo:

- alle Screens bei 393 px auf einer Seite: `docs/wp4/mockups/README.md`
- jedes Bild einzeln, auch bei 430 und 320 px: `docs/wp4/mockups/bilder/`
- die Muskelfarben: `docs/wp4/mockups/bilder/o5-muskelfarben.webp`
- die Trendregeln im Vergleich: `docs/wp4/bilder/o9-trendregel.svg`
- die Zustände am Körper und das Verblassen: `docs/wp4/mockups/img/`

Die Seiten selbst (`docs/wp4/mockups/*.html`) lassen sich im Browser öffnen; ein Zustand steht
hinter `#` in der Adresse.

## 3. Was geprüft ist und wie

| Was | Wie | Ergebnis |
|---|---|---|
| Am Code ist nichts geändert | `git diff f42823f` ausserhalb von `docs/wp4/` | nur eine Notiz in `HANDOVER.md`; unter `src/`, `scripts/`, `tools/` und `public/` nichts |
| Ausgangsstand der Tests | `tsc -b` und `npm run test` am 7.12.2026 | beide enden mit 0; 150 Testdateien, 2546 Tests |
| Die Mockups | in Chromium gerendert bei 320, 393 und 430 px; gemessen: Überlaufen, abgeschnittener Text, Text unter 11 px, Tippflächen unter 44 px | 27 Seitenzustände in drei Breiten, alle ohne Befund |
| Kontraste des Vertrags | gerechnet nach WCAG aus den Farbwerten (`werkzeug/kontrast.py`) | jede Paarung, die der Vertrag für Text vorsieht, hält 4,5:1 |
| Muskelfarben (O5) | Farbabstand ΔE 2000 gerechnet (`werkzeug/o5-farbabstand.py`) | Tabelle in Frage 5 |
| Trendregel (O9) | an zwei Prüfdateien des Repos gerechnet; die bestehende Regel über die Funktionen der App (`werkzeug/o9-trendregel.ts`) | Tabellen in Frage 9 |
| Das Inventar | zwölf Leseläufe über den ganzen Code; danach neun Leseläufe, die die Dokumente widerlegen sollten | Ergebnis wird nachgetragen |

**Nur im Browser der Session geprüft, nicht auf einem iPhone: alles.** Die Mockups sind Seiten
mit Beispielwerten, kein Stück der App. Kein Kontrast ist an gerenderten Pixeln gemessen, nur
gerechnet. `npm run verify` ist nicht gelaufen, weil kein Code geändert ist. Auf dem Gerät offen
bleiben: die Bühne hinter der Kamera-Insel, die Schrift der Statusleiste, das Dock über dem
Home-Balken, DM Sans in Safari, Schimmer und Bildrate am Körper, Ziehen und Wischen.

## 4. Abweichungen

Alles Vorschläge. Jede fällt weg, wenn du sie nicht willst.

**Von den drei freigegebenen Entwürfen** (Vertrag, Anhang):

| Entwurf | Vorschlag | Grund |
|---|---|---|
| Grün `#16B36B`, Violett der Schrift `#4340C9`, Text `#17181C` | die Werte der App: `#00b85b`, `#5654e5`, `#1c1c1e` | `design.md`, Abschnitt 3: Gibt es ein Token, gilt das Token |
| «fällt» auf Hell `#A05E00` | `#965800` | 4,50:1 auf der eigenen Fläche hat keinen Spielraum |
| Beschriftungen in 10 px; 12, 14, 16, 24 px | die Skala 40, 28, 22, 17, 15, 13, 11; nichts unter 11 px | eine Skala statt zwölf Grössen (Frage 24) |
| «+4.2 %» | «+4,2 %» | de-CH |
| weisses Häkchen auf Grün | dunkles | 2,62:1 gegen 6,49:1 |
| Zurück-Knopf im Muskel-Detail weichgezeichnet | fester Verlauf | über dem Körper wird nichts weichgezeichnet (D146, D185) |
| Sheet des Muskel-Details ab rund 236 px | zwei Drittel der Höhe | das Mass von D185 |
| «Core», «Hamstrings und Gesäss», «Unterarm» | «Rumpf», «Beinbeuger und Gesäss», «Unterarme» | die Wörter der App (Frage 22) |
| Rand der Skala +6 % | 8 %, in Schritten von 4 | Körper und Linien auf einer Skala (D180) |

**Vom Konzept:**

| Konzept | Vorschlag | Grund |
|---|---|---|
| O4: 60/25/15 | 60/20/20 | Mit der Schwelle 20 zählte der zweite Nebenmuskel sonst nie (Frage 4) |
| K3: Trend aus dem Mittel der letzten drei Einheiten gegen das Mittel der drei davor | der mittlere der drei Werte (Median) statt ihres Mittels | Ein einzelner leichter Tag verschiebt das Mittel: an den Prüfdaten +13,1 % statt +8,2 % (Frage 9b) |
| K8: drei Typen | drei Typen, und «Hilfsgewicht» bleibt, was es ist | zwei Einträge im Katalog tragen es (Frage 16) |
| «Frontheben fehlt» | steht schon im Katalog | `core/gym/catalogue.ts:155`; es fehlt der Muscle-Up |
| O5: Schultern, Quadrizeps, Bizeps | Schultern, Bizeps und Rumpf ändern, der Quadrizeps bleibt | gemessen: Der Quadrizeps ist schon klar getrennt, der Rumpf liegt mit 8,8 zum Amber ebenfalls unter 10, die Schultern mit 5,2 (Frage 5) |
| «Kopf» in den Einstellungen | keine Zeile | im Code gibt es keine Kopf-Varianten (Frage 21) |

**Vom Auftrag:**

| Auftrag | Vorschlag | Grund |
|---|---|---|
| sechs Blöcke | neun Sessions: 1a, 1b, 2a, 2b, 3a, 3b, 4, 5, 6 | die Blöcke 1, 2 und 3 sind je zu gross für eine Session (Frage 27) |
| Datenweg ohne Block; Onboarding in Block 5 | beides in 1b | Ohne Mind kann das Onboarding von heute nicht bleiben, und jeder Block dazwischen trüge sonst die alten Daten |
| Streak in Block 5 | ihr Kern in 2a | Home zeigt sie in Block 2 |
| die Screens aus `design.md`, Abschnitt 8 | dazu zwei weitere: 11 (die drei Satzarten und die Rückfrage) und 12 (Nachtragen) | K6, K8 und K11 wären sonst nirgends gezeichnet |
| Push nur auf `claude/momentum-wp4` | derselbe Stand liegt auch auf `claude/epic-meitner-t4r8m3` | Die Umgebung dieser Session gibt diesen Branch vor; beide zeigen auf denselben Commit |

## 5. Fragen

Antworte mit den Nummern. «Alle Empfehlungen» genügt, wo du einverstanden bist. Die Begründung
jeder Frage steht in [`offene-punkte.md`](../offene-punkte.md) unter derselben Nummer.

**O1 bis O11**

1. **Meilensteine (O1).** Empfehlung: die Liste aus dem Konzept, 46 Marken. Eine Marke gilt ab
   einer Wiederholung bei dieser Last, in Kilogramm; Klimmzüge, Dips und Muscle-Up ohne
   Hilfsgewicht; relativ zum Körpergewicht nur mit Gewichtseintrag.
2. **Mindestdaten für einen Trend (O2).** Empfehlung: wie vorgeschlagen, 2 gegen 2 ab vier
   Einheiten, 3 gegen 3 ab sechs. Darunter heisst die Gruppe «neu».
3. **Plausibilitätsfrage (O3).** Empfehlung: ab dem 1,5-Fachen der höchsten je erfassten Last der
   Übung; ohne früheren Satz ab 200 kg; bei Zeit ab dem Doppelten.
4. **Eigene Übungen (O4).** Empfehlung: 100, 70/30, 60/20/20; ein Hauptmuskel, höchstens zwei
   Nebenmuskeln.
5. **Muskelfarben (O5).** Empfehlung: Schultern `#e07606`, Bizeps `#a443c2`, Rumpf `#a89f1c`; der
   Quadrizeps bleibt. Bild: `mockups/bilder/o5-muskelfarben.webp`.
6. **Bestehende Daten (O6).** Empfehlung: eine eigene Datenbank für die neue App. Die alte wird
   nie angefasst und nie gelöscht. Jede Installation startet nach dem Update im Onboarding.
   **Trainings aus der bisherigen App erscheinen in der neuen nicht.**
7. **Obergrenze der Pläne (O7).** Empfehlung: Sie fällt weg.
8. **Schrift (O8).** Empfehlung: DM Sans, mitgeliefert. Sie hat keine Ziffern fester Breite;
   Zahlen in einer Spalte stehen rechtsbündig, das Komma nicht immer exakt untereinander.
9. **Trendregel (O9).** Empfehlung: die neue Regel von K3, mit dem Median statt des Durchschnitts,
   und dem Band auf der gezeigten Zahl («steigt» ab +2,1 %, «fällt» ab −2,1 %).
10. **Pause rückwirkend (O10).** Empfehlung: ja, bis zum Montag der Vorwoche; keine Obergrenze,
    Home sagt, seit wann sie läuft.
11. **Farbstärke am Körper (O11).** Empfehlung: wie vorgeschlagen. «Steigt» wächst bis +8 %,
    «hält» und «neu» hellgrün, «fällt» Amber in einer Stärke.

**Aus der Bestandsaufnahme**

12. **Alte Backups.** Empfehlung: Die neue App lehnt sie mit einem Satz ab und ändert nichts.
13. **Alte Daten sichern.** Empfehlung: eine Zeile in den Einstellungen, nur auf Geräten mit alter
    Datenbank; sie schreibt die Datei der bisherigen App. Das weicht vom Vorschlag in K14 ab: Das
    Backup der neuen App trägt die alten Daten nicht.
14. **«Daten dieser App löschen».** Empfehlung: ja, als letzte Zeile der Einstellungen, in zwei
    Schritten; gelöscht wird nur die neue Datenbank.
15. **Einheit pro Übung.** Empfehlung: Der Satz merkt sich die Einheit, in der er eingegeben
    wurde; die Einheit einer Übung ist die ihres letzten Satzes. lb mit bis zu zwei Dezimalstellen.
16. **Zeit-Übungen.** Empfehlung: Plank und die anderen Halteübungen werden Zeit-Übungen (die
    Liste kommt in Block 3a); «Hilfsgewicht» bleibt.
17. **«Zur Gruppe gehören».** Empfehlung: eine Regel für alles, ab einem Anteil von 20.
18. **Vergangene Trainings.** Empfehlung: in WP4 keine Liste; die letzten sieben Tage über
    «Training nachtragen», Älteres im Detail der Übung.
19. **Zwei-Tap-Regel.** Empfehlung: Sie zählt bis zum Screen oder Sheet, in dem man die Funktion
    bedient (Vertrag §15).
20. **Schreibweise eines Satzes.** Empfehlung: Last zuerst, «80 kg × 8».
21. **«Kopf» in den Einstellungen.** Empfehlung: keine Zeile in WP4.
22. **Namen der Gruppen.** Empfehlung: die Wörter der App («Rumpf», «Beinbeuger und Gesäss»,
    «Unterarme»).
23. **Eigene Übung ändern oder löschen.** Empfehlung: bleibt in WP4, wie es ist (geht nicht).
24. **Schriftgrössen.** Empfehlung: die Skala 40, 28, 22, 17, 15, 13, 11; kein Text unter 11 px.
25. **Die zwölf Mockups.** Sind sie so abgenommen? Nenn die Nummer des Screens, wo nicht.
26. **«Backup-Schutz»** (aus D202). Empfehlung: nicht in WP4, ausser du sagst, was er sein soll.
27. **Der Plan.** Neun Sessions statt sechs; Datenweg und Onboarding in Block 1, der Kern der
    Streak in Block 2. Einverstanden?
28. **Der Vertrag.** Nimmst du ihn an? Nenn den Paragrafen, wo nicht.
29. **Der Satz unter dem Namen der App.** Empfehlung: «Dein Körper zeigt, wo du stehst.» statt
    «Sieh, wohin dein Leben steuert.»
30. **Mehrere Übungen auf einmal hinzufügen** (zeigt Mockup 05, nennt das Konzept nicht).
    Empfehlung: ja, antippen setzt einen Haken, ein Knopf fügt alle hinzu.
31. **Oben auf Pläne, Erfolge und Einstellungen.** Empfehlung: die dunkle Bühne wie auf Home, damit
    die weisse Uhr lesbar bleibt.
32. **Wann ein Plan gespeichert wird.** Empfehlung: jede Änderung sofort, Löschen mit
    «Rückgängig»; heute gibt es einen Knopf «Speichern».

Dazu 14 Annahmen (A1 bis A16 ohne A2 und A12, die Fragen wurden; `offene-punkte.md`, Teil C). Sie gelten, wenn du nichts dazu
sagst. Die drei, die man am ehesten anders erwartet: Prozentzahlen mit einer Dezimalstelle (A1),
ein Training pro Tag (A3), und die App öffnet nach jedem Neuladen auf Home (A14).

## 6. Was der nächste Block braucht

Der nächste Block ist **1a: neue Hülle, eine Gestaltung, randlos** (`plan.md`).

- **Deine Antworten**, mindestens auf die Fragen 5, 6, 8, 24, 27 und 28. Ohne sie beginnt 1a nicht.
- **Eine frische Session** auf `claude/momentum-wp4` mit der ersten Nachricht:
  «Lies `docs/wp4/prompts/prompt-wp4-gym-rework.md`, `docs/wp4/plan.md` und
  `docs/wp4/stop-berichte/stop-0.md` und führe Block 1a aus.» Darunter deine Antworten.
- **Das Repo `Hnd7k02/Momentum-preview` in dieser Session**, für den Vorschau-Build. Es besteht;
  die Session muss es angehängt bekommen.
- Für später: dein iPhone-Modell und die iOS-Version (Block 2b, Bildrate).

Zwei Dinge solltest du wissen, bevor 1a beginnt:

- **Auf `claude/momentum-wp4` läuft kein Workflow.** `verify-wp3.yml` nennt nur den Branch von
  WP3. Block 1a legt `verify-wp4.yml` an.
- **Die Vorschau bekommt eine eigene Datenbank**, damit sie auf deinem iPhone die Daten der
  WP3-Vorschau nicht berührt.
