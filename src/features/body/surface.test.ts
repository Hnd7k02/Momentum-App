import { describe, expect, it } from 'vitest';
import { Mesh, MeshBasicMaterial, Ray, Raycaster, SphereGeometry, TorusKnotGeometry, Vector3 } from 'three';
import { Surface } from './surface';

/** Numbers that look random and are the same on every run. */
function steps(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe('what a ray meets on the body', () => {
  const near = new Mesh(new SphereGeometry(0.5, 40, 30), new MeshBasicMaterial());
  near.position.set(0.2, 0.1, 0.8);
  near.scale.setScalar(0.7);
  const knot = new Mesh(new TorusKnotGeometry(0.6, 0.2, 90, 14), new MeshBasicMaterial());
  knot.rotation.set(0.4, 0.8, 0.1);
  const parts = [[near, 'near'], [knot, 'knot']] as const;
  for (const [mesh] of parts) mesh.updateMatrixWorld(true);
  const surface = new Surface<string>(parts);

  it('is what the renderer\'s own ray caster finds, from every side', () => {
    const next = steps(7);
    const caster = new Raycaster();
    const seen = new Map<string, number>();
    for (let i = 0; i < 900; i += 1) {
      const from = new Vector3(next() - 0.5, next() - 0.5, next() - 0.5).normalize().multiplyScalar(3);
      const to = new Vector3(next() - 0.5, next() - 0.5, next() - 0.5).multiplyScalar(2.2);
      caster.set(from, to.sub(from).normalize());
      const hit = caster.intersectObjects([near, knot])[0];
      const expected = hit ? (hit.object === near ? 'near' : 'knot') : undefined;
      expect(surface.meets(caster.ray)).toBe(expected);
      seen.set(String(expected), (seen.get(String(expected)) ?? 0) + 1);
    }
    // All three answers were asked for, and more than once.
    for (const answer of ['near', 'knot', 'undefined']) expect(seen.get(answer), answer).toBeGreaterThan(30);
  });

  it('does not see a surface from behind', () => {
    // From inside the ball the ray leaves through a side that faces away.
    const inside = new Ray(near.position.clone(), new Vector3(0, 1, 0));
    expect(surface.meets(inside)).toBeUndefined();
  });

  it('asks a body without triangles nothing', () => {
    expect(new Surface<string>([]).meets(new Ray(new Vector3(0, 0, 2), new Vector3(0, 0, -1)))).toBeUndefined();
  });
});
