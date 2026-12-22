import { describe, expect, it } from 'vitest';
import type { ExerciseDay } from './performance';
import { beatsRecord, recordBefore, recordOf, recordsOf } from './records';

/**
 * K1 (D219): the record of an exercise — the highest set score ever.
 */

const day = (date: string, score: number, exerciseId = 'ex_a'): ExerciseDay => ({
  date,
  exerciseId,
  shares: [{ muscle: 'chest', share: 100 }],
  value: score,
  over: [score],
  all: [score],
  load: 60000,
  bar: 60000,
  bars: [60000],
  reps: 8,
  counted: 1,
  best: { score, set: { id: `${exerciseId}-${date}`, reps: 8, weightGrams: 60000, order: 0 } },
});

describe('the record of an exercise', () => {
  it('is the highest best-set score over all time', () => {
    const days = [day('2026-01-05', 2000), day('2026-06-01', 2600), day('2026-11-30', 2400)];
    expect(recordOf(days)).toEqual({ date: '2026-06-01', best: days[1]!.best });
  });

  it('is the earlier of two days at the same score: the later one matched it', () => {
    const days = [day('2026-06-08', 2600), day('2026-06-01', 2600)];
    expect(recordOf(days)?.date).toBe('2026-06-01');
  });

  it('is none before the first session', () => {
    expect(recordOf([])).toBeNull();
  });

  it('is derived: without the day that held it, it is the one before', () => {
    const days = [day('2026-01-05', 2000), day('2026-06-01', 2600)];
    expect(recordOf(days.slice(0, 1))?.best.score).toBe(2000);
  });

  it('is kept per exercise', () => {
    const records = recordsOf([day('2026-01-05', 2000), day('2026-01-05', 900, 'ex_b'), day('2026-02-05', 950, 'ex_b')]);
    expect(records.get('ex_a')?.best.score).toBe(2000);
    expect(records.get('ex_b')).toMatchObject({ date: '2026-02-05' });
    expect(records.size).toBe(2);
  });
});

describe('a new record (assumption A7)', () => {
  const days = [day('2026-01-05', 2000), day('2026-01-12', 2100)];

  it('is held against the record standing before its day', () => {
    expect(recordBefore(days, '2026-01-12')?.best.score).toBe(2000);
    expect(recordBefore(days, '2026-01-19')?.best.score).toBe(2100);
  });

  it('is a set that beats it; equal is no record', () => {
    const standing = recordBefore(days, '2026-01-19');
    expect(beatsRecord(2101, standing)).toBe(true);
    expect(beatsRecord(2100, standing)).toBe(false);
    expect(beatsRecord(1500, standing)).toBe(false);
  });

  it('is never reported in the first session: that one sets the mark', () => {
    const standing = recordBefore(days, '2026-01-05');
    expect(standing).toBeNull();
    expect(beatsRecord(9999, standing)).toBe(false);
  });
});
