import type { Slot } from '../model/v5';

/**
 * How everyday a food is, from 1 to 3, by its number in the database. It
 * settles equal matches and nothing else: an exact word always goes first.
 */
export const everyday = new Map<string, number>(
  Object.entries({
    290: 3, // Hühnerei, ganz, roh
    22: 3, // Poulet, Brust, ohne Haut, roh
    1066: 3, // Reis poliert, gekocht in Salzwasser (unjodiert)
    198: 3, // Haferflocken
    381: 3, // Banane, roh
    378: 3, // Apfel, roh
    1194: 3, // Milch (Durchschnitt)
    10446: 3, // Brot (Durchschnitt)
    52: 3, // Joghurt, nature
    71: 3, // Quark, nature, mager
    1057: 3, // Kartoffel, geschält, gedämpft (ohne Zugabe von Salz)
    1062: 3, // Teigwaren mit Ei, gekocht im Salzwasser (unjodiert)
    348: 3, // Tomate, roh
    355: 3, // Karotte, roh
    49: 3, // Vorzugsbutter
    591: 3, // Olivenöl
    194: 3, // Lachs, Zucht, roh
    1005: 3, // Broccoli, gedämpft (ohne Zugabe von Salz)
    994: 3, // Kaffee, schwarz, ungezuckert
    47: 3, // Trinkwasser (Mittelwert Schweiz)
    195: 3, // Milchschokolade
    13276: 3, // Poulet, Brust, Schnitzel oder Geschnetzeltes, gebraten (ohne Zusatz von Fett und Salz)
    1070: 3, // Hühnerei, ganz, festgekocht
    427: 2, // Reis poliert, trocken
    799: 2, // Teigwaren mit Ei, trocken
    14237: 2, // Rind, Gehacktes, roh
    1105: 2, // Gehacktes (Durchschnitt aus Rind, Kalb, Schwein, Poulet), roh
    82: 2, // Mozzarella
    530: 2, // Greyerzer, vollfett
    555: 2, // Emmentaler, vollfett
    505: 2, // Hüttenkäse, nature
    354: 2, // Gurke, roh
    360: 2, // Peperoni, rot, roh
    368: 2, // Zwiebel, roh
    380: 2, // Avocado, roh
    405: 2, // Orange, roh
    385: 2, // Erdbeere, roh
    382: 2, // Birne, roh
    389: 2, // Heidelbeere, roh
    390: 2, // Himbeere, roh
    478: 2, // Traube, weiss, roh
    273: 2, // Mandel
    271: 2, // Baumnuss
    270: 2, // Haselnuss
    282: 2, // Erdnuss
    472: 2, // Honig (Blütenhonig)
    696: 2, // Konfitüre
    751: 2, // Erdnussbutter
    820: 2, // Butterzopf
    829: 2, // Ruchbrot
    10406: 2, // Gipfeli (Durchschnitt)
    827: 2, // Toastbrot mit Butter
    62: 2, // Vollmilch, pasteurisiert
    1195: 2, // Rahm (Durchschnitt)
    417: 2, // Thon im Wasser, abgetropft
    13437: 2, // Tofu, fest, nature (Durchschnitt)
    691: 2, // Hinterschinken
    498: 2, // Colagetränk, gezuckert
    576: 2, // Orangensaft
    816: 2, // Bier, Lager
    196: 2, // Schokolade, dunkel (bitter)
    1198: 2, // Birchermüesli, zubereitet (ungezuckert)
    1602: 2, // Rührei, zubereitet
    365: 2, // Spinat, roh
    367: 2, // Zucchetti, roh
    448: 2, // Kopfsalat, roh
    375: 2, // Champignon, roh
    1060: 2, // Linse, ganz, gekocht (ohne Zugabe von Fett und Salz)
    1065: 2, // Reis parboiled, gekocht in Salzwasser (unjodiert)
    1081: 2, // Cervelat
    1535: 2, // Pizza Margherita, gebacken
    10450: 2, // Pommes Frites (im Ofen gebacken), ungesalzen
    803: 2, // Tee, ungezuckert
    1059: 2, // Kichererbse, gekocht (ohne Zugabe von Fett und Salz)
    13407: 2, // Süsskartoffel, gedämpft (ohne Zugabe von Salz)
    470: 2, // Zucker, weiss
    14191: 2, // Couscous-Körner (vorgekochtes Hartweizengriess), gekocht (ohne Zugabe von Fett und Salz)
    1127: 2, // Blattsalat (Durchschnitt), roh
    30: 2, // Rind, Entrecôte, roh
    14206: 2, // Rahmglace, Aroma
    713: 2, // Truthahn, Brust, Schnitzel oder Geschnetzeltes, roh
    549: 2, // Käse in Salzlake (Schaf- und Ziegenmilch)
    813: 1, // Kartoffel, geschält, roh
    351: 1, // Broccoli, roh
    20: 1, // Poulet, Brust, mit Haut, roh
    711: 1, // Poulet, ganz, mit Haut, roh
    13297: 1, // Rind, Gehacktes, gebraten (ohne Zusatz von Fett und Salz)
    13270: 1, // Schwein, Eckstück, Plätzli, gebraten (ohne Zusatz von Fett und Salz)
    677: 1, // Schwein, Filet, roh
    384: 1, // Dattel, getrocknet
    667: 1, // Tomatensauce
    40: 1, // Schwein, Geschnetzeltes, roh
    41: 1, // Schwein, Hals, Steak, roh
    8: 1, // Schwein, Kotelett, roh
    1091: 1, // Salami
    1463: 1, // Semmeli
    833: 1, // Halbweissbrot
    821: 1, // Weizenvollkornbrot
    65: 1, // Vollrahm, pasteurisiert
    67: 1, // Halbrahm, pasteurisiert
    13399: 1, // Halbentrahmte Milch 1.5% Fett, UHT
    532: 1, // Raclettekäse
    553: 1, // Appenzeller, vollfett
    482: 1, // Parmesan
    397: 1, // Mandarine, roh
    377: 1, // Ananas, roh
    395: 1, // Kiwi, roh
    402: 1, // Wassermelone, roh
    396: 1, // Mango, roh
    379: 1, // Aprikose, roh
    401: 1, // Pfirsich, gelb, roh
    479: 1, // Zwetschge, roh
    394: 1, // Kirsche, roh
    1019: 1, // Rande, gedämpft (ohne Zugabe von Salz)
    600: 1, // Rapsöl
    275: 1, // Cashewnuss
    13396: 1, // Quinoa, gekocht (ohne Zugabe von Salz und Fett)
    771: 1, // Mayonnaise
    635: 1, // Ketchup
    13464: 1, // Senf
    1082: 1, // Wienerli
    1080: 1, // Kalbsbratwurst
    205: 1, // Weizenmehl, weiss, Typ 400
    858: 1, // Rösti (Fertig-Rösti), ungebraten
    14180: 1, // Spätzli, gekocht, abgetropft, hausgemacht
    1500: 1, // Eieromeletten, zubereitet
    12982: 1, // Pommes Chips
    940: 1, // Cornflakes
    14025: 1, // Hamburger, doppelt
    509: 1, // Wein rot, 12 vol%
    510: 1, // Wein weiss, 11 vol%
    568: 1, // Apfelsaft
    53: 1, // Joghurt, Erdbeer
    193: 1, // Lachs, geräuchert
    14055: 1, // Hummus
    356: 1, // Knoblauch, roh
    350: 1, // Blumenkohl, roh
    352: 1, // Fenchel, roh
    372: 1, // Nüsslisalat, roh
    69: 1, // Kaffeerahm
    1196: 1, // Reibkäse
    14114: 1, // Hafergetränk, nature
    1032: 1, // Mais, gedämpft (ohne Zugabe von Salz)
    1009: 1, // Bohne, grün, gedämpft (ohne Zugabe von Salz)
    1010: 1, // Erbse, grün, gedämpft (ohne Zugabe von Salz)
    766: 1, // Garnele, geschält, roh (frisch oder tiefgekuhlt)
    289: 1, // Forelle, roh
    14250: 1, // Hackplätzli (Rind), hausgemacht, gebraten (ohne Zugabe von Fett)
    63: 1, // Vollmilch, UHT
    587: 1, // Joghurt, nature, mager
    571: 1, // Quark, nature, halbfett
    1084: 1, // Fleischkäse
    943: 1, // Müeslimischung, Getreideflocken mit Früchten und Nüssen, ungesüsst
    1518: 1, // Kartoffelstock, zubereitet (mit halbentrahmter Milch und Butter)
    349: 1, // Aubergine, roh
    480: 1, // Kürbis, roh
    358: 1, // Lauch, roh
    14086: 1, // Salz, Meersalz, Standard
  }).map(([id, weight]) => ['blv-' + id, weight]),
);

/** What a device shows for a meal before anything was eaten on it. */
export const starters: Record<Slot, string[]> = {
  // Haferflocken, Joghurt, Banane, Ei, Brot, Butter, Milch, Kaffee
  breakfast: ids(198, 52, 381, 1070, 10446, 49, 1194, 994),
  // Poulet, Reis, Teigwaren, Kartoffel, Broccoli, Tomate, Lachs, Ei
  lunch: ids(22, 1066, 1062, 1057, 1005, 348, 194, 290),
  dinner: ids(22, 1066, 1062, 1057, 1005, 348, 194, 290),
  // Apfel, Banane, Quark, Joghurt, Mandeln, Hüttenkäse, Schokolade, Kaffee
  snacks: ids(378, 381, 71, 52, 273, 505, 195, 994),
};
function ids(...numbers: number[]): string[] {
  return numbers.map((id) => 'blv-' + id);
}
