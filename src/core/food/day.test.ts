import { describe, expect, it } from 'vitest';
import type { Entry, Product, Recipe } from '../model/v5';
import { earlierMeal, foodNames, sources, splitName } from './day';

const product = (name: string, values: Product['values'], id = name): Product => ({
  id,
  name,
  source: 'BLV',
  version: '7.1',
  unit: 'g',
  base: 100,
  values,
});
let count = 0;
const row = (date: string, slot: Entry['slot'], food: Entry['food'], amount = 100, time = count): Entry => ({
  id: `entry_${String(99 - count++)}`,
  date,
  slot,
  food,
  amount,
  createdAt: `${date}T08:${String(time % 60).padStart(2, '0')}:00.000Z`,
});
const chicken = product('Poulet, Brust, ohne Haut, roh', { kcal: 104, protein: 23.3 });
const rice = product('Reis parboiled, gekocht in Salzwasser (unjodiert)', { kcal: 116, protein: 2.5 });
const milk = product('Milch (Durchschnitt)', { kcal: 65, protein: 3.4 });
const oil = product('Olivenöl', { kcal: 899, protein: 0 });
const bar = product('Proteinriegel', { kcal: 210 });

describe('a name in two parts', () => {
  it('ends the name at the first comma or bracket', () => {
    expect(splitName(chicken.name)).toEqual(['Poulet', 'Brust, ohne Haut, roh']);
    expect(splitName(rice.name)).toEqual(['Reis parboiled', 'gekocht in Salzwasser (unjodiert)']);
    expect(splitName(milk.name)).toEqual(['Milch', '(Durchschnitt)']);
  });
  it('leaves a name without a second part whole, and a decimal comma alone', () => {
    expect(splitName('Olivenöl')).toEqual(['Olivenöl', '']);
    expect(splitName('Milch 3,5 % Fett')).toEqual(['Milch 3,5 % Fett', '']);
    expect(splitName(', roh')).toEqual([', roh', '']);
  });
});

describe('what a meal holds', () => {
  it('names every food once, in the order it was entered', () => {
    const lunch = [
      row('2026-12-21', 'lunch', rice, 220, 5),
      row('2026-12-21', 'lunch', chicken, 180, 4),
      row('2026-12-21', 'lunch', product('Poulet, Flügeli, roh', {}), 90, 6),
    ];
    expect(foodNames(lunch)).toBe('Poulet, Reis parboiled');
    expect(foodNames([])).toBe('');
  });
});

describe('the same meal before', () => {
  const before = [
    row('2026-12-16', 'dinner', oil),
    row('2026-12-18', 'dinner', rice, 220, 9),
    row('2026-12-18', 'dinner', chicken, 180, 3),
    row('2026-12-20', 'lunch', milk),
  ];
  it('is the one of the latest day that has it, in its order', () => {
    expect(earlierMeal(before, 'dinner').map(({ food, amount }) => [food.id, amount])).toEqual([
      [chicken.id, 180],
      [rice.id, 220],
    ]);
    expect(earlierMeal(before, 'lunch').map((r) => r.date)).toEqual(['2026-12-20']);
  });
  it('is nothing where no day has it', () => {
    expect(earlierMeal(before, 'snacks')).toEqual([]);
  });
});

describe('what a nutrient comes from', () => {
  it('counts the same food once, the most first, and the unknown last', () => {
    const meal: Recipe = {
      id: 'm',
      name: 'Bowl',
      source: 'meal',
      version: '1',
      unit: 'portion',
      yield: 2,
      ingredients: [
        { food: rice, amount: 400 },
        { food: chicken, amount: 200 },
      ],
    };
    const day = [bar, chicken].map((food) => ({ food, amount: 100 }));
    expect(sources([...day, { food: meal, amount: 1 }], 'protein')).toEqual([
      expect.objectContaining({ name: chicken.name, value: 46.6 }),
      expect.objectContaining({ name: rice.name, value: 5 }),
      expect.objectContaining({ name: 'Proteinriegel', value: undefined }),
    ]);
  });
  it('keeps what is known of a food whose value was only written down later', () => {
    const later = { ...bar, version: '2', values: { kcal: 210, protein: 20 } };
    const bars = [
      { food: bar, amount: 100 },
      { food: later, amount: 50 },
    ];
    for (const items of [bars, [...bars].reverse()])
      expect(sources(items, 'protein')).toEqual([{ id: 'Proteinriegel', name: 'Proteinriegel', value: 10 }]);
  });
  it('leaves out what holds none of it: a known nought is no source', () => {
    expect(sources([{ food: oil, amount: 10 }], 'protein')).toEqual([]);
  });
});
