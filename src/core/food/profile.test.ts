import { describe, expect, it } from 'vitest';
import type { BodyProfile } from '../model/body';
import { validBody } from '../model/body';
import { reviewEstimate } from './nutrition';
import {
  activityFactor,
  ageCovered,
  answered,
  energyOf,
  fitted,
  gapOn,
  goalRange,
  movedSince,
  pacesFor,
  percents,
  resting,
  STEPS,
  suggest,
} from './profile';

const YEAR = 2026;
/** The example of the plan: 78,8 kg, 183 cm, born 1996, seated with regular sport. */
const owner: BodyProfile = { aim: 'lose', birthYear: 1996, heightCm: 183, sex: 'm', day: 0, sport: 1, goalKg: 75, pace: 200 };
const kg = 78.8;

describe('a suggestion says what the formula says, in steps of ten', () => {
  it('rounds need and target to ten and splits the target 20, 50, 30', () => {
    expect(reviewEstimate(30, 183, kg, 75, 'm', 1.6, 200)).toMatchObject({ maintenance: 2859, targets: { kcal: 2659 } });
    expect(suggest(owner, kg, YEAR)).toEqual({
      kind: 'targets',
      need: 2860,
      targets: { kcal: 2660, protein: 133, carbs: 332, fat: 89 },
    });
    expect(suggest({ ...owner, aim: 'hold' }, kg, YEAR)).toMatchObject({ need: 2860, targets: { kcal: 2860 } });
    expect(suggest({ ...owner, aim: 'gain', goalKg: 82, pace: 400 }, kg, YEAR)).toMatchObject({ targets: { kcal: 3260 } });
  });

  it('proposes a target exactly where the formula does, over the whole field', () => {
    const paces = [200, 400] as const;
    let proposed = 0;
    for (const sex of ['m', 'f'] as const)
      for (let heightCm = 140; heightCm <= 215; heightCm += 15)
        for (let weight = 45; weight <= 140; weight += 5)
          for (const birthYear of [1962, 1985, 2007])
            for (const day of [0, 1, 2] as const)
              for (const by of [-9, -3, 0, 3, 9])
                for (const pace of paces) {
                  const aim = by < 0 ? 'lose' : by > 0 ? 'gain' : 'hold';
                  const body: BodyProfile = { aim, birthYear, heightCm, sex, day, sport: 1, goalKg: weight + by, pace };
                  const age = YEAR - birthYear;
                  const review = reviewEstimate(age, heightCm, weight, weight + by, sex, activityFactor(day, 1), by ? pace : 0);
                  // The one place the two differ in what they are asked: below 18,5 nothing is taken off.
                  const exact = review === 'choosePace' ? reviewEstimate(age, heightCm, weight, weight + by, sex, activityFactor(day, 1), 0) : review;
                  const mine = suggest(body, weight, YEAR);
                  const targets = typeof exact === 'string' ? null : exact.targets;
                  expect(mine?.kind === 'targets').toBe(targets !== null);
                  if (mine?.kind === 'targets' && targets) {
                    proposed++;
                    expect(Math.abs(mine.targets.kcal - targets.kcal)).toBeLessThanOrEqual(5);
                    expect(mine.targets.kcal % 10).toBe(0);
                    expect(Math.abs(energyOf(mine.targets) - mine.targets.kcal)).toBeLessThanOrEqual(5);
                  }
                }
    expect(proposed).toBeGreaterThan(300);
  });

  it('works out the need as the formula does, also where it is said without a target', () => {
    const exact = reviewEstimate(30, 183, kg, kg, 'm', 1.6, 0);
    expect(typeof exact === 'string' ? null : exact.maintenance).toBe(Math.round(resting(owner, kg, YEAR) * 1.6));
    const seated: BodyProfile = { aim: 'lose', birthYear: 1980, heightCm: 160, sex: 'f', day: 0, sport: 0, goalKg: 55, pace: 200 };
    expect(suggest(seated, 60, YEAR)).toEqual({ kind: 'need', need: 1690, why: 'low' });
    expect(suggest({ ...seated, aim: 'hold' }, 60, YEAR)).toMatchObject({ kind: 'targets', need: 1690 });
    // Tall, heavy and active: what comes on top would go beyond 4000.
    expect(suggest({ aim: 'gain', birthYear: 2000, heightCm: 205, sex: 'm', day: 2, sport: 1, goalKg: 112, pace: 400 }, 105, YEAR)).toEqual({
      kind: 'need', need: 3970, why: 'high',
    });
    // Whoever keeps a weight above the highest goal weight learns his need all the same.
    expect(suggest({ ...owner, heightCm: 180, aim: 'hold' }, 92, YEAR)).toEqual({ kind: 'need', need: 3040, why: 'weight' });
    expect(suggest({ ...owner, heightCm: 170, goalKg: 50, pace: 200 }, 55, YEAR)).toMatchObject({ kind: 'need', why: 'underweight' });
  });

  it('stays silent while an answer is missing, and never fills one in', () => {
    for (const key of Object.keys(owner) as (keyof BodyProfile)[]) {
      const rest = { ...owner };
      delete rest[key];
      expect(suggest(rest, kg, YEAR), key).toBeNull();
    }
    expect(suggest(owner, null, YEAR)).toBeNull();
    expect(suggest({ ...owner, goalKg: 82 }, kg, YEAR)).toBeNull();
    expect(suggest({ ...owner, aim: 'gain' }, kg, YEAR)).toBeNull();
  });
});

describe('what a control offers ends where the formula ends', () => {
  it('lets a goal weight through exactly within the range', () => {
    expect(goalRange(183, kg, 'lose')).toEqual({ min: 67, max: 78.7 });
    expect(goalRange(183, kg, 'gain')).toEqual({ min: 78.9, max: 90.6 });
    expect(goalRange(170, 101, 'lose')).toBeNull();
    for (const aim of ['lose', 'gain'] as const)
      for (let cm = 140; cm <= 215; cm += 5)
        for (let now = 45; now <= 140; now += 3.7) {
          const range = goalRange(cm, now, aim);
          const words = (goal: number) => reviewEstimate(30, cm, now, goal, 'm', 1.6, 200);
          const refused = ['checkGoalWeight', 'checkCurrentBMI', 'checkGoalBMI', 'checkChange'];
          const tenth = (value: number) => Math.round(value * 10) / 10;
          if (!range) {
            const next = tenth(aim === 'lose' ? Math.ceil(now * 10 - 1) / 10 : Math.floor(now * 10 + 1) / 10);
            expect(refused).toContain(words(next));
            continue;
          }
          expect(refused).not.toContain(words(range.min));
          expect(refused).not.toContain(words(range.max));
          if (aim === 'lose') expect(refused).toContain(words(tenth(range.min - 0.1)));
          else expect(refused).toContain(words(tenth(range.max + 0.1)));
        }
  });

  it('knows which daily steps are possible', () => {
    expect(pacesFor(owner, kg, YEAR)).toEqual([200, 400]);
    const small: BodyProfile = { ...owner, sex: 'f', heightCm: 165, sport: 0, goalKg: 55 };
    expect(pacesFor(small, 60, YEAR)).toEqual([200]);
    expect(pacesFor({ ...small, birthYear: 1968 }, 60, YEAR)).toEqual([]);
    // Too little at 200 more, and enough at 400 more.
    expect(pacesFor({ aim: 'gain', birthYear: 1964, heightCm: 150, sex: 'f', day: 0, sport: 0, goalKg: 48, pace: 200 }, 46, YEAR)).toEqual([400]);
  });

  it('counts an age only where it lies in the limits all year', () => {
    expect(ageCovered(2008, YEAR)).toBe(false);
    expect(ageCovered(2007, YEAR)).toBe(true);
    expect(ageCovered(1962, YEAR)).toBe(true);
    expect(ageCovered(1961, YEAR)).toBe(false);
    // The reference values for vitamins begin at 25.
    expect(ageCovered(2000, YEAR, 25)).toBe(true);
    expect(ageCovered(2001, YEAR, 25)).toBe(false);
  });

  it('has the four factors of the activity as before', () => {
    expect([[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]].map(([day, sport]) => activityFactor(day!, sport!))).toEqual([1.4, 1.6, 1.6, 1.8, 1.8, 1.8]);
  });
});

describe('a page says what it still needs', () => {
  const gaps = (body: BodyProfile, weight: number | null = kg) => STEPS.map((step) => gapOn(step, body, weight, YEAR));

  it('is done when everything is answered', () => {
    expect(gaps(owner)).toEqual([null, null, null, null]);
    expect(gaps({ ...owner, aim: 'hold' })).toEqual([null, null, null, null]);
  });

  it('names the first open answer of a page', () => {
    expect(gaps({}, null)).toEqual([
      { at: 'aim', blocked: false },
      { at: 'sex', blocked: false },
      { at: 'day', blocked: false },
      { at: 'kg', blocked: false },
    ]);
    const at = (step: (typeof STEPS)[number], body: BodyProfile, weight: number | null = kg) => gapOn(step, body, weight, YEAR);
    expect(at('about', { sex: 'm' })).toEqual({ at: 'birthYear', blocked: false });
    expect(at('about', { sex: 'm', birthYear: 2010 })).toEqual({ at: 'birthYear', blocked: true });
    expect(at('about', { sex: 'm', birthYear: 1996 })).toEqual({ at: 'heightCm', blocked: false });
    expect(at('about', { sex: 'm', birthYear: 1996, heightCm: 18 })).toEqual({ at: 'heightCm', blocked: true });
    expect(at('day', { day: 0 })).toEqual({ at: 'sport', blocked: false });
    const { goalKg: _goal, pace: _pace, ...open } = owner;
    expect(at('weight', open)).toEqual({ at: 'goalKg', blocked: false });
    expect(at('weight', { ...open, goalKg: 60 })).toEqual({ at: 'goalKg', blocked: true });
    expect(at('weight', { ...open, goalKg: 75 })).toEqual({ at: 'pace', blocked: false });
    expect(at('weight', owner, 150)).toEqual({ at: 'kg', blocked: true });
    expect(at('weight', { ...owner, heightCm: 170 }, 101)).toEqual({ at: 'aim', blocked: true });
  });

  it('says nothing against a year that is still being typed', () => {
    for (const birthYear of [1, 19, 199]) expect(gapOn('about', { ...owner, birthYear }, kg, YEAR)).toEqual({ at: 'birthYear', blocked: false });
  });

  it('forgets a goal weight the user has reached or that belongs to another height, and no other answer', () => {
    expect(fitted(owner, kg)).toBe(owner);
    expect(fitted(owner, 74.6)).toEqual({ ...owner, goalKg: undefined });
    expect(fitted({ ...owner, heightCm: 160 }, kg)).toEqual({ ...owner, heightCm: 160, goalKg: undefined });
    expect(fitted({ ...owner, aim: 'hold' }, 74.6).goalKg).toBe(75);
    expect(fitted(owner, null)).toBe(owner);
  });

  it('asks for a step again when the one chosen is no longer possible, and for none where none is', () => {
    const small: BodyProfile = { ...owner, sex: 'f', heightCm: 165, sport: 0, goalKg: 55, pace: 400 };
    expect(gapOn('weight', small, 60, YEAR)).toEqual({ at: 'pace', blocked: false });
    const { pace: _pace, ...open } = { ...small, birthYear: 1968 };
    expect(gapOn('weight', open, 60, YEAR)).toBeNull();
    expect(suggest(open, 60, YEAR)).toMatchObject({ kind: 'need', why: 'low' });
  });

  it('is done exactly when there is something to show', () => {
    for (const weight of [44, 52, 60, 78.8, 92, 101, 139, 141])
      for (const heightCm of [139, 150, 165, 183, 215, 216])
        for (const aim of ['lose', 'hold', 'gain'] as const)
          for (const goalKg of [undefined, 50, 58, 75, 88, 96])
            for (const pace of [undefined, 200, 400] as const) {
              const body: BodyProfile = { ...owner, sex: 'f', sport: 0, aim, heightCm };
              delete body.goalKg;
              delete body.pace;
              if (goalKg) body.goalKg = goalKg;
              if (pace) body.pace = pace;
              const done = gaps(body, weight).every((gap) => gap === null);
              const shown = suggest(body, weight, YEAR);
              // A step that is not possible still shows its reason, but the page asks for the other one.
              if (done) expect(shown, JSON.stringify({ ...body, weight })).not.toBeNull();
              else expect(shown?.kind, JSON.stringify({ ...body, weight })).not.toBe('targets');
            }
  });
});

it('stores a goal weight and a step only where the aim asks for them', () => {
  expect(answered(owner)).toEqual(owner);
  const held = answered({ ...owner, aim: 'hold' });
  expect(held).not.toHaveProperty('goalKg');
  expect(held).not.toHaveProperty('pace');
  expect(validBody(answered({ ...owner, goalKg: undefined, pace: undefined } as unknown as BodyProfile))).toBe(true);
});

it('says when the weight has moved by two kilograms since the goal', () => {
  expect(movedSince(78.8, 76.4)).toBe(-2.4);
  expect(movedSince(78.8, 80.8)).toBe(2);
  expect(movedSince(78.8, 77)).toBeNull();
  expect(movedSince(null, 77)).toBeNull();
  expect(movedSince(78.8, null)).toBeNull();
});

it('gives whole percents that add up, and leaves the part that is not assigned open', () => {
  expect(percents({ protein: 133, carbs: 332, fat: 89 })).toEqual({ protein: 20, carbs: 50, fat: 30 });
  expect(percents({ protein: 160, carbs: 270, fat: 75 }, 2400)).toEqual({ protein: 27, carbs: 45, fat: 28 });
  const thirds = percents({ protein: 9, carbs: 9, fat: 4 });
  expect(thirds.protein + thirds.carbs + thirds.fat).toBe(100);
  // 640 of 2400 kcal: 27 %, and the rest of the bar stays empty.
  expect(percents({ protein: 160 }, 2400)).toEqual({ protein: 27, carbs: 0, fat: 0 });
  expect(percents({}, 2400)).toEqual({ protein: 0, carbs: 0, fat: 0 });
});

import { addDays } from '../dates';
import { deadline } from './profile';

describe('V10 dates', () => {
  const today = '2026-01-01';
  it.each([[147,199],[70,418],[56,523]])('estimates the daily difference over %i days', (days, expected) => {
    const body = {...owner, goalDate:addDays(today,days)};
    expect(Math.round(deadline(body,kg,today).pace)).toBe(expected);
    expect(suggest(body,kg,YEAR,today)?.kind).toBe('targets');
    expect(answered(body)).not.toHaveProperty('pace');
  });
  it.each(['lose','gain'] as const)('offers the first safe date to %s', aim => {
    const body = {...owner,aim,goalKg:aim==='gain'?82:75};
    const goalDate = deadline(body,kg,today).earliest!;
    expect(suggest({...body,goalDate},kg,YEAR,today)?.kind).toBe('targets');
    for(const d of [today,addDays(today,-1),addDays(goalDate,-1)]) {
      expect(suggest({...body,goalDate:d},kg,YEAR,today)).toBeNull();
      expect(gapOn('weight',{...body,goalDate:d},kg,YEAR,today)?.blocked).toBe(true);
    }
  });
  it.each(['lose', 'gain'] as const)('respects an expressly kept future date to %s and limits the suggested rate', (aim) => {
    const goalDate = addDays(today, 3);
    const body = { ...owner, aim, goalKg: aim === 'gain' ? 82 : 75, goalDate };
    const initial = deadline(body, kg, today);
    expect(initial).toMatchObject({ canOverride: true, overridden: false, allowed: false });
    expect(suggest(body, kg, YEAR, today)).toBeNull();
    const kept = deadline(body, kg, today, true);
    const limit = aim === 'gain' ? 500 : 1000;
    expect(kept).toMatchObject({ overridden: true, allowed: true, pace: limit, earliest: initial.earliest });
    expect(kept.weekly).toBeCloseTo(limit * 7 / 7700);
    expect(gapOn('weight', body, kg, YEAR, today, true)).toBeNull();
    expect(suggest(body, kg, YEAR, today, true)).toMatchObject({
      kind: 'targets', estimatedDate: initial.earliest, targets: { kcal: aim === 'gain' ? 3360 : 1860 },
    });
    expect(answered(body).goalDate).toBe(goalDate);
    expect(validBody(answered(body))).toBe(true);
    const regular = { ...body, goalDate: initial.earliest! };
    expect(suggest(regular, kg, YEAR, today, true)).toEqual(suggest(regular, kg, YEAR, today));
    expect(deadline(regular, kg, today, true).canOverride).toBe(false);
  });
  it('never overrides a missing, invalid, expired or same-day deadline', () => {
    for (const goalDate of ['', today, addDays(today, -1), '2026-02-30', 'not a day']) {
      const body = { ...owner, goalDate };
      expect(deadline(body, kg, today, true)).toMatchObject({ canOverride: false, overridden: false, allowed: false });
      expect(suggest(body, kg, YEAR, today, true)).toBeNull();
      expect(gapOn('weight', body, kg, YEAR, today, true)?.at).toBe('goalDate');
    }
  });
  it('preserves the calorie floor, rest, ceiling and underweight rule even with an earlier date', () => {
    const date = addDays(today, 1);
    const small = { ...owner, sex: 'f' as const, heightCm: 165, sport: 0 as const, goalKg: 55, goalDate: date };
    expect(suggest(small, 60, YEAR, today, true)).toMatchObject({ kind: 'targets', targets: { kcal: 1600 } });
    const lowActivity = { ...owner, sport: 0 as const, goalDate: date };
    expect(suggest(lowActivity, kg, YEAR, today, true)).toMatchObject({ kind: 'targets', targets: { kcal: 1790 } });
    const high = { ...owner, heightCm: 200, aim: 'gain' as const, day: 2 as const, goalKg: 106, goalDate: date };
    expect(suggest(high, 100, YEAR, today, true)).toMatchObject({ kind: 'targets', targets: { kcal: 4000 } });
    expect(suggest({ ...small, goalKg: 49 }, 55, YEAR, today, true)).toMatchObject({ kind: 'need', why: 'underweight' });
    expect(suggest({ ...owner, goalKg: 64, goalDate: date }, kg, YEAR, today, true)).toBeNull();
  });
  it('never links to a day that would itself be rejected by the energy floor', () => {
    const body: BodyProfile = { aim: 'gain', goalKg: 45.1, heightCm: 140, birthYear: YEAR - 64, sex: 'f', day: 0, sport: 0 };
    expect(deadline(body, 45, today).earliest).toBeNull();
    expect(gapOn('weight', body, 45, YEAR, today)).toBeNull();
    expect(suggest(body, 45, YEAR, today)).toMatchObject({ kind: 'need', why: 'low' });
  });
  it('identifies tiny changes that round to maintenance', () => {
    expect(deadline({ ...owner, goalKg: 78.7, goalDate: addDays(today, 1000) }, kg, today).unchanged).toBe(true);
  });
  it('keeps legacy answers and rejects invalid calendar days', () => {
    expect(validBody(owner)).toBe(true);
    expect(validBody({...owner,pace:400})).toBe(true);
    expect(validBody({...owner,goalDate:'2026-02-29'})).toBe(false);
    expect(validBody(answered({...owner,goalDate:'2028-02-29'}))).toBe(true);
    expect(gapOn('weight',owner,kg,YEAR,today)?.at).toBe('goalDate');
  });
});
