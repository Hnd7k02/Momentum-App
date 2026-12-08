# WP4 – Mockups der noch nicht gezeichneten Screens

Stand: 8. Dezember 2026, Block 0. Kein Produktcode: Die Seiten sind von Hand gebaute Entwürfe mit
Beispielwerten. Sie zeigen, wie die Screens aus `design.md`, Abschnitt 8, im Stil der drei finalen
Screens aussehen könnten, und sind die Vorlage für die Abnahme am STOP 0.

Anders als die drei finalen Entwürfe unter `../design/` sind diese Seiten fliessend gebaut: dieselbe
Datei füllt 320, 393 und 430 Pixel Breite. Schriftgrössen, Farben und Abstände folgen dem Vorschlag
in `../vertrag.md`; wo er von den finalen Entwürfen abweicht (kein Text unter 11 px, Zahlen mit
Komma), steht es dort.

## Die Screens

Jede Zeile ist eine Datei; ein Zustand steht hinter `#` in der Adresse. Die Bilder liegen unter
`bilder/` als `<Name>-<Breite>.webp` in den Breiten 393, 430 und 320.

| Nr. | Screen | Datei und Zustände | Was man sieht |
|---|---|---|---|
| 01 | Home | `home.html`, `#leer`, `#laeuft`, `#pause` | Nachbau des finalen Home, fliessend; die Seite scrollt unter dem Dock. Leer: Körper neutral, Striche, ein Satz. Läuft: «Training fortsetzen». Pause: Home sagt, seit wann sie läuft (Frage 10, 10b). |
| 02 | Planwahl | `planwahl.html` | Sheet nach «Training starten»: die eigenen Pläne mit einem Tap, darunter «Freies Training». |
| 03 | Pläne | `plaene.html`, `#leer` | Liste der Pläne, je Zeile Duplizieren und Starten, unten «Neuer Plan» als zweite Stufe. Leer: «Ersten Plan erstellen» als Hauptknopf. |
| 04 | Plan-Editor | `plan-editor.html`, `#geloescht` | Name, Übungen mit Ziehgriff (eine Zeile angehoben), «Übung hinzufügen». Nach dem Wischen: «Rückgängig». |
| 05 | Übungssuche | `uebungssuche.html`, `#suche`, `#eigene` | Suchfeld, Filter für Muskel und Gerät, zuletzt genutzt zuerst, mehrere auf einmal hinzufügen (nicht im Konzept, Frage 30). Suche nach «bauch». Eigene Übung mit Art, Haupt- und Nebenmuskeln und der Verteilung, die daraus entsteht. |
| 06 | Erfolge | `erfolge.html`, `#leer` | Streak mit zwölf Wochenkacheln (voll, gehalten, Pause, laufend), volle Wochen, «Als Nächstes», Vitrine (erreicht klar, offen verschleiert), letzte Rekorde. |
| 07 | Abschluss | `abschluss.html`, `#frei` | Körper mit den heute trainierten Muskeln, Dauer, Sätze, Rekorde, Stand der Woche, «Fertig». Frei: «Als Plan speichern». |
| 08 | Alle Muskelgruppen | `muskelgruppen.html` | Die zehn Zeilen mit den fünf Zuständen (steigt, hält, fällt, neu, nicht trainiert), dazu eine Zeile, die verblasst; sortierbar. |
| 09 | Einstellungen | `einstellungen.html`, `#pause` | Wochenziel, Pause, Einheit, Sprache und Messanzeige direkt in der Zeile; Nachtragen, Körpergewicht, Backup und Credits öffnen ihre Zeile. Dazu «Daten der früheren Version sichern», die nur auf einem Gerät steht, das die alte Datenbank noch hat (Frage 13). |
| 10 | Onboarding | `onboarding.html`, `#2`, `#gewaehlt`, `#3`, `#kg` | Willkommen, Wochenziel, Einheit. Nichts ist vorausgewählt; der Knopf wartet und sagt, worauf. |
| 11 | Training, drei Satzarten | `training.html`, `#zeit`, `#frage` | Körpergewicht mit Zusatzlast und Aufwärmsatz, Zeit in Sekunden, und die Rückfrage bei einem Tippfehler (K6, K8). |
| 12 | Nachtragen | `nachtragen.html` | Sheet aus den Einstellungen: Tag der letzten sieben wählen, dann Plan oder frei (K11). |

Die Screens 11 und 12 stehen nicht in `design.md`, Abschnitt 8. Sie sind dazugekommen, weil K6
(Rückfrage), K8 (drei Übungstypen) und K11 (Nachtragen) sonst nirgends gezeichnet wären.

## Die Bilder bei 393 px

**Home**

<img src="bilder/01-home-393.webp" width="250" alt="01-home"> <img src="bilder/01-home-leer-393.webp" width="250" alt="01-home-leer"> <img src="bilder/01-home-laeuft-393.webp" width="250" alt="01-home-laeuft"> <img src="bilder/01-home-pause-393.webp" width="250" alt="01-home-pause">

**Planwahl, Pläne**

<img src="bilder/02-planwahl-393.webp" width="250" alt="02-planwahl"> <img src="bilder/03-plaene-393.webp" width="250" alt="03-plaene"> <img src="bilder/03-plaene-leer-393.webp" width="250" alt="03-plaene-leer">

**Plan-Editor**

<img src="bilder/04-plan-editor-393.webp" width="250" alt="04-plan-editor"> <img src="bilder/04-plan-editor-geloescht-393.webp" width="250" alt="04-plan-editor-geloescht">

**Übungssuche**

<img src="bilder/05-uebungssuche-393.webp" width="250" alt="05-uebungssuche"> <img src="bilder/05-uebungssuche-suche-393.webp" width="250" alt="05-uebungssuche-suche"> <img src="bilder/05-uebungssuche-eigene-393.webp" width="250" alt="05-uebungssuche-eigene">

**Erfolge**

<img src="bilder/06-erfolge-393.webp" width="250" alt="06-erfolge"> <img src="bilder/06-erfolge-leer-393.webp" width="250" alt="06-erfolge-leer">

**Abschluss**

<img src="bilder/07-abschluss-393.webp" width="250" alt="07-abschluss"> <img src="bilder/07-abschluss-frei-393.webp" width="250" alt="07-abschluss-frei">

**Alle Muskelgruppen, Einstellungen**

<img src="bilder/08-muskelgruppen-393.webp" width="250" alt="08-muskelgruppen"> <img src="bilder/09-einstellungen-393.webp" width="250" alt="09-einstellungen"> <img src="bilder/09-einstellungen-pause-393.webp" width="250" alt="09-einstellungen-pause">

**Onboarding**

<img src="bilder/10-onboarding-1-393.webp" width="250" alt="10-onboarding-1"> <img src="bilder/10-onboarding-2-393.webp" width="250" alt="10-onboarding-2"> <img src="bilder/10-onboarding-2-gewaehlt-393.webp" width="250" alt="10-onboarding-2-gewaehlt">

**Onboarding, Einheit**

<img src="bilder/10-onboarding-3-393.webp" width="250" alt="10-onboarding-3"> <img src="bilder/10-onboarding-3-gewaehlt-393.webp" width="250" alt="10-onboarding-3-gewaehlt">

**Training: Körpergewicht, Zeit, Rückfrage**

<img src="bilder/11-training-typen-393.webp" width="250" alt="11-training-typen"> <img src="bilder/11-training-zeit-393.webp" width="250" alt="11-training-zeit"> <img src="bilder/11-training-frage-393.webp" width="250" alt="11-training-frage">

**Nachtragen**

<img src="bilder/12-nachtragen-393.webp" width="250" alt="12-nachtragen">

Schmal und breit, als Probe: Home, Training und Übungssuche bei 320 und 430 px.

<img src="bilder/01-home-320.webp" width="200" alt="01-home-320"> <img src="bilder/11-training-typen-320.webp" width="200" alt="11-training-typen-320"> <img src="bilder/05-uebungssuche-320.webp" width="200" alt="05-uebungssuche-320"> <img src="bilder/01-home-430.webp" width="270" alt="01-home-430"> <img src="bilder/11-training-typen-430.webp" width="270" alt="11-training-typen-430"> <img src="bilder/05-uebungssuche-430.webp" width="270" alt="05-uebungssuche-430">

## Muskelfarben (O5)

`o5-muskelfarben.html` legt für Schultern, Quadrizeps, Bizeps und Rumpf je drei Werte nebeneinander:
heute, Variante A und Variante B, jeweils auf der Bühne, auf Hell, als Balken und direkt neben der
Farbe, mit der man sie verwechseln könnte. Die Zahl darunter ist der gemessene Farbabstand. Die
Frage dazu steht in `../offene-punkte.md` unter O5.

<img src="bilder/o5-muskelfarben.webp" width="760" alt="O5: drei Muskelfarben neben Grün, Amber und Violett">

## Was die Bilder nicht entscheiden

- Die Beispielwerte erzählen einen Tag: Donnerstag, 10. Dezember, Push A als zweites Training der
  Woche bei Wochenziel vier. Davor stehen drei Trainings: Pull A am Dienstag, 8., Beine am Samstag,
  5., und Push A am Donnerstag, 3. Dezember. Planwahl und Nachtragen zeigen denselben Donnerstag
  vor dem Training, Abschluss und Erfolge denselben Tag danach. Die Werte sind erfunden; Namen,
  Geräte und Gruppen der eingebauten Übungen und die Treffer der Suche stehen so im Katalog.
- Ein Rekord vergleicht wie K1 mit dem besten Satz bisher (Frage 34): 80 × 9 ist ein Rekord, weil
  der beste Satz 80 × 8 war.
- Die Verteilungen (Bankdrücken 70/20/10, Klimmzüge 65/25/10) sind Beispiele, nicht die kuratierten
  Werte des Katalogs.
- «Kopf» steht in `design.md` bei den Einstellungen, ist hier aber nicht gezeichnet: Die App kennt
  keine Kopf-Varianten (Frage im STOP-0-Bericht).
- Der Beginn «Letzte Woche» im Zustand `einstellungen.html#pause` (die Pause läuft dann ab dem
  Montag der Vorwoche) zeigt den Vorschlag zu O10 und gilt nur, wenn Dario ihn annimmt.
- Der Schimmer um einen leuchtenden Muskel ist hier ein weichgezeichnetes zweites Bild. In der App
  darf über dem Körper nichts weichzeichnen (D146, D185); wie der Schimmer dort entsteht, klärt
  Block 2 mit einer Messung.
- Wo eine Seite ein Mass braucht, für das der Vertrag noch keinen Wert nennt (der Radius der
  Wochenkacheln auf «Erfolge», 9 px; die Höhe eines Tages im Nachtragen, 64 px), steht es in ihrem
  eigenen Stil und ist ein Entwurf.

## Körperbilder

Die Bilder unter `img/` kommen aus dem echten Modell der App (`public/models/momentum-body.glb`),
mit dem Licht des Viewers und ohne Tonabbildung, in den Farben des Vertrags (`../vertrag.md`, §2.3
und §8): die drei Zustandsfarben der Bühne, die Körperfarbe und der Ton für den Rest neben einer Auswahl
(`--body-rest`).
`home.html` und der erste Onboarding-Schritt nutzen die Bilder aus `../design/img/`.

| Bild | Zeigt |
|---|---|
| `koerper-leer` | nichts trainiert |
| `koerper-abschluss` | Abschluss eines Push-Trainings: Brust steigt, Schultern und Trizeps halten, der Rest in `--body-rest` |
| `koerper-zustaende` | steigt (kräftig und schwach), hält, fällt an einer Figur |
| `koerper-hinten` | dieselbe Lesart von hinten |
| `koerper-verblassen-10`, `-14`, `-18`, `-21` | dieselbe Brust an Tag 10, 14, 18 und 21 ohne Training (K3) |
| `koerper-ruecken`, `koerper-rumpf` | der Ausschnitt oben rechts im Training: der Rücken bei den Klimmzügen mit Rekord, der Rumpf beim Plank |

Ein Bild mit `-schein` ist die Schicht für den Schimmer: nur die leuchtenden Gruppen, flach.

## Werkzeug

Aus dem Wurzelordner des Repos, nach `npm ci`. Beide Skripte brauchen Playwright und Chromium, wie
sie in einer Cloud-Session vorinstalliert sind, und einen Server im Wurzelordner:

```
python3 -m http.server 8765
node docs/wp4/mockups/werkzeug/standbilder.mjs [Teil des Namens]   # Körperbilder unter img/
node docs/wp4/mockups/werkzeug/screenshots.mjs [Teil des Namens]   # Bilder unter bilder/
```

`screenshots.mjs` prüft jede Seite in jeder Breite und meldet: seitliches Überlaufen, Text unter
11 px, abgeschnittener Text, Text ausserhalb des Bildes, Tippflächen unter 44 px (gemessen samt
einem eingerückten `::before`; die eine Ausnahme ist eine Reihe aus sieben unter 375 px), verdeckten
Text und Text, den ein Rand abschneidet. Für die letzten beiden steht zuerst jede Fläche, die
scrollt, und die Seite selbst an ihrem Ende: Was dann unter dem Dock, einem Fuss oder einer
Fussleiste liegt, erreicht man nie. Text unter dem Schleier eines Sheets zählt nicht, und eine
Meldung mit «Rückgängig» verdeckt nichts auf Dauer. Stand dieses Commits: 28 Seiten in drei
Breiten, alle ohne Befund.

`mockup.css` und `mockup.js` gehören nur zu diesen Seiten. Die Schrift unter `fonts/` ist DM Sans
(SIL Open Font License 1.1, `fonts/OFL.txt`); ob die App sie bekommt, ist O8.
