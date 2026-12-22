import type { MuscleGroup } from '../../core/model';
import { GYM_TREND } from '../../core/config/constants';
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
import type { Translator } from '../../i18n';
import { signedTenthsText } from '../../i18n/typography';

/**
 * How the screens read the one rule.
 *
 * **Nothing is decided here.** The rule — the rounding to one decimal, the
 * band, the six states, the fading, the pause, the exercise that rests —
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

/**
 * What a figure compares, as the line under it: the last sessions against
 * the ones before them — how many of each depends on how often the exercise
 * is trained (`core/gym/trend.ts`), and the line names no number. While the
 * figure rests on two or three, it is the first ones. Someone who has
 * trained the exercise for longer and begins a new order, or comes back
 * after weeks, has first sessions once more.
 */
export function comparedText({ early, sessions }: { early: boolean; sessions: number }, t: Translator): string {
  if (!early) return t('muscleSheet.caption');
  return t(sessions < GYM_TREND.MIN_SESSIONS ? 'muscleSheet.captionFirst' : 'muscleSheet.captionFirstAlike');
}

/** One group as the screens show it. */
export interface ShownMuscle {
  sixPackDone?: boolean;
  muscle: MuscleGroup;
  /** The core's state. */
  state: MuscleState;
  /** The group's change, raw; `null` unless it states a figure. */
  change: number | null;
  /** How far a rise has gone back to neutral: 0 is all of its green, 1 none of it (`fadeOf`). */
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
  };
}

/** Nothing trained: ten untrained groups, nothing rated. */
export const NOTHING_SHOWN: ShownPerformance = shownPerformance(NO_STATUS);
