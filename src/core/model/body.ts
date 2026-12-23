import { isValidDateKey } from '../dates';
/**
 * What the user said about himself so that a daily target can be worked out
 * (`settings.body`): optional as a whole and in every field, and nothing of
 * it is ever filled in for him.
 *
 * Two things are not in it. The weight is a weight entry with its day, and
 * whoever needs it reads the one in force. And no result: need and target
 * are worked out from these answers every time (`core/food/profile.ts`).
 */
export interface BodyProfile {
  /** A year and not an age, which would be wrong a year later. */
  birthYear?: number;
  heightCm?: number;
  /** For the formula, which knows these two. */
  sex?: 'm' | 'f';
  aim?: 'lose' | 'hold' | 'gain';
  /** The weight to reach, in kilograms; read only while it lies in the direction of the aim. */
  goalKg?: number;
  /** Local calendar day, independent of time zone. */
  goalDate?: string;
  /** Legacy daily adjustment in kilocalories. */
  pace?: 200 | 400;
  /** The day without sport: seated, mixed, active. */
  day?: 0 | 1 | 2;
  /** Sport: little, regular. */
  sport?: 0 | 1;
}

const within = (value: unknown, min: number, max: number) =>
  typeof value === 'number' && value >= min && value <= max;

const checks: Record<keyof BodyProfile, (value: unknown) => boolean> = {
  birthYear: (value) => within(value, 1900, 2100) && Number.isInteger(value),
  heightCm: (value) => within(value, 100, 250) && Number.isInteger(value),
  sex: (value) => value === 'm' || value === 'f',
  aim: (value) => value === 'lose' || value === 'hold' || value === 'gain',
  goalKg: (value) => within(value, 20, 400),
  goalDate: isValidDateKey,
  pace: (value) => value === 200 || value === 400,
  day: (value) => value === 0 || value === 1 || value === 2,
  sport: (value) => value === 0 || value === 1,
};

/** For a restored file and before a write: these answers, each a possible one, and nothing else. */
export function validBody(value: unknown): value is BodyProfile {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const known = new Map(Object.entries(checks));
  return Object.entries(value).every(([key, answer]) => known.get(key)?.(answer) === true);
}
