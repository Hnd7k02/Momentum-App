import { describe, expect, it } from 'vitest';
import type { ExerciseLoadType } from '../../core/model';
import { formatWeight, type WeightUnit } from '../../core/gym/weight';
import { createTranslator } from '../../i18n';
import type { LastSet } from '../../storage/services/gymService';
import { standingOf } from './exerciseState';
import { comingText, lastSetsText } from './lastTime';

/** Last time, in the workout's own lines. */

const wordsOf = (language: 'de' | 'en') => ({
  t: createTranslator(language),
  weights: {
    format: (grams: number, unit: WeightUnit) => formatWeight(grams, unit, language === 'de' ? ',' : '.'),
    label: (unit: WeightUnit) => unit,
  },
});
const words = wordsOf('de');
/** A text as it reads: a no-break space is a space. */
const plain = (text: string) => text.replace(/\u00a0/g, ' ');
const set = (kg: number, reps: number, weightUnit: WeightUnit = 'kg'): LastSet => ({ weightGrams: Math.round(kg * 1000), reps, weightUnit });
const line = (loadType: ExerciseLoadType, sets: LastSet[], unit: WeightUnit = 'kg', said = words) => plain(lastSetsText(loadType, sets, unit, said));

describe('«Zuletzt»', () => {
  it('says the same load once, with its unit', () => {
    expect(line('external', [set(52.5, 11), set(52.5, 10), set(52.5, 10)])).toBe('52,5 kg × 11, 10, 10');
    expect(line('external', [set(52.5, 11)])).toBe('52,5 kg × 11');
    expect(line('bodyweight', [set(5, 8), set(5, 7)])).toBe('+5 kg × 8, 7');
    expect(line('assisted', [set(20, 8), set(20, 8)])).toBe('−20 kg × 8, 8');
    expect(line('external', [set(52.5, 11), set(52.5, 10)], 'kg', wordsOf('en'))).toBe('52.5 kg × 11, 10');
  });

  it('says each load where they differ; the unit stands on the switch beside it', () => {
    expect(line('external', [set(80, 8), set(82.5, 6)])).toBe('80 × 8, 82,5 × 6');
    expect(line('bodyweight', [set(0, 8), set(5, 6)])).toBe('8 Wdh., +5 × 6');
  });

  it('says the unit of a set typed in the other one', () => {
    const pounds = { weightGrams: 61235, reps: 8, weightUnit: 'lb' as const };
    expect(line('external', [pounds, pounds])).toBe('135 lb × 8, 8');
    expect(line('external', [set(60, 8), pounds])).toBe('60 × 8, 135 lb × 8');
  });

  it('says the body alone as its repetitions, and a hold as its seconds', () => {
    expect(line('bodyweight', [set(0, 10), set(0, 8), set(0, 8)])).toBe('10, 8, 8 Wdh.');
    expect(line('bodyweight', [set(0, 1)])).toBe('1 Wdh.');
    const held = (seconds: number): LastSet => ({ weightGrams: 0, reps: 0, seconds });
    expect(line('timed', [held(60), held(55), held(45)])).toBe('60, 55, 45 Sek.');
    // Logged before the exercise was held for time.
    expect(line('timed', [set(0, 12)])).toBe('12 Wdh.');
  });
});

describe('the second line under «Als Nächstes»', () => {
  const coming = (loadType: ExerciseLoadType, last: LastSet[], today = 0, warmUps = 0, said = words) => {
    const entry = {
      exercise: { id: 'a', loadType },
      sets: Array.from({ length: today + warmUps }, (_, at) => ({ id: `${at}`, ...(at < warmUps ? { warmUp: true } : {}) })),
      lastRecorded: last.length === 0 ? null : { date: '2026-10-07', sets: last },
      unit: null,
    } as never;
    return plain(comingText(entry, standingOf(entry, false), 'kg', said));
  };

  it('says how many sets, and the first of last time', () => {
    expect(coming('external', [set(60, 10), set(60, 9), set(57.5, 9)])).toBe('3 Sätze · zuletzt 60 kg × 10');
    expect(coming('external', [set(60, 10)])).toBe('1 Satz · zuletzt 60 kg × 10');
    expect(coming('bodyweight', [set(0, 8), set(0, 7), set(0, 6)])).toBe('3 Sätze · zuletzt 8 Wdh.');
    expect(coming('bodyweight', [set(5, 8), set(5, 7)])).toBe('2 Sätze · zuletzt +5 kg × 8');
    expect(coming('timed', [{ weightGrams: 0, reps: 0, seconds: 45 }])).toBe('1 Satz · zuletzt 45 Sek.');
    expect(coming('external', [set(60, 10), set(60, 10)], 0, 0, wordsOf('en'))).toBe('2 sets · last time 60 kg × 10');
  });

  it('says that an exercise is new', () => {
    expect(coming('external', [])).toBe('Noch nie gemacht');
  });

  it('says how far a begun one is: a warm-up is none of its sets', () => {
    expect(coming('external', [set(60, 10), set(60, 9), set(60, 9)], 2)).toBe('2 von 3 Sätzen');
    expect(coming('external', [set(60, 10), set(60, 9), set(60, 9)], 1, 1)).toBe('1 von 3 Sätzen');
    expect(coming('external', [set(60, 10)], 0, 1)).toBe('0 von 1 Satz');
    expect(coming('external', [], 0, 1)).toBe('1 Satz');
  });
});
