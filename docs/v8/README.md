# Momentum V8 · Fortschritt, Ernährung und iPhone

**[Aktueller Stand](STATUS.md) · [Web-Vorschau prüfen](PRUEFUNG.md) · [iPhone-Prototyp](../../ios/README.md)**

Auf `codex/momentum-v8` sind die freigegebene Körperstudie III, Kraftvergleiche, Wochenverlauf, Trainingsvorlagen und die freiwillige Ansprache in der Web-App umgesetzt. Die nativen Komponenten warten auf den ersten iPhone-Build. Die fachliche Prüfung der adaptiven Zielvorschläge steht aus.

**Ursprüngliche Roadmap vom 20.12.2026.** Eigener Auftrag für V8. Der laufende [V5-Auftrag](../v5/README.md) bleibt unverändert. Ausgangspunkt für die technische Prüfung ist [6c7bb26](https://github.com/Hnd7k02/Momentum-App/commit/6c7bb26b41af4e3f7163dece68cf81825d2b09c2). Vor der Umsetzung den dann aktuellen Stand neu prüfen.

| Priorität | Was man in Momentum merkt | Was zuerst zu klären ist |
|---|---|---|
| 1 · [Trainingscharts](01-krafttrend.md) | Beim Bankdrücken sieht man, ob vorher schon Brust oder Trizeps gearbeitet haben. Ein Tipp erklärt den Vergleich. | Alle Anzeigen bis zur Körperansicht prüfen und die heutige Berechnung gegen vergleichbare Einheiten testen. |
| 2 · [Adaptive Kalorienziele](02-kalorien.md) | Auf Wunsch einmal pro Woche eine begründete Empfehlung. Manuell gesetzte Ziele bleiben unter eigener Kontrolle. | Lücken im Ernährungstagebuch, Gewichtsschwankungen und Zielwechsel erkennen. Funktioniert auch ohne Apple Health. |
| 3 · [Apple Health](03-ios.md#apple-health) | Mit Einwilligung das Körpergewicht übernehmen und doppeltes Erfassen vermeiden. | HealthKit auf einem echten iPhone mit lokalen Momentum-Daten erproben. |
| 4 · [Zwei Widgets](03-ios.md#widgets) | Klein direkt ins Gym. Breit links zum Training, rechts zum Barcode-Scanner. | Native WidgetKit-Erweiterung, sichere Datenübergabe und zuverlässige Navigation testen. |
| 5 · [Sechs Trainingsvorlagen](04-trainingsplaene-und-name.md#trainingsvorlagen) | Unter «Pläne» je zwei Push-, Pull- und Legs-Einheiten auswählen und anpassen. | Vorhandenen Übungskatalog und Planeditor nutzen. Eigene Pläne bleiben erhalten. |
| Optional · [Persönliche Ansprache](04-trainingsplaene-und-name.md#ansprache) | Beim Einstieg freiwillig den Vornamen eintragen und gelegentlich persönlich angesprochen werden. | Nur übernehmen, wenn es ohne neuen Bildschirm oder Redesign geht. |

![Entwurf eines kleinen Momentum-Widgets mit Körpermodell und eines breiten Gym- und Food-Widgets mit Kalorienring](referenzen/01-widgets.webp)

*Designstudie mit Beispieldaten. Das breite Rechteck entspricht der iPhone-Grösse systemMedium. Die endgültigen Abstände bestimmt das Gerät.*

## Leitplanken

- Zuerst Charts und Kalorien mit lokalen Daten prüfen. Die iOS-Machbarkeit kann parallel getestet werden. Ein offener Apple-Entscheid blockiert die ersten beiden Arbeiten nicht.
- Keine Fortschrittsfotos, zusätzlichen Bewertungen, Ranglisten oder Pflichtfragen nach jedem Satz. Details erst auf Wunsch zeigen.
- Bestehende Trainings, echte Single-PRs, Gewichte und frühere Tagesziele erhalten. Änderungen am Datenmodell versionieren und Export, Import, Rücknahme sowie Offline-Betrieb mit synthetischen Daten prüfen.
- Vor Freigabe je Bereich einen funktionierenden Normalfall, einen Fall mit fehlenden Daten und den Rückweg zur manuellen Nutzung zeigen. Für Apple zusätzlich die getestete iOS-Version und verbleibende Grenzen dokumentieren.
