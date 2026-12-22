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

import { GYM_TREND } from '../../core/config/constants';
import type { MuscleStateId } from '../../core/gym/state';
import { MUSCLE_GROUPS, type MuscleGroup } from '../../core/model';
import { cssKeyword, cssNumber, cssToken, cssVector } from '../../styles/statusPalette';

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
 * The body's own colour (contract §8): every group that says nothing — one
 * never trained, or only tried — and the neutral zone of head with neck,
 * hands and feet. Every state colour is mixed from it.
 */
export const BODY_BASE_COLOR = cssToken('--body-base');

/**
 * Where the body shows a selection, everything else stands in this tone:
 * above the muscle sheet the chosen group keeps its colour and the rest of
 * the body, the neutral zone included, steps back.
 */
export const BODY_REST_COLOR = cssToken('--body-rest');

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
 * The shimmer around a muscle that rises (contract §7, §8): its colour, its
 * strength where it begins and how far it reaches beyond the group, in
 * metres. Only a rise has one.
 */
export const BODY_SHIMMER = {
  color: cssToken('--body-shimmer'),
  strength: cssNumber('--body-shimmer-strength'),
  reach: cssNumber('--body-shimmer-reach'),
} as const;

/**
 * How a state is mixed on the body, from the body's own colour:
 *
 *   rising   towards green: half of it at the edge of the band, all of it at
 *            the top of the scale, with a glow that grows the same way. On
 *            first sessions alone (`early`) never more than `earlyTo` — a
 *            rise after two sessions is a good sign and no proof
 *   holding  nine tenths of the way to the light neutral, no glow
 *   new      the same: trained, and nothing to say yet
 *   falling  towards amber at the edge of the band, towards red at the end
 *            of the scale, and stronger with it
 *   overdue  the same ramp, by the days without training
 */
export const BODY_MIX = {
  rising: { mixFrom: 0.5, mixTo: 1, earlyTo: 0.6, glowFrom: 0.05, glowTo: 0.15 },
  holding: { mix: 0.9 },
  falling: { mixFrom: 0.7, mixTo: 0.9, glow: 0.04 },
} as const;

/**
 * The scales the states grow on: a rise and a fall from the first figure
 * beyond the band, in tenths of a percent as the screen shows them — +1,8 %
 * to +6,0 %, −2,1 % to −8,0 % — and a neglect from its first day to the one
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
  /** 0–1: the strength of the tint's own glow (emissive). */
  glow: number;
  /** 0–1: how much of the shimmer lies behind the group; 0 where a state has none. */
  shimmer: number;
  /** 0–1: how far the amber of `down` has gone to red; 0 in every other tone. */
  heat: number;
}

const NO_TONE: BodyTone = Object.freeze({ tint: null, mix: 0, glow: 0, shimmer: 0, heat: 0 });

const between = (from: number, to: number, share: number) => from + (to - from) * share;

/**
 * The tone of a state (contract §7, §8): from the state, the figure the
 * rule shows for it, how far a rise has faded (`fadeOf`), how many counted
 * days a neglected group has waited, and whether a rise rests on first
 * sessions alone. A rise that fades loses its green evenly, its glow and its
 * shimmer with it, and ends as what is trained and neutral; the figure in
 * the row stands.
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
    return { tint: BODY_STATE_COLOR.hold, mix: BODY_MIX.holding.mix, glow: 0, shimmer: 0, heat: 0 };
  }
  const strength = stateIntensity(state, tenths, idleDays);
  if (state === 'rising') {
    const { mixFrom, mixTo, earlyTo, glowFrom, glowTo } = BODY_MIX.rising;
    const left = 1 - Math.max(0, fade);
    const mix = Math.min(early ? earlyTo : mixTo, between(mixFrom, mixTo, strength)) * left;
    // The shimmer is as strong as the green itself.
    return { tint: BODY_STATE_COLOR.up, mix, glow: between(glowFrom, glowTo, strength) * left, shimmer: mix, heat: 0 };
  }
  const { mixFrom, mixTo, glow } = BODY_MIX.falling;
  return { tint: BODY_STATE_COLOR.down, mix: between(mixFrom, mixTo, strength), glow, shimmer: 0, heat: strength };
}

/* ── C. light and surface ──────────────────────────────────────────────── */

/** The colour of an emissive or rim term that adds no light. */
export const BODY_UNLIT = cssToken('--body-unlit');

/**
 * The colours of the lights the body stands in: the hemisphere's sky and
 * ground, and the cool fill from the right. The key and the back light are
 * white. Their strengths and places are `BODY_LOOK`, below.
 */
export const BODY_LIGHT = {
  sky: cssToken('--body-light-sky'),
  ground: cssToken('--body-light-ground'),
  fill: cssToken('--body-light-fill'),
} as const;

/**
 * The light the body stands in and how the picture reaches the screen, as
 * data. `BODY_LOOK` is what the app shows, and every value of it is a token
 * in `tokens.css` (block 7A, contract §8): little light from everywhere, a
 * key from above and to the side, a light from behind for the edge, no tone
 * mapping. The dev harness may pass another look to try one.
 */
export type BodyLook = {
  toneMapping: 'aces' | 'agx' | 'none';
  exposure: number;
  /** The hemisphere's strength: the light that comes from everywhere. */
  hemisphere: number;
  key: { position: readonly [number, number, number]; intensity: number };
  fill: { position: readonly [number, number, number]; intensity: number };
  back: { position: readonly [number, number, number]; intensity: number };
  /** How the surface takes the light: roughness, the inert zone's, and the room's reflection. */
  surface: { roughness: number; inertRoughness: number; environment: number };
};

export const BODY_LOOK: BodyLook = {
  toneMapping: cssKeyword('--body-tone-mapping', ['none', 'aces', 'agx']),
  exposure: cssNumber('--body-exposure'),
  hemisphere: cssNumber('--body-light-hemisphere'),
  key: { position: cssVector('--body-light-key-position'), intensity: cssNumber('--body-light-key') },
  fill: { position: cssVector('--body-light-fill-position'), intensity: cssNumber('--body-light-fill-strength') },
  back: { position: cssVector('--body-light-back-position'), intensity: cssNumber('--body-light-back') },
  surface: {
    roughness: cssNumber('--body-roughness'),
    inertRoughness: cssNumber('--body-roughness-inert'),
    environment: cssNumber('--body-environment'),
  },
};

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

/** The region materials: plain standard surfaces, as in the drafts. */
export const REGION_MATERIAL = {
  roughness: BODY_LOOK.surface.roughness,
  metalness: 0,
  /** Exponential ease rate; 1 - exp(-dt * rate) settles in ~250 ms. */
  easeRate: 12,
} as const;
