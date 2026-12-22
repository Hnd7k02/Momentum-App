import { describe, expect, it } from 'vitest';
import type { ExerciseLoadType } from '../../core/model';
import { formatWeight, type WeightUnit } from '../../core/gym/weight';
import { NOTHING_TYPED, readRow, typeInto, type RowStart, type RowTyped } from './nextSet';
import { fillRow, pillsFor, type Pill } from './pills';

/** The pills under the open row (beside D251): a set filled in by tapping. */

const format = (grams: number, unit: WeightUnit) => formatWeight(grams, unit, ',');
const nothing: RowStart = { grams: null, reps: null, seconds: null, from: null };
const last = (grams: number, reps: number): RowStart => ({ grams, reps, seconds: null, from: 'last' });
const hold = (seconds: number): RowStart => ({ ...nothing, seconds, from: 'last' });

const row = (start: RowStart, loadType: ExerciseLoadType = 'external', unit: WeightUnit = 'kg') => ({
  loadType,
  start,
  unit,
  format,
  placeholder: {
    load: start.grams === null ? '' : format(start.grams, unit),
    reps: start.reps === null ? '' : String(start.reps),
    seconds: start.seconds === null ? '' : String(start.seconds),
  },
});
/** The fields after a row of taps. */
const tapped = (pills: Pill[], typed: RowTyped, to: ReturnType<typeof row>) => pills.reduce((all, pill) => fillRow(pill, all, to), typed);

describe('which pills a row offers', () => {
  it('the set again, one more, a little heavier — and the machine’s help is no step', () => {
    expect(pillsFor('external', last(60000, 8))).toEqual(['same', 'reps', 'load']);
    expect(pillsFor('bodyweight', last(0, 8))).toEqual(['same', 'reps', 'load']);
    expect(pillsFor('assisted', last(20000, 8))).toEqual(['same', 'reps']);
    expect(pillsFor('timed', hold(45))).toEqual(['same', 'seconds']);
  });

  it('none where nothing stands grey, or only what the exercise was before', () => {
    expect(pillsFor('external', nothing)).toEqual([]);
    expect(pillsFor('timed', nothing)).toEqual([]);
    // A hold that was logged with repetitions, and the other way round.
    expect(pillsFor('timed', last(0, 8))).toEqual([]);
    expect(pillsFor('bodyweight', hold(45))).toEqual([]);
  });
});

describe('«Wie zuletzt»', () => {
  it('fills the empty fields with the grey numbers', () => {
    expect(fillRow('same', NOTHING_TYPED, row(last(52500, 11)))).toEqual({ load: '52,5', reps: '11', seconds: null, filled: ['load', 'reps'] });
    expect(fillRow('same', NOTHING_TYPED, row(hold(45), 'timed'))).toEqual({ load: null, reps: null, seconds: '45', filled: ['seconds'] });
  });

  it('fills only the empty ones: what was typed stays', () => {
    const typed = typeInto(NOTHING_TYPED, 'load', '55');
    expect(fillRow('same', typed, row(last(52500, 11)))).toEqual({ load: '55', reps: '11', seconds: null, filled: ['reps'] });
    // Emptied again is empty.
    expect(fillRow('same', typeInto(typed, 'load', ' '), row(last(52500, 11)))).toMatchObject({ load: '52,5', reps: '11' });
  });

  it('changes nothing in a row that was typed completely: leaving it still stores it', () => {
    const typed: RowTyped = { load: '55', reps: '9', seconds: null };
    expect(fillRow('same', typed, row(last(52500, 11)))).toBe(typed);
  });

  it('takes a step back again, but nothing that was typed', () => {
    const to = row(last(52500, 11));
    expect(tapped(['reps', 'reps', 'same'], NOTHING_TYPED, to)).toMatchObject({ load: '52,5', reps: '11' });
    expect(tapped(['reps', 'load', 'same'], typeInto(NOTHING_TYPED, 'load', '50'), to)).toMatchObject({ reps: '11' });
  });
});

describe('a step', () => {
  it('counts from the grey number and fills the other field too', () => {
    expect(fillRow('reps', NOTHING_TYPED, row(last(52500, 11)))).toMatchObject({ load: '52,5', reps: '12', filled: ['load', 'reps'] });
    expect(fillRow('load', NOTHING_TYPED, row(last(52500, 11)))).toMatchObject({ load: '55', reps: '11' });
    expect(fillRow('seconds', NOTHING_TYPED, row(hold(45), 'timed'))).toMatchObject({ seconds: '50', filled: ['seconds'] });
  });

  it('counts from what stands in the field, tap after tap', () => {
    const to = row(last(52500, 11));
    expect(tapped(['load', 'load'], NOTHING_TYPED, to)).toMatchObject({ load: '57,5', reps: '11' });
    expect(tapped(['reps', 'load'], NOTHING_TYPED, to)).toMatchObject({ load: '55', reps: '12' });
    expect(fillRow('load', typeInto(NOTHING_TYPED, 'load', '60'), to)).toMatchObject({ load: '62,5', reps: '11' });
    expect(fillRow('reps', typeInto(NOTHING_TYPED, 'reps', '5'), to)).toMatchObject({ load: '52,5', reps: '6' });
  });

  it('is five pounds in pounds, and the first added weight on the body', () => {
    expect(fillRow('load', NOTHING_TYPED, row(last(61235, 8), 'external', 'lb'))).toMatchObject({ load: '140', reps: '8' });
    expect(fillRow('load', NOTHING_TYPED, row(last(0, 8), 'bodyweight'))).toMatchObject({ load: '2,5', reps: '8' });
  });
});

describe('what a filled row stores', () => {
  it('the exact grams of last time, whatever unit shows them', () => {
    // 60 kg stand grey as 132,28 lb; read as they show they would be 60 001 g.
    const to = row(last(60000, 5), 'external', 'lb');
    const filled = fillRow('same', NOTHING_TYPED, to);
    expect(filled.load).toBe('132,28');
    expect(readRow('external', filled, 'lb', 60000)).toEqual({ ok: true, values: { reps: 5, weightGrams: 60000 } });
    expect(readRow('external', fillRow('reps', NOTHING_TYPED, to), 'lb', 60000)).toEqual({ ok: true, values: { reps: 6, weightGrams: 60000 } });
  });

  it('knows that its last change was a tap, until something is typed', () => {
    const filled = fillRow('same', typeInto(NOTHING_TYPED, 'load', '55'), row(last(52500, 11)));
    expect(filled.filled).toEqual(['reps']);
    expect(typeInto(filled, 'reps', '10').filled).toBeUndefined();
  });

  it('knows a load that was tapped, whatever is typed or tapped beside it', () => {
    const tapped = typeInto(fillRow('same', NOTHING_TYPED, row(last(52500, 11))), 'reps', '10');
    expect(fillRow('reps', tapped, row(last(52500, 11)))).toEqual({ load: '52,5', reps: '11', seconds: null, filled: ['reps'], loadTapped: true });
    expect(fillRow('load', tapped, row(last(52500, 11)))).toEqual({ load: '55', reps: '10', seconds: null, filled: ['load'] });
  });
});
