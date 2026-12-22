import { describe, expect, it } from 'vitest';
import { MUSCLE_GROUPS } from '../../core/model';
import { NO_STATUS, shownTenths } from '../../core/gym/state';
import { addDays } from '../../core/dates';
import { TODAY, overviewFrom, weekly } from './fixtures/overview';
import { createTranslator } from '../../i18n';
import {
  NOTHING_SHOWN,
  comparedText,
  roundShown,
  shownChangeText,
  shownPerformance,
  shownTrendOfChange,
  strongestOf,
} from './muscleState';

/**
 * How the screens read the one rule.
 *
 * The rule itself — the rounding, the band, the six states, the fading —
 * is the core's and is held at its edges in `core/gym/state.test.ts`. What
 * is held here is that this file adds nothing to it: every figure and
 * state it hands on is the core's, under the core's own names.
 */

const NBSP = ' ';

/** Six sessions whose trend is `percent`: four at 100 kg, two at 100 kg + percent. */
const trending = (percent: number): number[] => [100, 100, 100, 100, 100 + percent, 100 + percent];

describe('a figure as it is printed', () => {
  it('has one decimal, a sign, a real minus and an unbreakable space before the percent sign', () => {
    expect(shownChangeText(4.2, 'de')).toBe(`+4,2${NBSP}%`);
    expect(shownChangeText(-2.4, 'de')).toBe(`−2,4${NBSP}%`);
    expect(shownChangeText(0, 'de')).toBe(`0,0${NBSP}%`);
    expect(shownChangeText(4.2, 'en')).toBe(`+4.2${NBSP}%`);
    expect(shownChangeText(null, 'de')).toBeNull();
  });

  it('prints the tenths the rule decided on, never a rounding of its own', () => {
    for (const change of [2.04, 2.05, -2.05, -2.04, 0.04, -0.04, 7.95, 12.349]) {
      const tenths = shownTenths(change)!;
      expect(roundShown(change)).toBe(tenths / 10);
      const text = shownChangeText(change, 'en')!;
      expect(text.replace('−', '-').replace('+', '').replace(`${NBSP}%`, '')).toBe((tenths / 10).toFixed(1));
    }
    // A fall that rounds to nought is nought, without a minus.
    expect(shownChangeText(-0.04, 'de')).toBe(`0,0${NBSP}%`);
  });

  it('reads the direction by the core\'s band: from +1,8 % and from −2,1 %', () => {
    expect(shownTrendOfChange(1.7)).toBe('holding');
    expect(shownTrendOfChange(1.8)).toBe('rising');
    expect(shownTrendOfChange(-2.0)).toBe('holding');
    expect(shownTrendOfChange(-2.1)).toBe('falling');
    // The band is on the shown tenths: 1,74 shows as 1,7 and holds.
    expect(shownTrendOfChange(1.74)).toBe('holding');
    expect(shownTrendOfChange(1.75)).toBe('rising');
    expect(shownTrendOfChange(null)).toBeNull();
  });
});

describe('what a figure compares, in words', () => {
  const said = (early: boolean, against: number, sessions: number) =>
    comparedText({ early, against, sessions }, createTranslator('de'));

  it('names the sessions of both sides', () => {
    expect(said(false, 4, 12)).toBe('Letzte 2 Einheiten gegen die 4 davor');
    expect(said(false, 2, 4)).toBe('Letzte 2 Einheiten gegen die 2 davor');
  });

  it('says of an early rise that it stands on the first sessions — of all, or of the comparable ones', () => {
    expect(said(true, 1, 2)).toBe('Gegen deine ersten Einheiten');
    // Nine sessions, and only two of them at a similar place in the workout.
    expect(said(true, 1, 9)).toBe('Gegen die ersten vergleichbaren Einheiten');
  });
});

describe('what the screens show', () => {
  // Chest rising, quadriceps falling, hamstrings holding, calves new, core overdue, the rest untrained.
  const overview = overviewFrom([
    ...weekly('ex_chest_fly', trending(5)),
    ...weekly('ex_leg_extension', trending(-4)),
    ...weekly('ex_leg_curl', trending(1)),
    ...weekly('ex_calf_raise', [60, 60]),
    // Trained for weeks, and neglected since.
    ...weekly('ex_cable_crunch', trending(5), 40),
  ]);
  const shown = shownPerformance(overview.status);
  const by = new Map(shown.muscles.map((entry) => [entry.muscle, entry]));

  it('hands on every group in the order of the model, each with the core\'s status', () => {
    expect(shown.muscles.map((entry) => entry.muscle)).toEqual(MUSCLE_GROUPS);
    for (const entry of shown.muscles) {
      const status = overview.status.muscles.find((candidate) => candidate.muscle === entry.muscle)!;
      expect(entry.status).toBe(status);
      expect(entry.state).toBe(status.state);
      expect(entry.change).toBe(status.change);
      expect(entry.fade).toBe(status.fade);
      expect(entry.exerciseDays).toBe(status.sessions);
      expect(entry.compared).toBe(status.compared > 0);
    }
  });

  it('gives each of the six states its name', () => {
    expect(by.get('chest')).toMatchObject({ state: 'rising', compared: true, exerciseDays: 6 });
    expect(by.get('quadriceps')).toMatchObject({ state: 'falling', compared: true });
    expect(by.get('hamstringsGlutes')).toMatchObject({ state: 'holding', compared: true });
    expect(by.get('calves')).toMatchObject({ state: 'new', change: null, compared: false, exerciseDays: 2 });
    expect(by.get('core')).toMatchObject({ state: 'overdue', change: null, fade: 0 });
    expect(by.get('core')!.status.idleDays).toBe(40);
    expect(by.get('forearms')).toMatchObject({ state: 'untrained', change: null, exerciseDays: 0 });
  });

  it('"gewertet" is exactly the groups that print a figure', () => {
    expect(shown.rated).toEqual(['chest', 'quadriceps', 'hamstringsGlutes']);
    expect(shown.muscles.filter((entry) => entry.change !== null).map((entry) => entry.muscle)).toEqual(shown.rated);
  });

  it('the trend above is the core\'s: the mean of the rated groups, and its direction by the band', () => {
    expect(shown.change).toBe(overview.status.change);
    expect(shown.change).toBeCloseTo((5 - 4 + 1) / 3, 9);
    expect(shown.trend).toBe('holding');
    expect(shown.strongest).toBe('chest');
  });

  it('«Stärkster» is the group the core named, with the figure its row prints', () => {
    const strongest = strongestOf(shown)!;
    expect(strongest).toBe(by.get('chest'));
    expect(strongest.state).toBe('rising');
    expect(shownChangeText(strongest.change, 'de')).toBe(`+5,0${NBSP}%`);
  });

  it('with no rated group there is no trend, no figure and no strongest', () => {
    const none = shownPerformance(overviewFrom(weekly('ex_calf_raise', [60, 60, 60])).status);
    expect(none.rated).toEqual([]);
    expect(none.change).toBeNull();
    expect(none.trend).toBeNull();
    expect(none.strongest).toBeNull();
  });

  it('names no strongest where nothing rises', () => {
    const falling = shownPerformance(overviewFrom(weekly('ex_leg_extension', trending(-4))).status);
    expect(falling.rated).toEqual(['quadriceps']);
    expect(falling.strongest).toBeNull();
    expect(strongestOf(falling)).toBeNull();
    expect(strongestOf(NOTHING_SHOWN)).toBeNull();
  });

  it('carries the fading of a rise nobody kept up', () => {
    // Last trained twelve days ago: halfway back to neutral.
    const idle = shownPerformance(overviewFrom(weekly('ex_chest_fly', trending(5), 12)).status);
    const chest = idle.muscles.find((entry) => entry.muscle === 'chest')!;
    expect(chest).toMatchObject({ state: 'rising', fade: 0.5 });
    expect(chest.status.lastTrained).toBe(addDays(TODAY, -12));
  });

  it('does not change what it is given', () => {
    const before = JSON.stringify(overview.status);
    shownPerformance(overview.status);
    expect(JSON.stringify(overview.status)).toBe(before);
  });
});

describe('nothing trained', () => {
  it('is ten untrained groups and nothing rated', () => {
    expect(NOTHING_SHOWN.muscles).toHaveLength(MUSCLE_GROUPS.length);
    expect(NOTHING_SHOWN.muscles.every((entry) => entry.state === 'untrained' && entry.change === null)).toBe(true);
    expect(NOTHING_SHOWN.rated).toEqual([]);
    expect(NOTHING_SHOWN.change).toBeNull();
    expect(NOTHING_SHOWN).toEqual(shownPerformance(NO_STATUS));
  });
});
