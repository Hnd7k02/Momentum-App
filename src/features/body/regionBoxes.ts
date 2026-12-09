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
  chest: [-0.1922, 1.2445, 0.0150, 0.1922, 1.4952, 0.1410],
  back: [-0.1840, 0.9668, -0.0944, 0.1841, 1.4987, 0.0689],
  shoulders: [-0.2794, 1.2792, -0.0630, 0.2794, 1.4657, 0.0884],
  biceps: [-0.3170, 1.1321, 0.0069, 0.3169, 1.3247, 0.0790],
  triceps: [-0.3139, 1.1342, -0.0398, 0.3139, 1.3173, 0.0296],
  core: [-0.1786, 0.8596, 0.0163, 0.1786, 1.2783, 0.1351],
  quadriceps: [-0.1882, 0.5189, -0.0171, 0.1882, 0.9933, 0.1258],
  hamstringsGlutes: [-0.1874, 0.5183, -0.0867, 0.1870, 0.9981, 0.0277],
  calves: [-0.2115, 0.1053, -0.0638, 0.2115, 0.5237, 0.0824],
  forearms: [-0.3680, 0.8974, -0.0029, 0.3680, 1.1682, 0.1529],
};
