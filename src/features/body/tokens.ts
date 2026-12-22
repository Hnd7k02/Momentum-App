/**
 * Momentum muscle-map colour tokens.
 *
 * Two systems run side by side and must not be mixed (contract §2.1):
 *
 *   IDENTITY  answers "which muscle is this?"   — fixed per group, state-independent
 *   STATE     answers "how did it go?"          — the six states of the one
 *             rule (`core/gym/state.ts`, contract §7): rising is green,
 *             falling and overdue run from amber to red, holding and new
 *             share one light neutral, and an untrained group carries no
 *             colour at all.
 *
 * Identity is the dot before a group's name, the line of its row and of its
 * chart and its volume bars (contract §2.4) — never the body, and never
 * alone: the name stands beside it.
 * State is the body, the figure, the chip and the end point of a line.
 *
 * Nothing here is a literal: every colour is read out of `tokens.css`
 * through `statusPalette.ts`, the one place a colour is written.
 */

import { GYM_TREND, MUSCLE_SHARE_THRESHOLD } from '../../core/config/constants';
import type { MuscleStateId } from '../../core/gym/state';
import { MUSCLE_GROUPS, type MuscleGroup } from '../../core/model';
import { cssNumber, cssToken } from '../../styles/statusPalette';

/** The six states, under the core's names: the body draws by no others. */
export type MuscleState = MuscleStateId;

/* ── A. identity ───────────────────────────────────────────────────────── */

/** The token each group's identity hue is declared under in `tokens.css`. */
const IDENTITY_TOKEN: Readonly<Record<MuscleGroup, string>> = {
  chest: '--muscle-chest',
  back: '--muscle-back',
  shoulders: '--muscle-shoulders',
  biceps: '--muscle-biceps',
  triceps: '--muscle-triceps',
  core: '--muscle-core',
  quadriceps: '--muscle-quadriceps',
  hamstringsGlutes: '--muscle-hamstrings-glutes',
  calves: '--muscle-calves',
  forearms: '--muscle-forearms',
};

/** The CSS custom property a group's colour is declared under: for a `var()`. */
export function identityToken(muscle: MuscleGroup): string {
  return IDENTITY_TOKEN[muscle];
}

/** Identity hue per group, as `tokens.css` declares it. Never derived from state. */
export const IDENTITY_COLOR: Readonly<Record<MuscleGroup, string>> = Object.freeze(
  Object.fromEntries(MUSCLE_GROUPS.map((id) => [id, cssToken(IDENTITY_TOKEN[id])])),
) as Readonly<Record<MuscleGroup, string>>;

/* ── B. the body's colours ─────────────────────────────────────────────── */

/**
 * The three state colours the body carries, and no others (contract §2.3).
 * `down` is where a fall begins, the amber; how far it has gone to the red
 * of `--stage-down-strong` is the tone's `heat`.
 */
export const BODY_STATE_COLOR = {
  up: cssToken('--stage-up'),
  hold: cssToken('--stage-hold'),
  down: cssToken('--stage-down'),
} as const;

/**
 * How a state is mixed on the body, from the body's own colour:
 *
 *   rising   towards green: more than half of it at the edge of the band — a
 *            first green is a green — and all of it at the top of the scale. On first sessions alone (`early`) never
 *            more than `earlyTo` — a rise after two sessions is a good sign
 *            and no proof
 *   holding  nine tenths of the way to the light neutral
 *   new      the same: trained, and nothing to say yet
 *   falling  towards amber at the edge of the band, towards red at the end
 *            of the scale, and stronger with it
 *   overdue  the same ramp, by the days without training
 */
export const BODY_MIX = {
  rising: { mixFrom: 0.6, mixTo: 1, earlyTo: 0.7 },
  holding: { mix: 0.9 },
  falling: { mixFrom: 0.8, mixTo: 0.9 },
} as const;

/**
 * The scales the states grow on: a rise and a fall from the first figure
 * beyond the band, in tenths of a percent as the screen shows them — +1,8 %
 * to +6,0 %, −2,6 % to −8,0 % — and a neglect from its first day to the one
 * on which it is full, 15 to 28.
 */
export const RISE_SCALE = { from: GYM_TREND.BAND_UP_TENTHS + 1, to: 60 } as const;
export const FALL_SCALE = { from: GYM_TREND.BAND_DOWN_TENTHS + 1, to: 80 } as const;
export const OVERDUE_SCALE = { from: GYM_TREND.OVERDUE_AFTER_DAY + 1, to: GYM_TREND.OVERDUE_FULL_DAY } as const;

function along(scale: { from: number; to: number }, value: number): number {
  return Math.max(0, Math.min(1, (value - scale.from) / (scale.to - scale.from)));
}

/**
 * How far along its scale a state is, 0 to 1: from the shown tenths, and
 * for a neglect from the counted days.
 *
 * The one place a strength comes from: the body and whatever else tints a
 * group read it here. Holding and new have none — each is one tone.
 */
export function stateIntensity(state: MuscleState, tenths: number | null, idleDays: number | null = null): number {
  if (state === 'overdue') return along(OVERDUE_SCALE, idleDays ?? 0);
  if (tenths === null) return 0;
  if (state === 'rising') return along(RISE_SCALE, tenths);
  if (state === 'falling') return along(FALL_SCALE, -tenths);
  return 0;
}

/** What one group is drawn as on the body: the whole decision, as data. */
export interface BodyTone {
  /** The state colour mixed in; `null` leaves the body's own colour. */
  tint: string | null;
  /** 0–1: how far from the body's colour towards the tint. */
  mix: number;
  /** 0–1: how far the amber of `down` has gone to red; 0 in every other tone. */
  heat: number;
}

const NO_TONE: BodyTone = Object.freeze({ tint: null, mix: 0, heat: 0 });

const between = (from: number, to: number, share: number) => from + (to - from) * share;

/**
 * The tone of a state (contract §7, §8): from the state, the figure the
 * rule shows for it, how far a rise has faded (`fadeOf`), how many counted
 * days a neglected group has waited, and whether a rise rests on first
 * sessions alone. A rise that fades loses its green evenly and ends as what
 * is trained and neutral; the figure in the row stands.
 */
export function bodyTone(
  state: MuscleState,
  tenths: number | null,
  fade = 0,
  { idleDays = null, early = false }: { idleDays?: number | null; early?: boolean } = {},
): BodyTone {
  if (state === 'untrained') return NO_TONE;
  // Holding, new, and a rise whose green is gone: one light neutral.
  if (state === 'holding' || state === 'new' || (state === 'rising' && fade >= 1)) {
    return { tint: BODY_STATE_COLOR.hold, mix: BODY_MIX.holding.mix, heat: 0 };
  }
  const strength = stateIntensity(state, tenths, idleDays);
  if (state === 'rising') {
    const { mixFrom, mixTo, earlyTo } = BODY_MIX.rising;
    const left = 1 - Math.max(0, fade);
    const mix = Math.min(early ? earlyTo : mixTo, between(mixFrom, mixTo, strength)) * left;
    return { tint: BODY_STATE_COLOR.up, mix, heat: 0 };
  }
  const { mixFrom, mixTo } = BODY_MIX.falling;
  return { tint: BODY_STATE_COLOR.down, mix: between(mixFrom, mixTo, strength), heat: strength };
}

/** What a workout made better, by the share a group holds of the exercise: from the fifth that makes it part of one (K2) to half. */
export const GAIN_SCALE = { from: MUSCLE_SHARE_THRESHOLD, to: 50 } as const;

/**
 * The green of a group something went better in today, by the largest share
 * it holds of such an exercise: all of it where the exercise is chiefly the
 * group's own, the first green where the group helped. The same two ends a
 * rise has.
 */
export function gainTone(share: number): BodyTone {
  const { mixFrom, mixTo } = BODY_MIX.rising;
  return { tint: BODY_STATE_COLOR.up, mix: between(mixFrom, mixTo, along(GAIN_SCALE, share)), heat: 0 };
}

/* ── C. the ground, and how a colour moves ─────────────────────────────── */

/**
 * The ground the body stands on (block 7B, contract §8): a contact shadow
 * and a faint glow, as tokens — two colours, their strength at the middle
 * and how far each reaches, in metres.
 */
export const BODY_GROUND = {
  shadow: cssToken('--body-ground-shadow'),
  glow: cssToken('--body-ground-glow'),
  shadowStrength: cssNumber('--body-ground-shadow-strength'),
  glowStrength: cssNumber('--body-ground-glow-strength'),
  shadowRadius: cssNumber('--body-ground-shadow-radius'),
  glowRadius: cssNumber('--body-ground-glow-radius'),
} as const;

/** How fast a region goes to a new colour: 1 − exp(−seconds × rate) settles in about 250 ms. */
export const TONE_EASE_RATE = 12;
