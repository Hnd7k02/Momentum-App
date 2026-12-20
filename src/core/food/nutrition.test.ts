import { expect, it } from 'vitest';
import { carbsLeft, estimate, reviewEstimate, sum, remainder, reference } from './nutrition';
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

it('allows goals above BMI 25 and keeps the selected daily adjustment', () => {
  // At 180 cm a whole-kg step beyond 81 used to reject the entire calculation.
  expect(estimate(30, 180, 87, 82, 'm', 1.4, 200)).toEqual({
    maintenance: 2590,
    targets: { kcal: 2390, protein: 120, fat: 80, carbs: 298 },
  });
});

it('doubles each BMI interval around its midpoint and validates before rounding', () => {
  const check = (cm: number, kg: number, goal: number) => reviewEstimate(30, cm, kg, goal, 'm', 1.4, 200);
  // At the ends of the current interval the independent 15% limit still applies.
  expect(check(200, 50.999, 61)).toBe('checkCurrentBMI');
  expect(check(200, 51, 61)).toBe('checkChange');
  expect(check(160, 91.519, 72)).toBe('checkChange');
  expect(check(160, 91.52, 72)).toBe('checkCurrentBMI');
  expect(check(200, 65, 60.999)).toBe('checkGoalBMI');
  expect(check(200, 65, 61)).toMatchObject({ targets: null });
  expect(check(200, 110, 113)).toMatchObject({ targets: { kcal: 3287 } });
  expect(check(200, 110, 113.001)).toBe('checkGoalBMI');
});

it('shows maintenance only for weight loss below BMI 18.5 without creating any automatic targets', () => {
  for (const pace of [0, 200, 400]) {
    expect(reviewEstimate(30, 200, 75, 73.99, 'm', 1.4, pace)).toEqual({ maintenance: 2597, targets: null });
    expect(estimate(30, 200, 75, 73.99, 'm', 1.4, pace)).toBeNull();
  }
  expect(estimate(30, 200, 75, 74, 'm', 1.4, 200)?.targets.kcal).toBe(2397);
  expect(estimate(30, 200, 71, 73, 'm', 1.4, 200)?.targets.kcal).toBe(2741);
});

it('explains missing inputs, excessive changes, pace and energy limits separately', () => {
  const base = [30, 180, 80, 75, 'f', 1.4, 200] as const;
  for (const [index, value, reason] of [
    [0, 17.5, 'checkAge'], [1, NaN, 'checkHeight'], [2, Infinity, 'checkWeight'], [3, 0, 'checkGoalWeight'],
    [4, '', 'checkSex'], [5, 2, 'checkActivity'], [6, 0, 'choosePace'], [6, NaN, 'choosePace'],
    [3, 67.99, 'checkChange'], [3, 80, 'choosePace'],
  ] as const) {
    const args: Parameters<typeof reviewEstimate> = [...base];
    args.splice(index, 1, value);
    expect(reviewEstimate(...args)).toBe(reason);
  }
  expect(estimate(30, 180, 80, 68, 'f', 1.4, 200)).not.toBeNull();
  expect(reviewEstimate(60, 160, 55, 54, 'f', 1.4, 400)).toBe('checkEnergy');
});
