import { describe, expect, it } from 'vitest';
import { find, local, searchFoods } from './catalogue';
import { alternateQuery, relevance, termsFor } from './search';
import type { Product, SavedFood } from '../model/v5';

const saved = (food: Product, favorite = true): SavedFood => ({
  id: food.id,
  food,
  favorite,
  used: '2026-03-03T12:00:00Z',
  last: 85,
});
const spinach: Product = {
  id: 'off-4099200231808',
  code: '4099200231808',
  name: 'Spinat Spätzle',
  brand: 'Good Choice',
  base: 100,
  unit: 'g',
  source: 'OFF',
  values: { kcal: 141.97 },
  version: 'test',
};
const names = (query: string) => local(query, 'de').map((food) => food.name);

describe('food relevance', () => {
  it.each(['ei', 'Eier', 'Hühnerei', 'HUEHNEREIER', 'Eggs'])('prioritises whole eggs for %s', (query) => {
    const foods = names(query);
    expect(foods.slice(0, 2)).toEqual(['Hühnerei, ganz, roh', 'Hühnerei, ganz, festgekocht']);
    expect(foods.indexOf('Eierlikör, 16.5 vol%')).toBeGreaterThan(5);
    expect(foods.join(' ')).not.toMatch(/ohne Ei|Reis parboiled/);
  });
  it('keeps specific searches and multi-word requests specific', () => {
    expect(names('Eie')[0]).toBe('Hühnerei, ganz, roh');
    expect(names('Hühnere')[0]).toBe('Hühnerei, ganz, roh');
    expect(names('Hühnereiwe')[0]).toMatch(/^Hühnereiweiss/);
    expect(names('gekochtes Ei')[0]).toBe('Hühnerei, ganz, festgekocht');
    expect(names('Eierl')[0]).toMatch(/^Eierlikör/);
    expect(names('Eierlikoer')[0]).toMatch(/^Eierlikör/);
    expect(names('Ei gekocht')[0]).toMatch(/^Hühnerei, ganz, festgekocht/);
    expect(names('Ei gekocht').join(' ')).not.toMatch(/ohne Ei/);
    expect(names('Rührei Käse')[0]).toMatch(/^Rührei mit Käse/);
    expect(names('Teigwaren ohne Ei')[0]).toMatch(/^Teigwaren ohne Ei/);
    expect(local('eggs', 'en')[0]?.name).toBe('Egg, raw');
  });
  it.each([
    ['Äpfel', 'Apfel, roh'],
    ['Bananen', 'Banane, roh'],
    ['Tomaten', 'Tomate, roh'],
    ['Möhren', 'Karotte, roh'],
    ['Hähnchenbrust', 'Poulet, Brust'],
    ['Milch', 'Milch (Durchschnitt)'],
    ['Hafer', 'Haferflocken'],
    ['Wasser', 'Trinkwasser'],
    ['Spätzle', 'Spätzli, gekocht'],
  ])('ranks basic ingredients first for %s', (query, prefix) => {
    expect(names(query)[0]?.startsWith(prefix)).toBe(true);
  });
  it('recognises compounds, brands and codes in the saved library', () => {
    const library = [saved(spinach)];
    for (const query of [
      'Spinatspätzle',
      'spinatspätzli',
      'Spinat-Spaetzle',
      'spätzle spinat',
      'Good Choice Spinatspätzle',
      '4099200231808',
    ]) {
      expect(searchFoods(query, 'de', library)[0]).toEqual(library[0]);
    }
    expect(names('Spaetzle')).toEqual(names('Spätzli'));
    // Without the saved one the database has only plain ones, and says that it is only that.
    for (const query of ['Spinatspätzle', 'Eierspätzle'])
      expect(find(query, 'de', []).note).toEqual({ kind: 'part', word: 'Spätzli' });
    expect(find('Spinatspätzle', 'de', library).note).toBeUndefined();
    expect(searchFoods('Spätzle', 'de', library).some((row) => row.id === spinach.id)).toBe(true);
  });
  it('balances exactness with personal history, keeps portions and suppresses duplicate BLV rows', () => {
    const liqueur = saved(local('Eierlikör', 'de')[0]!);
    const cooked = saved(local('Ei gekocht', 'de')[0]!, false);
    // What was eaten before goes first among equals; a liqueur is no egg, however often it was one.
    const matches = searchFoods('Eier', 'de', [liqueur, cooked]);
    expect(matches[0]).toEqual(cooked);
    expect(matches[1]?.food.name).toBe('Hühnerei, ganz, roh');
    expect(matches.findIndex((m) => m.id === liqueur.id)).toBeGreaterThan(1);
    expect(matches.filter((m) => m.id === cooked.id)).toHaveLength(1);
    expect(searchFoods('Ei', 'de', [liqueur, cooked], true)).toEqual([liqueur]);
    expect(searchFoods('Ei', 'de', [], true)).toEqual([]);
  });
  it('handles a Swiss synonym on a saved entry and breaks equal matches with favorites', () => {
    const carrot = saved(local('Karotte', 'de')[0]!);
    expect(searchFoods('Rüebli', 'de', [carrot], true)).toEqual([carrot]);
    const other = saved({ ...spinach, id: 'test', brand: 'Other' }, false);
    expect(searchFoods('Spinatspätzle', 'de', [other, saved(spinach)])[0]?.food).toBe(spinach);
  });
  it('keeps exact online products ahead of weaker matches', () => {
    const score = relevance('Eierspätzle');
    expect(score(termsFor({ ...spinach, name: 'Eierspätzle' }))).toBeGreaterThan(
      score(termsFor({ ...spinach, name: 'Kaiserspätzle' })),
    );
    expect(alternateQuery('Spinatspätzle')).toBe('Spinat Spätzle');
    expect(alternateQuery('Spinatspaetzli')).toBe('Spinat Spätzle');
    expect(alternateQuery('Spinat Spätzle')).toBe('SpinatSpätzle');
    expect(alternateQuery('Bowl')).toBeUndefined();
  });
});
