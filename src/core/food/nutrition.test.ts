import { expect, it } from 'vitest';
import { carbsLeft, estimate, sum, remainder, reference } from './nutrition';
const food = {
  source: 'own' as const,
  id: 'a',
  version: '1',
  name: 'Test',
  base: 100,
  unit: 'g' as const,
  values: { kcal: 120, protein: 9, carbs: 11, sugar: 5 },
};
it('F1, F2, F3', () => {
  expect(carbsLeft(2400, 180, 72)).toBe(258);
  expect(sum([{ food, amount: 200 }], 'protein').value).toBe(18);
  expect(
    sum(
      [
        {
          food: {
            id: 'm',
            source: 'meal',
            name: 'Meal',
            unit: 'portion',
            version: '1',
            ingredients: [{ food, amount: 1000 }],
            yield: 4,
          },
          amount: 1.5,
        },
      ],
      'kcal',
    ).value,
  ).toBe(450);
});
it('F4, F5', () => {
  const items = Array.from({ length: 10 }, (_, i) => ({
    food: { ...food, values: { ...food.values, ...(i < 7 ? { magnesium: i === 0 ? 204 : 0 } : {}) } },
    amount: 100,
  }));
  const x = sum(items, 'magnesium');
  expect(x).toMatchObject({ total: 10, known: 7, partial: true });
  expect(x.value / reference('f').magnesium!).toBe(0.68);
  expect(sum(items, 'starch').known).toBe(0);
  expect(remainder(items, 'carbs')).toBe(60);
  expect(remainder([{ food: { ...food, values: { fat: 1, sat: 2 } }, amount: 100 }], 'fat')).toBe('conflict');
});
it('F7', () => {
  expect(estimate(35, 180, 80, 78, 'm', 1.6, 200)?.targets.kcal).toBe(2608);
  for (const age of [17, 65, NaN]) expect(estimate(age, 180, 80, 78, 'm', 1.6, 200)).toBeNull();
  expect(estimate(35, 180, 80, 45, 'm', 1.6, 400)).toBeNull();
});
