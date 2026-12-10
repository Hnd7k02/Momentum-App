import { describe, expect, it } from 'vitest';
import { createTranslator } from '../../i18n';
import { milestoneMarkText, repsText } from './milestoneText';

/** A milestone's mark in words: one place, read by «Erfolge» and by the closing (K5). */

const de = createTranslator('de');
const en = createTranslator('en');
/** A number and its unit are held together by a no-break space; the tests read plain words. */
const plain = (text: string) => text.replace(/\u00a0/g, ' ');

describe('a number of repetitions in words', () => {
  it('is «Wdh.» in German whatever the number', () => {
    expect(plain(repsText(1, de))).toBe('1 Wdh.');
    expect(plain(repsText(3, de))).toBe('3 Wdh.');
  });

  it('is one rep and several reps in English (D241)', () => {
    expect(plain(repsText(1, en))).toBe('1 rep');
    expect(plain(repsText(0, en))).toBe('0 reps');
    expect(plain(repsText(12, en))).toBe('12 reps');
  });
});

describe('a milestone’s mark', () => {
  it('names a load in kilograms', () => {
    expect(plain(milestoneMarkText({ kind: 'load', mark: 100, series: 'bench' }, de, ','))).toBe('100 kg');
  });

  it('names a mark of one repetition in the singular — and the first muscle-up as the first', () => {
    expect(plain(milestoneMarkText({ kind: 'reps', mark: 1, series: 'pullUps' }, en, '.'))).toBe('1 rep');
    expect(plain(milestoneMarkText({ kind: 'reps', mark: 10, series: 'pullUps' }, en, '.'))).toBe('10 reps');
    expect(plain(milestoneMarkText({ kind: 'reps', mark: 1, series: 'muscleUp' }, en, '.'))).toBe('the first');
    expect(plain(milestoneMarkText({ kind: 'reps', mark: 1, series: 'muscleUp' }, de, ','))).toBe('der erste');
  });

  it('writes a relative mark with the decimal mark of the language', () => {
    expect(plain(milestoneMarkText({ kind: 'relative', mark: 15, series: 'benchRelative' }, de, ','))).toBe('1,5× Körpergewicht');
    expect(plain(milestoneMarkText({ kind: 'relative', mark: 20, series: 'benchRelative' }, en, '.'))).toBe('2× body weight');
  });

  it('counts one week and several', () => {
    expect(plain(milestoneMarkText({ kind: 'streak', mark: 1, series: 'streak' }, de, ','))).toBe('1 Woche');
    expect(plain(milestoneMarkText({ kind: 'streak', mark: 12, series: 'streak' }, en, '.'))).toBe('12 weeks');
  });
});
