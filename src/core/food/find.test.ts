import { describe, expect, it } from 'vitest';
import blv from './blv.json';
import { portionOf } from './amount';
import { find, foodsOf, local } from './catalogue';
import { everyday, starters } from './everyday';
import { labelOf, labelsOf } from './names';
import { normalize } from './text';
import { flavoured, kinds, similar } from './words';
import type { Product, SavedFood } from '../model/v5';

const names = (query: string, library: SavedFood[] = []) =>
  find(query, 'de', library).rows.map(({ food }) => food.name);
const product = (name: string): Product => {
  const found = local('', 'de').find((food) => food.name.startsWith(name));
  if (!found) throw new Error(name);
  return found;
};
const eaten = (food: Product, last?: number): SavedFood => ({
  id: food.id,
  food,
  favorite: false,
  used: '2026-12-20T08:00:00Z',
  last,
});

describe('the tables', () => {
  it('name foods the database has', () => {
    const ids = new Set(blv.map(([id]) => `blv-${id as number}`));
    const named = [
      ...[kinds.de, kinds.en, similar].flatMap((table) => [...table.values()].flatMap((foods) => foods.ids)),
      ...flavoured.flatMap((foods) => foods.ids),
      ...everyday.keys(),
      ...Object.values(starters).flat(),
    ];
    expect(named.filter((id) => !ids.has(id))).toEqual([]);
  });
  it('never call a food both itself and only close to it', () => {
    for (const table of [kinds.de, kinds.en])
      expect([...table.keys()].filter((word) => similar.has(word))).toEqual([]);
  });
  it('give a new device eight foods for every meal', () => {
    for (const ids of Object.values(starters)) {
      expect(foodsOf(ids, 'de')).toHaveLength(8);
      expect(foodsOf(ids, 'en')).toHaveLength(8);
    }
  });
});

describe('what stands above the rows', () => {
  it('is nothing where the food itself was found under another name', () => {
    const same = ['Rüebli', 'Hähnchenbrust', 'Brokkoli', 'Marmelade', 'Sahne', 'Räuchertofu', 'Sushi Reis', 'Tomätli', 'Fischstäbli'];
    for (const query of same) {
      const { note, rows } = find(query, 'de', []);
      expect(note, query).toBeUndefined();
      expect(rows.length, query).toBeGreaterThan(0);
    }
  });
  it('says so of a close food, a corrected word and a part', () => {
    expect(find('Burrata', 'de', []).note).toEqual({ kind: 'similar', word: 'Burrata' });
    expect(find('Himbeerkonfi', 'de', []).note).toEqual({ kind: 'similar', word: 'Himbeerkonfi' });
    expect(find('Brocoli gekocht', 'de', []).note?.kind).toBe('meant');
    expect(find('Haferdrink Barista', 'de', []).note).toEqual({ kind: 'part', word: 'Haferdrink' });
    expect(find('Emmi Joghurt', 'de', []).note).toEqual({ kind: 'part', word: 'Joghurt' });
    expect(find('Blattspinat', 'de', []).note).toEqual({ kind: 'part', word: 'Spinat' });
    expect(find('Egli Filet', 'de', []).note).toEqual({ kind: 'part', word: 'Egli' });
    expect(find('Skyr Heidelbeere', 'de', []).note).toEqual({ kind: 'similar', word: 'Skyr' });
  });
  it('says so where a food only holds what was typed', () => {
    expect(names('Nougat')[0]).toBe('Milchschokolade mit Mandel-Honig-Nougat');
    expect(find('Nougat', 'de', []).note).toEqual({ kind: 'similar', word: 'Nougat' });
    const own = eaten(product('Milchschokolade mit Mandel-Honig-Nougat'));
    expect(find('Nougat', 'de', [own]).note).toBeUndefined();
    // «Hot Dog», «Vollkornreiswaffel» and «(z.B.Cognac, Brandy)» are the thing itself.
    for (const query of ['Hotdog', 'Reiswaffeln', 'Cognac']) expect(find(query, 'de', []).note, query).toBeUndefined();
  });
  it('says so of every dish that is made of a food and is not in the database', () => {
    const silent: string[] = [];
    for (const food of ['Gemüse', 'Linsen', 'Kürbis', 'Käse', 'Poulet', 'Rinds', 'Pilz', 'Spinat', 'Birnen'])
      for (const dish of ['curry', 'topf', 'strudel', 'fladen', 'torte', 'griess', 'mus', 'stock', 'öl', 'eis', 'platte', 'auflauf']) {
        const { rows, note } = find(food + dish, 'de', []);
        if (rows[0] && !note && !normalize(rows[0].food.name).includes(normalize(dish))) silent.push(`${food + dish}: ${rows[0].food.name}`);
      }
    // Before «Linsencurry» was read as written to its end, it was a plain lentil without a word.
    expect(silent).toEqual([]);
  });
  it('never offers what the word in front would find alone', () => {
    const silent: string[] = [];
    for (const how of ['gemischte', 'gefüllte', 'rote', 'grüne', 'saure', 'vegane', 'geräucherte', 'kalte', 'gebratene'])
      for (const [many, one] of [['Tomaten', 'Tomate'], ['Oliven', 'Olive'], ['Bananen', 'Banane'], ['Pilze', 'Pilz'], ['Birnen', 'Birne']] as const) {
        const { rows, note } = find(`${how} ${many}`, 'de', []);
        if (rows[0] && !note && !rows[0].food.name.startsWith(one)) silent.push(`${how} ${many}: ${rows[0].food.name}`);
      }
    // It was minced meat for «gemischte Nüsse», and a red pepper for «rote Tomaten».
    expect(silent).toEqual([]);
  });
  it('is never a correction of a word that is spelt right', () => {
    expect(find('Kartoffelsuppe', 'de', []).note).toEqual({ kind: 'part', word: 'Suppe' });
    for (const query of ['Whey', 'Protein Joghurt', 'Shake', 'Paella', 'Rivella rot', 'Vollkorn Wrap'])
      expect(find(query, 'de', [])).toMatchObject({ rows: [], groups: [], note: undefined });
  });
  it('leaves a saved food alone that is called like that', () => {
    const shake = eaten({ ...product('Banane, roh'), id: 'own-1', name: 'Whey Shake', source: 'own' });
    expect(find('whey', 'de', [shake]).rows).toEqual([shake]);
  });
});

describe('two or three foods in one query', () => {
  it('are found side by side', () => {
    for (const query of ['Zopf mit Butter', 'Poulet & Reis', 'Poulet, Reis und Broccoli', 'Poulet Reis Broccoli']) {
      const { groups } = find(query, 'de', []);
      expect(groups.length, query).toBeGreaterThan(1);
      for (const { rows } of groups) expect(rows.length).toBeGreaterThan(0);
    }
    expect(find('Butterbrot', 'de', []).groups.map(({ word }) => word)).toEqual(['Brot', 'Butter']);
  });
  it('keep an amount each', () => {
    const [bread, butter] = find('2 Scheiben Brot mit 10 g Butter', 'de', []).groups;
    expect(bread?.amount).toEqual({ value: 2, unit: 'Scheibe' });
    expect(butter?.amount).toEqual({ value: 10, unit: 'g' });
    const [scrambled, eggs] = find('Rührei aus 3 Eiern', 'de', []).groups;
    expect(scrambled?.rows[0]?.food.name).toMatch(/^Rührei, /);
    expect(eggs).toMatchObject({ word: 'Eiern', amount: { value: 3 } });
    expect(eggs?.rows[0]?.food.name).toMatch(/^Hühnerei/);
    expect(names('Saft aus Orangen')).toEqual(['Orangensaft']);
  });
  it('are all there where one is misspelt, and its heading says so', () => {
    const { groups } = find('Poulet mit Reis und Brocoli', 'de', []);
    expect(groups.map(({ rows }) => rows[0]?.food.name.split(',')[0])).toEqual(['Poulet', 'Reis poliert', 'Broccoli']);
    expect(groups[2]?.note).toEqual({ kind: 'meant', word: 'Broccoli' });
    expect(find('Spagetti Bolognese', 'de', []).groups.map(({ word }) => word)).toEqual(['Spaghetti', 'Bolognese']);
  });
  it('are one where the name holds both, and nothing where one is unknown', () => {
    expect(find('Kaffee mit Milch', 'de', []).groups).toEqual([]);
    expect(names('Rührei mit Käse')[0]).toMatch(/^Rührei mit Käse/);
    expect(find('Avocado Toast', 'de', []).groups.map(({ word }) => word)).toEqual(['avocado', 'toast']);
    expect(find('Kaffee Zucker', 'de', []).groups.map(({ word }) => word)).toEqual(['kaffee', 'zucker']);
    for (const query of ['Xylo fret', 'Poke Bowl']) expect(find(query, 'de', []).groups).toEqual([]);
  });
});

describe('an amount in the query', () => {
  const amount = (query: string) => find(query, 'de', []);
  it.each([
    ['2 Eier', 2, undefined, 'Eier'],
    ['200 g Reis', 200, 'g', 'Reis'],
    ['Haferflocken 60g', 60, 'g', 'Haferflocken'],
    ['1 EL Olivenöl', 1, 'EL', 'Olivenöl'],
    ['2 dl Milch', 200, 'ml', 'Milch'],
    ['eine halbe Avocado', 0.5, undefined, 'Avocado'],
    ['½ Banane', 0.5, undefined, 'Banane'],
    ['a slice of Brot', 1, 'Scheibe', 'Brot'],
    ['0,5 l Bier', 500, 'ml', 'Bier'],
  ])('is read from «%s»', (query, value, unit, text) => {
    expect(amount(query)).toMatchObject({ amount: { value, unit }, text });
    expect(amount(query).rows.length).toBeGreaterThan(0);
  });
  it.each(['7610029000214', 'Milch 3.5% Fett', 'Wein 12 vol%', 'Joghurt 0%'])('is none in «%s»', (query) => {
    expect(amount(query).amount).toBeUndefined();
  });
  it.each([
    ['1 1/2 dl Milch', 150, 'ml', 'Milch'],
    ['Milch 1 1/2 dl', 150, 'ml', 'Milch'],
    ['2 ½ Eier', 2.5, undefined, 'Eier'],
    ['1 halbe Avocado', 0.5, undefined, 'Avocado'],
    ['anderthalb Bananen', 1.5, undefined, 'Bananen'],
    ['2 x 100 g Reis', 200, 'g', 'Reis'],
    ['2x200g Poulet', 400, 'g', 'Poulet'],
    ['ca. 200 g Reis', 200, 'g', 'Reis'],
    ['Kartoffeln 300g gekocht', 300, 'g', 'Kartoffeln gekocht'],
    ['200gReis', 200, 'g', 'Reis'],
    ['1 Tafel Schokolade', 1, 'Tafel', 'Schokolade'],
    // A count, and not the digit of some name: no cider of 6,2 vol%, no flour of the type 400.
    ['2 Wein', 2, undefined, 'Wein'],
    ['400 Mehl', 400, undefined, 'Mehl'],
  ])('is read whole, from «%s»', (query, value, unit, text) => {
    expect(amount(query)).toMatchObject({ amount: { value, unit }, text });
    expect(amount(query).rows.length).toBeGreaterThan(0);
  });
  it.each(['20 % Quark', '85% Schokolade', '3,8% Joghurt', '100% Orangensaft', '3,5 Milch', 'Mehl 400', '7 Korn Brot'])(
    'is none where the number says what it is, in «%s»',
    (query) => {
      expect(amount(query).amount).toBeUndefined();
      expect(amount(query).rows.length).toBeGreaterThan(0);
    },
  );
  /** What «Alles zusammen» would enter, or that each is chosen by hand. */
  const booked = (query: string) => {
    const { groups, oneByOne } = amount(query);
    const parts = groups.map(({ rows, amount }) => `${rows[0]!.food.name.split(/[ ,]/)[0]} ${portionOf(rows[0]!.food, amount)?.amount}`);
    return oneByOne ? 'one by one' : parts.join(' + ');
  };
  it('is none in the name of a food of one’s own, typed as it is called', () => {
    const own = (name: string): SavedFood => ({
      id: name,
      favorite: false,
      food: { id: name, name, source: 'own', version: '1', unit: 'g', base: 100, values: { kcal: 380 } },
    });
    for (const name of ['7 Korn Brot', 'Skyr 0,2%', 'Mehl 550']) {
      const found = find(name, 'de', [own(name)]);
      expect(found.amount, name).toBeUndefined();
      expect(found.rows[0]?.food.name).toBe(name);
    }
    // With its unit it is what one had of it, the whole bar or a part.
    for (const [query, value] of [['Barebells 55g', 55], ['Barebells 30g', 30]] as const) {
      const found = find(query, 'de', [own('Barebells 55g')]);
      expect([found.amount, found.rows[0]?.food.name]).toEqual([{ value, unit: 'g' }, 'Barebells 55g']);
    }
  });
  it('goes with its own food where several stand in one line', () => {
    for (const query of ['Poulet 200g Reis 100g', '200g Poulet 100g Reis', '200 g Poulet, 100 g Reis', 'Poulet 200g und Reis 100g'])
      expect(booked(query), query).toBe('Poulet 200 + Reis 100');
    expect(booked('2 Eier 2 Scheiben Brot')).toBe('Hühnerei 110 + Brot 100');
    expect(booked('1 Apfel 2 Bananen')).toBe('Apfel 150 + Banane 240');
    expect(booked('80 g Haferflocken 2 dl Milch 1 Banane')).toBe('Haferflocken 80 + Milch 206 + Banane 120');
    // One amount belongs to the food beside it.
    expect(booked('Poulet Reis 200g')).toBe('Poulet 150 + Reis 200');
    expect(booked('200g Poulet Reis')).toBe('Poulet 200 + Reis 180');
  });
  it('counts a dish, and shares its weight among the parts', () => {
    expect(booked('2 Käsebrot')).toBe('Brot 100 + Greyerzer 40');
    expect(booked('2 Käsebrote')).toBe(booked('2 Käsebrot'));
    expect(booked('300 g Spaghetti Bolognese')).toBe('Teigwaren 171 + Bolognaisesauce 129');
    expect(booked('2 Teller Spaghetti Bolognese')).toBe('Teigwaren 400 + Bolognaisesauce 300');
    // One glass of a dish is nothing the app could share out.
    expect(booked('1 Glas Spaghetti Bolognese')).toBe('one by one');
  });
  it('enters nothing twice: what something is made of is no second food beside it', () => {
    for (const query of ['Rührei aus 3 Eiern', 'Rührei mit 3 Eiern', 'Omelette mit 2 Eiern', 'Spiegelei mit 2 Eiern', 'Porridge aus 80 g Haferflocken', 'Porridge mit 50 g Haferflocken'])
      expect(booked(query), query).toBe('one by one');
    // What is eaten with it is a second food.
    for (const query of ['Rührei mit 2 Scheiben Brot', 'Müesli mit 2 dl Milch', '2 Eier mit Speck', 'Haferflocken mit 2 dl Milch', 'Brot mit 2 Eiern'])
      expect(booked(query), query).toContain(' + ');
  });
  it('is what the plus books, in the measure it was typed in', () => {
    const egg = product('Hühnerei, ganz, roh'),
      oil = product('Olivenöl');
    expect(portionOf(egg, { value: 2 })).toMatchObject({ amount: 110, count: 2, measure: { name: 'Ei' } });
    expect(portionOf(oil, { value: 1, unit: 'EL' })).toMatchObject({ amount: 10 });
    expect(portionOf(egg, { value: 200, unit: 'g' })).toEqual({ amount: 200 });
    // Nobody knows what a can of eggs holds: the page of the food has to ask.
    expect(portionOf(egg, { value: 1, unit: 'Dose' })).toBeUndefined();
  });
  it('counts pieces, never handfuls, and is grams from a number nobody eats', () => {
    const typed = (name: string, value: number) => portionOf(product(name), { value });
    expect(typed('Erdbeere, roh', 5)).toMatchObject({ amount: 75, count: 5, measure: { name: 'Stück' } });
    expect(typed('Fischstäbchen, paniert', 5)).toMatchObject({ amount: 150 });
    expect(typed('Birchermüesli', 2)).toMatchObject({ amount: 500, measure: { name: 'Portion' } });
    expect(typed('Vorzugsbutter', 20)).toEqual({ amount: 20 });
    expect(typed('Heidelbeere, roh', 20)).toEqual({ amount: 20 });
    // Five almonds are no handful, and nothing says what one weighs.
    expect(typed('Mandel', 5)).toBeUndefined();
  });
  it('is otherwise the last one, a usual measure or 100 g', () => {
    const banana = product('Banane, roh');
    expect(portionOf(banana)).toMatchObject({ amount: 120, count: 1 });
    expect(portionOf(banana, undefined, 240)).toMatchObject({ amount: 240, count: 2 });
    expect(portionOf(banana, undefined, 85)).toEqual({ amount: 85 });
    expect(portionOf(product('Artischocke'))).toEqual({ amount: 100 });
  });
});

describe('what stands beside something', () => {
  const milkOf = (query: string, last?: number) => {
    const milk = eaten(product('Milch (Durchschnitt)'), last);
    const { rows, amount } = find(query, 'de', last ? [milk] : []).groups[1]!;
    return portionOf(rows[0]!.food, amount, rows[0]!.last)?.amount;
  };
  it('is a splash of milk in a coffee, whatever a bowl of cereal held', () => {
    expect([undefined, 206, 45].map((last) => milkOf('Tee mit Milch', last))).toEqual([30, 30, 45]);
    expect([undefined, 206].map((last) => milkOf('Müesli mit Milch', last))).toEqual([206, 206]);
    expect(milkOf('Kaffee mit 1 dl Milch', 206)).toBe(103);
  });
});

describe('the name in two lines', () => {
  const label = (name: string) => labelOf(product(name));
  it('says what it is, and quietly how it was made', () => {
    expect(label('Poulet, Brust, ohne Haut, roh')).toEqual({ title: 'Poulet, Brust', detail: 'roh, ohne Haut' });
    expect(label('Poulet, ganz, mit Haut, roh')).toEqual({ title: 'Poulet', detail: 'roh, mit Haut' });
    expect(label('Reis poliert, gekocht')).toEqual({ title: 'Reis poliert', detail: 'gekocht' });
    expect(label('Milch (Durchschnitt)')).toEqual({ title: 'Milch', detail: '' });
    expect(label('Peperoni, rot, roh')).toEqual({ title: 'Peperoni, rot', detail: 'roh' });
  });
  it('is the one everybody uses, in words everybody knows', () => {
    expect(label('Vorzugsbutter').title).toBe('Butter');
    expect(label('Käse in Salzlake (Schaf').title).toBe('Feta');
    expect(label('Energy Drink mit Koffein, Taurin und Vitaminen, gezuckert')).toEqual({ title: 'Energy Drink', detail: 'gezuckert' });
    const [quark, cheese, chicken] = foodsOf(['blv-71', 'blv-530', 'blv-13276'], 'en').map(labelOf);
    expect(quark).toEqual({ title: 'Quark', detail: 'low fat' });
    expect(cheese).toEqual({ title: 'Greyerzer', detail: 'full fat' });
    expect(chicken?.title).toBe('Chicken, breast');
    // A food saved before the misprint was known is read right as well.
    expect(labelOf({ ...product('Poulet, Brust, ohne Haut'), name: 'Chicken, brest, raw' }).title).toBe('Chicken, breast');
  });
  it('says early in a list what sets a food apart from its neighbours', () => {
    const list = (query: string) => labelsOf(find(query, 'de', []).rows.map(({ food }) => food));
    const muesli = list('Müesli');
    expect(muesli).toContainEqual({ title: 'Knuspermüeslimischung', detail: 'mit Nüssen und Samen, gezuckert' });
    expect(muesli).toContainEqual({ title: 'Müeslimischung', detail: 'gezuckert, Getreideflocken mit Früchten und Nüssen' });
    // 372 kcal as a powder, and 80 with milk.
    expect(list('Malzgetränk').map(({ detail }) => detail.split(',')[0])).toEqual(['Pulver', 'mit Milch']);
    expect(list('Apfelwähe')[0]).toEqual({ title: 'Apfelwähe', detail: 'mit Blätterteig, hausgemacht, gebacken' });
    expect(list('Sandwich Salami')[0]).toEqual({ title: 'Sandwich mit Salami', detail: 'Baguette' });
    expect(list('Eieromelette')[1]).toEqual({ title: 'Eieromeletten mit Käse', detail: '' });
    // Roasted in the oven, both of them; what differs is read first.
    expect(list('Rindsbraten').slice(0, 3).map(({ detail }) => detail)).toEqual([
      'Braten medium, im Ofen gebraten',
      'Braten rare, im Ofen gebraten',
      'Braten well done, im Ofen gebraten',
    ]);
  });
  it('is unlike every other one in the same list', () => {
    const foods = local('', 'de'),
      seen = labelsOf(foods).map(({ title, detail }) => title + '|' + detail);
    expect(seen.filter((text, i) => seen.indexOf(text) !== i)).toEqual([]);
  });
});

describe('a word that is not finished yet', () => {
  const plain = (query: string) => {
    const { rows, note } = find(query, 'de', []);
    return note ? note.kind : rows[0]?.food.name;
  };
  it('may be a way of cooking', () => {
    for (const query of ['Ei r', 'Ei ro', 'Ei roh']) expect(plain(query), query).toBe('Hühnerei, ganz, roh');
    for (const query of ['Ei gek', 'Ei geko', '2 Eier gek']) expect(plain(query), query).toBe('Hühnerei, ganz, festgekocht');
    expect(plain('Reis ge')).toMatch(/^Reis poliert, gekocht/);
    expect(plain('Ro')).toMatch(/^Ro/);
  });
  it('leaves the list as it was until one can tell what comes', () => {
    expect(plain('Reis t')).toMatch(/^Reis poliert/);
    expect(plain('Zopf m')).toBe('Butterzopf');
    expect(plain('Rindsge')).toMatch(/^Rind/);
    for (const query of ['1 Scheib', 'Handv', 'lakto']) expect(find(query, 'de', []).text, query).toBe('');
    for (const query of ['Whey', 'Bowl', 'Migros']) expect(find(query, 'de', []).text, query).toBe(query);
    // «Aromat» is no aroma with a letter more.
    expect(names('Aromat')).toEqual([]);
  });
  it('is on its way to the longer food', () => {
    expect(plain('Apfels')).toBe('Apfelsaft');
    expect(plain('Fischs')).toMatch(/^Fischstäbchen/);
    expect(plain('But')).toBe('Vorzugsbutter');
    expect(plain('Eige')).toMatch(/^Hühnereigelb/);
    expect(find('Nute', 'de', []).note).toEqual({ kind: 'similar', word: 'Nutella' });
  });
});

describe('what was eaten before', () => {
  it('goes first where it is what the word means', () => {
    for (const [query, food] of [['Milch', 'Vollmilch'], ['Brot', 'Bauernbrot'], ['Käse', 'Emmentaler'], ['Reis', 'Reis unpoliert, trocken']] as const)
      expect(names(query, [eaten(product(food))])[0], query).toMatch(new RegExp(`^${food}`));
  });
  it('never takes the place of the food itself, because its name holds the word', () => {
    const wrong = [
      ['Milch', 'Milchschokolade'],
      ['Butter', 'Toastbrot mit Butter'],
      ['Huhn', 'Hühnerei, ganz, festgekocht'],
      ['Joghurt', 'Joghurt-Butter'],
      ['Rahm', 'Joghurt mit Rahm'],
      ['Wasser', 'Thon im Wasser'],
      ['Pommes', 'Pommes Chips fettreduziert'],
    ].filter(([query, food]) => names(query!, [eaten(product(food!))])[0]!.startsWith(food!));
    expect(wrong).toEqual([]);
  });
});

it('finds a food of the database in the other language, and keeps the name it was saved under', () => {
  const carrot = eaten(product('Karotte, roh'));
  expect(find('carrot', 'en', [carrot]).rows[0]).toEqual(carrot);
  expect(names('salmon')[0]).toMatch(/^Lachs/);
  // And no «Milken», which it begins.
  expect(names('milk')[0]).toMatch(/^Milch/);
});
it('finds a fillet of a fish among all that is known of the fish', () => {
  expect(names('Lachsfilet').slice(0, 2)).toEqual([expect.stringMatching(/^Lachs, Zucht, Filet/), 'Lachs, Zucht, roh']);
  expect(names('Schweinsfilet').every((name) => name.includes('Filet'))).toBe(true);
});
it('writes the many ways to spell a word as one', () => {
  expect(normalize('Müesli')).toBe(normalize('MUESLI'));
  expect(normalize('Härdöpfel')).toBe('kartoffel');
  expect(normalize('Härdöpfu')).toBe('kartoffel');
  expect(normalize('Sosse')).toBe('sauce');
});
