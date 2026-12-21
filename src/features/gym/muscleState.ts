import type { MuscleGroup } from '../../core/model';
import {
  NO_STATUS,
  directionOf,
  isUneven,
  shownTenths,
  type GymStatus,
  type MuscleStateId,
  type MuscleStatus,
  type TrendDirection,
} from '../../core/gym/state';
import type { Language } from '../../core/model';
import { signedTenthsText } from '../../i18n/typography';

/**
 * How the screens read the one rule.
 *
 * **Nothing is decided here.** The rule — the rounding to one decimal, the
 * band, the five states, the fading, the pause, the exercise that rests —
 * is the core's (`core/gym/state.ts`, K3, D221, D224), and every figure and
 * state on screen is a `MuscleStatus` of it, under the core's own names
 * since block 2b. This file only hands them on in the shape the body, the
 * rows, Home and the muscle detail were built against, and prints a figure
 * with one decimal from the tenths the rule decided on (`shownChangeText`),
 * so figure and state cannot part here either.
 */

export { isUneven };

/** The state of a group as every screen draws it: the core's. */
export type MuscleState = MuscleStateId;

/** Which way a figure reads: the core's direction. */
export type ShownTrend = TrendDirection;

/** A change as the screen shows it, in percent with one decimal: 4.2, −2.4, 0. */
export function roundShown(change: number | null): number | null {
  const tenths = shownTenths(change);
  return tenths === null ? null : tenths / 10;
}

/** Which way a raw change reads, by the core's band. */
export function shownTrendOfChange(change: number | null): ShownTrend | null {
  return directionOf(change);
}

/**
 * "+4,2 %", "−2,4 %", "0,0 %" — a raw change as it is printed, in the
 * language's decimal sign. A real minus and an unbreakable space, like
 * every figure (`typography.ts`).
 */
export function shownChangeText(change: number | null, language: Language): string | null {
  const tenths = shownTenths(change);
  return tenths === null ? null : signedTenthsText(tenths, language);
}

/** One group as the screens show it. */
export interface ShownMuscle {
  sixPackDone?: boolean;
  muscle: MuscleGroup;
  /** The core's state. */
  state: MuscleState;
  /** The group's change, raw; `null` unless it states a figure. */
  change: number | null;
  /** How far its colour has faded: 0 fresh, 1 the body's own (`fadeOf`). */
  fade: number;
  /** The sessions of its exercise that has the most (`MuscleStatus.sessions`). */
  exerciseDays: number;
  /** Whether one of its exercises states a trend. */
  compared: boolean;
  /** What the core says about the group, whole. */
  status: MuscleStatus;
}

/** The ten groups and the figure above them, as the screens show them. */
export interface ShownPerformance {
  muscles: ShownMuscle[];
  /** The groups whose row prints a figure. */
  rated: MuscleGroup[];
  /** «Leistungstrend», raw (`GymStatus.change`). */
  change: number | null;
  /** Its direction by the band. */
  trend: ShownTrend | null;
  /** «Stärkster»: the rising group with the highest value. */
  strongest: MuscleGroup | null;
}

export function shownPerformance(status: GymStatus): ShownPerformance {
  return {
    muscles: status.muscles.map((entry) => ({
      muscle: entry.muscle,
      state: entry.state,
      change: entry.change,
      fade: entry.fade,
      exerciseDays: entry.sessions,
      compared: entry.compared > 0,
      status: entry,
    })),
    rated: status.rated,
    change: status.change,
    trend: status.direction,
    strongest: status.strongest,
  };
}

/** Nothing trained: ten untrained groups, nothing rated. */
export const NOTHING_SHOWN: ShownPerformance = shownPerformance(NO_STATUS);

/**
 * «Stärkster» as Home prints it: the group the core named
 * (`GymStatus.strongest` — the rising group with the highest value), with
 * its figure. `null` when none rises — "strongest" is not the name of the
 * least decline.
 */
export function strongestOf(shown: ShownPerformance): ShownMuscle | null {
  return shown.strongest === null ? null : (shown.muscles.find((entry) => entry.muscle === shown.strongest) ?? null);
}
