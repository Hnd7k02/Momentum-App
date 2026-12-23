import { isValidDateKey } from '../dates';
import { MAX_FOOD_AMOUNT, slots, units, type V5Data } from '../model/v5';
import { validCode } from '../food/gtin';
type Row = Record<string, unknown>;
const obj = (x: unknown): x is Row => typeof x === 'object' && !!x && !Array.isArray(x);
const text = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0;
const time = (x: unknown) => text(x) && Number.isFinite(Date.parse(x));
const amount = (x: unknown): x is number => typeof x === 'number' && x > 0 && x <= MAX_FOOD_AMOUNT;
const amounts = (x: unknown, keys: string[]) =>
  obj(x) && Object.entries(x).every(([k, v]) => keys.includes(k) && (v === 0 || amount(v)));
function food(x: unknown, allowMeal = true): boolean {
  if (!obj(x) || !text(x.id) || !text(x.name) || !text(x.version)) return false;
  if (x.source === 'meal')
    return (
      allowMeal &&
      x.unit === 'portion' &&
      amount(x.yield) &&
      Array.isArray(x.ingredients) &&
      x.ingredients.length > 0 &&
      x.ingredients.every((i) => obj(i) && amount(i.amount) && food(i.food, false))
    );
  return (
    (x.brand === undefined || typeof x.brand === 'string') &&
    (x.code === undefined || (text(x.code) && validCode(x.code))) &&
    (x.source === 'own' || x.source === 'BLV' || (x.source === 'OFF' && text(x.code))) &&
    (x.unit === 'g' || x.unit === 'ml' || x.unit === 'portion') &&
    amount(x.base) &&
    (x.packageAmount === undefined || amount(x.packageAmount)) &&
    (x.portion === undefined || amount(x.portion)) &&
    amounts(x.values, Object.keys(units)) &&
    obj(x.values) &&
    x.values.kcal !== undefined
  );
}
export const checks: Record<keyof V5Data, (x: Row) => boolean> = {
  foods: (x) =>
    food(x.food) &&
    obj(x.food) &&
    x.food.id === x.id &&
    typeof x.favorite === 'boolean' &&
    ((x.last === undefined && x.used === undefined) || (amount(x.last) && time(x.used))),
  foodEntries: (x) =>
    isValidDateKey(x.date) &&
    slots.some((s) => x.slot === s) &&
    time(x.createdAt) &&
    amount(x.amount) &&
    food(x.food),
  foodGoals: (x) =>
    isValidDateKey(x.id) &&
    amounts(x.targets, ['kcal', 'protein', 'fat', 'carbs']) &&
    (x.profile === undefined || x.profile === 'm' || x.profile === 'f'),
  prAttempts: (x) =>
    isValidDateKey(x.date) &&
    x.sessionId === undefined &&
    x.order === undefined &&
    text(x.exerciseId) &&
    amount(x.weightGrams) &&
    Number.isInteger(x.weightGrams) &&
    (x.weightUnit === undefined || x.weightUnit === 'kg' || x.weightUnit === 'lb') &&
    typeof x.success === 'boolean' &&
    time(x.createdAt),
  prPin: (x) => x.id === 'pin' && text(x.exerciseId),
};
