import { describe, expect, it } from 'vitest';
import { againstLast, dayRecord, setMarks, stepBetween, type MarkSet } from './marks';

/**
 * What a set says beside itself (contract §10, question 34): a record by
 * K1, or better than the set at its place last time — and what an exercise
 * says against last time when its workout ends.
 */

const DIVISOR = 30;
let next = 0;

/** An external set: the typed load is the load. */
const set = (kg: number, reps: number, extra: Partial<MarkSet> = {}): MarkSet => {
  next += 1;
  const id = extra.id ?? `set_${next}`;
  const grams = Math.round(kg * 1000);
  const warmUp = extra.warmUp === true;
  return {
    id,
    scored: { id, reps, weightGrams: grams, order: next, ...(warmUp ? { warmUp: true as const } : {}) },
    grams,
    reps,
    assisted: false,
    warmUp,
    ...extra,
  };
};

/** A hold. */
const hold = (seconds: number): MarkSet => {
  next += 1;
  const id = `hold_${next}`;
  return { id, scored: { id, reps: 0, weightGrams: 0, seconds, order: next }, grams: 0, reps: 0, seconds, assisted: false, warmUp: false };
};

/** A bodyweight set: the body with what was added. */
const body = (bodyKg: number, addedKg: number, reps: number): MarkSet => {
  next += 1;
  const id = `body_${next}`;
  return {
    id,
    scored: { id, reps, weightGrams: Math.round((bodyKg + addedKg) * 1000), order: next },
    grams: Math.round(addedKg * 1000),
    reps,
    assisted: false,
    warmUp: false,
  };
};

/** An assisted set: the body less the machine's help. */
const assisted = (bodyKg: number, helpKg: number, reps: number): MarkSet => {
  next += 1;
  const id = `assisted_${next}`;
  return {
    id,
    scored: { id, reps, weightGrams: Math.round((bodyKg - helpKg) * 1000), order: next },
    grams: Math.round(helpKg * 1000),
    reps,
    assisted: true,
    warmUp: false,
  };
};

const marksOf = (today: MarkSet[], standing: MarkSet | null, last: MarkSet[] = []) =>
  setMarks({ today, standing, last, repsDivisor: DIVISOR });

describe('a record (K1)', () => {
  it('is a set that beats the best set so far: one repetition more at the same load is «Rekord +1»', () => {
    const best = set(80, 8);
    const now = set(80, 9);
    expect(marksOf([now], best).get(now.id)).toEqual({ kind: 'record', by: { what: 'reps', reps: 1 } });
  });

  it('says the load where the load is more, whatever the repetitions', () => {
    const best = set(80, 8);
    const now = set(82.5, 8);
    expect(marksOf([now], best).get(now.id)).toEqual({ kind: 'record', by: { what: 'load', grams: 2500 } });
    const fewer = set(90, 6);
    expect(marksOf([fewer], best).get(fewer.id)).toEqual({ kind: 'record', by: { what: 'load', grams: 10000 } });
  });

  it('is «Rekord» and no more where it is neither: less load and many more repetitions', () => {
    const best = set(80, 8);
    const now = set(70, 15);
    expect(marksOf([now], best).get(now.id)).toEqual({ kind: 'record', by: null });
  });

  it('is not a set that only matches the best one', () => {
    const best = set(80, 8);
    const now = set(80, 8);
    expect(marksOf([now], best).has(now.id)).toBe(false);
  });

  it('is none on the first day of an exercise: the day sets the mark (A7)', () => {
    const first = set(60, 8);
    const second = set(70, 8);
    expect(marksOf([first, second], null).size).toBe(0);
  });

  it('is held against the sets of the day before it too: the second beats the first, the third matches it', () => {
    const best = set(80, 8);
    const a = set(80, 9);
    const b = set(80, 10);
    const c = set(80, 10);
    const marks = marksOf([a, b, c], best);
    expect(marks.get(a.id)).toEqual({ kind: 'record', by: { what: 'reps', reps: 1 } });
    expect(marks.get(b.id)).toEqual({ kind: 'record', by: { what: 'reps', reps: 1 } });
    expect(marks.has(c.id)).toBe(false);
  });

  it('is never a warm-up, and never a set that cannot be scored', () => {
    const best = set(80, 8);
    const warm = set(100, 10, { warmUp: true });
    const unweighed: MarkSet = { id: 'nobody', scored: null, grams: 5000, reps: 20, assisted: false, warmUp: false };
    expect(marksOf([warm, unweighed], best).size).toBe(0);
  });

  it('of a hold says its seconds', () => {
    const best = hold(60);
    const now = hold(75);
    expect(marksOf([now], best).get(now.id)).toEqual({ kind: 'record', by: { what: 'seconds', seconds: 15 } });
  });

  it('with the body says what was typed: the added weight, not the body', () => {
    const best = body(78, 5, 5);
    const more = body(78, 7.5, 5);
    expect(marksOf([more], best).get(more.id)).toEqual({ kind: 'record', by: { what: 'load', grams: 2500 } });
    // The same set under a heavier body scores higher, and nobody took a step.
    const heavier = body(80, 5, 5);
    expect(marksOf([heavier], best).get(heavier.id)).toEqual({ kind: 'record', by: null });
  });

  it('of an assisted exercise is less help', () => {
    const best = assisted(80, 20, 8);
    const now = assisted(80, 15, 8);
    expect(marksOf([now], best).get(now.id)).toEqual({ kind: 'record', by: { what: 'load', grams: 5000 } });
  });
});

describe('better than the same set last time (addendum §1)', () => {
  it('is a quiet note where a set beats the set at its place and is no record', () => {
    const best = set(80, 10);
    const last = [set(80, 8), set(80, 7), set(80, 7)];
    const today = [set(80, 8), set(80, 8), set(82.5, 7)];
    const marks = marksOf(today, best, last);
    expect(marks.has(today[0]!.id)).toBe(false);
    expect(marks.get(today[1]!.id)).toEqual({ kind: 'better', by: { what: 'reps', reps: 1 } });
    expect(marks.get(today[2]!.id)).toEqual({ kind: 'better', by: { what: 'load', grams: 2500 } });
  });

  it('counts the place among the working sets: a warm-up before them moves nothing', () => {
    const best = set(80, 10);
    const last = [set(80, 8), set(80, 7)];
    const today = [set(40, 10, { warmUp: true }), set(80, 8), set(80, 8)];
    const marks = marksOf(today, best, last);
    expect(marks.has(today[1]!.id)).toBe(false);
    expect(marks.get(today[2]!.id)).toEqual({ kind: 'better', by: { what: 'reps', reps: 1 } });
  });

  it('says nothing where the set is better and no step can be named', () => {
    const best = set(100, 10);
    const last = [set(80, 8)];
    const today = [set(77.5, 10)];
    expect(marksOf(today, best, last).size).toBe(0);
  });

  it('is more weight too while two thirds of the repetitions stand, as the trend counts it (D259)', () => {
    const best = set(100, 10);
    const last = [set(80, 8), set(80, 8)];
    const today = [set(82.5, 6), set(82.5, 5)];
    const marks = marksOf(today, best, last);
    expect(marks.get(today[0]!.id)).toEqual({ kind: 'better', by: { what: 'load', grams: 2500 } });
    // Five of eight: the weight went up and the set came apart.
    expect(marks.has(today[1]!.id)).toBe(false);
  });

  it('is a repetition more at the same added weight, whatever the body lost since', () => {
    const last = [body(84, 0, 8)];
    const today = [body(80, 0, 9)];
    expect(marksOf(today, body(84, 0, 12), last).get(today[0]!.id)).toEqual({ kind: 'better', by: { what: 'reps', reps: 1 } });
  });

  it('says nothing beyond the sets of last time', () => {
    const best = set(100, 10);
    const last = [set(80, 8)];
    const today = [set(80, 8), set(80, 12)];
    expect(marksOf(today, best, last).size).toBe(0);
  });

  it('stands on the first day after the first too, where no record can be compared yet', () => {
    const last = [hold(40)];
    const today = [hold(45)];
    // The second day: the first day's best is the standing record, so this is a record.
    expect(marksOf(today, last[0]!, last).get(today[0]!.id)).toEqual({ kind: 'record', by: { what: 'seconds', seconds: 5 } });
  });
});

describe('the step between two sets', () => {
  it('is none between a weight and a hold, or a weight and a help', () => {
    expect(stepBetween(set(80, 8), hold(60))).toBeNull();
    expect(stepBetween(assisted(80, 10, 8), set(60, 8))).toBeNull();
  });

  it('is none backwards', () => {
    expect(stepBetween(set(80, 7), set(80, 8))).toBeNull();
    expect(stepBetween(hold(50), hold(60))).toBeNull();
  });
});

describe("the day's record, for the closing screen", () => {
  it('is the best set of the day against the record before the day', () => {
    const best = set(80, 8);
    const a = set(80, 9);
    const b = set(80, 10);
    expect(dayRecord({ today: [a, b], standing: best, repsDivisor: DIVISOR })).toEqual({ set: b, by: { what: 'reps', reps: 2 } });
  });

  it('is none where the day did not beat it, and none on a first day', () => {
    const best = set(80, 8);
    expect(dayRecord({ today: [set(80, 8)], standing: best, repsDivisor: DIVISOR })).toBeNull();
    expect(dayRecord({ today: [set(90, 8)], standing: null, repsDivisor: DIVISOR })).toBeNull();
  });
});

describe('a later workout of the day (D250)', () => {
  it('is held against the sets of the day’s earlier workouts: an exercise-day is one day', () => {
    const best = set(80, 8);
    // The morning: 82,5 kg × 8 was the record then.
    const morning = [set(82.5, 8)];
    // The evening: 82,5 × 8 again is nothing new, 82,5 × 9 is a record by one more.
    const again = set(82.5, 8);
    const more = set(82.5, 9);
    const marks = setMarks({ today: [again, more], earlierToday: morning, standing: best, last: [], repsDivisor: DIVISOR });
    expect(marks.has(again.id)).toBe(false);
    expect(marks.get(more.id)).toEqual({ kind: 'record', by: { what: 'reps', reps: 1 } });
  });

  it('beats what stood before the day where the earlier workout did not: then the record before the day is its bar', () => {
    const best = set(80, 8);
    const morning = [set(70, 8), set(80, 8)];
    const evening = set(85, 8);
    const marks = setMarks({ today: [evening], earlierToday: morning, standing: best, last: [], repsDivisor: DIVISOR });
    expect(marks.get(evening.id)).toEqual({ kind: 'record', by: { what: 'load', grams: 5000 } });
  });

  it('sets no record on the exercise’s first day, in whichever of its workouts (A7)', () => {
    const morning = [set(60, 8)];
    const evening = [set(100, 8), set(100, 9)];
    expect(setMarks({ today: evening, earlierToday: morning, standing: null, last: [], repsDivisor: DIVISOR }).size).toBe(0);
    expect(dayRecord({ today: evening, earlierToday: morning, standing: null, repsDivisor: DIVISOR })).toBeNull();
  });

  it('still says better than last time where the earlier workout already holds the record', () => {
    const best = set(80, 8);
    const morning = [set(90, 8)];
    const lastTime = [set(82.5, 8)];
    const evening = set(85, 8);
    const marks = setMarks({ today: [evening], earlierToday: morning, standing: best, last: lastTime, repsDivisor: DIVISOR });
    expect(marks.get(evening.id)).toEqual({ kind: 'better', by: { what: 'load', grams: 2500 } });
  });

  it('closes with its own record against the day before it, and with none where the earlier workout did better', () => {
    const best = set(80, 8);
    const morning = [set(82.5, 8)];
    const evening = [set(82.5, 9), set(85, 8)];
    expect(dayRecord({ today: evening, earlierToday: morning, standing: best, repsDivisor: DIVISOR })).toEqual({
      set: evening[1],
      by: { what: 'load', grams: 2500 },
    });
    expect(dayRecord({ today: [set(82.5, 8)], earlierToday: morning, standing: best, repsDivisor: DIVISOR })).toBeNull();
    // Without the earlier workout, the same set beat the record before the day.
    expect(dayRecord({ today: [set(82.5, 8)], standing: best, repsDivisor: DIVISOR })).not.toBeNull();
  });
});

describe('an exercise against last time, when the workout ends', () => {
  const against = (today: MarkSet[], last: MarkSet[], standing: MarkSet | null = set(200, 10), earlierToday: MarkSet[] = []) =>
    againstLast({ today, last, standing, earlierToday, repsDivisor: DIVISOR });
  /** «80 kg × 8, 7, 6». */
  const sets = (kg: number, ...reps: number[]): MarkSet[] => reps.map((count) => set(kg, count));

  it('a record speaks first, as the row said it', () => {
    const today = [set(80, 9), set(85, 8)];
    expect(against(today, sets(80, 8), set(80, 8))).toEqual({ set: today[1], says: { kind: 'record', by: { what: 'load', grams: 5000 } } });
  });

  it('the best set beyond last time’s says by how much', () => {
    const today = sets(80, 9, 6, 5);
    expect(against(today, sets(80, 8, 8, 8))).toEqual({ set: today[0], says: { kind: 'better', by: { what: 'reps', reps: 1 } } });
  });

  it('more weight with a few repetitions less is progress, though the score is lower (D259)', () => {
    const today = sets(82.5, 6, 6, 5);
    expect(against(today, sets(80, 8, 8, 8))).toEqual({ set: today[0], says: { kind: 'better', by: { what: 'load', grams: 2500 } } });
    // One heavier set, and then the weight of last time: that set is what is told.
    const mixed = [set(82.5, 6), set(80, 8), set(80, 8)];
    expect(against(mixed, sets(80, 8, 8, 8))).toEqual({ set: mixed[0], says: { kind: 'better', by: { what: 'load', grams: 2500 } } });
    expect(against(sets(82.5, 5), sets(80, 8))!.says).toEqual({ kind: 'less' });
  });

  it('the same best set with fuller sets after it is better, without a figure (K1)', () => {
    const today = sets(80, 8, 8, 8);
    expect(against(today, sets(80, 8, 7, 6))).toEqual({ set: today[0], says: { kind: 'better', by: null } });
    // One repetition less in the first set, two more in each of the others.
    expect(against(sets(80, 9, 8, 8), sets(80, 10, 6, 6))!.says).toEqual({ kind: 'better', by: null });
  });

  it('less weight and many more repetitions is better without a figure: nobody took that step', () => {
    expect(against([set(77.5, 12)], [set(80, 8)])!.says).toEqual({ kind: 'better', by: null });
  });

  it('the same again is the same — in another order, with a set left out or one added, or weaker after an equal best', () => {
    const same = { kind: 'same' };
    expect(against(sets(80, 8, 8), sets(80, 8, 8))!.says).toEqual(same);
    expect(against(sets(80, 7, 8), sets(80, 8, 7))!.says).toEqual(same);
    expect(against(sets(80, 8), sets(80, 8, 7, 6))!.says).toEqual(same);
    expect(against(sets(80, 8, 8, 8), sets(80, 8, 8))!.says).toEqual(same);
    expect(against(sets(80, 8, 6), sets(80, 8, 8))!.says).toEqual(same);
  });

  it('is said of what was typed: the same sets under another body are the same', () => {
    expect(against([body(82, 5, 8), body(82, 5, 7)], [body(80, 5, 8), body(80, 5, 7)])!.says).toEqual({ kind: 'same' });
    expect(against([body(76, 0, 9)], [body(80, 0, 8)])!.says).toEqual({ kind: 'better', by: { what: 'reps', reps: 1 } });
  });

  it('less is a weaker best set that nothing made up for, and carries no figure', () => {
    expect(against(sets(80, 7, 7), sets(80, 8, 7))!.says).toEqual({ kind: 'less' });
    // One later set was better and green in its row; the exercise was not.
    expect(against(sets(80, 8, 8, 7), sets(80, 10, 8, 6))!.says).toEqual({ kind: 'less' });
    expect(against(sets(77.5, 8), sets(80, 8))!.says).toEqual({ kind: 'less' });
  });

  it('without a last time it is the first', () => {
    const today = sets(60, 10, 8);
    expect(against(today, [], null)).toEqual({ set: today[0], says: { kind: 'first' } });
  });

  it('of a hold are its seconds, of a machine’s help what is less of it', () => {
    expect(against([hold(50)], [hold(45)], hold(90))!.says).toEqual({ kind: 'better', by: { what: 'seconds', seconds: 5 } });
    expect(against([hold(45), hold(40)], [hold(45), hold(30)], hold(90))!.says).toEqual({ kind: 'better', by: null });
    expect(against([assisted(80, 15, 6)], [assisted(80, 20, 8)])!.says).toEqual({ kind: 'better', by: { what: 'load', grams: 5000 } });
  });

  it('counts working sets alone, and says nothing where there is none or last time cannot be scored', () => {
    const unscored: MarkSet = { id: 'nobody', scored: null, grams: 0, reps: 9, assisted: false, warmUp: false };
    expect(against([set(80, 12, { warmUp: true })], sets(80, 8))).toBeNull();
    expect(against([unscored], [body(80, 0, 8)])).toBeNull();
    const today = [body(80, 0, 8)];
    expect(against(today, [unscored])).toEqual({ set: today[0], says: null });
  });

  it('in a second workout of the day last time is the first one, and a record beats that one too (D250)', () => {
    const best = set(80, 8);
    const morning = [set(82.5, 8)];
    expect(against([set(82.5, 8)], morning, best, morning)!.says).toEqual({ kind: 'same' });
    expect(against([set(82.5, 9)], morning, best, morning)!.says).toEqual({ kind: 'record', by: { what: 'reps', reps: 1 } });
  });
});
