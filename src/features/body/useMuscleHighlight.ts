/** Animate one palette shared by every region of the approved surface. */
import { useEffect, useRef, type MutableRefObject } from 'react';
import { type ShaderMaterial, type Vector4, type Mesh } from 'three';
import { useFrame } from '@react-three/fiber';
import type { MuscleGroup } from '../../core/model';
import { BODY_REGIONS, INERT_REGION, type MuscleMeshes } from './muscleMeshMap';
import type { FrameActivity } from '../measure/measure';
import { BODY_BASE_COLOR, BODY_REST_COLOR, BODY_UNLIT, REGION_MATERIAL } from './tokens';
import { studioMaterial, studioPalette, pigment } from './studio';
import { MOTION } from './motion';

/** What the screen says of one group, as the body draws it (`bodyTone`). */
export type MuscleVisual = {
  /** The state colour mixed in; absent or `null` leaves the body's own colour. */
  tint?: string | null;
  /** 0–1: how far from the body's colour towards the tint. */
  mix?: number;
  /** 0–1: the strength of the tint's own glow. */
  glow?: number;
  /** 0–1: how much shimmer lies behind the group. */
  shimmer?: number;
};

/** The eased shimmer of each group, and a count that moves whenever one of them does. */
export type ShimmerLevels = { levels: Map<MuscleGroup, number>; version: number };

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
  /** Where the eased shimmer of each group is written, for `BodyShimmer`. */
  shimmer?: MutableRefObject<ShimmerLevels>;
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
  shimmer: number;
  targetShimmer: number;
};

const BLACK = BODY_UNLIT;

/** Below this the eye cannot tell, and continuing to lerp would never settle. */
const COLOR_EPSILON = 0.002;
const SCALAR_EPSILON = 0.002;

/** What one region should look like: the whole decision, as data. */
export interface RegionTarget {
  color: string;
  emissive: string;
  emissiveIntensity: number;
  /** 0–1: how much shimmer lies behind it. */
  shimmer: number;
}

/**
 * A region's part in the picture: `plain` while nothing is chosen, `chosen`
 * for the group whose sheet stands, `rest` for everything else then.
 */
export type RegionRole = 'plain' | 'chosen' | 'rest';

/** Mixes one colour toward another without a renderer. */
export function mixHex(from: string, to: string, amount: number): string {
  const a = parseInt(from.slice(1), 16);
  const b = parseInt(to.slice(1), 16);
  const mix = (shift: number) => {
    const x = (a >> shift) & 255;
    const y = (b >> shift) & 255;
    return Math.round(x + (y - x) * amount);
  };
  const hex = (v: number) => v.toString(16).padStart(2, '0');
  return `#${hex(mix(16))}${hex(mix(8))}${hex(mix(0))}`;
}

const AT_REST: RegionTarget = Object.freeze({ color: BODY_REST_COLOR, emissive: BLACK, emissiveIntensity: 0, shimmer: 0 });
const SILENT: RegionTarget = Object.freeze({ color: BODY_BASE_COLOR, emissive: BLACK, emissiveIntensity: 0, shimmer: 0 });

/**
 * The contract's body (§8), as a pure function of one region's visual and
 * its part in the picture.
 *
 * - Beside a chosen group every other region is the rest tone, whatever it
 *   has to say: the picture is about one group.
 * - A region with nothing to say — untrained, faded out, or the whole body
 *   before its history is there — is the body's own colour. Chosen, it
 *   still stands out: lighter than the rest around it.
 * - Otherwise the body's colour mixed towards the state colour, with the
 *   state's glow.
 */
export function regionTargets(
  visual: MuscleVisual | undefined,
  role: RegionRole = 'plain',
  tinted = true,
): RegionTarget {
  if (role === 'rest') return AT_REST;
  const mix = Math.max(0, Math.min(1, visual?.mix ?? 0));
  if (!tinted || !visual?.tint || mix === 0) return SILENT;
  return {
    color: mixHex(BODY_BASE_COLOR, visual.tint, mix),
    emissive: visual.tint,
    emissiveIntensity: Math.max(0, visual.glow ?? 0),
    shimmer: Math.max(0, Math.min(1, visual.shimmer ?? 0)),
  };
}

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
  shimmer,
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
      // The first picture is the body before it says anything — the colour
      // of the still that stood in its place while it loaded — and the
      // states ease in from there: nothing jumps when the canvas takes over.
      const name = slotMaterialName(key);
      const material = studioMaterial(name, palette);
      const tone = palette[name === INERT_REGION ? 0 : BODY_REGIONS.indexOf(name) + 1]!;
      mesh.material = material;
      created.set(key, {
        material, tone, target: tone.clone(),
        shimmer: 0,
        targetShimmer: 0,
      });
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
    for (const [key, slot] of slots.current) {
      const group = key.startsWith('neutral:') ? null : (key as MuscleGroup);
      const role: RegionRole = selected ? (group === selected ? 'chosen' : 'rest') : 'plain';
      const visual = group ? visuals?.[group] : undefined;
      slot.target.copy(pigment(visual, role, tinted));
      slot.targetShimmer = regionTargets(visual, role, tinted).shimmer;
    }
    fresh.current = true;
    invalidate();
  }, [visuals, selected, tinted, meshes, neutral, invalidate]);

  useFrame((_, delta) => {
    // Frame-rate independent easing, and independent of how long the demand
    // loop slept before it: the first frame of a change is one ordinary
    // step, not the whole pause, and no later frame counts for more than a
    // tenth of a second (`MOTION.maxStepMs`).
    const seconds = fresh.current ? 1 / 60 : Math.min(delta, MOTION.maxStepMs / 1000);
    fresh.current = false;
    const k = still?.current ? 1 : 1 - Math.exp(-seconds * REGION_MATERIAL.easeRate);
    let moving = false;
    let shimmered = false;
    for (const [key, slot] of slots.current) {
      const { tone, target } = slot;
      if (Math.abs(tone.x - target.x) + Math.abs(tone.y - target.y) +
          Math.abs(tone.z - target.z) + Math.abs(tone.w - target.w) > COLOR_EPSILON) {
        tone.lerp(target, k);
        moving = true;
      } else {
        tone.copy(target);
      }
      const ds = slot.targetShimmer - slot.shimmer;
      if (ds !== 0) {
        if (Math.abs(ds) > SCALAR_EPSILON) {
          slot.shimmer += ds * k;
          moving = true;
        } else {
          slot.shimmer = slot.targetShimmer;
        }
        shimmered = true;
        if (shimmer && !key.startsWith('neutral:')) shimmer.current.levels.set(key as MuscleGroup, slot.shimmer);
      }
    }
    if (shimmered && shimmer) shimmer.current.version += 1;
    // Held, the frame is the whole change: every value is at its goal.
    if (still?.current) moving = false;
    // From inside the frame: the next one comes with the next refresh.
    if (moving) invalidate();
    if (activity) activity.current.easing = moving;
  });
}
