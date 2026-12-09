import { describe, expect, it } from 'vitest';
import { overviewFrom, weekly } from './fixtures/overview';
import { strongestOf } from './MuscleStrip';
import { shownPerformance } from './muscleState';

/**
 * The third cell of the metrics strip: «Stärkster». The strip chooses
 * nothing — the group is the core's (`GymStatus.strongest`, K3), and what
 * is held here is that the strip prints that group with its own figure.
 */

/** Six sessions whose trend is `percent`: three at 100 kg, three at 100 kg + percent. */
const trending = (percent: number): number[] => [100, 100, 100, 100 + percent, 100 + percent, 100 + percent];

const shownOf = (logs: Parameters<typeof overviewFrom>[0]) => shownPerformance(overviewFrom(logs).status);

describe('the strongest group', () => {
  it('is the rising group with the highest value, with the figure its row prints', () => {
    const shown = shownOf([
      ...weekly('ex_chest_fly', trending(4)),
      ...weekly('ex_leg_extension', trending(9)),
      ...weekly('ex_leg_curl', trending(1)),
      ...weekly('ex_calf_raise', trending(-5)),
    ]);
    const strongest = strongestOf(shown);
    expect(strongest?.muscle).toBe('quadriceps');
    expect(strongest).toBe(shown.muscles.find((entry) => entry.muscle === 'quadriceps'));
    expect(strongest?.change).toBeCloseTo(9, 9);
  });

  it('of two equal ones the first in the domain\'s order', () => {
    const shown = shownOf([...weekly('ex_leg_extension', trending(6)), ...weekly('ex_chest_fly', trending(6))]);
    expect(strongestOf(shown)?.muscle).toBe('chest');
  });

  it('is nobody when no rated group rises: the least decline is not the strongest', () => {
    expect(strongestOf(shownOf([...weekly('ex_leg_curl', trending(1)), ...weekly('ex_calf_raise', trending(-3))]))).toBeNull();
    expect(strongestOf(shownOf([]))).toBeNull();
  });

  it('never a group that prints no figure', () => {
    // The biceps have three sessions of a steep rise and no trend yet.
    const shown = shownOf([...weekly('ex_biceps_curl', [10, 14, 18]), ...weekly('ex_chest_fly', trending(3))]);
    expect(strongestOf(shown)?.muscle).toBe('chest');
  });
});
