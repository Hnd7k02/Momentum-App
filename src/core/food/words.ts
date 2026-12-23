import { normalize } from './text';

/*
 * What people say for a food, beside the words the Swiss database prints.
 *
 * One hard rule: only the same food under another name is translated without a
 * word. What is merely close, and every brand, stands in `similar` and is
 * announced («Ähnlich zu ‹Burrata›»): a silent substitute would be a wrong
 * entry, and a generic value is never silently given to a brand.
 *
 * On the left the word of the database, on the right what people say. All of
 * it passes through normalize(), so nobody has to write «fondu» for «Fondue».
 */
export type Language = 'de' | 'en';
type Table = Record<string, string>;
export const list = (text: string) => text.split(',').map((word) => word.trim());

/** One word for one word, in names and queries alike: «Hähnchen» finds «Poulet» and the other way round. */
const sameFood: Table = {
  Ei: 'Eier, Eiern, Hühnerei, Hühnereier',
  Eigelb: 'Hühnereigelb, Eidotter, Dotter',
  Eiklar: 'Hühnereiweiss, Eiweiss, Eiweisse',
  Rührei: 'Rühreier',
  Spiegelei: 'Spiegeleier',
  Poulet: 'Poulets, Huhn, Hühner, Hähnchen, Hänchen, Hühnchen, Hendl, Mistkratzerli',
  Truthahn: 'Truten, Pute, Puten, Truthuhn',
  Gehacktes: 'Hackfleisch, Hack, Ghackets, Gehackts, Ghackts, Ghacktem, Gehacktem, Faschiertes',
  Geschnetzeltes: 'Gschnätzlets, Gschnetzlets, Gschnätzeltes, Gschnetzeltes',
  Hackplätzli:
    'Hacktätschli, Frikadelle, Frikadellen, Bulette, Buletten, Fleischpflanzerl, Fleischbällchen, Hackbällchen, Fleischküchle, Fleischlaibchen',
  Cervelat: 'Cervelas, Servela, Servelat, Cervela',
  Fleischkäse: 'Leberkäse, Leberkäs',
  Wienerli: 'Wienerwürstchen, Weinerli, Würstchen, Würstli, Frankfurter, Frankfurterli',
  Thon: 'Thunfisch',
  Dorsch: 'Kabeljau',
  Garnele: 'Garnelen, Crevette, Crevetten, Krevetten, Shrimp, Shrimps',
  Teigwaren:
    'Nudel, Nudeln, Pasta, Hörnli, Spaghetti, Penne, Makkaroni, Maccaroni, Fusilli, Spiralen, Spiralnudeln, Tagliatelle, Fettuccine, Farfalle, Rigatoni, Tortiglioni, Linguine, Bandnudeln, Eiernudeln',
  Spätzle: 'Knöpfli',
  Kartoffelstock: 'Kartoffelpüree, Kartoffelbrei, Stocki',
  Joghurt: 'Joghurts, Jogurt, Yoghurt, Yogurt',
  Quark: 'Topfen',
  Rahm: 'Sahne, Nidel, Nidle, Obers',
  Vollrahm: 'Schlagrahm, Schlagsahne, Schlagobers',
  Butter: 'Anke, Anken, Süssrahmbutter',
  Bratbutter: 'Butterschmalz, Ghee',
  Kokosfett: 'Kokosöl',
  Greyerzer: 'Gruyère, Gruyer',
  Emmentaler: 'Emmental',
  Hafergetränk: 'Hafermilch, Haferdrink',
  Sojagetränk: 'Sojamilch, Sojadrink',
  Mandelgetränk: 'Mandelmilch, Mandeldrink',
  Reisgetränk: 'Reismilch, Reisdrink',
  Kokosnussgetränk: 'Kokosdrink',
  Semmeli: 'Semmel, Brötli, Weckli',
  Gipfeli: 'Croissant, Croissants, Gipfel',
  Weizenvollkornbrot: 'Vollkornbrot, Grahambrot',
  Karotte: 'Möhre, Möhren, Rüebli, Karottli, Mohrrübe, Mohrrüben',
  Peperoni: 'Paprika, Paprikas, Paprikaschote, Paprikaschoten',
  Rande: 'Randen',
  Broccoli: 'Brokkoli',
  Zucchetti: 'Zucchini, Zucchinis',
  Zwiebel: 'Bölle, Böllen, Zibele',
  Aubergine: 'Auberginen, Melanzani',
  Tomate:
    'Paradeiser, Kirschtomaten, Cherrytomate, Cherrytomaten, Cocktailtomaten, Datteltomaten, Rispentomaten, Datterini, Fleischtomaten',
  Blumenkohl: 'Karfiol',
  Weisskohl: 'Kabis, Chabis, Weisskabis, Weisskraut',
  Rotkohl: 'Rotkabis, Rotkraut, Blaukraut',
  Nüsslisalat: 'Nüssli, Nüssler, Feldsalat, Vogerlsalat, Ackersalat',
  Rucola: 'Rauke',
  Knoblauch: 'Chnobli, Knobli, Chnoblauch',
  Lauch: 'Porree',
  Lattich: 'Römersalat, Romana, Romanasalat',
  Kefe: 'Kefen, Zuckerschote, Zuckerschoten',
  Radieschen: 'Radiesli',
  Leinsamen: 'Leinsaat',
  Leckerli: 'Läckerli',
  Käsekuchen: 'Käseküchlein, Käseküchli, Chäschüechli',
  Meringue: 'Meringues, Merängge, Baiser',
  Leber: 'Läberli',
  Eierschwamm: 'Eierschwämmli, Pfifferling, Pfifferlinge',
  Heidelbeere: 'Blaubeere, Blaubeeren, Heubeeri',
  Erdbeere: 'Erdbeeri',
  Himbeere: 'Himbeeri',
  Brombeere: 'Brombeeri',
  Kirsche: 'Chriesi, Chirsi',
  Baumnuss: 'Baumnüsse, Walnuss, Walnüsse',
  Edelkastanie: 'Marroni, Maroni, Kastanie, Kastanien, Esskastanie, Esskastanien',
  Konfitüre: 'Marmelade, Konfi, Gomfi, Gonfi',
  Erdnussbutter: 'Erdnussmus, Erdnusscreme, Peanutbutter',
  Schokolade: 'Schoggi, Schoki, Schokki',
  Mayonnaise: 'Mayo, Majonäse, Mayonäse',
  Couscous: 'Kuskus',
  Maisgriess: 'Polenta',
  Wasser: 'Trinkwasser, Hahnenwasser, Leitungswasser, Hahnenburger',
  Vodka: 'Wodka',
  Reis: 'Ries',
  Feta: 'Fetta',
  Whisky: 'Whiskey',
  Cognac: 'Weinbrand',
  Wein: 'Wii',
  'Wein weiss': 'Weisswein, Wiisswii, Weisswii',
  'Wein rot': 'Rotwein, Rotwii',
};
/** How it was made or what it is like: said of a food, and never one by itself. */
const sameManner: Table = {
  festgekocht: 'hartgekocht, hartgekochte, hartgekochtes, weichgekocht, weichgekochte, weichgekochtes',
  gekocht: 'gekochte, gekochter, gekochtes, gekochten',
  gebraten:
    'gebratene, gebratener, gebratenes, gebratenen, grilliert, grillierte, grilliertes, gegrillt, gegrillte, gegrilltes, angebraten, vom Grill, aus der Pfanne',
  gebacken: 'gebackene, gebackener, gebackenes, überbacken, aus dem Ofen',
  roh: 'rohe, roher, rohes, rohen, ungekocht, ungekochte',
  rot: 'rote, roter, rotes',
  dunkel: 'dunkle, dunkler, dunkles',
  mager: 'magere, magerer, mageres',
  geräuchert: 'geräucherte, geräucherter, geräuchertes',
  getrocknet: 'getrocknete, getrockneter, getrocknetes, gedörrt, gedörrte',
  Brust: 'Brüstli, Brustfilet',
  Schenkel: 'Keule, Keulen, Oberschenkel, Unterschenkel',
};
/** The same in English: the two halves of the database are compared in one set of words. */
const english: Table = {
  Ei: 'egg, eggs',
  Poulet: 'chicken',
  Truthahn: 'turkey',
  Thon: 'tuna',
  Dorsch: 'cod',
  Garnele: 'Shrimp, Shrimps, prawn, prawns',
  Teigwaren: 'noodle, noodles, macaroni, spaghetti, penne, fusilli, tagliatelle, linguine',
  Quark: 'curds, curd',
  Rande: 'beet, beets, beetroot',
  Zucchetti: 'courgette, courgettes',
  Aubergine: 'eggplant, eggplants',
  Rucola: 'arugula, rocket',
  Baumnuss: 'walnut, walnuts',
  Konserve: 'canned, tinned',
  nature: 'natural, plain',
};

const englishManner: Table = {
  Konserve: 'Dose, Büchse',
  nature: 'natur, naturell',
  minced: 'ground, chopped',
  filet: 'fillet, fillets, filets',
};

/** Whole phrases of a query; the longest is tried first. */
const phrases: Record<Language, Table> = {
  de: {
    // Milch, Käse, Eier
    'Halbentrahmte Milch': 'fettarme Milch, Milch fettarm, Halbfettmilch',
    'Teilentrahmte Milch': 'Drinkmilch, Milchdrink, Milch Drink, M Drink',
    Magermilch: 'entrahmte Milch',
    'Joghurt nature': 'Naturjoghurt, Vollmilchjoghurt',
    'Joghurt nature mager': 'Magerjoghurt, Magermilchjoghurt, Joghurt 0, Joghurt 0 1',
    'Joghurt gezuckert Durchschnitt': 'Fruchtjoghurt, Früchtejoghurt',
    'Joghurtalternative Soja nature': 'Sojajoghurt, Soja Joghurt',
    'Joghurtalternative Kokosnuss': 'Kokosjoghurt, Kokos Joghurt',
    'Quark nature mager': 'Magerquark, Quark 0, Magertopfen',
    'Quark nature Rahm': 'Rahmquark',
    'Quark nature': 'Speisequark',
    'Quark Früchten': 'Früchtequark, Fruchtquark, Quärkli',
    Reibkäse: 'geriebener Käse, Käse gerieben, Streukäse, Raffelkäse',
    'Käse Salzlake': 'Schafskäse, Schafkäse, Hirtenkäse, Fetakäse',
    'Schmelzkäse Scheibe': 'Toastkäse, Scheibletten, Scheiblettenkäse',
    'Schmelzkäse streichfähig': 'Streichkäse',
    Hüttenkäse: 'körniger Frischkäse, Cottage',
    Parmesan: 'Parmigiano, Parmigiano Reggiano',
    'Ei festgekocht':
      'hart gekochtes Ei, hartes Ei, harte Eier, weich gekochtes Ei, weiches Ei, weiche Eier, Ei hart, Ei weich, Frühstücksei, Frühstückseier, Osterei, Ostereier, Dreiminutenei, 3 Minuten Ei, 4 Minuten Ei, 5 Minuten Ei, 6 Minuten Ei, 7 Minuten Ei, 8 Minuten Ei, 10 Minuten Ei',
    Eieromeletten: 'Eieromelette, Eier Omelette, französische Omelette',
    Eiklar: 'egg white, egg whites',
    // Brot, Kartoffeln, Getreide
    Butterzopf: 'Zopf, Züpfe, Sonntagszopf',
    'Toastbrot Vollkorn': 'Vollkorntoast, Vollkorn Toast',
    Pariserbrot: 'Parisette, Baguettebrot',
    Laugengebäck: 'Salzbrezel, Salzbrezeln, Salzbrezeli, Salzstangen, Salzstängeli',
    Paniermehl: 'Semmelbrösel, Brösel, Brösmeli',
    'Kartoffel gedämpft': 'Salzkartoffeln',
    'Kartoffel ungeschält Wasser':
      'Pellkartoffeln, Schalenkartoffeln, Gschwellti, Gschwellte, Geschwellte, Geschwellti',
    'Kartoffel ungeschält Ofen': 'Ofenkartoffel, Ofenkartoffeln, Backkartoffel, Folienkartoffel, gebackene Kartoffel',
    'Pommes Frites': 'Pommes, Fritten, Frites, Pommfrites, Pommes Fritz',
    'Pommes Chips': 'Pommes Chips, Kartoffelchips, Paprikachips, Chips nature',
    'Pommes Chips fettreduziert': 'Chips light',
    'Reis poliert':
      'Basmati, Basmatireis, Jasminreis, Jasmin Reis, Langkornreis, Rundkornreis, Risottoreis, Sushireis, Klebreis, weisser Reis, Reis weiss',
    'Reis unpoliert': 'Naturreis, brauner Reis, Reis braun, Vollreis, Vollkornreis, Vollkorn Reis, Reis Vollkorn',
    'Teigwaren Vollkorn': 'Vollkornnudeln, Vollkornpasta, Vollkornspaghetti, Vollkornteigwaren, Vollkornpenne',
    'Teigwaren gefüllt': 'Ravioli, Tortellini, Tortelloni, Agnolotti',
    Knuspermüeslimischung: 'Granola, Crunchy, Crunchy Müesli',
    Haferbrei: 'Porridge, Oatmeal, Haferporridge, Haferschleim',
    Haferflocken: 'Haferflöckli, Oats',
    Couscous: 'Cous Cous, Kus Kus',
    'Hartweizen vorgekochtes Korn': 'Zartweizen',
    'Linse geschält': 'rote Linsen, gelbe Linsen',
    'Linse ganz': 'grüne Linsen, braune Linsen, Belugalinsen, Berglinsen',
    'Linse getrocknet': 'rohe Linsen, Linsen roh, Linsen trocken, trockene Linsen',
    'Kichererbse getrocknet': 'Kichererbsen roh, Kichererbsen trocken',
    'Bohne getrocknet': 'Bohnen trocken',
    'Weizenmehl weiss': 'Weissmehl, Haushaltsmehl, Haushaltmehl',
    'Weizenmehl halbweiss': 'Halbweissmehl',
    'Weizenmehl Ruch': 'Ruchmehl',
    'Weizenmehl Vollkorn': 'Vollkornmehl',
    Maisstärke: 'Speisestärke, Stärkemehl',
    'Mehlomeletten hausgemacht': 'Pfannkuchen, Eierkuchen',
    'Crêpes nature': 'Crêpe, Crêpes, Palatschinken',
    // Fleisch, Fisch
    'Poulet Brust':
      'Pouletbrust, Pouletbrüstli, Pouletfilet, Pouletbrustfilet, Hähnchenbrust, Hähnchenbrustfilet, Hähnchenfilet, Hühnerbrust, Hühnerbrustfilet, Hühnerfilet, Hühnchenbrust, Hühnchenbrustfilet, chicken breast',
    // Nobody buys one of these raw.
    'Poulet ganz gebraten': 'Güggeli, Brathähnchen, Grillhähnchen, Brathendl, Grillhendl, Grillpoulet',
    'Poulet Schenkel':
      'Pouletschenkel, Pouletkeule, Hähnchenkeule, Hähnchenschenkel, Hühnerkeule, Hühnerschenkel',
    'Rind Gehacktes': 'Rindshackfleisch, Rinderhackfleisch, Rinderhack, Rindshack, Hackfleisch Rind',
    'Gehacktes Durchschnitt': 'gemischtes Hackfleisch, Hackfleisch gemischt',
    'Rind Hohrücken': 'Ribeye, Rib Eye, Ribeye Steak, Rib Eye Steak',
    Lamm: 'Lammfleisch',
    'Rind Siedfleisch': 'Suppenfleisch',
    'Plätzli paniert': 'Wiener Schnitzel, Wienerschnitzel, paniertes Schnitzel, Schnitzel paniert',
    Rindstatar: 'Tatar, Tartar, Beef Tatar, Beef Tartar, Beefsteak Tatar, Beefsteak Tartar',
    'Schwein Brustspitz': 'Spareribs, Spare Rib',
    'Schulter Braten gebraten': 'Braten',
    Schweineschmalz: 'Schmalz',
    Kochspeck: 'Bratspeck, Frühstücksspeck, Speckwürfeli, Speckwürfel',
    Hinterschinken: 'Kochschinken, Beinschinken, gekochter Schinken, Hamme',
    Rohschinken: 'Parmaschinken, Parma Schinken, Prosciutto crudo, Serranoschinken',
    Trutenbrust: 'Truthahnschinken, Trutenschinken, Putenschinken, Putenaufschnitt, Trutenaufschnitt',
    Wienerli: 'Wiener Würstchen, Wiener Würstli',
    Kalbsbratwurst: 'Olma, Olma Bratwurst, St Galler Bratwurst',
    'Lachs geräuchert': 'Räucherlachs, Rauchlachs, Smoked Salmon',
    'Thon Wasser': 'Thon Dose, Thon nature, Dosenthunfisch',
    Kalmar: 'Calamari, Calamares',
    Miesmuschel: 'Muscheln, Muschel, Moules',
    Sardelle: 'Anchovis, Sardellenfilet',
    Fischstäbchen: 'Fischsticks, Fish Sticks',
    // Gemüse, Früchte
    'Gemüse Durchschnitt': 'gemischtes Gemüse, Gemüse gemischt, Mischgemüse, Gemüsemischung, Gemüsemix',
    'Früchte Durchschnitt': 'gemischte Früchte, Früchte gemischt, gemischtes Obst',
    Knoblauch: 'Knoblauchzehe, Knoblauchzehen',
    'Zwiebel roh': 'rote Zwiebel, rote Zwiebeln, weisse Zwiebel, gelbe Zwiebel',
    Rande: 'rote Bete, rote Beete, rote Rübe, rote Rüben',
    'Tomate geschält Konserve': 'Dosentomaten, Tomaten Dose, gehackte Tomaten, geschälte Tomaten',
    'Bohne alle Arten':
      'Kidneybohnen, Kidney Bohnen, weisse Bohnen, schwarze Bohnen, rote Bohnen, Borlottibohnen, Borlotti, kidney beans',
    'Bohne grün': 'Fisolen, Buschbohnen',
    'Cicorino rot': 'Cicorino rosso, Radicchio',
    'Johannisbeere schwarz': 'Cassis, Cassisbeere, Cassisbeeren',
    'Johannisbeere rot': 'Trübeli, Meertrübeli, Ribisel',
    'Mais gedämpft': 'Maiskolben',
    'Gurke Essig':
      'Essiggurke, Essiggurken, Essiggürkli, Gürkli, Gewürzgurke, Gewürzgurken, Salzgurke, Salzgurken, Cornichon, Cornichons, saure Gurke, saure Gurken',
    Kürbis: 'Butternut, Butternuss, Butternusskürbis, Butternutkürbis, Butternut Squash, Hokkaido, Hokkaidokürbis',
    Brunnenkresse: 'Kresse, Gartenkresse',
    'Kokosnuss getrocknet': 'Kokosraspel, Kokosraspeln, Kokosflocken',
    'Zuckermais Konserve': 'Dosenmais, Mais Dose',
    'Erbse grün tiefgekühlt': 'Tiefkühlerbsen, TK Erbsen',
    Stangensellerie: 'Staudensellerie, Selleriestangen, Selleriestange, Stange Sellerie, Stangen Sellerie',
    'Paprika Gewürz': 'Paprikapulver',
    Zwetschge: 'Zwetschke, Zwetschken',
    Baumnuss: 'Walnusskerne, Baumnusskerne',
    'Erdnuss gesalzen': 'Salznüssli, Salznüsse, Salzerdnüsse, gesalzene Erdnüsse',
    Mandel: 'Mandelkerne',
    Haselnuss: 'Haselnusskerne',
    Cashewnuss: 'Cashewkerne, Cashews',
    Erdnuss: 'Erdnusskerne, spanische Nüssli, spanische Nüsse',
    'Früchte getrocknet': 'Dörrobst, Trockenobst, Trockenfrüchte, Dörrfrüchte',
    'Beeren Durchschnitt':
      'Beerenmischung, gemischte Beeren, Beeren gemischt, Tiefkühlbeeren, TK Beeren, Beerenmix, Waldbeeren',
    // Süsses, Aufstrich, Saucen
    'Bäckerhefe gepresst': 'Hefe, Frischhefe, Backhefe',
    Birnendicksaft: 'Birnel',
    Ratatouille: 'Ratatui, Ratatüi, Ratatoui, Ratatouj, Ratatuy',
    Milchreis: 'Riz au lait',
    'Chräbeli Anisgebäck': 'Änisbrötli, Änisguetzli, Änischräbeli, Badener Chräbeli',
    Biber: 'Appenzeller Biber, Appenzeller Biberli, Bärli Biber, Bärlibiber',
    'Engadiner Nusstorte': 'Bündner Nusstorte, Nusstorte',
    Branchli: 'Branche, Branches, Schoggistängeli, Schoggistängel, Schoggi Stängeli',
    Rahmkaramellen: 'Rahmtäfeli, Rahmdäfeli',
    'Schokolade dunkel':
      'schwarze Schokolade, Zartbitter, Zartbitterschokolade, Bitterschokolade, Edelbitterschokolade, Schokolade 70, Schokolade 72, Schokolade 75, Schokolade 80, Schokolade 85, Schokolade 90, Schokolade 99, 70 Schokolade, 72 Schokolade, 75 Schokolade, 80 Schokolade, 85 Schokolade, 90 Schokolade, 99 Schokolade',
    'Haselnuss Schokolade Brotaufstrich':
      'Nuss Nougat Creme, Nussnougatcreme, Schokoaufstrich, Schoggiaufstrich, Schokoladenaufstrich, Haselnussaufstrich, Haselnusscreme',
    Gummibonbon: 'Gummibärchen, Gummibärli, Gummibären, Fruchtgummi, Weingummi',
    Schokoladenmousse: 'Mousse au Chocolat, Schoggimousse, Schokomousse',
    Schokoladenkuchen: 'Schoggikuchen, Schokokuchen',
    'Rahmglace Aroma':
      'Vanilleglace, Vanilleeis, Schokoladenglace, Schoggiglace, Schokoladeneis, Schokoeis',
    'Rahmglace Frucht': 'Erdbeerglace, Erdbeereis, Fruchtglace',
    'Zucker braun': 'Rohrzucker, Rohzucker, brauner Zucker',
    'Zucker weiss': 'Kristallzucker, Puderzucker, Staubzucker, Würfelzucker, Haushaltszucker',
    'Pudding Caramel': 'Caramelköpfli, Karamellpudding, Caramelpudding',
    'Konfitüre energievermindert': 'Konfitüre light',
    'Mayonnaise kalorienvermindert': 'Mayonnaise light, leichte Mayonnaise',
    'Margarine 35': 'Halbfettmargarine, Margarine light',
    Bolognaisesauce: 'Bolognese, Bolognesesauce, Hackfleischsauce',
    Tomatensauce: 'Sugo, Tomatensugo',
    Pestosauce: 'Pesto',
    Erdnussbutter: 'peanut butter',
    // Getränke
    'Colagetränk Süssstoffen': 'Cola Zero, Cola 0, Cola Light, Zero Cola, Cola ohne Zucker, Cola zuckerfrei',
    'Energy Drink Süssstoffen': 'Energy Drink Zero, Energydrink Zero, Energy Drink zuckerfrei',
    Eistee: 'Ice Tea, Icetea',
    Limonade: 'Limo, Süssgetränk',
    Orangensaft: 'O Saft, OSaft, Orangenjus',
    Milchkaffee: 'Kaffee Milch, Kafi Milch, Café Milch, Café au Lait',
    'Café crème': 'Kaffee Creme, Kafi Creme, Schümli Kaffee, Schümli Kafi, Schümlikaffee, Schümlikafi',
    'Kaffee schwarz': 'schwarzer Kaffee, Filterkaffee, Americano',
    Tee: 'Grüntee, grüner Tee, Schwarztee, schwarzer Tee, Kräutertee, Pfefferminztee, Früchtetee, Kamillentee, Verveine, Rooibos, Rooibostee, Rotbuschtee, Matetee, Mate Tee, Eisenkraut, Eisenkrauttee, Ingwertee',
    'Kakaogetränk zubereitet':
      'Schoggimilch, Schokomilch, Schokoladenmilch, heisse Schokolade, heissi Schoggi, kalte Schoggi',
    'Fruchtsaft Schorle': 'Apfelschorle, Saftschorle, Schorle',
    'Bier Lager': 'Pils, Pilsner, Lagerbier, helles Bier',
    'Bier Panache': 'Radler, Alster',
    'Bier alkoholfrei': 'alkoholfreies Bier, Bier ohne Alkohol',
    Schaumwein: 'Cüpli',
    'Wein weiss gespritzt':
      'Spritzer, Gespritzter, Gespritzte, Gspritzter, Gspritzte, weisser Spritzer, weisser Gespritzter, weisser Gspritzter, gespritzter Weisswein, Weinschorle, Weissweinschorle',
    Apfelwein: 'Cidre, saurer Most, suure Most, Suuremoscht',
    // Gerichte
    Kebab: 'Döner, Döner Kebab, Dönerkebab',
    Fondue: 'Käsefondue, Käse Fondue',
    'Croque Monsieur': 'Schinken Käse Toast, Käse Schinken Toast, Toastie',
    'Pizza Prosciutto': 'Pizza Schinken',
    'Pizza Quattro Formaggi':
      'Quattro Formaggi, 4 Formaggi, Pizza 4 Formaggi, 4 Käse Pizza, vier Käse Pizza, Pizza 4 Käse, Pizza vier Käse, Käsepizza',
    Gemüselasagne: 'Lasagne Verdure, vegetarische Lasagne, Lasagne vegetarisch',
  },
  en: {
    'Oat flakes': 'oats, oat, rolled oats, porridge oats',
    'Muesli mix crunchy': 'granola, crunchy muesli',
    Porridge: 'oatmeal, oat porridge',
    'Coffee black': 'black coffee, americano, filter coffee',
    'Milk half skimmed': 'semi skimmed milk, low fat milk, reduced fat milk',
    'Cow milk skimmed': 'skim milk, skimmed milk, fat free milk, nonfat milk',
    'Whole milk': 'full fat milk',
    'Yogurt low fat': 'fat free yogurt, nonfat yogurt',
    'Curds with at most 10': 'low fat quark, skimmed quark, fat free quark',
    'Cheese grated': 'shredded cheese',
    'Chicken egg boiled': 'boiled egg, soft boiled egg, hard boiled egg',
    'Egg white': 'egg whites',
    'Thin pancakes': 'crepe, crepes',
    'Chicken leg':
      'chicken thigh, chicken thighs, drumstick, drumsticks, chicken drumstick, chicken drumsticks',
    'Chicken breast': 'chicken fillet, chicken filet, chicken breasts',
    'Beef minced': 'beef mince, hamburger meat',
    'Beef minced lean': 'lean ground beef, lean beef mince, lean minced beef',
    'Beef prime rib': 'ribeye, rib eye, ribeye steak, rib eye steak',
    'Beef entrecôte': 'sirloin, sirloin steak, striploin',
    'Burger patty': 'meatballs, meatball, beef patty',
    Shrimp: 'king prawns',
    'Tuna in water': 'canned tuna, tuna can',
    'Salmon smoked': 'smoked salmon',
    'French fries': 'fries',
    'Pommes Chips': 'crisps, potato chips, potato crisps',
    'Mashed potatoes': 'mash',
    'Rice polished': 'white rice, basmati rice, basmati, jasmine rice',
    'Rice unpolished': 'brown rice, whole grain rice, wholegrain rice',
    'Wholewheat bread': 'whole grain bread, wholegrain bread',
    'Bread for toasting': 'toast, toast bread, sandwich bread, sliced bread',
    'Braided white bread': 'zopf',
    'Wholemeal pasta': 'whole wheat pasta, wholewheat pasta, wholegrain pasta, whole grain pasta',
    'Pasta filled': 'ravioli, tortellini',
    'Sweet corn': 'corn, sweetcorn',
    'Green pea': 'peas, pea, garden peas',
    'Sugar pea': 'snow peas, sugar snaps, mangetout',
    'Common bean': 'kidney beans, white beans, black beans, borlotti beans',
    'Green bean': 'string beans',
    'Bell pepper': 'pepper, peppers, capsicum',
    'Hazelnut-chocolate spread': 'chocolate spread, hazelnut spread',
    'Jelly babies': 'gummy bears, gummi bears, wine gums',
    Jam: 'strawberry jam, raspberry jam, apricot jam',
    Mandarin: 'clementine, clementines, tangerine, satsuma',
    'Chocolate dark': 'dark chocolate, black chocolate',
    'Cola beverage with sweetener': 'diet cola, zero cola, cola zero, cola light, sugar free cola',
    'Soft drink': 'soda, lemonade, fizzy drink',
    'Oat drink': 'oat milk',
    'Almond drink': 'almond milk',
    'Soya drink': 'soy milk, soya milk',
    'Rice drink': 'rice milk',
    'Ice Tea': 'iced tea',
    Tea: 'green tea, black tea, herbal tea, peppermint tea, fruit tea',
    'Ice cream with flavor': 'vanilla ice cream, chocolate ice cream',
    'Orange juice': 'oj',
    'Cocoa beverage': 'hot chocolate, chocolate milk',
    'Beer non-alcoholic': 'alcohol free beer',
    'Sparkling wine': 'champagne, prosecco',
    'Tomato canned': 'canned tomatoes, chopped tomatoes, peeled tomatoes',
    'Fish fingers': 'fish sticks',
    Kebab: 'doner, doner kebab',
    'Ground meat sauce': 'bolognese, bolognese sauce, meat sauce',
    'Spinach in cream sauce': 'creamed spinach',
    'Romaine lettuce': 'romaine, cos lettuce',
  },
};

/**
 * A word for many foods, German | English: the everyday ones in this order, by
 * their number in the database, then whatever else is found. Raw and cooked
 * rice stand side by side, because the choice changes the energy by three.
 */
const manyFoods: Record<string, number[]> = {
  'Ei | egg': [290, 1070, 1602, 1500, 411, 410],
  'Reis | rice': [1066, 427, 1067, 428, 1065, 419],
  'Reis unpoliert | brown rice': [1067, 428],
  'Teigwaren | pasta': [1062, 799, 1063, 800, 1064, 801],
  'Kartoffel | potato, potatoes': [1057, 813, 14259, 14258],
  'Milch | milk': [1194, 62, 59, 13399, 64],
  'Pflanzenmilch, vegane Milch | plant milk': [14114, 72, 14113, 13450],
  'Gnocchi | gnocchi': [14197],
  'Joghurt | yogurt': [52, 587, 1192, 53, 14204],
  'Quark | quark': [71, 571, 70, 13501],
  'Käse, Cheese | cheese': [530, 555, 553, 82, 532, 505, 482, 549, 567],
  'Brot | bread': [10446, 829, 821, 833, 823, 820, 1268, 830],
  'Vollkornbrot | whole wheat bread, wholemeal bread': [821, 829],
  'Schwarzbrot, dunkles Brot': [829, 830, 846, 821],
  'Brötli | bread roll, bread rolls, roll, rolls, bun, buns': [1463, 844, 842, 822, 832],
  'Weggli, Weggen': [1463, 822, 844],
  // A bread roll, and without its umlaut a cheese.
  'Mütschli, Mutschli': [844, 1193],
  'Toast, Toastbrot, Toastbrote': [827, 825, 826, 14109],
  'Brezel, Breze, Bretzel, Laugenbrezel, Brezeli | pretzel': [832, 14296],
  'Fleisch | meat': [22, 14237, 1103, 1102, 1106],
  'Hackfleisch | mince, minced meat, ground meat': [14237, 6, 1105, 7, 13297],
  'Steak | steak': [30, 13258, 639, 3, 41],
  'Filet | filet': [639, 677, 660],
  'Rindssteak, Rindersteak, Beefsteak | beef steak': [30, 13258, 639, 13262],
  Schnitzel: [14052, 13319, 1101, 713, 22],
  'Schweinsplätzli, Schweinsschnitzel, Schweineschnitzel | pork cutlet': [13270, 13319, 1101],
  'Plätzli | escalope, cutlet': [1101, 13319, 14052, 22, 713],
  'Voressen, Ragout | ragout, stew': [38, 648, 9, 15, 19, 1672],
  // The dish comes before the raw meat for it.
  'Gulasch, Rindsgulasch, Rindergulasch | goulash, beef stew': [1672, 684, 648, 38],
  Geschnetzeltes: [1104, 13318, 22, 37, 40, 13],
  'Pouletgeschnetzeltes, Hähnchengeschnetzeltes, Poulet Geschnetzeltes': [13276, 22, 1674],
  'Kalbsgeschnetzeltes, Kalb Geschnetzeltes': [13, 13325, 1676],
  'Wurst, Würste | sausage, sausages': [1081, 1082, 1080, 1091, 1083, 1090],
  'Bratwurst, Grillwurst | bratwurst': [1080, 14183, 1085, 14089],
  'Schinken | ham': [691, 692, 693],
  'Speck, Bacon | bacon': [704, 707],
  'Burger, Hamburger | burger, hamburger': [14025, 14024, 13460, 13461, 14115],
  'Fisch | fish': [194, 417, 1098, 289, 285],
  'Thon | tuna': [417, 418, 756],
  'Salat, grüner Salat | salad, lettuce, green salad': [1127, 448, 372, 459, 468],
  'Bohnen | beans': [1009, 13388, 353],
  'Sellerie | celery': [357, 1013, 366],
  'Kohl, Kraut | cabbage': [453, 364, 1028, 1022],
  'Kräuter, Küchenkräuter | herbs': [373, 374, 464, 460, 462, 461],
  'Obst, Früchte, Frucht | fruit, fruits': [1123, 378, 381, 405],
  'Beeren | berries': [1119, 385, 389, 390, 383],
  'Melone | melon': [402, 399],
  'Nüsse, Nuss, Nussmischung, Nussmix, gemischte Nüsse | nuts, nut, mixed nuts': [1170, 271, 273, 270, 275, 282],
  'Sesam, Sesamkörner, Sesamsamen | sesame, sesame seeds': [408, 280, 14107],
  'Öl, Öle | oil': [591, 600, 598],
  'Omelette, Omelett, Omlett, Omlette, Omeletten | omelette, omelet': [1500, 1502, 1501, 1522],
  'Lasagne | lasagne, lasagna': [1664, 1666],
  'Pizza, Pizzen | pizza': [1535, 1538, 1534, 1532, 1539, 1540],
  'Suppe | soup': [671, 670, 669, 664],
  'Sauce | sauce': [667, 653, 650, 652],
  'Salatsauce, Dressing, Salatdressing | dressing, salad dressing': [13503, 13502, 1201, 1200, 1612],
  'Müesli | muesli, cereal, cereals': [943, 942, 14104, 1198],
  'Griess | semolina': [423, 1510, 14248],
  'Riegel, Müesliriegel, Müeslistengel, Müeslistängel, Getreideriegel, Haferriegel | cereal bar': [13488, 13448],
  'Schokolade | chocolate': [195, 196, 197, 612],
  'Bonbon, Bonbons, Zältli, Zeltli, Täfeli | candy, candies, sweets': [952, 954, 951],
  'Kuchen | cake': [14230, 898, 916, 901, 1480],
  'Torte, Torten | gateau': [883, 916, 882, 902, 14286],
  'Wähe, Wähen, Fruchtwähe | fruit tart': [10454, 10453, 1480, 1531, 1482],
  'Eis, Glace, Gelato, Eiscreme | ice cream': [14206, 694, 13959, 13960, 893, 892],
  Chips: [12982, 12983, 932, 10450],
  'Wasser | water': [47, 522, 45, 537],
  'Mineralwasser, Mineral, Sprudel | mineral water, sparkling water': [522, 45, 537, 48, 525],
  'Kaffee, Kafi, Café | coffee': [994, 1187, 1188, 1190, 1121],
  'Kakao | cocoa': [14220, 14214, 581],
  'Cola | cola': [498, 499],
  'Energy Drink, Energydrink, Energy | energy drink, energy': [13465, 13436],
  'Bier | beer': [816, 13420, 1183],
  Stange: [816, 13420],
  Schümli: [1188, 14035, 14039],
  'Sirup | syrup': [1132, 569],
  'Milchpulver | milk powder, powdered milk': [578, 585],
  Most: [568, 513],
  'Wein | wine': [509, 510, 551],
  'Likör | liqueur': [517],
  'Schnaps, Spirituosen | spirits, liquor': [646, 644, 518, 520],
  'Saft, Fruchtsaft | juice, fruit juice': [576, 568, 1130],
};

/** Close, not the same: shown only under the line that says so. */
const closeFoods: Record<string, number[]> = {
  // Marken
  'Nutella, Nusspli': [703],
  'Philadelphia, Cantadou, Boursin': [14207, 567],
  'Coca Cola, Coci, Coke, Pepsi, Pepsi Cola, Vivi Kola, Spezi, Mezzo Mix': [498],
  'Coca Cola Zero, Coca Cola Light, Coca Cola 0, Coke Zero, Coke 0, Diet Coke, Pepsi Max, Pepsi Zero, Pepsi 0': [499],
  'Red Bull, Redbull, Monster, Monster Energy': [13465],
  'Red Bull Zero, Red Bull Light, Red Bull Sugarfree, Monster Zero, Monster Ultra': [13436],
  'Fanta, Sprite, Sinalco, Orangina, Schweppes, Pepita, Gazosa, Almdudler, Citro, Elmer Citro, Zitro': [595],
  'Tonic, Tonic Water, Bitter Lemon, Ginger Ale, Ginger Beer': [595],
  'Mate, Club Mate, El Tony, El Tony Mate': [804],
  'Ovomaltine, Ovo': [14050, 13434],
  'Caotina, Nesquik, Suchard Express': [14214, 14220],
  'Maizena, Mondamin': [426],
  'Haribo, Goldbären': [951],
  'Milka, Cailler, Lindt': [195, 196],
  Toblerone: [643],
  'Kägi, Kägi Fret, Kägifret': [14304],
  'Ragusa, Lindor, Kinder Schokolade, Kinderschokolade, Kinder Riegel, Schokobons, Kinder Schokobons': [655],
  'Rocher, Ferrero Rocher, Mon Chéri, Praline, Pralinen, Praliné, Pralinés, Truffe, Truffes': [655],
  'Osterhase, Schoggihase, Schokohase, Schoggiei, Schoggieier': [195, 196],
  'Kinder Bueno, KitKat, Kit Kat, Knoppers, Hanuta, Duplo': [14304],
  Magnum: [13960],
  Cornetto: [13959],
  'Farmer, Corny, Balisto': [13448, 13488],
  'Darvida, Blévita, Tuc': [950],
  Wasa: [918],
  Pringles: [12982],
  'Quorn, Planted': [14112],
  'All Bran, Allbran, Special K, Weetabix': [14138, 939],
  Frosties: [14144],
  Smacks: [14139],
  'Chocapic, Choco Pops, Coco Pops': [14141],
  'Rice Krispies': [14137],
  Ebly: [14192],
  // Milch, Käse, Eier
  'griechischer Joghurt, griechisches Joghurt, Joghurt griechisch, Joghurt griechische Art, greek yogurt':
    [14204, 52],
  Skyr: [71],
  Kefir: [52, 529],
  'Lassi, Mango Lassi': [1192, 52],
  Ayran: [587, 52],
  'Frozen Yogurt, Frozen Joghurt': [694, 1192],
  'fettarmer Joghurt, fettarmes Joghurt, Joghurt fettarm, Joghurt light': [587],
  'saure Sahne, Schmand': [575, 574],
  'Kochsahne, Kochrahm, Cremefine': [67],
  'Burrata, Büffelmozzarella': [82],
  // What is called after it in the database is a cheese.
  'Rohmilch, rohe Milch': [62],
  Ricotta: [506],
  'Gouda, Edamer, Cheddar, Leerdammer, Butterkäse, Manchego': [1193],
  Bergkäse: [1211, 530],
  'Halbfettkäse, Viertelfettkäse, Magerkäse, fettarmer Käse, fettreduzierter Käse, Käse light, light cheese, low fat cheese':
    [554, 622, 558],
  'Pecorino, Grana Padano': [482, 552],
  'Halloumi, Grillkäse': [549],
  'Spiegelei, fried egg': [1070, 290],
  'Overnight Oats': [1512, 1198],
  // Fleisch, Fisch
  'Chicken Nuggets, Chicken Nugget, Pouletnuggets, Nuggets': [14052, 14148],
  'Chicken Wings, Pouletflügeli, Pouletflügel, Hähnchenflügel, Wings': [24, 13310],
  'Zürcher Geschnetzeltes, Züri Geschnetzeltes': [1676, 13325],
  'Pouletcurry, Poulet Curry, Thai Curry, Thaicurry, grünes Curry, rotes Curry, gelbes Curry, Butter Chicken, Tikka Masala, Chicken Tikka Masala':
    [1674, 1675],
  'Rumpsteak, Roastbeef': [30],
  'Suure Mocke, saurer Mocken, Sauerbraten': [1075],
  'Carpaccio, Rindscarpaccio': [639],
  'Huftsteak, Rindshuft, Rindshuftsteak, Hüftsteak': [640],
  'Hirschpfeffer, Rehpfeffer, Wildpfeffer': [28],
  'Grillschnecke, Chipolata': [1080],
  Chorizo: [1091],
  'Kassler, Kasseler': [701],
  'Pulled Pork': [1077],
  Zander: [765],
  Saibling: [289],
  'Pangasius, Dorade, Wolfsbarsch, Loup de Mer, Tilapia, Rotbarsch': [211, 1098],
  Makrele: [757, 413],
  'Matjes, Matjeshering, Bismarckhering': [805],
  'Auster, Austern, Jakobsmuschel, Jakobsmuscheln': [13977],
  'Fischknusperli, Backfisch': [1168],
  // Brot, Beilagen, Gerichte
  'Dinkelbrot, Urdinkelbrot, Mehrkornbrot, Körnerbrot, Kernenbrot, Sauerteigbrot': [10446, 821],
  'Vollkornbrötli, Vollkornweggli': [821],
  Ciabatta: [845, 823],
  'Bagel, Bagels': [1463],
  'Fladenbrot, Pita, Pitabrot, Naan, Naanbrot, Naan Brot, Focaccia, Lavash': [823],
  Pumpernickel: [846, 830],
  'Schoggigipfeli, Schokocroissant, Pain au Chocolat': [913, 836],
  'Bratkartoffeln, hash browns': [858],
  'Krokette, Kroketten, Kartoffelkroketten': [10450, 858],
  'Wedges, Kartoffelecken, Country Cuts, potato wedges': [10450],
  'Wildreis, wild rice': [1067, 428],
  Bulgur: [14192, 14191],
  'Reisnudeln, Glasnudeln, rice noodles': [1063],
  'Eierreis, gebratener Reis, fried rice': [1579],
  'gebratene Nudeln, fried noodles': [1577],
  'Mac and Cheese': [1478],
  // Nothing is close to it, and what carries the word are crisps.
  'Tortilla, Tortillas, Wrap, Wraps, Tortilla Wrap, Tortilla Wraps': [],
  // What is crumbed and fried around the cheese is not in any of them.
  'Käsesticks, Mozzarellasticks, Mozzarella Sticks': [],
  // Nor to one of these.
  'Fajita, Fajitas, Burrito, Burritos, Taco, Tacos': [],
  'Berner Platte, Schlachtplatte': [],
  'Pastetli, Chügelipastete, Chügelipastetli, Königinpastetli': [],
  'Pfeffer, schwarzer Pfeffer, weisser Pfeffer, grüner Pfeffer, Pfeffer schwarz, Pfeffer weiss, Cayennepfeffer': [],
  'Meerrettich, Kren': [],
  'Peperoncini, Peperoncino, Chilischote, Chilischoten, Jalapeño, Jalapeños': [360],
  'Oregano, Majoran, Dill, Koriander, Estragon, Kerbel': [464, 373],
  Romanesco: [350],
  'Pak Choi, Pak Choy, Bok Choy': [437],
  'Shiitake, Shitake, Kräuterseitling, Kräuterseitlinge, Austernpilz, Austernpilze': [1128],
  'Limette, Limetten, Limone, Limonen': [398],
  Pomelo: [388],
  'Käsestange, Käsestangen, Käsestängeli': [928],
  Petersilienwurzel: [13443],
  Gemüsesuppe: [671],
  'Fonduemischung, Fertigfondue': [797],
  'Dürüm, Yufka': [1572],
  'Pizza Salami, Pizza Diavola': [1538, 1535],
  'Pizza 4 Jahreszeiten, 4 Jahreszeiten Pizza, Pizza Quattro Stagioni, Quattro Stagioni, Pizza Capricciosa': [1537, 1535],
  'Pancake, Pancakes': [1522, 1487],
  'Passata, passierte Tomaten, Tomatenpassata': [637],
  'Aioli, Knoblauchsauce': [771],
  Remoulade: [1684],
  Rahmsauce: [12981, 683],
  Zwiebelsauce: [650],
  Pfeffersauce: [652, 650],
  Vanillesauce: [13413],
  'Kräuterbutter, Café de Paris, Café de Paris Butter': [14297],
  'Paté, Pastete': [774, 796],
  Leberpastete: [776, 774],
  'Fruchtsalat, Früchtesalat, Obstsalat, fruit salad': [1123],
  // Nüsse, Süsses, Getränke
  'Mandelmus, almond butter': [273],
  'Cashewmus, cashew butter': [275],
  'Tahini, Tahin, Sesammus': [408],
  'Macadamia, Macadamianuss, Macadamianüsse': [279],
  'Pekannuss, Pekannüsse, pecan, pecans': [271],
  'Studentenfutter, trail mix': [1170],
  Magenbrot: [14287],
  'Birnbrot, Birnenbrot, Früchtebrot': [862],
  Dreikönigskuchen: [1272, 820],
  Schenkeli: [851, 14060],
  'Mandelgipfel, Mandelhörnchen, Mandelhörnli, Nusshörnchen, Nusshörnli': [914, 913],
  // What is called like it is another thing, and none of them comes close.
  'Mohrenkopf, Mohrenköpfe, Schokokuss, Schokoküsse, Dubler, Macaron, Macarons, Luxemburgerli, Zuckerwatte, Baumkuchen': [],
  'Stollen, Christstollen, Weihnachtsstollen, Dresdner Stollen': [],
  'Cheesecake, New York Cheesecake, Quarktorte, Quarkkuchen, Käsesahnetorte': [],
  'Milchshake, Milkshake, Erdbeershake, Vanilleshake, Schokoshake, Frappé, Bananenmilch': [],
  'Keks, Kekse, Guetzli, Güetzli, Biscuit, Biscuits, Biskuit, Plätzchen': [14074, 903, 875, 879],
  'Brownie, Brownies': [14230],
  'Apfelkuchen, apple cake, Apfelstrudel, apple strudel': [1480, 1479],
  Aprikosenkuchen: [1482, 1481],
  Zwetschgenkuchen: [1531, 1529],
  Pflaumenkuchen: [1530, 1528],
  Birnenkuchen: [1484, 1483],
  'Kirschkuchen, Kirschenkuchen': [1546, 1545],
  Rhabarberkuchen: [1548, 1547],
  'Früchtekuchen, Obstkuchen': [10454, 10453],
  'Softeis, Soft Ice, Softice': [14206],
  'Flat White': [1121, 1186],
  'Caffè Latte': [1184, 1187],
  Griesspudding: [14248, 1510, 1509],
  // The database has none, and what holds the word is something else.
  'Panna cotta, Pannacotta': [],
  'Süssstoff, Süsstoff, Süssungsmittel, Assugrin, Stevia, sweetener': [],
  'Weizenbier, Hefeweizen, Weissbier, IPA, Ale': [816],
  'Feldschlösschen, Calanda, Quöllfrisch, Appenzeller Bier, Heineken, Corona, Eichhof, Cardinal, Ittinger, Guinness': [816],
  'Grappa, Tequila, Pflümli, Träsch, Obstler, Obstbrand, Zwetschgenwasser': [644, 646],
  'Alpenbitter, Appenzeller Alpenbitter, Jägermeister, Fernet, Fernet Branca, Averna, Kräuterlikör': [1253],
  'Rosé, Roséwein, Rosé Wein, Œil de Perdrix, Oeil de Perdrix': [510, 509],
  'Merlot, Chianti, Primitivo, Pinot Noir, Blauburgunder, Rioja, Barolo, Bordeaux, Malbec, Syrah, Cabernet, Cabernet Sauvignon, Dôle, Amarone, Valpolicella, Tempranillo':
    [10477, 509],
  'Glühwein, Sangria': [10477, 509],
  'Riesling, Riesling Sylvaner, Müller Thurgau, Chardonnay, Sauvignon Blanc, Fendant, Pinot Grigio, Pinot Gris, Pinot Blanc, Chasselas, Petite Arvine, Johannisberg, Silvaner':
    [511, 510],
  'roter Spritzer, roter Gespritzter, Rotweinschorle': [10478, 10479],
  'Aperol Spritz, Campari Spritz, Spritz, Hugo, Aperol': [551],
  'Cava, Crémant, Asti, Asti Spumante, Spumante, Lambrusco, Franciacorta': [551],
  // Every bar mixes its own.
  'Pina Colada, Piña Colada, Margarita, Mojito, Caipirinha, Bowle, Sake, Gin Tonic, Cuba Libre, Moscow Mule': [],
  'Ingwershot, Ingwer Shot': [],
  'Multivitaminsaft, ACE Saft': [1130],
};

/** Which fruit it is made of changes little: «Himbeerkonfi», «Joghurt Mango». Announced like the close ones. */
const anyFlavour: Record<string, number[]> = {
  'Konfitüre, Konfi, Gonfi, Gomfi, Marmelade, jam': [696, 697],
  'Joghurt, Jogurt, Yoghurt, Yogurt': [53, 1192],
  'Eistee, Ice Tea, Icetea': [804],
  'Glace, Eis, ice cream': [694, 14206],
  'Sirup, syrup': [569, 1132],
  'Tee, tea': [803],
};

/** Two foods in one word: looked for as if «mit» stood between them. */
const twoFoods: Table = {
  'Brot, Butter': 'Butterbrot, Brot mit Butter, Ankebrot, Ankeschnitte, Butterschnitte',
  'bread, butter': 'bread butter, buttered bread',
  'Brot, Konfitüre': 'Konfibrot, Gomfibrot, Konfitürenbrot, Marmeladenbrot',
  'Brot, Honig': 'Honigbrot',
  'Brot, Käse': 'Käsebrot, Chäsbrot',
  'Brot, Salami': 'Salamibrot',
  'Brot, Räucherlachs': 'Lachsbrot, Lachsbrötli, Lachstoast',
  'Brot, Nutella': 'Nutellabrot, Nutella Brot',
  'Brot, Erdnussbutter': 'Erdnussbutterbrot, Erdnussbutter Brot',
  'Toast, peanut butter': 'peanut butter toast',
  'Schnitzel paniert, Pommes frites': 'Schnipo',
  'Fischknusperli, Pommes frites': 'Fish Chips, Fish n Chips',
  'Plätzli gebraten, Rahmsauce': 'Rahmschnitzel',
  'Plätzli gebraten, Jägersauce': 'Jägerschnitzel',
  'Entrecôte, Café de Paris': 'Entrecôte Café de Paris',
  'Kaffee, Schnaps': 'Kaffee Schuss, Kafi Schuss, Kafi Lutz, Kafi Luz, Kafi fertig, Kaffee fertig, Kaffi fertig, Schümli Pflümli',
  'Spaghetti, Bolognese': 'Spaghetti Bolognese, Spaghetti Bolo, Pasta Bolognese, Penne Bolognese',
  'Spaghetti, Pesto': 'Spaghetti Pesto, Pasta Pesto, Penne Pesto, Pasta al Pesto',
  'Bratwurst, Ketchup': 'Currywurst',
  'Spaghetti, Tomatensauce': 'Spaghetti Napoli, Pasta Napoli, Spaghetti Pomodoro, Pasta Pomodoro',
};

const set = (text: string) => new Set(list(text).map(normalize));
/** The word for all of them, beside one of its own kind: «Appenzeller Käse» and «Lachs Fisch» are one food each. */
const sorts: [all: Set<string>, sort: Set<string>][] = [
  [
    set('Käse, Cheese'),
    set(
      'Appenzeller, Emmentaler, Greyerzer, Tilsiter, Parmesan, Mozzarella, Brie, Camembert, Sbrinz, Feta, Gorgonzola, Roquefort, Tomme, Vacherin, Gouda, Edamer, Cheddar, Pecorino, Ricotta, Halloumi, Burrata, Manchego, Moine',
    ),
  ],
  [set('Brot, Bread'), set('Zopf, Butterzopf, Baguette, Ciabatta, Focaccia, Naan, Pita, Bagel')],
  [set('Fisch, Fish'), set('Lachs, Forelle, Egli, Thon, Dorsch, Zander, Hecht, Felchen, Seezunge, Scholle, Heilbutt, Salmon, Trout')],
  [set('Salat, Salad'), set('Rucola, Kopfsalat, Nüsslisalat, Eisbergsalat, Lattich, Endivie, Chicorée, Cicorino')],
  [set('Fleisch, Meat'), set('Poulet, Truthahn, Schinken, Speck, Salami, Lamm')],
];
/** Said beside a food and left out of the search: it changes nothing about what 100 g of it hold. */
const filler = set(
  'mit, und, an, in, im, aus, auf, vom, von, zu, zum, der, die, das, den, dem, ein, eine, einen, etwas, bio, frisch, frische, frischer, frisches, gross, grosser, grosse, grosses, klein, kleiner, kleine, kleines, hausgemacht, selbstgemacht, tiefgekühlt, tiefgekühlte, TK, laktosefrei, laktosefreie, gerieben, geriebene, geriebener, gemahlen, gemahlene, gemahlener, geschrotet, geschrotete, geschnitten, geschnittene, gehackt, gehackte, gehobelt, gehobelte, gewürfelt, gewürfelte, fein, feine, grob, grobe, zart, zarte, kernig, kernige, ganz, ganze, ganzer, ganzes, Teller, Schale, Stange, Stangen, Pfeffer, with, and, of, the, a, fresh, organic, large, small, homemade, frozen, grated, sliced, diced, chopped',
);
/** Left out too, but it may well change the values: the rows then stand under «Ähnlich zu». */
export const unmatched = set(
  'Migros, Coop, Lidl, Aldi, Denner, Volg, Spar, Manor, Emmi, Hirz, Danone, Nestlé, Barilla, Naturaplan, Alnatura, Rewe, Edeka, Bell, Micarna, Malbuner, Zweifel, Cristallina, Hero, Hilcona, Findus, Iglo, Kelloggs, Knorr, Thomy, Heinz, Müller, light, lite, zero, fettarm, fettarme, fettarmes, fettarmer, fettreduziert, zuckerfrei, zuckerreduziert, glutenfrei, glutenfreies, mager, roh, gekocht, gebraten, gebacken, geröstet, geräuchert, getrocknet, gesalzen, ungesalzen, geschält, paniert, gefroren, aufgetaut, rot, grün, gelb, weiss, schwarz, braun, blau, grüne, grüner, grünes, gelbe, gelber, weisse, weisser, schwarze, schwarzer, braune, brauner, raw, cooked, boiled, fried, grilled, baked, roasted, red, green, yellow, white, black, brown',
);
/** The database has only something else under these words, or beside them: whey as a drink, rice for «Sushireis», «Sauce» for «Shake». */
export const absent = set(
  'Whey, Sushi, Nigiri, Maki, Sashimi, Protein, Proteine, Proteinpulver, Shake, Shakes, Smoothie, Smoothies, Casein, Kreatin, Creatin, Creatine, Isolat, BCAA, Gainer, MyProtein, Chiefs, Mars, Ricola, Chinoise, Paella',
);
/** Behind the name of a food, and still the same food: «Lachstranche», «Apfelschnitze». */
export const cuts = set(
  'Streifen, Würfel, Würfeli, Scheibe, Scheiben, Stück, Stücke, Stückli, Tranche, Tranchen, Schnitz, Schnitze, Sticks',
);
/** Something made of it, or a cut with values of its own: «Tomatensalat», «Straussensteak». */
export const forms = set(
  'Filet, Filets, Flügeli, Flügel, Schnitzel, Plätzli, Steak, Steaks, Salat, Spiess, Spiessli, Medaillon, Medaillons, Geschnetzeltes, Carpaccio, Curry, Topf, Eintopf, Pfanne, Auflauf, Strudel, Fladen, Mus, Stock, Platte, Puffer, Laibchen, Bratling, Bratlinge',
);
/** Every word that is understood beside a food and names none. */
export const beside = [...new Set(['ohne', 'without', ...filler, ...unmatched, ...absent, ...cuts, ...forms])];
/** In front of the name of a food, and how it was made: «Räuchertofu», «Dörraprikosen». */
export const made: [string, string][] = [
  ['raucher', 'gerauchert'],
  ['dorr', 'getrocknet'],
  ['trocken', 'getrocknet'],
];

const aliases = new Map<string, string>();
for (const [target, words] of [sameFood, sameManner, english, englishManner].flatMap(Object.entries<string>))
  for (const word of list(words)) aliases.set(normalize(word), normalize(target));

/** The words of the database for the words of a name or a query. */
export const canonical = (text: string): string =>
  normalize(text)
    .split(' ')
    .map((word) => aliases.get(word) ?? word)
    .join(' ');

function targets(table: Table) {
  return new Map(
    Object.entries(table).flatMap(([target, words]) => list(words).map((word) => [canonical(word), target])),
  );
}
const translated: Record<Language, Map<string, string>> = {
  de: spoken(phrases.de, sameManner),
  en: spoken(phrases.en, englishManner),
};
function spoken(food: Table, manner: Table): Map<string, string> {
  const several = [...targets(manner)].filter(([words]) => words.includes(' '));
  return new Map([...targets(food), ...several].map(([words, target]) => [words, canonical(target)]));
}
export interface Foods {
  word: string;
  ids: string[];
}
function foods(table: Record<string, number[]>, words: (key: string) => string[]): Map<string, Foods> {
  return new Map(
    Object.entries(table).flatMap(([key, ids]) =>
      words(key).map((word) => [canonical(word), { word, ids: ids.map((id) => 'blv-' + id) }]),
    ),
  );
}
const inGerman = (key: string) => list(key.split('|')[0]!);
const inEnglish = (key: string) => list(key.split('|')[1] ?? '').filter(Boolean);
export const kinds: Record<Language, Map<string, Foods>> = {
  de: foods(manyFoods, inGerman),
  en: foods(manyFoods, inEnglish),
};
export const similar = foods(closeFoods, list);
export const flavoured = Object.entries(anyFlavour).flatMap(([key, ids]) =>
  list(key).map((word) => ({ typed: normalize(word), ids: ids.map((id) => 'blv-' + id) })),
);
/** The entry of a word, or of its singular: «Suppen», «Energydrinks». */
export function entry<T>(table: Map<string, T>, query: string): T | undefined {
  const ends = /(?:e?n|er|e?s|e)$/.exec(query)?.[0].length ?? 0;
  let found = table.get(query);
  for (let cut = 1; !found && cut <= ends && query.length - cut >= 3; cut++) found = table.get(query.slice(0, -cut));
  return found;
}
export const pairs = targets(twoFoods);

/** How many of the words from here on are one phrase of the tables: at least the word itself. */
function reach(words: string[], from: number, language: Language): number {
  let length = Math.min(4, words.length - from);
  while (length > 1 && !translated[language].has(words.slice(from, from + length).join(' '))) length--;
  return length;
}
/** A query in the words of the database, the longest phrase first. */
export function meaning(plain: string, language: Language): string {
  const words = canonical(plain).split(' ');
  const out: string[] = [];
  for (let i = 0; i < words.length; ) {
    const length = reach(words, i, language),
      phrase = words.slice(i, i + length).join(' ');
    out.push(translated[language].get(phrase) ?? phrase);
    i += length;
  }
  return out.join(' ');
}
/** The longest run of the words, not all of them, that the tables know as one food: «Cola Zero» of «Cola Zero Dose». */
export function phraseIn(words: string[], language: Language): string | undefined {
  for (let length = words.length - 1; length > 1; length--)
    for (let from = 0; from + length <= words.length; from++) {
      const run = words.slice(from, from + length).join(' ');
      if (isPhrase(run, language)) return run;
    }
  return;
}
/** The query without what changes nothing: «gemahlene Mandeln», but «gehackte Tomaten» are a food. */
export function essential(plain: string, language: Language): string {
  const words = plain.split(' '),
    same = canonical(plain).split(' ');
  const out: string[] = [];
  const said = (kind: Set<string>) => same.some((word) => kind.has(word));
  const obvious = same.map((word) => sorts.some(([all, sort]) => all.has(word) && said(sort)));
  for (let i = 0; i < words.length; ) {
    const length = reach(same, i, language);
    if (length > 1 || !(filler.has(words[i]!) || obvious[i])) out.push(...words.slice(i, i + length));
    i += length;
  }
  // What is left says something of itself: «schwarz» of a black pepper is no coffee.
  return out.some((word) => !unmatched.has(word)) ? out.join(' ') : plain;
}
/** «Salz und Pfeffer»: nothing in it that a food table counts. */
export const isFiller = (plain: string): boolean => plain.split(' ').every((word) => filler.has(word));

/** Every word this file knows, as it is written and as it is searched. */
export interface Known {
  typed: string;
  shown: string;
  means: string;
  /** Not the food itself, only something close to it. */
  close: boolean;
  /** «gegrillt» is a word of the tables and no food. */
  food: boolean;
}
export const known: Record<Language, Known[]> = { de: everyWord('de'), en: everyWord('en') };
function everyWord(language: Language): Known[] {
  const [same, manner, kind] =
    language === 'de' ? [sameFood, sameManner, inGerman] : [english, englishManner, inEnglish];
  const read = (table: Table, close = false, food = true) =>
    Object.values(table)
      .flatMap(list)
      .map((shown): Known => {
        const typed = normalize(shown);
        return { typed, shown, means: meaning(typed, language), close, food };
      });
  const keys = (table: object, words: (key: string) => string[]) => ({ all: Object.keys(table).flatMap(words).join(', ') });
  return [
    ...read(same),
    ...read(phrases[language]),
    ...read(manner, false, false),
    ...read(twoFoods, false, false),
    ...read(keys(manyFoods, kind)),
    ...read(keys(closeFoods, list), true),
  ];
}

/** Words the tables know as one food: «Kaffee mit Milch» is not taken apart. «vom Grill» is none. */
export const isPhrase = (plain: string, language: Language): boolean => {
  const text = canonical(plain);
  return (translated[language].has(text) && !aliases.has(text)) || !!entry(kinds[language], text) || !!entry(similar, text);
};
