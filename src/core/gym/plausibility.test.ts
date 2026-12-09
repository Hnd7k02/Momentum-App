import { describe, expect, it } from 'vitest';
import { GYM_PLAUSIBILITY } from '../config/constants';
import { doubtAbout, doubtFactor, loadHistoryOf, NO_LOAD_HISTORY, type DoubtedSet } from './plausibility';

/**
 * The question before a set is stored (K6, O3).
 */

const external = (kg: number): DoubtedSet => ({ loadType: 'external', weightGrams: kg * 1000, bodyweightGrams: null });

describe('a load far above the highest so far (O3a)', () => {
  const history = { highestGrams: 87500, longestSeconds: null };

  it('is asked about beyond one and a half times of it', () => {
    expect(doubtAbout(external(800), history)).toEqual({ about: 'load', grams: 800000, highestGrams: 87500 });
    expect(doubtAbout(external(132), history)).not.toBeNull();
  });

  it('is not asked about at one and a half times exactly, or below', () => {
    expect(doubtAbout(external(131.25), history)).toBeNull();
    expect(doubtAbout(external(90), history)).toBeNull();
  });

  it('is the body with what is added on a bodyweight exercise', () => {
    const pullUps = { highestGrams: 88000, longestSeconds: null };
    const added = (kg: number): DoubtedSet => ({ loadType: 'bodyweight', weightGrams: kg * 1000, bodyweightGrams: 78000 });
    expect(doubtAbout(added(20), pullUps)).toBeNull();
    expect(doubtAbout(added(55), pullUps)).toEqual({ about: 'load', grams: 133000, highestGrams: 88000 });
  });

  it('is at least what was put on, where nobody has weighed the body', () => {
    const added: DoubtedSet = { loadType: 'bodyweight', weightGrams: 500000, bodyweightGrams: null };
    expect(doubtAbout(added, NO_LOAD_HISTORY)).toEqual({ about: 'load', grams: 500000, highestGrams: null });
  });

  it('is never asked about where the load cannot be told: a help without a body', () => {
    expect(doubtAbout({ loadType: 'assisted', weightGrams: 20000, bodyweightGrams: null }, history)).toBeNull();
  });
});

describe('an exercise without a set (O3b)', () => {
  it('asks from 200 kg', () => {
    expect(GYM_PLAUSIBILITY.FIRST_LOAD_GRAMS).toBe(200000);
    expect(doubtAbout(external(200), NO_LOAD_HISTORY)).toEqual({ about: 'load', grams: 200000, highestGrams: null });
    expect(doubtAbout(external(199.5), NO_LOAD_HISTORY)).toBeNull();
  });
});

describe('a hold (O3c)', () => {
  const hold = (seconds: number): DoubtedSet => ({ loadType: 'timed', weightGrams: 0, seconds, bodyweightGrams: null });

  it('asks from twice the longest so far', () => {
    const history = { highestGrams: null, longestSeconds: 60 };
    expect(doubtAbout(hold(90), history)).toBeNull();
    expect(doubtAbout(hold(119), history)).toBeNull();
    expect(doubtAbout(hold(120), history)).toEqual({ about: 'seconds', seconds: 120, longestSeconds: 60 });
  });

  it('never asks about a first hold', () => {
    expect(doubtAbout(hold(6000), NO_LOAD_HISTORY)).toBeNull();
  });
});

describe('how many times as much', () => {
  it('is a whole number from two, and «more than» unless it is that exactly', () => {
    expect(doubtFactor({ about: 'load', grams: 800000, highestGrams: 87500 })).toEqual({ times: 9, more: true });
    expect(doubtFactor({ about: 'load', grams: 160000, highestGrams: 80000 })).toEqual({ times: 2, more: false });
    expect(doubtFactor({ about: 'seconds', seconds: 200, longestSeconds: 60 })).toEqual({ times: 3, more: true });
  });

  it('is one and a half below two', () => {
    expect(doubtFactor({ about: 'load', grams: 140000, highestGrams: 87500 })).toEqual({ times: 1.5, more: true });
  });

  it('is nothing without something to compare with', () => {
    expect(doubtFactor({ about: 'load', grams: 800000, highestGrams: null })).toBeNull();
  });
});

describe('what an exercise has seen', () => {
  it('is its highest load and its longest hold, whatever the repetitions', () => {
    expect(
      loadHistoryOf([
        { effectiveGrams: 80000 },
        { effectiveGrams: 87500 },
        { effectiveGrams: null },
        { effectiveGrams: null, seconds: 45 },
        { effectiveGrams: null, seconds: 60 },
      ]),
    ).toEqual({ highestGrams: 87500, longestSeconds: 60 });
  });

  it('is nothing without a set', () => {
    expect(loadHistoryOf([])).toEqual(NO_LOAD_HISTORY);
  });
});
