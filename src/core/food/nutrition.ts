import type { Food, Ingredient, Nutrient, Values } from '../model/v5';
export type Portion = { food: Food; amount: number };
export function expand({ food, amount }: Portion): Ingredient[] {
  return food.source === 'meal'
    ? food.ingredients.map((i) => ({ ...i, amount: (i.amount * amount) / food.yield }))
    : [{ food, amount }];
}
export function sum(items: Portion[], key: Nutrient) {
  let known = 0,
    value = 0;
  const parts = items.flatMap(expand);
  for (const { food, amount } of parts) {
    const n = food.values[key];
    if (n !== undefined) {
      known++;
      value += (amount / food.base) * n;
    }
  }
  return { value, known, total: parts.length, partial: known < parts.length };
}
export function remainder(items: Portion[], key: 'fat' | 'carbs') {
  const parts = key === 'fat' ? (['sat', 'mono', 'poly'] as const) : (['starch', 'sugar'] as const);
  let value = 0;
  for (const { food, amount } of items.flatMap(expand)) {
    const all = food.values[key];
    if (all === undefined) return null;
    const rest = all - parts.reduce((n, k) => n + (food.values[k] ?? 0), 0);
    if (rest < -1e-8) return 'conflict';
    value += (Math.max(0, rest) * amount) / food.base;
  }
  return value;
}
export const carbsLeft = (kcal: number, protein: number, fat: number) => (kcal - 4 * protein - 9 * fat) / 4;
// BLV, Dietary Reference Values for Switzerland, June 2022, 25–64.
// Iron in women and zinc depend on additional data not requested.
export function reference(profile?: 'm' | 'f'): Values {
  if (!profile) return {};
  return {
    b12: 4,
    folate: 330,
    d: 15,
    calcium: 950,
    iodine: 150,
    potassium: 3500,
    selenium: 70,
    ...(profile === 'm'
      ? { a: 750, b6: 1.7, c: 110, e: 13, iron: 11, magnesium: 350 }
      : { a: 650, b6: 1.6, c: 95, e: 11, magnesium: 300 }),
  };
}
// Product limits for V8, not clinical BMI categories. Compare the unrounded
// values. Only the upper end of the current-weight interval is exclusive.
export const bmiLimits = { currentMin: 12.75, currentMax: 35.75, goalMin: 15.25, goalMax: 28.25 } as const;
const bmi = (cm: number, kg: number) => (kg * 10000) / (cm * cm);

export const manualDeficit = (cm: number, kg: number, target: number) =>
  target < kg && bmi(cm, target) < 18.5;

export function reviewEstimate(
  age: number,
  cm: number,
  kg: number,
  target: number,
  sex: string,
  pal: number,
  pace: number,
  dated = false,
) {
  if (!Number.isInteger(age) || age < 18 || age > 64) return 'checkAge' as const;
  if (!(cm >= 140 && cm <= 215)) return 'checkHeight' as const;
  if (!(kg >= 45 && kg <= 140)) return 'checkWeight' as const;
  if (!(target >= 45 && target <= 140)) return 'checkGoalWeight' as const;
  const currentBMI = bmi(cm, kg);
  const goalBMI = bmi(cm, target);
  if (currentBMI < bmiLimits.currentMin || currentBMI >= bmiLimits.currentMax) return 'checkCurrentBMI' as const;
  if (goalBMI < bmiLimits.goalMin || goalBMI > bmiLimits.goalMax) return 'checkGoalBMI' as const;
  if (Math.abs(target - kg) * 100 > kg * 15 + 1e-9) return 'checkChange' as const;
  if (sex !== 'm' && sex !== 'f') return 'checkSex' as const;
  if (![1.4, 1.6, 1.8].includes(pal)) return 'checkActivity' as const;
  if (dated ? !(pace >= 0 && pace <= (target > kg ? 500 : 1000)) : ![0, 200, 400].includes(pace)) return 'choosePace' as const;

  const rest = 10 * kg + 6.25 * cm - 5 * age + (sex === 'm' ? 5 : -161);
  const maintenance = Math.round(rest * pal);
  // Accept the entered weights but never propose a deficit or populate
  // macros when the requested reduction would lead to underweight.
  if (manualDeficit(cm, kg, target)) return { maintenance, targets: null };
  if ((target === kg) !== (pace === 0)) return 'choosePace' as const;
  const kcal = maintenance + Math.sign(target - kg) * pace;
  if (kcal < Math.max(rest, 1600) || kcal > 4000) return 'checkEnergy' as const;
  const fat = Math.round((kcal * 0.3) / 9),
    protein = Math.round((kcal * 0.2) / 4);
  return { maintenance, targets: { kcal, fat, protein, carbs: Math.round(carbsLeft(kcal, protein, fat)) } };
}

/** Only complete automatic suggestions can be used as targets. */
export function estimate(...args: Parameters<typeof reviewEstimate>) {
  const review = reviewEstimate(...args);
  return typeof review === 'string' || !review.targets ? null : review;
}
