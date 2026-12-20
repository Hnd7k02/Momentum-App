# V5 · Daten und Rechenannahmen

Geprüft am 20.12.2026. Siehe [Lizenzen](../../THIRD-PARTY-NOTICES.md) und [Prüfprotokoll](STATUS.md).

## Lebensmittel

[BLV 7.1](https://www.naehrwertdaten.ch/de/informationen/) vom 01.07.2026. Mit openpyxl und `python tools/blv.py DE.xlsx EN.xlsx` aus den ersten beiden Blättern der beiden Publikationen reproduzierbar. 1’246 IDs, Namen, Synonyme, ausgewählte Zahlen pro 100 g essbarem Anteil, einschliesslich Getränken. Leere Zellen, «Spuren» und andere nicht numerische Angaben bleiben unbekannt. Keine Umrechnung auf ml.

| Datei | SHA-256 |
|---|---|
| [DE.xlsx](https://naehrwertdaten.ch/wp-content/uploads/2026/07/Schweizer_Nahrwertdatenbank.xlsx) | f4bb854944ef811f9b8463984389f8121e73278c4fd24fc3e8d16336cb711270 |
| [EN.xlsx](https://naehrwertdaten.ch/wp-content/uploads/2026/07/Swiss_food_composition_database.xlsx) | 323bae2eecd639d2c3b3bf3797d30b1426ccb0253fb62810f522778b38089196 |

[Open Food Facts](https://openfoodfacts.github.io/openfoodfacts-server/api/) und [Search-a-licious](https://openfoodfacts.github.io/search-a-licious/users/ref-openapi/). Opt-in je Abfrage, nur Code oder Suchtext und übliche technische Verbindungsdaten. Kein Cookie, Referrer, Foto oder Nutzerprofil. 100 Produktabfragen bzw. 10 Suchen je Minute und Instanz, Backoff bei 429. Die API liefert normalisierte Mineralstoff- und Vitaminmengen in g, Anzeige je nach Stoff in mg oder µg. Mengen und Nährwerte auf 100 g bzw. 100 ml prüfen. Nur passende Portionsgrössen. Kein Schliessen von Lücken mit ähnlichen Produkten. Vorsicht bei fehlerhaften Deklarationen und uneindeutig gekennzeichneten Flüssigkeiten. Maximal 32 JPEG-Vorschaubilder bis je 200 kB im RAM.

Bei Browseraufrufen bestimmt der Browser den User-Agent. V3 akzeptiert app_name und app_version, die Volltextsuche weist beide als unzulässig zurück. Origin bleibt sichtbar. Vor Veröffentlichung Identifikation bzw. Registrierung mit OFF klären. Begrenzung nach IP, Verfügbarkeit und tatsächliche Schweizer Abdeckung bleiben externe Risiken. Die freiwillige Prüfung `node scripts/verify/off-smoke.mjs` nutzt ein leeres Dokument mit vorgesehener Origin im Testbrowser. Sie liest zwei öffentliche Beispiele ohne Nutzerdaten.

## Schätzung und Referenzen

- [Mifflin–St Jeor 1990](https://pubmed.ncbi.nlm.nih.gov/2305711/) in kcal/Tag. 10 × kg + 6,25 × cm − 5 × Jahre + 5 bzw. −161. Ein [DGE-PAL](https://www.dge.de/wissenschaft/referenzwerte/energie/) mit Basis 1,4 / 1,6 / 1,8 für sitzend, gemischt oder aktiv. Regelmässiger Sport erhöht die Kategorie um eine Stufe bis maximal 1,8. Keine Gutschrift aus Trainings.
- Zieltempo als frei gewählte Energiedifferenz 0 oder ±200 / ±400 kcal/Tag. Null für Erhalt, Richtung aus dem Ziel. [CDC](https://www.cdc.gov/healthy-weight-growth/losing-weight/index.html) empfiehlt graduelle Veränderungen. Die Stufen sind eine vorsichtige Produktannahme, keine Prognose einer wöchentlichen Gewichtsänderung.
- [Health Canada, AMDR-Tabelle 2](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/reference-values-macronutrients.html) nennt für Erwachsene 45–65 / 10–35 / 20–35 Energieprozent für Kohlenhydrate, Protein und Fett. Editierbarer Startwert 50 / 20 / 30, gerechnet mit 4 / 4 / 9 kcal/g. Deklarierte Energie bleibt erhalten.
- Zusätzliche Einschränkungen der App für die Schätzung bei gesunden Erwachsenen ausserhalb Schwangerschaft und Stillzeit. 18–64 Jahre, 140–215 cm, 45–140 kg, [BMI](https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html) mindestens 18,5 und unter 30, Ziel bis 25 und höchstens 15 % Abweichung. Ergebnis mindestens Ruhebedarf und 1’600 bis 4’000 kcal/Tag. Diese Filter sind keine klinischen Grenzwerte oder individuelle Eignungsprüfung. Manuell bleiben alle Werte frei.
- [BLV-Zufuhrwerte](https://www.blv.admin.ch/de/naehrstoffzufuhr), [Tabelle Juni 2022](https://www.blv.admin.ch/dam/de/sd-web/FLClcT03o4I6/nutrient-requirements-ch-2022.xlsx), Blatt nutrients, Zeilen 22/49. Optionaler Vergleich nur für 25–64 Jahre, ohne Schwangerschaft und Stillzeit. Siehe `reference` in src/core/food/nutrition.ts und Einheiten in src/core/model/v5.ts. Für Zink fehlen Angaben zu Phytat und für Eisen bei Frauen zum Menopausenstatus. Deshalb dort nur Mengen. Keine Hochrechnung bei fehlenden Daten.
