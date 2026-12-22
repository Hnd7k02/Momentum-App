/**
 * Reading the body's file without a renderer.
 *
 * The body is packed twice over: positions as 16-bit integers with one scale
 * (KHR_mesh_quantization), and every buffer once more with the meshopt codec
 * (EXT_meshopt_compression), which is what brings a surface of a hundred
 * thousand triangles down to the size of a photograph. The tools that check
 * the file read it here, with the decoder the app itself ships: what they
 * measure is what the phone draws.
 */
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

await MeshoptDecoder.ready;

const TYPES = {
  5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array,
};
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

/** The two chunks of a binary glTF: its description, and its bytes. */
export function chunksOf(buffer) {
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  if (buffer.byteLength < 20 || view.getUint32(0, true) !== 0x46546c67) throw new Error('not a GLB');
  let json = null;
  let bin = null;
  for (let at = 12; at < buffer.byteLength; ) {
    const length = view.getUint32(at, true);
    const type = view.getUint32(at + 4, true);
    const bytes = new Uint8Array(buffer.buffer, buffer.byteOffset + at + 8, length);
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(bytes));
    if (type === 0x004e4942) bin = bytes;
    at += 8 + length + (length % 4 ? 4 - (length % 4) : 0);
  }
  if (!json) throw new Error('no JSON chunk');
  return { json, bin };
}

/**
 * A file's description and a way to read its lists:
 * `list(accessor)` → `{ data, count, width, accessor }`, the numbers as they
 * are stored, without the scale of the node that carries them.
 */
export function readGlb(buffer) {
  const { json, bin } = chunksOf(buffer);
  const unpacked = new Map();
  /** One buffer view as plain bytes, and the distance between its rows. */
  const viewOf = (index) => {
    if (unpacked.has(index)) return unpacked.get(index);
    const view = json.bufferViews[index];
    const packed = view.extensions?.EXT_meshopt_compression;
    let result;
    if (packed) {
      const source = bin.subarray(packed.byteOffset ?? 0, (packed.byteOffset ?? 0) + packed.byteLength);
      const target = new Uint8Array(packed.count * packed.byteStride);
      MeshoptDecoder.decodeGltfBuffer(target, packed.count, packed.byteStride, source, packed.mode, packed.filter ?? 'NONE');
      result = { bytes: target, stride: packed.byteStride };
    } else {
      const at = view.byteOffset ?? 0;
      result = { bytes: bin.subarray(at, at + view.byteLength), stride: view.byteStride ?? 0 };
    }
    unpacked.set(index, result);
    return result;
  };
  const list = (index) => {
    const accessor = json.accessors[index];
    const { bytes, stride } = viewOf(accessor.bufferView);
    const Type = TYPES[accessor.componentType];
    const width = WIDTH[accessor.type];
    const size = Type.BYTES_PER_ELEMENT;
    const step = stride || size * width;
    // A copy, so that every type starts on a boundary of its own.
    const whole = bytes.slice(accessor.byteOffset ?? 0);
    const row = step / size;
    const all = new Type(whole.buffer, 0, Math.floor(whole.byteLength / size));
    const data = new Type(accessor.count * width);
    for (let i = 0; i < accessor.count; i += 1) for (let c = 0; c < width; c += 1) data[i * width + c] = all[i * row + c];
    return { data, count: accessor.count, width, accessor };
  };
  return { json, list };
}
