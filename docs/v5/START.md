# Startprompt für die Codex-Session

Den folgenden Block als Auftrag verwenden. Er setzt das Repository Hnd7k02/Momentum-App voraus.

```text
Setze Momentum V5 jetzt im Repo Hnd7k02/Momentum-App um. Die fachliche Abstimmung ist abgeschlossen. Ziel ist eine funktionierende, getestete iPhone-PWA mit Food, automatischen 1RM-PRs und einem separaten 3D-Versuch.

Prüfe zuerst Git-Status, Branches und die Herkunft des Checkouts. Verwende codex/momentum-v5. Falls der Branch fehlt, lege ihn vom aktuellen geprüften Gym-Stand an (Referenz ea41848). Bei einem frischen Checkout zuerst sicherstellen, dass docs/v5/ vorhanden ist. Kein Schreiben auf den Default-Branch.

Lies docs/v5/README.md und docs/v5/STATUS.md, alle sechs nummerierten Spezifikationen, die Hinweise im Repo und öffne alle sechs WebP-Tafeln unter docs/v5/referenzen/ visuell. Die jüngsten V5-Entscheidungen im Text klären Abweichungen in den Bildern. Nutze bestehende Komponenten, Tests und Datenstrukturen. Halte den Plan kurz und beginne dann unmittelbar mit der Implementierung.

Arbeite die Etappen aus docs/v5/STATUS.md eigenständig ab. Erhalte bestehende Trainingsdaten, Schema-6-Profile, Backup-Import ab Format 4 und das Offline-Verhalten. Gym/Food oben, Food mit Zielen, Meals, Nährstoffen, Suche und echtem Scan. Erfolge durch Blackout-PR mit Endloswischen und automatischem Single-Rep-Hinweis ersetzen. Laufende Trainings nie unterbrechen. Keine Ernährungsscores, kein Wasser, kein gemeinsamer Rückblick.

Prüfe jede Etappe mit echten Testläufen, kontrolliere die gerenderten Ansichten gegen die Vorlagen und behebe Abweichungen. Dokumentiere Befunde, Screenshots, Exitcodes und verbleibende Gerätetests. Bei einem externen Blocker mit lokalen Testdaten und den unabhängigen Etappen weiterarbeiten. Keine simulierte Produktivfunktion als fertig melden. Bei Zeitknappheit zuerst das integrierte, getestete Gym/Food/PR-Ergebnis sichern.

Erst danach den Körper ausschliesslich auf codex/momentum-v5-body erproben. Beide Entwicklungsstände mit getrennten Commits erhalten. Kein Merge, kein Deployment, kein Force-Push. Gib am Ende die Branches, Commits, den Stand je Anforderung, Testergebnisse, Bildpfade, offene Risiken und die kurze iPhone-Prüfliste auf Deutsch aus.
```
