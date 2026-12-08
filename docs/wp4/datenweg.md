# WP4 – Datenweg (O6)

Stand: 7. Dezember 2026, Block 0. Ein Vorschlag mit Empfehlung; entschieden ist nichts, bis Dario
am STOP 0 antwortet (Fragen 6 und 12 bis 14 in [`offene-punkte.md`](offene-punkte.md)).

Die Aufgabe aus `konzept.md`, K14: «Start frisch. Alte Daten müssen nicht übernommen werden.»
Dazu der Vorschlag des Konzepts: «Bestehende Daten auf einem Gerät werden nicht gelöscht und
bleiben im Backup-Export enthalten, aber die neue App liest nur noch, was sie braucht.» O6 fasst
ihn als «nicht löschen, nicht mehr lesen, im Export behalten». Wo die Empfehlung davon abweicht,
steht am Ende von Abschnitt 3.

## 1. Was heute da ist

| Punkt | Stand | Stelle |
|---|---|---|
| Datenbank | eine, Name `momentum`, Schema 5, 19 Stores | `src/storage/db.ts:29-34`, `:104-317` |
| Davon für Gym | 5 Stores: `exercises`, `gymPlans`, `gymSessions`, `gymSets`, `weightEntries` | `src/core/model/index.ts` |
| Geteilt | `settings`, `domains` (trägt das Gym-Wochenziel), `configSnapshots`, `pausePeriods` | ebenda |
| Nur Mind, Laufen, Rang, Food, ruhend | 10 Stores: `questions`, `answers`, `sportsSessions`, `rankEvents`, `profile`, `runs`, `foodEntries`, `foodDays`, `restDays`, `tombstones` | ebenda |
| Backup | Format 3, alle 19 Sammlungen; eine neuere Datei wird abgelehnt, eine ältere nicht wegen ihrer Version, aber nur, wenn sie die Prüfung besteht (Pflichtlisten, Bezüge) | `src/core/backup/format.ts:42-66`, `:343-362` |
| Import | ersetzt alles in einer Transaktion: jeden Store leeren, dann schreiben | `src/storage/services/backupService.ts:184-216`, `db.ts:533-543` |
| Löschen | Kein Weg im Produkt löscht die Datenbank oder einen Store, ausser dem Import. «Zurücksetzen» gibt es nicht. | `db.ts:515-523` (nur Tests) |
| Vorschau | eigene Datenbank `momentum-preview` über `VITE_MOMENTUM_DB`, auf demselben Origin wie die Live-App; ohne die Angabe oder bei einem ungültigen Namen öffnet ein Build `momentum`. «Ist Vorschau» heisst heute «Name ist nicht `momentum`» | `db.ts:14-33`, `src/app/preview.ts:14-16` |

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
| Rückweg auf den alten Build | der alte Build findet seine Datenbank, wie er sie verliess, wenn die neue App sie nur sucht, ohne sie anzulegen (Abschnitt 3, «Alte Daten finden») | der alte Build scheitert am Öffnen («neuere Daten») | geht; neue Ären versteht der alte Build nicht |
| Risiko beim Update | keines an der Datenbank: kein Upgrade, kein blockiertes zweites Fenster | Upgrade-Transaktion auf jedem Gerät; ein zweites Fenster kann sie blockieren, wenn es seine Verbindung nicht schliesst (der alte Build schliesst sie, `db.ts:471-474`) | die App muss jeden Altzustand tragen: Gym aus, nur Mind, offene Alt-Sport-Frage |
| Was im Code für immer bleibt | in der App nichts von Mind, Rang, Laufen, Food; für die Zeile «Daten der früheren Version sichern» ein kleiner Exporter, der den alten Namen, die 19 alten Store-Namen, Format 3 und Schema 5 kennt, mit seiner Prüfdatei, solange es die Zeile gibt | die alten Stores im Schema und im Backup-Format | alle alten Ären, Bereiche und Fragen in jedem Snapshot, die Prüfung des alten Formats |
| Aufwand | mittel: Schema und Backup-Format neu, dafür kleiner | gross | klein am Anfang, dauerhaft am höchsten |

## 3. Empfehlung: Weg (a), mit einem eigenen kleinen Schema

**Die neue App bekommt eine eigene Datenbank und fasst die alte nie an.**

| Punkt | Vorschlag |
|---|---|
| Name | `momentum-gym`. Die Vorschau bekommt eigene Namen (`momentum-gym-preview-1b` und folgende, `plan.md`, «Die Datenbanken der Vorschau»), damit sie auf Darios iPhone weder die Datenbank der WP3-Vorschau noch die der Live-App öffnet. **`momentum-gym` wird auch der Name ohne Angabe und bei einem ungültigen Namen**, damit kein WP4-Build, kein Test und keine Suite je `momentum` mit einer Version öffnet und damit hochstuft. |
| Schema-Version | **6**, als erste Version der neuen Datenbank. Die Zählung läuft weiter, damit nirgends eine neue Datei für eine ältere gehalten werden kann. |
| Stores | acht: `settings`, `configSnapshots`, `exercises`, `gymPlans`, `gymSessions`, `gymSets`, `weightEntries`, `pausePeriods`. Kein `domains`: Das Wochenziel steht im Snapshot (Konfiguration mit Datum) und als geltender Wert in den Einstellungen. |
| Ären | In der Live-App gilt der erste Snapshot ab dem Tag der Einrichtung und trägt die Kennzahl K1 und das Nachtrag-Fenster von sieben Tagen. In der Vorschau kommen beide erst mit den Blöcken 2a und 5; dort öffnet sie je eine neue Datenbank, damit keine Zwischenära entsteht (`plan.md`). Ein Tag vor der Einrichtung hat keine Konfiguration und lässt sich nicht nachtragen (Annahme A10). In dieser Datenbank gibt es keine älteren Tage; die Leser der alten Ären fallen mit dem Rating weg. Die Regel «ein fehlendes Feld ist eine Ära» gilt weiter für alles, was später kommt. |
| Backup-Format | **4**: dieselbe Kennung `momentum-backup`, die acht Sammlungen, strenger geprüft als heute (ein Gym-Satz wird heute fast nicht geprüft). Der alte Build lehnt eine solche Datei als «neuer» ab; das tut er schon heute richtig. |
| Import einer alten Datei (Format 1 bis 3) | **Wird abgelehnt, und nichts ändert sich.** Die App sagt in einem Satz, warum: «Dieses Backup stammt aus der früheren Version von Momentum. Die neue App kann es nicht übernehmen.» Die Datei bleibt gültig für den alten Build. |
| Alte Daten finden | Die neue App fragt mit `indexedDB.databases()` nach dem alten Namen und öffnet ihn nur, wenn es ihn gibt. Ein `indexedDB.open('momentum')` ohne Prüfung legte auf einem Gerät ohne alte Daten eine leere Datenbank in Version 1 an; ein zurückgeholter alter Build bräche an ihr ab (seine Migration 2 sucht den Store `questions`). Die Live-App sucht `momentum`, die Vorschau `momentum-preview`, nie die Datenbank der anderen. |
| Alte Daten exportieren | In den Einstellungen erscheint **nur auf einem Gerät, das die alte Datenbank noch hat,** eine Zeile «Daten der früheren Version sichern». Sie liest die alte Datenbank, ohne sie zu ändern, und schreibt die Datei, die der alte Build bei seinem letzten Öffnen geschrieben hätte: Format 3, Schema 5, die Version 0.1.0 der alten App, die Sammlungen in seiner Reihenfolge. Was der alte Build beim Laden noch geschrieben hätte (die Beförderung, eine Ära), fehlt darin; die Zeit des Exports ist die von jetzt. Steht die alte Datenbank unter Schema 5, sagt die Zeile, dass sie diese Daten nicht lesen kann. |
| Löschen | Die neue App löscht die alte Datenbank nie, auch nicht mit «Daten dieser App löschen». |
| «Ist Vorschau» | wird eine eigene Angabe des Builds und hängt nicht mehr am Datenbanknamen (sonst hielte sich die Live-App mit dem neuen Namen selbst für die Vorschau). |

Warum dieser Weg:

1. **Er ist frisch ohne Upgrade.** Nach dem Update sieht jede bestehende Installation dasselbe wie
   eine neue: Willkommen, Wochenziel, Einheit. (b) kann das auch, aber nur mit einem Upgrade auf
   jedem Gerät und mit alten Stores im neuen Schema.
2. **Er ist der sicherste.** Es gibt kein Upgrade auf einem Gerät, das schiefgehen kann, und der
   Rückweg ist der alte Build mit seinen unveränderten Daten.
3. **Er macht die Blöcke 2 bis 5 kleiner.** Die neue App kennt eine einzige Kennzahl, eine
   Verteilung auf jedem Satz und ein Nachtrag-Fenster. Unter (c) müsste jede neue Regel (Trend,
   Zustand, Rekord, Meilenstein) auch für Sätze ohne Verteilung und für zwei alte Kennzahlen
   beantwortet werden.
4. **Er kostet wenig, was nicht ohnehin anfällt.** Snapshot, Backup-Prüfung und die Tests dazu
   müssen in jedem Fall umgebaut werden, weil der Import heute in jedem Snapshot Fragen und
   Bereiche verlangt und der Snapshot Boss-Gewichte schreibt. Neu kommt nur der Exporter der alten
   Daten dazu.

Was er nicht kann, ausdrücklich: **Trainings aus der bisherigen App übernehmen.** Wer sie hat,
behält sie auf dem Gerät und als Datei, sieht sie aber in der neuen App nicht. Ein Umwandler für
alte Sicherungen liesse sich später bauen (das alte Format ist eingefroren und beschrieben); in WP4
ist er nicht vorgesehen. Das ist Frage 12.

**Wo die Empfehlung vom Vorschlag in K14 abweicht,** ausdrücklich, damit es eine Entscheidung ist
und kein Versehen (Fragen 6 und 13):

- Die alten Daten stehen **nicht im Backup der neuen App**, sondern in einer eigenen Datei aus der
  Zeile «Daten der früheren Version sichern». Ein Backup, das beide trägt, bräuchte das Format der
  alten Sammlungen in der neuen App für immer.
- Die neue App **liest die alte Datenbank** einmal, wenn man diese Zeile wählt; sonst nie.
- Die Datei im alten Format liest nach dem Wechsel **kein Build mehr im Produkt**, nur der alte
  Build, wenn man zu ihm zurückgeht. Sie ist eine Aufbewahrung, keine Übernahme.

## 4. Was das für die Prüfungen heisst

| Heute | Danach |
|---|---|
| `migration.test.ts` (505 Zeilen): fünf Migrationen der alten Datenbank | ein Test des neuen Schemas: acht Stores, ihre Indizes, Öffnen von null |
| `updateRehearsal.test.ts` und `.github/fixtures/wp3-update/`: Update eines Live-Profils | neu: Nach dem Update ist die alte Datenbank Byte für Byte, was sie war (Export vorher = Export nachher), und die neue App öffnet das Onboarding |
| `backupCompat.test.ts`: eine RC2-Datei wird angenommen und ergibt Rang «master» | neu: Dieselbe Datei wird abgelehnt, mit dem Satz von oben, und die Datenbank ist danach unverändert |
| `warmUp.test.ts:326-330`, `:411-412`, `backupPlans.test.ts:46-47`, `tombstones.test.ts:121-122` (nageln Schema 5 und Format 3 fest) | Format 4 und Schema 6: Export und Import geben dasselbe Profil zurück, zwei Exporte desselben Profils sind bytegleich |
| – | neu: Der Export der alten Daten ist bytegleich mit dem, was der alte Build ohne neues Laden schreibt, mit fester Uhr (geprüft an `rc2-synthetic.json` und am Live-Profil); auf einem Gerät ohne alte Daten legt die neue App keine Datenbank `momentum` an |
| – | neu: «Daten dieser App löschen» leert die neue Datenbank und lässt die alte stehen |

## 5. Was am Gerät zu prüfen bleibt

- Das Update einer installierten App vom heutigen Live-Stand auf den WP4-Kandidaten: «Neue Version
  verfügbar», «Neu laden», Onboarding. Im Browser der Session prüfen es die Blöcke 1b und 6: Der
  Stand, der live ist, wird gebaut, gefüllt und aktualisiert. Auf dem iPhone geht es erst nach dem
  Go-live, weil die Vorschau keinen Service Worker hat.
- Ob eine installierte App den neuen Stil des Statusbalkens (K13) ohne neues Hinzufügen zum
  Home-Bildschirm übernimmt. Falls nicht, muss man sie neu hinzufügen, und iOS löscht dabei die
  Daten der App (`HANDOVER.md`, «Next work», Punkt 4), **auch die alte Datenbank**. Ohne Verlust
  ist das nur für die neue, noch leere Datenbank; wer die alten Daten behalten will, sichert sie
  vorher über «Daten der früheren Version sichern». Es steht in der Liste für den STOP 1a.
