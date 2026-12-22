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
  chest: [-0.1875, 1.2225, 0.0191, 0.1875, 1.4387, 0.1647],
  back: [-0.1977, 0.9878, -0.0921, 0.1977, 1.4798, 0.0100],
  shoulders: [-0.2925, 1.2490, -0.0613, 0.2925, 1.4394, 0.0943],
  biceps: [-0.3216, 1.1083, 0.0063, 0.3216, 1.2958, 0.0865],
  triceps: [-0.3210, 1.1140, -0.0518, 0.3210, 1.2952, 0.0248],
  core: [-0.1919, 0.9810, -0.0207, 0.1919, 1.2900, 0.1424],
  quadriceps: [-0.1922, 0.5229, -0.0123, 0.1922, 0.7121, 0.1280],
  hamstringsGlutes: [-0.1760, 0.5396, -0.0471, 0.1760, 0.7077, 0.0138],
  calves: [-0.2020, 0.1478, -0.0767, 0.2019, 0.4828, 0.0647],
  forearms: [-0.3728, 0.9008, -0.0182, 0.3728, 1.1365, 0.0823],
};
