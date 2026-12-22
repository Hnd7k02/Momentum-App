import { describe, expect, it } from 'vitest';
import type { Entry, Goals, Product } from '../model/v5';
import { chartTop, countedDays, goalStretches, type FoodDay } from './days';

const food: Product = { id: 'a', name: 'A', source: 'own', version: '1', unit: 'portion', base: 1, values: { kcal: 100 } };
const rows = (day: string, amount: number): Entry[] => [{ id: day, date: day, slot: 'lunch', food, amount, createdAt: day }];
const goal = (kcal?: number): Goals => ({ id: '2026-12-01', targets: { kcal } });

describe('the days of the week’s chart', () => {
  it('a day without an entry is no zero, and today waits', () => {
    const days: FoodDay[] = [
      { day: '2026-12-19', rows: rows('2026-12-19', 20) },
      { day: '2026-12-20', rows: [] },
      { day: '2026-12-21', rows: rows('2026-12-21', 3) },
    ];
    expect(countedDays(days, '2026-12-21').map(({ day }) => day)).toEqual(['2026-12-19']);
    expect(countedDays(days, '2026-12-22').map(({ day }) => day)).toEqual(['2026-12-19', '2026-12-21']);
  });

  it('is as high as its largest day or goal, and flat without either', () => {
    expect(chartTop([{ day: 'a', rows: rows('a', 20), goal: goal(2500) }])).toBeCloseTo(2650);
    expect(chartTop([{ day: 'a', rows: rows('a', 30), goal: goal(2500) }])).toBeCloseTo(3180);
    expect(chartTop([{ day: 'a', rows: [] }])).toBe(0);
  });

  it('says a goal once for as long as it stood, and nothing where there was none', () => {
    const day = (kcal?: number): FoodDay => ({ day: 'a', rows: [], goal: kcal === undefined ? undefined : goal(kcal) });
    expect(goalStretches([day(), day(2400), day(2400), day(2600), day(), day(2600)])).toEqual([
      { from: 1, days: 2, kcal: 2400 },
      { from: 3, days: 1, kcal: 2600 },
      { from: 5, days: 1, kcal: 2600 },
    ]);
    expect(goalStretches([{ day: 'a', rows: [], goal: { id: 'a', targets: {} } }])).toEqual([]);
  });
});
