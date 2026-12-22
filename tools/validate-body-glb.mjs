#!/usr/bin/env node
/**
 * Validates the Momentum body GLB against the muscle-group contract.
 *
 * Run:  node tools/validate-body-glb.mjs public/models/momentum-body.glb
 *
 * Exits non-zero on any contract violation. A broken muscle mapping must fail
 * loudly in CI rather than reach a device as a dead region.
 *
 * The model is Forma IV (D257): MakeHuman's base mesh, refined, sculpted,
 * clothed and cut by tools/body/forma/, licensed CC0 1.0. What is checked:
 *
 *   structure     one mesh, eleven primitives, the material name is the
 *                 muscle-group id, shared position, normal and colour lists,
 *                 only the two packings the app can open, a closed surface,
 *                 the size
 *   frame         height, width, feet on the ground, the body on its axis
 *   envelopes     where each region lies, as a share of the body's height
 *   borders       every group in one piece on each side of the body, wrists
 *                 and ankles cut straight, no border in steps
 *   check points  a ray at a fixed place meets the region it must (§14)
 *   measures      the proportions and the posture of tools/body/MEASURES.md
 *                 whose targets are confirmed
 *   licence       the file names its source
 *
 * The ten ids below are a copy of `MuscleGroup` in src/core/model/index.ts.
 * They are duplicated here on purpose: this script must be runnable without
 * the TypeScript build.
 */
import { readFileSync } from 'node:fs';
import { TARGETS, borderSteps, format, measure, openEdges, passes, readBody, regionBorders, regionSpans, targetText } from './body/measure-body.mjs';
import { chunksOf, readGlb } from './body/glb.mjs';
import { runCheckPoints } from './body/checkpoints.mjs';

const MUSCLE_GROUPS = [
  'chest', 'back', 'shoulders', 'biceps', 'triceps',
  'core', 'quadriceps', 'hamstringsGlutes', 'calves', 'forearms',
];
const INERT = 'none';

// Expected model frame. A body that drifts out of these is a pipeline bug.
const EXPECT = {
  heightMin: 1.60, heightMax: 1.90,   // metres, feet on the ground
  widthMax: 1.40,                     // arm span in an A-pose
  footY: 0.02,                        // |min.y| must be under this
  centreX: 0.03,                      // |centre.x| — the body stands on the axis
  maxTriangles: 110000,
  minTrianglesPerGroup: 400,
  // 700 KB as this project counts them: the guide's ceiling for the download
  // on a phone. Forma IV carries twice the triangles of the body before it
  // in 566 KB, because its buffers are packed (EXT_meshopt_compression).
  maxBytes: 700 * 1024,
};

/**
 * Where each region lies, as shares of the body's height: the lowest it may
 * reach, the highest it may reach, and how far it must reach at least
 * (`from` down to, `to` up to). Measured on Forma IV (in brackets), with two
 * percent of slack: enough for another pose of the same pipeline, too little
 * for a region that crossed a joint.
 */
const ENVELOPE = {
  // The lower leg, from the ankle's cut [8.4] to under the knee [27.6]. Must
  // not reach the foot, must not climb into the knee.
  calves: { low: 0.065, high: 0.295, from: 0.105, to: 0.255 },
  // The thigh, front, from above the kneecap [29.9] to the hem [40.7].
  quadriceps: { low: 0.28, high: 0.425, from: 0.32, to: 0.385 },
  // The thigh, behind, from above the hollow of the knee [30.8] to the hem [40.4].
  hamstringsGlutes: { low: 0.29, high: 0.425, from: 0.33, to: 0.385 },
  // The belly with its flanks, from the waistband [56.1] to under the chest,
  // highest at the side, where the pectoral's edge rises to the armpit [73.7].
  core: { low: 0.54, high: 0.755, from: 0.58, to: 0.69 },
  // The pectoral, from its fold under the nipple [69.9] to the collarbone [82.2].
  chest: { low: 0.68, high: 0.84, from: 0.72, to: 0.80 },
  // Latissimus, erectors, trapezius: from the waistband [56.4] to the nape [84.6].
  back: { low: 0.545, high: 0.865, from: 0.585, to: 0.825 },
  // The deltoid, from its insertion on the arm [71.4] to the acromion [82.3].
  shoulders: { low: 0.695, high: 0.845, from: 0.735, to: 0.80 },
  // The upper arm, front [63.3–74.0] and back [63.7–74.0]: from the elbow to
  // the deltoid. Must not cross the elbow.
  biceps: { low: 0.615, high: 0.76, from: 0.655, to: 0.72 },
  triceps: { low: 0.615, high: 0.76, from: 0.655, to: 0.72 },
  // The forearm, from the wrist's cut [51.5] to the elbow [64.9]. Must not
  // reach the hand.
  forearms: { low: 0.495, high: 0.67, from: 0.535, to: 0.63 },
};

/** In how many closed lines each group ends: one round the trunk, one or two on each limb. */
const LINES = {
  chest: 1, back: 1, core: 1, shoulders: 2, biceps: 2, triceps: 2,
  quadriceps: 2, hamstringsGlutes: 2, calves: 4, forearms: 4,
};

/**
 * How far a border may stray from its own course before it counts as a step,
 * in metres (`borderSteps`). The visible borders of Forma IV stay under half
 * a millimetre; the most is 1.8, where two lines turn deep in the armpit.
 */
const STEP = 0.0022;

/**
 * The measures that are held, of the fourteen in tools/body/MEASURES.md. Out
 * are the three whose targets are not yet checked at their source — knee
 * height, crotch height and the shoulder breadth, whose window is to become
 * 27–32 % once it is (the owner at the gate, D165). They enter here then.
 */
const HELD_MEASURES = [
  'headHeight', 'acromionHeight', 'upperArm', 'forearm', 'hand', 'footLength',
  'neckToHead', 'symmetry', 'armAbduction', 'elbowFlexion', 'toeOut',
];

/**
 * Two of them follow the owner's reference (docs/v5/referenzen/06) and not
 * the guide: its neck is slimmer beside its head, and its arms hang closer.
 */
const REFERENCE = { neckToHead: [0.69, 0.73], armAbduction: [10.5, 12.5] };

const file = process.argv[2];
if (!file) {
  console.error('usage: node tools/validate-body-glb.mjs <path-to.glb>');
  process.exit(2);
}

const problems = [];
const notes = [];
const fail = (m) => problems.push(m);

/* ── parse ─────────────────────────────────────────────────────────────── */

const raw = readFileSync(file);
let json;
try { ({ json } = chunksOf(raw)); } catch (error) { console.error(error.message); process.exit(2); }
// What a required extension the tools cannot open would do to the reading is
// said below; the lists are opened only once the structure holds.
const lists = readGlb(raw);
const read = (index) => lists.list(index);

/* ── structure ─────────────────────────────────────────────────────────── */

const meshes = json.meshes || [];
if (meshes.length !== 1) fail(`expected exactly 1 mesh, found ${meshes.length}`);
const prims = (meshes[0] || {}).primitives || [];
notes.push(`primitives: ${prims.length}`);

if (json.skins) fail('model must not be skinned');
if (json.animations && json.animations.length) fail('model must carry no animations');

const ext = json.extensionsRequired || [];
// The first needs no decoder; the second is opened by the decoder three.js
// ships, which is part of the app's own code and works offline.
const KNOWN = ['KHR_mesh_quantization', 'EXT_meshopt_compression'];
for (const e of ext) if (!KNOWN.includes(e)) fail(`unsupported required extension "${e}" — the app has no decoder for it`);
notes.push(`extensionsRequired: ${ext.length ? ext.join(', ') : '(none)'}`);

if (raw.byteLength > EXPECT.maxBytes) {
  fail(`the file is ${raw.byteLength} bytes — over ${EXPECT.maxBytes} (700 KB), the ceiling for the download on a phone`);
}

/* ── attributes ────────────────────────────────────────────────────────── */

const posIdx = new Set(), nrmIdx = new Set(), colIdx = new Set();
// What every later check indexes into: without it the file is not read on.
let whole = prims.length > 0;
if (!prims.length) fail('the file has no mesh with primitives');
for (const p of prims) {
  const attributes = p.attributes ?? {};
  if (attributes.POSITION === undefined) { fail('a primitive has no POSITION'); whole = false; }
  if (attributes.NORMAL === undefined) fail('a primitive has no NORMAL — the body would render faceted');
  if (p.indices === undefined) { fail('a primitive is not indexed'); whole = false; }
  if ((json.materials ?? [])[p.material] === undefined) { fail('a primitive has no material — a region is the name of its material'); whole = false; }
  posIdx.add(attributes.POSITION);
  nrmIdx.add(attributes.NORMAL);
  colIdx.add(attributes.COLOR_0);
}
if (!whole) {
  console.error(`\n✗ ${problems.length} contract violation(s):`);
  for (const p of problems) console.error(`  - ${p}`);
  console.error('  (the file was not read further: every primitive needs its points, its triangles and its material first)');
  process.exit(1);
}
if (posIdx.size !== 1) fail(`primitives must share ONE position accessor (found ${posIdx.size}) — shared buffers are what keep this asset cheap`);
if (nrmIdx.size !== 1) fail(`primitives must share ONE normal accessor (found ${nrmIdx.size})`);
// The baked shade is a vertex colour. All regions carry the same list, or
// none does: a region without it would be drawn without its shade, and the
// viewer switches vertex colours on per mesh.
if (colIdx.size !== 1) fail('some primitives carry a vertex colour and some do not — the baked shade must be on all or on none');
notes.push(`baked shade: ${[...colIdx][0] === undefined ? 'none' : 'COLOR_0, shared'}`);

/* ── muscle mapping ────────────────────────────────────────────────────── */

const seen = new Map();
for (const p of prims) {
  const mat = json.materials[p.material];
  const name = mat ? mat.name : '(unnamed)';
  const tris = json.accessors[p.indices].count / 3;
  if (seen.has(name)) fail(`material "${name}" is used by more than one primitive — regions must be exactly one primitive each`);
  seen.set(name, tris);
}
for (const id of MUSCLE_GROUPS) {
  if (!seen.has(id)) fail(`MISSING muscle region "${id}"`);
  else if (seen.get(id) < EXPECT.minTrianglesPerGroup) fail(`region "${id}" has only ${seen.get(id)} triangles — probably collapsed`);
}
if (!seen.has(INERT)) fail(`missing inert "${INERT}" region (head, hands, feet)`);
for (const name of seen.keys()) {
  if (name !== INERT && !MUSCLE_GROUPS.includes(name)) fail(`unknown region "${name}" — not a Momentum MuscleGroup`);
}

/* ── geometry sanity ───────────────────────────────────────────────────── */

const posA = read([...posIdx][0]);
const vertexCount = posA.accessor.count;
const node = (json.nodes || []).find((n) => n.mesh === 0) || {};
const scale = node.scale || [1, 1, 1];
const translation = node.translation || [0, 0, 0];
if (posA.accessor.componentType !== 5126) {
  if (!ext.includes('KHR_mesh_quantization')) fail('quantized positions without KHR_mesh_quantization in extensionsRequired');
  if (Math.abs(scale[0] - scale[1]) > 1e-12 || Math.abs(scale[1] - scale[2]) > 1e-12) {
    fail('non-uniform dequantization scale — stored normals would be wrong after the inverse-transpose');
  }
}

const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (let i = 0; i < vertexCount; i++) {
  for (let c = 0; c < 3; c++) {
    const v = posA.data[i * 3 + c] * scale[c] + translation[c];
    if (v < min[c]) min[c] = v;
    if (v > max[c]) max[c] = v;
  }
}
const height = max[1] - min[1], width = max[0] - min[0], centreX = (max[0] + min[0]) / 2;
notes.push(`bbox  x[${min[0].toFixed(3)}, ${max[0].toFixed(3)}]  y[${min[1].toFixed(3)}, ${max[1].toFixed(3)}]  z[${min[2].toFixed(3)}, ${max[2].toFixed(3)}]`);
notes.push(`height ${height.toFixed(3)} m · width ${width.toFixed(3)} m · centreX ${centreX.toFixed(4)}`);

if (height < EXPECT.heightMin || height > EXPECT.heightMax) fail(`height ${height.toFixed(3)} m outside [${EXPECT.heightMin}, ${EXPECT.heightMax}]`);
if (width > EXPECT.widthMax) fail(`width ${width.toFixed(3)} m exceeds ${EXPECT.widthMax}`);
if (Math.abs(min[1]) > EXPECT.footY) fail(`feet are at y=${min[1].toFixed(4)}, expected the ground plane`);
if (Math.abs(centreX) > EXPECT.centreX) fail(`body is off-axis: centreX=${centreX.toFixed(4)}`);
if (height < width) fail('model does not look Y-up: it is wider than it is tall');

/* ── indices ───────────────────────────────────────────────────────────── */

let totalTris = 0;
for (const p of prims) {
  const { data } = read(p.indices);
  totalTris += data.length / 3;
  if (data.length % 3) fail('index count is not a multiple of 3');
  let bad = 0, degenerate = 0;
  for (let i = 0; i < data.length; i += 3) {
    const a = data[i], b = data[i + 1], c = data[i + 2];
    if (a >= vertexCount || b >= vertexCount || c >= vertexCount) bad++;
    if (a === b || b === c || a === c) degenerate++;
  }
  const name = json.materials[p.material].name;
  if (bad) fail(`region "${name}": ${bad} triangles index past the vertex buffer`);
  if (degenerate) fail(`region "${name}": ${degenerate} degenerate triangles`);
}
notes.push(`vertices ${vertexCount} · triangles ${totalTris}`);
if (totalTris > EXPECT.maxTriangles) fail(`${totalTris} triangles exceeds the budget of ${EXPECT.maxTriangles}`);

// A body is a closed surface: every edge lies between exactly two triangles.
// An open edge is a hairline that the background shows through. Where cloth
// lies on skin two points share one place; they are read as one.
const surface = problems.length ? null : readBody(file);
const open = surface ? openEdges(surface.tris, surface.labels.length) : 0;
if (open) fail(`the surface is not closed: ${open} edges do not lie between exactly two triangles`);

/* ── what follows reads the surface itself ─────────────────────────────── */

const structural = problems.length;
const body = structural ? null : surface;

/* ── anatomical envelopes ──────────────────────────────────────────────── */

if (body) {
  const spans = regionSpans(body);
  const pct = (v) => `${(v * 100).toFixed(1)}%`;
  for (const id of MUSCLE_GROUPS) {
    const span = spans[id];
    const env = ENVELOPE[id];
    if (span.low < env.low) fail(`region "${id}" reaches down to ${pct(span.low)} of height, below its envelope (${pct(env.low)})`);
    if (span.high > env.high) fail(`region "${id}" reaches up to ${pct(span.high)} of height, above its envelope (${pct(env.high)})`);
    if (span.low > env.from) fail(`region "${id}" stops at ${pct(span.low)} of height — it must reach down to ${pct(env.from)}`);
    if (span.high < env.to) fail(`region "${id}" ends at ${pct(span.high)} of height — it must reach up to ${pct(env.to)}`);
    // One Momentum group is two limbs, or two halves of the trunk: a region
    // that lost a side would still pass every count.
    if (!span.left || !span.right) fail(`region "${id}" is not on both sides of the body (left=${span.left}, right=${span.right})`);
    notes.push(`envelope ${id.padEnd(17)} y ${pct(span.low)}–${pct(span.high)} of height`);
  }
}

/* ── the borders ───────────────────────────────────────────────────────── */

if (body) {
  let worst = 0;
  for (const id of MUSCLE_GROUPS) {
    const lines = regionBorders(body, id);
    // One line more than expected is a stray patch, or a hole in the group.
    if (lines.length !== LINES[id]) fail(`region "${id}" ends in ${lines.length} lines, not ${LINES[id]} — a stray patch, or a hole`);
    // The hands and the feet begin at a straight cut: the lowest line on each side.
    if ((id === 'forearms' || id === 'calves') && lines.length === LINES[id]) {
      for (const line of lines.slice(-2)) {
        const where = `(${line.centre.map((v) => v.toFixed(2)).join(', ')})`;
        if (line.deviation > 0.001) fail(`the ${id === 'calves' ? 'ankle' : 'wrist'} at ${where} is not a straight cut: it leaves its plane by ${(line.deviation * 1000).toFixed(1)} mm`);
      }
    }
    const step = borderSteps(body, id);
    worst = Math.max(worst, step);
    if (step > STEP) fail(`the border of "${id}" runs in steps: ${(step * 1000).toFixed(2)} mm beside its own course`);
  }
  notes.push(`borders: every group in one piece, straight wrists and ankles, the roughest ${(worst * 1000).toFixed(2)} mm beside its course`);
}

/* ── check points ──────────────────────────────────────────────────────── */

if (body) {
  const results = runCheckPoints(body);
  for (const result of results.filter((r) => !r.ok)) {
    fail(`check point "${result.name}"${result.side ? ` (${result.side})` : ''}: the ray meets ${result.found ?? 'nothing'}, not ${result.expected.join(' or ')}`);
  }
  notes.push(`check points: ${results.filter((r) => r.ok).length} of ${results.length}`);
}

/* ── proportions and posture ───────────────────────────────────────────── */

if (body) {
  const { values, notes: measuring } = measure(body);
  for (const note of measuring) fail(`measuring: ${note}`);
  for (const key of HELD_MEASURES) {
    const range = REFERENCE[key];
    if (range) {
      if (!(values[key] >= range[0] && values[key] <= range[1])) fail(`${TARGETS[key].label}: ${format(key, values[key])}, outside the reference's ${range.join('–')}`);
    } else if (!passes(key, values[key])) {
      fail(`${TARGETS[key].label}: ${format(key, values[key])}, outside ${targetText(key)}`);
    }
  }
  notes.push(`measures: ${HELD_MEASURES.map((key) => format(key, values[key])).join(' · ')}`);
}

/* ── licence ───────────────────────────────────────────────────────────── */

// The body is MakeHuman's base mesh and targets, CC0 1.0. No attribution is
// owed; the file says where it comes from all the same, and it must not carry
// the notice of the model it replaced.
const copyright = (json.asset || {}).copyright || '';
if (!/MakeHuman/i.test(copyright) || !/CC0/i.test(copyright)) {
  fail('asset.copyright must name MakeHuman and CC0 — the source and the licence of the body');
}
if (/patmateee|CC-BY/i.test(copyright)) {
  fail('asset.copyright names the model of D156 — that body is no longer shipped');
}

/* ── report ────────────────────────────────────────────────────────────── */

console.log(`\n${file}`);
console.log(`  ${(raw.byteLength / 1024).toFixed(0)} KB`);
for (const n of notes) console.log(`  ${n}`);
console.log('  regions:');
for (const id of [...MUSCLE_GROUPS, INERT]) {
  console.log(`    ${seen.has(id) ? '✓' : '✗'} ${id.padEnd(18)} ${seen.get(id) ?? '—'}`);
}

if (problems.length) {
  console.error(`\n✗ ${problems.length} contract violation(s):`);
  for (const p of problems) console.error(`  - ${p}`);
  if (structural) console.error('  (the surface itself was not read: the structure must hold first)');
  process.exit(1);
}
console.log(`\n✓ muscle mapping ${MUSCLE_GROUPS.length}/${MUSCLE_GROUPS.length} · contract satisfied\n`);
