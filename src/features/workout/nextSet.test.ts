import { describe, expect, it } from 'vitest';
import type { LastRecorded } from '../../storage/services/gymService';
import { NOTHING_TYPED, readRow, rowStandsOpen, rowStart, workingSets, type RowStart } from './nextSet';

/** The next set of an exercise, before it is one (K6, block 3a). */

const last = (...sets: [grams: number, reps: number][]): LastRecorded => ({
  date: '2026-10-07',
  sets: sets.map(([weightGrams, reps]) => ({ weightGrams, reps, weightUnit: 'kg' as const })),
});
const done = (weightGrams: number, reps: number, warmUp = false) => ({ weightGrams, reps, ...(warmUp ? { warmUp: true as const } : {}) });

describe('what an open row starts from', () => {
  it('is last time’s set at the same place', () => {
    const before = last([80000, 8], [80000, 7], [77500, 7]);
    expect(rowStart([], before)).toEqual({ grams: 80000, reps: 8, seconds: null, from: 'last' });
    expect(rowStart([done(82500, 8)], before)).toEqual({ grams: 80000, reps: 7, seconds: null, from: 'last' });
    expect(rowStart([done(82500, 8), done(80000, 7)], before).grams).toBe(77500);
  });

  it('counts the place among today’s working sets: a warm-up set takes none', () => {
    const before = last([80000, 8], [80000, 7]);
    expect(workingSets([done(40000, 10, true), done(80000, 8)])).toBe(1);
    expect(rowStart([done(40000, 10, true)], before)).toMatchObject({ grams: 80000, reps: 8, from: 'last' });
  });

  it('is the set before it today where last time has none at that place', () => {
    expect(rowStart([done(60000, 10)], null)).toEqual({ grams: 60000, reps: 10, seconds: null, from: 'previous' });
    expect(rowStart([done(80000, 8), done(80000, 6)], last([80000, 8]))).toMatchObject({ reps: 6, from: 'previous' });
  });

  it('is nothing for an exercise without a set, today or before', () => {
    expect(rowStart([], null)).toEqual({ grams: null, reps: null, seconds: null, from: null });
  });

  it('is the seconds of a hold', () => {
    const before: LastRecorded = { date: '2026-10-07', sets: [{ weightGrams: 0, reps: 0, seconds: 60 }] };
    expect(rowStart([], before)).toEqual({ grams: null, reps: null, seconds: 60, from: 'last' });
  });
});

describe('whether a row stands open', () => {
  it('until today has as many working sets as last time, and one where there was no last time', () => {
    expect(rowStandsOpen([], null, false)).toBe(true);
    expect(rowStandsOpen([done(60000, 8)], null, false)).toBe(false);
    expect(rowStandsOpen([done(60000, 8)], last([60000, 8], [60000, 8]), false)).toBe(true);
    expect(rowStandsOpen([done(60000, 8), done(60000, 8)], last([60000, 8], [60000, 8]), false)).toBe(false);
  });

  it('and whenever one more was asked for', () => {
    expect(rowStandsOpen([done(60000, 8)], null, true)).toBe(true);
  });
});

describe('reading a row', () => {
  const start: RowStart = { grams: 61235, reps: 8, seconds: null, from: 'last' };

  it('a field nobody typed in is what the row started from, exactly — never its text parsed again (D130)', () => {
    // 61 235 g are 135 lb; «135» parsed in kg would be something else.
    expect(readRow('external', NOTHING_TYPED, start, 'kg')).toEqual({ ok: true, values: { reps: 8, weightGrams: 61235 } });
    expect(readRow('external', NOTHING_TYPED, start, 'lb')).toEqual({ ok: true, values: { reps: 8, weightGrams: 61235 } });
  });

  it('a typed load is read in the row’s unit, with either decimal mark', () => {
    expect(readRow('external', { ...NOTHING_TYPED, load: '62,5' }, start, 'kg')).toMatchObject({ values: { weightGrams: 62500 } });
    expect(readRow('external', { ...NOTHING_TYPED, load: '62.5' }, start, 'kg')).toMatchObject({ values: { weightGrams: 62500 } });
    expect(readRow('external', { ...NOTHING_TYPED, load: '135' }, start, 'lb')).toMatchObject({ values: { weightGrams: 61235 } });
  });

  it('says what is missing, and an emptied field is never a zero', () => {
    const nothing: RowStart = { grams: null, reps: null, seconds: null, from: null };
    expect(readRow('external', NOTHING_TYPED, nothing, 'kg')).toEqual({ ok: false, problem: 'loadAndReps' });
    expect(readRow('external', { ...NOTHING_TYPED, reps: '8' }, nothing, 'kg')).toEqual({ ok: false, problem: 'load' });
    expect(readRow('external', { ...NOTHING_TYPED, load: '60' }, nothing, 'kg')).toEqual({ ok: false, problem: 'reps' });
    expect(readRow('external', { ...NOTHING_TYPED, load: '' }, start, 'kg')).toEqual({ ok: false, problem: 'load' });
    expect(readRow('external', { ...NOTHING_TYPED, reps: '' }, start, 'kg')).toEqual({ ok: false, problem: 'reps' });
    expect(readRow('external', { ...NOTHING_TYPED, reps: '0' }, start, 'kg')).toEqual({ ok: false, problem: 'reps' });
    expect(readRow('external', { ...NOTHING_TYPED, load: ',' }, start, 'kg')).toEqual({ ok: false, problem: 'load' });
  });

  it('nothing added to the body is nothing added; the machine’s help must be typed, a 0 included', () => {
    const nothing: RowStart = { grams: null, reps: null, seconds: null, from: null };
    expect(readRow('bodyweight', { ...NOTHING_TYPED, reps: '8' }, nothing, 'kg')).toEqual({ ok: true, values: { reps: 8, weightGrams: 0 } });
    expect(readRow('bodyweight', { load: '', reps: '8', seconds: null }, nothing, 'kg')).toEqual({ ok: true, values: { reps: 8, weightGrams: 0 } });
    expect(readRow('assisted', { ...NOTHING_TYPED, reps: '8' }, nothing, 'kg')).toEqual({ ok: false, problem: 'load' });
    expect(readRow('assisted', { load: '0', reps: '8', seconds: null }, nothing, 'kg')).toEqual({ ok: true, values: { reps: 8, weightGrams: 0 } });
  });

  it('a hold is whole seconds, at least one, and nothing else', () => {
    const nothing: RowStart = { grams: null, reps: null, seconds: null, from: null };
    expect(readRow('timed', NOTHING_TYPED, nothing, 'kg')).toEqual({ ok: false, problem: 'seconds' });
    expect(readRow('timed', { ...NOTHING_TYPED, seconds: '0' }, nothing, 'kg')).toEqual({ ok: false, problem: 'seconds' });
    expect(readRow('timed', { ...NOTHING_TYPED, seconds: '45' }, nothing, 'kg')).toEqual({ ok: true, values: { reps: 0, weightGrams: 0, seconds: 45 } });
    expect(readRow('timed', NOTHING_TYPED, { ...nothing, seconds: 60, from: 'last' }, 'kg')).toMatchObject({ values: { seconds: 60 } });
  });
});
