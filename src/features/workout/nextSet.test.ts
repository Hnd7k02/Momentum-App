import { describe, expect, it } from 'vitest';
import type { LastRecorded } from '../../storage/services/gymService';
import {
  FIRST_TIME_SETS,
  NOTHING_TYPED,
  anythingTyped,
  loadIsTapped,
  readRow,
  rowStandsOpen,
  rowStart,
  typeInto,
  workingSets,
  type RowTyped,
} from './nextSet';

/** The next set of an exercise, before it is one (K6, block 3a; D251: it starts empty, with last time in grey). */

const last = (...sets: [grams: number, reps: number][]): LastRecorded => ({
  date: '2026-10-07',
  sets: sets.map(([weightGrams, reps]) => ({ weightGrams, reps, weightUnit: 'kg' as const })),
});
const done = (weightGrams: number, reps: number, warmUp = false) => ({ weightGrams, reps, ...(warmUp ? { warmUp: true as const } : {}) });

describe('what an open row shows in grey (D251)', () => {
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

  it('is the set before it in this workout where last time has none at that place', () => {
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
  it('until this workout has as many working sets as last time', () => {
    expect(rowStandsOpen([], last([60000, 8]), false)).toBe(true);
    expect(rowStandsOpen([done(60000, 8)], last([60000, 8]), false)).toBe(false);
    expect(rowStandsOpen([done(60000, 8)], last([60000, 8], [60000, 8]), false)).toBe(true);
    expect(rowStandsOpen([done(60000, 8), done(60000, 8)], last([60000, 8], [60000, 8]), false)).toBe(false);
  });

  it('and for three sets where there was no last time: a warm-up is none of them', () => {
    expect(FIRST_TIME_SETS).toBe(3);
    const set = done(60000, 8);
    expect(rowStandsOpen([], null, false)).toBe(true);
    expect(rowStandsOpen([set], null, false)).toBe(true);
    expect(rowStandsOpen([set, set], null, false)).toBe(true);
    expect(rowStandsOpen([set, set, set], null, false)).toBe(false);
    expect(rowStandsOpen([done(40000, 10, true), set, set], null, false)).toBe(true);
  });

  it('and whenever one more was asked for', () => {
    expect(rowStandsOpen([done(60000, 8)], last([60000, 8]), true)).toBe(true);
  });
});

describe('reading a row: only what was typed (D251)', () => {
  it('a row nobody typed in is missing both values, whatever stands grey in it', () => {
    // The start is a placeholder and no argument: there is nothing to read it from.
    expect(readRow('external', NOTHING_TYPED, 'kg')).toEqual({ ok: false, problem: 'loadAndReps' });
    expect(readRow('external', NOTHING_TYPED, 'lb')).toEqual({ ok: false, problem: 'loadAndReps' });
    expect(readRow('bodyweight', NOTHING_TYPED, 'kg')).toEqual({ ok: false, problem: 'reps' });
    expect(readRow('assisted', NOTHING_TYPED, 'kg')).toEqual({ ok: false, problem: 'loadAndReps' });
  });

  it('a row half typed names the field that is missing', () => {
    expect(readRow('external', { ...NOTHING_TYPED, reps: '8' }, 'kg')).toEqual({ ok: false, problem: 'load' });
    expect(readRow('external', { ...NOTHING_TYPED, load: '60' }, 'kg')).toEqual({ ok: false, problem: 'reps' });
    expect(readRow('external', { load: '82,5', reps: '', seconds: null }, 'kg')).toEqual({ ok: false, problem: 'reps' });
    expect(readRow('external', { load: '', reps: '8', seconds: null }, 'kg')).toEqual({ ok: false, problem: 'load' });
  });

  it('both typed: what was typed, the load in the row’s unit with either decimal mark', () => {
    expect(readRow('external', { load: '62,5', reps: '8', seconds: null }, 'kg')).toEqual({ ok: true, values: { reps: 8, weightGrams: 62500 } });
    expect(readRow('external', { load: '62.5', reps: '8', seconds: null }, 'kg')).toMatchObject({ values: { weightGrams: 62500 } });
    // 135 lb are 61 235 g; typed in pounds, the number is parsed in pounds.
    expect(readRow('external', { load: '135', reps: '8', seconds: null }, 'lb')).toEqual({ ok: true, values: { reps: 8, weightGrams: 61235 } });
    // 132,28 lb with nothing grey behind them are what was typed: 60 001 g.
    expect(readRow('external', { load: '132,28', reps: '5', seconds: null }, 'lb')).toEqual({ ok: true, values: { reps: 5, weightGrams: 60001 } });
  });

  it('a load typed as its grey number says is the grams of the grey set — the number typed is the number shown (D130)', () => {
    // 60 kg stand grey as 132,28 lb. Typed so, in either decimal mark, they are the 60 000 g of that set — never 60 001 g.
    expect(readRow('external', { load: '132,28', reps: '5', seconds: null }, 'lb', 60000)).toEqual({ ok: true, values: { reps: 5, weightGrams: 60000 } });
    expect(readRow('external', { load: '132.28', reps: '5', seconds: null }, 'lb', 60000)).toMatchObject({ values: { weightGrams: 60000 } });
    expect(readRow('external', { load: '132,280', reps: '5', seconds: null }, 'lb', 60000)).toMatchObject({ values: { weightGrams: 60000 } });
    // Any other number is what was typed.
    expect(readRow('external', { load: '132,3', reps: '5', seconds: null }, 'lb', 60000)).toMatchObject({ values: { weightGrams: 60010 } });
    expect(readRow('external', { load: '132,27', reps: '5', seconds: null }, 'lb', 60000)).toMatchObject({ values: { weightGrams: 59997 } });
    expect(readRow('external', { load: '135', reps: '5', seconds: null }, 'lb', 60000)).toMatchObject({ values: { weightGrams: 61235 } });
    // In kilograms the grey number is the grams already; an added weight and an assistance read the same way.
    expect(readRow('external', { load: '82,5', reps: '5', seconds: null }, 'kg', 82500)).toMatchObject({ values: { weightGrams: 82500 } });
    expect(readRow('bodyweight', { load: '11,02', reps: '5', seconds: null }, 'lb', 5000)).toMatchObject({ values: { weightGrams: 5000 } });
    expect(readRow('assisted', { load: '44,09', reps: '5', seconds: null }, 'lb', 20000)).toMatchObject({ values: { weightGrams: 20000 } });
    // The grey number is never read where nothing was typed: an empty field is still missing.
    expect(readRow('external', { ...NOTHING_TYPED, reps: '5' }, 'lb', 60000)).toEqual({ ok: false, problem: 'load' });
    expect(readRow('bodyweight', { ...NOTHING_TYPED, reps: '5' }, 'lb', 5000)).toEqual({ ok: true, values: { reps: 5, weightGrams: 0 } });
  });

  it('an emptied field is never a zero, and a nought of repetitions is none', () => {
    expect(readRow('external', { load: '60', reps: '0', seconds: null }, 'kg')).toEqual({ ok: false, problem: 'reps' });
    expect(readRow('external', { load: ',', reps: '8', seconds: null }, 'kg')).toEqual({ ok: false, problem: 'load' });
    expect(readRow('external', { load: ' ', reps: ' ', seconds: null }, 'kg')).toEqual({ ok: false, problem: 'loadAndReps' });
  });

  it('nothing added to the body is nothing added; the machine’s help must be typed, a 0 included', () => {
    expect(readRow('bodyweight', { ...NOTHING_TYPED, reps: '8' }, 'kg')).toEqual({ ok: true, values: { reps: 8, weightGrams: 0 } });
    expect(readRow('bodyweight', { load: '', reps: '8', seconds: null }, 'kg')).toEqual({ ok: true, values: { reps: 8, weightGrams: 0 } });
    expect(readRow('bodyweight', { load: '5', reps: '8', seconds: null }, 'kg')).toEqual({ ok: true, values: { reps: 8, weightGrams: 5000 } });
    expect(readRow('bodyweight', { ...NOTHING_TYPED, load: '5' }, 'kg')).toEqual({ ok: false, problem: 'reps' });
    expect(readRow('assisted', { ...NOTHING_TYPED, reps: '8' }, 'kg')).toEqual({ ok: false, problem: 'load' });
    expect(readRow('assisted', { load: '0', reps: '8', seconds: null }, 'kg')).toEqual({ ok: true, values: { reps: 8, weightGrams: 0 } });
  });

  it('a hold is whole seconds, at least one, typed — and nothing else', () => {
    expect(readRow('timed', NOTHING_TYPED, 'kg')).toEqual({ ok: false, problem: 'seconds' });
    expect(readRow('timed', { ...NOTHING_TYPED, seconds: '' }, 'kg')).toEqual({ ok: false, problem: 'seconds' });
    expect(readRow('timed', { ...NOTHING_TYPED, seconds: '0' }, 'kg')).toEqual({ ok: false, problem: 'seconds' });
    expect(readRow('timed', { ...NOTHING_TYPED, seconds: '45' }, 'kg')).toEqual({ ok: true, values: { reps: 0, weightGrams: 0, seconds: 45 } });
  });
});

describe('whether anything was typed (D237, D251)', () => {
  it('a row nobody typed in has nothing typed', () => {
    expect(anythingTyped('external', NOTHING_TYPED)).toBe(false);
    expect(anythingTyped('timed', NOTHING_TYPED)).toBe(false);
  });

  it('a value in either field is something typed — the same number as the grey one too', () => {
    expect(anythingTyped('external', { ...NOTHING_TYPED, load: '82,5' })).toBe(true);
    expect(anythingTyped('external', { ...NOTHING_TYPED, reps: '9' })).toBe(true);
    expect(anythingTyped('external', { ...NOTHING_TYPED, load: '80' })).toBe(true);
    expect(anythingTyped('timed', { ...NOTHING_TYPED, seconds: '75' })).toBe(true);
    // «+0 kg» is a set: a nought typed into an empty field is something typed.
    expect(anythingTyped('bodyweight', { ...NOTHING_TYPED, load: '0' })).toBe(true);
  });

  it('a field typed into and emptied again holds nothing', () => {
    expect(anythingTyped('external', { load: '', reps: '', seconds: null })).toBe(false);
    expect(anythingTyped('external', { load: ' ', reps: null, seconds: null })).toBe(false);
    expect(anythingTyped('timed', { ...NOTHING_TYPED, seconds: '' })).toBe(false);
  });

  it('a field of another kind of exercise is nothing typed', () => {
    expect(anythingTyped('timed', { load: '5', reps: '3', seconds: null })).toBe(false);
    expect(anythingTyped('external', { ...NOTHING_TYPED, seconds: '30' })).toBe(false);
  });
});

describe('a keystroke', () => {
  it('changes its field and leaves the others', () => {
    expect(typeInto(NOTHING_TYPED, 'load', '60')).toEqual({ load: '60', reps: null, seconds: null });
    expect(typeInto({ load: '60', reps: '8', seconds: null }, 'reps', '')).toEqual({ load: '60', reps: '', seconds: null });
  });

  it('makes a row that a pill filled the user’s own again', () => {
    const filled: RowTyped = { load: '60', reps: '8', seconds: null, filled: ['load', 'reps'] };
    expect(typeInto(filled, 'load', '65')).toEqual({ load: '65', reps: '8', seconds: null });
    // The load beside typed repetitions is still the pill's, until it is typed over.
    const beside = typeInto(filled, 'reps', '9');
    expect(beside).toEqual({ load: '60', reps: '9', seconds: null, loadTapped: true });
    expect(loadIsTapped(typeInto(beside, 'reps', '10'))).toBe(true);
    expect(loadIsTapped(typeInto(beside, 'load', '60'))).toBe(false);
  });
});
