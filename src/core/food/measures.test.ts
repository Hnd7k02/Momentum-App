import { describe, expect, it } from 'vitest';
import blv from './blv.json';
import type { Product } from '../model/v5';
import { choicesOf, countedIn, countText, decilitres, measuresOf, measureText, stepped } from './measures';
const rows = blv as unknown as [number, string, string, string, Product['values']][];
const food = (id: number, source: Product['source'] = 'BLV'): Product => {
  const row = rows.find((r) => r[0] === id)!;
  return { id: 'blv-' + id, name: row[1], values: row[4], base: 100, unit: 'g', source, version: '7.1' };
};
describe('everyday portions', () => {
  it('belong to a food of the database and stay in what a person eats', () => {
    let count = 0;
    for (const [id, name, , , values] of rows)
      for (const { grams } of measuresOf(food(id))) {
        count++;
        // From a pinch of salt to a whole pineapple.
        expect(grams, name).toBeGreaterThanOrEqual(0.5);
        expect(grams, name).toBeLessThanOrEqual(1000);
        // The most is a whole roast chicken or a pizza with four cheeses.
        expect(((values.kcal ?? 0) * grams) / 100, name).toBeLessThanOrEqual(1100);
      }
    expect(count).toBeGreaterThan(1000);
  });
  it('are never guessed for a brand', () => {
    expect(measuresOf(food(381, 'OFF'))).toEqual([]);
  });
  it('are written in the number they stand in', () => {
    const [banana] = measuresOf(food(381)),
      [egg] = measuresOf(food(290));
    expect(banana).toEqual({ name: 'Banane', grams: 120 });
    expect(measureText(banana!, 0.5, 'de', '0,5')).toBe('½\u00a0Banane');
    expect(measureText(egg!, 2, 'de', '2')).toBe('2\u00a0Eier');
    expect(measureText(egg!, 1, 'en', '1')).toBe('1\u00a0egg');
    expect([0.5, 1.5, 2, 2.25].map((count) => countText(count, String(count)))).toEqual(['½', '1½', '2', '2.25']);
  });
  it('fill a glass with whole decilitres, by the weight of the drink where it is known', () => {
    for (const [id, name] of rows) {
      const { Glas, dl } = Object.fromEntries(measuresOf(food(id)).map((m) => [m.name, m.grams]));
      if (Glas && dl) expect((Glas / dl) % 1, name).toBe(0);
    }
    const grams = (id: number) => Object.fromEntries(measuresOf(food(id)).map((m) => [m.name, m.grams]));
    expect(grams(62)).toEqual({ Glas: 206, dl: 103, Tasse: 150 }); // milk
    expect(grams(13399)).toEqual({ Glas: 200, dl: 100, Tasse: 150 }); // milk nobody weighed
    expect(grams(509)).toEqual({ Glas: 99, dl: 99 }); // wine
  });
  it('say of a drink what a glass holds, and of what was weighed its grams', () => {
    const milk = (amount: number) => decilitres(food(62), amount);
    expect([206, 154.5, 155, 340, 52].map(milk)).toEqual([2, 1.5, 1.5, 3.3, 0.5]);
    expect([200, 250, 30, 10].map(milk)).toEqual([null, null, null, null]);
    expect(decilitres(food(381), 120)).toBeNull();
  });
});
describe('the amounts to tap', () => {
  const amounts = (of: Product) => choicesOf(of).map((choice) => choice.amount);
  const bar = { ...food(381, 'OFF'), portion: 55 };
  it('are four at most, and none of them twice', () => {
    for (const [id, name] of rows) {
      const row = amounts(food(id));
      expect(row.length, name).toBeGreaterThanOrEqual(3);
      expect(row.length, name).toBeLessThanOrEqual(4);
      expect(new Set(row).size, name).toBe(row.length);
      for (const amount of row) expect(amount, name).toBeGreaterThan(0);
    }
  });
  it('halve what is large, double what is small, and measure a drink by the decilitre', () => {
    expect(amounts(food(381))).toEqual([60, 120, 240, 100]);
    expect(amounts(food(290))).toEqual([55, 110, 165, 100]);
    expect(amounts(food(62))).toEqual([103, 206, 309, 150]);
    expect(amounts({ ...food(1), source: 'own' })).toEqual([50, 100, 150, 200]);
    expect(amounts({ ...food(1), source: 'own', unit: 'ml' })).toEqual([100, 200, 330, 500]);
  });
  it('are the portions of its label for a product', () => {
    expect(amounts(bar)).toEqual([55, 110, 165, 100]);
    expect(amounts({ ...bar, portion: 100 })).toEqual([100, 200, 300]);
  });
});
describe('one tap on − or +', () => {
  const banana = food(381),
    [piece] = measuresOf(banana);
  it('is a piece where pieces are counted, down to half of one', () => {
    expect(countedIn(banana, 120)).toEqual(piece);
    expect(countedIn(banana, 135)).toBeNull();
    expect(stepped(banana, 120, true, piece!)).toBe(240);
    expect(stepped(banana, 60, true, piece!)).toBe(120);
    expect(stepped(banana, 120, false, piece!)).toBe(60);
    expect(stepped(banana, 60, false, piece!)).toBe(60);
  });
  it('grows with the amount in grams, and lands on round ones', () => {
    const next = (amount: number) => [false, true].map((up) => stepped(banana, amount, up, null));
    expect(next(7)).toEqual([6, 8]);
    expect(next(20)).toEqual([19, 25]);
    expect(next(50)).toEqual([45, 60]);
    expect(next(135)).toEqual([130, 140]);
    expect(next(1)).toEqual([1, 2]);
  });
  it('is half a portion where a food is kept by the portion', () => {
    const meal = { ...banana, unit: 'portion' as const, base: 1 };
    expect(stepped(meal, 1, true, null)).toBe(1.5);
    expect(stepped(meal, 0.5, false, null)).toBe(0.5);
  });
});
