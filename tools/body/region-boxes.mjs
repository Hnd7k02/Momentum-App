import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readGlb } from './glb.mjs';

/**
 * Where each muscle group lies in the shipped body: the box of the
 * triangles it draws, in metres, in the model's own space — which is the
 * scene's, since the viewer places the model without a transform.
 *
 * The app reads this table for one thing: the body's still in close-up
 * (`features/body/stillWindow.ts`). Until the viewer has drawn its first
 * picture, a group's detail shows the still of the whole body through the
 * very window the camera will show the group in — and to say which window
 * that is without the model, it needs the group's box.
 *
 * The table is made here, from `public/models/momentum-body.glb`, and never
 * edited by hand:
 *
 *   node tools/body/region-boxes.mjs            # writes src/features/body/regionBoxes.ts
 *   node tools/body/region-boxes.mjs --check    # says whether the file still is what this makes
 *
 * `regionBoxes.test.ts` holds the committed table to the model on every
 * test run, and `body.mjs` compares it with the boxes the running viewer
 * computes (`BodyModel.regionBox`).
 */

const MODEL = fileURLToPath(new URL('../../public/models/momentum-body.glb', import.meta.url));
const OUT = fileURLToPath(new URL('../../src/features/body/regionBoxes.ts', import.meta.url));

/** The boxes of a GLB's primitives by material name: `{ name: [minX, minY, minZ, maxX, maxY, maxZ] }`. */
export function regionBoxesOf(buffer) {
  const { json, list } = readGlb(buffer);
  const node = json.nodes.find((candidate) => candidate.mesh !== undefined);
  if (!node || node.rotation || node.matrix) throw new Error('region boxes: the model node is expected to scale and move only');
  const scale = node.scale ?? [1, 1, 1];
  const move = node.translation ?? [0, 0, 0];

  const boxes = {};
  for (const primitive of json.meshes[node.mesh].primitives) {
    const name = json.materials[primitive.material].name;
    const position = list(primitive.attributes.POSITION);
    const index = list(primitive.indices);
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let at = 0; at < index.count; at += 1) {
      const vertex = index.data[at];
      for (let axis = 0; axis < 3; axis += 1) {
        const value = position.data[vertex * 3 + axis] * scale[axis] + move[axis];
        if (value < box[axis]) box[axis] = value;
        if (value > box[axis + 3]) box[axis + 3] = value;
      }
    }
    boxes[name] = box;
  }
  return boxes;
}

/** The table as the app's source file: four decimals, a tenth of a millimetre. */
export function regionBoxesSource(boxes) {
  const groups = Object.keys(boxes).filter((name) => name !== 'none');
  const row = (name) => `  ${name}: [${boxes[name].map((value) => (Math.round(value * 1e4) / 1e4).toFixed(4)).join(', ')}],`;
  return `import type { MuscleGroup } from '../../core/model';

/**
 * Where each group lies in the shipped body: the box of the triangles it
 * draws, in metres — min x, y, z, then max x, y, z.
 *
 * Made by \`node tools/body/region-boxes.mjs\` from the model and never
 * edited by hand; \`regionBoxes.test.ts\` holds it to the file. Its one
 * reader is the body's still in close-up (\`stillWindow.ts\`).
 */
export const REGION_BOXES: Readonly<Record<MuscleGroup, readonly [number, number, number, number, number, number]>> = {
${groups.map(row).join('\n')}
};
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const source = regionBoxesSource(regionBoxesOf(readFileSync(MODEL)));
  if (process.argv.includes('--check')) {
    const now = readFileSync(OUT, 'utf8');
    if (now !== source) {
      console.error('src/features/body/regionBoxes.ts is not what tools/body/region-boxes.mjs makes of the model.');
      process.exit(1);
    }
    console.log('regionBoxes.ts matches the model.');
  } else {
    writeFileSync(OUT, source);
    console.log(`wrote ${OUT}`);
  }
}
