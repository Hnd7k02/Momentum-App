import { addDays, diffInDays, isValidDateKey } from '../dates';
import type { BodyProfile } from '../model/body';
import { ENERGY } from './macros';
import { bmiLimits, carbsLeft, manualDeficit, reviewEstimate } from './nutrition';

/**
 * The way from what the user said about himself to a suggestion.
 *
 * The formula and its limits are `reviewEstimate`'s. What stands here says
 * them earlier: which answer is still missing, where a control has to end,
 * and what is known where no target may be proposed (`profile.test.ts` holds
 * the two against each other).
 */
export const STEPS = ['aim', 'about', 'day', 'weight'] as const;
export type Step = (typeof STEPS)[number];
export const HEIGHT = { min: 140, max: 215 } as const;
const WEIGHT = { min: 45, max: 140 } as const;
export const PACES = [200, 400] as const;
type Grams = Record<keyof typeof ENERGY, number>;

/** Where a page stops: at an answer that is missing, or at one the calculator cannot go on from. */
export interface Gap {
  at: keyof BodyProfile | 'kg';
  blocked: boolean;
}
const bmi = (cm: number, kg: number) => (kg * 10000) / (cm * cm);
const tens = (value: number) => Math.round(value / 10) * 10;

/**
 * Whether the age lies in the limits on every day of the year. Only the year
 * is known: until the birthday the user is one year younger than it says.
 */
export function ageCovered(birthYear: number, year: number, min = 18, max = 64): boolean {
  return year - birthYear - 1 >= min && year - birthYear <= max;
}
export const activityFactor = (day: number, sport: number) =>
  Math.min(1.8, Number((1.4 + (day + sport) * 0.2).toFixed(1)));

/** Whether the calculator goes on from this height and weight at all. */
export function weightCovered(cm: number, kg: number): boolean {
  const now = bmi(cm, kg);
  return kg >= WEIGHT.min && kg <= WEIGHT.max && now >= bmiLimits.currentMin && now < bmiLimits.currentMax;
}

/** From where to where a goal weight can be calculated, in tenths of a kilogram; `null` where none can. */
export function goalRange(cm: number, kg: number, aim: 'lose' | 'gain'): { min: number; max: number } | null {
  if (!weightCovered(cm, kg)) return null;
  const at = (limit: number) => (limit * cm * cm) / 10000;
  const min = Math.max(WEIGHT.min, at(bmiLimits.goalMin), aim === 'lose' ? kg * 0.85 : kg + 0.05);
  const max = Math.min(WEIGHT.max, at(bmiLimits.goalMax), aim === 'lose' ? kg - 0.05 : kg * 1.15);
  const range = { min: Math.ceil(min * 10 - 1e-7) / 10, max: Math.floor(max * 10 + 1e-7) / 10 };
  return range.min <= range.max ? range : null;
}

/** The answers without a goal weight that lies behind the user by now, or was set for another height. */
export function fitted(body: BodyProfile, kg: number | null): BodyProfile {
  const { aim, goalKg, heightCm } = body;
  if (goalKg === undefined || !heightCm || !kg || !aim || aim === 'hold') return body;
  const range = goalRange(heightCm, kg, aim);
  return range && goalKg >= range.min && goalKg <= range.max ? body : { ...body, goalKg: undefined };
}

/** What the body needs at rest (Mifflin–St Jeor); for answers that are complete. */
export function resting(body: BodyProfile, kg: number, year: number): number {
  return 10 * kg + 6.25 * body.heightCm! - 5 * (year - body.birthYear!) + (body.sex === 'm' ? 5 : -161);
}

// Approximate energy change, with conservative daily limits (NHS guidance).
export function deadline(body: BodyProfile, kg: number, today: string, keepDate = false) {
  const rest = resting(body, kg, Number(today.slice(0, 4)));
  const need = Math.round(rest * activityFactor(body.day!, body.sport!));
  const gain = body.aim === 'gain';
  const floor = Math.max(1600, Math.ceil(rest / 10) * 10);
  const limit = gain ? Math.min(500, 4000 - need) : Math.min(1000, need - floor);
  const delta = Math.abs(kg - body.goalKg!);
  const energy = Math.round(delta * 7700);
  // Whole days matter: even the fastest permissible day may already fall
  // below the calorie floor (or above the ceiling). No later day fixes that.
  const firstDay = limit > 0 ? Math.ceil(energy / limit) : 0;
  const inBounds = (rate: number) => gain ? need + rate >= floor : need - rate <= 4000;
  const earliest = firstDay > 0 && inBounds(energy / firstDay) ? addDays(today, firstDay) : null;
  const days = isValidDateKey(body.goalDate) ? diffInDays(today, body.goalDate) : 0;
  // A personal deadline can precede the estimate, but it must not turn a
  // short interval into an unsafe calorie prescription. Keep both dates
  // distinct and show the rate of the actual plan, never the unattainable one.
  const canOverride = !!earliest && days > 0 && days < firstDay;
  const overridden = keepDate && canOverride;
  const pace = overridden ? limit : days > 0 ? energy / days : 0;
  const allowed = !!earliest && !!pace && pace <= limit && inBounds(pace);
  const unchanged = allowed && tens(need + (gain ? pace : -pace)) === tens(need);
  return { earliest, pace, allowed, need, unchanged, canOverride, overridden, weekly: pace * 7 / 7700 };
}

export type Suggestion =
  | { kind: 'targets'; need: number; targets: Grams & { kcal: number }; estimatedDate?: string }
  /** The need is known, and no target is proposed. */
  | { kind: 'need'; need: number; why: 'underweight' | 'low' | 'high' | 'weight' };

/**
 * What follows from the answers, or `null` while one is missing or outside
 * what the calculator knows. The limits are checked on the exact figures;
 * what is shown and stored is rounded to ten kilocalories, because the
 * estimate is no finer than that.
 */
export function suggest(body: BodyProfile, kg: number | null, year: number, today?: string, keepDate = false): Suggestion | null {
  const { aim, birthYear, heightCm: cm, sex, day, sport } = body;
  if (!aim || !birthYear || !cm || !sex || day === undefined || sport === undefined || !kg) return null;
  if (!ageCovered(birthYear, year) || !weightCovered(cm, kg)) return null;
  const goal = aim === 'hold' ? kg : body.goalKg;
  if (!goal || (aim === 'lose' && goal >= kg) || (aim === 'gain' && goal <= kg)) return null;
  const date = today && aim !== 'hold' && !manualDeficit(cm, kg, goal) ? deadline(body, kg, today, keepDate) : null;
  if (date && !date.earliest) return { kind: 'need', need: tens(date.need), why: date.need > 4000 || (aim === 'gain' && date.need === 4000) ? 'high' : 'low' };
  if (date && !date.allowed) return null;
  const pace = date ? date.pace : aim === 'hold' || manualDeficit(cm, kg, goal) ? 0 : body.pace;
  if (pace === undefined) {
    // Nothing is chosen for the user. Where no step leads to a target there is nothing to choose.
    const tried = PACES.map((each) => suggest({ ...body, pace: each }, kg, year));
    return tried.some((each) => each?.kind === 'targets') ? null : tried[0]!;
  }
  const factor = activityFactor(day, sport);
  const review = reviewEstimate(year - birthYear, cm, kg, goal, sex, factor, pace, !!date);
  if (typeof review !== 'string') {
    const need = tens(review.maintenance);
    if (!review.targets) return { kind: 'need', need, why: 'underweight' };
    const kcal = Math.max(Math.ceil(resting(body, kg, year) / 10) * 10, tens(review.targets.kcal));
    return {
      kind: 'targets', need, targets: split(kcal),
      ...(date?.overridden && date.earliest ? { estimatedDate: date.earliest } : {}),
    };
  }
  const need = Math.round(resting(body, kg, year) * factor);
  if (review === 'checkEnergy')
    return { kind: 'need', need: tens(need), why: need + Math.sign(goal - kg) * pace > 4000 ? 'high' : 'low' };
  // Whoever keeps a weight the calculator sets no goal for still learns what he needs.
  return review === 'checkGoalBMI' && aim === 'hold' ? { kind: 'need', need: tens(need), why: 'weight' } : null;
}

/** The daily steps that lead to a target the calculator may propose. */
export function pacesFor(body: BodyProfile, kg: number, year: number) {
  return PACES.filter((pace) => suggest({ ...body, pace }, kg, year)?.kind === 'targets');
}

/** The first thing that keeps a page from being done, in the order the page asks; `null` when it is. */
export function gapOn(step: Step, body: BodyProfile, kg: number | null, year: number, today?: string, keepDate = false): Gap | null {
  const empty = (at: Gap['at']): Gap => ({ at, blocked: false });
  const blocked = (at: Gap['at']): Gap => ({ at, blocked: true });
  const { aim, birthYear, heightCm: cm, sex, day, sport, goalKg, pace } = body;
  if (step === 'aim') return aim ? null : empty('aim');
  if (step === 'about') {
    if (!sex) return empty('sex');
    // Four digits are a year; what is still being typed is not one yet.
    if (birthYear === undefined || birthYear < 1000) return empty('birthYear');
    if (!ageCovered(birthYear, year)) return blocked('birthYear');
    if (cm === undefined) return empty('heightCm');
    return cm >= HEIGHT.min && cm <= HEIGHT.max ? null : blocked('heightCm');
  }
  if (step === 'day') return day === undefined ? empty('day') : sport === undefined ? empty('sport') : null;
  if (!kg) return empty('kg');
  if (!cm || !aim) return null;
  if (!weightCovered(cm, kg)) return blocked('kg');
  if (aim === 'hold') return null;
  const range = goalRange(cm, kg, aim);
  if (!range) return blocked('aim');
  if (goalKg === undefined) return empty('goalKg');
  if (goalKg < range.min || goalKg > range.max) return blocked('goalKg');
  if (today) {
    if (manualDeficit(cm, kg, goalKg)) return null;
    const date = deadline(body, kg, today, keepDate);
    return !date.earliest || date.allowed ? null : body.goalDate ? blocked('goalDate') : empty('goalDate');
  }
  const paces: readonly (number | undefined)[] = pacesFor(body, kg, year);
  return !paces.length || paces.includes(pace) ? null : empty('pace');
}

/** The answers as they are stored: a goal weight and a step only where the aim asks for them. */
export function answered({ goalKg, goalDate, pace, ...rest }: BodyProfile): BodyProfile {
  if (rest.aim === 'hold') return rest;
  return { ...rest, ...(goalKg === undefined ? {} : { goalKg }), ...(goalDate ? { goalDate } : pace === undefined ? {} : { pace }) };
}

/** A weight that has moved far enough since a goal was set to work it out again, in kilograms. */
export function movedSince(then: number | null, now: number | null): number | null {
  const by = then === null || now === null ? 0 : Math.round((now - then) * 10) / 10;
  return Math.abs(by) >= 2 ? by : null;
}

/** 20 % protein, 30 % fat, the rest carbohydrates. */
function split(kcal: number) {
  const protein = Math.round((kcal * 0.2) / ENERGY.protein);
  const fat = Math.round((kcal * 0.3) / ENERGY.fat);
  return { kcal, protein, fat, carbs: Math.round(carbsLeft(kcal, protein, fat)) };
}

/** Grams are whole numbers: a split this close to the target is the target. */
export const CLOSE = 20;
const NAMES = ['protein', 'carbs', 'fat'] as const;
export const energyOf = (grams: Partial<Grams>) => NAMES.reduce((all, name) => all + (grams[name] ?? 0) * ENERGY[name], 0);

/**
 * The share of each of the three in whole percents. They add up to 100
 * where they make up the target, and to less where some of it is not
 * assigned yet.
 */
export function percents(grams: Partial<Grams>, kcal = 0): Grams {
  const sum = energyOf(grams);
  const whole = kcal - sum > CLOSE ? kcal : sum;
  const exact = NAMES.map((name) => (whole ? ((grams[name] ?? 0) * ENERGY[name] * 100) / whole : 0));
  const parts = exact.map(Math.floor);
  const left = Math.round(exact.reduce((all, part) => all + part, 0)) - parts.reduce((all, part) => all + part, 0);
  exact
    .map((value, i) => ({ i, rest: value - parts[i]! }))
    .sort((a, b) => b.rest - a.rest)
    .slice(0, left)
    .forEach(({ i }) => parts[i]!++);
  return { protein: parts[0]!, carbs: parts[1]!, fat: parts[2]! };
}
