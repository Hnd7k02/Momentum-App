import { describe, expect, it } from 'vitest';
import { formatWeight } from '../../core/gym/weight';
import { createTranslator } from '../../i18n';
import { enteredSetText, loadSign, scoredSetText, type WeightWords } from './setText';

/** A set in words (question 20, D205): the load first, and one place that writes it. */

const words = (language: 'de' | 'en') => ({
  t: createTranslator(language),
  weights: {
    label: (unit) => unit,
    format: (grams, unit = 'kg') => formatWeight(grams, unit, language === 'de' ? ',' : '.'),
  } satisfies WeightWords,
});
const plain = (text: string) => text.replace(/ /g, ' ');

describe('a set as it was entered', () => {
  it('names the load first, with the decimal mark of the language', () => {
    const set = { loadType: 'external' as const, weightGrams: 62500, reps: 8, unit: 'kg' as const };
    expect(plain(enteredSetText(set, words('de')))).toBe('62,5 kg × 8');
    expect(plain(enteredSetText(set, words('en')))).toBe('62.5 kg × 8');
  });

  it('gives what is added to the body its plus and the machine’s help its minus', () => {
    expect(loadSign('external')).toBe('');
    expect(plain(enteredSetText({ loadType: 'bodyweight', weightGrams: 5000, reps: 5, unit: 'kg' }, words('de')))).toBe('+5 kg × 5');
    expect(plain(enteredSetText({ loadType: 'assisted', weightGrams: 25000, reps: 6, unit: 'kg' }, words('de')))).toBe('−25 kg × 6');
  });

  it('is the very number that was typed, in the unit it was typed in', () => {
    // 135 lb are 61 235 g, and are 135 lb again.
    expect(plain(enteredSetText({ loadType: 'external', weightGrams: 61235, reps: 8, unit: 'lb' }, words('de')))).toBe('135 lb × 8');
  });

  it('drops the unit where it stands beside the line already', () => {
    expect(plain(enteredSetText({ loadType: 'external', weightGrams: 80000, reps: 8, unit: 'kg' }, words('de'), false))).toBe('80 × 8');
  });

  it('is its seconds for a hold', () => {
    expect(plain(enteredSetText({ loadType: 'timed', weightGrams: 0, reps: 0, seconds: 60, unit: 'kg' }, words('de')))).toBe('60 Sek.');
    expect(plain(enteredSetText({ loadType: 'timed', weightGrams: 0, reps: 0, seconds: 60, unit: 'kg' }, words('en')))).toBe('60 s');
  });
});

describe('a set as it was scored', () => {
  it('is the effective load in the exercise’s unit, or the seconds', () => {
    expect(plain(scoredSetText({ reps: 5, weightGrams: 83400 }, 'kg', words('de')))).toBe('83,4 kg × 5');
    expect(plain(scoredSetText({ reps: 0, weightGrams: 0, seconds: 45 }, 'kg', words('de')))).toBe('45 Sek.');
  });
});
