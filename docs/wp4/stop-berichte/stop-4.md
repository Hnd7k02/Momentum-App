# WP4 – STOP 4

Stand: Nacht vom 9. auf den 10. Dezember 2026, im Nachtlauf ohne Halt. Block 4 nach `plan.md`:
«Pläne» als Karten, ein Plan als Ort mit eigener Adresse, die Planwahl vor dem Training, die
Übungssuche mit Filtern und Mehrfachwahl, die eigene Übung mit ihrer Verteilung, Ziehen und
Wischen in Plan und Training (K9), dazu sechs Einträge im Katalog. Was der Block entschieden hat,
steht als **D239** in `docs/decisions.md`.

Kurz vorweg:

- **Das Modell.** Gebaut hat **Claude Fable 5.2**, in einer Session, ohne Agenten für eine
  Entscheidung.
- **Es wurde nicht angehalten** (dein Auftrag). Die Fragen unten sind nach meiner Empfehlung
  gebaut; bei jeder steht, was sich ändert, wenn du anders antwortest.
- **Die Vorschau** wird am Ende des Nachtlaufs veröffentlicht, nicht je Block
  (`review-nacht-2026-12-10.md`).
- **Die Commits von 4:** `7bcda7c` (Pläne, Plan, Planwahl, Suche, eigene Übung), `1a4814a`
  («Als Nächstes» mit Griff und Wischen, sechs Katalog-Einträge, die Tests), `54c7563` (die
  beiden Suites und vier Fehler, die sie gefunden haben), `ee8f9dd` (ein fünfter Fehler, eine
  Prüfung wartet), dazu dieser Bericht mit D239 und den Bildern.

## 1. Was gebaut ist

1. **«Pläne» als Karten** (Mockup 03). Je Plan eine Karte: Name, Anzahl Übungen, die ersten
   Übungen, «Zuletzt gestartet …» oder «Noch nie gestartet». Ein Tipp öffnet den Plan; auf der
   Karte stehen «Starten» und «Duplizieren». Wischen nach links löscht den Plan, mit
   «Rückgängig»; mit der Tastatur löscht die Entf-Taste. Unten steht «Neuer Plan», immer
   erreichbar. Ohne Plan sagt der Screen, was ein Plan ist, und bietet «Neuer Plan» an.
2. **Ein Plan ist ein Ort** (Mockup 04, Vertrag §15) mit der Adresse `#/plans/<id>`. Zurück
   geht Plan → Pläne → Home, mit dem Knopf wie mit der Geste. Der Name steht auf der Bühne und
   wird dort getippt; darunter die Übungen als Zeilen mit Griff, Name und Verteilung.
   - **Es gibt kein «Sichern».** Jede Änderung ist sofort gespeichert. Ein **neuer** Plan
     (`#/plans/new`) wird gespeichert, sobald er einen Namen und eine erste Übung hat; vorher
     ist er ein Entwurf, der beim nächsten «Neuer Plan» wieder dasteht.
   - **Sortieren:** am Griff (sechs Punkte) ziehen. **Entfernen:** die Zeile nach links wischen,
     mit «Rückgängig» an derselben Stelle.
   - **Der zweite Weg** (Vertrag §13): ein Tipp auf den Griff öffnet «Nach oben», «Nach unten»,
     «Entfernen»; auf der Tastatur bewegen die Pfeiltasten eine Zeile.
   - «Plan löschen» löscht sofort und bietet «Rückgängig» an – derselbe Plan kommt zurück.
   - «Training starten» steht unten, sobald der Plan eine Übung hat.
3. **Die Planwahl** (Mockup 02). «Training starten» auf Home fragt, sobald es einen Plan gibt:
   die Pläne, der zuletzt gestartete zuerst, darunter «Freies Training» – wie im Mockup. (Hier
   stand bis zum Nachtlauf «‹Freies Training› zuoberst»: ein Fehler des Berichts, nicht der
   App.) Ohne Plan
   öffnet der Knopf wie bisher das freie Training. «Training fortsetzen» fragt nie.
   - Läuft heute schon ein Training, geht ein zweiter Start dort weiter (D128) und sagt es:
     «Heute läuft schon ein Training. Es geht dort weiter.»
4. **Die Übungssuche** (Mockup 05, K9). Ein hohes Sheet mit fester Höhe, ohne Griff; das
   Suchfeld hat sofort den Fokus. Zwei Filterzeilen: **Muskelgruppe** und **Art der Last**.
   Ohne Suchwort: «Zuletzt genutzt», dann alle Übungen von A bis Z. **Mehrfachwahl:** Zeilen
   anhaken, «3 hinzufügen» – im Plan wie im Training. Was schon dabei ist, sagt «Schon dabei».
   Findet die Suche nichts, bietet sie «Eigene Übung» an, mit dem Suchwort als Namen.
5. **Die eigene Übung** (K2). Name, Hauptgruppe, bis zu zwei weitere, Art der Last. Darunter
   steht als Karte, **was die Wahl ergibt**: der Balken und die Legende der Verteilung – 100,
   70/30 oder 60/20/20. Niemand tippt eine Prozentzahl.
6. **«Als Nächstes» im Training** (K9, Vertrag §10). Die Zeilen haben denselben Griff: ziehen
   sortiert, wischen entfernt die Übung für heute (mit ihren Sätzen, mit «Rückgängig»), ein
   Tipp auf den Griff öffnet die drei Schritte. «Davor» hat keine Griffe.
   - **Die Reihenfolge gehört dem Tag.** Bei einem Training nach Plan steht sie in der Session;
     der Plan selbst bleibt, wie er ist, und startet morgen in seiner Reihenfolge.
7. **Sechs Einträge im Katalog** (jetzt 140): **Muscle-up**, und fünf Halteübungen auf Zeit –
   **Seitstütz, Hollow Hold, L-Sitz, Wandsitzen, Hängen an der Stange**. «Schulterdrücken
   Langhantel» und «Military Press» finden das Überkopfdrücken.
8. **Sheets stehen auf der Farbe des Grundes** (Vertrag §9), mit weissen Karten und Feldern
   darauf und einem Kreuz als weisser Scheibe von 44 px – auch die Sheets aus 3b.

## 2. Was geprüft ist und wie

| Prüfung | Ergebnis |
|---|---|
| `npx tsc -b` | Exit 0 |
| `npm run test` | Exit 0 – 92 Dateien, 1436 Tests |
| `plans.mjs` (Browser, 320/360/393/430) – **neu** | 304 von 304 |
| `exercise-search.mjs` – neu geschrieben | 194 von 194 |
| `workout.mjs` | 277 von 277 |
| `wp4-shell.mjs` | 263 von 263 |
| `muscles.mjs` | 170 von 170 |

**`plans.mjs`** übernimmt für die Pläne, was `wp3/wp3-sheets.mjs` und `wp3/back-sheets.mjs`
hielten, und prüft neu: Pläne leer und gefüllt; ein neuer Plan mit sechs Übungen in neun Tipps;
Ziehen am Griff mit echten Touch-Ereignissen; Pfeiltasten; das Sheet des Griffs und Zurück;
Wischen mit «Rückgängig»; ein kurzes Wischen tut nichts; Zurück Plan → Pläne → Home; die Karte;
Duplizieren; eine Karte wegwischen und zurückholen; Entf-Taste; die Planwahl und Zurück; einen
Plan starten; im Training ziehen, wischen, «Nach oben» – **die Session trägt die Reihenfolge
des Tages, der Plan ist unverändert**; ein zweiter Start setzt fort und sagt es; «Plan löschen»
mit «Rückgängig»; der Entwurf eines neuen Plans nach Zurück; eine unbekannte Plan-Adresse führt
zu «Pläne». Jeder Zustand bei 320, 360, 393 und 430: nichts abgeschnitten, jede Bedienfläche
44 px, **jeder Text an seinen Pixeln 4,5:1**.

**`exercise-search.mjs`** ist für das neue Sheet neu geschrieben: Fokus im Feld beim Öffnen, die
Höhe des Sheets, Tippen Taste für Taste behält den Fokus, die Filter, der leere Zustand mit
«Eigene Übung», Mehrfachwahl, «Schon dabei», «Zuletzt genutzt» nach einem gespeicherten Satz,
Englisch.

Neu in den Unit-Tests: `planScreens.test.tsx` (15 Fälle), `rowGestures.test.ts` (10), vier Fälle
zur Reihenfolge in `workoutScreen.test.tsx`, vier zu `orderSessionExercises`, dazu Adressen,
Wiederherstellen eines Plans, «zuletzt gestartet», «zuletzt genutzt».

**Fehler, die die Suites gefunden haben – alle fünf in der App behoben:**

1. **Ein Tipp auf den Griff direkt nach einem Wischen tat nichts.** Das Merkzeichen des
   Wischens wurde nur bei einem Druck neben dem Griff zurückgesetzt.
2. **Ein Plan konnte seine Adresse verlieren.** Wurde er gespeichert, während das Such-Sheet
   noch schloss, traf das Umschreiben der Adresse den Eintrag des Sheets; Zurück führte dann zu
   `#/plans/new`. Jetzt wartet das Umschreiben, bis keine Schicht mehr offen ist.
3. **Ein Buchstabe im Namen eines neuen Plans konnte überschrieben werden**, wenn er getippt
   wurde, während der Katalog noch lud. Der Entwurf steht jetzt, bevor der Katalog geladen ist.
4. **Der Hinweis «Heute läuft schon ein Training» verschwand sofort**, weil das öffnende
   Training schwebende Hinweise abräumt. Er kommt jetzt, sobald das Training steht.
5. **Das Feld für Zusatzgewicht hiess «Körpergewicht in Kilogramm»** (für den Screenreader).
   Der Filter der Suche hatte das Wort «Körpergewicht» für die Art der Last bekommen, und das
   Feld im Satz las denselben Text. `workout.mjs` hat es gefunden; das Feld hat jetzt eigene
   Wörter und heisst wieder «Zusatzgewicht» (`ee8f9dd`).

**Umgestellte Prüfungen – keine Schwelle gesenkt:**

1. `catalogue.test.ts`, `search.test.ts`: festgeschriebene Tabellen folgen dem Katalog (140
   Einträge; 70/42/28 nach Art der Last; die Trefferlisten dreier Suchen um die neuen Einträge
   ergänzt). Die sechs neuen Einträge sind als eigene Tabelle festgeschrieben.
2. `gym.test.ts`, «die 49 Einträge vor Block 7D»: Die Prüfung zählte alles, was nicht aus 7D
   stammt; sie nimmt jetzt auch die sechs neuen Ids aus und hält für die 49 dasselbe fest.
3. `workout.mjs` und `wp4-shell.mjs` gehen die Pläne an ihren neuen Elementen ab (Karte, Ort,
   Adresse) und tippen in der Suche «1 hinzufügen».
4. `plans.mjs` (neu, in den ersten Läufen): Die Suite vergleicht Ids statt Namen (gespeicherte
   Planzeilen tragen den Katalog-Namen), scrollt eine Zeile in die Mitte, bevor sie wischt (bei
   320 lag sie unter der Leiste am Fuss), und wartet bis zu zwei Sekunden auf den Entwurf.
5. `wp4-shell.mjs`, «zwei Tipps: einen Plan bearbeiten, duplizieren oder löschen»: Die Prüfung
   zählte die Knöpfe des Plans in dem Moment, in dem sein Ort stand – bevor der Plan aus dem
   Speicher gelesen war –, und war im ersten Lauf rot (262 von 263). Sie wartet jetzt auf die
   erste Zeile des Plans und zählt dann dasselbe.

**Nur im Session-Browser geprüft** (Chromium, Touch-Ereignisse aus dem Browser selbst): das
Ziehen, das Wischen, die Tastatur über dem Such-Sheet. Auf dem iPhone ungeprüft – Abschnitt 5.

## 3. Bilder

Unter `docs/wp4/stop-berichte/bilder-4/`, am Build dieses Blocks:

| Bild | Was es zeigt | Mockup daneben |
|---|---|---|
| `393-planwahl.webp` | die Planwahl | `mockups/bilder/02-planwahl-393.webp` |
| `393-plaene.webp` | «Pläne» mit Karten | `03-plaene-393.webp` |
| `393-plaene-leer.webp` | «Pläne» ohne Plan | `03-plaene-leer-393.webp` |
| `393-plan.webp` | ein Plan mit sechs Übungen | `04-plan-editor-393.webp` |
| `393-plan-neu.webp` | ein Plan im Entstehen | – |
| `393-zeile-schritte.webp` | das Sheet des Griffs | – |
| `393-suche.webp` | die Suche ohne Suchwort | `05-uebungssuche-393.webp` |
| `393-suche-treffer.webp` | die Suche mit Suchwort und Auswahl | `05-uebungssuche-suche-393.webp` |
| `393-eigene-uebung.webp`, `393-eigene-uebung-verteilung.webp` | die eigene Übung, leer und mit Verteilung | `05-uebungssuche-eigene-393.webp` |
| `393-training-als-naechstes.webp` | «Als Nächstes» mit Griffen | – |

Dazu bei 320: `320-plaene`, `320-plan`, `320-suche`, `320-eigene-uebung`, `320-planwahl`; bei
430: `430-plaene`, `430-plan`, `430-suche`, `430-planwahl`.

**Abweichungen von den Mockups:**

- **Bühne und Grund** sind die der App (D206): Violett und heller Grund, nicht das dunkle Blau
  der Entwürfe.
- **Mockup 04** zeigt den Zustand «gelöscht» als eigene Zeile im Plan; gebaut ist der Hinweis
  am Fuss mit «Rückgängig», wie überall in der App.
- **Mockup 05** zeigt drei Arten der Last; die App hat vier (mit «Hilfsgewicht», K8 und D130)
  und zeigt alle vier.
- **Mockup 05, eigene Übung:** 60/25/15 im Entwurf, **60/20/20** in der App (D220 legt die drei
  Verteilungen fest). Die Legende steht ohne Prozentzeichen, wie im Entwurf.
- **«Neuer Plan»** steht unten fest im Screen statt nur am Ende der Liste.

## 4. Annahmen und Fragen

Gebaut nach der Empfehlung; je Frage steht, was sich sonst ändert.

1. **Die Reihenfolge eines freien Trainings wird nicht gespeichert.** Die Griffe sortieren die
   Seite; nach einem Neuladen stehen die Übungen in der Reihenfolge, in der ihre ersten Sätze
   geschrieben wurden. Ein freies Training hat keinen Plan-Abzug, in dem die Reihenfolge stehen
   könnte. *Anders:* ein neues Feld an der Session (die Reihenfolge der Übungen des Tages) – das
   ist eine Änderung an dem, was gespeichert wird, und deshalb deine Entscheidung. Empfehlung:
   speichern, sobald du es sagst; der Aufwand ist klein, solange nur Vorschau-Daten existieren.
2. **Die Verteilungen der sechs neuen Einträge** sind mein Vorschlag:
   | Übung | Verteilung |
   |---|---|
   | Muscle-up | Rücken 50, Trizeps 30, Brust 20 |
   | Seitstütz | Rumpf 100 |
   | Hollow Hold | Rumpf 100 |
   | L-Sitz | Rumpf 80, Trizeps 20 |
   | Wandsitzen | Quadrizeps 80, Beinbeuger/Gesäss 20 |
   | Hängen an der Stange | Unterarme 70, Rücken 30 |
   *Anders:* je Eintrag eine Zeile im Katalog; solange niemand die Übung trainiert hat, ändert
   sich sonst nichts.
3. **Mehrfachwahl auch im Training.** Dort ist es für eine einzelne Übung ein Tipp mehr
   (anhaken, «1 hinzufügen»). *Anders:* im Training fügt ein Tipp auf die Zeile sofort hinzu und
   schliesst das Sheet; Mehrfachwahl nur im Plan.
4. **Ein gespeicherter Plan darf leer werden.** Er bleibt stehen, lässt sich nicht starten und
   steht nicht in der Planwahl. *Anders:* die letzte Übung lässt sich nicht entfernen, oder der
   Plan wird mit ihr gelöscht.
5. **«Plan löschen» fragt nicht nach**, sondern löscht und bietet «Rückgängig» an (wie das
   Wischen). *Anders:* eine Rückfrage vor dem Löschen – ein Sheet mehr.
6. **Ein neuer Plan ist gespeichert, sobald er Namen und erste Übung hat.** Vorher ist er ein
   Entwurf im Speicher des Geräts bis zum Schliessen der App. *Anders:* ein Knopf «Plan
   anlegen» – dann gäbe es doch ein «Sichern».
7. **Die Karten stehen in der Reihenfolge, in der die Pläne angelegt wurden**; die Planwahl
   sortiert nach dem letzten Start. *Anders:* auch die Karten nach dem letzten Start – dann
   springen sie nach jedem Training.
8. **Der Filter «Muskelgruppe» geht nach der Hauptgruppe** einer Übung, wie die Suche (D188).
   *Anders:* nach jeder Gruppe ab einem Fünftel – dann steht Bankdrücken auch unter «Trizeps».
9. **Vier Arten der Last als Filter** (Gewicht, Körpergewicht, Hilfsgewicht, auf Zeit).
   *Anders:* drei wie im Mockup, «Hilfsgewicht» unter «Körpergewicht».
10. **«Eigengewicht» und «Körpergewicht».** Der Katalog nennt das Gerät «Eigengewicht», der
    Filter die Art der Last «Körpergewicht». Beide Wörter stehen in der App. *Anders:* eines für
    beides – sag welches.
11. **Entfernen aus «Als Nächstes» nimmt die Sätze von heute mit** (mit «Rückgängig»). Eine
    Übung ohne Satz verschwindet einfach. *Anders:* eine Übung mit Sätzen lässt sich nicht
    wegwischen.
12. **«Davor» hat keine Griffe.** Was erledigt ist, wird nicht umsortiert. *Anders:* Griffe in
    beiden Listen.
13. **Der zweite Weg ist der Tipp auf den Griff** (ein Sheet mit drei Schritten) und die
    Pfeiltasten. *Anders:* sichtbare Pfeile in jeder Zeile – enger bei 320.
14. **Der Grund der Sheets** ist jetzt überall die Farbe des Grundes, das Kreuz eine Scheibe von
    44 px. Das ändert auch die Sheets aus 3b («Stimmt das?», «Als Plan speichern»). *Anders:*
    weisse Sheets wie vorher, nur die Suche auf dem Grund.
15. **Offen, nicht gebaut:** Liegt das Sheet des Griffs über dem Training, stehen für den
    Screenreader zwei Knöpfe gleichen Namens in der Seite (das Training darunter ist nicht
    stillgelegt). Das behebe ich mit dem eigenen Review am Ende, wenn die Zeit reicht; sonst
    steht es im Review als offen.

## 5. Auf dem iPhone prüfen

1. **Ziehen am Griff** (Plan und «Als Nächstes»): Folgt die Zeile dem Finger ohne Ruckeln?
   Scrollt die Seite **nicht** mit, solange der Finger auf dem Griff liegt? Rücken die anderen
   Zeilen zur Seite?
2. **Wischen nach links:** Löst es erst ab einem Drittel der Zeile aus? Kommt es der
   Zurück-Geste vom linken Rand in die Quere? Steht «Rückgängig» über der Leiste am Fuss?
3. **Die Suche:** Öffnet die Tastatur sofort? Bleibt «3 hinzufügen» über der Tastatur sichtbar?
   Scrollen die Filterzeilen waagrecht, ohne dass das Sheet mitgeht?
4. **Die eigene Übung:** Verdeckt die Tastatur die Karte mit der Verteilung? Lässt sich bis zum
   Knopf scrollen?
5. **Die Planwahl:** «Training starten» → Sheet → Plan. Steht das Training sofort, mit der
   ersten Übung des Plans auf der Bühne?
6. **Zurück:** Plan → Pläne → Home mit der Geste vom Rand, ohne dass ein Schritt übersprungen
   wird; aus der Suche zurück in den Plan, ohne dass der Plan seine Adresse verliert.
7. **Ein Plan im Entstehen:** Namen tippen, zurück, «Neuer Plan» – steht der Name wieder da?
