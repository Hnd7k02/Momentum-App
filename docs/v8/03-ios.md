# V8 · Apple Health und zwei Homescreen-Widgets

[Zur Roadmap](README.md)

**Technische Entscheidung vor der Umsetzung**  
Momentum läuft aktuell als Web-App. HealthKit und WidgetKit erfordern native iOS-Komponenten. Zuerst einen kleinen iPhone-Prototyp mit der vorhandenen Oberfläche, einer nativen iOS-App und einer Widget-Erweiterung testen. Die bestehende Web-App bleibt nutzbar. Eine komplette Neuentwicklung oder Veröffentlichung im App Store ist hier nicht beschlossen.

## Widgets

![Links eine kleine dunkle Gym-Kachel mit dem Momentum-Körper, rechts ein breites violettes Widget mit Gym und Food](referenzen/01-widgets.webp)

[Entwurf in voller Grösse](referenzen/01-widgets.webp) · [Bestehende Gym- und Food-Oberfläche](../v5/referenzen/01-gym-food-scan.webp) · [Körperstudie](../v5/referenzen/06-koerper-studie.webp)

| Format | Auf einen Blick | Beim Tippen |
|---|---|---|
| Klein · systemSmall | Gesichtsloser Momentum-Körper im Anschnitt auf dunklem Violett. Grosse Zahl für Trainingstage dieser Woche, optional mit Wochenziel. | Die ganze Fläche öffnet direkt das aktive Training, sonst Gym. |
| Breit · systemMedium | Links Trainingstage mit dezentem Fortschrittsbalken. Rechts der bekannte Food-Ring mit verbleibenden kcal. Eine feine Linie trennt die Hälften. | Links «Fortsetzen» oder «Gym». Rechts «Scannen» direkt zum Food-Scanner. Bei fehlendem Kamerazugriff die Produktsuche mit Barcode-Eingabe anbieten. |

Genau diese zwei Formate. Das breite Rechteck ist auf dem iPhone die mittlere Widget-Grösse. Das grosse Quadrat entfällt. Die Zahlen im Bild sind Beispiele. Die vier Segmente stehen für das Wochenziel und nicht für Wochentage.

### Gestaltungsdetails

- Eigenes statisches Motiv aus einem freigegebenen Momentum-Modell exportieren. Lichtkante in Violett und ein Hauch Mint. Im Widget selbst läuft keine 3D-Szene. Das Bild oben ist eine visuelle Referenz und keine Vorlage zum Ausschneiden einzelner Bedienelemente.
- Systemschrift mit ruhigen, gleich breiten Ziffern. Zahlen grösser als die Beschriftung. Den schmalen Kopf und die Schulter so platzieren, dass die Zahl frei bleibt. Bei grösserer Schrift zuerst das Motiv verkleinern. Systemrundungen, Ränder und deutsche Texte auf realen Geräten testen.
- Breites Widget mit Momentum-Violett und weissem Ring. Ringfüllung wie in Food nach konsumiertem Anteil. Bei Überschreitung «… kcal darüber» zeigen. Ohne Ziel entfallen Nenner, Segmente oder Ring. Kein erfundenes Wochenziel. Gym und Scanner bleiben erreichbar.
- Getönte Darstellung, hellen und dunklen Homescreen, erhöhte Kontraste, vierstellige kcal-Zahlen und Zahlen über dem Wochenziel testen. Im privaten Modus nur die beiden Einstiege zeigen. Keine Körpergewichte oder persönlichen Gesundheitsdetails auf dem Homescreen.

## Apple Health

Erster Nutzen ist die freiwillige Übernahme des **Körpergewichts** für den Verlauf und die [adaptiven Ziele](02-kalorien.md). Nur Lesezugriff auf diesen Datentyp anfordern, wenn die Funktion aktiv gewählt wird. Zweck vor dem Systemdialog erklären. Schritte können später als Kontext geprüft werden. Im ersten Versuch keine Schreibrechte, kein Import fremder Trainings und keine automatische Kaloriengutschrift.

- Messwert, Einheit, Zeit, Quelle und stabile Kennung lokal verarbeiten. Bei wiederholtem Import, nachträglicher Änderung oder Löschung abgleichen. Tagesgrenzen, Zeitzonen und Umrechnung in Gramm testen. Gewichte mit manueller Korrektur gewinnen bei Konflikten. Frühere Trainingswerte bei Änderungen des Körpergewichts auf unbeabsichtigte Neuberechnung prüfen.
- Fehlende Lesedaten können mehrere Ursachen haben. «Keine Messwerte verfügbar» und «Manuell eintragen» anbieten. Niemals daraus ein Gewicht von null oder eine sichere Aussage über verweigerte Leserechte ableiten.
- Verbindung trennen und importierte Messungen gezielt entfernen können. Keine Übertragung an Analyseanbieter, Logs, externe Produkt-APIs oder Widgets. Datenschutz und Exportumfang vor Freigabe festlegen.

## Machbarkeitstest auf dem iPhone

1. Bestehende Web-Oberfläche lokal in einem iOS-Testprojekt laden. Eine eng begrenzte Schnittstelle für freigegebene Daten schaffen. Fremde Webseiten dürfen keinen Zugriff auf diese Schnittstelle erhalten.
2. Die heutige PWA und eine native App haben nicht automatisch dieselbe lokale Datenbank. Eine sichere Übernahme mit synthetischem Export erproben. Anzahl, IDs, PRs, aktive Trainings, Ziele und Gewichte vor und nach dem Import vergleichen. Eine führende Datenquelle festlegen. Ein einmaliger Import ist keine laufende Synchronisation.
3. HealthKit-Lesezugriff mit und ohne Daten und nach Entzug der Freigabe prüfen. Mehrfaches Öffnen darf keine Duplikate erzeugen. Der Betrieb ohne Health muss erhalten bleiben.
4. Für WidgetKit nur einen kleinen Stand in einer App Group bereitstellen. Benötigt werden Zeitraum, Aktualisierungszeit, Trainingstage, gegebenenfalls Wochenziel, aktive Session als Ja/Nein, Freigabe der Anzeige und die benötigten Food-Summen. Keine Rohdatenbank teilen. Bei geänderten Einträgen Aktualisierung anfordern und Tages- sowie Wochenwechsel einplanen. iOS bestimmt den tatsächlichen Zeitpunkt. Veraltete Werte ausblenden oder klar datieren.
5. Kleines Widget mit einem Ziel und breites Widget mit zwei separaten Links testen. Bei Kaltstart zuerst den lokalen Zustand laden und das aktuelle Ziel prüfen. Keine doppelten Sessions, keine Buchung durch blosses Antippen, kein Verlust offener Eingaben. Abgelaufene Session führt zu Gym. Offline bleiben lokale Wege nutzbar.
6. **Freigabe erst nach Gerätetest.** Beide Formate mit echten Bildschirmfotos, Kaltstart und Rückkehr, Kamerazugriff, Datenschutz und Datenübernahme belegen. Falls die Datenübernahme oder das Fortsetzen unzuverlässig ist, bleibt die PWA bestehen. Direkte Web-Einstiege sind eine Zwischenlösung. HealthKit und echte Widgets bleiben dann offen.

## Apple-Dokumentation

[HealthKit einrichten](https://developer.apple.com/documentation/xcode/configuring-healthkit-access) · [Zugriffsrechte](https://developer.apple.com/documentation/healthkit/authorizing-access-to-health-data) · [Widget-Erweiterung](https://developer.apple.com/documentation/WidgetKit/Creating-a-Widget-Extension) · [systemMedium](https://developer.apple.com/documentation/widgetkit/widgetfamily/systemmedium) · [Navigation aus dem Widget](https://developer.apple.com/documentation/widgetkit/linking-to-specific-app-scenes-from-your-widget-or-live-activity) · [Aktualisierungen](https://developer.apple.com/documentation/widgetkit/keeping-a-widget-up-to-date)
