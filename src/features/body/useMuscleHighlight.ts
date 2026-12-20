/**
 * The colours of the body's regions, and what a selection does to them.
 *
 * Each region gets its own material instance once, and its colour and its
 * glow ease to what the screen says of the group (contract §8): the body's
 * own colour, or one of the three state colours mixed from it. Where a
 * group is chosen — its sheet stands — it keeps its tone and everything
 * else, the neutral zone included, steps back into the rest tone.
 *
 * The materials are plain standard surfaces, as in the drafts the owner
 * accepted: a colour and an emissive term, nothing patched into a shader.
 * Until block 2b a region also carried a Fresnel rim (WP3, HANDOFF §13);
 * the contract's body has none — a state is the colour of the muscle, and
 * the shimmer around a rise lies behind the body (`BodyShimmer`).
 *
 * No postprocessing: an outline or a bloom pass would cost a full-screen
 * pass and a second render target on a body of eleven primitives.
 */
import { useEffect, useRef, type MutableRefObject } from 'react';
import { Color, MeshStandardMaterial, type Mesh } from 'three';
import { useFrame } from '@react-three/fiber';
import type { MuscleGroup } from '../../core/model';
import { INERT_REGION, type MuscleMeshes } from './muscleMeshMap';
import type { FrameActivity } from '../measure/measure';
import { BODY_BASE_COLOR, BODY_LOOK, BODY_REST_COLOR, BODY_UNLIT, REGION_MATERIAL, type BodyLook } from './tokens';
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
  /** A look's surface values; absent is the app's own (`BODY_LOOK`). */
  surface?: BodyLook['surface'];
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
  material: MeshStandardMaterial;
  target: Color;
  targetEmissive: Color;
  targetEmissiveIntensity: number;
  shimmer: number;
  targetShimmer: number;
};

const BLACK = BODY_UNLIT;

/** Below this the eye cannot tell, and continuing to lerp would never settle. */
const COLOR_EPSILON = 0.002;
const SCALAR_EPSILON = 0.002;

function colorDistance(a: Color, b: Color): number {
  return Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b);
}

/** A region's material: a plain standard surface in the body's colour. */
export function regionMaterial(roughness: number = REGION_MATERIAL.roughness): MeshStandardMaterial {
  return new MeshStandardMaterial({ color: BODY_BASE_COLOR, roughness, metalness: REGION_MATERIAL.metalness });
}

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
export function slotMaterialName(key: SlotKey): string {
  return key.startsWith('neutral:') ? INERT_REGION : key;
}

export function useMuscleHighlight({
  meshes,
  neutral,
  visuals,
  selected,
  tinted = true,
  invalidate,
  surface = BODY_LOOK.surface,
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
    const dress = (key: SlotKey, mesh: Mesh, roughness: number) => {
      // The first picture is the body before it says anything — the colour
      // of the still that stood in its place while it loaded — and the
      // states ease in from there: nothing jumps when the canvas takes over.
      const material = regionMaterial(roughness);
      material.name = slotMaterialName(key);
      material.envMapIntensity = surface.environment;
      // A baked shade, where the model brings one (see BodyModel).
      material.vertexColors = mesh.geometry.hasAttribute('color');
      if (import.meta.env.DEV && (key === 'quadriceps' || key === 'hamstringsGlutes' || key === 'core' || key === 'back')) {
        surface.dress?.(material);
      }
      mesh.material = material;
      created.set(key, {
        material,
        target: new Color(BODY_BASE_COLOR),
        targetEmissive: new Color(BLACK),
        targetEmissiveIntensity: 0,
        shimmer: 0,
        targetShimmer: 0,
      });
    };
    for (const [id, mesh] of meshes) dress(id, mesh, surface.roughness);
    // Head with neck, hands and feet: a surface of their own, a little
    // rougher, and never a state — but they step back with the rest.
    (neutral ?? []).forEach((mesh, at) => dress(`neutral:${at}`, mesh, surface.inertRoughness));
    slots.current = created;
    invalidate();
    return () => {
      slots.current = new Map();
      afterCompile(compiling?.current, () => {
        for (const slot of created.values()) slot.material.dispose();
      });
    };
  }, [meshes, neutral, invalidate, surface, compiling]);

  // Recompute targets when data or selection changes; the frame loop eases to them.
  useEffect(() => {
    for (const [key, slot] of slots.current) {
      const group = key.startsWith('neutral:') ? null : (key as MuscleGroup);
      const role: RegionRole = selected ? (group === selected ? 'chosen' : 'rest') : 'plain';
      const next = regionTargets(group ? visuals?.[group] : undefined, role, tinted);
      slot.target.set(next.color);
      slot.targetEmissive.set(next.emissive);
      slot.targetEmissiveIntensity = next.emissiveIntensity;
      slot.targetShimmer = next.shimmer;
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
      const m = slot.material;
      // Snap when close. Comparing lerped colours for exact equality can never
      // settle, which would pin the render loop on forever.
      if (colorDistance(m.color, slot.target) > COLOR_EPSILON) {
        m.color.lerp(slot.target, k);
        moving = true;
      } else if (!m.color.equals(slot.target)) {
        m.color.copy(slot.target);
      }
      if (colorDistance(m.emissive, slot.targetEmissive) > COLOR_EPSILON) {
        m.emissive.lerp(slot.targetEmissive, k);
        moving = true;
      } else if (!m.emissive.equals(slot.targetEmissive)) {
        m.emissive.copy(slot.targetEmissive);
      }
      const de = slot.targetEmissiveIntensity - m.emissiveIntensity;
      if (Math.abs(de) > SCALAR_EPSILON) {
        m.emissiveIntensity += de * k;
        moving = true;
      } else if (de !== 0) {
        m.emissiveIntensity = slot.targetEmissiveIntensity;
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
