import type { MuscleGroup } from '../../core/model';
import { STAGE, focusOn, pictureBox, type Box, type FocusStrip, type Point } from './framing';
import { MOTION, shortestDelta } from './motion';
import { REGION_FACING } from './muscleMeshMap';
import { REGION_BOXES } from './regionBoxes';

/**
 * The body's still in close-up (block 2b, contract §8, §9).
 *
 * A group's detail shows the group above its sheet. Where the viewer is not
 * there yet — the detail was opened from the list, which has no body, or
 * the graphics context is being replaced — the stage must not be an empty
 * field (D182), and a still of the whole body would show the wrong
 * picture. So the still of the whole body is shown **through the very
 * window the camera will show the group in**: the same box of the group
 * (`regionBoxes.ts`, made from the model), the same projection
 * (`pictureBox`), the same rule (`focusOn`) — as a CSS transform of a
 * picture instead of a view offset of a camera.
 *
 * Nothing here knows three.js: it is arithmetic, and it runs before the
 * viewer's code has arrived.
 */

/** How far a group may face away before the body turns to it: degrees. */
export const TURN_TO_SELECTION_BEYOND = 70;

const D2R = Math.PI / 180;

/**
 * The angle a body that has not been turned shows a group from: the front,
 * unless the group faces away — then the side it faces.
 */
export function startAzimuth(muscle: MuscleGroup): number {
  const want = REGION_FACING[muscle];
  return Math.abs(shortestDelta(0, want)) > TURN_TO_SELECTION_BEYOND ? want : 0;
}

/**
 * A group's box in the picture, with the camera at `azimuth` and at the
 * tilt it starts with — what the rig's own `keepBox` gives for the model.
 */
export function regionPictureBox(muscle: MuscleGroup, azimuth: number, aspect: number): Box | null {
  const [x0, y0, z0, x1, y1, z1] = REGION_BOXES[muscle];
  const yaw = azimuth * D2R;
  const pitch = MOTION.pitchStart * D2R;
  const [tx, ty, tz] = STAGE.target;
  const radius = STAGE.distance * Math.cos(pitch);
  const eye = [tx + radius * Math.sin(yaw), ty + STAGE.distance * Math.sin(pitch), tz + radius * Math.cos(yaw)] as const;
  // The camera's own axes, looking at the target with the world's up.
  const forward = [-Math.cos(pitch) * Math.sin(yaw), -Math.sin(pitch), -Math.cos(pitch) * Math.cos(yaw)] as const;
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)] as const;
  const up = [-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch)] as const;
  const points: [number, number, number][] = [];
  for (const x of [x0, x1]) {
    for (const y of [y0, y1]) {
      for (const z of [z0, z1]) {
        const v = [x - eye[0], y - eye[1], z - eye[2]] as const;
        points.push([
          v[0] * right[0] + v[1] * right[1] + v[2] * right[2],
          v[0] * up[0] + v[1] * up[1] + v[2] * up[2],
          -(v[0] * forward[0] + v[1] * forward[1] + v[2] * forward[2]),
        ]);
      }
    }
  }
  return pictureBox(points, aspect);
}

/** The window a still is shown through: which still, and which part of it. */
export interface StillWindow {
  /** The side the still shows: 0 the front, 180 the back. */
  azimuth: number;
  zoom: number;
  centre: Point;
}

/**
 * The window that shows a group in a strip of a stage — the one the camera
 * arrives at for a body that has not been turned.
 */
export function stillWindow(muscle: MuscleGroup, strip: FocusStrip, aspect: number): StillWindow | null {
  const azimuth = startAzimuth(muscle);
  const box = regionPictureBox(muscle, azimuth, aspect);
  if (!box) return null;
  return { azimuth, ...focusOn(box, strip) };
}

/**
 * The window as a transform of a box that holds the whole picture, from
 * its top left corner: the point of the picture at the window's centre
 * comes to stand in the box's middle, `zoom` times as large.
 */
export function stillTransform(window: Pick<StillWindow, 'zoom' | 'centre'>): string {
  const shift = (centre: number): string => `${(-(centre - 0.5 / window.zoom) * 100).toFixed(3)}%`;
  return `scale(${window.zoom.toFixed(4)}) translate(${shift(window.centre.x)}, ${shift(window.centre.y)})`;
}
