import type { MuscleState } from '../../components/BodyRenderer';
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
 * How the screens of WP3 read the one rule, until block 2b gives them their
 * new form.
 *
 * **Nothing is decided here any more.** The rule — the rounding to one
 * decimal, the band, the five states, the fading, the pause — is the
 * core's (`core/gym/state.ts`, K3, D221), and every figure and state on
 * screen is a `MuscleStatus` of it. This file only says them in the shape
 * the body, the flat figure and the rows were built against:
 *
 * - the body and the flat figure still draw by the five names of WP3
 *   (`improved`, `unchanged`, `declined`, `awaitingBaseline`, `noData`) and
 *   in the colours of WP3; `drawnAs` maps the core's states onto them, one
 *   to one. Block 2b gives the body the contract's colours and the core's
 *   names, and this map goes;
 * - a figure is printed with one decimal from the tenths the rule decided
 *   on (`shownChangeText`), so figure and state cannot part here either.
 */

export { isUneven };

/** The names the body and the flat figure draw by until block 2b. One to one. */
const DRAWN: Record<MuscleStateId, MuscleState> = {
  rising: 'improved',
  holding: 'unchanged',
  falling: 'declined',
  new: 'awaitingBaseline',
  untrained: 'noData',
};

export function drawnAs(state: MuscleStateId): MuscleState {
  return DRAWN[state];
}

export type ShownTrend = 'improved' | 'unchanged' | 'declined';

const TREND: Record<TrendDirection, ShownTrend> = {
  rising: 'improved',
  holding: 'unchanged',
  falling: 'declined',
};

/** A change as the screen shows it, in percent with one decimal: 4.2, −2.4, 0. */
export function roundShown(change: number | null): number | null {
  const tenths = shownTenths(change);
  return tenths === null ? null : tenths / 10;
}

/** Which way a raw change reads, by the core's band, in the names the screens draw by. */
export function shownTrendOfChange(change: number | null): ShownTrend | null {
  const direction = directionOf(change);
  return direction === null ? null : TREND[direction];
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

/** One group as the screens of WP3 show it. */
export interface ShownMuscle {
  muscle: MuscleGroup;
  /** The core's state under the name the body draws by. */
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

/** The ten groups and the figure above them, as the screens of WP3 show them. */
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
      state: DRAWN[entry.state],
      change: entry.change,
      fade: entry.fade,
      exerciseDays: entry.sessions,
      compared: entry.compared > 0,
      status: entry,
    })),
    rated: status.rated,
    change: status.change,
    trend: status.direction === null ? null : TREND[status.direction],
    strongest: status.strongest,
  };
}

/** Nothing trained: ten untrained groups, nothing rated. */
export const NOTHING_SHOWN: ShownPerformance = shownPerformance(NO_STATUS);
