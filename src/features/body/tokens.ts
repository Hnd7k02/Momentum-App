/**
 * Momentum muscle-map colour tokens.
 *
 * Two systems run side by side and must not be mixed (contract §2.1):
 *
 *   IDENTITY  answers "which muscle is this?"   — fixed per group, state-independent
 *   STATE     answers "how did it go?"          — the five states of the one
 *             rule (`core/gym/state.ts`, contract §7): rising is green,
 *             falling is amber, holding and new share one light green, and
 *             an untrained group carries no colour at all.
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

/** The five states, under the core's names: the body draws by no others. */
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
 * never trained, or not for more than 21 days — and the neutral zone of
 * head with neck, hands and feet. Every state colour is mixed from it, and
 * a colour that fades runs back to it.
 */
export const BODY_BASE_COLOR = cssToken('--body-base');

/**
 * Where the body shows a selection, everything else stands in this tone:
 * above the muscle sheet the chosen group keeps its colour and the rest of
 * the body, the neutral zone included, steps back.
 */
export const BODY_REST_COLOR = cssToken('--body-rest');

/** The three state colours the body carries, and no others (contract §2.3). */
export const BODY_STATE_COLOR = {
  up: cssToken('--stage-up'),
  hold: cssToken('--stage-hold'),
  down: cssToken('--stage-down'),
} as const;

/**
 * The shimmer around a muscle that rises (contract §7, §8): its colour, its
 * strength where it begins and how far it reaches beyond the group, in
 * metres. Only a rise has one — amber is amber, without it.
 */
export const BODY_SHIMMER = {
  color: cssToken('--body-shimmer'),
  strength: cssNumber('--body-shimmer-strength'),
  reach: cssNumber('--body-shimmer-reach'),
} as const;

/**
 * How a state is mixed on the body — the recipe of the drafts the owner
 * accepted (`docs/wp4/mockups/werkzeug/standbilder.mjs`), number for number:
 *
 *   rising   the body's colour towards green, from `mixFrom` at the edge of
 *            the band to all of it at the top of the scale, with a glow of
 *            its own colour that grows the same way
 *   holding  nine tenths of the way to the light green, no glow
 *   new      the same light green: trained, and nothing to compare yet
 *   falling  seven tenths of the way to amber, with a faint glow
 *
 * `mixFrom` is the 0.3 the owner set for the weakest strength (D167, O11a).
 */
export const BODY_MIX = {
  rising: { mixFrom: 0.3, mixTo: 1, glowFrom: 0.05, glowTo: 0.15 },
  holding: { mix: 0.9 },
  falling: { mix: 0.7, glow: 0.04 },
} as const;

/**
 * The scale a rise grows on, in tenths of a percent as the screen shows
 * them: from the first figure that rises — one tenth beyond the band, +2,1 %
 * — to +8,0 %, the edge the rows' charts share (D180, O11a).
 */
export const RISE_SCALE = {
  fromTenths: GYM_TREND.BAND_TENTHS + 1,
  toTenths: 80,
} as const;

/**
 * How far along its scale a rise is, 0 to 1, from the shown tenths.
 *
 * The one place a strength comes from: the body, the flat figure and
 * whatever else tints a group read it here. Only a rise has one — holding,
 * new and falling each have one tone (O11b).
 */
export function stateIntensity(state: MuscleState, tenths: number | null): number {
  if (state !== 'rising' || tenths === null) return 0;
  const along = (Math.abs(tenths) - RISE_SCALE.fromTenths) / (RISE_SCALE.toTenths - RISE_SCALE.fromTenths);
  return Math.max(0, Math.min(1, along));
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
}

const NO_TONE: BodyTone = Object.freeze({ tint: null, mix: 0, glow: 0, shimmer: 0 });

/**
 * The tone of a state (contract §7, §8): from the state, the figure the
 * rule shows for it and how far it has faded (`fadeOf`, K3). A colour that
 * fades runs evenly back to the body's own, its glow and its shimmer with
 * it; the figure in the row stands.
 */
export function bodyTone(state: MuscleState, tenths: number | null, fade = 0): BodyTone {
  const left = 1 - Math.max(0, Math.min(1, fade));
  if (state === 'untrained') return NO_TONE;
  if (state === 'rising') {
    const along = stateIntensity(state, tenths);
    const { mixFrom, mixTo, glowFrom, glowTo } = BODY_MIX.rising;
    return {
      tint: BODY_STATE_COLOR.up,
      mix: (mixFrom + (mixTo - mixFrom) * along) * left,
      glow: (glowFrom + (glowTo - glowFrom) * along) * left,
      // Stronger with the value, like the green itself.
      shimmer: (mixFrom + (mixTo - mixFrom) * along) * left,
    };
  }
  if (state === 'falling') {
    return { tint: BODY_STATE_COLOR.down, mix: BODY_MIX.falling.mix * left, glow: BODY_MIX.falling.glow * left, shimmer: 0 };
  }
  // Holding and new: one light green, and no shimmer.
  return { tint: BODY_STATE_COLOR.hold, mix: BODY_MIX.holding.mix * left, glow: 0, shimmer: 0 };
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
  surface: { roughness: number; inertRoughness: number; environment: number; dress?: (material: import("three").MeshStandardMaterial) => void };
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
