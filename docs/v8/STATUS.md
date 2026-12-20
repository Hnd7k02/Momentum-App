# V8 · Getrennter Prototyp

20.12.2026, lokaler Arbeitszweig codex/momentum-v8. Ausgang aca17fe mit den Roadmap-Dateien aus 93992b1. Eigene Datenbank momentum-gym-v8-test und nur synthetische Profile. Der Stand für die V5-Geräteprüfung bleibt getrennt.

## Vorher

- Alle drei Konzepte gelesen und beide Widgetgrössen in der Referenz betrachtet. Der erste Schritt betrifft die Kraftentwicklung.
- Der Ausgangstest mit den unveränderten Funktionen für gespeicherte Sätze, Tagesleistung, Trend, Muskelkurve und Körperstatus ist grün. 100, 100, 100, 100, 90, 89 bei identischen Wiederholungen und drei Liegestützsätzen vor den letzten beiden Einheiten ergibt −10 % und eine fallende Brustkurve. Die Zuordnung geschieht über die je Satz gespeicherten Prozentanteile.
- Die Sätze zählen je Workout über alle Übungen hinweg. Die spätere Aufbereitung für die Tagesleistung sortiert sie bereits nach Übung und vergibt eine neue Reihenfolge. Die Kontextprüfung muss deshalb die gespeicherten Fakten vor dieser Aufbereitung nutzen.
- Für den Wochentrend der Ernährung gilt die Freigabegrenze aus 02. Ohne fachliche Prüfung nur tatsächlichen Verlauf und Abdeckung anzeigen. Auf diesem Linux-Rechner fehlen Xcode, Apple-SDK und iPhone. Keine simulierte HealthKit-Verbindung und keine falschen Widget-Daten in der App.

### Vergleichsreihe · nach ce9b353

24/24 Tests mit Vitest bestanden. Tageswerte und die Gewichte bleiben erhalten. Die erste Reihenfolge mit vier passenden Tagen bildet die Referenz. Reihenfolge der Vorübungen und je ein, zwei bis drei oder vier bis fünf Sätze bilden die ersten Testgruppen, höhere Anzahlen bleiben getrennt. Keine Anrechnung eines theoretischen Kraftgewinns. Unklare oder nachgetragene Abläufe werden ausgelassen. Testfall mit Ablaufwechsel ergibt 4/6 vergleichbare Tage und 0 % am vierten Tag. Sechs passende Tage mit Rückgang ergeben −10 %. Ob diese Gruppierung zu eng ist, muss die Auswertung weiterer Profile zeigen.

### Krafttrend und Sicherung

Schema 8 ergänzt eine Sammlung für manuelle Korrekturen und Wochenübersicht. Exportformat 6, Import 4/5/6. Bei früheren Versionen bleiben alle neuen Optionen aus. Erste Prüfungen der Reihenfolge der Sammlungen und der Versionsnummer waren rot. Reihenfolge angeglichen, Versions- und Kompatibilitätstests ergänzt. Typecheck und 534/534 Tests in 29 Dateien bestanden. Der separate Worker für /v8/ verwendet ein eigenes Cache-Präfix.

[Trend](screenshots/393x852-krafttrend.png) und [Alle Einheiten](screenshots/393x852-alle.png) aus demselben Testprofil. [Vergleich bei 320 px](screenshots/320x568-vergleich.png) und [Korrektur](screenshots/393x852-korrektur.png). Vite mit --base /v8/, scripts/verify/v8.mjs, de-CH, Chromium 156, DPR 1 mit Ersatzansicht des Körpers, Exit 0. Wechsel von 0 auf −10 %, Korrektur, Offline-Neustart, Korrektur zurück auf Automatisch und vollständiger Vergleich aller Sätze bestanden. Die Muskelübersicht verwendet dieselbe Referenz, Trainingstage bleiben ungekürzt. Weitere Reihen bei Planwechsel, Robustheit bei veränderlichem Übungsmix, Zeitzonenwechsel und genaue Grenzwerte sind vor Freigabe zu prüfen.

### Sechs Vorlagen

Alle vier Dokumente einschliesslich 04 aus 2ef24e9 geprüft. [Auswahl](screenshots/393x852-vorlagen.png), [Legs B](screenshots/320x568-beine.png), [Kopie im Editor](screenshots/393x852-plan.png). Typecheck und 53/53 gezielte Tests bestanden. Der erste UI-Lauf prüfte vor dem Laden des Editors. Nach Warten auf die erste Übung zweimal grün. scripts/verify/v8-templates.mjs prüft offline die 34 Positionen der sechs Vorlagen gegen 04, den Erhalt bestehender Pläne und Daten, Namenskollision und Doppeltipp. Chromium, de-CH, 393 und 320 px. Bestehende Trainings, Ziele und PRs bleiben unverändert.

### Wochenverlauf

[Ohne Daten](screenshots/393x852-wochen-leer.png), [mit vier Wochen](screenshots/393x852-wochen.png). 5/5 reine Verlaufstests. scripts/verify/v8-weekly.mjs mit de-CH, Europe/Zurich über den Sommerzeitwechsel, Chromium, 393 px. Der erste Test prüfte schon vor dem asynchronen Schreiben. Nach Warten auf die Ansicht erfolgreich. Einschalten, Tag erfassen und bestätigen, 28 Tage mit 12 Wiegungen, offline neu öffnen, +0,2 kg pro Woche, ausschalten. Ziele und alle Einträge bleiben erhalten. Ändern der Einträge macht die Tagesbestätigung ungültig. Die Auswertung ist freiwillig. Bis zur fachlichen Freigabe von Eignung und Grenzwerten bleibt das Setzen der Ziele manuell.

### Migration und bisherige Referenzwerte

scripts/verify/v8-upgrade.mjs mit dem V5-Build von aca17fe und dem V8-Build von 6845c4d, beide absichtlich mit derselben **synthetischen** Testdatenbank. Nach dem Wechsel von Schema 7 auf 8 und einem Offline-Neustart sind alle 13 alten Sammlungen, darin 31 Sätze und ein manuell gebuchter Food-Eintrag, vollständig identisch. Die neue Sammlung ist leer. Beide Worker behalten ihren Cache. Im ersten Lauf wartete das Skript im Tagesüberblick auf den Produktnamen, der erst innerhalb der Mahlzeit erscheint. Danach über die sichtbare kcal-Summe und den vollständigen Datenbankvergleich geprüft.

Der erste Gesamtlauf zeigte sechs Abweichungen zu WP4 und eine schwankende Laufzeitmessung. Die fünf unveränderten Vergleichsdateien und der alte Bericht werden anhand der tatsächlich unter «Alle Einheiten» angebotenen Originalreihen geprüft. In der Vergleichsreihe ändern sich Bizepscurls, Beinbeuger, Beinstrecker und Trizepsdrücken durch fehlenden Latzug, fehlende Kniebeuge oder mehr Banksätze. Übergreifend +1,8 % statt +2,1 %, bei identischer Tagesleistung und identischen Rekorden. Der Beinstrecker hat nur drei vergleichbare Tage. Eigener Regressionstest für diese Änderungen. Die Zeitprüfung seriell mit unveränderten Grenzen wiederholt, 19,7 ms für die ganze gegenüber 11,3 ms für die halbe Historie. Laden und Auswerten von 14’928 Sätzen im Median 447 ms.

### Freiwillige Ansprache

Ohne neue Seite im vorhandenen Eingabefeld. [Einstieg](screenshots/393x852-willkommen.png), [kurze Ansicht mit 125 % Schrift](screenshots/320x300-eingabe.png) und [Abschluss](screenshots/393x852-bereit.png). Der erste Test traf beide Einheitentasten, nach präziser Auswahl war scripts/verify/v8-name.mjs grün. Das Ausfüllen schreibt bis zum Abschluss nichts, der Vorname bleibt optional. Bei schmaler Ansicht oder langem Namen bleibt die neutrale Ansprache. Ändern und Löschen offline geprüft. Vornamen stehen nur in den lokalen Einstellungen und dem eigenen Export. Gleichzeitige Änderungen werden transaktional gespeichert. Das Testfenster von 320 × 300 entspricht der verfügbaren Fläche bei einer Tastatur, der iOS-Tastaturtest bleibt offen.

### Direkte Einstiege

Als Web-Zwischenschritt nach 03 verarbeitet der Kaltstart ausschliesslich die Ziele `?open=gym` und `?open=scan`. Die Aktion verschwindet aus der Adresse. Ein Neuaufbau durch normales Neuladen öffnet die Kamera nicht erneut. scripts/verify/v8-links.mjs in Chromium 393 × 852, ohne verfügbare Kamera und nach dem ersten Start offline, Exit 0. [Fortsetzen](screenshots/393x852-gym-link.png), [manuelle Eingabe](screenshots/393x852-scan-link.png), [Wochenziel](screenshots/393x852-wochenziel.png). Derselbe Satz 60 kg × 3 bleibt genau einmal gespeichert. Vor dem Training und nach dem Ende öffnet sich Gym, keine zweite Einheit. Die Web-Einstiege ersetzen den noch ausstehenden Geräteversuch mit HealthKit und WidgetKit nicht.

### Planwechsel und Rechenaufwand

Vier direkt aufeinanderfolgende Trainingstage mit demselben neuen Ablauf ergeben auf Wunsch eine zweite Auswertung. Beispiel mit 90, 90, 81, 81 ergibt −10 % im neuen Ablauf. Die erste Referenz liegt weiter bei 0 %. Eine unterbrochene Reihe, Unklarheiten und weniger als vier Tage lösen keinen Vorschlag aus. Keine automatische Änderung des persönlichen Vergleichs.

Für eine lange Historie wurde pro Tag der ganze frühere Verlauf kopiert. Die Berechnung liest jetzt die beiden relevanten Medianfenster. 500 historische Punkte gegen vollständige Präfixe geprüft, ausserdem zusätzliche Wiederholungen bei konstanter Last und der Einfluss weiterer Arbeitssätze auf den Tageswert. Beim zweiten parallelen Gesamtlauf war einzig die Laufzeitrelation ausserhalb des Limits. Nach der Änderung seriell ohne Änderung der Schwellen 1’698/1’698 in 113 Dateien, Exit 0. 14’928 Sätze laden und auswerten im Median 482,3 ms, isolierte Berechnung über die ganze Historie 8,8 ms und über die halbe 7,9 ms auf diesem Rechner. Zeitmessungen sind unter paralleler Last empfindlich. React meldet weiterhin in älteren Tests asynchrone Zustandsänderungen ausserhalb von act.

### Browserabnahme

- [Neuer Ablauf bei 393 px](screenshots/393x852-planwechsel.png) und [bei 320 px](screenshots/320x568-planwechsel.png). Beim ersten Bild war der äusserste Punkt angeschnitten. Nach der Anpassung der Breite verschwand beim Drehen der gewählte Tag. Die Zeitachse führt die Auswahl beim Drehen jetzt innerhalb der Leiste nach. Regression in scripts/verify/v8.mjs für 320, 393, 430 px samt Mindestbreite 44 px und vollständig sichtbarer Auswahl. Typecheck, Build, erneuter Browsertest und 165/165 gezielte Tests erfolgreich.
- Alle sieben [Browserprüfungen](PRUEFUNG.md) vor der letzten Anpassung an der Leiste mit Exit 0. Der Build prüft die 10 Muskelgruppen am unveränderten Modell. Vite warnt vor grossen Dateien für den Einstieg und die Körperansicht. Die sieben Chromium-Läufe für V8 verwendeten eine ruhende Ersatzansicht. Auf diese Weise wurden keine 3D- oder nativen iOS-Tests ersetzt.
- scripts/verify/v8-profile.mjs baut aus synthetischen Daten ein Importbeispiel und prüft es per echtem Dateidialog im leeren Browserprofil und nach einem Offline-Neustart. Stand vom 20.12.2026 mit 6 abgeschlossenen Trainings, 12 Sätzen, 110 kg als manuellem Single, 34 bestätigten Food-Tagen und 15 Wiegetagen. Bei späterer Nutzung rückt das Zeitfenster mit dem jeweiligen Montag weiter. Keine Profildatei eingecheckt.

### Stand 2498fb0

Private Vorschau unter `/v8/` mit den direkten Einstiegen und zehn eigenen Prüfpunkten in `/v8-test.html`. Separater Kontrolllauf nach dem letzten Build, Exit 0. Im selben isolierten Browser die V5- und V8-Einführung mit verschiedenen Wochenzielen durchlaufen, beide Service Worker und getrennte Datenbanken geprüft. Nach Netztrennung beide Apps kalt gestartet, Gym und Food geöffnet, alle gespeicherten Daten identisch. V5-Prüflisten mit 45 und 6 Punkten sowie die neue Liste mit 10 Punkten und speicherbarem Fortschritt erreichbar.

Die Versionsstände bleiben getrennt. V5 auf aca17fe, Körperversuch auf 720bbb6. Der Arbeitszweig codex/momentum-v8 ist lokal ab aca17fe gesichert. Kein Merge, kein Deployment. Vor einer Freigabe der Kraftanzeige bleiben Tests mit wechselndem Übungsmix und Reisezeitzonen, für adaptive Ziele die fachliche Prüfung und für den nativen Teil ein echtes iPhone mit Xcode offen.

### Rückmeldung zum Einstieg · nach af50fc0

Bei 393 × 852 mit 59 px oben und 34 px unten brauchte die Begrüssung 63 px zu viel. Die allgemeine Fokusregel setzte den Radius auf 4 px. Neu gibt der Stern Platz frei, die Glasfassung bleibt beim Schreiben rund und die Seite berücksichtigt den sichtbaren Ausschnitt über der Tastatur. Der erste Touch-Test zeigte einen Sprung vor «Weiter», wenn das Feld den Fokus verlor. Das Layout bleibt deshalb bis zur Rückkehr der vollen Höhe kompakt.

- [Einstieg bei 393 × 852](screenshots/393x852-einstieg.png), [320 × 568](screenshots/320x568-einstieg.png), [Fokus](screenshots/393x852-namensfeld.png), [mit 455 px verfügbarem Platz](screenshots/393x455-tastatur.png), [Abschluss](screenshots/393x852-abschluss.png). Chromium, de-CH, DPR 1. In sechs installierten und drei Browser-Konfigurationen bei Standardschrift keine Überhöhe. 52 px zwischen «Weiter» und unterer Kante bei 393 × 852 mit 59/34 px Sicherheitsabständen. Bei grösserer Schrift bleibt Scrollen möglich.
- Nach dem ersten Prüflauf die Seitenabstände auf die gemeinsamen Randwerte umgestellt. TypeScript, Vite, alle 216/216 Tests aus src/app, src/styles und src/features/onboarding, phone-frame.mjs und v8-name.mjs mit Exit 0. Der Touch-Test prüft auch das Schliessen der Tastatur, die verkleinerte und verschobene sichtbare Fläche und das Weitergehen beim ersten Tipp. Namensänderung und Löschen offline erfolgreich.
- Versionswechsel im persönlichen Vorschauprofil über «Neu laden». Alle 14 Sammlungen einschliesslich Vorname und Wochenziel nach Wechsel und Offline-Neustart identisch, Testdatenbank V5 separat. Am iPhone bleiben der native Tastaturübergang, Autofill und der untere Rand bei Home-Bildschirm-Start zu prüfen. Für den Ersteinstieg bei abgeschlossenem Profil die Vorschau in einer frischen privaten Safari-Sitzung öffnen. Bestehende Daten behalten.

### AutoFill und vertikales Ziehen in Gym · nach 1426f13

- Das echte Kontakt-AutoFill in Chromium reproduzierte die zweite Kapsel. Zusätzliche 12 px verschoben den Namen von x = 86 auf 98. Das Eingabeelement umfasst jetzt die ganze Glasfläche und das Icon liegt darüber. [AutoFill nach der Korrektur](screenshots/393x852-autofill.png), x = 86 vor und nach dem Ausfüllen.
- Die leere Gym-Seite hatte bei 393 × 852 keinen Scrollweg. Food hatte 60 px. Nur bei kurzem Gym-Inhalt ergänzt die Mindesthöhe des inneren Bereichs einen CSS-Pixel für das native Federn. Mit Testtraining bleibt der Weg bei 72 px. [Scrollen über dem geladenen Körper](screenshots/393x852-gym-scroll.png). Das Dock bleibt bei y = 826 und das Dokument bei 0.
- Vite, v8-touch.mjs mit und ohne WebGL, phone-frame.mjs, v8-name.mjs und 232/232 gezielte Tests bestanden. Mit dem iPhone noch echte Kontaktvorschläge und das Federn bei leerem Gym in beiden Richtungen prüfen. V5 und der in der App geladene Körper blieben unverändert.
- Das Testprofil mit gespeichertem Vornamen wurde in der persönlichen Vorschau per «Neu laden» aktualisiert. Alle 14 Sammlungen auch nach Offline-Neustart identisch. Links, getrennte Caches und Testprofile geprüft, Exit 0.

### Freigabe der Körperstudie III für V8

Die isolierte Studie wurde vom Nutzer zur Übernahme in die App freigegeben. Referenz ist `codex/momentum-v5-body` bei `b926b6a`. Ausgang der Integration ist V8 bei `1c496d6`. V5, die eigenständigen Studien und die Live-Branches bleiben unverändert. Die Studie liefert die Form und das Studiolicht. Für die App sind die Mobilgrenzen, echte Trainingszustände, zehn Trefferflächen und alle Standbilder zu prüfen. Die Referenzdatei hat 128’000 Dreiecke und 3’329’776 Byte.

Der [Mobilexport](../../tools/body/README.md) aus der freigegebenen Originaldatei hat 50’140 Dreiecke und 705’760 Byte. Er verwendet die Studiogeometrie mit reduzierter Netzdichte, übertragenen Normalen und der vorberechneten Verschattung. Abstand der exportierten Punkte zu den ermittelten Stellen auf der Originaloberfläche im Median 0,05 mm und im 99. Perzentil 0,15 mm. Das ist kein beidseitiges Fehlermaximum. Der externe glTF-Validator meldete 0 Fehler und 0 Warnungen. Geometrieprüfung mit 59/59 Treffern. Für die genehmigte Pose gelten die gemessenen eigenen Bereiche für Hand, Hals und Ellenbogen. Training und Abschluss erhalten gemeinsam gerenderte Standbilder. Die Sichtbarkeit einer Region im Export wird ohne den Lichtschein bestimmt.

[Studienfarben im App-Viewer](screenshots/forma-studie.webp) · [Gym mit Testhistorie](screenshots/forma-gym.webp) · [Brustdetail](screenshots/forma-brust.webp). Der interaktive Prüflauf mit Chromium und WebGL trifft 10/10 Muskelgruppen, ignoriert die Shorts vorne und hinten und prüft die Kamerawinkel. Zwei Standbilder und 45 Farbausschnitte wurden aus dem echten Viewer erzeugt. Der wiederholte Mobilexport ist bytegleich. Ein Scrolltest nach dem Build zeigt noch eine untere Schnittkante, sobald der Körper die feste Statusleiste oben erreicht.

### Scrollkorrektur nach c08b2f0

Überdeckt die Statusleiste oben einen Teil des WebGL-Canvas, schnitt Chromium unten bei 72 px Scrollweg beide Füsse ab. Der Fehler trat mit DPR 1 und 2 auf. Die gleiche deckende blaue Fläche wird jetzt direkt im Hintergrundbild der Leiste gezeichnet. [Ergebnis im V8-Build bei DPR 2](screenshots/forma-scroll.webp). Der Test in `scripts/verify/v8-touch.mjs` prüft im gerenderten Bildschirm beide Füsse (297 und 293 helle Pixel), das Öffnen und Schliessen des Brustdetails, Kontakt-Autofill und vertikales Ziehen bei kurzem und langem Inhalt.

### Krafttrend und Wochenverlauf nach 078fd68

Neue Sätze und Sessions speichern den lokalen Erfassungstag als optionales Feld `capturedDayV1` der Sicherung. Kein Umschreiben bestehender Profile. Fehlt der ursprüngliche lokale Tag, bleibt ein Konflikt mit dem UTC-Datum als unbekannt markiert und manuell korrigierbar. Der Wechsel der Gerätezeitzone beeinflusst diesen Vergleich damit nicht mehr. Wenn eine neu vergleichbare Übung allein die Richtung einer Muskelgruppe verändern würde, verwendet die Anzeige vorläufig die weiterlaufenden Übungen. Die neue Übung zählt nach ihrem nächsten vergleichbaren Tag mit. Ihre eigene Leistung und Trainingstage bleiben durchgehend sichtbar. Diese Testregel ist eine Produktannahme.

Der Wochenverlauf berechnet die mittlere Zufuhr über bestätigte Tage. Wechselnde fehlende Samstage und Sonntage in den letzten drei Wochen werden als wiederkehrende Lücke erkannt. Weiterhin keine automatische Kalorienempfehlung. 209 gezielte Tests in sechs Dateien erfolgreich, darunter Export/Import, aktive Sätze, Reisezeiten, Übungsmix, Wochen und Körper.

### Prüfung des Übungsmixes nach 383d294

Die erste Regel nahm bei zwei Prüfungen des bestehenden Testprofils auch Übungen heraus, die bereits seit Beginn trainiert wurden, aber erst später vier vergleichbare Tage hatten. Korrektur auf Übungen, die nach dem ersten belastbaren Muskeltrend neu begonnen haben. Die unveränderten Sollwerte des Profils und die neuen Fälle für echte Neuzugänge bestehen. 34/34 mit den zwei Tests zur Trennung der iOS-Messungen. Die sieben V8-Browserläufe am ersten Integrationsbuild bestanden. Beim Test der Migration auf Schema 8 blieben alle 13 V5-Sammlungen mit 31 Sätzen und einem manuellen Eintrag erhalten.

### Separater iPhone-Prototyp nach b44c701

[Momentum Lab](../../ios/README.md) verwendet eine eigene Datenbank und lädt die V8-Oberfläche samt mobilem Körper aus dem App-Paket. Der Web-Build der PWA enthält keine iPhone-Schalter oder native Schnittstelle. Im Prototyp bleiben beide Optionen zunächst aus. Nach Freigabe können Messwerte aus Health ausschliesslich den temporären Wochenverlauf ergänzen. Eigene Werte haben Vorrang. Gerätezugriff und Health-Daten gelangen weder ins Backup noch in Widgets. Die beiden Widgetgrössen erhalten bei Einwilligung nur die freigegebenen Summen und den Trainingsstatus. Die Zahlendarstellung endet um Mitternacht. Das [Porträt](../../ios/Widgets/Portrait.png) wurde mit dem eingebauten Modell gerendert.

Beide Web-Builds erfolgreich. Zwei Tests zu Messwerten und Berechtigungen bestanden. `scripts/verify/v8-native.mjs` prüft den Build auf die Trennung von PWA und iPhone und das Verhalten des iPhone-Webpakets ohne lokale Schnittstelle. Ein normaler HTTP-Ursprung erhält keine native Verbindung, der iPhone-Build registriert keinen Service Worker und beide Modelle sind bytegleich. Die fünf Swift-Dateien mit Tree-sitter ohne Syntaxfehler gelesen und die beiden Targets im YAML geprüft. Es fehlen Xcode, iOS-SDK, Signierung und echtes Gerät. Damit sind insbesondere Typprüfung der Apple-APIs, Gerätezugriff, Kamera, Dateiübernahme und beide Widget-Darstellungen noch offen.

### Abnahme der Web-Vorschau mit 3a6fc9a

- 1’709/1’709 Tests in 115 Dateien mit einem Worker. TypeScript, GLB-Prüfung und beide Web-Pakete erfolgreich. Bestehende React-Hinweise zu `act` und Vite-Hinweise zur Grösse des Einstiegs und des nachgeladenen 3D-Viewers bleiben bestehen. Laufzeit, Wärme und Ladezeit auf dem iPhone messen.
- Die sieben [V8-Browserprüfungen](PRUEFUNG.md) sind grün. Der erweiterte Reisetest versuchte im ersten Lauf, die Zeitzone über zwei Schnittstellen gleichzeitig zu setzen. Nach Umstellung auf eine einzige Browser-Sitzung blieben die Originaldaten, 0 % im ursprünglichen Ablauf und −10 % im neuen Ablauf beim Offline-Wechsel zwischen Honolulu, Kiritimati und Zürich identisch. Im [Wochenverlauf](screenshots/393x852-wochen.png) ergaben 28 bestätigte Tage und 12 Wiegungen 2’400 kcal im Tagesmittel und +0,2 kg/Woche.
- [Drei Ansichten](screenshots/forma-ansichten.webp), [Kaltstart ohne Netz](screenshots/forma-offline.webp), [laufendes Training](screenshots/393x852-gym-link.png) und [Abschluss](screenshots/393x852-wochenziel.png) geprüft. WebGL in Chromium mit SwiftShader für Modell, Berührungen und Scrollen. Training und Abschluss verwenden die vorgesehenen Standbilder. Die Farben folgen den Daten des Testprofils.
- Persönliche Vorschau unter `/v8/` über «Neu laden» aktualisiert, nachher offline geöffnet. Alle 14 Sammlungen wurden vor und nach dem Wechsel verglichen, kein Eintrag verändert. Im separaten Migrationstest blieben alle 13 vorherigen Sammlungen erhalten. Das synthetische Profil konnte über den Dateidialog importiert werden. Die persönliche Prüfliste unter `/v8-test.html` enthält die zehn bisherigen sowie fünf zusätzliche Punkte zur Figur.
- Nächste Schritte sind der Test mit Safari und installierter Web-App, der signierte [iPhone-Versuch](../../ios/README.md) und die fachliche Prüfung der [adaptiven Ziele](02-kalorien.md). Die Zielvorschläge und ihre Übernahme bleiben bis zur Prüfung offen. Es gab kein Deployment und keinen Merge.

### iPhone-Rückmeldung nach b1f08f6 · Fokus beim Schliessen

Alle 15 Punkte der V8-Vorschau wurden am iPhone als bestanden gemeldet. Zwei zusätzliche Beobachtungen betreffen den blauen Rahmen nach dem Schliessen eines Muskels und die unklare Meldung im Zielrechner.

Der Fokus kehrt weiterhin zur Muskelzeile zurück. Nur wenn ein Zeigegerät das Detail schliesst, entfällt der Rahmen bis zum nächsten Tastendruck oder Fokuswechsel. [V8 nach dem Antippen des X](screenshots/muskel-zurueck.webp). 19/19 Tests für Dialog und Zeiger. Der neue Regressionstest schlug vor der Korrektur fehl. `v8-touch.mjs` mit WebGL bei DPR 2 prüft sowohl den Weg über das 3D-Modell als auch über die Liste. Chromium setzt bei Touch von sich aus keinen Rahmen. Den zusätzlich auf dem iPhone beobachteten Zustand `:focus-visible` deshalb auch erzwungen und den gerenderten Umriss geprüft. Mit Enter und Escape bleibt der Tastaturfokus sichtbar. Der direkte Test auf Safari steht aus.

### F7 · Tagesziele nach 6b7e568

Die iPhone-Eingabe war vollständig. Im alten Rechner führte schon ein Ziel knapp oberhalb von BMI 25 zur selben Meldung wie ein fehlendes Feld. Die neuen Grenzen gelten auf ausdrücklichen Wunsch symmetrisch um die bisherigen Mittelpunkte. Aktuelles Gewicht von BMI 12,75 bis unter 35,75 und Zielgewicht von BMI 15,25 bis einschliesslich 28,25. Diese Eingabebereiche sind Produktvorgaben und keine medizinischen Zielbereiche. Der Vergleich erfolgt vor dem Runden. Es gelten weiterhin die übrigen [Eingabegrenzen der V5-Schätzung](../v5/QUELLEN.md), auch die maximale Abweichung von 15 % zwischen den Gewichten. Die App benennt die jeweilige Ursache.

Für ein Abnehmziel unter BMI 18,5 zeigt die App ausschliesslich den geschätzten Erhaltungsbedarf und verweist zur manuellen Eingabe. Auch eine zuvor ausgewählte Differenz erzeugt dann keinen Vorschlag. Ein unveränderter früherer Rechenvorschlag wird beim Wechsel durch den manuellen Entwurf ersetzt. Erst «Ziele speichern» schreibt in die Datenbank. Keine Änderung am Wochenverlauf oder an der noch offenen Freigabe adaptiver Ziele.

Der neue Test mit einem synthetischen Ziel über BMI 25 schlug im Ausgangsstand fehl. Die Grenztests einschliesslich Dezimaleingaben sind jetzt grün. [Ergebnis zur Prüfung](screenshots/ziele-pruefen.webp) und [Erhaltungsbedarf ohne automatisches Defizit](screenshots/ziele-manuell.webp) mit synthetischen Daten. Persönliche Eingaben und Bilder aus der Rückmeldung bleiben ausserhalb des Repos.

### Kopfzeile im Training nach 8df9b22

Der obere Abstand zur Statusleiste im Training wächst bei vorhandenem oberen Sicherheitsbereich um bis zu 12 px. Der Abstand zur Übung wird dabei um bis zu 8 px kleiner. In der Aufnahme bei 393 × 852 mit 59 px Sicherheitsbereich steht die Leiste bei y = 79 statt 67 und die Übung nur 4 px tiefer. Bei 320 px Breite brach «Bankdrücken» vor dem letzten Buchstaben um. Kleinere horizontale Abstände vermeiden das jetzt mit unveränderter Schrift. [Push A bei 393 px](screenshots/push-a-kopf.webp). Die übrigen Seiten behalten ihre Abstände.

317/317 gezielte Tests in 22 Dateien. TypeScript, Modellvalidierung und Web-Build erfolgreich. Browserprüfungen zu Workout, Rechner, direkten Einstiegen und Wochenverlauf bestanden. `v8-workout-header.mjs` prüft 393, 375 und 320 px Breite sowie das Querformat mit 852 px. `v8-estimate.mjs` prüft die BMI-Meldungen in Deutsch und Englisch, den Wechsel zur manuellen Eingabe mit und ohne Entwurf, die Bestätigung und den Offline-Neustart. Bestehende React-Hinweise zu act und Vite-Hinweise zur Paketgrösse bleiben. Ob der systemseitige Weichzeichner auf dem iPhone aus dem Text verschwunden ist, muss am Gerät geprüft werden.

### iPhone-Symbol der privaten Vorschau nach 4ef3a71

Die PNG-Datei mit dem violetten Stern aus 7431662 war unverändert vorhanden. Auf dem lokalen Server liefert der Abruf über den App-Pfad ein Bild, über die private Vorschauadresse ohne Sitzung jedoch HTTP 401 mit HTML. Ein separater iOS-Abruf ohne die Sitzung ist eine mögliche Ursache für die «M»-Kachel. Die tatsächlich von iOS gewählte Quelle ist von hier aus nicht beobachtbar.

Das Dokument bindet das Manifest mit Sitzungsdaten ein und nennt den vollständigen App-Pfad und die Grösse des Apple-Symbols. Ausschliesslich der private Build unter `/v8/` enthält zusätzlich eine eingebettete Kopie des Originals. Der Worker nimmt die fertige HTML-Datei in seine Versionsberechnung auf. Im ersten Versuch wurde der Worker vor dem HTML erzeugt. Nach Verlegung des Plugins an das Ende der Build-Reihenfolge stimmt der Fingerabdruck mit der ausgelieferten Datei überein. Die beiden Quellen des 180 × 180 px grossen Sterns sind bytegleich und im Offline-Browser dekodierbar. Die persönliche Prüfseite verlinkt das Original separat. Der Wechsel über «Neu laden» liess alle 14 Sammlungen im isolierten Profil unverändert.

Im Safari-Menü «Zum Home-Bildschirm» die Symbolvorschau vor dem Hinzufügen prüfen. Bereits angelegte Kacheln können ihr bisheriges Bild behalten. Eine bestehende Installation mit lokalen Daten für diese Prüfung behalten. Kein Löschen oder Zurücksetzen von Website-Daten nötig.

### Stern direkt für die iPhone-Installation nach e46729a

Die private Vorschau hat für Safari jetzt eine einzige Apple-Symboladresse. Sie verweist auf [den bereits veröffentlichten Stern](https://hnd7k02.github.io/Momentum-App/apple-touch-icon.png) von Momentum. Die geschützte Vorschauadresse und die zweite eingebettete URL konkurrieren damit nicht mehr. Ohne Anmeldedaten und auch mit Safari-Kennung kam HTTP 200 mit dem bytegleichen, deckenden PNG in 180 × 180 px zurück. Der Link setzt die Referrer-Richtlinie auf `no-referrer`. Nur dieses Symbol der privaten Vorschau benötigt beim Hinzufügen den öffentlichen Bildabruf. Startseite, App-Daten, Manifest und die lokalen Symbole bleiben bei V8. Auf der veröffentlichten Website wurde nichts geändert.

Der Browsercheck `scripts/verify/v8-icon.mjs` prüft die eindeutige URL, den lokalen Start und die Offline-Dateien. Mit `CHECK_PUBLISHED_ICON=1` vergleicht er auch die öffentliche Antwort. Im Update-Test von e46729a blieben alle 14 Sammlungen vor und nach dem Offline-Start gleich. Der bisherige Test auf die alte Schreibweise der Apple-Verknüpfung schlug fehl. Er prüft jetzt Pfad, Anzahl und Grösse. 37/37 Symbol- und Designtests bestehen. Safari muss die tatsächliche Symbolwahl auf dem Gerät noch bestätigen. Bereits installierte Kacheln können ihr altes Symbol behalten.

Auch im nativen iPhone-Prototyp ist der Stern jetzt als AppIcon im Xcode-Assetkatalog hinterlegt. Das bestehende Werkzeug erzeugt aus derselben Vektordatei ein deckendes RGB-PNG mit 1024 × 1024 px. Alle acht Dateien stimmen beim erneuten Rendern mit der Quelle überein. Der V8-Vorschaubuild sowie die lokalen Web-Builds für den Standardpfad und für iOS wurden geprüft. Die beiden letzteren nutzen für das Symbol ausschliesslich lokale Dateien. Xcode und die Installation auf dem iPhone stehen weiterhin aus.

### WidgetKit nach 159b81c

Das kleine Gym-Widget bekommt einen neuen Anschnitt und ein aus dem Modell gerendertes Porträt. Der zweite Bildvergleich verschiebt die Schulter nach rechts, damit «Trainingstage» auf dem dunklen Grund steht. Bei grosser Schrift wird das Bild kleiner. Die beiden Formate verwenden echte Ziele und zählen unterschiedliche Trainingstage. Der Stand für die App Group liest nur die aktuelle Woche, die laufende Einheit, die heutige Ernährung und das gültige Tagesziel. Der Katalog und frühere Mahlzeiten werden dafür nicht geladen. Zahlen bleiben freiwillig. Ohne Freigabe bleiben die Einstiege sichtbar.

[Geometrie mit Beispieldaten](screenshots/widget-example.png) und [ohne Freigabe](screenshots/widget-private.png) sind Browserstudien mit dem echten PNG, keine WidgetKit-Aufnahmen. 4/4 Tests mit IndexedDB und der iOS-Schnittstelle sowie TypeScript erfolgreich. Der erste Test wollte ein Lebensmittel ohne kcal speichern. Das Modell lehnt es korrekt ab. Die Prüfung deckt jetzt diese Ablehnung, Überschreitung, Tageswechsel, zwei Trainings an einem Tag und das Fortsetzen ab. Swift-Syntax mit Tree-sitter geprüft. Die Ausführung unter Xcode und auf iOS bleibt offen.

### Bereichswechsel und Abstand nach 8b712f8

Die Rückmeldung erweitert die ursprüngliche Tippnavigation. [Gym](screenshots/gym-switch.png) und [Food](screenshots/food-switch.png) verwenden einen breiteren Schalter am selben Ort. Nur ein deutliches horizontales Wischen ab 26 px auf der Kapsel wechselt den Bereich. Tippen und Tastatur bleiben erhalten. Der neue Abstand bei vorhandener Statusleiste gilt auch für den gemeinsamen Kopf. Bei 393 × 852 und 59 px oberem Sicherheitsabstand vorher y = 67, jetzt y = 79. Die Körperfläche und das Dock behalten ihre Grössen.

136/136 Tests, Build und Modellprüfung bestanden. v8-area-header.mjs schlug vor der Korrektur bei 67 statt 79 fehl. Danach mit WebGL auf vier Breiten grün, einschliesslich identischer Schalterposition. Der erste Bildvergleich zeigte noch 4 px Versatz in Food, nun korrigiert. Wischen, Abbruch, vertikales und diagonales Ziehen, Körperdrehung, Tippen und Enter geprüft. v8-touch.mjs mit WebGL prüft Scrollen, sichtbare Füsse und Fokus. Die tatsächliche iOS-Weichzeichnung und Randgesten bleiben am Gerät zu beurteilen.

### Adaptive Ziele nach cb451c0

[Einrichtung](screenshots/adaptive-setup.png), [Wochenvergleich](screenshots/adaptive-change.png) und [Hinweis](screenshots/adaptive-hint.png) sind im [separaten Beispielprofil](PRUEFUNG.md#adaptive-ziele-mit-synthetischem-verlauf) bedienbar. Die normale V8 und die iOS-Kopie enthalten weder Beispieldaten noch die Entscheidung über einen neuen Kalorienwert. Der Wochenverlauf bleibt dort unverändert. Die fachliche Prüfung aus 02 steht aus.

Die Testregel betrachtet drei oder vier abgeschlossene Wochen nach dem letzten Zielwechsel. Mindestens sechs bestätigte Tage und drei Wiegetage pro Woche, keine wiederkehrenden Lücken. Bei stark schwankendem Gewicht oder abweichender Energiezufuhr wird ausgesetzt. Zwei aufeinanderfolgende Abweichungen und ein robuster Trend ausserhalb der Toleranz von 0,1 kg pro Woche sind nötig. Der Schritt beträgt 100 kcal. Weitere reine Testgrenzen sind 1’800 bis 3’600 kcal, 18 bis 64 Jahre, 140 bis 215 cm, BMI ab 20 bis unter 30 und eine Bestätigung innerhalb von 90 Tagen. Die auf Wunsch erweiterten Grenzen des normalen Zielrechners sind davon unabhängig.

Gespeichert werden die versionierte Einstellung, Grösse, gewünschte Rate und Prüfdatum sowie gegebenenfalls die Woche der Ablehnung. Die Auswertung ist freiwillig. Keine Speicherung der Altersangabe oder der Eignungsantwort. Eine Transaktion prüft vor der Annahme nochmals denselben Datenstand. Bei einem Makrokonflikt ist eine weitere Zustimmung nötig. Doppelte Übernahme, veraltete Vorschläge, Sicherung, fehlerhafter Import und Rücknahme sind getestet. Beibehalten und die Rückkehr zur manuellen Nutzung ändern keine früheren Ziele.

16/16 gezielte Tests bestanden. Der Browserdurchlauf über das gesamte Beispiel einschliesslich Offline-Neustart und getrenntem Cache war erfolgreich. Bei 320 px kürzere Überschrift, im Querformat eine eigene Zeile für den Hinweis. Die erste Gesamtprüfung fand zwei Farbwerte ausserhalb der Designvariablen und eine unerwünschte Abhängigkeit vom Gym-Prüfprofil. Die Farben stammen jetzt aus den bestehenden Variablen. Das Labor legt nur seine vier Beispielwochen, Einstellungen und Konfiguration in einer leeren eigenen Datenbank an.

### Paket und Endkontrolle nach 2da83d7

- App-Tests in den beiden Zeitzonen 1’610/1’610. Werkzeugtests 111/111. Die Sandbox verweigerte beim ersten Lauf Node-Unterprozesse mit EPERM. Der separate Werkzeuglauf durfte sie starten und bestand. Die beiden bereinigten Regeln für Farben und Profilimporte sind wieder grün. TypeScript, Modellprüfung sowie die drei Builds für Web, Beispiel und iOS erfolgreich.
- Die Browserprüfungen v8-area-header, v8-weekly, v8-estimate, v8-icon, v8-native, v8-adaptive und v8-upgrade bestanden. Beim Wechsel von Schema 7 auf 8 und dem anschliessenden Offline-Start blieben alle 13 früheren Datensammlungen mit 31 Sätzen und einem Food-Eintrag unverändert. Am lokalen Server waren alle 45 Ressourcen für V8 und 48 für das Beispiel erreichbar.
- Das iPhone-Archiv enthält die Swift-Quellen, beide Widgetgrössen, die lokale Web-Oberfläche, das Modell, das App-Symbol, Lizenzhinweise, die XcodeGen-Konfiguration und [den Projektstart](../../ios/README.md). ZIP-Integrität, Swift-Syntax in fünf Dateien, gleiches GLB, Kennungen, vorhandene Ressourcen und Abgrenzung der Web-Builds geprüft. Keine signierte Installation. Auf dem Mac mit Xcode bauen und signieren. HealthKit, WidgetKit, Kamera und Persistenz im lokalen WebKit-Ursprung sowie das Material der iOS-Statusleiste sind am Gerät offen.
- Ausschliesslich der V8-Entwicklungszweig ist geändert. Keine Änderung am Live-Zweig, kein Merge und kein Deployment.

### Simulatorstart mit Xcode 15.2 nach ac26362

Das separate Archiv Momentum-Xcode-15.zip enthält ein bereits erzeugtes MomentumLab.xcodeproj, ein gemeinsames Startschema, App, Widgets, lokale Web-Dateien und alle benötigten Projektressourcen. Das ursprüngliche XcodeGen-Archiv ist ebenfalls aktualisiert. Die Variante von WKWebView.callAsyncJavaScript mit Completion-Handler verlangt laut Apple die Argumente in:in:. Die App erstellt ihren Host auf dem Main Actor. Keine Änderung an Web-App, Datenbank oder Live-Zweig.

Der Xcode-Projektparser liest die App als erstes Ziel. Die App kompiliert vier Swift-Dateien und bindet die Erweiterung ein, die zwei Swift-Dateien verwendet. Entitlements, Plists, Verweise im Startschema, Ressourcenpfade, Swift-Syntax und Integrität des ZIP geprüft. Die Strukturprüfung unter Linux ersetzt keinen Build auf dem Mac. Simulatorlauf mit iOS 17.2, Signierung und Betrieb auf dem echten iPhone bleiben offen.
