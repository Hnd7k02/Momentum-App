import type { CSSProperties } from 'react';
import type { MuscleGroup } from '../../core/model';
import { LIT_REGIONS, STILL_ASPECT, type LitTone } from './litRegions';
import { BODY_MIX, BODY_STATE_COLOR } from './tokens';
import type { BodyMuscleVisual } from './bodyVisuals';
import { startAzimuth } from './stillWindow';
import stillFront from './assets/body-still-front.webp';
import stillBack from './assets/body-still-back.webp';
import './bodyPicture.css';

/**
 * The body as a picture, with groups lit (block 3b, D238).
 *
 * Where a body is shown over the held one of the screen beneath — the
 * workout's window, the closing screen — it is no second 3D body (D235):
 * it is the body's still, and over it, for each group that is to carry a
 * tone, **the picture of that group in that tone**, cut from the very body
 * the viewer draws (`tools/render-body-lit.mjs`, `litRegions.ts`). Laid at
 * its place in shares of the still, so it fits at every size and through
 * every window the still is seen through.
 *
 * A picture is the group at the tone's full; how strong a rise is, and how
 * far it has faded, is how much of the picture shows (`litOf`), and a fall
 * goes from the amber picture to the red one — the mix the body itself makes
 * between the figure's own surface and the state's colour. Where the still
 * steps back (`rest`) that surface is a picture too, beneath the colour.
 *
 * It takes no touch, asks for no frame and says nothing by itself: what it
 * shows stands in words beside it. Fills its parent's height, centred.
 */

/** One group to light, in a tone, with how much of it shows (0 to 1). */
export interface LitGroup {
  muscle: MuscleGroup;
  tone: Exclude<LitTone, 'strong'>;
  strength?: number;
  /** A fall alone: how far its amber has gone to red (0 to 1). */
  heat?: number;
}

export type BodySide = 'front' | 'back';

/** What a group's visual on the body is as a lit picture; `null` where nobody trained the group. */
export function litOf(visual: Pick<BodyMuscleVisual, 'id' | 'tint' | 'mix' | 'heat'>): LitGroup | null {
  if (!visual.tint) return null;
  // A rise grows with its figure; the picture is the rise at its full.
  if (visual.tint === BODY_STATE_COLOR.up) return { muscle: visual.id, tone: 'up', strength: visual.mix / BODY_MIX.rising.mixTo };
  if (visual.tint === BODY_STATE_COLOR.down) return { muscle: visual.id, tone: 'down', heat: visual.heat };
  return { muscle: visual.id, tone: 'hold' };
}

/**
 * What is lit on the still that stands in for the body itself: every group
 * as the body will show it — or, beside a chosen one, that group alone, on a
 * body that steps back.
 */
export function litStill(visuals: readonly BodyMuscleVisual[], selected: MuscleGroup | null): LitGroup[] {
  if (selected === null) return visuals.flatMap((visual) => litOf(visual) ?? []);
  const chosen = visuals.find(({ id }) => id === selected);
  return [(chosen && litOf(chosen)) ?? { muscle: selected, tone: 'hold' }];
}

/** The pictures of one lit group, the lowest first, each with how much of it shows. */
export function litLayers({ tone, strength = 1, heat = 0 }: Omit<LitGroup, 'muscle'>, rest: boolean): [LitTone, number][] {
  const layers: [LitTone, number][] = rest || tone === 'hold' ? [['hold', 1]] : [];
  if (tone !== 'hold') layers.push([tone, strength]);
  if (tone === 'down') layers.push(['strong', strength * heat]);
  return layers.filter(([, shown]) => shown > 0);
}

/**
 * The side that shows more of the work: the front, unless more of it went
 * to groups that face away (D241). `work` is a weight for each group — the
 * shares of a day's sets — and never a count of groups: a row is seventy
 * back and twenty biceps, and from the front its back is a strip at the
 * neck. A group faces the side its own window shows it from
 * (`startAzimuth`).
 */
export function sideShowing(work: Partial<Record<MuscleGroup, number>>): BodySide {
  let front = 0;
  let back = 0;
  for (const [muscle, weight] of Object.entries(work) as [MuscleGroup, number][]) {
    if (startAzimuth(muscle) === 0) front += weight;
    else back += weight;
  }
  return back > front ? 'back' : 'front';
}

export function BodyPicture({
  side,
  lit = [],
  rest = false,
  flash,
}: {
  side: BodySide;
  lit?: readonly LitGroup[];
  /** Everything that is not lit steps back into the tone a body takes beside a chosen group. */
  rest?: boolean;
  /**
   * The lit groups light up once, each time this changes, and then stand
   * (contract §11) — under reduced motion they simply stand. Absent or
   * nought, nothing moves.
   */
  flash?: number;
}) {
  const flashing = flash !== undefined && flash > 0;
  return (
    <div className="body-picture" style={{ aspectRatio: STILL_ASPECT[side] }} data-rest={rest ? '' : undefined} data-side={side}>
      <img
        className="body-picture__still"
        src={side === 'back' ? stillBack : stillFront}
        alt=""
        aria-hidden="true"
        decoding="async"
      />
      {lit.flatMap((group) => litLayers(group, rest).map(([tone, shown]) => {
        const region = LIT_REGIONS[side][group.muscle]?.[tone];
        if (!region) return null;
        const flashes = flashing && tone !== 'hold';
        return (
          <img
            key={`${group.muscle}:${tone}${flashes ? `:${flash}` : ''}`}
            className="body-picture__lit"
            data-lit={group.muscle}
            data-tone={tone}
            data-flash={flashes ? '' : undefined}
            src={region.src}
            alt=""
            aria-hidden="true"
            decoding="async"
            style={{
              left: `${region.x * 100}%`,
              top: `${region.y * 100}%`,
              width: `${region.width * 100}%`,
              height: `${region.height * 100}%`,
              ...(shown < 1 ? { '--lit': shown } as CSSProperties : {}),
            }}
          />
        );
      }))}
    </div>
  );
}
