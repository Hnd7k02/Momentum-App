import { shownTenths } from '../../core/gym/state';
import type { MuscleGroup } from '../../core/model';
import type { ShownMuscle } from '../gym/muscleState';
import { BODY_REGIONS } from './muscleMeshMap';
import { BODY_STATE_COLOR, bodyTone, type BodyTone, type MuscleState } from './tokens';
import type { MuscleVisual } from './useMuscleHighlight';

/**
 * What the 3D body needs per muscle, from what the screen already shows.
 *
 * A pure mapping: the state, the change, the days and the fade arrive from
 * the one rule (`core/gym/state.ts`, through `shownPerformance()`), and this
 * turns them into the tone the contract gives the state (`bodyTone`, tokens.ts).
 * Nothing here reads history, chooses a range, counts sessions or compares
 * a number with a band. Every one of the ten regions is present in the
 * result, so an untrained group arrives as the body's own colour rather
 * than as a hole.
 */
export interface BodyMuscleVisual extends BodyTone {
  id: MuscleGroup;
  state: MuscleState;
  /** The change as the rule shows it, in tenths of a percent; `null` where the group states none. */
  tenths: number | null;
  /** How far a rise has gone back to neutral: 0 is all of its green, 1 none of it. */
  fade: number;
}

export function toBodyVisuals(muscles: readonly ShownMuscle[]): BodyMuscleVisual[] {
  const byMuscle = new Map(muscles.map((entry) => [entry.muscle, entry]));
  return BODY_REGIONS.map((id) => {
    const entry = byMuscle.get(id);
    const state: MuscleState = entry?.state ?? 'untrained';
    if (entry?.sixPackDone) {
      // Completion lights the abdomen equally for every rating, with no numerical gain.
      return { id, state, tenths: null, fade: 0, tint: BODY_STATE_COLOR.up, mix: 0.8, glow: 0.1, shimmer: 0.8, heat: 0 };
    }
    const tenths = shownTenths(entry?.change ?? null);
    const fade = entry?.fade ?? 0;
    return { id, state, tenths, fade, ...bodyTone(state, tenths, fade, entry?.status) };
  });
}

/** The same visuals in the shape `BodyViewer`'s `visuals` prop takes. */
export function visualsByMuscle(
  visuals: readonly BodyMuscleVisual[],
): Partial<Record<MuscleGroup, BodyTone>> {
  const out: Partial<Record<MuscleGroup, BodyTone>> = {};
  for (const { id, tint, mix, glow, shimmer, heat } of visuals) out[id] = { tint, mix, glow, shimmer, heat };
  return out;
}

/** What the body can say of a group: one of its three colours, or its own. */
export type DrawnTone = 'up' | 'hold' | 'down' | 'base';

/**
 * The tone a region is drawn in, read back from what is drawn (contract
 * §16): the colour its material is mixed towards, and whether any of it is
 * there.
 *
 * The body, the row, the muscle detail and Home must show one state, and a
 * check in the browser compares them. The row says its state in a word;
 * this is what the body says, in the only terms it has — its colours — so
 * the check does not take the body's word from the very value it is
 * checking against. The body has four tones for six states (`toneOfState`):
 * holding and new share the light neutral, and falling and overdue run
 * from amber to red. `null` where the body says nothing at all: before the
 * history is there, it is one figure in its own colour.
 */
export function drawnTone(visual: MuscleVisual | undefined, tinted: boolean): DrawnTone | null {
  if (!tinted || !visual) return null;
  if (!visual.tint || visual.mix === 0) return 'base';
  for (const tone of ['up', 'hold', 'down'] as const) {
    if (visual.tint === BODY_STATE_COLOR[tone]) return tone;
  }
  return 'base';
}

/**
 * The tone the contract gives a state (§7): what `drawnTone` must read back
 * for it. A rise that has faded all the way is neutral again.
 */
export function toneOfState(state: MuscleState, fade = 0): DrawnTone {
  if (state === 'rising') return fade < 1 ? 'up' : 'hold';
  if (state === 'falling' || state === 'overdue') return 'down';
  if (state === 'untrained') return 'base';
  return 'hold';
}
