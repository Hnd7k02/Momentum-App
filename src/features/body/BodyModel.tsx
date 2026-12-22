/**
 * The body mesh: loads the GLB, resolves the muscle contract, answers taps.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Box3, Group, Mesh, Raycaster, Vector2, Vector3 } from 'three';
import { addAfterEffect, useThree } from '@react-three/fiber';
import { isLoaded, useGLTF } from './useGLTF';
import type { MuscleGroup } from '../../core/model';
import type { BodyTap } from './CameraRig';
import { resolveMuscleMeshes, type MuscleMeshes } from './muscleMeshMap';
import { groupAtTap } from './picking';
import { Surface } from './surface';
import { useMuscleHighlight, type MuscleVisual, type ShimmerLevels } from './useMuscleHighlight';
import { FROM_MEMORY, bodyMeasure, isMeasuring, resourceFacts, resourceSince, type FrameActivity } from '../measure/measure';

/**
 * Where the shipped model lives, under whatever base the app is served from
 * — `/Momentum-App/` on the production site, another for a preview build. An
 * absolute `/models/…` would break under either.
 */
export const BODY_MODEL_URL = `${import.meta.env.BASE_URL}models/momentum-body.glb`;

/** Each group's box in the world: what a zoom keeps in its window. */
export type RegionBoxes = Map<MuscleGroup, Box3>;

/**
 * Each group's box by side of the body — one box for a group that lies
 * across the middle, two for a pair of limbs: what the shimmer lies behind.
 */
export type RegionSides = Map<MuscleGroup, Box3[]>;

export type BodyModelProps = {
  /** Defaults to BODY_MODEL_URL. Override for a versioned or injected asset. */
  modelUrl?: string;
  visuals?: Partial<Record<MuscleGroup, MuscleVisual>>;
  selected?: MuscleGroup | null;
  tinted?: boolean;
  /** The model is in the scene, compiled and about to be drawn for the first time. */
  onReady?: (meshes: MuscleMeshes, boxes: RegionBoxes, sides: RegionSides) => void;
  onError?: (error: Error) => void;
  /** Registers the tap handler with the parent so CameraRig can drive it. */
  registerPick?: (pick: (tap: BodyTap) => MuscleGroup | null) => void;
  /** What each frame is drawn for, for the measuring display. */
  activity?: MutableRefObject<FrameActivity>;
  /** The viewer is held: a change of colour is shown at once, in the one frame it gets. */
  still?: MutableRefObject<boolean>;
  /** Where the eased shimmer of each group is written, for `BodyShimmer`. */
  shimmer?: MutableRefObject<ShimmerLevels>;
};

/**
 * The box of one region in the world — of the triangles it draws, not of
 * the vertices it could draw.
 *
 * The regions of the body share one vertex buffer and each draws its own
 * triangles of it. `Box3.setFromObject` reads a geometry's whole position
 * attribute, so it gave every region the box of the whole body: a zoom
 * then "kept the group in view" by keeping the body's middle, and block
 * 7C, which shows a group enlarged above its sheet, found every group as
 * tall as the body. The box is built from the vertices the region's own
 * indices name.
 */
function regionBox(mesh: Mesh, side: -1 | 0 | 1 = 0): Box3 {
  const position = mesh.geometry.getAttribute('position');
  const index = mesh.geometry.getIndex();
  if (!position || !index) return new Box3().setFromObject(mesh);
  const box = new Box3();
  const point = new Vector3();
  const { start, count } = mesh.geometry.drawRange;
  const end = Math.min(index.count, Number.isFinite(count) ? start + count : index.count);
  for (let at = Math.max(0, start); at < end; at += 1) {
    point.fromBufferAttribute(position, index.getX(at)).applyMatrix4(mesh.matrixWorld);
    if (side !== 0 && Math.sign(point.x) === -side) continue;
    box.expandByPoint(point);
  }
  return box.isEmpty() && side === 0 ? new Box3().setFromObject(mesh) : box;
}

/** Two halves this far apart, in metres, are two limbs and not one surface. */
const SIDES_APART = 0.02;

/** A group's box on each side of the body, or the one box of a group that lies across its middle. */
function regionSides(mesh: Mesh, whole: Box3): Box3[] {
  const left = regionBox(mesh, -1);
  const right = regionBox(mesh, 1);
  if (left.isEmpty() || right.isEmpty() || right.min.x - left.max.x < SIDES_APART) return [whole];
  return [left, right];
}

export function BodyModel({
  modelUrl = BODY_MODEL_URL,
  visuals,
  selected,
  tinted,
  onReady,
  onError,
  registerPick,
  activity,
  still,
  shimmer,
}: BodyModelProps) {
  const { camera, invalidate, gl, scene } = useThree();
  const root = useRef<Group>(null);
  const [meshes, setMeshes] = useState<MuscleMeshes | null>(null);
  /** Head with neck, hands and feet: no group, and never a state. */
  const [neutral, setNeutral] = useState<Mesh[] | null>(null);
  /** The materials are compiled: the body may be drawn. */
  const [ready, setReady] = useState(false);
  // Whether the model had been asked for before this viewer did: then
  // nothing is fetched, and the measuring display says so.
  const wasLoaded = useRef(isLoaded(modelUrl));
  const { gltf, error } = useGLTF(modelUrl);
  const raycaster = useMemo(() => new Raycaster(), []);
  /** The surface a tap asks, built when the first tap comes: the body stands where it stands. */
  const surface = useRef<Surface<MuscleGroup | null> | null>(null);
  /**
   * The compile that is in flight, if one is. three polls the programs of
   * the materials it was handed until they are ready, and a material that
   * is disposed meanwhile has no program to ask: the poll throws, in a
   * timer, where nothing can catch it. So a material that is no longer
   * needed — the screen was left while the body loaded — is disposed when
   * the compile it is part of has finished.
   */
  const compiling = useRef<Promise<unknown> | null>(null);

  // A fetch or parse failure is the viewer's to show, not ours to hide.
  useEffect(() => {
    if (error) onError?.(error);
  }, [error, onError]);

  useEffect(() => {
    if (!gltf) return;
    try {
      const resolved = resolveMuscleMeshes(gltf.scene);
      // What belongs to no group is the neutral zone (head, hands, feet): it
      // gets a material with the regions and can never take a state's colour.
      const rest: Mesh[] = [];
      gltf.scene.traverse((o) => {
        const mesh = o as Mesh;
        if (mesh.isMesh && !mesh.userData.muscle) rest.push(mesh);
      });
      surface.current = null;
      setReady(false);
      setNeutral(rest);
      setMeshes(resolved);
    } catch (e) {
      onError?.(e as Error);
    }
  }, [gltf, onError]);

  // The region materials are made here, in the commit that set `meshes`.
  useMuscleHighlight({ meshes, neutral, visuals, selected, tinted, invalidate, activity, still, compiling, shimmer });

  /*
   * Compile before the body is shown, and compile what will be drawn: the
   * region materials exist by now (the hook above made them), so this is
   * every program the first picture needs. Until block 7B the model was
   * compiled with the materials the file brought, the regions got theirs
   * afterwards, and their program was compiled inside the first visible
   * frame — the stall this was written to avoid. The body stays hidden
   * until the compile is done, so no frame can draw it half-dressed.
   */
  useEffect(() => {
    if (!gltf || !meshes) return undefined;
    let cancelled = false;
    const show = () => {
      if (cancelled) return;
      gltf.scene.updateMatrixWorld(true);
      const boxes: RegionBoxes = new Map();
      const sides: RegionSides = new Map();
      for (const [id, mesh] of meshes) {
        const box = regionBox(mesh);
        boxes.set(id, box);
        sides.set(id, regionSides(mesh, box));
      }
      setReady(true);
      onReady?.(meshes, boxes, sides);
      invalidate();
    };
    const compile = gl.compileAsync(gltf.scene, camera, scene);
    compiling.current = compile;
    const done = () => {
      if (compiling.current === compile) compiling.current = null;
    };
    compile.then(done, done);
    compile.then(show, show);
    return () => {
      cancelled = true;
    };
  }, [gltf, meshes, gl, camera, scene, onReady, invalidate]);

  // The measuring display (block 7B): when the model was there, and where
  // the browser says it came from — or that it was not fetched at all,
  // because an earlier viewer had asked for it — and when the first picture
  // with it had been drawn. Neither asks for a frame.
  useEffect(() => {
    if (!gltf || !isMeasuring()) return;
    const file = modelUrl.split('/').pop()?.split('?')[0] ?? modelUrl;
    const escaped = file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const request = resourceSince(new RegExp(`${escaped}(?:\\?|$)`), bodyMeasure.since ?? 0);
    bodyMeasure.modelReady(performance.now(), request || !wasLoaded.current ? resourceFacts(request) : FROM_MEMORY);
  }, [gltf, modelUrl]);
  useEffect(() => {
    if (!ready || !isMeasuring()) return undefined;
    const stop = addAfterEffect(() => {
      bodyMeasure.firstFrame(performance.now());
      stop();
    });
    return stop;
  }, [ready]);

  /**
   * The group a tap means (`picking.ts`): the surface seen where it landed,
   * and failing that the nearest group within twelve pixels. A neutral
   * surface is a surface — it hides what is behind it.
   */
  const pick = useCallback(
    (tap: BodyTap): MuscleGroup | null => {
      const body = root.current;
      if (!body || !meshes || !ready) return null;
      surface.current ??= new Surface<MuscleGroup | null>([
        ...[...meshes].map(([id, mesh]) => [mesh, id] as const),
        ...(neutral ?? []).map((mesh) => [mesh, null] as const),
      ]);
      const seen = surface.current;
      const point = new Vector2();
      const look = (dx: number, dy: number): MuscleGroup | null => {
        point.set(((tap.x + dx) / tap.width) * 2 - 1, -((tap.y + dy) / tap.height) * 2 + 1);
        raycaster.setFromCamera(point, camera);
        // The first surface is the one the eye sees; a neutral one is nobody's.
        return seen.meets(raycaster.ray) ?? null;
      };
      return groupAtTap(look);
    },
    [camera, meshes, neutral, raycaster, ready],
  );

  useEffect(() => {
    registerPick?.(pick);
  }, [pick, registerPick]);

  if (!gltf) return null;
  return (
    <group ref={root} visible={ready}>
      <primitive object={gltf.scene} />
    </group>
  );
}
