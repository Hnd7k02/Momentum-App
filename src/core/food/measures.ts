import type { Food } from '../model/v5';

/**
 * Everyday portions: what one piece, slice or spoon of a food weighs.
 *
 * Typical household weights of the edible part, estimated for this app and
 * not taken from the Swiss Food Composition Database; the interface says
 * «ca.». They only offer an amount, grams are what is stored. Foods of the
 * database only: a brand's product has its own portion or none.
 */
const names = {
  Apfel: ['Apfel', 'Äpfel', 'apple', 'apples'],
  Aprikose: ['Aprikose', 'Aprikosen', 'apricot', 'apricots'],
  Avocado: ['Avocado', 'Avocados', 'avocado', 'avocados'],
  Banane: ['Banane', 'Bananen', 'banana', 'bananas'],
  Birne: ['Birne', 'Birnen', 'pear', 'pears'],
  Scheibe: ['Scheibe', 'Scheiben', 'slice', 'slices'],
  Handvoll: ['Handvoll', 'Handvoll', 'handful', 'handfuls'],
  Tafel: ['Tafel', 'Tafeln', 'bar', 'bars'],
  dl: ['dl', 'dl', 'dl', 'dl'],
  Glas: ['Glas', 'Gläser', 'glass', 'glasses'],
  Tasse: ['Tasse', 'Tassen', 'cup', 'cups'],
  Becher: ['Becher', 'Becher', 'pot', 'pots'],
  Dose: ['Dose', 'Dosen', 'can', 'cans'],
  Portion: ['Portion', 'Portionen', 'serving', 'servings'],
  Prise: ['Prise', 'Prisen', 'pinch', 'pinches'],
  Stück: ['Stück', 'Stück', 'piece', 'pieces'],
  EL: ['EL', 'EL', 'tbsp', 'tbsp'],
  TL: ['TL', 'TL', 'tsp', 'tsp'],
  'Bürli': ['Bürli', 'Bürli', 'roll', 'rolls'],
  Gipfeli: ['Gipfeli', 'Gipfeli', 'croissant', 'croissants'],
  Frucht: ['Frucht', 'Früchte', 'fruit', 'fruits'],
  Gurke: ['Gurke', 'Gurken', 'cucumber', 'cucumbers'],
  Ei: ['Ei', 'Eier', 'egg', 'eggs'],
  Eigelb: ['Eigelb', 'Eigelb', 'yolk', 'yolks'],
  Eiweiss: ['Eiweiss', 'Eiweiss', 'egg white', 'egg whites'],
  Karotte: ['Karotte', 'Karotten', 'carrot', 'carrots'],
  Kartoffel: ['Kartoffel', 'Kartoffeln', 'potato', 'potatoes'],
  Kiwi: ['Kiwi', 'Kiwis', 'kiwi', 'kiwis'],
  Mandarine: ['Mandarine', 'Mandarinen', 'mandarin', 'mandarins'],
  Kolben: ['Kolben', 'Kolben', 'cob', 'cobs'],
  Kopf: ['Kopf', 'Köpfe', 'head', 'heads'],
  Kugel: ['Kugel', 'Kugeln', 'ball', 'balls'],
  Orange: ['Orange', 'Orangen', 'orange', 'oranges'],
  Peperoni: ['Peperoni', 'Peperoni', 'pepper', 'peppers'],
  Pfirsich: ['Pfirsich', 'Pfirsiche', 'peach', 'peaches'],
  Tomate: ['Tomate', 'Tomaten', 'tomato', 'tomatoes'],
  Zucchetti: ['Zucchetti', 'Zucchetti', 'courgette', 'courgettes'],
  Zehe: ['Zehe', 'Zehen', 'clove', 'cloves'],
  Zwiebel: ['Zwiebel', 'Zwiebeln', 'onion', 'onions'],
  Zwetschge: ['Zwetschge', 'Zwetschgen', 'plum', 'plums'],
  Cervelat: ['Cervelat', 'Cervelats', 'cervelat', 'cervelats'],
  Wienerli: ['Wienerli', 'Wienerli', 'wiener', 'wieners'],
  Bratwurst: ['Bratwurst', 'Bratwürste', 'sausage', 'sausages'],
  Semmeli: ['Semmeli', 'Semmeli', 'roll', 'rolls'],
  Pizza: ['Pizza', 'Pizzen', 'pizza', 'pizzas'],
} as const;
type Name = keyof typeof names;

/** By the number of the food in the database; the first is the usual one. */
const table: Record<string, readonly (readonly [Name, number])[]> = {
  10533: [['TL', 2]], // Agar Agar
  10536: [['EL', 20], ['TL', 7]], // Agavensirup
  14093: [['EL', 20], ['TL', 7]], // Ahornsirup
  13466: [['Stück', 3]], // Alge, Nori, getrocknet
  1478: [['Portion', 300]], // Älplermagronen, zubereitet
  13398: [['Portion', 180]], // Amaranth, Samen, gekocht (ohne Zugabe von Fett und Salz)
  13397: [['Portion', 60]], // Amaranth, Samen, roh
  868: [['Stück', 5]], // Amaretti (hart)
  14295: [['Stück', 15]], // Amaretti (weich)
  1253: [['Glas', 40]], // Amaro Ramazzotti (30 vol%)
  14094: [['Scheibe', 40]], // Ananas in Ananassaft, Konserve, abgetropft
  14095: [['Portion', 125]], // Ananas in Ananassaft, Konserve, nicht abgetropft
  617: [['Scheibe', 40]], // Ananas in Sirup, Konserve, abgetropft
  14096: [['Scheibe', 40]], // Ananas mit Süssungsmittel, Konserve, abgetropft
  377: [['Scheibe', 80], ['Frucht', 800]], // Ananas, roh
  13880: [['Glas', 200], ['dl', 104]], // Ananassaft
  1049: [['Portion', 125]], // Apfel, gedünstet, abgetropft (ohne Zugabe von Zucker)
  435: [['Handvoll', 20]], // Apfel, geschält, getrocknet
  378: [['Apfel', 150]], // Apfel, roh
  627: [['Portion', 125]], // Apfelmus, gezuckert (Konserve)
  628: [['Portion', 125]], // Apfelmus, ungezuckert (Konserve)
  568: [['Glas', 200], ['dl', 104]], // Apfelsaft
  1479: [['Stück', 150]], // Apfelwähe/-kuchen, hausgemacht, gebacken (mit Blätterteig)
  1480: [['Stück', 150]], // Apfelwähe/-kuchen, hausgemacht, gebacken (mit Kuchenteig)
  512: [['Glas', 300]], // Apfelwein, 4 vol%
  513: [['Glas', 300]], // Apfelwein, 6.2 vol%
  554: [['Scheibe', 20], ['Portion', 30]], // Appenzeller, viertelfett
  553: [['Scheibe', 20], ['Portion', 30]], // Appenzeller, vollfett
  621: [['Portion', 125]], // Aprikose in Sirup, Konserve, abgetropft
  14097: [['Portion', 125]], // Aprikose mit Süssungsmittel, Konserve, abgetropft
  1051: [['Portion', 125]], // Aprikose, gedünstet, abgetropft (ohne Zugabe von Zucker)
  469: [['Handvoll', 40], ['Stück', 8]], // Aprikose, getrocknet
  379: [['Aprikose', 45]], // Aprikose, roh
  1481: [['Stück', 150]], // Aprikosenwähe/-kuchen, hausgemacht, gebacken (mit Blätterteig)
  1482: [['Stück', 150]], // Aprikosenwähe/-kuchen, hausgemacht, gebacken (mit Kuchenteig)
  1653: [['Portion', 150]], // Aubergine, gedämpft (ohne Zugabe von Salz)
  1003: [['Portion', 150]], // Aubergine, gedünstet (ohne Zugabe von Fett und Salz)
  349: [['Portion', 150], ['Stück', 250]], // Aubergine, roh
  1659: [['Portion', 200]], // Auberginen-Piccata, zubereitet
  1658: [['Portion', 150]], // Auberginenscheiben, paniert, zubereitet
  10353: [['Scheibe', 15], ['Portion', 50]], // Aufschnitt (Durchschnitt)
  380: [['Avocado', 140]], // Avocado, roh
  763: [['Stück', 42]], // Bäckerhefe, gepresst
  13455: [['EL', 15], ['TL', 5]], // Balsamicoessig
  1577: [['Portion', 300]], // Bami Goreng, zubereitet
  740: [['Handvoll', 30]], // Banane, gedörrt
  741: [['Handvoll', 30]], // Banane, getrocknet
  381: [['Banane', 120]], // Banane, roh
  13937: [['EL', 15], ['TL', 5]], // Barbecue Grillsauce
  464: [['EL', 3]], // Basilikum, roh
  1248: [['Stück', 10]], // Basler Leckerli
  1268: [['Scheibe', 50]], // Bauernbrot
  787: [['Stück', 130]], // Bauernschüblig
  271: [['Handvoll', 30], ['Stück', 5]], // Baumnuss
  831: [['Scheibe', 50]], // Baumnussbrot
  13402: [['EL', 10], ['TL', 4]], // Baumnussöl
  12981: [['Portion', 60]], // Béchamelsauce, hausgemacht
  1122: [['Portion', 125]], // Beeren (Durchschnitt), gekocht (ohne Zugabe von Zucker)
  1119: [['Handvoll', 60], ['Portion', 125]], // Beeren (Durchschnitt), roh
  851: [['Stück', 70]], // Berliner
  1211: [['Scheibe', 20], ['Portion', 30]], // Berner Alpkäse
  1212: [['Portion', 30]], // Berner Hobelkäse
  790: [['Portion', 100]], // Berner Zungenwurst
  859: [['Stück', 75]], // Biber (Mandel- und/oder Haselnussfüllung)
  1183: [['Glas', 300], ['Dose', 500]], // Bier Panache (Durchschnitt)
  13420: [['Glas', 300], ['Dose', 500]], // Bier, alkoholfrei
  816: [['Glas', 303], ['dl', 101], ['Dose', 500]], // Bier, Lager
  839: [['TL', 3], ['EL', 9]], // Bierhefe, getrocknet
  789: [['Scheibe', 10]], // Bierwurst
  1198: [['Portion', 250]], // Birchermüesli, zubereitet (ungezuckert)
  620: [['Portion', 125]], // Birne in Sirup, Konserve, abgetropft
  14098: [['Portion', 125]], // Birne mit Süssungsmittel, Konserve, abgetropft
  1050: [['Portion', 125]], // Birne, gedünstet, abgetropft (ohne Zugabe von Zucker)
  433: [['Handvoll', 30]], // Birne, getrocknet
  382: [['Birne', 150]], // Birne, roh
  13956: [['EL', 20], ['TL', 7]], // Birnendicksaft
  562: [['Glas', 200], ['dl', 104]], // Birnensaft
  1483: [['Stück', 150]], // Birnenwähe/-kuchen, hausgemacht, gebacken (mit Blätterteig)
  1484: [['Stück', 150]], // Birnenwähe/-kuchen, hausgemacht, gebacken (mit Kuchenteig)
  862: [['Stück', 60]], // Birnwegge
  13395: [['Portion', 150]], // Blanc battu, nature, mager
  928: [['Stück', 15]], // Blätterteigstängel
  1165: [['Portion', 150]], // Blattgemüse (Durchschnitt exkl. Salate), gedämpft (ohne Zugabe von Salz)
  1166: [['Portion', 150]], // Blattgemüse (Durchschnitt exkl. Salate), gedünstet (ohne Zugabe von Salz und Fett)
  1164: [['Portion', 150]], // Blattgemüse (Durchschnitt exkl. Salate), gekocht (ohne Zugabe von Salz und Fett)
  1127: [['Portion', 60], ['Kopf', 250]], // Blattsalat (Durchschnitt), roh
  1191: [['Portion', 30]], // Blauschimmelkäse (Durchschnitt)
  1004: [['Portion', 150], ['Kopf', 600]], // Blumenkohl, gedämpft (ohne Zugabe von Salz)
  350: [['Portion', 150], ['Kopf', 600]], // Blumenkohl, roh
  778: [['Stück', 120]], // Blutwurst
  13388: [['Portion', 150]], // Bohne (alle Arten), gekocht (ohne Zugabe von Fett und Salz)
  13387: [['Portion', 60]], // Bohne (alle Arten), getrocknet
  1009: [['Portion', 150], ['Stück', 6]], // Bohne, grün, gedämpft (ohne Zugabe von Salz)
  473: [['Portion', 40]], // Bohne, grün, getrocknet
  353: [['Portion', 150], ['Stück', 6]], // Bohne, grün, roh
  653: [['Portion', 150]], // Bolognaisesauce
  668: [['Portion', 250]], // Bouillon, Fleisch, zubereitet
  665: [['Portion', 250]], // Bouillon, Geflügel, zubereitet
  664: [['Portion', 250]], // Bouillon, Gemüse, zubereitet
  642: [['Stück', 23]], // Branchli (Milchschokolade mit Haselnusscrèmefüllung)
  518: [['Glas', 40]], // Branntwein aus Getreide, 40 vol% (z.B. Whisky)
  519: [['Glas', 40]], // Branntwein aus Wein (z.B.Cognac, Brandy)
  520: [['Glas', 40]], // Branntwein aus Zuckerrohr (z.B. Rum)
  50: [['EL', 12], ['TL', 5]], // Bratbutter
  650: [['Portion', 60]], // Bratensauce, gebunden
  651: [['Portion', 60]], // Bratensauce, klar
  705: [['Portion', 40], ['Scheibe', 6]], // Bresaola
  616: [['Portion', 30]], // Brie, Rahm
  613: [['Portion', 30]], // Brie, vollfett
  1005: [['Portion', 150], ['Kopf', 350]], // Broccoli, gedämpft (ohne Zugabe von Salz)
  351: [['Portion', 150], ['Kopf', 350]], // Broccoli, roh
  383: [['Handvoll', 60], ['Portion', 125], ['Stück', 5]], // Brombeere, roh
  1485: [['Stück', 150]], // Brombeerwähe/-kuchen, hausgemacht (mit süssem Mürbeteig)
  1594: [['Stück', 150]], // Brombeerwähe/-kuchen, hausgemacht, gebacken (mit Blätterteig)
  1596: [['Stück', 150]], // Brombeerwähe/-kuchen, hausgemacht, gebacken (mit Kuchenteig)
  10446: [['Scheibe', 50]], // Brot (Durchschnitt)
  1112: [['Portion', 100]], // Brühwürste geräuchert (Durchschnitt)
  1113: [['Portion', 100]], // Brühwürste ungeräuchert (Durchschnitt)
  371: [['Portion', 60]], // Brunnenkresse, roh
  864: [['Stück', 10]], // Brunsli, hausgemacht
  421: [['Portion', 60]], // Buchweizen, Korn geschält
  420: [['EL', 10]], // Buchweizenmehl
  669: [['Portion', 250]], // Bündner Gerstensuppe
  13461: [['Stück', 140]], // Burger mit Fisch
  13460: [['Stück', 180]], // Burger mit Poulet
  14115: [['Stück', 110]], // Burger, vegan aus Soja-oder Erbsenprotein, roh
  14297: [['Portion', 10], ['TL', 5], ['EL', 12]], // Butter, gesalzen
  836: [['Gipfeli', 50]], // Buttergipfeli, hell
  834: [['Gipfeli', 50]], // Buttergipfeli, Vollkorn
  529: [['Glas', 200], ['dl', 103]], // Buttermilch
  822: [['Stück', 55]], // Butterweggli
  820: [['Scheibe', 45]], // Butterzopf
  842: [['Bürli', 80]], // Bürli (halbweiss)
  1460: [['Scheibe', 45]], // Butterzopf, Vollkorn
  1188: [['Tasse', 150]], // Café crème, ungezuckert
  877: [['Stück', 40]], // Cake Financier
  901: [['Stück', 70]], // Cake, nature "Gleichschwer", hausgemacht
  10486: [['Glas', 300]], // Calimocho (Rotwein mit Cola)
  622: [['Portion', 30]], // Camembert, halbfett
  619: [['Portion', 30]], // Camembert, Rahm
  614: [['Portion', 30]], // Camembert, vollfett
  1644: [['Portion', 300]], // Cannelloni mit Fleischfüllung, zubereitet
  1646: [['Portion', 300]], // Cannelloni mit Spinat-Ricotta-Füllung, zubereitet
  1121: [['Tasse', 150]], // Cappuccino (ohne Schokoladenpulver), ungezuckert
  1692: [['Portion', 300], ['Stück', 60]], // Capuns, zubereitet
  275: [['Handvoll', 25]], // Cashewnuss
  1081: [['Cervelat', 100]], // Cervelat
  1037: [['Portion', 100]], // Champignon, gedünstet (ohne Zugabe von Fett und Salz)
  629: [['Portion', 100]], // Champignon (Konserve)
  375: [['Portion', 100], ['Stück', 15]], // Champignon, roh
  14024: [['Stück', 115]], // Cheeseburger
  13457: [['EL', 10], ['TL', 4]], // Chia-Samen
  1006: [['Portion', 150]], // Chicorée, gedämpft (ohne Zugabe von Salz)
  447: [['Stück', 120]], // Chicorée, roh
  1648: [['Portion', 300]], // Chili con carne, zubereitet
  1007: [['Portion', 150]], // Chinakohl, gedünstet (ohne Zugabe von Fett und Salz)
  437: [['Portion', 150]], // Chinakohl, roh
  867: [['Stück', 10]], // Chräbeli (Anisgebäck), hausgemacht
  458: [['Portion', 60]], // Cicorino rot, roh
  1683: [['EL', 15], ['TL', 5]], // Cocktailsauce mit Rapsöl-Mayonnaise, hausgemacht
  498: [['Dose', 330], ['Glas', 200]], // Colagetränk, gezuckert
  499: [['Dose', 330], ['Glas', 200]], // Colagetränk, mit Süssstoffen
  1573: [['Portion', 150]], // Coleslaw Salat, zubereitet
  14008: [['Stück', 15]], // Cookie, Schokolade
  715: [['Portion', 40], ['Scheibe', 6]], // Coppa
  1649: [['Stück', 180]], // Cordon bleu aus Kalbsplätzli, gebraten
  14290: [['Stück', 180]], // Cordon bleu aus Poulet, gebraten
  1650: [['Stück', 180]], // Cordon bleu aus Schweinsplätzli, gebraten
  13959: [['Stück', 75]], // Cornet Glace
  940: [['Portion', 40]], // Cornflakes
  14144: [['Portion', 40]], // Cornflakes mit Zucker glasiert
  758: [['Portion', 100]], // Cotechino
  1093: [['Scheibe', 20]], // Cotto (Fleischerzeugnis)
  14191: [['Portion', 180]], // Couscous-Körner (vorgekochtes Hartweizengriess), gekocht (ohne Zugabe von Fett und Salz)
  950: [['Portion', 30], ['Stück', 5]], // Cracker, Salzgebäck, Apérogebäck
  924: [['Stück', 120]], // Crèmeschnitte
  1489: [['Stück', 150]], // Crêpes mit Camembert, zubereitet
  1491: [['Stück', 150]], // Crêpes mit Champignonfüllung, zubereitet
  1493: [['Stück', 150]], // Crêpes mit Gemüsefüllung, zubereitet
  1494: [['Stück', 90]], // Crêpes mit Nutella, zubereitet
  1495: [['Stück', 150]], // Crêpes mit Schinken, zubereitet
  1496: [['Stück', 150]], // Crêpes mit Speck, zubereitet
  1488: [['Stück', 80]], // Crêpes mit Zimt und Zucker, zubereitet
  1487: [['Stück', 70]], // Crêpes nature, zubereitet
  1498: [['Portion', 150]], // Crevettencocktail, zubereitet
  14056: [['Stück', 150]], // Croque Monsieur
  384: [['Handvoll', 30], ['Stück', 8]], // Dattel, getrocknet
  1041: [['EL', 10]], // Dinkelmehl, Ruch, Typ 1100
  1042: [['EL', 10]], // Dinkelmehl, Vollkorn, Typ 1900
  1043: [['EL', 10]], // Dinkelmehl, weiss, Typ 550
  589: [['EL', 10], ['TL', 4]], // Distelöl
  14233: [['Stück', 60]], // Donut mit Schokoladen-Glasur
  798: [['EL', 15]], // Doppelrahm, pasteurisiert
  14068: [['Portion', 150]], // Dörrbohne, eingeweicht, gedämpft (ohne Zugabe von Salz)
  13350: [['Portion', 120]], // Dorsch, Filet, gedämpft (ohne Zusatz von Fett und Salz)
  285: [['Portion', 125]], // Dorsch, roh
  10535: [['EL', 20], ['TL', 7]], // Dulce de Leche
  14160: [['Portion', 100]], // Edamame (unreife Sojabohne), geschält, gefroren
  14301: [['Portion', 100], ['Stück', 8]], // Edelkastanie, geröstet
  272: [['Portion', 100], ['Stück', 8]], // Edelkastanie, roh
  765: [['Portion', 125]], // Egli, roh
  517: [['Glas', 40]], // Eierlikör, 16.5 vol%
  1502: [['Portion', 150]], // Eieromeletten mit Käse, zubereitet
  1501: [['Portion', 150]], // Eieromeletten mit Schinken, zubereitet
  1503: [['Portion', 150]], // Eieromeletten mit Speck, zubereitet
  1500: [['Portion', 120]], // Eieromeletten, zubereitet
  1038: [['Portion', 100]], // Eierschwamm, gedünstet (ohne Zugabe von Fett und Salz)
  376: [['Portion', 100]], // Eierschwamm, roh
  459: [['Portion', 60], ['Kopf', 400]], // Eisbergsalat, roh
  804: [['Glas', 200]], // Eistee, gezuckert
  555: [['Scheibe', 20], ['Portion', 30]], // Emmentaler, vollfett
  467: [['Portion', 60]], // Endivie, roh
  13436: [['Dose', 250]], // Energy Drink mit Koffein, Taurin und Vitaminen mit Süssstoffen
  13465: [['Dose', 250]], // Energy Drink mit Koffein, Taurin und Vitaminen, gezuckert
  902: [['Stück', 70]], // Engadiner Nusstorte
  630: [['Portion', 150]], // Erbse (Konserve)
  1011: [['Portion', 150]], // Erbse (Konserve), aufgewärmt (ohne Zugabe von Salz)
  1010: [['Portion', 150]], // Erbse, grün, gedämpft (ohne Zugabe von Salz)
  369: [['Portion', 150]], // Erbse, grün, roh
  14219: [['Portion', 150]], // Erbse, grün, tiefgekühlt
  13389: [['Portion', 60]], // Erbse, reif, getrocknet
  13390: [['Portion', 150]], // Erbse, reif, getrocknet, gekocht (ohne Zusatz von Fett und Salz)
  815: [['Portion', 150]], // Erbsen und Karotten (Konserve)
  1034: [['Portion', 150]], // Erbsen und Karotten (Konserve), aufgewärmt (ohne Zugabe von Salz)
  385: [['Handvoll', 80], ['Portion', 125], ['Stück', 15]], // Erdbeere, roh
  282: [['Handvoll', 30]], // Erdnuss
  14267: [['Handvoll', 30]], // Erdnuss mit Schokoladeüberzug
  681: [['Portion', 30]], // Erdnuss-Flips
  14092: [['Handvoll', 30]], // Erdnuss, geröstet, gesalzen
  14238: [['Handvoll', 30]], // Erdnuss, geröstet, ohne Salz
  751: [['EL', 18], ['TL', 7]], // Erdnussbutter
  596: [['EL', 10], ['TL', 4]], // Erdnussöl
  1190: [['Tasse', 40]], // Espresso crème, ungezuckert
  1693: [['EL', 15], ['TL', 5]], // Essig
  1199: [['Portion', 30], ['EL', 15]], // Essig-Öl-Salatsauce, hausgemacht (mit Rapsöl)
  14066: [['Portion', 120], ['Stück', 20]], // Falafel, frittiert (in HOLL Rapsöl frittiert)
  14060: [['Stück', 35]], // Fasnachtschüechli
  13401: [['Portion', 150]], // Federkohl, gedünstet (ohne Zugabe von Salz und Fett)
  13400: [['Portion', 150]], // Federkohl, roh
  387: [['Stück', 20]], // Feige, getrocknet
  386: [['Stück', 50]], // Feige, roh
  211: [['Portion', 125]], // Felche, roh
  1008: [['Portion', 150]], // Fenchel, gedämpft (ohne Zugabe von Salz)
  352: [['Portion', 150], ['Stück', 200]], // Fenchel, roh
  13345: [['Portion', 120]], // Fisch (Durchschnitt), Filet, gedämpft (ohne Zusatz von Fett und Salz)
  1098: [['Portion', 125]], // Fisch (Durchschnitt), roh
  1168: [['Portion', 150], ['Stück', 30]], // Fischstäbchen (paniert und vorfritiert), gebraten in HOLL-Rapsöl
  1169: [['Portion', 150], ['Stück', 30]], // Fischstäbchen (paniert und vorfritiert), im Ofen gebacken (ohne Zugabe von Fett)
  773: [['Portion', 150], ['Stück', 30]], // Fischstäbchen, paniert und vorfritiert
  1504: [['Stück', 250]], // Flammkuchen, gebacken
  1111: [['Portion', 120]], // Fleisch (Durchschnitt exkl. Innereien), roh
  1084: [['Portion', 120], ['Scheibe', 25]], // Fleischkäse
  1664: [['Portion', 350]], // Fleischlasagne, zubereitet
  14007: [['Stück', 20]], // Florentiner
  13351: [['Portion', 120]], // Flunder, Filet, gedämpft (ohne Zusatz von Fett und Salz)
  481: [['Portion', 125]], // Flunder, roh
  797: [['Portion', 250]], // Fondue klassisch, zubereitet
  1476: [['Portion', 250]], // Fondue mit Apfelwein, zubereitet
  1475: [['Portion', 250]], // Fondue moitié-moitié, zubereitet
  13349: [['Portion', 120]], // Forelle, ganz, gekocht (ohne Zusatz von Fett und Salz)
  13976: [['Portion', 60]], // Forelle, geräuchert
  289: [['Portion', 125]], // Forelle, roh
  1515: [['Scheibe', 80]], // Fotzelschnitte ungezuckert
  536: [['Scheibe', 20], ['Portion', 30]], // Freiburger Vacherin
  567: [['Portion', 30]], // Frischkäse, Doppelrahm
  14207: [['Portion', 30]], // Frischkäsezubereitung zum Streichen (rund 20% Fett), nature
  775: [['Portion', 125]], // Fruchtcocktail in Sirup, Konserve, abgetropft
  777: [['Portion', 125]], // Fruchtcocktail mit Süssungsmittel, Konserve, abgetropft
  1124: [['Portion', 125]], // Früchte (Durchschnitt), gekocht (ohne Zugabe von Zucker)
  1120: [['Handvoll', 30]], // Früchte (Durchschnitt), getrocknet
  1123: [['Portion', 125]], // Früchte (Durchschnitt), roh
  1130: [['Glas', 200], ['dl', 104]], // Fruchtsaft (Durchschnitt), ungezuckert
  1131: [['Glas', 200], ['dl', 104]], // Fruchtsaft-Schorle (Durchschnitt, 60% Saft - 40% Wasser), ungezuckert
  14270: [['Stück', 150]], // Fruchtwähe/-kuchen
  10456: [['Stück', 150]], // Fruchtwähe/-kuchen (Durchschnitt), hausgemacht
  10453: [['Stück', 150]], // Fruchtwähe/-kuchen mit Blätterteig (Durchschnitt), hausgemacht
  10454: [['Stück', 150]], // Fruchtwähe/-kuchen mit Kuchenteig (Durchschnitt), hausgemacht
  10455: [['Stück', 150]], // Fruchtwähe/-kuchen mit süssem Mürbeteig (Durchschnitt)
  14061: [['Stück', 60]], // Frühlingsrolle, frittiert
  817: [['Glas', 300]], // Fünfkornbier
  14293: [['Portion', 100], ['Stück', 7]], // Garnele, geschält, gekocht
  766: [['Portion', 125], ['Stück', 8]], // Garnele, geschält, roh (frisch oder tiefgekuhlt)
  14002: [['Portion', 250]], // Gazpacho
  1100: [['Portion', 120]], // Geflügelfleisch (Durchschnitt exkl. Innereien), roh
  1109: [['Portion', 120]], // Geflügelfleisch mit Haut (Durchschnitt), roh
  1108: [['Portion', 120]], // Geflügelfleisch ohne Haut (Durchschnitt exkl. Innereien), roh
  1092: [['Scheibe', 15], ['Portion', 50]], // Geflügellyoner
  13317: [['Portion', 100]], // Gehacktes (Durchschnitt aus Rind, Kalb, Schwein, Poulet), gebraten (ohne Zusatz von Fett und Salz)
  1105: [['Portion', 120]], // Gehacktes (Durchschnitt aus Rind, Kalb, Schwein, Poulet), roh
  14145: [['Portion', 120]], // Gehacktes, vegan aus Soja-oder Erbsenprotein, roh
  14112: [['Portion', 120]], // Gehacktes/Geschnetzeltes/Pätzli, vegetarisch aus Mykoprotein, roh
  14193: [['Portion', 150]], // Gemüse (Durchschnitt), gekocht (ohne Zugabe von Salz und Fett)
  1152: [['Portion', 150]], // Gemüse (Durchschnitt), roh
  1580: [['Portion', 250]], // Gemüsegratin, gebacken
  1666: [['Portion', 350]], // Gemüselasagne, zubereitet
  14139: [['Portion', 40]], // Gepuffter Weizen mit Honig oder andere Zuckerarten
  14141: [['Portion', 40]], // Gepufftes oder extrudiertes Getreide mit Kakao oder Schokolade
  739: [['Portion', 50]], // Gerstenflocken
  1587: [['Portion', 250]], // Gerstotto, gekocht
  13318: [['Portion', 100]], // Geschnetzeltes (Durchschnitt aus Rind, Kalb, Schwein, Geflügel), gebraten (ohne Zusatz von Fett und Salz)
  1104: [['Portion', 120]], // Geschnetzeltes (Durchschnitt aus Rind, Kalb, Schwein, Geflügel), roh
  14146: [['Portion', 120]], // Geschnetzeltes, vegan aus Soja-oder Erbsenprotein, roh
  14154: [['Portion', 40]], // Getreide-Flakes aus Vollkornweizen und Reis mit roten Früchten
  14153: [['Portion', 40]], // Getreide-Flakes aus Vollkornweizen und Reis mit Schokolade
  14138: [['Portion', 40]], // Getreide-Flakes aus Vollkornweizen und Reis, nature
  14143: [['Portion', 40]], // Getreide-Kissen, gefüllt mit Schokolade und Haselnuss
  1696: [['Portion', 50]], // Getreideflocken (Durchschnitt)
  13448: [['Stück', 25]], // Getreideriegel mit Schokoladeüberzug
  13488: [['Stück', 25]], // Getreideriegel, ohne Ueberzug und Füllung
  10406: [['Gipfeli', 50]], // Gipfeli (Durchschnitt)
  13960: [['Stück', 70]], // Glaceriegel oder Stängel (Rahmglace) mit Schokoladeüberzug
  507: [['EL', 8], ['TL', 3]], // Glarner Schabziger
  483: [['Portion', 30]], // Gorgonzola
  13882: [['Stück', 130]], // Granatapfel, roh
  388: [['Stück', 230]], // Grapefruit (weiss oder rot), roh
  530: [['Scheibe', 20], ['Portion', 30]], // Greyerzer, vollfett
  1509: [['Portion', 250]], // Griessbrei, zubereitet (mit teilentrahmter Milch, ohne Zugabe von Zucker)
  1510: [['Portion', 250]], // Griessbrei, zubereitet (mit Vollmilch, ohne Zugabe von Zucker)
  14248: [['Becher', 125]], // Griessköpfli mit Zucker
  1507: [['Portion', 150], ['Stück', 50]], // Griessschnitte, zubereitet (mit teilentrahmter Milch)
  1508: [['Portion', 150], ['Stück', 50]], // Griessschnitte, zubereitet (mit Vollmilch)
  14213: [['Stück', 6]], // Grissini
  1272: [['Stück', 100]], // Grittibänz
  13997: [['EL', 15]], // Guacamole, abgepackt
  14292: [['EL', 15]], // Guacamole, hausgemacht
  684: [['Portion', 250]], // Gulaschsuppe
  951: [['Handvoll', 30]], // Gummibonbon mit Fruchtessenz
  491: [['Stück', 30]], // Gurke, in Essig eingelegt
  354: [['Portion', 100], ['Gurke', 350]], // Gurke, roh
  1582: [['Portion', 150]], // Hackbraten, hausgemacht, im Ofen gebacken
  14250: [['Stück', 90]], // Hackplätzli (Rind), hausgemacht, gebraten (ohne Zugabe von Fett)
  1583: [['Stück', 90]], // Hackplätzli (Rind), hausgemacht, gebraten in Rapsöl HOLL
  1512: [['Portion', 250]], // Haferbrei, zubereitet (mit teilentrahmter Milch, ohne Zugabe von Zucker)
  1511: [['Portion', 250]], // Haferbrei, zubereitet (mit Vollmilch, ohne Zugabe von Zucker)
  198: [['Portion', 50], ['EL', 10]], // Haferflocken
  14114: [['Glas', 200], ['dl', 103]], // Hafergetränk, nature
  14130: [['Glas', 200], ['dl', 103]], // Hafergetränk, nature mit Calcium und Vitaminen angereichert
  769: [['EL', 10]], // Haferkleie
  13399: [['Glas', 200], ['Tasse', 150]], // Halbentrahmte Milch 1.5% Fett, UHT
  191: [['Portion', 10], ['TL', 5], ['EL', 12]], // Halbfettbutter
  67: [['EL', 15]], // Halbrahm, pasteurisiert
  68: [['EL', 15]], // Halbrahm, UHT
  833: [['Scheibe', 50]], // Halbweissbrot
  14078: [['Scheibe', 50]], // Halbweissbrot (mit jodiertem Kochsalz)
  14025: [['Portion', 200]], // Hamburger, doppelt
  14091: [['EL', 10], ['TL', 4]], // Hanföl
  1193: [['Scheibe', 20], ['Portion', 30]], // Hart- und Halbhartkäse, vollfett (Durchschnitt)
  952: [['Stück', 5]], // Hartkaramellen, Hartbonbons
  14192: [['Portion', 180]], // Hartweizen, vorgekochtes geschältest Korn, gekocht (ohne Zugabe von Salz und Fett)
  423: [['Portion', 60], ['EL', 12]], // Hartweizengriess, trocken
  486: [['Portion', 150]], // Hase (Durchschnitt), roh
  270: [['Handvoll', 25]], // Haselnuss
  903: [['Stück', 8]], // Haselnusskeks
  869: [['Stück', 15]], // Haselnussmakrone, hausgemacht
  703: [['EL', 16], ['TL', 6]], // Haselnuss-Schokolade-Brotaufstrich
  14108: [['EL', 10], ['TL', 4]], // Haselnussöl
  871: [['Stück', 12]], // Haselnussstängeli, hausgemacht
  416: [['Portion', 125]], // Hecht, roh
  14101: [['Portion', 10]], // Heidelbeere, gefriergetrocknet
  389: [['Handvoll', 60], ['Portion', 125]], // Heidelbeere, roh
  753: [['Portion', 125]], // Heilbutt, Atlantisch, roh
  390: [['Handvoll', 60], ['Portion', 125], ['Stück', 4]], // Himbeere, roh
  691: [['Scheibe', 20]], // Hinterschinken
  487: [['Portion', 150]], // Hirsch (Durchschnitt), roh
  12: [['Portion', 150]], // Hirsch, Entrecôte, roh
  422: [['Portion', 60]], // Hirse, Korn geschält
  938: [['Portion', 50]], // Hirseflocken, Vollkorn
  1586: [['Portion', 250]], // Hirsotto, gekocht
  666: [['Portion', 50], ['EL', 15]], // Hollandaisesauce
  436: [['Portion', 125]], // Holunderbeere, schwarz, roh
  472: [['EL', 20], ['TL', 7]], // Honig (Blütenhonig)
  1590: [['Stück', 150]], // Hot Dog in Weissbrot mit Ketchup und Senf
  1070: [['Ei', 55]], // Hühnerei, ganz, festgekocht
  290: [['Ei', 55]], // Hühnerei, ganz, roh
  410: [['Eigelb', 18]], // Hühnereigelb, roh (Eidotter)
  411: [['Eiweiss', 35]], // Hühnereiweiss, roh (Eiklar)
  1134: [['Portion', 150]], // Hülsenfrüchte (Durchschnitt), gekocht (ohne Zugabe von Fett und Salz)
  1133: [['Portion', 60]], // Hülsenfrüchte (Durchschnitt), getrocknet
  14055: [['EL', 15]], // Hummus
  505: [['Becher', 200], ['Portion', 100]], // Hüttenkäse, nature
  14239: [['TL', 4], ['EL', 10]], // Ingwer, roh
  866: [['Portion', 200]], // Instant-Kartoffelstock, zubereitet (mit Wasser und Butter)
  652: [['Portion', 60]], // Jägersauce
  58: [['Becher', 180]], // Joghurt Bifidus, nature
  590: [['Becher', 180]], // Joghurt mit Aroma, mager, mit Süssstoffen
  588: [['Becher', 180]], // Joghurt mit Früchten, mager, mit Süssstoffen
  14205: [['Becher', 180]], // Joghurt mit Rahm, mit Früchten oder Aroma, gezuckert
  14204: [['Becher', 180]], // Joghurt mit Rahm, nature
  14135: [['Portion', 10], ['TL', 5], ['EL', 12]], // Joghurt-Butter
  1612: [['Portion', 30], ['EL', 15]], // Joghurt-Salatsauce (ohne Öl)
  14273: [['Portion', 30], ['EL', 15]], // Joghurt-Salatsauce, hausgemacht
  53: [['Becher', 180]], // Joghurt, Erdbeer
  1192: [['Becher', 180]], // Joghurt, gezuckert (Durchschnitt)
  55: [['Becher', 180]], // Joghurt, Haselnuss
  57: [['Becher', 180]], // Joghurt, Mokka
  99: [['Becher', 180]], // Joghurt, Mokka, Bio
  52: [['Becher', 180]], // Joghurt, nature
  587: [['Becher', 180]], // Joghurt, nature, mager
  54: [['Becher', 180]], // Joghurt, Schokolade
  56: [['Becher', 180]], // Joghurt, Vanille
  14172: [['Becher', 150]], // Joghurtalternative aus Kokosnuss, mit Früchten oder Aroma, gezuckert
  14170: [['Becher', 150]], // Joghurtalternative aus Kokosnuss, nature
  14174: [['Becher', 150]], // Joghurtalternative aus Mandel, mit Früchten oder Aroma, gezuckert
  14171: [['Becher', 150]], // Joghurtalternative aus Mandel, nature
  13453: [['Becher', 150]], // Joghurtalternative aus Soja, mit Früchten oder Aroma, gezuckert
  13454: [['Becher', 150]], // Joghurtalternative aus Soja, mit Früchten oder Aroma, gezuckert, mit Calcium und Vitaminen angereichert
  13451: [['Becher', 150]], // Joghurtalternative aus Soja, nature
  13452: [['Becher', 150]], // Joghurtalternative aus Soja, nature, mit Calcium und Vitaminen angereichert
  391: [['Handvoll', 60], ['Portion', 125]], // Johannisbeere, rot, roh
  392: [['Handvoll', 60], ['Portion', 125]], // Johannisbeere, schwarz, roh
  1592: [['Stück', 150]], // Johannisbeerwähe/-kuchen, hausgemacht (mit süssem Mürbeteig)
  1595: [['Stück', 150]], // Johannisbeerwähe/-kuchen, hausgemacht, gebacken (mit Kuchenteig)
  1593: [['Stück', 150]], // Johannisbeerwähe/-kuchen, hausgmacht, gebacken (mit Blätterteig)
  983: [['TL', 2]], // Kaffee löslich, Pulver
  994: [['Tasse', 150]], // Kaffee, schwarz, ungezuckert
  69: [['Portion', 12], ['EL', 15]], // Kaffeerahm
  583: [['EL', 12], ['TL', 4]], // Kakaobutter
  14214: [['Portion', 15]], // Kakaogetränk, gezuckert, Pulver
  14220: [['Tasse', 200]], // Kakaogetränk, gezuckert, zubereitet (mit Milch)
  978: [['EL', 6]], // Kakaopulver, entölt, ohne Zucker
  581: [['EL', 6]], // Kakaopulver, ohne Zucker
  393: [['Stück', 180]], // Kaki, roh
  1071: [['Portion', 120]], // Kalb, Brust, gekocht (ohne Zugabe von Fett und Salz)
  1: [['Portion', 150]], // Kalb, Brust, roh
  662: [['Portion', 120]], // Kalb, Eckstück, roh
  660: [['Portion', 150]], // Kalb, Filet, roh
  11: [['Portion', 120]], // Kalb, Gehacktes, roh
  13325: [['Portion', 100]], // Kalb, Geschnetzeltes, gebraten (ohne Zugabe von Fett und Salz)
  13: [['Portion', 120]], // Kalb, Geschnetzeltes, roh
  13377: [['Portion', 150]], // Kalb, Haxe, geschmort (ohne Zugabe von Fett und Salz)
  661: [['Portion', 150]], // Kalb, Haxe, roh
  2: [['Portion', 150]], // Kalb, Kotelett, roh
  10: [['Portion', 120]], // Kalb, Leber, roh
  672: [['Portion', 120]], // Kalb, Milken, roh
  673: [['Portion', 120]], // Kalb, Niere, roh
  13324: [['Portion', 120]], // Kalb, Nierstück, Steak, gebraten (ohne Zugabe von Fett und Salz)
  3: [['Portion', 150]], // Kalb, Nierstück, Steak, roh
  14: [['Portion', 150]], // Kalb, Runder Mocken, roh
  1073: [['Portion', 150]], // Kalb, Schulter, Braten, im Ofen gebraten (ohne Zugabe von Fett und Salz)
  658: [['Portion', 150]], // Kalb, Schulter, Braten, roh
  15: [['Portion', 150]], // Kalb, Voressen, roh
  674: [['Portion', 120]], // Kalb, Zunge, roh
  1106: [['Portion', 120]], // Kalbfleisch (Durchschnitt exkl. Innereien, Kotelett), roh
  1080: [['Bratwurst', 140]], // Kalbsbratwurst
  14183: [['Bratwurst', 130]], // Kalbsbratwurst, gebraten (ohne Zusatz von Fett und Salz)
  1676: [['Portion', 200]], // Kalbsgeschnetzeltes an Currysauce, hausgemacht
  1667: [['Portion', 150]], // Kalbspiccata, zubereitet
  1681: [['Portion', 100]], // Kalbsplätzli, gebraten in HOLL-Rapsöl
  13316: [['Portion', 100]], // Kalbsplätzli, gebraten (ohne Zugabe von Fett und Salz)
  1669: [['Portion', 200]], // Kalbsragout mit Sauce, zubereitet
  764: [['Portion', 150]], // Kalmar, roh
  13486: [['Stück', 15]], // Kandierte Kastanien
  13329: [['Portion', 120]], // Kaninchen (Durchschnitt), gekocht (ohne Zusatz von Fett und Salz)
  686: [['Portion', 150]], // Kaninchen (Durchschnitt), roh
  16: [['Portion', 120]], // Kaninchen, Filet, roh
  14282: [['TL', 3], ['EL', 9]], // Kapern, in Essig eingelegt
  1002: [['Portion', 150]], // Karotte, gedämpft (ohne Zugabe von Salz)
  355: [['Karotte', 80]], // Karotte, roh
  566: [['Glas', 200], ['dl', 104]], // Karottensaft
  14259: [['Portion', 200], ['Kartoffel', 90]], // Kartoffel, früh, ungeschält, im Wasser gekocht (ohne Salz)
  1057: [['Portion', 200], ['Kartoffel', 90]], // Kartoffel, geschält, gedämpft (ohne Zugabe von Salz)
  813: [['Portion', 200], ['Kartoffel', 90]], // Kartoffel, geschält, roh
  14258: [['Portion', 200], ['Kartoffel', 90]], // Kartoffel, ungeschält, im Ofen gebacken (ohne Zugabe von Fett und Salz)
  860: [['Portion', 30]], // Kartoffelflocken mit Milchpulver und Salz (Instant-Kartoffelstock)
  14197: [['Portion', 200], ['Stück', 6]], // Kartoffelgnocchi, gekocht
  1599: [['Portion', 200]], // Kartoffelgratin dauphinois, zubereitet
  1600: [['Portion', 200]], // Kartoffelgratin Savoyer Art, zubereitet
  1517: [['Portion', 200]], // Kartoffelsalat mit Essig-Öl-Sauce
  1516: [['Portion', 200]], // Kartoffelsalat mit Mayonnaise-Joghurt-Sauce
  497: [['EL', 10]], // Kartoffelstärke
  1518: [['Portion', 200]], // Kartoffelstock, zubereitet (mit halbentrahmter Milch und Butter)
  1519: [['Portion', 200]], // Kartoffelstock, zubereitet (mit Rahm und Butter)
  863: [['Portion', 200]], // Kartoffelstock, zubereitet (mit Vollmilch und Butter)
  539: [['Portion', 50]], // Käse in Salzlake (Kuhmilch)
  549: [['Portion', 50]], // Käse in Salzlake (Schaf- und Ziegenmilch)
  14152: [['Portion', 30]], // Käsealternative, aus Cashewnuss
  14151: [['Scheibe', 20]], // Käsealternative, aus Kokosöl und Stärke
  1544: [['Stück', 150]], // Käsekuchen, gebacken (mit Blätterteig)
  1543: [['Stück', 150]], // Käsekuchen, gebacken (mit Kuchenteig)
  60: [['EL', 12], ['TL', 5]], // Käsereibutter
  1601: [['Portion', 200]], // Käseschnitte, zubereitet
  1572: [['Stück', 350]], // Kebab im Fladenbrot
  1012: [['Portion', 150], ['Stück', 4]], // Kefe, gedämpft (ohne Zugabe von Salz)
  438: [['Portion', 150], ['Stück', 4]], // Kefe, roh
  635: [['EL', 17], ['TL', 6]], // Ketchup
  1059: [['Portion', 150]], // Kichererbse, gekocht (ohne Zugabe von Fett und Salz)
  439: [['Portion', 60]], // Kichererbse, getrocknet
  644: [['Glas', 20]], // Kirsch
  1052: [['Portion', 125]], // Kirsche, gedünstet, abgetropft (ohne Zugabe von Zucker)
  394: [['Handvoll', 80], ['Stück', 7]], // Kirsche, roh
  1545: [['Stück', 150]], // Kirschenwähe/-kuchen, hausgemacht, gebacken (mit Blätterteig)
  1546: [['Stück', 150]], // Kirschenwähe/-kuchen, hausgemacht, gebacken (mit Kuchenteig)
  395: [['Kiwi', 75]], // Kiwi, roh
  918: [['Scheibe', 10]], // Knäckebrot, Vollkorn
  920: [['Scheibe', 10]], // Knäckebrot, Vollkorn mit Leinsamen
  919: [['Scheibe', 10]], // Knäckebrot, Vollkorn mit Sesam
  356: [['Zehe', 4]], // Knoblauch, roh
  1013: [['Portion', 150]], // Knollensellerie, gedämpft (ohne Zugabe von Salz)
  357: [['Portion', 150]], // Knollensellerie, roh
  1399: [['EL', 10]], // Knöpflimehl
  945: [['Portion', 50], ['EL', 12]], // Knuspermüeslimischung mit Früchten, gezuckert
  944: [['Portion', 50], ['EL', 12]], // Knuspermüeslimischung mit Nüssen and Samen, gezuckert
  948: [['Portion', 50], ['EL', 12]], // Knuspermüeslimischung mit Schokolade
  14123: [['Portion', 50], ['EL', 12]], // Knuspermüeslimischung, angereichert mit Vitaminen und Mineralien
  14104: [['Portion', 50], ['EL', 12]], // Knuspermüeslimischung, gezuckert (Durchschnitt)
  51: [['EL', 12], ['TL', 5]], // Kochbutter
  1118: [['Scheibe', 20]], // Kochpökelware (Durchschnitt)
  762: [['Prise', 1], ['TL', 6]], // Kochsalz mit Jod
  10457: [['Prise', 1], ['TL', 6]], // Kochsalz mit Jod und Fluor
  634: [['Prise', 1], ['TL', 6]], // Kochsalz ohne Jod und Fluor
  704: [['Scheibe', 10]], // Kochspeck
  1116: [['Portion', 100]], // Kochwürste (Durchschnitt)
  10582: [['Portion', 150]], // Kohlgemüse (Durchschnitt), gekocht (ohne Zugabe von Salz und Fett)
  1167: [['Portion', 150]], // Kohlgemüse (Durchschnitt), roh
  1014: [['Portion', 150]], // Kohlrabi, gedämpft (ohne Zugabe von Salz)
  449: [['Portion', 150], ['Stück', 200]], // Kohlrabi, roh
  601: [['EL', 12], ['TL', 5]], // Kokosfett
  14303: [['Stück', 20]], // Kokosmakrone
  888: [['Stück', 20]], // Kokosmakrone, hausgemacht
  284: [['Portion', 30]], // Kokosnuss
  742: [['EL', 6]], // Kokosnuss, getrocknet (Kokosrapseln, Kokosflocken)
  14124: [['Glas', 200], ['dl', 103]], // Kokosnussgetränk, nature
  14132: [['Glas', 200], ['dl', 103]], // Kokosnussgetränk, nature mit Calcium und Vitaminen angereichert
  13458: [['dl', 100], ['EL', 15]], // Kokosnussmilch
  13907: [['Glas', 200]], // Kokoswasser
  526: [['EL', 20], ['TL', 7]], // Kondensmilch, gezuckert
  527: [['EL', 15], ['TL', 5]], // Kondensmilch, ungezuckert
  696: [['EL', 20], ['TL', 7]], // Konfitüre
  697: [['EL', 20], ['TL', 7]], // Konfitüre, energievermindert mit Süssstoffen
  448: [['Portion', 60], ['Kopf', 250]], // Kopfsalat, roh
  13322: [['Portion', 120]], // Kotelett (Durchschnitt aus Kalb, Schwein, Lamm), gebraten (ohne Zusatz von Fett und Salz)
  1107: [['Portion', 150]], // Kotelett (Durchschnitt aus Kalb, Schwein, Lamm), roh
  1099: [['Portion', 125]], // Krustentiere (Durchschnitt), roh
  1020: [['Portion', 150]], // Kürbis, gedämpft (ohne Zugabe von Salz)
  480: [['Portion', 150]], // Kürbis, roh
  276: [['EL', 10], ['Handvoll', 25]], // Kürbiskerne
  13404: [['EL', 10], ['TL', 4]], // Kürbiskernöl
  1662: [['Portion', 200]], // Kürbis-Piccata, zubereitet
  1656: [['Portion', 150]], // Kürbisscheiben, paniert, zubereitet
  193: [['Scheibe', 20], ['Portion', 50]], // Lachs, geräuchert
  210: [['Portion', 125]], // Lachs, Wildfang, roh
  13354: [['Portion', 120]], // Lachs, Zucht, Filet, gedämpft (ohne Zusatz von Fett und Salz)
  194: [['Portion', 125]], // Lachs, Zucht, roh
  13273: [['Portion', 120]], // Lamm, Filet, "medium" gebraten (ohne Zusatz von Fett und Salz)
  675: [['Portion', 150]], // Lamm, Filet, roh
  13304: [['Portion', 120]], // Lamm, Gigot, gebraten (ohne Zusatz von Fett und Salz)
  4: [['Portion', 150]], // Lamm, Gigot, roh (Schweiz, Neuseeland)
  5: [['Portion', 150]], // Lamm, Kotelett, roh (Schweiz)
  17: [['Portion', 150]], // Lamm, Nierstück, roh (Australien, Neuseeland)
  18: [['Portion', 150]], // Lamm, Racks, roh (Australien, Neuseeland)
  19: [['Portion', 150]], // Lamm, Voressen, roh (Schweiz)
  1673: [['Portion', 200]], // Lammragout mit Sauce, zubereitet
  1110: [['Portion', 150]], // Lamm/Schaf (Durchschnitt exkl. Innereien, Kotelett), roh
  1090: [['Stück', 50]], // Landjäger
  1184: [['Glas', 250]], // Latte macchiato, ungezuckert
  441: [['Portion', 60], ['Kopf', 250]], // Lattich, roh
  1015: [['Portion', 150]], // Lauch, gedünstet (ohne Zugabe von Fett und Salz)
  358: [['Portion', 150]], // Lauch, roh
  832: [['Stück', 70]], // Laugenbrötli (mit jodiertem Kochsalz)
  14296: [['Portion', 30], ['Stück', 2]], // Laugengebäck trocken (Bretzel, Sticks)
  835: [['Gipfeli', 60]], // Laugengipfeli (mit jodiertem Kochsalz)
  13320: [['Portion', 100]], // Leber (Durchschnitt aus Rind, Kalb, Schwein), gebraten (ohne Zusatz von Fett und Salz)
  10377: [['Portion', 120]], // Leber (Durchschnitt aus Rind, Kalb, Schwein), roh
  776: [['Portion', 30]], // Leberwurst
  14287: [['Stück', 50]], // Lebkuchen
  13405: [['EL', 10], ['TL', 4]], // Leinöl, kaltgepresst
  277: [['EL', 10], ['TL', 4]], // Leinsamen
  10534: [['EL', 20], ['TL', 7]], // Lemon Curd
  531: [['Portion', 30]], // Limburger (Münster)
  595: [['Dose', 330], ['Glas', 200]], // Limonade, mit Aroma, gezuckert
  1060: [['Portion', 150]], // Linse, ganz, gekocht (ohne Zugabe von Fett und Salz)
  370: [['Portion', 60]], // Linse, ganz, getrocknet
  13386: [['Portion', 150]], // Linse, geschält, gekocht (ohne Zugabe von Fett und Salz)
  13385: [['Portion', 60]], // Linse, geschält, getrocknet
  14286: [['Stück', 80]], // Linzertorte
  13883: [['Portion', 125], ['Stück', 10]], // Litschi, roh
  852: [['Stück', 8]], // Löffelbiscuit
  786: [['Stück', 120]], // Luganighe
  1083: [['Scheibe', 15], ['Portion', 50]], // Lyoner
  878: [['Stück', 25]], // Madeleine (mit Butter)
  14117: [['Stück', 25]], // Madeleine (mit Pflanzenöl)
  64: [['Glas', 200], ['dl', 103], ['Tasse', 150]], // Magermilch, UHT
  578: [['EL', 8]], // Magermilchpulver
  879: [['Stück', 10]], // Mailänderli, hausgemacht
  1032: [['Portion', 100], ['Kolben', 125]], // Mais, gedämpft (ohne Zugabe von Salz)
  432: [['Portion', 100], ['Kolben', 125]], // Mais, roh
  14136: [['Portion', 40]], // Mais-Bällchen, knusprig mit Honig
  932: [['Portion', 30], ['Stück', 2]], // Mais-Chips (Apérogebäck)
  1619: [['Portion', 200]], // Maisgriess, gekocht
  425: [['Portion', 60]], // Maisgriess, trocken
  412: [['EL', 10], ['TL', 4]], // Maiskeimöl
  633: [['Stück', 8]], // Maiskölbchen, in Essig eingelegt
  426: [['EL', 10]], // Maisstärke
  14298: [['Stück', 8]], // Maiswaffel, nature
  1262: [['Glas', 40]], // Malibu Coconut (21 vol%)
  13434: [['Portion', 15]], // Malzgetränk mit Kakao, mit Vitaminen und Mineralien angereichert, Pulver
  14050: [['Tasse', 200]], // Malzgetränk mit Kakao, mit Vitaminen und Mineralien angereichert, zubereitet (mit Milch)
  397: [['Mandarine', 60]], // Mandarine, roh
  273: [['Handvoll', 25]], // Mandel
  278: [['Handvoll', 30]], // Mandel, geröstet ohne Fett, gesalzen
  269: [['Handvoll', 30]], // Mandel, geröstet, gesalzen
  14113: [['Glas', 200], ['dl', 103]], // Mandelgetränk, nature
  14131: [['Glas', 200], ['dl', 103]], // Mandelgetränk, nature, mit Calcium und Vitaminen angereichert
  13884: [['Handvoll', 30]], // Mango, getrocknet
  396: [['Portion', 125], ['Stück', 250]], // Mango, roh
  1016: [['Portion', 150]], // Mangold, gedämpft (ohne Zugabe von Salz)
  450: [['Portion', 150]], // Mangold, roh
  14054: [['Portion', 150]], // Maniok, Wurzelknolle, gekocht (ohne Zugabe von Salz)
  13918: [['Portion', 150]], // Maniok, Wurzelknolle, roh
  209: [['Portion', 10], ['TL', 5], ['EL', 12]], // Margarine, 35 - 40 % Fett
  208: [['Portion', 10], ['TL', 5], ['EL', 12]], // Margarine, ohne Butter, 70 - 80 % Fett
  898: [['Stück', 70]], // Marmorkuchen
  14300: [['Portion', 100]], // Marroni-Püree (für Vermicelles)
  14288: [['Stück', 15]], // Marzipan
  485: [['EL', 25]], // Mascarpone
  771: [['EL', 15], ['TL', 5]], // Mayonnaise
  1682: [['EL', 15], ['TL', 5]], // Mayonnaise mit Rapsöl, hausgemacht
  772: [['EL', 15], ['TL', 5]], // Mayonnaise, kalorienvermindert
  1135: [['EL', 10]], // Mehl (Durchschnitt)
  1136: [['EL', 10]], // Mehl, hell (Durchschnitt)
  14266: [['Stück', 180]], // Mehlomelette mit Apfelmus, zubereitet
  1524: [['Stück', 180]], // Mehlomeletten mit Champignonfüllung, zubereitet
  1525: [['Stück', 180]], // Mehlomeletten mit Gemüsefüllung, zubereitet
  1523: [['Stück', 180]], // Mehlomeletten mit Käse, zubereitet
  1695: [['Stück', 120]], // Mehlomeletten mit Nutella, zubereitet
  1526: [['Stück', 180]], // Mehlomeletten mit Schinken, zubereitet
  1527: [['Stück', 180]], // Mehlomeletten mit Speck, zubereitet
  1694: [['Stück', 120]], // Mehlomeletten mit Zimt und Zucker, zubereitet
  1522: [['Stück', 100]], // Mehlomeletten, hausgemacht, zubereitet
  732: [['EL', 20], ['TL', 7]], // Melasse, Melassesirup
  14289: [['Stück', 15]], // Meringue-Schale
  13977: [['Portion', 120]], // Miesmuschel, gekocht
  761: [['Portion', 150]], // Miesmuschel, roh
  1194: [['Glas', 200], ['dl', 103], ['Tasse', 150]], // Milch (Durchschnitt)
  1185: [['Tasse', 200]], // Milchkaffee dunkel, ungezuckert
  1186: [['Tasse', 200]], // Milchkaffee hell, ungezuckert
  1187: [['Tasse', 200]], // Milchkaffee, ungezuckert
  1513: [['Portion', 250]], // Milchreis, zubereitet (mit teilentrahmter Milch, ohne Zugabe von Zucker)
  1514: [['Portion', 250]], // Milchreis, zubereitet (mit Vollmilch, ohne Zugabe von Zucker)
  195: [['Portion', 20], ['Stück', 5], ['Tafel', 100]], // Milchschokolade
  654: [['Portion', 20], ['Stück', 5], ['Tafel', 100]], // Milchschokolade mit Alkoholfüllung
  655: [['Portion', 20], ['Stück', 5], ['Tafel', 100]], // Milchschokolade mit Crèmefüllung (Gianduja, Nougat)
  643: [['Portion', 20], ['Stück', 5], ['Tafel', 100]], // Milchschokolade mit Mandel-Honig-Nougat
  612: [['Portion', 20], ['Stück', 5], ['Tafel', 100]], // Milchschokolade mit Nüssen
  641: [['Portion', 20], ['Stück', 5], ['Tafel', 100]], // Milchschokolade mit Weinbeeren, Nüssen und Mandeln
  1045: [['Glas', 200]], // Mineralwasser Acqua Panna
  538: [['Glas', 200]], // Mineralwasser Adelbodner
  1171: [['Glas', 200]], // Mineralwasser Adello
  540: [['Glas', 200]], // Mineralwasser Allegra (Malix)
  1096: [['Glas', 200]], // Mineralwasser Appenzell (Gontenbad)
  73: [['Glas', 200]], // Mineralwasser Aproz (Aproz)
  104: [['Glas', 200]], // Mineralwasser Aquella (Bouillets)
  541: [['Glas', 200]], // Mineralwasser Arkina
  1178: [['Glas', 200]], // Mineralwasser Badoit (St Galmier)
  501: [['Glas', 200]], // Mineralwasser Contrex
  1172: [['Glas', 200]], // Mineralwasser Cristallo (Lostorf)
  1044: [['Glas', 200]], // Mineralwasser Elmer
  48: [['Glas', 200]], // Mineralwasser Eptinger
  521: [['Glas', 200]], // Mineralwasser Evian (Cachat)
  522: [['Glas', 200]], // Mineralwasser Henniez
  1173: [['Glas', 200]], // Mineralwasser Knutwiler
  523: [['Glas', 200]], // Mineralwasser Passugger (Theophilquelle)
  524: [['Glas', 200]], // Mineralwasser Perrier
  537: [['Glas', 200]], // Mineralwasser Rhäzünser
  525: [['Glas', 200]], // Mineralwasser San Pellegrino
  1095: [['Glas', 200]], // Mineralwasser Valais (Montis)
  45: [['Glas', 200]], // Mineralwasser Valser Classic/Naturelle (St. Petersquelle)
  1047: [['Glas', 200]], // Mineralwasser Valser Silence (St. Paulsquelle)
  535: [['Glas', 200]], // Mineralwasser Vittel
  550: [['Glas', 200]], // Mineralwasser Volvic
  548: [['Glas', 200]], // Mineralwasser Zurzacher
  671: [['Portion', 250]], // Minestrone
  1087: [['Stück', 25]], // Minipic Würstchen
  1053: [['Portion', 125]], // Mirabelle, gedünstet, abgetropft (ohne Zugabe von Zucker)
  403: [['Handvoll', 80], ['Stück', 10]], // Mirabelle, roh
  602: [['Glas', 200]], // Molke, süss
  1039: [['Portion', 100]], // Morchel, gedünstet (ohne Zugabe von Fett und Salz)
  457: [['Portion', 100]], // Morchel, roh
  819: [['Scheibe', 15], ['Portion', 50]], // Mortadella
  717: [['Portion', 40], ['Scheibe', 6]], // Mostbröckli
  82: [['Kugel', 125], ['Portion', 50]], // Mozzarella
  942: [['Portion', 50], ['EL', 12]], // Müeslimischung, Getreideflocken mit Früchten und Nüssen, gezuckert
  943: [['Portion', 50], ['EL', 12]], // Müeslimischung, Getreideflocken mit Früchten und Nüssen, ungesüsst
  844: [['Stück', 60]], // Mütschli
  1579: [['Portion', 300]], // Nasi Goreng, zubereitet
  404: [['Stück', 130]], // Nektarine, roh
  14148: [['Portion', 120], ['Stück', 20]], // Nugget, vegan, aus Pflanzenproteinen, roh
  913: [['Stück', 100]], // Nussgipfel aus Blätterteig
  914: [['Stück', 100]], // Nussgipfel aus Hefeteig
  372: [['Portion', 60]], // Nüsslisalat, roh
  915: [['Stück', 100]], // Nussschnecke aus Hefeteig
  14294: [['Stück', 15]], // Nuss-Stängeli
  818: [['Portion', 150]], // Ofen-Frites, tiefgekühlt
  492: [['Handvoll', 30], ['Stück', 4]], // Olive, grün, in Salzlake, abgetropft
  493: [['Handvoll', 30], ['Stück', 4]], // Olive, schwarz
  591: [['EL', 10], ['TL', 4]], // Olivenöl
  405: [['Orange', 150]], // Orange, roh
  855: [['EL', 12]], // Orangeat
  572: [['Glas', 200], ['dl', 104]], // Orangennektar
  576: [['Glas', 200], ['dl', 104]], // Orangensaft
  708: [['EL', 10], ['TL', 4]], // Palmöl - Palmfett
  202: [['Stück', 80]], // Panettone
  750: [['EL', 10]], // Paniermehl
  779: [['Scheibe', 5]], // Pantli
  13440: [['Portion', 150], ['Frucht', 300]], // Papaya, reif, roh
  663: [['TL', 3], ['EL', 8]], // Paprika (Gewürz)
  279: [['Handvoll', 25], ['Stück', 4]], // Paranuss
  845: [['Scheibe', 25]], // Pariserbrot
  482: [['Portion', 30], ['EL', 5]], // Parmesan
  986: [['Stück', 20]], // Passionsfrucht, roh
  13443: [['Portion', 150]], // Pastinake, gekocht (ohne Zugabe von Salz)
  13439: [['Portion', 150]], // Pastinake, roh
  1263: [['Glas', 20]], // Pastis 51 de Marseille (45 vol%)
  1017: [['Portion', 150]], // Peperoni, grün, gedünstet (ohne Zugabe von Fett und Salz)
  359: [['Peperoni', 150]], // Peperoni, grün, roh
  1018: [['Portion', 150]], // Peperoni, rot, gedünstet (ohne Zugabe von Fett und Salz)
  360: [['Peperoni', 150]], // Peperoni, rot, roh
  13459: [['EL', 15], ['TL', 5]], // Pestosauce, grün
  13447: [['EL', 15], ['TL', 5]], // Pestosauce, rot
  373: [['EL', 4]], // Petersilie, roh
  14074: [['Stück', 8]], // Petit Beurre
  884: [['Stück', 13]], // Petit Beurre mit Schokolade
  14067: [['Stück', 8]], // Petit Beurre, Vollkorn
  463: [['EL', 3]], // Pfefferminze, roh
  13328: [['Portion', 120]], // Pferd, Filet, gebraten (ohne Zusatz von Fett und Salz)
  685: [['Portion', 150]], // Pferd, Filet, roh
  1670: [['Portion', 200]], // Pferderagout mit Sauce, zubereitet
  624: [['Portion', 125]], // Pfirsich in Sirup, Konserve, abgetropft
  625: [['Portion', 125]], // Pfirsich mit Süssungsmittel, Konserve, abgetropft
  401: [['Pfirsich', 130]], // Pfirsich, gelb, roh
  1054: [['Portion', 125]], // Pflaume, gedünstet, abgetropft (ohne Zugabe von Zucker)
  475: [['Handvoll', 40], ['Stück', 9]], // Pflaume, getrocknet
  474: [['Stück', 50]], // Pflaume, roh
  1528: [['Stück', 150]], // Pflaumenwähe/-kuchen, hausgemacht, gebacken (mit Blätterteig)
  1530: [['Stück', 150]], // Pflaumenwähe/-kuchen, hausgemacht, gebacken (mit Kuchenteig)
  1129: [['Portion', 100]], // Pilz (Durchschnitt), gedünstet (ohne Zugabe von Fett und Salz)
  1128: [['Portion', 100], ['Stück', 15]], // Pilz (Durchschnitt), roh
  1585: [['Portion', 250]], // Pilzrisotto, zubereitet
  683: [['Portion', 60]], // Pilzsauce, gebunden
  688: [['Portion', 250]], // Pilzsuppe
  283: [['EL', 10], ['Handvoll', 25]], // Pinienkerne
  274: [['Handvoll', 30]], // Pistazie
  1532: [['Pizza', 350], ['Stück', 120]], // Pizza al tonno, gebacken
  1533: [['Pizza', 350], ['Stück', 120]], // Pizza Calzone, gebacken
  1534: [['Pizza', 350], ['Stück', 120]], // Pizza Hawaii, gebacken
  1535: [['Pizza', 350], ['Stück', 120]], // Pizza Margherita, gebacken
  1540: [['Pizza', 350], ['Stück', 120]], // Pizza mit Gemüse, gebacken
  1536: [['Pizza', 350], ['Stück', 120]], // Pizza mit Mascarpone und Rucola, gebacken
  1537: [['Pizza', 350], ['Stück', 120]], // Pizza Prosciutto e Funghi, gebacken
  1538: [['Pizza', 350], ['Stück', 120]], // Pizza Prosciutto, gebacken
  1539: [['Pizza', 350], ['Stück', 120]], // Pizza Quattro Formaggi, gebacken
  13319: [['Portion', 100]], // Plätzli (Durchschnitt aus Geflügel, Kalb, Rind, Schwein), gebraten (ohne Zusatz von Fett und Salz)
  14052: [['Stück', 130]], // Plätzli (Durchschnitt aus Rind, Kalb, Schwein, Geflügel), paniert, gebraten
  1101: [['Portion', 120]], // Plätzli (Durchschnitt aus Rind, Kalb, Schwein, Geflügel), roh
  10546: [['Portion', 200]], // Polenta nera (aus Maisgriess und Buchweizenmehl), gekocht
  12982: [['Portion', 30], ['Stück', 2]], // Pommes Chips
  12983: [['Portion', 30], ['Stück', 2]], // Pommes Chips fettreduziert
  10450: [['Portion', 150], ['Stück', 5]], // Pommes Frites (im Ofen gebacken), ungesalzen
  10449: [['Portion', 150], ['Stück', 5]], // Pommes Frites (in HO Sonnenblumenöl frittiert), ungesalzen
  424: [['Portion', 30]], // Popcorn
  516: [['Glas', 50]], // Portwein, 18.5 vol%
  20: [['Portion', 150]], // Poulet, Brust, mit Haut, roh
  13276: [['Portion', 120]], // Poulet, Brust, Schnitzel oder Geschnetzeltes, gebraten (ohne Zusatz von Fett und Salz)
  22: [['Portion', 150]], // Poulet, Brust, ohne Haut, roh
  13309: [['Portion', 150], ['Stück', 500]], // Poulet, ganz, mit Haut, gebraten (ohne Zusatz von Fett und Salz)
  711: [['Portion', 150], ['Stück', 500]], // Poulet, ganz, mit Haut, roh
  13310: [['Stück', 100]], // Poulet, Schenkel, mit Haut, gebraten (ohne Zusatz von Fett und Salz)
  24: [['Stück', 130]], // Poulet, Schenkel, mit Haut, roh
  26: [['Stück', 130]], // Poulet, Schenkel, ohne Haut, roh
  1674: [['Portion', 200]], // Pouletgeschnetzeltes an Currysauce, hausgemacht
  987: [['EL', 10]], // Preiselbeere, roh
  874: [['Stück', 25]], // Prussien
  806: [['Becher', 125]], // Pudding, Caramel
  810: [['Becher', 125]], // Pudding, Schokolade
  809: [['Becher', 125]], // Pudding, Vanille
  14137: [['Portion', 40]], // Puffreis, knusprig
  13501: [['Becher', 150], ['EL', 30]], // Quark, mit Früchten, gezuckert
  571: [['Becher', 250], ['Portion', 125], ['EL', 30]], // Quark, nature, halbfett
  71: [['Becher', 250], ['Portion', 125], ['EL', 30]], // Quark, nature, mager
  70: [['Becher', 250], ['Portion', 125], ['EL', 30]], // Quark, nature, Rahm
  1542: [['Stück', 150]], // Quiche Lorraine, gebacken (mit Blätterteig)
  1541: [['Stück', 150]], // Quiche Lorraine, gebacken (mit Kuchenteig)
  13396: [['Portion', 180]], // Quinoa, gekocht (ohne Zugabe von Salz und Fett)
  13394: [['Portion', 60]], // Quinoa, roh
  1055: [['Portion', 125]], // Quitte, gekocht, abgetropft (ohne Zugabe von Zucker)
  476: [['Portion', 150]], // Quitte, roh
  532: [['Portion', 200], ['Scheibe', 30]], // Raclettekäse
  456: [['Portion', 50], ['Stück', 10]], // Radieschen, roh
  1195: [['EL', 15]], // Rahm (Durchschnitt)
  14206: [['Kugel', 60], ['Portion', 120]], // Rahmglace, Aroma
  694: [['Kugel', 60], ['Portion', 120]], // Rahmglace, Frucht
  953: [['Stück', 8]], // Rahmkaramellen
  14240: [['Portion', 150]], // Rahmspinat, gekocht
  1019: [['Stück', 100]], // Rande, gedämpft (ohne Zugabe von Salz)
  451: [['Stück', 100]], // Rande, roh
  600: [['EL', 10], ['TL', 4]], // Rapsöl
  1069: [['EL', 10], ['TL', 4]], // Rapsöl HOLL (high oleic, low linolenic)
  1665: [['Portion', 150]], // Ratatouille, zubereitet
  533: [['Portion', 30]], // Reblochon
  28: [['Portion', 150]], // Reh, Ragout, roh
  29: [['Portion', 120]], // Reh, Schnitzel, roh
  1196: [['EL', 7]], // Reibkäse
  1065: [['Portion', 180]], // Reis parboiled, gekocht in Salzwasser (unjodiert)
  419: [['Portion', 60]], // Reis parboiled, trocken
  1066: [['Portion', 180]], // Reis poliert, gekocht in Salzwasser (unjodiert)
  427: [['Portion', 60]], // Reis poliert, trocken
  1067: [['Portion', 180]], // Reis unpoliert, gekocht in Salzwasser (unjodiert)
  428: [['Portion', 60]], // Reis unpoliert, trocken
  13450: [['Glas', 200], ['dl', 103]], // Reisgetränk, nature
  14133: [['Glas', 200], ['dl', 103]], // Reisgetränk, nature mit Calcium angereichert
  361: [['Portion', 100]], // Rettich, roh
  362: [['Portion', 150]], // Rhabarber, roh
  13477: [['Portion', 125]], // Rhabarberkompott, gezuckert
  1547: [['Stück', 150]], // Rhabarberwähe/-kuchen, hausgemacht, gebacken (mit Blätterteig)
  1548: [['Stück', 150]], // Rhabarberwähe/-kuchen, hausgemacht, gebacken (mit Kuchenteig)
  1072: [['Portion', 120]], // Rind, Brust, gekocht (ohne Zugabe von Fett und Salz)
  719: [['Portion', 150]], // Rind, Brust, roh
  640: [['Portion', 150]], // Rind, Eckstück, roh
  13258: [['Portion', 150]], // Rind, Entrecôte, "medium" gebraten (ohne Zusatz von Fett und Salz)
  30: [['Portion', 180]], // Rind, Entrecôte, roh
  13262: [['Portion', 120]], // Rind, Filet, "medium" gebraten (ohne Zustatz von Fett und Salz)
  639: [['Portion', 150]], // Rind, Filet, roh
  13297: [['Portion', 100]], // Rind, Gehacktes, gebraten (ohne Zusatz von Fett und Salz)
  6: [['Portion', 120]], // Rind, Gehacktes, mager, roh
  14237: [['Portion', 120]], // Rind, Gehacktes, roh
  37: [['Portion', 120]], // Rind, Geschnetzeltes, roh
  648: [['Portion', 150]], // Rind, Hals, roh
  32: [['Portion', 180]], // Rind, Hohrücken, roh
  657: [['Portion', 120]], // Rind, Leber, roh
  34: [['Portion', 150]], // Rind, Runder Mocken, roh
  1075: [['Portion', 150]], // Rind, Schulter, Braten "medium", im Ofen gebraten (ohne Zugabe von Fett und Salz)
  1074: [['Portion', 150]], // Rind, Schulter, Braten "rare", im Ofen gebraten (ohne Zugabe von Fett und Salz)
  638: [['Portion', 150]], // Rind, Schulter, Braten, roh
  1076: [['Portion', 150]], // Rind, Schulter, Braten "well done", im Ofen gebraten (ohne Zugabe von Fett und Salz)
  35: [['Portion', 150]], // Rind, Siedfleisch, durchzogen,  roh
  13291: [['Portion', 120]], // Rind, Siedfleisch, durchzogen, gekocht (ohne Zusatz von Fett und Salz)
  13292: [['Portion', 120]], // Rind, Siedfleisch, mager, gekocht (ohne Zusatz von Fett and Salz)
  36: [['Portion', 150]], // Rind, Siedfleisch, mager, roh
  38: [['Portion', 150]], // Rind, Voressen, roh
  656: [['Portion', 120]], // Rind, Zunge, roh
  1103: [['Portion', 120]], // Rindfleisch (Durchschnitt exkl. Innereien, Rippensteak), roh
  1672: [['Portion', 200]], // Rindsragout mit Sauce, zubereitet
  14280: [['Portion', 150]], // Rindstatar, zubereitet
  701: [['Portion', 150]], // Rippli (Nierstück), roh
  14255: [['Portion', 250]], // Risotto mit Käse, hausgemacht
  1584: [['Portion', 250]], // Risotto ohne Käse, zubereitet
  1189: [['Tasse', 25]], // Ristretto crème, ungezuckert
  1677: [['Portion', 350]], // Riz Casimir mit Kalbfleisch, zubereitet
  1675: [['Portion', 350]], // Riz Casimir mit Poulet, zubereitet
  830: [['Scheibe', 50]], // Roggenbrot mit Sauerteig
  748: [['EL', 10]], // Roggenmehl, halbweiss, Typ 815
  752: [['EL', 10]], // Roggenmehl, Ruch, Typ 1050
  749: [['EL', 10]], // Roggenmehl, Vollkorn, Schrot, Typ 1800
  846: [['Scheibe', 50]], // Roggenschrotbrot
  707: [['Scheibe', 10]], // Rohessspeck
  1117: [['Scheibe', 10]], // Rohpökelwaren (Durchschnitt)
  693: [['Portion', 40], ['Scheibe', 12]], // Rohschinken
  1115: [['Portion', 50]], // Rohwürste mit abgebrochener Reifung (Durchschnitt)
  1114: [['Scheibe', 6]], // Rohwürste/Dauerwürste (Durchschnitt)
  429: [['Portion', 60]], // Rollgerste
  14200: [['Portion', 180]], // Rollgerste, gekocht in Salzwasser (unjodiert)
  805: [['Stück', 90]], // Rollmops
  718: [['Portion', 120]], // Rollschinken
  13333: [['Portion', 120]], // Rollschinken, gekocht (ohne Zusatz von Fett und Salz)
  484: [['Portion', 30]], // Roquefort
  1021: [['Portion', 150], ['Stück', 15]], // Rosenkohl, gedämpft (ohne Zugabe von Salz)
  363: [['Portion', 150], ['Stück', 15]], // Rosenkohl, roh
  477: [['Handvoll', 30], ['EL', 12]], // Rosine, getrocknet
  14269: [['TL', 1], ['EL', 3]], // Rosmarin, getrocknet
  462: [['TL', 1], ['EL', 3]], // Rosmarin, roh
  858: [['Portion', 200]], // Rösti (Fertig-Rösti), ungebraten
  1022: [['Portion', 150]], // Rotkohl, gedünstet (ohne Zugabe von Fett und Salz)
  364: [['Portion', 150]], // Rotkohl, roh
  829: [['Scheibe', 50]], // Ruchbrot
  14077: [['Scheibe', 50]], // Ruchbrot (mit jodiertem Kochsalz)
  468: [['Portion', 50]], // Rucola, roh
  916: [['Stück', 100]], // Rüeblitorte
  1604: [['Portion', 150]], // Rührei mit Champignons, zubereitet
  1605: [['Portion', 150]], // Rührei mit Käse, zubereitet
  1603: [['Portion', 150]], // Rührei mit Kräutern, zubereitet
  1606: [['Portion', 150]], // Rührei mit Schinken, zubereitet
  1602: [['Portion', 120]], // Rührei, zubereitet
  1607: [['Portion', 150]], // Russischer Salat, zubereitet
  875: [['Stück', 10]], // Sablé, Butter, hausgemacht
  783: [['Scheibe', 4]], // Salametti
  1091: [['Scheibe', 6]], // Salami
  1094: [['Scheibe', 6]], // Salami (Billiglinie)
  1201: [['Portion', 30], ['EL', 15]], // Salatsauce französisch, hausgemacht (mit Rapsöl)
  1200: [['Portion', 30], ['EL', 15]], // Salatsauce italienisch, hausgemacht (mit Olivenöl)
  13503: [['Portion', 30], ['EL', 15]], // Salatsauce, französisch
  13502: [['Portion', 30], ['EL', 15]], // Salatsauce, italienisch
  461: [['EL', 3]], // Salbei, roh
  1089: [['Scheibe', 5]], // Salsiz
  1687: [['Portion', 150]], // Saltimbocca, gebraten in HOLL-Rapsöl
  14088: [['Prise', 1], ['TL', 6]], // Salz, Himalayasalz
  14087: [['Prise', 1], ['TL', 6]], // Salz, Meersalz, Fleur de sel
  14086: [['Prise', 1], ['TL', 6]], // Salz, Meersalz, Standard, weiss, ohne zugesetztes Jod und Fluor
  1170: [['Handvoll', 25]], // Samen, Kerne, Nüsse (Durchschnitt), ungesalzen
  10562: [['Stück', 50]], // Samosa, frittiert
  10561: [['Stück', 50]], // Samosa, gebacken
  1551: [['Stück', 200]], // Sandwich (Baguette) mit Aufschnitt
  1505: [['Stück', 200]], // Sandwich (Baguette) mit Fleischkäse
  1559: [['Stück', 200]], // Sandwich (Baguette) mit Halbhartkäse
  1561: [['Stück', 200]], // Sandwich (Baguette) mit Mozzarella
  1549: [['Stück', 200]], // Sandwich (Baguette) mit Rohschinken
  1555: [['Stück', 200]], // Sandwich (Baguette) mit Salami
  1557: [['Stück', 200]], // Sandwich (Baguette) mit Schinken
  1553: [['Stück', 200]], // Sandwich (Baguette) mit Trockenfleisch
  1521: [['Stück', 200]], // Sandwich (Baguette) mit Weichkäse
  1552: [['Stück', 200]], // Sandwich (Ruchbrot) mit Aufschnitt
  1506: [['Stück', 200]], // Sandwich (Ruchbrot) mit Fleischkäse
  1560: [['Stück', 200]], // Sandwich (Ruchbrot) mit Halbhartkäse
  1562: [['Stück', 200]], // Sandwich (Ruchbrot) mit Mozzarella
  1550: [['Stück', 200]], // Sandwich (Ruchbrot) mit Rohschinken
  1556: [['Stück', 200]], // Sandwich (Ruchbrot) mit Salami
  1558: [['Stück', 200]], // Sandwich (Ruchbrot) mit Schinken
  1554: [['Stück', 200]], // Sandwich (Ruchbrot) mit Trockenfleisch
  1520: [['Stück', 200]], // Sandwich (Ruchbrot) mit Weichkäse
  414: [['Stück', 4]], // Sardelle im Öl, abgetropft
  10532: [['TL', 5]], // Sardellenpaste
  413: [['Dose', 90]], // Sardine im Öl, abgetropft
  13978: [['Dose', 120]], // Sardine, in Tomatensauce, Konserve
  757: [['Portion', 125]], // Sardine, roh
  781: [['Portion', 100]], // Saucisse aux choux
  780: [['Portion', 100]], // Saucisson
  13341: [['Portion', 100]], // Saucisson, gekocht (ohne Zusatz von Fett und Salz)
  1088: [['Portion', 100]], // Saucisson vaudois
  647: [['Portion', 150]], // Sauerkraut, in Essig eingelegt
  574: [['EL', 15]], // Sauerrahm
  575: [['EL', 15]], // Saurer Halbrahm
  552: [['Portion', 30]], // Sbrinz
  767: [['Portion', 125]], // Scampi (Kaisergranat), roh
  13384: [['Glas', 200], ['dl', 103]], // Schafmilch
  14281: [['Stück', 25]], // Schalotte, roh
  551: [['Glas', 100]], // Schaumwein
  13446: [['Gipfeli', 60]], // Schinkengipfeli
  563: [['Scheibe', 20]], // Schmelzkäse, Scheibe, Rahm
  558: [['Scheibe', 20]], // Schmelzkäse, Scheibe, viertelfett
  559: [['Scheibe', 20]], // Schmelzkäse, Scheibe, vollfett
  565: [['Portion', 20]], // Schmelzkäse, streichfähig, Rahm
  560: [['Portion', 20]], // Schmelzkäse, streichfähig, viertelfett
  561: [['Portion', 20]], // Schmelzkäse, streichfähig, vollfett
  374: [['EL', 3]], // Schnittlauch, roh
  1685: [['Stück', 220]], // Schnitzelbrot mit Cocktailsauce
  1686: [['Stück', 220]], // Schnitzelbrot mit Tartarsauce
  14038: [['Stück', 60]], // Schoggibrötli
  196: [['Portion', 20], ['Stück', 5], ['Tafel', 100]], // Schokolade, dunkel (bitter)
  197: [['Portion', 20], ['Stück', 5], ['Tafel', 100]], // Schokolade, weiss
  889: [['Stück', 70]], // Schokoladencake/ -gugelhopf/ -muffin, hausgemacht
  807: [['Becher', 125]], // Schokoladencrème
  14230: [['Stück', 80]], // Schokoladenkuchen, feucht, hausgemacht
  14302: [['Portion', 100]], // Schokoladenmousse, hausgemacht
  960: [['Portion', 15]], // Schokoladenpulver
  415: [['Portion', 125]], // Scholle, roh
  14035: [['Stück', 8]], // Schümliguetzli
  14039: [['Stück', 8]], // Schümliguetzli mit Schokolade
  791: [['Stück', 120]], // Schützenwurst
  883: [['Stück', 120]], // Schwarzwälder Kirschtorte
  1023: [['Portion', 150]], // Schwarzwurzel, gedämpft (ohne Zugabe von Salz)
  452: [['Portion', 150]], // Schwarzwurzel, roh
  39: [['Portion', 150]], // Schwein, Brustspitz, roh
  13270: [['Portion', 100]], // Schwein, Eckstück, Plätzli, gebraten (ohne Zusatz von Fett und Salz)
  679: [['Portion', 120]], // Schwein, Eckstück, roh
  13269: [['Portion', 120]], // Schwein, Filet, gebraten (ohne Zusatz von Fett und Salz)
  677: [['Portion', 150]], // Schwein, Filet, roh
  7: [['Portion', 120]], // Schwein, Gehacktes, roh
  13285: [['Portion', 100]], // Schwein, Geschnetzeltes, gebraten (ohne Zusatz von Fett und Salz)
  40: [['Portion', 120]], // Schwein, Geschnetzeltes, roh
  13284: [['Portion', 120]], // Schwein, Hals, Steak, gebraten (ohne Zusatz von Fett und Salz)
  41: [['Portion', 150]], // Schwein, Hals, Steak, roh
  13289: [['Portion', 150]], // Schwein, Haxe, geschmort (ohne zusatz von Fett und Salz)
  678: [['Portion', 150]], // Schwein, Haxe, roh
  13283: [['Portion', 120]], // Schwein, Kotelett, gebraten (ohne Zusatz von Fett und Salz)
  8: [['Portion', 150]], // Schwein, Kotelett, roh
  689: [['Portion', 120]], // Schwein, Leber, roh
  42: [['Portion', 120]], // Schwein, Nierstück, roh
  43: [['Portion', 150]], // Schwein, Runder Mocken, roh
  1077: [['Portion', 150]], // Schwein, Schulter, Braten "medium", im Ofen gebraten (ohne Zugabe von Fett und Salz)
  676: [['Portion', 150]], // Schwein, Schulter, Braten, roh
  1079: [['Portion', 150]], // Schwein, Schulter, Braten "well done", im Ofen gebraten (ohne Zugabe von Fett und Salz)
  9: [['Portion', 150]], // Schwein, Voressen, roh
  1102: [['Portion', 120]], // Schweinefleisch (Durchschnitt exkl. Innereien, Kotelett, Haxe), roh
  594: [['EL', 12], ['TL', 4]], // Schweineschmalz
  1085: [['Bratwurst', 140]], // Schweinsbratwurst
  14089: [['Bratwurst', 130]], // Schweinsbratwurst, gebraten (ohne Zusatz von Fett und Salz)
  1668: [['Portion', 150]], // Schweinspiccata, zubereitet
  1671: [['Portion', 200]], // Schweinsragout mit Sauce, zubereitet
  1086: [['Stück', 100]], // Schweinswurst
  760: [['Portion', 125]], // Seehecht, roh
  754: [['Portion', 125]], // Seelachs, roh
  755: [['Portion', 125]], // Seezunge, roh
  14118: [['Portion', 120]], // Seitan
  1660: [['Portion', 200]], // Sellerie-Piccata, zubereitet
  1655: [['Portion', 150]], // Selleriescheiben, paniert, zubereitet
  1463: [['Semmeli', 50]], // Semmeli
  13464: [['TL', 5], ['EL', 15]], // Senf
  14107: [['EL', 10], ['TL', 4]], // Sesamöl
  280: [['EL', 10], ['TL', 4]], // Sesamsamen ungeschält
  408: [['EL', 10], ['TL', 4]], // Sesamsamen, geschält
  515: [['Glas', 50]], // Sherry, 18.5 vol%
  1697: [['Portion', 200]], // Siedfleischsalat, zubereitet
  494: [['EL', 15], ['Stück', 4]], // Silberzwiebel, in Essig eingelegt
  569: [['EL', 20]], // Sirup unverdünnt
  1132: [['Glas', 200]], // Sirup zubereitet (verdünnt im Verhältnis 1:5.5)
  14147: [['Portion', 40]], // Soja, texturiert (Granulat, Schnetzel), trocken
  1061: [['Portion', 150]], // Sojabohne, gekocht (ohne Zugabe von Fett und Salz)
  442: [['Portion', 60]], // Sojabohne, getrocknet
  72: [['Glas', 200], ['dl', 103]], // Sojagetränk, nature
  14129: [['Glas', 200], ['dl', 103]], // Sojagetränk, nature, mit Calcium and Vitaminen angereichert
  14223: [['Glas', 200], ['dl', 103]], // Sojagetränk, Schokolade
  996: [['EL', 8]], // Sojamehl, entfettet
  995: [['EL', 8]], // Sojamehl, vollfett
  603: [['EL', 10], ['TL', 4]], // Sojaöl
  13456: [['EL', 15], ['TL', 5]], // Sojasauce
  466: [['Portion', 60]], // Sojasprossen, roh
  281: [['EL', 10], ['Handvoll', 25]], // Sonnenblumenkerne
  598: [['EL', 10], ['TL', 4]], // Sonnenblumenöl
  1068: [['EL', 10], ['TL', 4]], // Sonnenblumenöl HO (high oleic), raffiniert
  892: [['Kugel', 60], ['Portion', 120]], // Sorbet, Frucht
  1024: [['Portion', 250], ['Stück', 35]], // Spargel (weiss und grün), gedämpft (ohne Zugabe von Salz)
  443: [['Portion', 250], ['Stück', 35]], // Spargel (weiss und grün), roh
  14162: [['Portion', 250], ['Stück', 25]], // Spargel, grün, roh
  14161: [['Portion', 250], ['Stück', 50]], // Spargel, weiss, roh
  14198: [['Portion', 200]], // Spätzli gebraten (ohne Zugabe von Fett und Salz)
  14184: [['Portion', 200]], // Spätzli gebraten mit Butter
  14180: [['Portion', 200]], // Spätzli, gekocht, abgetropft, hausgemacht
  1025: [['Portion', 150]], // Spinat, gedämpft (ohne Zugabe von Salz)
  365: [['Portion', 60], ['Handvoll', 25]], // Spinat, roh
  1567: [['Stück', 150]], // Spinatkuchen, gebacken (mit Blätterteig)
  1566: [['Stück', 150]], // Spinatkuchen, gebacken (mit Kuchenteig)
  646: [['Glas', 40]], // Spirituosen 40 vol% (z.B. Vodka, Gin)
  917: [['Stück', 15]], // Spitzbube (Mürbeteiggebäck mit Konfitüre)
  843: [['Bürli', 80]], // St. Galler Bürli (halbweiss)
  792: [['Stück', 150]], // St. Galler Schüblig
  570: [['Scheibe', 20], ['Portion', 30]], // St. Paulin
  400: [['Handvoll', 60], ['Portion', 125]], // Stachelbeere, roh
  1026: [['Portion', 150]], // Stangensellerie, gedämpft (ohne Zugabe von Salz)
  366: [['Portion', 100], ['Stück', 40]], // Stangensellerie, roh
  1040: [['Portion', 100]], // Steinpilz, gedünstet (ohne Zugabe von Fett und Salz)
  455: [['Portion', 100]], // Steinpilz, roh
  770: [['Stück', 17]], // Surimi
  13407: [['Portion', 200]], // Süsskartoffel, gedämpft (ohne Zugabe von Salz)
  14262: [['Portion', 200]], // Süsskartoffel, im Ofen gebacken (ohne Zubage von Fett und Salz)
  13406: [['Portion', 200]], // Süsskartoffel, roh
  1265: [['Glas', 40]], // Suze (20 vol%)
  1609: [['Portion', 150]], // Taboulé, zubereitet (mit Bulgur)
  1610: [['Portion', 150]], // Taboulé, zubereitet (mit Couscous)
  1684: [['EL', 15], ['TL', 5]], // Tartarsauce mit Rapsöl-Mayonnaise, hausgemacht
  14231: [['Stück', 100]], // Tarte au citron
  803: [['Tasse', 200]], // Tee, ungezuckert
  1062: [['Portion', 200]], // Teigwaren mit Ei, gekocht im Salzwasser (unjodiert)
  799: [['Portion', 80]], // Teigwaren mit Ei, trocken
  1063: [['Portion', 200]], // Teigwaren ohne Ei, gekocht im Salzwasser (unjodiert)
  800: [['Portion', 80]], // Teigwaren ohne Ei, trocken
  1064: [['Portion', 200]], // Teigwaren ohne Ei, Vollkorn, gekocht im Salzwasser (unjodiert)
  801: [['Portion', 80]], // Teigwaren ohne Ei, Vollkorn, trocken
  13462: [['Portion', 200], ['Stück', 12]], // Teigwaren, frisch, gefüllt mit Fleisch, gekocht (ohne Zugabe von Fett und Salz)
  13498: [['Portion', 200], ['Stück', 12]], // Teigwaren, frisch, gefüllt mit Spinat und Ricotta, gekocht (ohne Zugabe von Fett und Salz)
  13489: [['Portion', 150], ['Stück', 10]], // Teigwaren, frisch, gefüllt mit Spinat und Ricotta, roh
  1611: [['Portion', 300]], // Teigwarenauflauf mit Schinken, zubereitet
  1598: [['Portion', 200]], // Teigwarensalat mit französischer Sauce
  1597: [['Portion', 200]], // Teigwarensalat mit italienischer Sauce
  59: [['Glas', 200], ['dl', 103], ['Tasse', 150]], // Teilentrahmte Milch, pasteurisiert
  61: [['Glas', 200], ['dl', 103], ['Tasse', 150]], // Teilentrahmte Milch, UHT
  14251: [['Portion', 120]], // Tempeh, nature
  774: [['Scheibe', 50]], // Terrine de Campagne
  828: [['Scheibe', 50]], // Tessinerbrot
  495: [['Portion', 30]], // Tête de Moine
  417: [['Dose', 110]], // Thon im Wasser, abgetropft
  418: [['Dose', 110]], // Thon im Öl, abgetropft
  1613: [['Portion', 150]], // Thonsalat an Essig-Öl-Sauce (aus Thon im Wasser)
  756: [['Portion', 125]], // Thunfisch, roh
  460: [['TL', 1], ['EL', 3]], // Thymian, roh
  556: [['Scheibe', 20], ['Portion', 30]], // Tilsiter, pasteurisiert, vollfett
  557: [['Scheibe', 20], ['Portion', 30]], // Tilsiter, Rohmilch, vollfett
  14023: [['Portion', 120]], // Tiramisu
  887: [['Stück', 70]], // Tirolercake
  827: [['Scheibe', 25]], // Toastbrot mit Butter
  826: [['Scheibe', 25]], // Toastbrot mit Pflanzenölen
  825: [['Scheibe', 25]], // Toastbrot, Vollkorn
  14109: [['Scheibe', 25]], // Toastbrot,dunkel oder Mehrkorn
  13437: [['Portion', 120]], // Tofu, fest, nature (Durchschnitt)
  14167: [['Portion', 120]], // Tofu, fest, nature (Durchschnitt), gebraten (ohne Zugabe von Fett und Salz)
  14120: [['Portion', 120]], // Tofu, fest, nature (hergestellt mit Calciumsalz)
  14119: [['Portion', 120]], // Tofu, fest, nature (hergestellt mit Nigari)
  14090: [['Portion', 120]], // Tofu, geräuchert (Durchschnitt)
  14168: [['Portion', 120]], // Tofu, geräuchert (Durchschnitt), gebraten (ohne Zugabe von Fett und Salz)
  14122: [['Portion', 120]], // Tofu, geräuchert (hergestellt mit Calciumsalz)
  14121: [['Portion', 120]], // Tofu, geräuchert (hergestellt mit Nigari)
  13438: [['Portion', 120]], // Tofu, seidig (weich), nature
  1027: [['Portion', 150]], // Tomate, gedünstet (ohne Zugabe von Fett und Salz)
  637: [['Portion', 200], ['Dose', 400]], // Tomate, geschält (Konserve)
  13463: [['Portion', 20]], // Tomate, getrocknet
  13490: [['Portion', 30]], // Tomate, getrocknet, in Öl eingelegt, abgetropft
  348: [['Tomate', 110]], // Tomate, roh
  1617: [['Stück', 150]], // Tomatenkuchen, gebacken (mit Blätterteig)
  1618: [['Stück', 150]], // Tomatenkuchen, gebacken (mit Kuchenteig)
  636: [['EL', 20], ['TL', 8]], // Tomatenpüree
  10567: [['Portion', 250]], // Tomatenrisotto, hausgemacht
  564: [['Glas', 200], ['dl', 104]], // Tomatensaft
  667: [['Portion', 150]], // Tomatensauce
  670: [['Portion', 250]], // Tomatensuppe
  615: [['Portion', 30]], // Tomme
  13442: [['Portion', 150]], // Topinambur, gekocht (ohne Zugabe von Salz)
  13441: [['Portion', 150]], // Topinambur, roh
  478: [['Handvoll', 100], ['Portion', 125], ['Stück', 6]], // Traube, weiss, roh
  592: [['EL', 10], ['TL', 4]], // Traubenkernöl
  573: [['Glas', 200], ['dl', 104]], // Traubensaft
  768: [['TL', 4], ['EL', 10]], // Traubenzucker
  47: [['Glas', 200]], // Trinkwasser (Mittelwert Schweiz)
  709: [['Portion', 40], ['Scheibe', 6]], // Trockenfleisch
  14291: [['Scheibe', 15], ['Portion', 50]], // Trutenbrust, gepökelt, gekocht, in Scheiben
  13275: [['Portion', 120]], // Truthahn, Brust, Schnitzel oder Geschnetzeltes, gebraten (ohne Zusatz von Fett und Salz)
  713: [['Portion', 150]], // Truthahn, Brust, Schnitzel oder Geschnetzeltes, roh
  14003: [['EL', 15]], // Tzatziki
  534: [['Portion', 30]], // Vacherin Mont d'Or
  13413: [['Portion', 125]], // Vanillecrème, hausgemacht, gekocht
  1202: [['Portion', 30], ['EL', 15]], // Vinaigrette (mit Rapsöl)
  1680: [['Portion', 200]], // Vitello tonnato mit Garnitur
  1679: [['Portion', 150]], // Vitello tonnato ohne Garnitur
  802: [['Stück', 8]], // Vollkornreiswaffel
  14278: [['Stück', 8]], // Vollkornreiswaffel mit Honig oder Früchten
  14277: [['Stück', 15]], // Vollkornreiswaffel mit süssem Überzug
  63: [['Glas', 200], ['dl', 103], ['Tasse', 150]], // Vollmilch, UHT
  62: [['Glas', 200], ['dl', 103], ['Tasse', 150]], // Vollmilch, pasteurisiert
  14126: [['Glas', 200], ['dl', 103], ['Tasse', 150]], // Vollmilch, standardisiert, 3.5% Fett, UHT
  585: [['EL', 8]], // Vollmilchpulver
  65: [['EL', 15]], // Vollrahm, pasteurisiert
  66: [['EL', 15]], // Vollrahm, UHT
  692: [['Scheibe', 20]], // Vorderschinken
  49: [['Portion', 10], ['TL', 5], ['EL', 12]], // Vorzugsbutter
  14016: [['Stück', 60]], // Waffel, frisch
  14304: [['Stück', 25]], // Waffelguetzli, gefüllt, mit Schokoladenüberzug
  824: [['Scheibe', 50]], // Walliser Roggenbrot
  10542: [['TL', 5]], // Wasabi Paste
  893: [['Stück', 60]], // Wassereis
  402: [['Portion', 200]], // Wassermelone, roh
  954: [['Stück', 5]], // Weichkaramellen, Bonbons
  1197: [['Portion', 30]], // Weichkäse (Durchschnitt ohne fettreduzierte Varianten)
  13924: [['Portion', 30]], // Weichkäse aus Ziegenmilch
  631: [['Portion', 30]], // Weichkäse, Doppelrahm
  13392: [['Portion', 30]], // Weichkäse, Rahm
  13391: [['Portion', 30]], // Weichkäse, vollfett
  509: [['Glas', 100], ['dl', 99]], // Wein rot, 12 vol%
  10477: [['Glas', 100], ['dl', 99]], // Wein rot, 13.5 vol%
  508: [['Glas', 100], ['dl', 99]], // Wein rot, 9 vol%
  510: [['Glas', 100]], // Wein weiss, 11 vol%
  511: [['Glas', 100], ['dl', 99]], // Wein weiss, 12.5 vol%
  10478: [['Glas', 200]], // Wein weiss, gespritzt, sauer
  10479: [['Glas', 200]], // Wein weiss, gespritzt, süss
  823: [['Scheibe', 50]], // Weissbrot
  1028: [['Portion', 150]], // Weisskohl, gedämpft (ohne Zugabe von Salz)
  1029: [['Portion', 150]], // Weisskohl, gedünstet (ohne Zugabe von Fett und Salz)
  453: [['Portion', 150]], // Weisskohl, roh
  1273: [['Stück', 80]], // Weisswurst
  734: [['Portion', 60]], // Weizen (Weichweizen), ganzes Korn
  939: [['Portion', 50]], // Weizenflocken, Vollkorn
  430: [['EL', 8]], // Weizenkeime
  593: [['EL', 10], ['TL', 4]], // Weizenkeimöl
  431: [['EL', 4]], // Weizenkleie
  204: [['EL', 10]], // Weizenmehl (Backmehl), Typ 550
  207: [['EL', 10]], // Weizenmehl, halbweiss, Typ 720
  203: [['EL', 10]], // Weizenmehl, Ruch, Typ 1100
  206: [['EL', 10]], // Weizenmehl, Vollkorn, Typ 1700
  205: [['EL', 10]], // Weizenmehl, weiss, Typ 400
  1588: [['Portion', 250]], // Weizenotto, gekocht
  897: [['EL', 10]], // Weizenstärke
  821: [['Scheibe', 50]], // Weizenvollkornbrot
  514: [['Glas', 50]], // Wermut, 15 vol%
  1082: [['Wienerli', 50]], // Wienerli
  14221: [['Stück', 100]], // Wienerli im Teig
  1589: [['Wienerli', 50]], // Wienerli, gekocht
  13281: [['Portion', 120]], // Wildfleisch (Durchschnitt), gekocht (ohne Zusatz von Fett und Salz)
  1125: [['Portion', 150]], // Wildfleisch (Durchschnitt), roh
  796: [['Scheibe', 50]], // Wildfleischterrine
  489: [['Portion', 150]], // Wildschwein (Durchschnitt), roh
  881: [['Stück', 5]], // Willisauer Ringli
  1030: [['Portion', 150]], // Wirz, gedämpft (ohne Zugabe von Salz)
  454: [['Portion', 150]], // Wirz, roh
  13939: [['TL', 5], ['EL', 15]], // Worcester Sauce
  1569: [['Portion', 200]], // Wurst-Käse-Salat, zubereitet
  14150: [['Stück', 90]], // Wurst, vegan, aus Seitan oder Weizeneiweiss
  14149: [['Stück', 90]], // Wurst, vegan, aus Tofu oder Sojaeiweiss
  1568: [['Portion', 200]], // Wurstsalat, zubereitet
  1162: [['Portion', 150]], // Wurzel- und Knollengemüse (Durchschnitt), gedämpft (ohne Zugabe von Salz)
  1163: [['Portion', 150]], // Wurzel- und Knollengemüse (Durchschnitt), gedünstet (ohne Zugabe von Fett und Salz)
  1161: [['Portion', 150]], // Wurzel- und Knollengemüse (Durchschnitt), gekocht (ohne Zugabe von Fett und Salz)
  1267: [['Portion', 150]], // Wurzel- und Knollengemüse (Durchschnitt), roh
  759: [['Portion', 100]], // Zampone
  687: [['Portion', 150]], // Ziege (Durchschnitt), roh
  13926: [['Portion', 30]], // Ziegenfrischkäse, zum Streichen
  528: [['Glas', 200], ['dl', 103]], // Ziegenmilch
  506: [['Portion', 60]], // Ziger weiss
  911: [['TL', 3], ['EL', 8]], // Zimt
  876: [['Stück', 10]], // Zimtstern, hausgemacht
  856: [['EL', 12]], // Zitronat
  398: [['Stück', 70]], // Zitrone, roh
  605: [['EL', 15]], // Zitronensaft
  13951: [['TL', 2]], // Zitronenschale
  1126: [['Portion', 150]], // Zitrusfrüchte (Durchschnitt), roh
  1654: [['Portion', 150]], // Zucchetti, gedämpft (ohne Zugabe von Salz)
  1031: [['Portion', 150]], // Zucchetti, gedünstet (ohne Zugabe von Fett und Salz)
  367: [['Zucchetti', 200]], // Zucchetti, roh
  1661: [['Portion', 200]], // Zucchetti-Piccata, zubereitet
  1657: [['Portion', 150]], // Zucchettischeiben, paniert, zubereitet
  471: [['TL', 4], ['EL', 12]], // Zucker, braun
  470: [['TL', 4], ['EL', 12], ['Stück', 4]], // Zucker, weiss
  465: [['Portion', 60]], // Zuckerhutsalat, roh
  632: [['Portion', 100], ['EL', 15]], // Zuckermais (Konserve)
  1033: [['Portion', 100], ['EL', 15]], // Zuckermais (Konserve), aufgewärmt (ohne Zugabe von Salz)
  399: [['Portion', 200], ['Frucht', 700]], // Zuckermelone (Honigmelone), roh
  882: [['Stück', 100]], // Zuger Kirschtorte
  10378: [['Portion', 120]], // Zunge (Durchschnitt aus Kalb und Rind), roh
  1056: [['Portion', 125]], // Zwetschge, gedünstet, abgetropft (ohne Zugabe von Zucker)
  479: [['Zwetschge', 30]], // Zwetschge, roh
  1529: [['Stück', 150]], // Zwetschgenwähe/-kuchen, hausgemacht, gebacken (mit Blätterteig)
  1531: [['Stück', 150]], // Zwetschgenwähe/-kuchen, hausgemacht, gebacken (mit Kuchenteig)
  930: [['Scheibe', 10]], // Zwieback
  929: [['Scheibe', 10]], // Zwieback, Vollkorn
  1035: [['EL', 15]], // Zwiebel, gedünstet (ohne Zugabe von Fett und Salz)
  1036: [['EL', 8]], // Zwiebel, geröstet (ohne Zugabe von Fett und Salz)
  368: [['Zwiebel', 90]], // Zwiebel, roh
  1615: [['Stück', 150]], // Zwiebelkuchen, gebacken (mit Blätterteig)
  1616: [['Stück', 150]], // Zwiebelkuchen, gebacken (mit Kuchenteig)
};

export interface Measure {
  name: Name;
  grams: number;
}

export function measuresOf(food: Food): Measure[] {
  if (food.source !== 'BLV') return [];
  const rows: Measure[] = (table[food.id.replace('blv-', '')] ?? []).map(([name, grams]) => ({ name, grams }));
  const glass = rows.find(({ name }) => name === 'Glas');
  if (!glass) return rows;
  // A glass is whole decilitres, two of milk or one of wine, so that «1 Glas» and «2 dl» are one
  // amount. Where the table does not say what a decilitre weighs, it weighs what water does.
  const known = rows.find(({ name }) => name === 'dl');
  if (!known && glass.grams % 100) return rows;
  const dl = known ?? { name: 'dl' as const, grams: 100 };
  glass.grams = Math.round(glass.grams / dl.grams) * dl.grams;
  return known ? rows : [...rows, dl];
}

/** The number before a measure: halves as «½» and «1½», anything else as it was written. */
export function countText(count: number, number: string): string {
  return count % 1 === 0.5 ? `${count > 1 ? Math.floor(count) : ''}½` : number;
}

/** The word of a measure alone, for so many of it. */
export function measureWord({ name }: Measure, count: number, language: 'de' | 'en'): string {
  const words = names[name];
  const one = count <= 1;
  return language === 'de' ? words[one ? 0 : 1] : words[one ? 2 : 3];
}

/** «½ Banane», «2 Eier», “1 slice”: the number and the word that belongs to it. */
export function measureText(measure: Measure, count: number, language: 'de' | 'en', number: string): string {
  return `${countText(count, number)}\u00a0${measureWord(measure, count, language)}`;
}

/**
 * What an amount of this food can be counted in. The database's foods have
 * the household measures above, a product the portion its label states, and
 * a food that is kept by the portion is counted in portions.
 */
export function countsOf(food: Food): Measure[] {
  if (food.unit === 'portion') return [{ name: 'Portion', grams: 1 }];
  if (food.source !== 'BLV' && food.portion) return [{ name: 'Portion', grams: food.portion }];
  return measuresOf(food);
}

/** The measure this amount is so many halves of; none where it was meant in grams. */
export function countedIn(food: Food, amount: number): Measure | null {
  return (
    countsOf(food).find(({ grams }) => {
      const halves = (amount / grams) * 2;
      return halves > 0.5 && halves <= 40 && Math.abs(halves - Math.round(halves)) < 1e-6;
    }) ?? null
  );
}

/** A vessel, a spoon, a slice. Every other measure is the food itself: two eggs, half a pizza. */
const vessels: readonly Name[] = [
  'Scheibe', 'Handvoll', 'dl', 'Glas', 'Tasse', 'Becher', 'Dose', 'Portion', 'Stück', 'EL', 'TL', 'Prise', 'Kugel', 'Zehe',
  'Kopf', 'Kolben', 'Frucht',
]; // prettier-ignore
export const isItself = ({ name }: Measure): boolean => !vessels.includes(name);

/**
 * What a drink holds in decilitres, half of one and more, where the amount is
 * a tenth of them to the gram: 206 g of milk are 2 dl, and 250 g are 250 g.
 */
export function decilitres(food: Food, amount: number): number | null {
  const dl = food.unit === 'g' && measuresOf(food).find(({ name }) => name === 'dl')?.grams;
  const tenths = dl ? Math.round((amount / dl) * 10) : 0;
  return dl && tenths >= 5 && Math.round((tenths / 10) * dl) === Math.round(amount) ? tenths / 10 : null;
}

/** One amount to tap: so many of a measure, or of the food's own unit where there is none. */
export interface Choice {
  amount: number;
  count: number;
  measure: Measure | null;
}

const tidy = (amount: number) => Math.round(amount * 1000) / 1000;
/** No amount stands in the row twice: two scoops that weigh the same are one choice. */
const distinct = (choices: Choice[]) =>
  choices.filter((c, i) => !choices.slice(0, i).some((o) => Math.abs(o.amount - c.amount) <= c.amount * 0.02));

/**
 * At most four amounts to tap, the usual measure first: what is large is also
 * eaten by the half, what is small by twos and threes, and the round 100 g
 * close the row, except for a spice. A drink is measured by the decilitre: a glass that holds two
 * of them stands there as «2 dl».
 */
export function choicesOf(food: Food): Choice[] {
  const [first, ...others] = countsOf(food);
  const of = (measure: Measure, ...counts: number[]): Choice[] =>
    counts.map((count) => ({ amount: tidy(count * measure.grams), count, measure }));
  const plain = (...amounts: number[]): Choice[] =>
    amounts.map((amount) => ({ amount, count: amount, measure: null }));
  if (!first) return food.unit === 'ml' ? plain(100, 200, 330, 500) : plain(50, 100, 150, 200);
  if (food.unit === 'portion') return of(first, 0.5, 1, 1.5, 2);
  const one = (measure: Measure) => of(measure, 1);
  const dl = [first, ...others].find(({ name }) => name === 'dl');
  if (dl) {
    const held = [first, ...others].filter((m) => m !== dl && m.name !== 'Glas');
    return distinct([...of(dl, 1, 2, 3), ...held.flatMap(one), ...of(dl, 5)]).slice(0, 4);
  }
  const large = first.grams > 100;
  const row = [...of(first, ...(large ? [0.5, 1] : [1, 2])), ...others.flatMap(one), ...of(first, large ? 2 : 3)];
  // Nobody eats 100 g of what is measured by the pinch or the teaspoon.
  return distinct([...distinct(row).slice(0, 3), ...(first.grams < 5 ? [] : plain(100))]);
}

/**
 * The amount after one tap on − or +: a whole piece where pieces are
 * counted, half a portion where the food is kept by the portion, and
 * otherwise a round step that grows with the amount (1, 5, 10).
 */
export function stepped(food: Food, amount: number, up: boolean, measure: Measure | null): number {
  const portions = food.unit === 'portion';
  const round = (up ? amount < 20 : amount <= 20) ? 1 : (up ? amount < 50 : amount <= 50) ? 5 : 10;
  const step = portions ? 0.5 : (measure?.grams ?? round);
  const steps = up ? Math.floor(amount / step + 1e-6) + 1 : Math.ceil(amount / step - 1e-6) - 1;
  // Below one piece stands half a piece, and below that nothing to log.
  return tidy(Math.max(steps, measure && !portions ? 0.5 : 1) * step);
}
