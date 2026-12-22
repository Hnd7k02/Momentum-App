/** Animate one palette shared by every region of the approved surface. */
import { useEffect, useRef, type MutableRefObject } from 'react';
import { type ShaderMaterial, type Vector4, type Mesh } from 'three';
import { useFrame } from '@react-three/fiber';
import type { MuscleGroup } from '../../core/model';
import { BODY_REGIONS, INERT_REGION, type MuscleMeshes } from './muscleMeshMap';
import type { FrameActivity } from '../measure/measure';
import { TONE_EASE_RATE } from './tokens';
import { studioMaterial, studioPalette, pigment } from './studio';
import { MOTION } from './motion';

/** What the screen says of one group, as the body draws it (`bodyTone`). */
export type MuscleVisual = {
  /** The state colour mixed in; absent or `null` leaves the body's own colour. */
  tint?: string | null;
  /** 0–1: how far from the body's colour towards the tint. */
  mix?: number;
  /** 0–1: how far a fall's amber has gone to red. */
  heat?: number;
};

export type HighlightOptions = {
  meshes: MuscleMeshes | null;
  /** The meshes of the neutral zone: head with neck, hands, feet. */
  neutral?: readonly Mesh[] | null;
  visuals?: Partial<Record<MuscleGroup, MuscleVisual>>;
  selected?: MuscleGroup | null;
  /** Off = the body says nothing: one figure in its own colour. */
  tinted?: boolean;
  /** Ask the render loop for a frame; pairs with frameloop="demand". */
  invalidate: () => void;
  /** What each frame is drawn for, for the measuring display. */
  activity?: MutableRefObject<FrameActivity>;
  /**
   * The viewer is held (block 7B): no frame follows the one being drawn, so
   * a colour does not ease — it is at its goal in that one frame.
   */
  still?: MutableRefObject<boolean>;
  /** The compile these materials may be part of; they are disposed after it (see `BodyModel`). */
  compiling?: MutableRefObject<Promise<unknown> | null>;
  /** Whether the body is in the picture yet. */
  seen?: boolean;
};

/** Runs `dispose` once `pending` has finished either way — at once, with nothing pending. */
export function afterCompile(pending: Promise<unknown> | null | undefined, dispose: () => void): void {
  if (pending) pending.then(dispose, dispose);
  else dispose();
}

type Slot = {
  material: ShaderMaterial;
  tone: Vector4;
  target: Vector4;
};

/** Below this the eye cannot tell, and continuing to lerp would never settle. */
const COLOR_EPSILON = 0.002;

/**
 * A region's part in the picture: `plain` while nothing is chosen, `chosen`
 * for the group whose sheet stands, `rest` for everything else then.
 */
export type RegionRole = 'plain' | 'chosen' | 'rest';

/** The neutral zone is no group: its slot has a key of its own. */
export type SlotKey = MuscleGroup | `neutral:${number}`;

/**
 * The name a slot's material carries: **the one the model's own carried.**
 *
 * The model is loaded once and kept, and every viewer that mounts reads its
 * regions from the names of its materials again (`resolveMuscleMeshes`) —
 * after this hook gave each mesh a material of its own. So that material
 * keeps the name the contract reads: the group's id, and for head, hands
 * and feet the neutral zone's. Under any other name the second viewer of a
 * visit finds a model it does not know and stands the flat figure in.
 */
export function slotMaterialName(key: SlotKey): MuscleGroup | typeof INERT_REGION {
  return key.startsWith('neutral:') ? INERT_REGION : key as MuscleGroup;
}

export function useMuscleHighlight({
  meshes,
  neutral,
  visuals,
  selected,
  tinted = true,
  invalidate,
  activity,
  still,
  compiling,
  seen = true,
}: HighlightOptions): void {
  const slots = useRef<Map<SlotKey, Slot>>(new Map());
  /** The goals changed since the last frame: the next one starts a change. */
  const fresh = useRef(false);

  // One material instance per region, created once, disposed on unmount.
  useEffect(() => {
    if (!meshes) return;
    const created = new Map<SlotKey, Slot>();
    const palette = studioPalette();
    const dress = (key: SlotKey, mesh: Mesh) => {
      const name = slotMaterialName(key);
      const material = studioMaterial(name, palette);
      const tone = palette[name === INERT_REGION ? 0 : BODY_REGIONS.indexOf(name) + 1]!;
      mesh.material = material;
      created.set(key, { material, tone, target: tone.clone() });
    };
    for (const [id, mesh] of meshes) dress(id, mesh);
    // Head with neck, hands and feet: never assigned a training state.
    (neutral ?? []).forEach((mesh, at) => dress(`neutral:${at}`, mesh));
    slots.current = created;
    invalidate();
    return () => {
      slots.current = new Map();
      afterCompile(compiling?.current, () => {
        for (const slot of created.values()) slot.material.dispose();
      });
    };
  }, [meshes, neutral, invalidate, compiling]);

  // Recompute targets when data or selection changes; the frame loop eases to them.
  useEffect(() => {
    // A body nobody has trained yet says nothing: it is one figure, not a
    // body with ten dull muscles.
    const speaks = tinted && Object.values(visuals ?? {}).some((visual) => visual?.tint);
    for (const [key, slot] of slots.current) {
      const group = key.startsWith('neutral:') ? null : (key as MuscleGroup);
      const role: RegionRole = selected ? (group === selected ? 'chosen' : 'rest') : 'plain';
      const visual = group ? visuals?.[group] : undefined;
      slot.target.copy(pigment(visual, role, speaks));
      // The first picture has the colours the still had that stood in its
      // place (`litStill`): nothing jumps when the canvas takes over. What
      // has no picture there, the shade of a group nobody trains, eases in.
      if (!seen && (role !== 'plain' || visual?.tint)) slot.tone.copy(slot.target);
    }
    fresh.current = true;
    invalidate();
  }, [visuals, selected, tinted, meshes, neutral, invalidate, seen]);

  useFrame((_, delta) => {
    // Frame-rate independent easing, and independent of how long the demand
    // loop slept before it: the first frame of a change is one ordinary
    // step, not the whole pause, and no later frame counts for more than a
    // tenth of a second (`MOTION.maxStepMs`).
    const seconds = fresh.current ? 1 / 60 : Math.min(delta, MOTION.maxStepMs / 1000);
    fresh.current = false;
    const k = still?.current ? 1 : 1 - Math.exp(-seconds * TONE_EASE_RATE);
    let moving = false;
    for (const { tone, target } of slots.current.values()) {
      if (Math.abs(tone.x - target.x) + Math.abs(tone.y - target.y) +
          Math.abs(tone.z - target.z) + Math.abs(tone.w - target.w) > COLOR_EPSILON) {
        tone.lerp(target, k);
        moving = true;
      } else {
        tone.copy(target);
      }
    }
    // Held, the frame is the whole change: every value is at its goal.
    if (still?.current) moving = false;
    // From inside the frame: the next one comes with the next refresh.
    if (moving) invalidate();
    if (activity) activity.current.easing = moving;
  });
}
