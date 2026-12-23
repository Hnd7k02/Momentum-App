import { describe, expect, it } from 'vitest';
import type { ExerciseLoadType } from '../../core/model';
import { formatWeight, type WeightUnit } from '../../core/gym/weight';
import { createTranslator } from '../../i18n';
import type { LastSet } from '../../storage/services/gymService';
import { lastSetsText } from './lastTime';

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
