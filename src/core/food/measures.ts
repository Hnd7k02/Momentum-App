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
  dl: ['dl', 'dl', 'dl', 'dl'],
  Glas: ['Glas', 'Gläser', 'glass', 'glasses'],
  Tasse: ['Tasse', 'Tassen', 'cup', 'cups'],
  Becher: ['Becher', 'Becher', 'pot', 'pots'],
  Dose: ['Dose', 'Dosen', 'can', 'cans'],
  Portion: ['Portion', 'Portionen', 'serving', 'servings'],
  EL: ['EL', 'EL', 'tbsp', 'tbsp'],
  TL: ['TL', 'TL', 'tsp', 'tsp'],
  'Bürli': ['Bürli', 'Bürli', 'roll', 'rolls'],
  Gipfeli: ['Gipfeli', 'Gipfeli', 'croissant', 'croissants'],
  Gurke: ['Gurke', 'Gurken', 'cucumber', 'cucumbers'],
  Ei: ['Ei', 'Eier', 'egg', 'eggs'],
  Eigelb: ['Eigelb', 'Eigelb', 'yolk', 'yolks'],
  Eiweiss: ['Eiweiss', 'Eiweiss', 'egg white', 'egg whites'],
  Karotte: ['Karotte', 'Karotten', 'carrot', 'carrots'],
  Kartoffel: ['Kartoffel', 'Kartoffeln', 'potato', 'potatoes'],
  Kiwi: ['Kiwi', 'Kiwis', 'kiwi', 'kiwis'],
  Mandarine: ['Mandarine', 'Mandarinen', 'mandarin', 'mandarins'],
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
  377: [['Scheibe', 80]], // Ananas, roh
  378: [['Apfel', 150]], // Apfel, roh
  568: [['Glas', 200], ['dl', 104]], // Apfelsaft
  553: [['Scheibe', 20], ['Portion', 30]], // Appenzeller, vollfett
  379: [['Aprikose', 45]], // Aprikose, roh
  380: [['Avocado', 140]], // Avocado, roh
  381: [['Banane', 120]], // Banane, roh
  1268: [['Scheibe', 50]], // Bauernbrot
  271: [['Handvoll', 30]], // Baumnuss
  13420: [['Glas', 300], ['Dose', 500]], // Bier, alkoholfrei
  816: [['Glas', 303], ['dl', 101], ['Dose', 500]], // Bier, Lager
  1198: [['Portion', 250]], // Birchermüesli, zubereitet (ungezuckert)
  382: [['Birne', 150]], // Birne, roh
  1127: [['Portion', 60]], // Blattsalat (Durchschnitt), roh
  1005: [['Portion', 150]], // Broccoli, gedämpft (ohne Zugabe von Salz)
  351: [['Portion', 150]], // Broccoli, roh
  10446: [['Scheibe', 50]], // Brot (Durchschnitt)
  14297: [['Portion', 10], ['TL', 5], ['EL', 12]], // Butter, gesalzen
  820: [['Scheibe', 45]], // Butterzopf
  842: [['Bürli', 80]], // Bürli (halbweiss)
  1188: [['Tasse', 150]], // Café crème, ungezuckert
  1121: [['Tasse', 150]], // Cappuccino (ohne Schokoladenpulver), ungezuckert
  275: [['Handvoll', 25]], // Cashewnuss
  1081: [['Cervelat', 100]], // Cervelat
  498: [['Dose', 330], ['Glas', 200]], // Colagetränk, gezuckert
  499: [['Dose', 330], ['Glas', 200]], // Colagetränk, mit Süssstoffen
  940: [['Portion', 40]], // Cornflakes
  14191: [['Portion', 180]], // Couscous-Körner (vorgekochtes Hartweizengriess), gekocht (ohne Zugabe von Fett und Salz)
  1500: [['Portion', 120]], // Eieromeletten, zubereitet
  555: [['Scheibe', 20], ['Portion', 30]], // Emmentaler, vollfett
  13436: [['Dose', 250]], // Energy Drink mit Koffein, Taurin und Vitaminen mit Süssstoffen
  13465: [['Dose', 250]], // Energy Drink mit Koffein, Taurin und Vitaminen, gezuckert
  385: [['Handvoll', 80], ['Portion', 125]], // Erdbeere, roh
  282: [['Handvoll', 30]], // Erdnuss
  751: [['EL', 18], ['TL', 7]], // Erdnussbutter
  289: [['Portion', 125]], // Forelle, roh
  1105: [['Portion', 120]], // Gehacktes (Durchschnitt aus Rind, Kalb, Schwein, Poulet), roh
  10406: [['Gipfeli', 50]], // Gipfeli (Durchschnitt)
  530: [['Scheibe', 20], ['Portion', 30]], // Greyerzer, vollfett
  354: [['Gurke', 350], ['Portion', 100]], // Gurke, roh
  198: [['Portion', 50], ['EL', 10]], // Haferflocken
  14114: [['Glas', 200], ['dl', 103]], // Hafergetränk, nature
  13399: [['Glas', 200], ['Tasse', 150]], // Halbentrahmte Milch 1.5% Fett, UHT
  67: [['EL', 15]], // Halbrahm, pasteurisiert
  833: [['Scheibe', 50]], // Halbweissbrot
  14025: [['Portion', 200]], // Hamburger, doppelt
  270: [['Handvoll', 25]], // Haselnuss
  703: [['EL', 16], ['TL', 6]], // Haselnuss-Schokolade-Brotaufstrich
  389: [['Handvoll', 60], ['Portion', 125]], // Heidelbeere, roh
  390: [['Handvoll', 60], ['Portion', 125]], // Himbeere, roh
  691: [['Scheibe', 20]], // Hinterschinken
  472: [['EL', 20], ['TL', 7]], // Honig (Blütenhonig)
  1070: [['Ei', 55]], // Hühnerei, ganz, festgekocht
  290: [['Ei', 55]], // Hühnerei, ganz, roh
  410: [['Eigelb', 18]], // Hühnereigelb, roh (Eidotter)
  411: [['Eiweiss', 35]], // Hühnereiweiss, roh (Eiklar)
  14055: [['EL', 15]], // Hummus
  505: [['Becher', 200], ['Portion', 100]], // Hüttenkäse, nature
  53: [['Becher', 180]], // Joghurt, Erdbeer
  52: [['Becher', 180]], // Joghurt, nature
  587: [['Becher', 180]], // Joghurt, nature, mager
  994: [['Tasse', 150]], // Kaffee, schwarz, ungezuckert
  69: [['Portion', 12], ['EL', 15]], // Kaffeerahm
  1080: [['Bratwurst', 140]], // Kalbsbratwurst
  355: [['Karotte', 80]], // Karotte, roh
  14259: [['Kartoffel', 90]], // Kartoffel, früh, ungeschält, im Wasser gekocht (ohne Salz)
  1057: [['Kartoffel', 90], ['Portion', 200]], // Kartoffel, geschält, gedämpft (ohne Zugabe von Salz)
  813: [['Kartoffel', 90], ['Portion', 200]], // Kartoffel, geschält, roh
  1518: [['Portion', 200]], // Kartoffelstock, zubereitet (mit halbentrahmter Milch und Butter)
  549: [['Portion', 50]], // Käse in Salzlake (Schaf- und Ziegenmilch)
  635: [['EL', 17], ['TL', 6]], // Ketchup
  1059: [['Portion', 150]], // Kichererbse, gekocht (ohne Zugabe von Fett und Salz)
  394: [['Handvoll', 80]], // Kirsche, roh
  395: [['Kiwi', 75]], // Kiwi, roh
  918: [['Scheibe', 10]], // Knäckebrot, Vollkorn
  356: [['Zehe', 4]], // Knoblauch, roh
  696: [['EL', 20], ['TL', 7]], // Konfitüre
  448: [['Portion', 60]], // Kopfsalat, roh
  193: [['Scheibe', 20], ['Portion', 50]], // Lachs, geräuchert
  194: [['Portion', 125]], // Lachs, Zucht, roh
  1184: [['Glas', 250]], // Latte macchiato, ungezuckert
  1060: [['Portion', 150]], // Linse, ganz, gekocht (ohne Zugabe von Fett und Salz)
  397: [['Mandarine', 60]], // Mandarine, roh
  273: [['Handvoll', 25]], // Mandel
  278: [['Handvoll', 30]], // Mandel, geröstet ohne Fett, gesalzen
  771: [['EL', 15], ['TL', 5]], // Mayonnaise
  1194: [['Glas', 200], ['dl', 103], ['Tasse', 150]], // Milch (Durchschnitt)
  1187: [['Tasse', 200]], // Milchkaffee, ungezuckert
  195: [['Portion', 20]], // Milchschokolade
  82: [['Kugel', 125], ['Portion', 50]], // Mozzarella
  942: [['Portion', 50], ['EL', 12]], // Müeslimischung, Getreideflocken mit Früchten und Nüssen, gezuckert
  943: [['Portion', 50], ['EL', 12]], // Müeslimischung, Getreideflocken mit Früchten und Nüssen, ungesüsst
  372: [['Portion', 60]], // Nüsslisalat, roh
  591: [['EL', 10], ['TL', 4]], // Olivenöl
  405: [['Orange', 150]], // Orange, roh
  576: [['Glas', 200], ['dl', 104]], // Orangensaft
  482: [['Portion', 30], ['EL', 5]], // Parmesan
  359: [['Peperoni', 150]], // Peperoni, grün, roh
  360: [['Peperoni', 150]], // Peperoni, rot, roh
  401: [['Pfirsich', 130]], // Pfirsich, gelb, roh
  1535: [['Pizza', 350]], // Pizza Margherita, gebacken
  12982: [['Portion', 30]], // Pommes Chips
  10450: [['Portion', 150]], // Pommes Frites (im Ofen gebacken), ungesalzen
  20: [['Portion', 150]], // Poulet, Brust, mit Haut, roh
  13276: [['Portion', 120]], // Poulet, Brust, Schnitzel oder Geschnetzeltes, gebraten (ohne Zusatz von Fett und Salz)
  22: [['Portion', 150]], // Poulet, Brust, ohne Haut, roh
  571: [['Becher', 250], ['Portion', 125], ['EL', 30]], // Quark, nature, halbfett
  71: [['Becher', 250], ['Portion', 125], ['EL', 30]], // Quark, nature, mager
  13396: [['Portion', 180]], // Quinoa, gekocht (ohne Zugabe von Salz und Fett)
  532: [['Scheibe', 30]], // Raclettekäse
  1195: [['EL', 15]], // Rahm (Durchschnitt)
  14206: [['Portion', 60]], // Rahmglace, Aroma
  600: [['EL', 10], ['TL', 4]], // Rapsöl
  1196: [['EL', 7]], // Reibkäse
  1065: [['Portion', 180]], // Reis parboiled, gekocht in Salzwasser (unjodiert)
  419: [['Portion', 60]], // Reis parboiled, trocken
  1066: [['Portion', 180]], // Reis poliert, gekocht in Salzwasser (unjodiert)
  427: [['Portion', 60]], // Reis poliert, trocken
  30: [['Portion', 180]], // Rind, Entrecôte, roh
  14237: [['Portion', 120]], // Rind, Gehacktes, roh
  858: [['Portion', 200]], // Rösti (Fertig-Rösti), ungebraten
  829: [['Scheibe', 50]], // Ruchbrot
  1602: [['Portion', 120]], // Rührei, zubereitet
  1091: [['Scheibe', 6]], // Salami
  1170: [['Handvoll', 25]], // Samen, Kerne, Nüsse (Durchschnitt), ungesalzen
  196: [['Portion', 20]], // Schokolade, dunkel (bitter)
  1463: [['Semmeli', 50]], // Semmeli
  13464: [['TL', 5], ['EL', 15]], // Senf
  72: [['dl', 103]], // Sojagetränk, nature
  598: [['EL', 10], ['TL', 4]], // Sonnenblumenöl
  14180: [['Portion', 200]], // Spätzli, gekocht, abgetropft, hausgemacht
  365: [['Portion', 60], ['Handvoll', 25]], // Spinat, roh
  13407: [['Portion', 200]], // Süsskartoffel, gedämpft (ohne Zugabe von Salz)
  803: [['Tasse', 200]], // Tee, ungezuckert
  1062: [['Portion', 200]], // Teigwaren mit Ei, gekocht im Salzwasser (unjodiert)
  799: [['Portion', 80]], // Teigwaren mit Ei, trocken
  417: [['Dose', 110]], // Thon im Wasser, abgetropft
  418: [['Dose', 110]], // Thon im Öl, abgetropft
  827: [['Scheibe', 25]], // Toastbrot mit Butter
  826: [['Scheibe', 25]], // Toastbrot mit Pflanzenölen
  825: [['Scheibe', 25]], // Toastbrot, Vollkorn
  13437: [['Portion', 120]], // Tofu, fest, nature (Durchschnitt)
  348: [['Tomate', 110]], // Tomate, roh
  478: [['Handvoll', 100], ['Portion', 125]], // Traube, weiss, roh
  47: [['Glas', 200]], // Trinkwasser (Mittelwert Schweiz)
  713: [['Portion', 150]], // Truthahn, Brust, Schnitzel oder Geschnetzeltes, roh
  63: [['dl', 103]], // Vollmilch, UHT
  62: [['Glas', 200], ['dl', 103], ['Tasse', 150]], // Vollmilch, pasteurisiert
  14126: [['dl', 103]], // Vollmilch, standardisiert, 3.5% Fett, UHT
  65: [['EL', 15]], // Vollrahm, pasteurisiert
  49: [['Portion', 10], ['TL', 5], ['EL', 12]], // Vorzugsbutter
  402: [['Portion', 200]], // Wassermelone, roh
  509: [['Glas', 100], ['dl', 99]], // Wein rot, 12 vol%
  510: [['Glas', 100]], // Wein weiss, 11 vol%
  511: [['dl', 99]], // Wein weiss, 12.5 vol%
  823: [['Scheibe', 50]], // Weissbrot
  205: [['EL', 10]], // Weizenmehl, weiss, Typ 400
  821: [['Scheibe', 50]], // Weizenvollkornbrot
  1082: [['Wienerli', 50]], // Wienerli
  367: [['Zucchetti', 200]], // Zucchetti, roh
  470: [['TL', 4], ['EL', 12]], // Zucker, weiss
  479: [['Zwetschge', 30]], // Zwetschge, roh
  368: [['Zwiebel', 90]], // Zwiebel, roh
};

export interface Measure {
  name: Name;
  grams: number;
}

export function measuresOf(food: Food): Measure[] {
  if (food.source !== 'BLV') return [];
  return (table[food.id.replace('blv-', '')] ?? []).map(([name, grams]) => ({ name, grams }));
}

/** «½ Banane», «2 Eier», “1 slice”: the number and the word that belongs to it. */
export function measureText({ name }: Measure, count: number, language: 'de' | 'en', number: string): string {
  const words = names[name];
  const one = count <= 1;
  const word = language === 'de' ? words[one ? 0 : 1] : words[one ? 2 : 3];
  return `${count === 0.5 ? '½' : number}\u00a0${word}`;
}
