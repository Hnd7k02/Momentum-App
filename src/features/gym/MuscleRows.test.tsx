import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '../../i18n/I18nProvider';
import { de } from '../../i18n/de';
import { en } from '../../i18n/en';
import type { Translator } from '../../i18n';
import { TODAY, overviewFrom, own, weekly } from './fixtures/overview';
import { toMuscleAnalytics } from './muscleAnalytics';
import { MuscleRows, lastTrainedText, rowSubParts } from './MuscleRows';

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
const trending = (percent: number): number[] => [100, 100, 100, 100, 100 + percent, 100 + percent];
const views = toMuscleAnalytics(
  overviewFrom([
    ...weekly('ex_chest_fly', trending(5), 2),
    ...weekly('ex_leg_extension', trending(-4), 14),
    ...weekly('ex_calf_raise', [60, 60], 1),
    ...weekly('ex_biceps_curl', [20], 0),
    // A rise after two sessions.
    ...weekly('ex_triceps_pushdown', [30, 33], 3),
    // Its green has gone back: two weeks without training.
    ...weekly('ex_lateral_raise', trending(5), 14),
    // Neglected: trained for weeks, and not for forty days.
    ...weekly('ex_cable_crunch', trending(5), 40),
    // Tried once, long ago.
    ...weekly('ex_wrist_curl', [15], 40, own('forearms')),
  ]),
);
const viewOf = (muscle: string) => views.find((view) => view.id === muscle)!;

describe('rowSubParts', () => {
  const sub = (muscle: string, language: 'de' | 'en' = 'de') =>
    rowSubParts(viewOf(muscle), TODAY, translator(language === 'de' ? de : (en as typeof de)));

  it('says when a group with a figure was last trained, and nothing else', () => {
    expect(sub('chest')).toEqual(['vor 2 Tagen']);
    expect(sub('quadriceps')).toEqual(['vor 14 Tagen']);
    // Two sessions, and a figure already: the number of them is no news.
    expect(viewOf('triceps')).toMatchObject({ state: 'rising', exerciseDays: 2 });
    expect(sub('triceps')).toEqual(['vor 3 Tagen']);
  });

  it('says it of an overdue group in the same words', () => {
    expect(sub('core')).toEqual(['vor 40 Tagen']);
    expect(sub('core', 'en')).toEqual(['40 days ago']);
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

describe('the rows', () => {
  const row = (muscle: string, detail = false) =>
    renderToStaticMarkup(
      <I18nProvider language="de" setLanguage={() => undefined}>
        <MuscleRows views={[viewOf(muscle)]} today={TODAY} selected={null} onSelect={() => undefined} detail={detail} />
      </I18nProvider>,
    );
  /** What the eye reads: without what is only spoken. */
  const seen = (html: string) => html.replace(/<span class="visually-hidden">.*?<\/span>/g, '').replace(/<svg.*?<\/svg>/g, '').replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');

  it('says an overdue group in its word and since when — on Home\'s card too', () => {
    expect(seen(row('core'))).toBe('|Rumpf|vor 40 Tagen|überfällig|');
    expect(seen(row('core', true))).toBe('|Rumpf|vor 40 Tagen|überfällig|');
    expect(row('core')).not.toContain('class="spark"');
    // The other rows of Home's card are one line.
    expect(seen(row('chest'))).toBe(`|Brust|+5,0\u00A0%|`);
    expect(seen(row('chest', true))).toBe(`|Brust|vor 2 Tagen|+5,0\u00A0%|`);
  });

  it('says once that a group is not trained: to a screen reader too', () => {
    const spoken = (html: string) => html.replace(/<span aria-hidden="true">.*?<\/span>/g, '').replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
    expect(spoken(row('hamstringsGlutes', true))).toBe('|Beinbeuger und Gesäss|noch nicht trainiert|');
    // Home's card has no line under the name: there the word is said.
    expect(spoken(row('hamstringsGlutes'))).toBe('|Beinbeuger und Gesäss|nicht trainiert|');
  });

  it('says of a rise whose green goes back that it does, and is neutral once it has gone', () => {
    expect(row('chest')).toContain('<span class="visually-hidden">steigt</span>');
    expect(row('chest')).not.toContain('data-faded');
    expect(viewOf('shoulders')).toMatchObject({ state: 'rising', fade: 1 });
    expect(row('shoulders')).toContain('<span class="visually-hidden">steigt, Farbe verblasst</span>');
    expect(row('shoulders')).toContain('data-faded=""');
  });
});
