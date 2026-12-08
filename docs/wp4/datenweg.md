# WP4 – Datenweg (O6)

Stand: 7. Dezember 2026, Block 0. Ein Vorschlag mit Empfehlung; entschieden ist nichts, bis Dario
am STOP 0 antwortet (Fragen 6 und 12 bis 14 in [`offene-punkte.md`](offene-punkte.md)).

Die Aufgabe aus `konzept.md`, K14: Die App startet frisch. Was auf einem Gerät liegt, wird nicht
gelöscht und bleibt exportierbar. Die neue App liest nur noch, was sie braucht.

## 1. Was heute da ist

| Punkt | Stand | Stelle |
|---|---|---|
| Datenbank | eine, Name `momentum`, Schema 5, 19 Stores | `src/storage/db.ts:29-34`, `:104-317` |
| Davon für Gym | 5 Stores: `exercises`, `gymPlans`, `gymSessions`, `gymSets`, `weightEntries` | `src/core/model/index.ts` |
| Geteilt | `settings`, `domains` (trägt das Gym-Wochenziel), `configSnapshots`, `pausePeriods` | ebenda |
| Nur Mind, Laufen, Rang, Food, ruhend | 10 Stores: `questions`, `answers`, `sportsSessions`, `rankEvents`, `profile`, `runs`, `foodEntries`, `foodDays`, `restDays`, `tombstones` | ebenda |
| Backup | Format 3, alle 19 Sammlungen; eine neuere Datei wird abgelehnt, eine ältere immer angenommen | `src/core/backup/format.ts:42-66`, `:343-362` |
| Import | ersetzt alles in einer Transaktion: jeden Store leeren, dann schreiben | `src/storage/services/backupService.ts:184-216`, `db.ts:533-543` |
| Löschen | Kein Weg im Produkt löscht die Datenbank oder einen Store, ausser dem Import. «Zurücksetzen» gibt es nicht. | `db.ts:515-523` (nur Tests) |
| Vorschau | eigene Datenbank über `VITE_MOMENTUM_DB`; «ist Vorschau» heisst heute «Name ist nicht `momentum`» | `db.ts:29-33`, `src/app/preview.ts:14-16` |

Drei Verflechtungen machen «einfach nur die Gym-Stores lesen» teurer, als es klingt:

- **Ein Gym-Satz braucht einen eingeschalteten Bereich `gym` im Snapshot seines Tages.** Das
  Wochenziel ist kein Feld der Einstellungen, sondern der Datensatz des Bereichs
  (`checkInService.ts:176-183`, `configurationService.ts:138-167`).
- **Jeder Snapshot trägt alle Mind-Fragen und die Boss-Gewichte** (`core/config/snapshot.ts:67-131`),
  und der Import verlangt in jedem Snapshot die Liste der Fragen und die der Bereiche, auch leer
  (`format.ts:284-292`); die Boss-Gewichte prüft er nicht.
- **Bestehende Gym-Tage gehören zu zwei alten Ären der Kennzahl** (bester Satz nach Wdh. × Last,
  D84; bester Arbeitssatz mit Median, D150). Wer sie weiter zeigt, muss beide für immer rechnen
  können, und kein Vergleich darf zwei Ären mischen. Der neue Trend «letzte 3 gegen die 3 davor»
  (K3) läge bei jedem bestehenden Nutzer wochenlang quer über dieser Grenze.

## 2. Drei Wege

| | (a) Neue Datenbank | (b) Gleiche Datenbank, Schema 6 | (c) Gleiche Datenbank, gleiches Schema |
|---|---|---|---|
| Was geschieht | Die neue App legt eine eigene Datenbank an. Die alte wird nie zum Schreiben geöffnet. | Ein Upgrade legt neue Stores neben die alten; die alten bleiben liegen. | Nichts ändert sich; die App liest nur die Gym-Stores. |
| Bestehende Installation nach dem Update | leere App, Onboarding in drei Schritten | je nachdem, welche Stores neu sind: leer oder halb übernommen | **nicht frisch:** alte Trainings, Pläne und eigene Übungen erscheinen, gerechnet nach den alten Ären |
| Alte Daten auf dem Gerät | unberührt, Byte für Byte | unberührt, in derselben Datenbank | unberührt, und weiter gelesen |
| Export der neuen App | nur die neuen Daten; die alten über einen eigenen Export (Abschnitt 3) | alte und neue Sammlungen in einer Datei, neues Format | unverändert Format 3 |
| Import einer alten Datei | braucht eine Regel (Abschnitt 3) | **gefährlich:** fehlende Sammlungen gelten als leer, der Import leert die neuen Stores | wird angenommen und gezeigt, mit allen alten Ären |
| Rückweg auf den alten Build | der alte Build findet seine Datenbank, wie er sie verliess | der alte Build scheitert am Öffnen («neuere Daten») | geht; neue Ären versteht der alte Build nicht |
| Risiko beim Update | keines an der Datenbank: kein Upgrade, kein blockiertes zweites Fenster | Upgrade-Transaktion auf jedem Gerät, ein offenes zweites Fenster blockiert sie | die App muss jeden Altzustand tragen: Gym aus, nur Mind, offene Alt-Sport-Frage |
| Was im Code für immer bleibt | nichts von Mind, Rang, Laufen, Food | die alten Stores im Schema und im Backup-Format | alle alten Ären, Bereiche und Fragen in jedem Snapshot, die Prüfung des alten Formats |
| Aufwand | mittel: Schema und Backup-Format neu, dafür kleiner | gross | klein am Anfang, dauerhaft am höchsten |

## 3. Empfehlung: Weg (a), mit einem eigenen kleinen Schema

**Die neue App bekommt eine eigene Datenbank und fasst die alte nie an.**

| Punkt | Vorschlag |
|---|---|
| Name | `momentum-gym`. Die Vorschau bekommt `momentum-gym-preview`, damit sie auf Darios iPhone nicht die Datenbank der WP3-Vorschau öffnet. |
| Schema-Version | **6**, als erste Version der neuen Datenbank. Die Zählung läuft weiter, damit nirgends eine neue Datei für eine ältere gehalten werden kann. |
| Stores | acht: `settings`, `configSnapshots`, `exercises`, `gymPlans`, `gymSessions`, `gymSets`, `weightEntries`, `pausePeriods`. Kein `domains`: Das Wochenziel steht im Snapshot (Konfiguration mit Datum) und als geltender Wert in den Einstellungen. |
| Ären | Der erste Snapshot trägt die Kennzahl K1 und das Nachtrag-Fenster von sieben Tagen ab dem ersten Tag. In dieser Datenbank gibt es keine älteren Tage; die Leser der alten Ären fallen mit dem Rating weg. Die Regel «ein fehlendes Feld ist eine Ära» gilt weiter für alles, was später kommt. |
| Backup-Format | **4**: dieselbe Kennung `momentum-backup`, die acht Sammlungen, strenger geprüft als heute (ein Gym-Satz wird heute fast nicht geprüft). Der alte Build lehnt eine solche Datei als «neuer» ab; das tut er schon heute richtig. |
| Import einer alten Datei (Format 1 bis 3) | **Wird abgelehnt, und nichts ändert sich.** Die App sagt in einem Satz, warum: «Diese Sicherung stammt aus der früheren Version von Momentum. Die neue App kann sie nicht übernehmen.» Die Datei bleibt gültig für den alten Build. |
| Alte Daten exportieren | In den Einstellungen erscheint **nur auf einem Gerät, das die alte Datenbank noch hat,** eine Zeile «Daten der früheren Version sichern». Sie liest die alte Datenbank, ohne sie zu ändern, und schreibt die Datei, die der alte Build geschrieben hätte (Format 3). |
| Löschen | Die neue App löscht die alte Datenbank nie, auch nicht beim Zurücksetzen. |
| «Ist Vorschau» | wird eine eigene Angabe des Builds und hängt nicht mehr am Datenbanknamen (sonst hielte sich die Live-App mit dem neuen Namen selbst für die Vorschau). |

Warum dieser Weg:

1. **Er ist der einzige, der «frisch» wörtlich erfüllt.** Nach dem Update sieht jede bestehende
   Installation dasselbe wie eine neue: Willkommen, Wochenziel, Einheit.
2. **Er ist der sicherste.** Es gibt kein Upgrade auf einem Gerät, das schiefgehen kann, und der
   Rückweg ist der alte Build mit seinen unveränderten Daten.
3. **Er macht die Blöcke 2 bis 5 kleiner.** Die neue App kennt eine einzige Kennzahl, eine
   Verteilung auf jedem Satz und ein Nachtrag-Fenster. Unter (c) müsste jede neue Regel (Trend,
   Zustand, Rekord, Meilenstein) auch für Sätze ohne Verteilung und für zwei alte Kennzahlen
   beantwortet werden.
4. **Er kostet nichts, was nicht ohnehin anfällt.** Snapshot, Backup-Prüfung und die Tests dazu
   müssen in jedem Fall umgebaut werden, weil sie heute Fragen, Bereiche und Boss-Gewichte
   verlangen.

Was er nicht kann, ausdrücklich: **Trainings aus der bisherigen App übernehmen.** Wer sie hat,
behält sie auf dem Gerät und als Datei, sieht sie aber in der neuen App nicht. Ein Umwandler für
alte Sicherungen liesse sich später bauen (das alte Format ist eingefroren und beschrieben); in WP4
ist er nicht vorgesehen. Das ist Frage 12.

## 4. Was das für die Prüfungen heisst

| Heute | Danach |
|---|---|
| `migration.test.ts` (505 Zeilen): fünf Migrationen der alten Datenbank | ein Test des neuen Schemas: acht Stores, ihre Indizes, Öffnen von null |
| `updateRehearsal.test.ts` und `.github/fixtures/wp3-update/`: Update eines Live-Profils | neu: Nach dem Update ist die alte Datenbank Byte für Byte, was sie war (Export vorher = Export nachher), und die neue App öffnet das Onboarding |
| `backupCompat.test.ts`: eine RC2-Datei wird angenommen und ergibt Rang «master» | neu: Dieselbe Datei wird abgelehnt, mit dem Satz von oben, und die Datenbank ist danach unverändert |
| `backup.test.ts`, `backupPlans.test.ts`, `tombstones.test.ts:120-123` (nageln Schema 5 und Format 3 fest) | Format 4 und Schema 6: Export und Import geben dasselbe Profil zurück, zwei Exporte desselben Profils sind bytegleich |
| – | neu: Der Export der alten Daten ist bytegleich mit dem, was der alte Build schreibt (geprüft an `rc2-synthetic.json` und am Live-Profil) |
| – | neu: «Zurücksetzen» leert die neue Datenbank und lässt die alte stehen |

## 5. Was am Gerät zu prüfen bleibt

- Das Update einer installierten App vom heutigen Live-Stand auf den WP4-Kandidaten: «Neue Version
  verfügbar», «Neu laden», Onboarding. Das geht nur auf dem iPhone und gehört in Block 6.
- Ob eine installierte App den neuen Stil des Statusbalkens (K13) ohne neues Hinzufügen zum
  Home-Bildschirm übernimmt. Falls nicht, muss man sie neu hinzufügen, und iOS löscht dabei die
  Daten der App (`HANDOVER.md`, «Next work», Punkt 4). Beim frischen Start von WP4 wäre das
  einmalig ohne Verlust; es steht trotzdem in der Liste für den STOP 1.
