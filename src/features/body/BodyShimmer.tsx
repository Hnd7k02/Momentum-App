import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, MeshBasicMaterial, Vector3, type Mesh } from 'three';
import { useFrame } from '@react-three/fiber';
import type { RegionSides } from './BodyModel';
import { BODY_REGIONS } from './muscleMeshMap';
import { BODY_SHIMMER } from './tokens';
import type { ShimmerLevels } from './useMuscleHighlight';

/**
 * The shimmer around a muscle that rises (block 2b, contract §7, §8).
 *
 * In the drafts it was a second picture of the glowing muscles, blurred and
 * laid behind the body. The app blurs nothing over or under a canvas that
 * can move (D146), so here it arises in the scene, the way the ground under
 * the feet does: as geometry with a colour at each corner — a gradient the
 * graphics chip interpolates, never a blur and never a texture.
 *
 * Behind each rising group lies one soft patch: an ellipse as large as the
 * group is seen from where the camera stands, full in its middle, half as
 * strong at the group's edge and running out to nothing `reach` beyond it.
 * It faces the camera and lies behind the whole body, so the body covers
 * all of it but the rim that reaches past its outline — which is what a
 * blurred picture behind the body showed. A pair of limbs gets a patch
 * each (`RegionSides`).
 *
 * All patches are one mesh: **one draw call**, whatever rises, and none at
 * all while nothing does. Its corners are rewritten only in a frame in
 * which the camera stands elsewhere or a strength has moved; it never asks
 * for a frame itself — the materials' easing and the camera do.
 */

/** Corners around each ring of a patch. */
const SEGMENTS = 24;
/**
 * The rings of a patch, from its middle outwards: how far each lies from
 * the group's edge, in reaches, and how much of the strength is left there.
 * Half at the edge and a soft foot — the profile of the drafts' blur.
 */
const RINGS = [
  { at: -1, share: 1 },
  { at: 0, share: 0.5 },
  { at: 0.5, share: 0.16 },
  { at: 1, share: 0 },
] as const;
/** The inner ring never closes further than this share of the group's own size. */
const CORE_SHARE = 0.3;
/** How far behind the group's middle the patch lies, in metres: behind the whole body, from every side. */
const BEHIND = 0.7;
/** At most two patches a group. */
const PATCHES = BODY_REGIONS.length * 2;
const VERTICES_PER_PATCH = 1 + RINGS.length * SEGMENTS;
const INDICES_PER_PATCH = (SEGMENTS + (RINGS.length - 1) * SEGMENTS * 2) * 3;

/** The patches answer no tap. One function for every render (see `BodyGround`). */
const NO_RAYCAST = () => null;

function patchIndex(): Uint16Array {
  const index = new Uint16Array(PATCHES * INDICES_PER_PATCH);
  let at = 0;
  for (let patch = 0; patch < PATCHES; patch += 1) {
    const base = patch * VERTICES_PER_PATCH;
    const corner = (ring: number, segment: number) => base + 1 + ring * SEGMENTS + (segment % SEGMENTS);
    for (let segment = 0; segment < SEGMENTS; segment += 1) {
      index[at++] = base;
      index[at++] = corner(0, segment);
      index[at++] = corner(0, segment + 1);
      for (let ring = 0; ring < RINGS.length - 1; ring += 1) {
        index[at++] = corner(ring, segment);
        index[at++] = corner(ring + 1, segment);
        index[at++] = corner(ring + 1, segment + 1);
        index[at++] = corner(ring, segment);
        index[at++] = corner(ring + 1, segment + 1);
        index[at++] = corner(ring, segment + 1);
      }
    }
  }
  return index;
}

const COS = Array.from({ length: SEGMENTS }, (_, i) => Math.cos((i / SEGMENTS) * 2 * Math.PI));
const SIN = Array.from({ length: SEGMENTS }, (_, i) => Math.sin((i / SEGMENTS) * 2 * Math.PI));

export function BodyShimmer({
  sides,
  shimmer,
  visible,
}: {
  /** Each group's box by side of the body; `null` until the model is there. */
  sides: RegionSides | null;
  /** The eased strength of each group's shimmer, written by the materials' frame. */
  shimmer: MutableRefObject<ShimmerLevels>;
  visible: boolean;
}) {
  const mesh = useRef<Mesh>(null);
  const { geometry, positions, colors } = useMemo(() => {
    const made = new BufferGeometry();
    const position = new BufferAttribute(new Float32Array(PATCHES * VERTICES_PER_PATCH * 3), 3);
    const color = new BufferAttribute(new Float32Array(PATCHES * VERTICES_PER_PATCH * 4), 4);
    position.setUsage(DynamicDrawUsage);
    color.setUsage(DynamicDrawUsage);
    made.setAttribute('position', position);
    made.setAttribute('color', color);
    made.setIndex(new BufferAttribute(patchIndex(), 1));
    made.setDrawRange(0, 0);
    return { geometry: made, positions: position, colors: color };
  }, []);
  const material = useMemo(
    () => new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  /** What the corners were last written for. */
  const written = useRef({ version: -1, sides: null as RegionSides | null, visible: false, x: NaN, y: NaN, z: NaN, qx: NaN, qy: NaN, qz: NaN, qw: NaN });
  const scratch = useMemo(
    () => ({ right: new Vector3(), up: new Vector3(), forward: new Vector3(), centre: new Vector3(), half: new Vector3(), tint: new Color(BODY_SHIMMER.color) }),
    [],
  );

  useFrame(({ camera }) => {
    const was = written.current;
    const { position: eye, quaternion: turn } = camera;
    const level = shimmer.current;
    if (
      was.version === level.version && was.sides === sides && was.visible === visible &&
      was.x === eye.x && was.y === eye.y && was.z === eye.z &&
      was.qx === turn.x && was.qy === turn.y && was.qz === turn.z && was.qw === turn.w
    ) {
      return;
    }
    written.current = { version: level.version, sides, visible, x: eye.x, y: eye.y, z: eye.z, qx: turn.x, qy: turn.y, qz: turn.z, qw: turn.w };

    const { right, up, forward, centre, half, tint } = scratch;
    right.set(1, 0, 0).applyQuaternion(turn);
    up.set(0, 1, 0).applyQuaternion(turn);
    forward.set(0, 0, -1).applyQuaternion(turn);
    const reach = BODY_SHIMMER.reach;
    const xyz = positions.array as Float32Array;
    const rgba = colors.array as Float32Array;
    let patch = 0;
    for (const id of BODY_REGIONS) {
      const strength = (level.levels.get(id) ?? 0) * BODY_SHIMMER.strength;
      if (strength <= 0) continue;
      for (const box of sides?.get(id) ?? []) {
        box.getCenter(centre);
        box.getSize(half).multiplyScalar(0.5);
        // The group as the camera sees it: its box, measured along the camera's own axes.
        const wide = Math.abs(half.x * right.x) + Math.abs(half.y * right.y) + Math.abs(half.z * right.z);
        const tall = Math.abs(half.x * up.x) + Math.abs(half.y * up.y) + Math.abs(half.z * up.z);
        // Behind the body, on the line of sight through the group's middle,
        // and larger by as much as it is further away: it is seen as large
        // as the group.
        const distance = Math.max(0.001, (centre.x - eye.x) * forward.x + (centre.y - eye.y) * forward.y + (centre.z - eye.z) * forward.z);
        const away = (distance + BEHIND) / distance;
        const put = (vertex: number, x: number, y: number, alpha: number) => {
          const at = vertex * 3;
          xyz[at] = eye.x + (centre.x + right.x * x + up.x * y - eye.x) * away;
          xyz[at + 1] = eye.y + (centre.y + right.y * x + up.y * y - eye.y) * away;
          xyz[at + 2] = eye.z + (centre.z + right.z * x + up.z * y - eye.z) * away;
          const c = vertex * 4;
          rgba[c] = tint.r;
          rgba[c + 1] = tint.g;
          rgba[c + 2] = tint.b;
          rgba[c + 3] = alpha;
        };
        const base = patch * VERTICES_PER_PATCH;
        put(base, 0, 0, strength);
        RINGS.forEach((ring, r) => {
          const a = Math.max(wide * CORE_SHARE, wide + ring.at * reach);
          const b = Math.max(tall * CORE_SHARE, tall + ring.at * reach);
          for (let segment = 0; segment < SEGMENTS; segment += 1) {
            put(base + 1 + r * SEGMENTS + segment, a * (COS[segment] ?? 0), b * (SIN[segment] ?? 0), strength * ring.share);
          }
        });
        patch += 1;
      }
    }
    geometry.setDrawRange(0, patch * INDICES_PER_PATCH);
    positions.needsUpdate = true;
    colors.needsUpdate = true;
    // Nothing to draw is no draw call.
    if (mesh.current) mesh.current.visible = visible && patch > 0;
  });

  return (
    <mesh ref={mesh} geometry={geometry} material={material} visible={false} frustumCulled={false} raycast={NO_RAYCAST} renderOrder={0} />
  );
}
