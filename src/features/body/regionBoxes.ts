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
  chest: [-0.1843, 1.2300, -0.0011, 0.1831, 1.4888, 0.1423],
  back: [-0.1880, 0.9697, -0.1181, 0.1894, 1.4888, 0.0871],
  shoulders: [-0.2831, 1.2505, -0.0901, 0.2831, 1.4537, 0.0813],
  biceps: [-0.3193, 1.1034, -0.0519, 0.3210, 1.3036, 0.0614],
  triceps: [-0.3071, 1.1095, -0.0935, 0.3071, 1.3057, -0.0250],
  core: [-0.1796, 0.8892, -0.0045, 0.1793, 1.2800, 0.1390],
  quadriceps: [-0.1949, 0.5190, -0.0230, 0.1948, 0.9988, 0.1318],
  hamstringsGlutes: [-0.1788, 0.5190, -0.0927, 0.1785, 0.9818, 0.0307],
  calves: [-0.2037, 0.1074, -0.0824, 0.2037, 0.5193, 0.0793],
  forearms: [-0.3796, 0.8913, -0.0453, 0.3796, 1.1476, 0.0622],
};
