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
export function estimate(
  age: number,
  cm: number,
  kg: number,
  target: number,
  sex: string,
  pal: number,
  pace: number,
) {
  const bmi = (w: number) => w / (cm / 100) ** 2;
  if (
    ![age, cm, kg, target, pal, pace].every(Number.isFinite) ||
    !Number.isInteger(age) ||
    age < 18 ||
    age > 64 ||
    cm < 140 ||
    cm > 215 ||
    !['m', 'f'].includes(sex) ||
    ![1.4, 1.6, 1.8].includes(pal) ||
    ![0, 200, 400].includes(pace) ||
    [kg, target].some((w) => w < 45 || w > 140 || bmi(w) < 18.5 || bmi(w) >= 30) ||
    bmi(target) > 25 ||
    Math.abs(target - kg) > kg * 0.15 ||
    (target === kg) !== (pace === 0)
  )
    return null;
  const rest = 10 * kg + 6.25 * cm - 5 * age + (sex === 'm' ? 5 : -161);
  const maintenance = Math.round(rest * pal);
  const kcal = maintenance + Math.sign(target - kg) * pace;
  if (kcal < Math.max(rest, 1600) || kcal > 4000) return null;
  const fat = Math.round((kcal * 0.3) / 9),
    protein = Math.round((kcal * 0.2) / 4);
  return { maintenance, targets: { kcal, fat, protein, carbs: Math.round(carbsLeft(kcal, protein, fat)) } };
}
