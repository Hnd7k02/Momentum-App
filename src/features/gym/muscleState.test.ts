import { describe, expect, it } from 'vitest';
import { MUSCLE_GROUPS } from '../../core/model';
import { NO_STATUS, shownTenths, type MuscleStateId } from '../../core/gym/state';
import { addDays } from '../../core/dates';
import { TODAY, overviewFrom, weekly } from './fixtures/overview';
import {
  NOTHING_SHOWN,
  drawnAs,
  roundShown,
  shownChangeText,
  shownPerformance,
  shownTrendOfChange,
} from './muscleState';

/**
 * How the screens of WP3 read the one rule until block 2b.
 *
 * The rule itself — the rounding, the band, the five states, the fading —
 * is the core's and is held at its edges in `core/gym/state.test.ts`. What
 * is held here is that this file adds nothing to it: every figure and
 * state it hands on is the core's, under the names the body still draws by.
 */

const NBSP = ' ';

/** Six sessions whose trend is `percent`: three at 100 kg, three at 100 kg + percent. */
const trending = (percent: number): number[] => [100, 100, 100, 100 + percent, 100 + percent, 100 + percent];

describe('the names the body draws by', () => {
  it('maps the five states one to one', () => {
    const states: MuscleStateId[] = ['rising', 'holding', 'falling', 'new', 'untrained'];
    expect(states.map(drawnAs)).toEqual(['improved', 'unchanged', 'declined', 'awaitingBaseline', 'noData']);
    expect(new Set(states.map(drawnAs)).size).toBe(states.length);
  });
});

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

  it('reads the direction by the core\'s band: beyond ±2,0 %', () => {
    expect(shownTrendOfChange(2.0)).toBe('unchanged');
    expect(shownTrendOfChange(2.1)).toBe('improved');
    expect(shownTrendOfChange(-2.0)).toBe('unchanged');
    expect(shownTrendOfChange(-2.1)).toBe('declined');
    // The band is on the shown tenths: 2,04 shows as 2,0 and holds.
    expect(shownTrendOfChange(2.04)).toBe('unchanged');
    expect(shownTrendOfChange(2.05)).toBe('improved');
    expect(shownTrendOfChange(null)).toBeNull();
  });
});

describe('what the screens show', () => {
  // Chest rising, quadriceps falling, hamstrings holding, calves new, the rest untrained.
  const overview = overviewFrom([
    ...weekly('ex_chest_fly', trending(5)),
    ...weekly('ex_leg_extension', trending(-4)),
    ...weekly('ex_leg_curl', trending(1)),
    ...weekly('ex_calf_raise', [60, 60]),
    // Trained long ago: no state but «nicht trainiert».
    ...weekly('ex_cable_crunch', trending(5), 40),
  ]);
  const shown = shownPerformance(overview.status);
  const by = new Map(shown.muscles.map((entry) => [entry.muscle, entry]));

  it('hands on every group in the order of the model, each with the core\'s status', () => {
    expect(shown.muscles.map((entry) => entry.muscle)).toEqual(MUSCLE_GROUPS);
    for (const entry of shown.muscles) {
      const status = overview.status.muscles.find((candidate) => candidate.muscle === entry.muscle)!;
      expect(entry.status).toBe(status);
      expect(entry.state).toBe(drawnAs(status.state));
      expect(entry.change).toBe(status.change);
      expect(entry.fade).toBe(status.fade);
      expect(entry.exerciseDays).toBe(status.sessions);
      expect(entry.compared).toBe(status.compared > 0);
    }
  });

  it('gives each of the five states its name', () => {
    expect(by.get('chest')).toMatchObject({ state: 'improved', compared: true, exerciseDays: 6 });
    expect(by.get('quadriceps')).toMatchObject({ state: 'declined', compared: true });
    expect(by.get('hamstringsGlutes')).toMatchObject({ state: 'unchanged', compared: true });
    expect(by.get('calves')).toMatchObject({ state: 'awaitingBaseline', change: null, compared: false, exerciseDays: 2 });
    expect(by.get('core')).toMatchObject({ state: 'noData', change: null, fade: 1 });
    expect(by.get('forearms')).toMatchObject({ state: 'noData', change: null, exerciseDays: 0 });
  });

  it('"gewertet" is exactly the groups that print a figure', () => {
    expect(shown.rated).toEqual(['chest', 'quadriceps', 'hamstringsGlutes']);
    expect(shown.muscles.filter((entry) => entry.change !== null).map((entry) => entry.muscle)).toEqual(shown.rated);
  });

  it('the trend above is the core\'s: the mean of the rated groups, and its direction by the band', () => {
    expect(shown.change).toBe(overview.status.change);
    expect(shown.change).toBeCloseTo((5 - 4 + 1) / 3, 9);
    expect(shown.trend).toBe('unchanged');
    expect(shown.strongest).toBe('chest');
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
  });

  it('carries the fading of a group that has not been trained for a while', () => {
    // Last trained sixteen days ago: (16 − 10) ÷ 11 of the way back.
    const idle = shownPerformance(overviewFrom(weekly('ex_chest_fly', trending(5), 16)).status);
    const chest = idle.muscles.find((entry) => entry.muscle === 'chest')!;
    expect(chest.state).toBe('improved');
    expect(chest.fade).toBeCloseTo(6 / 11, 12);
    expect(chest.status.lastTrained).toBe(addDays(TODAY, -16));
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
    expect(NOTHING_SHOWN.muscles.every((entry) => entry.state === 'noData' && entry.change === null)).toBe(true);
    expect(NOTHING_SHOWN.rated).toEqual([]);
    expect(NOTHING_SHOWN.change).toBeNull();
    expect(NOTHING_SHOWN).toEqual(shownPerformance(NO_STATUS));
  });
});
