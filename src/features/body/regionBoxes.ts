import type { MuscleGroup } from '../../core/model';

/**
 * Where each group lies in the shipped body: the box of the triangles it
 * draws, in metres — min x, y, z, then max x, y, z.
 *
 * Made by `node tools/body/region-boxes.mjs` from the model and never
 * edited by hand; `regionBoxes.test.ts` holds it to the file. Its one
 * reader is the body's still in close-up (`stillWindow.ts`).
 */
export const REGION_BOXES: Readonly<Record<MuscleGroup, readonly [number, number, number, number, number, number]>> = {
  chest: [-0.1875, 1.2224, 0.0191, 0.1875, 1.4387, 0.1647],
  back: [-0.1963, 0.9878, -0.0865, 0.1963, 1.4798, 0.0100],
  shoulders: [-0.2924, 1.2490, -0.0574, 0.2924, 1.4387, 0.0942],
  biceps: [-0.3215, 1.1083, 0.0061, 0.3215, 1.2960, 0.0865],
  triceps: [-0.3209, 1.1140, -0.0516, 0.3209, 1.2942, 0.0248],
  core: [-0.1917, 0.9810, -0.0208, 0.1917, 1.2900, 0.1424],
  quadriceps: [-0.1922, 0.5229, -0.0123, 0.1922, 0.7120, 0.1280],
  hamstringsGlutes: [-0.1758, 0.5396, -0.0471, 0.1758, 0.7076, 0.0138],
  calves: [-0.2019, 0.1478, -0.0766, 0.2019, 0.4828, 0.0646],
  forearms: [-0.3728, 0.9008, -0.0182, 0.3728, 1.1365, 0.0822],
};
