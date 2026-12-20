# V8 · Trainingsvorlagen und persönliche Ansprache

[Zur Roadmap](README.md)

## Trainingsvorlagen

**Fest für V8.** Sechs frei wählbare Vorlagen unter «Gym → Pläne → Vorlagen». Jede Einheit funktioniert für sich. A und B setzen unterschiedliche Schwerpunkte. Die Auswahl legt weder das Wochenziel noch die Anzahl der Trainingstage fest.

### Vorschlag für die sechs Einheiten

| Vorlage | Schwerpunkt | Übungen in Trainingsreihenfolge |
|---|---|---|
| **Push A** | Brust zuerst | Bankdrücken → Schrägbank Kurzhantel → Cable Fly top-down → Seitheben Kabel → Trizeps Überkopf Kabel → Pushdown Seil |
| **Push B** | Trizeps und seitliche Schulter zuerst | Trizeps Überkopf Kabel → Seitheben Maschine → Schrägbank Maschine → Brustpresse Maschine → Cable Fly bottom-up → Pushdown Seil |
| **Pull A** | Rücken zuerst | Latzug neutraler Griff → Enges Kabelrudern → Rudern Maschine → Reverse Flys Maschine → Bayesian Curls Kabel → Hammer Curls |
| **Pull B** | Bizeps zuerst | Preacher-Curls → Latzug → Straight-Arm Pullover Kabel → Rudern Maschine → Reverse Flys Maschine → Hammer Curls Seil |
| **Legs A** | Vordere Oberschenkel | Kniebeuge → Beinpresse → Beinstrecker Maschine → Beinbeuger sitzend → Wadenheben |
| **Legs B** | Beinrückseite und Gesäss | Rumänisches Kreuzheben → Hip Thrust → Bulgarian Split Squat → Beinbeuger Maschine → Wadenheben sitzend |

Die vier Oberkörpereinheiten basieren auf den [früheren Starterplänen](https://github.com/Hnd7k02/Momentum-App/blob/9899148b49102b5188f443e97c7bb0fa7de97b6e/src/storage/services/starterPlanService.ts). In Pull B ersetzt «Straight-Arm Pullover Kabel» den im [aktuellen Katalog](../../src/core/gym/catalogue.ts) fehlenden einarmigen Kabel-Latzug. Legs A und B sind neue Vorschläge. Die Reihenfolge ist bewusst festgelegt und lässt sich nach der Übernahme ändern. Für den [Krafttrend](01-krafttrend.md) zählt der tatsächlich geloggte Ablauf.

### So funktioniert die Übernahme

1. In der [Planliste](../../src/features/places/PlansScreen.tsx) «Vorlagen» neben der Möglichkeit zum eigenen Plan anbieten. Der Einstieg bleibt auch mit vorhandenen Plänen sichtbar. Die sechs Vorlagen sind offline verfügbar.
2. Ein Tipp zeigt die Übungen in ihrer Reihenfolge. «Übernehmen» erstellt eine eigene bearbeitbare Kopie und öffnet sie im [Planeditor](../../src/features/plans/PlanScreen.tsx). Dort kann man direkt starten, umbenennen, Übungen ersetzen oder umsortieren.
3. Das [bestehende Planformat](../../src/storage/services/trainingPlanService.ts) mit Name und geordneten Übungs-IDs verwenden. Die Namen aus dem Katalog in der gewählten Sprache anzeigen. Keine erfundenen Gewichte, Sätze oder Trainingseinträge anlegen.
4. Nur auf ausdrückliche Auswahl kopieren. Ein gleichnamiger eigener Plan bleibt erhalten. In diesem Fall «Bestehenden öffnen» oder «Als Kopie übernehmen» anbieten. Gelöschte Kopien bleiben gelöscht. Die Vorlage bleibt verfügbar.

**Abnahme**  
Mit leerer und gefüllter Planliste alle sechs Vorlagen prüfen. Jede Übung muss im Katalog auflösbar sein. Doppeltippen erzeugt höchstens eine Kopie. Bearbeiten, Löschen und erneutes Öffnen verändern weder die Vorlage noch absolvierte Trainings, PRs oder die laufende Einheit. Erst ein wirklich absolviertes Training zählt für den Fortschritt.

## Ansprache

**Nur bei geringem Aufwand.** Auf dem bestehenden [Willkommensbildschirm](../../src/features/onboarding/OnboardingFlow.tsx) ein vorhandenes Textfeld im App-Stil für «Vorname (optional)» wiederverwenden. Leerlassen und direkt weitergehen muss möglich sein. Kein zusätzlicher Schritt, kein Konto und kein neues Profil.

- Beim Abschluss des Einstiegs die bestehende Überschrift «Alles bereit.» mit Namen zu «Alles bereit, Alex.» ergänzen.
- Später beispielsweise im [Trainingsabschluss](../../src/features/workout/WorkoutDone.tsx) bei erfülltem Wochenziel «Wochenziel erreicht, Alex. Deine Streak läuft weiter.» verwenden. Titel des Trainings und Navigation beibehalten.
- Nur lokal speichern. Über die bestehenden [Einstellungen](../../src/features/places/SettingsScreen.tsx) ändern oder löschen. Bestehende Nutzer bekommen keine neue Abfrage. Ohne Namen, bei reinem Leerraum oder zu wenig Platz bleibt der bisherige Text. Deutsche und englische Texte sowie die Vorschau ohne Speichern berücksichtigen.

**Entscheid bei der Umsetzung**  
Auf dem kleinsten unterstützten iPhone mit geöffneter Tastatur und grosser Schrift prüfen. Falls ein neues Layout, ein weiterer Dialog oder ein grösserer Umbau der Speicherung nötig wird, die Personalisierung weglassen. Die sechs Vorlagen bleiben davon unabhängig.
