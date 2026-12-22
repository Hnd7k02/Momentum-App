import { describe, expect, it } from 'vitest';
import { GYM_TREND } from '../../core/config/constants';
import { MUSCLE_STATE_IDS } from '../../core/gym/state';
import { MUSCLE_GROUPS } from '../../core/model';
import { createTranslator } from '../../i18n';
import { NBSP } from '../../i18n/typography';
import { shownAs } from '../gym/fixtures/overview';
import type { MuscleState } from '../gym/muscleState';
import { muscleCounts, muscleCountText } from './muscleCounts';

/** The ten groups, as many in each state as named. */
const groups = (states: Partial<Record<MuscleState, number>>) =>
  MUSCLE_STATE_IDS.flatMap((state) => Array.from({ length: states[state] ?? 0 }, () => state)).map((state, index) =>
    shownAs(MUSCLE_GROUPS[index]!, state, state === 'rising' ? 4 : state === 'falling' ? -4 : state === 'holding' ? 0 : null),
  );
const said = (states: Partial<Record<MuscleState, number>>) => muscleCounts(groups(states)).map(({ state, count }) => `${count} ${state}`);

describe('the counts on Home\'s stage', () => {
  it('counts what got better, what fell back and what is overdue', () => {
    expect(said({ rising: 3, holding: 2, falling: 1, overdue: 2, new: 1, untrained: 1 })).toEqual(['3 rising', '1 falling', '2 overdue']);
  });

  it('leaves out a state no group is in, and says what holds where there is room', () => {
    expect(said({ rising: 4, holding: 2, falling: 1, untrained: 3 })).toEqual(['4 rising', '2 holding', '1 falling']);
    expect(said({ holding: 3, new: 2, untrained: 5 })).toEqual(['3 holding', '2 new']);
  });

  it('never counts what is not trained, and is empty without any training', () => {
    expect(said({ untrained: 10 })).toEqual([]);
  });

  it('is never more than three', () => {
    for (const rising of [0, 1]) for (const falling of [0, 1]) for (const overdue of [0, 1]) {
      expect(said({ rising, falling, overdue, holding: 1, new: 1 }).length).toBeLessThanOrEqual(3);
    }
  });

  it('gives a dot the colour of the group that is furthest along on the body', () => {
    const heat = (...muscles: ReturnType<typeof shownAs>[]) => muscleCounts(muscles).map((entry) => entry.heat);
    // Just fallen and just overdue are amber, long overdue is red.
    expect(heat(shownAs('chest', 'falling', -2.6), shownAs('core', 'overdue', null, 0, GYM_TREND.OVERDUE_AFTER_DAY + 1))).toEqual([0, 0]);
    expect(heat(shownAs('back', 'overdue', null, 0, 16), shownAs('core', 'overdue', null, 0, GYM_TREND.OVERDUE_FULL_DAY))).toEqual([1]);
  });

  it('says a count in its own number', () => {
    const text = (state: MuscleState, count: number, language: 'de' | 'en' = 'de') =>
      muscleCountText({ state, count }, createTranslator(language)).replace(NBSP, ' ');
    expect([text('rising', 1), text('rising', 4)]).toEqual(['1 steigt', '4 steigen']);
    expect([text('holding', 1), text('holding', 2)]).toEqual(['1 hält', '2 halten']);
    expect([text('falling', 1), text('falling', 2)]).toEqual(['1 fällt', '2 fallen']);
    expect([text('overdue', 1), text('overdue', 2), text('new', 3)]).toEqual(['1 überfällig', '2 überfällig', '3 neu']);
    expect([text('rising', 1, 'en'), text('rising', 4, 'en'), text('overdue', 2, 'en')]).toEqual(['1 rising', '4 rising', '2 overdue']);
  });
});

it('before the first workout the stage names the session the rule speaks from', () => {
  expect(GYM_TREND.RISE_FROM_SESSIONS).toBe(2);
  expect(createTranslator('de')('home.first.hint')).toContain('Ab dem zweiten Mal');
  expect(createTranslator('en')('home.first.hint')).toContain('From the second time');
});
