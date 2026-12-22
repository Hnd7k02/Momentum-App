import { describe, expect, it } from 'vitest';
import { de } from '../../i18n/de';
import { en } from '../../i18n/en';
import type { Translator } from '../../i18n';
import { TODAY, overviewFrom, own, weekly } from './fixtures/overview';
import { toMuscleAnalytics } from './muscleAnalytics';
import { lastTrainedText, rowSubParts } from './MuscleRows';

const translator = (catalogue: typeof de): Translator =>
  ((key, params) => {
    const text = catalogue[key as keyof typeof de] as string;
    return params ? text.replace(/\{(\w+)\}/g, (_, name) => String(params[name])) : text;
  }) as Translator;

/**
 * Recency is a difference of two local calendar days, never a conversion of
 * a moment: a session logged at 23:29 carries that day's key and reads as
 * "heute" on the day it happened.
 */
describe('lastTrainedText', () => {
  const t = translator(de);

  it('says today, yesterday, or how many days ago', () => {
    // Lower case, as the line under a name is written (mockup 08).
    expect(lastTrainedText('2026-06-15', '2026-06-15', t)).toBe('heute');
    expect(lastTrainedText('2026-06-14', '2026-06-15', t)).toBe('gestern');
    expect(lastTrainedText('2026-06-13', '2026-06-15', t)).toBe('vor 2 Tagen');
    expect(lastTrainedText('2026-05-15', '2026-06-15', t)).toBe('vor 31 Tagen');
  });

  it('says nothing where nothing was trained', () => {
    expect(lastTrainedText(null, '2026-06-15', t)).toBeNull();
  });

  it('crosses a month, a year and the March clock change without drifting', () => {
    expect(lastTrainedText('2025-12-31', '2026-01-01', t)).toBe('gestern');
    expect(lastTrainedText('2026-03-28', '2026-03-29', t)).toBe('gestern');
    expect(lastTrainedText('2026-02-28', '2026-03-01', t)).toBe('gestern');
  });

  it('reads in English too', () => {
    const e = translator(en as typeof de);
    expect(lastTrainedText('2026-06-15', '2026-06-15', e)).toBe('today');
    expect(lastTrainedText('2026-06-12', '2026-06-15', e)).toBe('3 days ago');
  });
});

/**
 * The line under a group's name in «Alle Muskelgruppen» (contract §7): the
 * absences are kept apart, and none of them is a number the row computes —
 * every one is read from the view the rule made.
 */
describe('rowSubParts', () => {
  const trending = (percent: number): number[] => [100, 100, 100, 100, 100 + percent, 100 + percent];
  const views = toMuscleAnalytics(
    overviewFrom([
      ...weekly('ex_chest_fly', trending(5), 2),
      ...weekly('ex_leg_extension', trending(-4), 14),
      ...weekly('ex_calf_raise', [60, 60], 1),
      ...weekly('ex_biceps_curl', [20], 0),
      // Neglected: trained for weeks, and not for forty days.
      ...weekly('ex_cable_crunch', trending(5), 40),
      // Tried once, long ago.
      ...weekly('ex_wrist_curl', [15], 40, own('forearms')),
    ]),
  );
  const sub = (muscle: string, language: 'de' | 'en' = 'de') =>
    rowSubParts(views.find((view) => view.id === muscle)!, TODAY, translator(language === 'de' ? de : (en as typeof de)), language);

  it('says when a group with a figure was last trained', () => {
    expect(sub('chest')).toEqual(['vor 2 Tagen']);
    expect(sub('quadriceps')).toEqual(['vor 14 Tagen']);
  });

  it('names the day of a neglected group: how long ago stands at the end of its row', () => {
    expect(sub('core')).toEqual(['zuletzt 30. Okt.']);
    expect(sub('core', 'en')).toEqual(['last 30 Oct']);
  });

  it('counts the sessions of a group that is «neu»', () => {
    expect(sub('calves')).toEqual(['gestern', '2\u00A0Einheiten']);
    expect(sub('biceps')).toEqual(['heute', '1\u00A0Einheit']);
  });

  it('keeps never trained and only tried apart', () => {
    expect(sub('forearms')).toEqual(['nicht trainiert']);
    expect(sub('hamstringsGlutes')).toEqual(['noch nicht trainiert']);
  });
});
