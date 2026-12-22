# V8 · Wie gut bildet der Chart Kraftfortschritt ab?

[Zur Roadmap](README.md)

**Produktentscheidung für den Prototyp**  
Die Tagesleistung zeigt, was wirklich gelang. Der Krafttrend schätzt, wie sich die Leistung unter ähnlichen Bedingungen entwickelt. Ein schlechterer Satz nach Liegestützen bleibt sichtbar. Ob die Person an diesem Tag ausgeruht stärker gewesen wäre, lässt sich aus dem Log allein nicht ableiten.

> **Stand 22. Dezember 2026.** Der Vergleich ist neu gebaut, die Punkte 4 und 5 unten sind damit ersetzt. Verglichen wird auf zwei Weisen: der beste Abend der letzten beiden Einheiten, bei häufigem Training der ganzen letzten Woche, mit dem zweitbesten der doppelt so vielen davor, und die letzten drei Wochen mit den drei davor. Verglichen werden gleich viele Sätze beim Körpergewicht von heute. Rot wird ein Muskel erst nach einer ganzen schwächeren Woche. Jeder Ablauf hat seine eigene Reihe (frisch, nach 1 bis 4 Sätzen, nach 5 und mehr, gemischt), und es spricht die Reihe der letzten Einheit, sobald sie kann. Bis dahin gilt höchstens 21 Tage lang, was die Übung zuletzt sagte. Einen Trend «über den ersten regelmässigen Ablauf» gibt es nicht mehr: Er blieb nach einem Planwechsel für immer stehen. Auch der Gegenvergleich mit konstantem Übungsmix aus Punkt 6 ist weg. Die Regel steht in [trend.ts](../../src/core/gym/trend.ts), [comparable.ts](../../src/core/gym/comparable.ts) und [state.ts](../../src/core/gym/state.ts), ihre Zahlen in [constants.ts](../../src/core/config/constants.ts).

## So liest sich die Übung

> **Bankdrücken**  
> Heute 80 kg × 6 · davor 3 Sätze Liegestütze  
> **Anderer Ablauf** · Heute separat dargestellt  
> Letzter vergleichbarer Trend vom 14.12. · 6 Trainingstage

Oben bleibt die letzte reale Leistung. Darunter zeigt die Standardansicht «Krafttrend» Datum, Vergleichsbasis und Anzahl Tage. Tage mit abweichendem Ablauf erhalten eine offene Markierung auf der Zeitachse, keinen erfundenen Prozentwert. Ein Tipp erklärt, welche Tage einflossen und warum. Unter «Alle Einheiten» sind alle Tageswerte mit bestem Satz, Arbeitssätzen und Reihenfolge sichtbar. Prozenttrend und tatsächliche Last nie auf derselben Achse mischen.

## Was heute passiert

Prüfstand [6c7bb26](https://github.com/Hnd7k02/Momentum-App/commit/6c7bb26b41af4e3f7163dece68cf81825d2b09c2). Vor jeder Änderung dieselben Beispielhistorien durch die bestehende Berechnung und alle zugehörigen Ansichten laufen lassen.

| Stelle | Heutige Logik | Prüfauftrag |
|---|---|---|
| [Satz und Tag](../../src/core/gym/performance.ts) · [Konfiguration](../../src/core/gym/metric.ts) | Standardwert je Arbeitssatz = effektive Last × (1 + Wiederholungen / 30). Mittel der bis zu drei besten Sätze je Übung und Kalendertag. Aufwärmsätze zählen nicht. | Historische Konfiguration, assistierte Übungen, Körpergewicht, ein schwerer Satz gegenüber drei Sätzen, höhere Wiederholungsbereiche und zwei Workouts am Tag prüfen. Das Ergebnis ist ein Leistungsindex, kein gemessener 1RM. |
| [Übungstrend](../../src/core/gym/trend.ts) | Ab sechs Tagen Median der letzten drei gegen die drei davor. Bei vier oder fünf Tagen zwei gegen zwei. Bei fünf ruht der älteste Tag. Darunter kein Trend. | Ein Ausreisser ist bereits teilweise abgefedert. Der Wechsel der Reihenfolge wird bislang nicht gesondert behandelt. |
| [Kurve](../../src/features/gym/TrendChart.tsx) · [Detail](../../src/features/gym/ExerciseDetail.tsx) | Die Kurve zeigt den rollierenden Prozentvergleich. | Jede Markierung bis zu den Sätzen zurückverfolgen. Letzter gültiger Punkt, Kopfzeile, Zeitraum und Bezugsdatum müssen zusammenpassen. |
| [Muskelanalyse](../../src/features/gym/muscleAnalytics.ts) · [Körper](../../src/core/gym/state.ts) | Anteile der Übungen beeinflussen den Muskeltrend. | Von der Übung bis zur Körperfarbe prüfen, wo eine Änderung mehrfach wirkt. Training, Aktualität und Kraftentwicklung getrennt behandeln. |

## Vorschlag für vergleichbare Einheiten

1. **Ablauf je Workout rekonstruieren.** [Satzreihenfolge](../../src/core/gym/workoutOrder.ts) bis zum ersten Arbeitssatz der Zielübung lesen. Nur vorherige Arbeitssätze anderer Übungen in derselben Session zählen. Aufwärmen und später erfasste Übungen ohne tatsächlichen Bezug ignorieren. Einträge können nachgetragen worden sein. Bei unklarer Reihenfolge «Ablauf unbekannt» zeigen. Eine Korrektur «Vorbelastung» mit Ja, Nein und Automatisch ist im Detail möglich, auch für ungeloggte Liegestütze.
2. **Überschneidung prüfen.** Erste testbare Regel für Drückübungen ist ein gemeinsamer relevanter Muskel mit mindestens 20 % Anteil in beiden Übungen gemäss gespeicherten Satzanteilen. Laut [Katalog](../../src/core/gym/catalogue.ts) treffen Liegestütze und Bankdrücken auf Brust (60 / 70 %) sowie Trizeps (25 / 20 %) zusammen. Wadenheben löst keinen Hinweis aus. Die Schwelle ist eine zu prüfende Heuristik. Ein leichter Satz und fünf harte Sätze sind unterschiedlich. Deshalb Anzahl und Art der vorherigen Sätze anzeigen und die Schwelle mit Grenzfällen testen.
3. **Zuerst einfach trennen.** «Keine Vorbelastung erfasst», «Vorbelastung erfasst» oder «Unbekannt». Bei regelmässiger Vorbelastung ähnliche Abläufe untereinander vergleichen, etwa Bankdrücken nach derselben Vorübung mit ähnlicher Satzanzahl. Unterschiedliche Vorübungen oder stark veränderte Volumina zunächst kennzeichnen. Prüfen, wann engeres Gruppieren zu wenig Daten übrig lässt. Supersätze mit überlappender Belastung zwischen den Banksätzen als gemischten Ablauf behandeln.
4. **Vergleichsreihe stabil halten.** Pro Übung den ersten regelmässigen Ablauf mit ausreichend Tagen als Referenz verwenden. Auch ein Plan, der immer mit Liegestützen beginnt, darf Referenz werden. Bei dauerhaftem Planwechsel eine neue Reihe vorschlagen und den Bruch kennzeichnen. Kein automatischer Wechsel zur günstigsten Kurve. Für historische Punkte nur die damals vorliegenden Daten nutzen. Zwei Workouts mit verschiedenem Ablauf am selben Tag getrennt anzeigen und den gemischten Tag zunächst aus dem Hauptvergleich nehmen. Pro Übung maximal eine Stimme je Tag.
5. **Robust rechnen.** Bestehende Tagesmetrik und Medianfenster als Ausgangspunkt beibehalten. Unter vier passenden Tagen «Noch zu wenig vergleichbare Einheiten». Bei vier bis fünf «Vorläufig», ab sechs drei gegen drei. Ein neuer abweichender Tag aktualisiert nur die Tagesleistung. Den letzten gültigen Trend mit seinem Datum zeigen. Bei längeren Pausen die Aktualität sichtbar machen. Fehlende Daten nie als 0 % oder als Rückgang ausgeben.
6. **Ehrlich aggregieren.** Pro Übung höchstens einen vergleichbaren Trend in den Muskelwert geben. Zeigen, wie viele Übungen beitragen. Verschiebt sich die Auswahl, den Vergleich mit konstantem Übungsmix gegenprüfen. Ohne belastbare Vergleichsbasis keine neue Richtung für den Muskel behaupten. Jede reale Einheit zählt weiterhin für Trainingstage und trainierte Muskeln. PRs bleiben an tatsächlich geschaffte Singles gebunden.

## Was vor der Entscheidung bewiesen werden muss

| Test mit künstlichen Daten | Erwartung |
|---|---|
| Ohne Vorübung 100, 100, 100, 100. Danach mit Liegestützen 90, 89. | Heute ergibt der gemischte Vergleich 90 / 100 − 1 = −10 %. Die vier vergleichbaren Tage ergeben vorläufig 0 %. Die zwei anderen Punkte bleiben sichtbar und reichen separat noch nicht für eine Aussage. |
| Sechs vergleichbare Tage mit 100, 100, 100, 90, 90, 90 | −10 % bleibt sichtbar. Auch echte Verbesserungen und ungewöhnlich gute Tage erhalten dieselben Regeln. |
| Immer Liegestütze vor der Bank, danach sechs steigende vergleichbare Werte | Die Reihe zeigt den Fortschritt in genau diesem Ablauf. |
| Nur Aufwärmen, Wadenheben oder Liegestütze erst nach der Bank | Keine automatische Einstufung als vorbelastet. |
| Unbekannte Reihenfolge, gelöschte Vorübung, nachträgliche Änderung, Reimport | Kein stilles Umsortieren alter Daten. Nach Korrektur alle betroffenen Folgetage konsistent neu berechnen. Rohhistorie bleibt zugänglich. |

Mit denselben Testreihen zusätzlich den besten einzelnen Arbeitssatz und Wiederholungen bei identischer Last prüfen. Festhalten, wie oft die Richtung bei reinem Ablaufwechsel kippt, wie schnell ein echter Rückgang sichtbar wird und wie viele Tage überhaupt vergleichbar bleiben. Falls die Regel zu oft aussortiert, zuerst die Kontextmarkierung ausliefern und den heutigen Trend als «Alle Einheiten» beibehalten. Keine pauschale Gutschrift für Vorermüdung.

**Fachliche Grundlage**  
[Simão et al. zur Übungsreihenfolge](https://pubmed.ncbi.nlm.nih.gov/15705026/) und [Studie zum Zusammenspiel von Reihenfolge und Satzpausen](https://pubmed.ncbi.nlm.nih.gov/20508461/) begründen, warum der Ablauf relevant ist. Die Gruppierung, Mindestzahl und Schwellen sind Produktvorschläge für den Test. Aus den Studien lässt sich kein persönlicher Korrekturfaktor ableiten.
