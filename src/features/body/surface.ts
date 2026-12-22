/**
 * The body's surface, as a tap asks it (D257).
 *
 * A tap that lands beside the body looks at up to 37 places around it
 * (`picking.ts`). Handed to the renderer's own ray caster, each of them
 * tries every triangle — on a surface of a hundred thousand that is a
 * noticeable stop on a phone. The triangles lie in the file in runs that
 * belong together on the body, so a box around each short run says for
 * nearly all of them that the ray passes by.
 *
 * It answers exactly what the ray caster would: the nearest surface that
 * faces the eye, and whose it is.
 */
import { Box3, Vector3, type Mesh, type Ray } from 'three';

/** Triangles in one run: small enough for a tight box, large enough for few boxes. */
const RUN = 64;

export class Surface<T> {
  /** Three corners of three numbers for every triangle, in the world. */
  private readonly corners: Float32Array;
  private readonly boxes: Box3[] = [];
  /** Whose triangles a run holds: an index into `owners`. */
  private readonly owner: number[] = [];
  private readonly first: number[] = [];
  private readonly last: number[] = [];
  private readonly owners: T[] = [];

  /** `parts` are the meshes with what each stands for; none of them moves. */
  constructor(parts: readonly (readonly [Mesh, T])[]) {
    let total = 0;
    for (const [mesh] of parts) total += mesh.geometry.getIndex()?.count ?? 0;
    this.corners = new Float32Array(total * 3);
    const point = new Vector3();
    let at = 0;
    for (const [mesh, stands] of parts) {
      const position = mesh.geometry.getAttribute('position');
      const index = mesh.geometry.getIndex();
      if (!position || !index) continue;
      this.owners.push(stands);
      for (let start = 0; start < index.count; start += RUN * 3) {
        const end = Math.min(start + RUN * 3, index.count);
        const box = new Box3();
        this.first.push(at / 9);
        for (let i = start; i < end; i += 1, at += 3) {
          point.fromBufferAttribute(position, index.getX(i)).applyMatrix4(mesh.matrixWorld);
          point.toArray(this.corners, at);
          box.expandByPoint(point);
        }
        this.last.push(at / 9);
        this.boxes.push(box);
        this.owner.push(this.owners.length - 1);
      }
    }
  }

  /** What the ray meets first, or `undefined` where it meets nothing. */
  meets(ray: Ray): T | undefined {
    const { origin: o, direction: d } = ray;
    const p = this.corners;
    let nearest = Infinity;
    let found = -1;
    for (let run = 0; run < this.boxes.length; run += 1) {
      if (!ray.intersectsBox(this.boxes[run]!)) continue;
      for (let at = this.first[run]! * 9; at < this.last[run]! * 9; at += 9) {
        const ax = p[at]!, ay = p[at + 1]!, az = p[at + 2]!;
        const ux = p[at + 3]! - ax, uy = p[at + 4]! - ay, uz = p[at + 5]! - az;
        const vx = p[at + 6]! - ax, vy = p[at + 7]! - ay, vz = p[at + 8]! - az;
        // The triangle's outside: a surface that faces away is not seen.
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const facing = -(d.x * nx + d.y * ny + d.z * nz);
        if (facing <= 0) continue;
        const sx = o.x - ax, sy = o.y - ay, sz = o.z - az;
        const distance = (sx * nx + sy * ny + sz * nz) / facing;
        if (distance < 0 || distance >= nearest) continue;
        const ex = sy * d.z - sz * d.y, ey = sz * d.x - sx * d.z, ez = sx * d.y - sy * d.x;
        const b = vx * ex + vy * ey + vz * ez;
        if (b < 0 || b > facing) continue;
        const c = -(ux * ex + uy * ey + uz * ez);
        if (c < 0 || b + c > facing) continue;
        nearest = distance;
        found = this.owner[run]!;
      }
    }
    return found < 0 ? undefined : this.owners[found];
  }
}
