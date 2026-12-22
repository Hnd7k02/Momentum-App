import { describe, expect, it } from 'vitest';
import type { MuscleGroup } from '../../core/model';
import { translate } from '../../i18n';
import type { Translator } from '../../i18n';
import { planChoiceText, planMetaText, suggestedPlanName } from './planSummary';

const de: Translator = (key, params) => translate('de', key, params);
const en: Translator = (key, params) => translate('en', key, params);
const plain = (text: string) => text.replace(/\u00a0/g, ' ');
const lines = (count: number) => ({
  exercises: Array.from({ length: count }, (_, order) => ({ exerciseId: `ex_${order}`, name: '', order })),
});

describe('the name of a plan nobody has named', () => {
  const cases: readonly [string, readonly MuscleGroup[], string, string][] = [
    ['one group', ['chest'], 'Brust', 'Chest'],
    ['two groups, in the order they are trained', ['back', 'biceps'], 'Rücken und Bizeps', 'Back and Biceps'],
    ['legs are one thing, however many groups they are', ['quadriceps', 'hamstringsGlutes', 'calves'], 'Beine', 'Legs'],
    ['legs and one more', ['quadriceps', 'calves', 'core'], 'Beine und Rumpf', 'Legs and Core'],
    ['three and more above the hip', ['chest', 'shoulders', 'triceps'], 'Oberkörper', 'Upper body'],
    ['everything', ['chest', 'back', 'quadriceps', 'core'], 'Mein Plan', 'My plan'],
    ['nothing that is known', [], 'Mein Plan', 'My plan'],
  ];
  it.each(cases)('%s', (_, groups, german, english) => {
    expect(suggestedPlanName(groups, [], de)).toBe(german);
    expect(suggestedPlanName(groups, [], en)).toBe(english);
  });

  it('is numbered where another plan carries it, however that one is written', () => {
    expect(suggestedPlanName(['chest'], ['brust '], de)).toBe('Brust 2');
    expect(suggestedPlanName(['chest'], ['Brust', 'Brust 2', 'Brust 4'], de)).toBe('Brust 3');
    expect(suggestedPlanName(['chest'], ['Brust und Trizeps'], de)).toBe('Brust');
  });
});

describe('what stands under a plan’s name', () => {
  it('says when it was last started, and that it never was', () => {
    expect(plain(planMetaText(lines(6), undefined, '2026-10-14', de))).toBe('6 Übungen · noch nie gestartet');
    expect(plain(planMetaText(lines(1), '2026-10-14', '2026-10-14', de))).toBe('1 Übung · zuletzt heute');
    expect(plain(planMetaText(lines(4), '2026-10-11', '2026-10-14', de))).toBe('4 Übungen · zuletzt vor 3 Tagen');
  });

  it('says what it trains where a workout is chosen, until it was started once', () => {
    const push: MuscleGroup[] = ['chest', 'shoulders', 'triceps'];
    const says = (last: string | undefined, groups: MuscleGroup[], t = de) => plain(planChoiceText(lines(7), last, groups, '2026-10-14', t));
    expect(says(undefined, push)).toBe('7 Übungen · Brust, Schultern, Trizeps');
    expect(says(undefined, push, en)).toBe('7 exercises · Chest, Shoulders, Triceps');
    expect(says('2026-10-12', push)).toBe('7 Übungen · zuletzt vor 2 Tagen');
    // An exercise nobody can resolve names no group: the line says what it said before.
    expect(says(undefined, [])).toBe('7 Übungen · noch nie gestartet');
  });

  it('says only that it is empty where there is nothing to start', () => {
    expect(planMetaText(lines(0), undefined, '2026-10-14', de)).toBe('Noch keine Übung');
  });
});
