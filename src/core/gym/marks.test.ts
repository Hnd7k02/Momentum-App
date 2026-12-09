import { describe, expect, it } from 'vitest';
import { dayRecord, setMarks, stepBetween, type MarkSet } from './marks';

/**
 * What a set says beside itself (contract §10, question 34): a record by
 * K1, or better than the set at its place last time.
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

  it('says nothing for more load that is the worse set', () => {
    const best = set(100, 10);
    const last = [set(80, 8)];
    const today = [set(82.5, 5)];
    expect(marksOf(today, best, last).size).toBe(0);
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
