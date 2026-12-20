# V8 · Adaptive Kalorienziele

[Zur Roadmap](README.md)

**Ziel**  
Momentum beantwortet einmal pro Woche die Frage «Passt mein aktuelles Ziel noch zu meinem Verlauf?» Die Auswertung läuft auf Wunsch automatisch. Eine Änderung braucht einen Tipp auf «Übernehmen». Manuelles Tracking bleibt ohne Health-Zugriff vollständig nutzbar.

## So wenig Bedienung wie möglich

In Food unter «Ziele» zwischen «Manuell» und «Adaptiv» wählen. Vorhandene Werte übernehmen. Nur fehlende Angaben für Zielrichtung, angestrebtes Tempo und Eignung ergänzen. In der Tagesansicht erscheint bei einer begründeten Änderung eine einzelne dezente Zeile unter dem kcal-Ring.

> **Ziel überprüfen**  
> Dein Gewicht verändert sich seit drei Wochen langsamer als geplant.  
> Vorschlag ansehen

Ein Tipp zeigt bisherigen und vorgeschlagenen Wert, Startdatum, Gewichtstrend, mittlere erfasste Energiezufuhr und Anzahl vollständiger Tage. «Übernehmen» oder «Beibehalten». Wenn alles passt, reicht ein kurzer Hinweis in den Einstellungen. Keine täglichen Aufforderungen.

## Rechenweg für den Prototyp

1. Nur vollständige Tage betrachten. Ein fehlender Eintrag ist unbekannt. Auch ein einzelnes Frühstück belegt keinen vollständigen Tag. Eine einfache Bestätigung im Tagebuch oder gesammelt im Wochenrückblick vorsehen. Lücken und Mahlzeiten ohne kcal kennzeichnen.
2. Gewicht manuell oder optional über [Apple Health](03-ios.md#apple-health) erfassen. Pro lokalem Kalendertag einen nachvollziehbaren Wert verwenden, Duplikate vermeiden und manuelle Korrekturen schützen.
3. Als erste Testregel drei bis vier abgeschlossene Wochen auswerten. Pro Woche mindestens drei unterschiedliche Wiegetage und sechs vollständige Ernährungstage ansetzen. Bei systematischen Lücken, etwa an jedem Wochenende, aussetzen. Grenzwerte anhand simulierter Verläufe prüfen.
4. Je Woche den Median des Tagesgewichts bestimmen. Die robuste wöchentliche Änderung aus den Steigungen zwischen den Wochenmedianen schätzen. Mit dem gewünschten Verlauf und einer Toleranzzone vergleichen. Ein einzelner Ausschlag löst keine Anpassung aus.
5. Zuerst prüfen, ob die tatsächlich protokollierte durchschnittliche Zufuhr zum bisherigen Ziel passt. Bei deutlicher Abweichung zuerst die Differenz erklären und das Ziel beibehalten. Bei wiederholter Abweichung des Gewichtstrends trotz passender Zufuhr einen kleinen begrenzten Schritt anbieten. Steigt das Gewicht schneller als gewünscht, läge der Vorschlag tiefer. Fällt es schneller als gewünscht, läge er höher. Im Zielbereich bleibt alles gleich.
6. Nach Zielwechsel oder Annahme ein neues Beobachtungsfenster beginnen. Keine tägliche Nachregelung, keine pauschale Umrechnung einzelner Kilogramm in Kalorien, kein zusätzliches Gutschreiben von Trainingskalorien. Die gewählte Aktivität und der gemessene Verlauf berücksichtigen Bewegung bereits.
7. Jede Änderung als neuen datierten Zielstand speichern. Fixierte Protein- und Makroziele erhalten. Bei einem rechnerischen Konflikt die Differenz vor der Übernahme erklären und den Nutzer entscheiden lassen. Abbrechen, rückgängig machen und zurück zu «Manuell» ohne Änderung früherer Tage ermöglichen.

## Grenzen und Abnahme

- [Zielmodell](../../src/core/model/v5.ts), [Food-Service](../../src/storage/services/foodService.ts) und [Gewichtsverlauf](../../src/storage/repositories/weight.ts) prüfen. Die bisherigen datierten Zielwerte allein belegen weder vollständige Tage noch das gewünschte Tempo. Zusätzliche Angaben versionieren. Altdaten bleiben standardmässig manuell.
- Vor Freigabe geeignete Zielbereiche, Toleranz, Schrittgrenzen und Ausschlusskriterien fachlich prüfen. Bei fehlender Eignung, Minderjährigkeit, Schwangerschaft, Stillzeit, stark schwankendem Gewicht oder unplausiblen Angaben keine automatische Empfehlung. Bis zur Prüfung nur Verlauf und Datenabdeckung darstellen. [NIDDK Body Weight Planner](https://www.niddk.nih.gov/bwp) dient als Orientierung zu Anwendungsgrenzen. Der vorgeschlagene Algorithmus ist eine eigene, noch zu validierende Produktidee.
- Testfälle für Halten, Abnehmen und Zunehmen, Wassergewicht nach einem Wochenende, ausgelassene Tage, unvollständige Wochen, Zielwechsel, doppelte Messungen und entzogene Health-Freigabe. Bei gleichen Daten muss die manuelle Quelle zum gleichen Ergebnis wie der Health-Import führen. Ablehnen ändert nichts. Wiederholtes Öffnen erzeugt keine doppelte Anpassung.
