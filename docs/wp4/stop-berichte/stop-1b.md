# WP4 – STOP 1b

Stand: 9. Dezember 2026. Block 1b nach `plan.md`: Rückbau, Datenweg, Onboarding. Grundlage sind
deine Antworten auf STOP 1a (alle fünf Empfehlungen, D213), die Antworten auf O6 und die Fragen 12
und 13 (D205) und der Nachtrag vom 8. Dezember (`nachtrag-2026-12-08.md`). Was der Block
entschieden hat, steht als D213 bis D217 in `docs/decisions.md`.

Vier Dinge vorweg:

- **Das Modell.** Schritt 1 des Auftrags (die Repos, die Antworten auf STOP 1a, das Vorspulen, die
  Daueranweisung) hat die Session erledigt, die der Zeitplan gestartet hat: Opus 5.5. Die
  Schritte 2 bis 4, also den ganzen Block und den Entwurf dieses Berichts, hat ein Agent mit
  **Claude Fable 5.2 auf Effort «high»** gebaut, wie es der Auftrag verlangt. Jeder Commit des
  Blocks nennt das Modell.
- **Der Lauf wurde kurz vor dem Ende angehalten.** Du hast ihn um 07:27 (06:27 UTC) unterbrochen und die
  Session auf Fable 5.2 umgestellt. Da war der Code gepusht, `npm run verify` ohne Auswahl eben
  grün durchgelaufen und dieser Bericht bis auf die Messwerte geschrieben. Auf deine Antwort «1»
  hat die Session den Stand selbst nachgeprüft und den Bericht abgeschlossen. Welche Effort-Stufe
  die Session dabei hatte, kann sie von innen nicht ablesen. Was die Nachprüfung fand, steht in
  Abschnitt 3 und in den Abweichungen 2, 20 und 21.
- **Bis dahin war der Lauf unbeaufsichtigt.** Der Agent hat nichts gefragt und nach den Dokumenten
  entschieden. Jede Annahme steht unter Abschnitt 4, jede Entscheidung, die du anders wollen
  könntest, als Frage unter Abschnitt 5.
- **Die Vorschau von 1b ist nicht veröffentlicht.** Die Session hatte auf
  `Hnd7k02/Momentum-preview` keinen Zugriff zum Schreiben. `main` steht dort auf `e18cbe8`, dem
  Build von 1a; <https://hnd7k02.github.io/Momentum-preview/> zeigt also höchstens 1a, nicht 1b.
  Was fehlt und was du tun musst, steht unter Abschnitt 2.

## 1. Was gebaut ist

1. **Der Rückbau: Momentum ist eine Gym-App** (D215). Heute, Verlauf, Rang, Bereiche, Laufen, der
   Gym-Hub und Minds Sheets sind weg, mit ihnen die Wertung (Kurve, 40/60, Endurance, Abklingen,
   Abstinenz, XP), die Ränge, der Boss, Mind, Laufen, Food und das allgemeine Sport-Log im Kern
   und in der Speicherung, ihre Tests, Golden-Dateien und Fixtures, und 431 von 809 Texten je
   Sprache. In Zahlen:

   | | bei STOP 1a | jetzt |
   |---|---|---|
   | Quelldateien unter `src/` (ohne Tests) | 231 | 148 |
   | Zeilen darin | 48 391 | 26 988 (−44 %) |
   | Testdateien, Zeilen mit ihren Fixtures | 149, 36 421 | 76, 13 777 |
   | Tests | 2499 | 1192 |
   | Texte je Sprache | 809 | 378 |
   | Stores | 19 | 8 |
   | Dateien unter `.github/fixtures/` | 61, 6,4 MB | 4, 0,3 MB |
   | Browser-Suites, die laufen | 3 von 44 | 6 von 6 |

2. **Der Datenweg** (D214, `datenweg.md`, Weg a):
   - **Eine eigene Datenbank `momentum-gym`**, Schema 6, acht Stores in einem Schritt angelegt:
     Einstellungen, Snapshots, Übungen, Pläne, Sessions, Sätze, Gewicht, Pausen. Es gibt keine
     Migration. Die alte Datenbank `momentum` wird von keinem Build von WP4 mit einer Version
     geöffnet, also nie angelegt, nie umgebaut, nie beschrieben und nie gelöscht.
   - **Ein Snapshot trägt drei Dinge:** das Wochenziel, das Nachtrag-Fenster (ein Tag zurück) und
     die Kennzahl von heute. Der erste entsteht am Ende der Einführung. Ein Tag davor hat keine
     Konfiguration, und für ihn lässt sich nichts schreiben.
   - **Backup-Format 4:** die acht Sammlungen, jeder Datensatz geprüft, die Datei gegen sich
     selbst geprüft (ein Satz gehört zu einem Training der Datei und seines Tags, ein Tag hat ein
     Training). Zwei Exporte desselben Stands sind dieselben Bytes.
   - **Ein altes Backup (Format 1 bis 3) wird abgelehnt**, ganz, und nichts ändert sich. Die App
     sagt: «Dieses Backup stammt aus der früheren Version von Momentum. Die neue App kann es nicht
     übernehmen.»
   - **«Daten der früheren Version sichern»** steht in den Einstellungen nur auf einem Gerät, das
     die alte Datenbank hat. Die Zeile schreibt die Datei, die der alte Build geschrieben hätte,
     Byte für Byte (Format 3, Schema 5, neunzehn Sammlungen), und liest die alte Datenbank dafür
     nur. Die Datei heisst `momentum-backup-fruehere-version-DATUM.json`.
   - **Die Vorschau erkennt sich an einer Angabe des Builds** (`VITE_MOMENTUM_PREVIEW=1`), nicht
     mehr am Namen der Datenbank, und öffnet `momentum-gym-preview-1b`.
   - **Die App hat keine Pläne** und bereitet keine vor.
3. **Die Einführung, Variante A** (D216): Willkommen, Wochenziel, Einheit, «Alles bereit», dann
   Home. Die Texte sind die des Nachtrags §3, Wort für Wort. Nichts ist vorausgewählt: sieben
   Marken und zwei Einheiten ohne Auswahl. «Weiter» wartet: Der Knopf nimmt den Tipp an und sagt
   darüber, warum («Wähle zuerst ein Wochenziel.»). Der Stern ist der Pfad des Icons, das Glas hat
   den Weichzeichner, die Schrift ist die Systemschrift. Gespeichert wird einmal, bei «Zu Home».
   Die alte Einführung mit ihren sieben Schritten und vier Ausnahmen ist weg.
4. **Die Einstellungen** haben das Wochenziel (sieben Marken) und die Einheit statt der Bereiche
   und Fragen, dazu wie bisher Pause, Backup, Sprache, Messanzeige, Quellen und, nur in der
   Vorschau, «Einführung ansehen» als Probelauf, der nichts speichert.
5. **Ein Fehler im Service Worker ist behoben** (D217). Er betraf jedes Update, nicht nur dieses:
   Ein neuer Worker füllte seinen Cache über den HTTP-Cache des Browsers. GitHub Pages lässt
   Dateien zehn Minuten gelten; wer innerhalb dieser zehn Minuten zweimal ein Update bekam, blieb
   nach «Neu laden» auf der alten Seite stehen. Der Worker holt seine Dateien jetzt am Cache
   vorbei. Gefunden hat es die Prüfung des Updates, seit sie die Builds ausliefert, wie Pages es
   tut.
6. **Die Prüfungen:** sechs Browser-Suites für die Gym-App (`onboarding`, `exercise-search`,
   `update-in-place`, `wp4-shell`, `body-reach`, `body`), `npm run verify` ohne Auswahl läuft
   wieder durch, und `verify-wp4.yml` läuft bei jedem Push auf `claude/momentum-wp4`.
7. **Die Dokumente:** `CLAUDE.md` ist neu geschrieben für das, was 1b entfernt hat (661 Zeilen
   statt 789), `HANDOVER.md` ist neu und kurz; die Übergabe von WP3 liegt ganz unter
   `docs/wp3/HANDOVER-vor-wp4.md`. `README.md` und `scripts/verify/README.md` sind nachgeführt.

Die Screens von 1a (Home, Pläne, Erfolge, Muskelgruppen, das Training) tun, was sie in 1a taten;
sie lesen jetzt aus der neuen Datenbank. Streak, Kennzahl K1 und die neuen Zustände kommen mit 2a
und 2b.

## 2. Wo man es sieht

**Die Vorschau von 1b: nicht veröffentlicht.**

- **Der Stand dort:** `main` von `Momentum-preview` steht auf `e18cbe8`, dem Build von 1a (gelesen
  mit `git ls-remote`). Ob Pages ihn ausgeliefert hat, konnte die Session nicht sehen: Die Adresse
  ist aus ihr nicht erreichbar. Öffnet die Vorschau auf Home mit der violetten Bühne, ist es 1a.
- **Warum 1b fehlt:** Das Repo ist dieser Session nicht freigegeben. Sie ist der Lauf eines
  Zeitplans, und ein solcher Lauf kann kein Repo nachträglich hinzunehmen. Ein Probe-Push in Schritt 1
  des Auftrags wurde mit 403 abgelehnt; eine Anfrage an die API von GitHub für dieses Repo
  beantwortete die Umgebung mit «für diese Session nicht freigegeben, nicht erneut versuchen».
  Der eine Versuch am Ende, den fertigen Build als Vorspulen auf `main` zu pushen, endete
  ebenso mit 403.
- **Was bereitlag:** der Build von 1b mit der Datenbank `momentum-gym-preview-1b`, als ein Commit
  über `e18cbe8`, also ein reines Vorspulen von `main`. Aus dem Klon heraus, ausgeliefert wie
  Pages, geprüft: Die Einführung öffnet sich und endet auf Home, es gibt genau die eine Datenbank
  (Schema 6, acht Stores), «Einführung ansehen» steht in den Einstellungen, «Training starten»
  öffnet ein Training, kein Fehler auf der Seite. Er lag nur im Arbeitsverzeichnis der Session
  und ist mit ihr weg; er lässt sich genau so wieder herstellen:
  1. `Momentum-App` auf dem Commit `545b2fa` auschecken (er liegt auf `claude/momentum-wp4`),
     `npm ci`.
  2. `VITE_MOMENTUM_DB=momentum-gym-preview-1b VITE_MOMENTUM_PREVIEW=1 npx vite build --base=/Momentum-preview/ --outDir <ordner> --emptyOutDir`
  3. In `Momentum-preview` auf `main` (`e18cbe8`): `assets/` durch die Dateien des Builds ersetzen
     (ohne `*.map`), `sw.js` weglassen wie bisher, in der eigenen `index.html` die zwei Adressen
     auf `assets/index-cnYs4_-0.js` und `assets/index-BRVIQQeL.css` setzen, das README nachführen,
     committen, pushen. Heissen die zwei Dateien so, ist es derselbe Build.
- **Was du tun musst**, eines von beiden:
  1. Ein neuer Chat auf claude.ai, in dem **beide** Repos von Anfang an gewählt sind
     (`Hnd7k02/Momentum-App` und `Hnd7k02/Momentum-preview`), mit dem Auftrag: «Bau die Vorschau
     von STOP 1b nach `docs/wp4/stop-berichte/stop-1b.md`, Abschnitt 2, und spule `main` von
     `Momentum-preview` darauf vor.» Das dauert wenige Minuten.
  2. Oder den Zeitplan dort neu anlegen, mit beiden Repos, damit die nächsten Blöcke ihre
     Vorschau selbst veröffentlichen können. Der Zeitplan von heute hängt an einer Session, die
     nur `Momentum-App` beschreiben darf.

  Bis dahin gibt es von 1b nur die Bilder und den Code.

**Die Bilder** liegen in [`bilder-1b/`](bilder-1b/), bei 320, 393 und 430 px, doppelt aufgelöst:

| Bild | Was |
|---|---|
| `{breite}-onboarding-1-willkommen` | die erste Seite |
| `{breite}-onboarding-2-frage-1` und `-3-frage-1-gewaehlt` | das Wochenziel, ohne Auswahl und mit 4 |
| `{breite}-onboarding-4-frage-2` und `-5-frage-2-gewaehlt` | die Einheit, ohne Auswahl und mit kg |
| `{breite}-onboarding-6-fertig` | «Alles bereit.» |
| `{breite}-home-empty` | Home nach der Einführung, vor dem ersten Training |
| `{breite}-einstellungen` | die Einstellungen der Gym-App |
| `393-einstellungen-fruehere-daten` | die Einstellungen nach dem Update von der Live-App, mit «Daten der früheren Version sichern» (einfach aufgelöst) |
| `393-backup-abgelehnt` | ein altes Backup, abgelehnt (einfach aufgelöst) |

![Willkommen bei 393 px](bilder-1b/393-onboarding-1-willkommen.webp)
![Das Wochenziel bei 393 px, mit 4 gewählt](bilder-1b/393-onboarding-3-frage-1-gewaehlt.webp)

Die Vorlage zum Vergleich: `docs/wp4/design/bilder/onboarding-a-*-393.webp`.

**Der Code:** `Hnd7k02/Momentum-App`, Branch `claude/momentum-wp4-block-1b`, die Commits nach
`2ea4390`; `claude/momentum-wp4` ist darauf vorgespult.

| Commit | Was |
|---|---|
| `50e2b09` | die Screens von WP3 entfernt |
| `74b3738` | die eigene Datenbank, der Kern ohne Wertung, Backup-Format 4, die Einführung |
| `c03fb38` | Texte, Tokens, Icons und Helfer ohne Leser entfernt |
| `833bbe6` | der Service Worker (D217) |
| `3bc9441` | die Browser-Suites neu, die von WP3 geparkt, Workflow und Fixtures |
| `9a13001` | `CLAUDE.md`, `HANDOVER.md`, D213 bis D217 |
| `004d397` | der Entwurf dieses Berichts und seine Bilder, wie der angehaltene Lauf sie liess |
| `545b2fa` | zwei Prüfungen von `wp4-shell` warten auf das, was sie dann lesen (Abweichung 20) |
| der Commit danach | dieser Bericht, fertig, mit den zwei fehlenden Bildern |

## 3. Was geprüft ist und wie

| Was | Wie | Ergebnis |
|---|---|---|
| Typprüfung | `tsc -b` | endet mit 0 |
| Tests | `npm run test`, gelesen am Exit-Code | endet mit 0: 79 Testdateien, 1192 Tests, keiner übersprungen. Bei STOP 1a waren es 2499: Die Tests der Wertung, der Ränge, des Boss, von Mind, Laufen, Food und der Migrationen sind mit ihrem Gegenstand gegangen; neu sind die der Datenbank, des Formats 4, des alten Exports, der Schreibregel und der Einführung |
| Build | `npm run build` | endet mit 0; das Skript der App hat 416 kB (bei 1a 505 kB), das des Körpers 878 kB |
| Kontraste der Tokens | `contrast.test.ts` | wie in 1a, dazu die Einführung: weisse Schrift an jedem Stopp des Verlaufs, auf dem Vollton-Glas, die violette Schrift auf dem weissen Knopf und der gewählten Marke |
| Regeln der Gestaltung | `designRules.test.ts` | kein Farbwert ausserhalb `tokens.css`; `backdrop-filter` nur in `features/onboarding/`; die Tokens der Einführung liest keine andere Datei |
| Die Einführung im Browser | `onboarding.mjs`, Chromium, 320, 360, 393 und 430 px, dazu 320 × 568, mit Sicherheitsrändern (59 und 34 px), mit «Transparenz reduzieren» und auf Englisch | 358 von 358. Jede Seite in jedem Zustand: nicht breiter als der Screen, nichts abgeschnitten, jede Bedienfläche 44 px, keine Schrift unter 11 px. Nichts vorausgewählt; der wartende Knopf sagt, warum; bis «Zu Home» ist nichts gespeichert; danach stehen Ziel, Einheit und ein Snapshot von heute da; keine Datenbank der alten App entsteht; der Probelauf der Vorschau lässt jeden Store Byte für Byte |
| Kontrast an den Pixeln | dieselbe Suite | jede Zeile gegen die Mitte **und** gegen das hellste Zehntel ihres Grunds: mindestens 4,72:1, mit und ohne Sicherheitsränder. Auf dem Entwurf las «Frage 1 von 2» 2,98:1 und die Zeilen in den Glaskarten 3,0 bis 3,4 (Abweichung 1) |
| Das Update von der Live-App | `update-in-place.mjs`: der Build von `f42823f` (das, was Pages heute ausliefert) mit einem vollen Gerät, dann dieser Build an derselben Adresse, ausgeliefert wie Pages | 31 von 31. «Neue Version verfügbar», «Neu laden» einmal, die Einführung öffnet sich; `momentum` ist Byte für Byte, was es war, vor und nach jedem Schritt; nichts ist übernommen; «Daten der früheren Version sichern» schreibt die Datei, die der Live-Build selbst schrieb, Byte für Byte; drei alte Backups (Format 3, der Export des Live-Builds, Format 1) werden mit dem einen Satz abgelehnt und ändern keine der zwei Datenbanken; der Weg zurück: der Live-Build, wieder ausgeliefert, findet seine Datenbank mit jeder Zeile und lehnt ein Backup der Gym-App als neuer ab |
| Die Hülle | `wp4-shell.mjs`, vier Breiten | 184 von 184, dreimal hintereinander, nachdem zwei Prüfungen gehärtet sind (Abweichung 20): wie in 1a, jetzt über die neue Einführung eingerichtet und mit Daten in der neuen Datenbank; dazu die Einstellungen eines frischen Geräts |
| Die Übungssuche | `exercise-search.mjs` | 115 von 115 |
| Der Körper | `body.mjs` gegen den Dev-Server; `body-reach.mjs`: jede Gruppe mit dem Finger erreichbar, ein Raster von Tipps bei jeder Breite | `body` 97 von 97; `body-reach` 12 von 12 (46 Minuten) |
| Alle zusammen | **`npm run verify` ohne Auswahl**, der Lauf des Agenten auf `9a13001` (05:21 bis 06:22 UTC) | **endet mit 0**: sechs Suites, 797 von 797 Prüfungen, kein bekanntes Rot |
| Die Nachprüfung | nach dem Anhalten, von der Session selbst: `tsc -b`, `npm run test`, `npm run build`, dann `npm run verify` mit allen Suites ausser `body-reach` | `tsc -b`, Tests und Build enden mit 0 (79 Testdateien, 1192 Tests). Die Suites: 784 von 785, das eine Rot in `wp4-shell` («Ansicht wechseln»), ein Wettlauf in der Prüfung, nicht in der App (Abweichung 20). Nach der Korrektur `wp4-shell` dreimal 184 von 184. **`body-reach` hat die Nachprüfung nicht wiederholt**: Ihr Ergebnis stammt aus dem Lauf des Agenten; seither ist unter `src/` nichts geändert (`git diff 9a13001 -- src` ist leer) |
| Workflow | `verify-wp4.yml` beim Push auf den Branch: Typprüfung, Tests, die Builds, fünf Suites (ohne `body-reach`) | grün auf `9a13001` (GitHub Actions, Lauf `48235371816`) und auf `004d397` (Lauf `48243933661`): Typprüfung, Tests, die drei Builds, die fünf Suites. Auf `545b2fa`, dem letzten Commit vor diesem Bericht (Lauf `48247728140`): grün, 79 Testdateien, 785 von 785 Prüfungen in den fünf Suites, `wp4-shell` 184 von 184. Die Läufe auf dem Commit dieses Berichts stehen in GitHub Actions |

**Nur im Session-Browser geprüft, nicht auf einem iPhone.** Alles aus STOP 1a gilt weiter: keine
Kamera-Insel und kein Home-Balken in Chromium, `black-translucent` wirkt nur auf dem
Home-Bildschirm von iOS, Inter statt SF, kein WebKit. Für 1b heisst das:

- **Das Glas mit Weichzeichner und das Leuchten des Sterns** sind in Chromium gemessen und
  angeschaut. Wie WebKit beides zeichnet, zeigt nur dein iPhone.
- **Die Uhr der Statusleiste steht in der Einführung über der hellen Ecke** des Verlaufs, wie im
  Entwurf. Aus den Pixeln des Session-Browsers gerechnet liest Weiss dort 2,0 bis 2,5:1 (Frage 2).
- **Zeilenumbrüche.** «Willkommen bei Momentum» und «Wie oft trainierst du pro Woche?» stehen in
  zwei Zeilen; mit SF können sie anders fallen.
- **Das Update selbst lässt sich auf dem iPhone vor dem Go-live nicht proben:** Die Vorschau hat
  keinen Service Worker und eine eigene Adresse.

**Nicht gelaufen:** die 31 Skripte unter `scripts/verify/wp3/`. Sie sind geparkt, nicht
geprüft (Abweichung 6).

## 4. Abweichungen und Annahmen

**Die Einführung**

1. **Der Grund weicht vom Entwurf ab, jede Stelle nach Messung** (Nachtrag §2, Regel 3: den Grund
   vertiefen, nie die Schrift verkleinern; D216):
   - Der Verlauf ist `#9c88f4`, `#6a5ae6` bei 150 px, `#5645df` bei 230 px, `#4a3fcf` bei 72 %,
     `#2f2899` statt `#9c88f4`, `#6f5fe8` 40 %, `#4a3fcf` 75 %, `#2f2899`. Das Licht des Icons
     bleibt in den ersten 150 px oben links, bei Statusleiste, Zurück-Knopf und Stern; darunter
     ist der Grund etwas tiefer als die Bühne der App, weil eine Glaskarte aufhellt, was hinter
     ihr liegt.
   - Der Verlauf liegt auf der Seite und scrollt mit ihr, damit eine Zeile auf einem kurzen Screen
     auf demselben Stück Grund steht wie auf einem langen.
   - Alle kleine Schrift ist weiss; den zweiten Ton des Entwurfs (86 %) gibt es nicht.
   - Eine nicht gewählte Marke ist ein Ring ohne die Füllung von 12 % (ihre Ziffer las 3,9:1). Die
     Scheibe hinter einem Icon ist zu 8 % gefüllt statt zu 16 %; das erste Icon ist das Mint der
     Bühne `#a3f5cb` statt `#7ff0b4`.
   - Ohne Weichzeichner und mit «Transparenz reduzieren» ist eine Karte der Vollton `#675dd2` der
     Bühne (5,16:1), nicht Weiss zu 22 % über dem Verlauf, wie der Nachtrag sagt (4,17:1).
2. **Die Schriftgrössen sind die Stufen des Vertrags, und die meisten liegen unter dem Mass des
   Entwurfs.** Der Nachtrag sagt: ein Mass des Entwurfs mal 1,365 ist das Mass in der App. Der
   Vertrag kennt nur die Stufen 40, 28, 22, 17, 15, 13 und 11. Gebaut ist jede Grösse auf einer
   Stufe, die Reihenfolge des Entwurfs bleibt; bis auf die zwei grössten liegt jede auf der Stufe
   *unter* dem gerechneten Mass. Der Entwurf des Berichts und D216 sagten «auf die nächste Stufe
   und nie darunter»; das stimmte nicht und ist berichtigt.

   | Stelle | Entwurf | mal 1,365 | gebaut |
   |---|---|---|---|
   | «Willkommen bei Momentum», «Alles bereit.» | 28 | 38,2 | 40 |
   | «kg», «lb» | 30 | 41,0 | 40 |
   | Titel der zwei Fragen | 24 | 32,8 | 28 |
   | Knopf | 17 | 23,2 | 22 |
   | Titel der drei Punkte, «Trag dein erstes Training ein. …» | 14 | 19,1 | 17 |
   | Zeile unter dem Titel einer Frage | 13,5 | 18,4 | 17 |
   | «Frage 1 von 2», Ziffern der Marken, «Wochenziel 4× · Kilogramm», der Grund über dem Knopf | 13 | 17,7 | 17 |
   | Text der drei Punkte | 12,5 | 17,1 | **15** |
   | Satz unter den Marken, «Kilogramm» und «Pfund», «Alles bleibt auf deinem iPhone.», «Danach öffnet sich Home.» | 12 | 16,4 | **15** |

   Die zwei letzten Zeilen sind die, bei denen die nächste Stufe 17 wäre und 15 gebaut ist. Mit 15
   passt «Willkommen» bei 320 px ohne Scrollen auf den Screen (Bild `320-onboarding-1-willkommen`);
   wie hoch die Karte dort mit 17 würde, ist nicht ausprobiert. Unter 375 px Breite sind die Titel
   eine Stufe kleiner (28 und 22, «kg» 28). Keine Schrift ist verkleinert worden, um einen
   Kontrast zu erreichen (Frage 7).
3. **Texte, die der Nachtrag nicht nennt,** sind die des Entwurfs: «Frage 1 von 2», «Kilogramm»,
   «Pfund», «Wochenziel 4× · Kilogramm», «Danach öffnet sich Home.», «Mit einem Training ist die
   Woche voll.» (Ziel 1), «Wähle zuerst ein Wochenziel.», «Wähle zuerst eine Einheit.». **Ein Satz
   ist von mir:** «Ab einem Training ist die Woche gehalten, mit 2 voll.» für das Ziel 2, wo das
   Muster «Ab 1 Trainings» ergäbe. Englisch ist nach dem Muster der App übersetzt.
4. **Der Satz unter den Marken sagt die Regel von K4** (gehalten ab der Hälfte, aufgerundet), die
   der Kern erst in 2a bekommt. Bis dahin rechnet die Einführung die Hälfte selbst; 2a lässt sie
   den Kern lesen.
5. **«Weiter» wartet als Knopf, der sich tippen lässt.** Er ist nicht ausgeschaltet: Ein
   ausgeschalteter Knopf kann nicht sagen, warum. Er sieht zurückgenommen aus, meldet sich einem
   Screenreader als nicht verfügbar, mit dem Grund als Beschreibung, und der Tipp zeigt den Grund
   über dem Knopf.

**Der Rückbau**

6. **31 Skripte von WP3 sind geparkt, nicht neu gebaut** (`scripts/verify/wp3/`, mit ihrem
   alten Gerüst): 22 Suites und 9 Skripte für Bilder und Messungen einzelner Etappen. Ihre
   Screens stehen noch (das Training, Muskelgruppen und das Sheet, die Pläne, die Pause), und
   jeder bekommt in einem späteren Block seine neue Form; dort wird die Suite aus der geparkten
   neu gebaut. Sie heute an Screens anzupassen, die 2b bis 5 ersetzen, wäre Arbeit
   für den Papierkorb gewesen. `scripts/verify/README.md` sagt, welcher Block welche nimmt. Bis
   dahin halten die Unit-Tests und `wp4-shell` diese Screens, nicht mehr die Suites von WP3.
   Siebzehn Suites ohne Gegenstand und die einmaligen Belege einzelner Etappen sind gelöscht.
7. **Die sechzehn Schritte des Inventars sind zu drei Etappen zusammengefasst**, jede mit
   `tsc -b` und `npm run test` bei 0 (`50e2b09`, `74b3738`, `c03fb38`), nicht sechzehnmal. Die
   Schritte 8 bis 13 (Dienste, Kern, Datenweg) hängen über die Typen des Modells aneinander; ein
   grüner Stand dazwischen hätte Zwischenstücke gebraucht, die der nächste Schritt wieder
   entfernt.
8. **Der Pausenplaner bleibt**, obwohl bis 2a nichts eine Pause liest (Frage 4). Der Satz, eine
   Streak breche in der Pause, ist gestrichen, weil K10 das Gegenteil sagt.
9. **Was noch liegt, obwohl es kaum oder nicht gelesen wird:** die Kennzahl von vor D150 in
   `core/gym/performance.ts` (kein Tag der neuen Datenbank erreicht sie; sie geht mit K1 in 2a);
   `core/streaks` mit der Wochen-Streak von WP3 als Ausgangspunkt für K4; die Tokens
   `--accent-edge`, `--accent-ring`, `--shadow-row`, `--space-12`, `--state-*` und
   `--stage-up/hold/down`, die 2b und 3a brauchen; Texte, deren Schlüssel nach Verschwundenem
   heissen (`gymHub.muscles.*`, `error.day.title`, `gym.session*`); einige Exporte ohne Leser,
   die schon vor WP4 so waren.
10. **Home zählt «Diese Woche» gegen das Ziel von heute**, nicht gegen das des Montags. Nach einer
    Zieländerung mitten in der Woche unterscheiden sich die zwei bis zum nächsten Montag. K4 sagt
    «gilt ab der nächsten Woche»; das baut 2a im Kern und 2b auf Home.

**Der Datenweg**

11. **Die Prüfung des Updates baut `f42823f`, nicht `e30becd`.** Der Auftrag nennt `e30becd`; das
    ist der Stand vor WP3. Live ist seit dem 19. November `f42823f` (die letzte Veröffentlichung
    von Pages, nachgesehen über die API von GitHub). Die Prüfung nimmt, was dein iPhone heute hat.
12. **Die Vorschau sucht als alte Daten `momentum-preview`,** die Datenbank der Vorschau von WP3,
    nie `momentum`: Beide liegen im selben Browser unter derselben Adresse, und die Vorschau soll
    die Daten der Live-App nicht einmal lesen. Die Datenbank der Vorschau von 1a
    (`momentum-gym-preview-1a`) liest und löscht niemand.
13. **Die alte Datenbank findet die App über die Liste des Browsers** (`indexedDB.databases()`).
    Ein Browser ohne sie (Safari vor 14, Firefox vor 126) bekommt die Zeile nicht angeboten; die
    Daten bleiben, wo sie sind. Eine alte Datenbank mit anderem Schema als 5 nennt die App
    unlesbar und lässt sie, wie sie ist.
14. **Schema 6 und Format 4 zählen weiter**, statt bei 1 neu zu beginnen: So hält kein Build eine
    neue Datei für eine ältere.
15. **Der erste Snapshot gilt ab dem Tag der Einführung** (Annahme A10 des Plans). Ein Training
    «gestern» lässt sich am ersten Tag deshalb nicht nachtragen.
16. **Die Einheit ist eine Einstellung wie bisher** (D130), keine Angabe am Satz. «Am Gerät
    schaltest du pro Satz um.» stimmt erst mit Block 3a (Frage 3).

**Der Service Worker**

17. **D217 flickt den neuen Worker, nicht den, der live ist.** Das Update *zur* Gym-App macht der
    neue Worker, es ist also in Ordnung. Der Weg *zurück* zur Live-App innerhalb von zehn Minuten
    nach einem Update kann denselben Fehler treffen, weil dann der alte Worker installiert. Die
    Prüfung leert vor dem Weg zurück den HTTP-Cache und zeigt ihn damit so, wie er nach den zehn
    Minuten ist (Frage 5).

**Der Lauf**

18. **`Momentum-preview` war nicht beschreibbar** (Abschnitt 2).
19. **Der Lauf wurde angehalten, bevor er fertig war** (oben, «vorweg»). Die Session hat danach
    nichts neu gebaut: Unter `src/` ist seit `9a13001` nichts geändert.

**Was die Nachprüfung fand**

20. **Zwei Prüfungen von `wp4-shell` lasen die Seite einen Moment zu früh** (`545b2fa`). Beide
    stammen aus 1a, beide sind Wettläufe in der Prüfung, nicht Fehler der App:
    - «Pläne» zählte die Zeile des Plans, sobald der Ort stand, bevor die Pläne aus dem Speicher
      gelesen waren. **Auf dem Stand von STOP 1a war sie auf GitHub dreimal hintereinander rot**
      (Läufe `48166715311`, `48169459580` und `48225319902`, der letzte auf `claude/momentum-wp4`
      nach dem Vorspulen von heute früh). STOP 1a nennt nur den ersten, grünen Lauf auf
      `b709c87`; die zwei roten Läufe von gestern Abend kamen nach dem Bericht.
    - «Ansicht wechseln» las den Knopf «Hinten», sobald der Körper «hinten» meldete. Während der
      Körper dreht, meldet er aber die Ansicht, in der sein Winkel noch steht. Einmal rot auf 1a,
      einmal in der Nachprüfung.

    Beide warten jetzt auf das, was sie dann lesen: die Zeile des Plans, und dass der Körper
    angekommen ist. Die Schwelle keiner Prüfung ist geändert.
21. **Zahlen im Entwurf des Berichts berichtigt:** 31 geparkte Skripte statt 30; unter
    `.github/fixtures/` liegen 4 Dateien (3 mit Daten und ein README); die Tests mit ihren
    Fixtures haben 13 777 Zeilen, nicht 13 654. Dieselben drei Zahlen sind in `HANDOVER.md`
    nachgeführt, der Satz zur Schrift in D216.
22. **Eine Beobachtung, kein Fehler von 1b:** Tippt man auf «Hinten», springt die Marke des
    Umschalters während der Drehung zurück auf «Vorne» und steht erst am Ende wieder auf
    «Hinten». Im Session-Browser gemessen: «Hinten» nach 3 ms, «Vorne» nach 110 ms, «Hinten»
    nach 308 ms; nach dem Code steht dazwischen auch «Seite», der Session-Browser zeichnet dafür
    zu wenige Bilder. Der Umschalter folgt dem Winkel des Körpers, damit er auch beim Drehen mit
    dem Finger stimmt; `BodyViewer.tsx` ist seit WP3 unverändert, es ist also auch live so.
    Vorgemerkt für 2b, der den Umschalter auf Home nach `final-home` fertig baut (Abschnitt 6).

## 5. Fragen

Antworte mit den Nummern. «Alle Empfehlungen» genügt, wo du einverstanden bist.

1. **Der Grund der Einführung.** Der vertiefte Verlauf, weisse kleine Schrift, Ringe statt
   gefüllter Marken und der Vollton `#675dd2` ohne Weichzeichner (Abweichung 1). Empfehlung: so
   lassen. Wirkt die Mitte der Seite auf dem iPhone zu dunkel, sag es; heller geht dort nur mit
   grösserer oder fetterer Schrift in den Karten.
2. **Die Uhr über der hellen Ecke.** In der Einführung steht die weisse Uhr der Statusleiste im
   Licht oben links, wie im Entwurf; gerechnet sind das 2,0 bis 2,5:1. Empfehlung: auf dem iPhone
   ansehen. Liest sie schlecht, beginnt das Licht erst unter der Statusleiste, und hinter der Uhr
   steht das Violett der Bühne (5,10:1). Die Einführung sieht man einmal; ich habe den Entwurf
   deshalb nicht von mir aus geändert.
3. **«Am Gerät schaltest du pro Satz um.»** Der Satz steht, wie festgelegt, und stimmt erst mit
   Block 3a. Empfehlung: stehen lassen. Ausser dir sieht ihn bis zum Go-live niemand, und 3a ist
   vor dem Go-live.
4. **Der Pausenplaner bis Block 5.** Man kann eine Pause planen, und bis 2a bewirkt sie nichts;
   den Schalter «Pause» nach K10 baut Block 5. Empfehlung: sichtbar lassen. 2a gibt der Pause
   ihre Leser (K3, K4), und ein Planer, der verschwindet und wiederkommt, ist mehr Umbau als
   Nutzen. Die Alternative: bis Block 5 ausblenden.
5. **Der Flicken am Service Worker und die Live-App** (Abweichung 17). Soll der Einzeiler von D217
   vor dem Go-live auch in die Live-App, damit ein Weg zurück auf einen Worker trifft, der ihn
   hat? Empfehlung: ja, als eigener erster Schritt von Block 6, den du anordnest; bis dahin
   nichts. Ohne ihn gilt: Nach einem Go-live zehn Minuten warten, bevor man zurückgeht.
6. **Die Vorschau.** Keine Entscheidung, aber deine Hand: einer der zwei Wege aus Abschnitt 2,
   sonst kann auch 2a nicht veröffentlichen.
7. **Die kleine Schrift der Einführung** (Abweichung 2). Der Text der drei Punkte, der Satz unter
   den Marken, «Kilogramm» und «Pfund» und die Zeile über dem Knopf sind 15 px; dein Entwurf
   ergibt 16,4 bis 17,1. Empfehlung: auf dem iPhone neben dem Entwurf ansehen. Wirkt es zu klein,
   hebe ich diese Zeilen auf 17 px: vier Zeilen im Stylesheet, der Kontrast wird neu gemessen, und
   bei 320 px Breite wird «Willkommen» höher und scrollt vielleicht. Die Titel der Fragen (28
   statt 32,8) blieben auch dann, weil der Vertrag zwischen 28 und 40 keine Stufe hat.

## 6. Was der nächste Block braucht

Der nächste Block ist **2a: der Kern** (`plan.md`): K1, K2, K3, K4 und ein Prüfprofil, ohne neue
Oberfläche.

- **Deine Antworten** auf die Fragen oben und was das iPhone zeigt (unten), sobald die Vorschau
  steht. 2a baut keine Oberfläche und kann beginnen, bevor du die Vorschau gesehen hast.
- **Die Antworten auf O2, O4, O9 und Frage 17** hat 2a aus D205.
- **Beide Repos mit Schreibzugriff**, `Hnd7k02/Momentum-App` und `Hnd7k02/Momentum-preview`, und
  den ganzen Verlauf von `Momentum-App` (`git fetch --unshallow`): `npm run verify` baut den
  Live-Stand aus dem Verlauf.
- **Eine frische Session** auf `claude/momentum-wp4`, mit der ersten Nachricht: «Lies `CLAUDE.md`,
  `HANDOVER.md`, `docs/wp4/prompts/prompt-wp4-gym-rework.md`, `docs/wp4/plan.md` und
  `docs/wp4/stop-berichte/stop-1b.md` und führe Block 2a aus.» Darunter deine Antworten.
- **Für 2b vorgemerkt:** der Umschalter Vorne, Seite, Hinten, dessen Marke während einer
  getippten Drehung zurückspringt (Abweichung 22).
- **Für 2a vorgemerkt** (`HANDOVER.md`, «Next work»): K1 ist mit der eigenen Datenbank keine Ära,
  sondern die erste Kennzahl; die Vorschau öffnet dann `momentum-gym-preview-2a`; ein neues Feld
  am Satz (K2) ist eine neue Zeile in der Prüfung des Backups; die Einführung liest «gehalten»
  aus dem Kern.

## 7. Auf dem iPhone prüfen

Die Punkte von 1a sind noch offen und stehen zuerst; sie gehen schon jetzt, wenn die Vorschau den
Build von 1a zeigt. Die Punkte von 1b brauchen die Vorschau von 1b (Abschnitt 2).

**Noch offen aus 1a** (`stop-1a.md`, Abschnitt 7):

1. **Zuerst ohne neues Hinzufügen** die Vorschau öffnen, die schon auf dem Home-Bildschirm liegt:
   Reicht das Violett bis hinter die Insel, oder steht oben ein heller oder schwarzer Balken?
2. **Die Bühne hinter der Insel** auf Home und jedem Ort, auch beim Scrollen: hinter der Uhr immer
   Violett.
3. **Die Schrift der Statusleiste** weiss und gut lesbar.
4. **Das Dock über dem Home-Balken:** frei darüber, am Ende der Seite keine Zeile verdeckt.
5. Dann die Vorschau entfernen, neu hinzufügen, 2 bis 4 noch einmal.

**Neu in 1b:**

6. **Die Einführung öffnet sich von selbst** (die Vorschau beginnt in einer neuen Datenbank).
   Vier Seiten: Liest sich jede Zeile gut, auch in den Glaskarten? Ist die kleine Schrift dort
   gross genug (Frage 7)? Steht nichts abgeschnitten, fällt ein Titel hässlich um?
7. **Die Uhr über der hellen Ecke** auf jeder der vier Seiten (Frage 2).
8. **Das Glas und der Stern:** Die Karten sind weich durchscheinend, nicht milchig und nicht
   fleckig; der Stern leuchtet ruhig. Ändert sich etwas, wenn du eine Marke tippst, ausser der
   Marke und dem Satz darunter?
9. **Nichts vorausgewählt:** Tippe «Weiter» ohne Wochenziel. Steht darüber «Wähle zuerst ein
   Wochenziel.»? Dasselbe bei der Einheit.
10. **Die sieben Marken** mit dem Daumen: Trifft jeder Tipp die gemeinte Zahl?
11. **«Zu Home»** über dem Home-Balken, dann Home, leer; in den Einstellungen stehen dein
    Wochenziel und deine Einheit.
12. **«Einführung ansehen»** in den Einstellungen (nur Vorschau): der Probelauf, der nichts ändert.
13. **«Transparenz reduzieren»** in iOS einschalten und die Einführung ansehen: Die Karten sind
    deckend violett, alles bleibt lesbar.
14. **Ein altes Backup einlesen** (eines aus der Live-App): Es wird mit dem einen Satz abgelehnt.
15. **«Daten der früheren Version sichern»:** Die Zeile erscheint in der Vorschau nur, wenn auf
    dem Gerät noch die Daten der Vorschau von WP3 liegen. Hast du die Vorschau für Punkt 5 entfernt
    und neu hinzugefügt, sind sie weg, und die Zeile fehlt zu Recht. Steht sie da: tippen, die
    Datei in «Dateien» ansehen.

Sag mir bei 1, 7 und 8, was du gesehen hast.

## 8. Nachtrag nach deiner ersten Prüfung auf dem iPhone (9. Dezember)

Die Vorschau von 1b ist seither veröffentlicht (`b571fbf` auf `main` von `Momentum-preview`, von
einer zweiten Session mit beiden Repos). Du hast in der App vom Home-Bildschirm zwei Dinge
gefunden; beide sind korrigiert (D218):

1. **Der Streifen unten in der Einführung.** Die Seite endete um etwa die Höhe der Statusleiste
   über dem unteren Rand. In einer installierten App ist die Seite jetzt so hoch wie das Display
   (`100vh`), ebenso die Einführung und der Grund hinter einem Sheet.
2. **Hell beim festen Ziehen nach unten.** Über dem Anfang jedes Orts liegt jetzt die Farbe der
   Bühne, ein Display hoch: Wie weit man auch zieht, unter der Statusleiste steht Violett. Am
   Ende eines Orts steht der helle Grund der Seite, und ein Zug darüber hinaus zeigt denselben
   Grund; die Einführung zeigt an beiden Enden ihr Violett.

**Geprüft:** `tsc -b` und `npm run test` enden mit 0; `onboarding` 358 von 358, `wp4-shell` 187
von 187 (drei Prüfungen neu: die Farbe über dem Anfang von Home und einem Ort, und dass sich nicht
dorthin scrollen lässt). **Nicht geprüft und nicht prüfbar in der Session:** beides selbst.
Chromium hat weder die kürzere Höhe noch den Zug über den Rand; Punkt 1 ist aus deinem Screenshot
geschlossen, nicht in WebKit gemessen. Ob beides stimmt, zeigt nur dein iPhone, mit einer neu
veröffentlichten Vorschau.

