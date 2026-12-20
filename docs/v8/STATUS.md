# V8 · Getrennter Prototyp

20.12.2026, lokaler Arbeitszweig codex/momentum-v8. Ausgang 519677f mit den Roadmap-Dateien aus 93992b1. Eigene Datenbank momentum-gym-v8-test und nur synthetische Profile. Der Stand für die V5-Geräteprüfung bleibt getrennt.

## Vorher

- Alle drei Konzepte gelesen und beide Widgetgrössen in der Referenz betrachtet. Der erste Schritt betrifft die Kraftentwicklung.
- Der Ausgangstest mit den unveränderten Funktionen für gespeicherte Sätze, Tagesleistung, Trend, Muskelkurve und Körperstatus ist grün. 100, 100, 100, 100, 90, 89 bei identischen Wiederholungen und drei Liegestützsätzen vor den letzten beiden Einheiten ergibt −10 % und eine fallende Brustkurve. Die Zuordnung geschieht über die je Satz gespeicherten Prozentanteile.
- Die Sätze zählen je Workout über alle Übungen hinweg. Die spätere Aufbereitung für die Tagesleistung sortiert sie bereits nach Übung und vergibt eine neue Reihenfolge. Die Kontextprüfung muss deshalb die gespeicherten Fakten vor dieser Aufbereitung nutzen.
- Für den Wochentrend der Ernährung gilt die Freigabegrenze aus 02. Ohne fachliche Prüfung nur tatsächlichen Verlauf und Abdeckung anzeigen. Auf diesem Linux-Rechner fehlen Xcode, Apple-SDK und iPhone. Keine simulierte HealthKit-Verbindung und keine falschen Widget-Daten in der App.

### Vergleichsreihe · nach d810521

24/24 Tests mit Vitest bestanden. Tageswerte und die Gewichte bleiben erhalten. Die erste Reihenfolge mit vier passenden Tagen bildet die Referenz. Reihenfolge der Vorübungen und je ein, zwei bis drei oder vier bis fünf Sätze bilden die ersten Testgruppen, höhere Anzahlen bleiben getrennt. Keine Anrechnung eines theoretischen Kraftgewinns. Unklare oder nachgetragene Abläufe werden ausgelassen. Testfall mit Ablaufwechsel ergibt 4/6 vergleichbare Tage und 0 % am vierten Tag. Sechs passende Tage mit Rückgang ergeben −10 %. Ob diese Gruppierung zu eng ist, muss die Auswertung weiterer Profile zeigen.
