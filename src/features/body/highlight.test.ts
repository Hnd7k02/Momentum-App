import { describe, expect, it } from 'vitest';
import { Group, Mesh, MeshStandardMaterial } from 'three';
import { BODY_REGIONS, INERT_REGION, resolveMuscleMeshes } from './muscleMeshMap';
import { slotMaterialName, type SlotKey } from './useMuscleHighlight';

/**
 * The model is loaded once and every viewer that mounts reads its regions
 * again, from the names of the materials — the ones this hook put there.
 * Found in the browser in block 2b: Home, «Einstellungen», back, and the
 * body was the flat figure.
 */
describe('a material the hook makes keeps the name the model\'s own carried', () => {
  const named = (name: string) => {
    const mesh = new Mesh(undefined, new MeshStandardMaterial());
    (mesh.material as MeshStandardMaterial).name = name;
    return mesh;
  };

  it('a group\'s is the group\'s id, the neutral zone\'s the neutral zone\'s', () => {
    for (const id of BODY_REGIONS) expect(slotMaterialName(id)).toBe(id);
    expect(slotMaterialName('neutral:0')).toBe(INERT_REGION);
    expect(slotMaterialName('neutral:3')).toBe(INERT_REGION);
  });

  it('a model dressed by one viewer is read by the next as the same ten regions', () => {
    // The model as it is loaded: one mesh a region, and two of the neutral zone.
    const scene = new Group();
    for (const id of BODY_REGIONS) scene.add(named(id));
    scene.add(named(INERT_REGION), named(INERT_REGION));
    const first = resolveMuscleMeshes(scene);

    // The first viewer gives every mesh a material of its own…
    const neutral: Mesh[] = [];
    scene.traverse((object) => {
      const mesh = object as Mesh;
      if (mesh.isMesh && !mesh.userData.muscle) neutral.push(mesh);
    });
    const dress = (key: SlotKey, mesh: Mesh) => {
      const material = new MeshStandardMaterial();
      material.name = slotMaterialName(key);
      mesh.material = material;
    };
    for (const [id, mesh] of first) dress(id, mesh);
    neutral.forEach((mesh, at) => dress(`neutral:${at}`, mesh));

    // …and the second reads the same model.
    const second = resolveMuscleMeshes(scene);
    expect([...second.keys()].sort()).toEqual([...BODY_REGIONS].sort());
    for (const [id, mesh] of first) expect(second.get(id)).toBe(mesh);
  });
});
