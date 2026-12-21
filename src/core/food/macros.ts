import { sum, type Portion } from './nutrition';

/** Energy in a gram, as food labels count it. */
export const ENERGY = { protein: 4, carbs: 4, fat: 9 } as const;

/**
 * What the calories are made of: the share of each macro, 0 to 1, and the
 * rest that no macro explains. A missing macro is never a zero: `known` says
 * whether all three are known for everything counted, and only then may the
 * three fill the whole. A few percent between a label's energy and its
 * macros are rounding, not a rest; more than a tenth is one (alcohol).
 */
export function macroShares(items: Portion[]) {
  const total = sum(items, 'kcal');
  const macros = { protein: sum(items, 'protein'), carbs: sum(items, 'carbs'), fat: sum(items, 'fat') };
  const known = total.value > 0 && Object.values(macros).every((m) => m.known > 0 && !m.partial);
  const energy = {
    protein: macros.protein.value * ENERGY.protein,
    carbs: macros.carbs.value * ENERGY.carbs,
    fat: macros.fat.value * ENERGY.fat,
  };
  const explained = energy.protein + energy.carbs + energy.fat;
  const whole = known && explained >= total.value * 0.9 ? explained : Math.max(explained, total.value);
  const part = (value: number) => (whole > 0 ? value / whole : 0);
  return {
    known,
    parts: { protein: part(energy.protein), carbs: part(energy.carbs), fat: part(energy.fat) },
    rest: whole > 0 ? 1 - explained / whole : 0,
  };
}
