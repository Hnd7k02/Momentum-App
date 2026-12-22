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
    for (const query of ['Rüebli', 'Hähnchenbrust', 'Brokkoli', 'Marmelade', 'Sahne', 'Räuchertofu'])
      expect(find(query, 'de', []).note, query).toBeUndefined();
  });
  it('says so of a close food, a corrected word and a part', () => {
    expect(find('Burrata', 'de', []).note).toEqual({ kind: 'similar', word: 'Burrata' });
    expect(find('Himbeerkonfi', 'de', []).note).toEqual({ kind: 'similar', word: 'Himbeerkonfi' });
    expect(find('Brocoli gekocht', 'de', []).note?.kind).toBe('meant');
    expect(find('Haferdrink Barista', 'de', []).note).toEqual({ kind: 'part', word: 'Haferdrink' });
    expect(find('Emmi Joghurt', 'de', []).note).toEqual({ kind: 'part', word: 'Joghurt' });
    expect(find('Blattspinat', 'de', []).note).toEqual({ kind: 'part', word: 'Spinat' });
  });
  it('is never a correction of a word that is spelt right', () => {
    expect(find('Kartoffelsuppe', 'de', []).note).toEqual({ kind: 'part', word: 'Suppe' });
    for (const query of ['Whey', 'Protein Joghurt', 'Shake', 'Paella'])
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
  });
  it('are one where the name holds both, and nothing where one is unknown', () => {
    expect(find('Kaffee mit Milch', 'de', []).groups).toEqual([]);
    expect(names('Rührei mit Käse')[0]).toMatch(/^Rührei mit Käse/);
    for (const query of ['Kägi fret', 'Poke Bowl']) expect(find(query, 'de', []).groups).toEqual([]);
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
    ['0,5 l Bier', 500, 'ml', 'Bier'],
  ])('is read from «%s»', (query, value, unit, text) => {
    expect(amount(query)).toMatchObject({ amount: { value, unit }, text });
    expect(amount(query).rows.length).toBeGreaterThan(0);
  });
  it.each(['7610029000214', 'Milch 3.5% Fett', 'Wein 12 vol%', 'Joghurt 0%'])('is none in «%s»', (query) => {
    expect(amount(query).amount).toBeUndefined();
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
  it('is otherwise the last one, a usual measure or 100 g', () => {
    const banana = product('Banane, roh');
    expect(portionOf(banana)).toMatchObject({ amount: 120, count: 1 });
    expect(portionOf(banana, undefined, 240)).toMatchObject({ amount: 240, count: 2 });
    expect(portionOf(banana, undefined, 85)).toEqual({ amount: 85 });
    expect(portionOf(product('Artischocke'))).toEqual({ amount: 100 });
  });
});

describe('the name in two lines', () => {
  const label = (name: string) => labelOf(product(name));
  it('says what it is, and quietly how it was made', () => {
    expect(label('Poulet, Brust, ohne Haut, roh')).toEqual({ title: 'Poulet, Brust', detail: 'ohne Haut, roh' });
    expect(label('Reis poliert, gekocht')).toEqual({ title: 'Reis poliert', detail: 'gekocht in Salzwasser' });
    expect(label('Milch (Durchschnitt)')).toEqual({ title: 'Milch', detail: '' });
    expect(label('Peperoni, rot, roh')).toEqual({ title: 'Peperoni, rot', detail: 'roh' });
  });
  it('is unlike every other one in the same list', () => {
    const foods = local('', 'de'),
      seen = labelsOf(foods).map(({ title, detail }) => title + '|' + detail);
    expect(seen.filter((text, i) => seen.indexOf(text) !== i)).toEqual([]);
  });
});

it('finds a food of the database in the other language, and keeps the name it was saved under', () => {
  const carrot = eaten(product('Karotte, roh'));
  expect(find('carrot', 'en', [carrot]).rows[0]).toEqual(carrot);
  expect(names('salmon')[0]).toMatch(/^Lachs/);
});
it('writes the many ways to spell a word as one', () => {
  expect(normalize('Müesli')).toBe(normalize('MUESLI'));
  expect(normalize('Härdöpfel')).toBe('kartoffel');
  expect(normalize('Sosse')).toBe('sauce');
});
