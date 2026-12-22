import { describe, expect, it } from 'vitest';
import blv from './blv.json';
import type { Product } from '../model/v5';
import { measuresOf, measureText } from './measures';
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
        expect(grams, name).toBeGreaterThanOrEqual(4);
        expect(grams, name).toBeLessThanOrEqual(500);
        // The most is a whole pizza with four cheeses.
        expect(((values.kcal ?? 0) * grams) / 100, name).toBeLessThanOrEqual(1050);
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
  });
});
