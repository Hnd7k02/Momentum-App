# Momentum V5 · Umsetzungsauftrag

**Einstieg für Codex** · [Startprompt](START.md) · [Arbeitsstand](STATUS.md) · [Bildtafeln](referenzen/README.md) · [Abnahme](06-abnahme.md)

Ausgangspunkt am 20.12.2026 ist [ea41848](https://github.com/Hnd7k02/Momentum-App/commit/ea41848af090856574d0a9a05510094b2fd088e0). Der Default-Branch `claude/momentum-pwa-spec-j82dhm` und `claude/momentum-wp4` hatten bei der Prüfung denselben Stand. Ältere Passagen in HANDOVER.md und README.md beschreiben noch WP3 auf dem Default-Branch. Prüfe vor dem Start die tatsächlichen Refs und den aktuellen Quelltext. Dieses Paket enthält Anforderungen und Entwürfe. Der Funktionsumfang wird in der Codex-Session umgesetzt.

## Was am Ende funktionieren soll

| Bereich | Produktentscheidung | Arbeitsunterlage |
|---|---|---|
| Gym und Food | Oben mit einem Tipp wechseln. Bestehendes Training fortsetzen. Food bekommt ein eigenes Dock mit Scanner. | [01 · Oberfläche](01-design.md) |
| Food | Lokal suchen und auf Wunsch online ergänzen, Barcode, Portionen, Tagesziele, Nährstoffe, Favoriten und eigene Meals. | [02 · Ernährung](02-food.md) |
| Gym → Hall of Fame | «Erfolge» durch einen Ausstellungsraum für PRs ersetzen. Echte Singles, automatische Erkennung, Galerie, Sammlung und Verlauf. | [03 · Hall of Fame](03-pr.md) |
| Daten | Gym-Daten erhalten, Backup aufwärts kompatibel halten, offline arbeiten, kontrollierte Produktabfragen. | [04 · Technik und Daten](04-technik.md) |
| Körper | Separater Versuch mit vereinfachtem Gesicht, grauen Shorts und klarerer Definition. | [05 · Körper](05-body.md) |
| Prüfung | Messbare Kriterien und reproduzierbare Screenshots aus der echten App. | [06 · Abnahme](06-abnahme.md) und [Ablage](screenshots/README.md) |

### Verbindlichkeit

- Die jüngsten Produktentscheide in diesen V5-Unterlagen gehen bei Widersprüchen den älteren Mockups und den betroffenen WP4-Produktentscheiden vor. Das betrifft «nur Gym», den Bereich Erfolge mit seinen Meilensteinen, die Navigation und explizit ausgelöste Online-Lebensmittelsuchen, Produktbilder und Barcode-Lookups. Die bisherige Gym-Logik, Sprache, Bedienbarkeit und Datenintegrität gelten weiter.
- Lies [CLAUDE.md](../../CLAUDE.md), [HANDOVER.md](../../HANDOVER.md) und die relevanten Teile des [WP4-Vertrags](../wp4/vertrag.md). Beachte vorhandene AGENTS.md im jeweiligen Arbeitsbereich. Bewahre die Entscheidungshistorie. Dokumentiere im Zuge der Implementierung geänderte Regeln und neue Entscheidungen so, dass die nächste Session den gültigen Stand findet.
- **Standardannahme** bezeichnet eine noch nicht ausdrücklich gewählte Detailentscheidung. Starte damit, halte Abweichungen mit Grund fest. Keine personenbezogenen Informationen, Backups, Schlüssel oder echten Trainingsdaten ins öffentliche Repo.
- Zurückgestellt sind gemeinsamer Gym/Food-Rückblick, Gesichtsauswahl, Promi- oder Maskenköpfe, Bilderkennung von Mahlzeiten, Wassertracking, Rankings, XP und Ernährungsbewertungen. Kein Umbau der Trainingsmetrik. Keine zweite Navigation unten.

## Branches und Übergabe

1. Auf `codex/momentum-v5` arbeiten. Kurze nachvollziehbare Commits für Datenbasis, Navigation, Food, PR und Regression. Bei einem automatisch erzeugten Arbeitsbranch die tatsächliche Abstammung prüfen, nur die vorgesehene Entwicklungslinie fortführen. Nie fremde Arbeit überschreiben.
2. `codex/momentum-v5-body` für den 3D-Versuch reservieren. Beide Branches können beim Briefing am selben Stand beginnen. Vor dem Experiment den Body-Branch nur dann auf den geprüften V5-Stand vorspulen, wenn das verlustfrei als Fast-Forward geht. Bestehende eigene Body-Arbeit schützen. Wenn der Branch noch fehlt, vom geprüften V5-Commit anlegen. Für getrennte Arbeit nach Möglichkeit ein zweites Worktree verwenden. Ohne sicheren zweiten Branch das Experiment separat dokumentieren und die Hauptarbeit abschliessen.
3. **Kein Merge, kein Force-Push, kein Deployment und keine Änderung am Default-Branch oder an den Pages-Einstellungen.** Den Body-Versuch auch bei guten Ergebnissen getrennt zur Entscheidung vorlegen.
4. Nach jedem Abschnitt [STATUS.md](STATUS.md) mit Commit, Tests, Screenshots und offenem Risiko aktualisieren. Das Exportieren des bisherigen Profils wurde bestätigt. Keine Nutzerdaten anfordern oder für Tests verwenden. Der reale Produkttest in der Schweiz bleibt beim Nutzer.

## Ausblick

Die [V8-Roadmap](../v8/README.md) zu Trainingscharts, adaptiven Kalorienzielen, Apple Health und Widgets ist ein separater späterer Auftrag.
