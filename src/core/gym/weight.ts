/**
 * Weights as the user reads and types them (WP3, P4; WP4 block 3a, K7).
 *
 * Storage never changes unit: a set's load is integer **grams**, a weight
 * entry is **kilograms**. kg and lb exist here, in one formatter and one
 * parser, at the edge of the screen. Nothing in scoring or replay reads a
 * unit, so switching one moves no number anywhere but on the screen.
 *
 * - **kg** reads as before: whole numbers whole, 62.5 keeps its half, 60.25
 *   its quarter.
 * - **lb** is shown with at most **two** decimals (question 15c). What is
 *   typed in lb is converted at 1 lb = 453.59237 g and rounded to whole
 *   grams; a gram is a 450th of a pound, so every value typed with up to
 *   two decimals reads back as it was typed — 135 lb is stored as 61 235 g
 *   and reads 135, and 2.25 lb, the quarter plate, reads 2.25. (With one
 *   decimal, until block 3a, it read 2.3.)
 * - **A set remembers the unit it was typed in** (`GymSetRecord.weightUnit`,
 *   K7): the workout shows a set in that unit, so the number on the screen
 *   is the number that was typed. The unit of an exercise is the unit of
 *   its latest set; the setting is for everything that has none — an
 *   exercise without a set, the bodyweight, the work volume.
 * - **The decimal mark is the language's**: a comma in German, a point in
 *   English. Typed, either is read.
 */
export type WeightUnit = 'kg' | 'lb';

export const WEIGHT_UNITS: readonly WeightUnit[] = ['kg', 'lb'];

/** The international avoirdupois pound, exactly. */
export const GRAMS_PER_POUND = 453.59237;

const GRAMS_PER: Record<WeightUnit, number> = { kg: 1000, lb: GRAMS_PER_POUND };

/** The mark between a number's whole part and its decimals, as a language writes it. */
export type DecimalMark = '.' | ',';

/** A number as text, with at most `places` decimals and no trailing zeros. */
function plain(value: number, places: number): string {
  const rounded = Number(value.toFixed(places));
  return String(rounded === 0 ? 0 : rounded);
}

/** A stored load in grams, as text in `unit` (no unit sign). */
export function formatWeight(grams: number, unit: WeightUnit, mark: DecimalMark = '.'): string {
  const text = unit === 'lb' ? plain(grams / GRAMS_PER_POUND, 2) : plain(grams / 1000, 3);
  return mark === '.' ? text : text.replace('.', mark);
}

/**
 * Typed text in `unit`, as whole grams. A comma reads as a decimal point.
 * Text that is not a number reads as `null`, so a caller can tell an empty
 * field from a typed zero.
 */
export function parseWeight(text: string, unit: WeightUnit): number | null {
  const value = Number.parseFloat(text.trim().replace(',', '.'));
  if (!Number.isFinite(value)) return null;
  return Math.max(0, Math.round(value * GRAMS_PER[unit]));
}

/** A weight entry, stored in kilograms, as text in `unit`. */
export function formatBodyweight(kg: number, unit: WeightUnit, mark: DecimalMark = '.'): string {
  return formatWeight(Math.round(kg * 1000), unit, mark);
}

/** Typed text in `unit`, as kilograms to the gram; `null` when not a number. */
export function parseBodyweight(text: string, unit: WeightUnit): number | null {
  const grams = parseWeight(text, unit);
  return grams === null ? null : grams / 1000;
}

/** Whatever was stored before the preference existed reads as kilograms. */
export function weightUnitOf(value: unknown): WeightUnit {
  return value === 'lb' ? 'lb' : 'kg';
}
