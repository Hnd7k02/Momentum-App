/** Simplify each region on its own with its border held, then write the GLB. */
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier as S, MeshoptEncoder as E } from 'meshoptimizer';
import { createHash } from 'node:crypto';
await S.ready; await E.ready; S.useExperimentalFeatures = true;
const [, , raw, out, budget = '100000', err = '0.0006'] = process.argv;
const f32 = (x) => { const b = readFileSync(raw + x); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const { points: N, triangles: T } = JSON.parse(readFileSync(raw + '.json', 'utf8'));
const P = f32('.pos'), n = f32('.nrm'), C = f32('.col'); const ib = readFileSync(raw + '.idx'); const I = new Uint32Array(ib.buffer.slice(ib.byteOffset, ib.byteOffset + ib.length)); const L = readFileSync(raw + '.lab'), pin = readFileSync(raw + '.pin');
export const NAMES = ['none', 'chest', 'back', 'shoulders', 'biceps', 'triceps', 'core', 'quadriceps', 'hamstringsGlutes', 'calves', 'forearms'];
// The cut may create a zero-width triangle at the waistband. Join exact
// duplicates within the fabric only, preserving its separate skin boundary.
const cloth = new Map();
for (let t=0; t<T; t++) if (L[t]===100) for (let k=0;k<3;k++) {
  const i=3*t+k, v=I[i], key=P.slice(3*v,3*v+3).join();
  if (cloth.has(key)) I[i]=cloth.get(key);
  else cloth.set(key,v);
}
// a point between two regions belongs to the line between them and stays
const owner = new Int16Array(N).fill(-1), lock = new Uint8Array(N);
for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) { const v = I[3 * t + k]; if (owner[v] === -1) owner[v] = L[t]; else if (owner[v] !== L[t]) lock[v] = 1; }
for (let v = 0; v < N; v++) if (pin[v]) lock[v] = 1;
const byLab = new Map(); for (let t = 0; t < T; t++) { const l = L[t]; if (l===100 && new Set(I.slice(3*t,3*t+3)).size<3) continue; if (!byLab.has(l)) byLab.set(l, []); byLab.get(l).push(I[3 * t], I[3 * t + 1], I[3 * t + 2]); }
// thin the lines first: every other point of a long straight border may go
const at = new Float32Array(N * 6); for (let v = 0; v < N; v++) { at[6 * v] = n[3 * v]; at[6 * v + 1] = n[3 * v + 1]; at[6 * v + 2] = n[3 * v + 2]; at[6 * v + 3] = C[4 * v]; at[6 * v + 4] = C[4 * v + 1]; at[6 * v + 5] = C[4 * v + 3]; }
// where a phone looks closest the surface keeps more points
const share = { 0: 1.0, 100: .75, 1: 1.25, 2: 1.0, 3: 1.2, 4: 1.2, 5: 1.1, 6: 1.35, 7: 1.0, 8: 1.0, 9: .85, 10: 1.0 };
let area = {}, sum = 0;
for (const [l, idx] of byLab) { let a = 0; for (let t = 0; t < idx.length; t += 3) { const [i, j, k] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3]; const u = [0, 1, 2].map((c) => P[j + c] - P[i + c]), w = [0, 1, 2].map((c) => P[k + c] - P[i + c]); a += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; } area[l] = a * share[l]; sum += area[l]; }
/** Taking a point away can fold two triangles onto each other, back to back: together they are nothing. */
function withoutFlaps(tri) {
  const at = new Map(), gone = new Set();
  for (let t = 0; t < tri.length; t += 3) {
    const [a, b, c] = tri.slice(t, t + 3); const key = [a, b, c].sort((x, y) => x - y).join();
    const side = [[a, b, c], [b, c, a], [c, a, b]].find((v) => v[0] === Math.min(a, b, c)); const up = side[1] < side[2];
    const other = at.get(key); if (other && other.up !== up) { gone.add(other.t); gone.add(t); at.delete(key); } else at.set(key, { t, up });
  }
  return tri.filter((_, i) => !gone.has(i - (i % 3)));
}
const parts = NAMES.map(() => []); const scale = S.getScale(P, 3); console.log('extent', scale.toFixed(1));
for (const [l, idx] of byLab) {
  const target = Math.round(+budget * area[l] / sum) * 3;
  const [r, e] = S.simplifyWithAttributes(new Uint32Array(idx), P, 3, at, 6, [1.1, 1.1, 1.1, .6, l === 100 ? .3 : .12, .5], lock, target, +err, ['LockBorder', 'Sparse']);
  const kept = withoutFlaps(r);
  console.log((l === 100 ? 'cloth' : NAMES[l]).padEnd(17), idx.length / 3, '->', kept.length / 3, 'error', e.toFixed(5), kept.length < r.length ? `flaps ${(r.length - kept.length) / 6}` : ''); { const to = parts[l === 100 ? 0 : l]; for (const v of kept) to.push(v); }
}
// one shared list of points, in the order the triangles ask for them
// Fill isolated triangular gaps left by the face triangulation. The two
// boundaries of the shorts remain separate for their different materials.
const boundary = new Map();
for (const part of parts) for (let i = 0; i < part.length; i++) {
  const a = part[i], b = part[i%3 === 2 ? i-2 : i+1];
  if (!boundary.delete(b*N+a)) boundary.set(a*N+b, [a,b]);
}
const next = new Map(boundary.values());
const rim = new Set(next.keys());
for (const [a,b] of next) {
  const c = next.get(b);
  if (a < b && a < c && next.get(c) === a) parts[0].push(c,b,a);
}
// each region's triangles are put in a good order among themselves, never across regions
// A clipped corner at the waistband can leave a triangle hanging from
// a seam that is already closed. Count after matching skin to cloth.
const seam = new Map(), weld = new Map(), counts = new Map();
for (const v of rim) {
  const key = P.slice(3*v,3*v+3).join();
  if (!seam.has(key)) seam.set(key,v);
  weld.set(v,seam.get(key));
}
function edge(part,i) {
  const a=part[i], b=part[i%3===2?i-2:i+1];
  const x=weld.get(a)??a, y=weld.get(b)??b;
  return Math.min(x,y)*N+Math.max(x,y);
}
for (const part of parts) for(let i=0;i<part.length;i++) {
  const k=edge(part,i);
  counts.set(k,(counts.get(k)??0)+1);
}
for (const part of parts) for(let i=part.length-3;i>=0;i-=3) {
  if (counts.get(edge(part,i))===2) continue;
  const sides=[0,1,2].map(j=>counts.get(edge(part,i+j))).sort();
  if (sides.join()==='1,1,3') part.splice(i,3);
}
const sorted = parts.map((p) => { const own = new Uint32Array(p); const [map] = E.reorderMesh(own, true, false); const back = new Uint32Array(own.length); for (let v = 0; v < map.length; v++) if (map[v] !== 0xffffffff) back[map[v]] = v; return own.map((v) => back[v]); });
const all = new Uint32Array(sorted.reduce((n_, p) => n_ + p.length, 0)); { let k = 0; for (const p of sorted) { all.set(p, k); k += p.length; } }
const [re, unique] = E.reorderMesh(all, false, false); let o = 0; const idx = parts.map((p) => { const s = all.subarray(o, o + p.length); o += p.length; return s; });
const Q = 16383, H = 0.875, U = 1.75 / 536; const pos = new Int16Array(unique * 4), nor = new Float32Array(unique * 4), col = new Uint8Array(unique * 4); const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; const b8 = (x) => Math.max(0, Math.min(255, Math.round(x * 255)));
let floor = Infinity; for (let v = 0; v < N; v++) floor = Math.min(floor, P[3 * v + 1]);
let top = -Infinity; for (let v = 0; v < N; v++) top = Math.max(top, P[3 * v + 1]);
const fit = 536 / (top - floor);
for (let v = 0; v < N; v++) { const w = re[v]; if (w === 0xffffffff) continue; const p = [P[3 * v] * fit * U, (P[3 * v + 1] - floor) * fit * U - H, P[3 * v + 2] * fit * U]; for (let c = 0; c < 3; c++) { const q = Math.round(p[c] / H * Q); pos[4 * w + c] = q; lo[c] = Math.min(lo[c], q); hi[c] = Math.max(hi[c], q); nor[4 * w + c] = n[3 * v + c]; } col[4 * w] = b8(C[4 * v]); col[4 * w + 1] = b8(.5 + C[4 * v + 1] * .5); col[4 * w + 2] = b8(C[4 * v + 2]); col[4 * w + 3] = b8(C[4 * v + 3]); }
console.log('points', unique, 'triangles', all.length / 3);
const views = [], accessors = [], primitives = []; let packed = [], at0 = 0, rawBytes = 0;
const put = (bytes, meta) => { const pad = (4 - (bytes.length % 4)) % 4; views.push({ buffer: 1, byteOffset: rawBytes, byteLength: meta.count * meta.byteStride, ...(meta.target === 34962 ? { byteStride: meta.byteStride } : {}), target: meta.target, extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: at0, byteLength: bytes.length, byteStride: meta.byteStride, count: meta.count, mode: meta.mode, ...(meta.filter ? { filter: meta.filter } : {}) } } }); packed.push(bytes, new Uint8Array(pad)); at0 += bytes.length + pad; rawBytes += meta.count * meta.byteStride; rawBytes += (4 - rawBytes % 4) % 4; return views.length - 1; };
const u8 = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
const sizes = {};
const a = E.encodeVertexBuffer(u8(pos), unique, 8); sizes.position = a.length;
accessors.push({ bufferView: put(a, { count: unique, byteStride: 8, mode: 'ATTRIBUTES', target: 34962 }), componentType: 5122, type: 'VEC3', count: unique, min: lo, max: hi });
const oct = E.encodeFilterOct(nor, unique, 8, 11); const b = E.encodeVertexBuffer(oct, unique, 8); sizes.normal = b.length;
accessors.push({ bufferView: put(b, { count: unique, byteStride: 8, mode: 'ATTRIBUTES', filter: 'OCTAHEDRAL', target: 34962 }), componentType: 5122, normalized: true, type: 'VEC3', count: unique });
const c = E.encodeVertexBuffer(col, unique, 4); sizes.color = c.length;
accessors.push({ bufferView: put(c, { count: unique, byteStride: 4, mode: 'ATTRIBUTES', target: 34962 }), componentType: 5121, normalized: true, type: 'VEC4', count: unique });
const wide = unique > 65535; sizes.index = 0;
idx.forEach((s, i) => { const arr = wide ? new Uint32Array(s) : new Uint16Array(s); const size = wide ? 4 : 2; const enc = E.encodeIndexBuffer(u8(arr), arr.length, size); sizes.index += enc.length; const bv = put(enc, { count: arr.length, byteStride: size, mode: 'TRIANGLES', target: 34963 }); accessors.push({ bufferView: bv, componentType: wide ? 5125 : 5123, type: 'SCALAR', count: arr.length }); primitives.push({ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: accessors.length - 1, material: i }); console.log(NAMES[i], arr.length / 3); });
console.log(sizes);
const ext = ['KHR_mesh_quantization', 'EXT_meshopt_compression'];
const doc = { asset: { version: '2.0', generator: 'Momentum Forma IV', copyright: 'Body built from the MakeHuman base mesh and targets and the skinning weights of Anny (NAVER Corp.), all CC0 1.0 Universal' }, extensionsRequired: ext, extensionsUsed: ext, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, translation: [0, H, 0], scale: [H / Q, H / Q, H / Q] }], meshes: [{ primitives }], materials: NAMES.map((name) => ({ name })), buffers: [{ byteLength: at0 }, { byteLength: rawBytes, extensions: { EXT_meshopt_compression: { fallback: true } } }], bufferViews: views, accessors };
let js = Buffer.from(JSON.stringify(doc)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]); const bin = Buffer.concat(packed.map((x) => Buffer.from(x))); const head = Buffer.alloc(20); head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + bin.length, 8); head.writeUInt32LE(js.length, 12); head.write('JSON', 16); const h2 = Buffer.alloc(8); h2.writeUInt32LE(bin.length, 0); h2.write('BIN\0', 4);
const file = Buffer.concat([head, js, h2, bin]); writeFileSync(out, file); console.log(file.length, 'bytes', createHash('sha256').update(file).digest('hex'));
