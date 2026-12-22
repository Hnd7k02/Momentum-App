import { describe, expect, it } from 'vitest';
import { Group, Mesh, MeshStandardMaterial } from 'three';
import { BODY_REGIONS, INERT_REGION, resolveMuscleMeshes } from './muscleMeshMap';
import { mixHex, regionTargets, slotMaterialName, type SlotKey } from './useMuscleHighlight';
import { BODY_BASE_COLOR, BODY_REST_COLOR, BODY_STATE_COLOR, REGION_MATERIAL, bodyTone } from './tokens';

/**
 * The contract's body (§8) as a decision: a region is the body's own
 * colour, one of the three state colours mixed from it, or — beside a
 * chosen group — the rest tone.
 */
describe('regionTargets', () => {
  const untrained = bodyTone('untrained', null);
  const held = bodyTone('holding', 10);
  const rising = bodyTone('rising', 60);
  const edge = bodyTone('rising', 18);
  const falling = bodyTone('falling', -21);
  const SILENT = { color: BODY_BASE_COLOR, emissive: '#000000', emissiveIntensity: 0, shimmer: 0 };
  const AT_REST = { color: BODY_REST_COLOR, emissive: '#000000', emissiveIntensity: 0, shimmer: 0 };

  it('an untrained group is the body\'s own colour and draws no attention', () => {
    expect(regionTargets(untrained)).toEqual(SILENT);
    expect(regionTargets(undefined)).toEqual(SILENT);
  });

  it('a group that holds is the light neutral, nine tenths of the way, without a glow', () => {
    expect(regionTargets(held)).toEqual({
      color: mixHex(BODY_BASE_COLOR, BODY_STATE_COLOR.hold, 0.9),
      emissive: BODY_STATE_COLOR.hold,
      emissiveIntensity: 0,
      shimmer: 0,
    });
  });

  it('a rise at the top of the scale is the stage\'s green itself, with its glow and its shimmer', () => {
    const target = regionTargets(rising);
    expect(target.color).toBe(BODY_STATE_COLOR.up);
    expect(target.emissive).toBe(BODY_STATE_COLOR.up);
    expect(target.emissiveIntensity).toBeCloseTo(0.15, 10);
    expect(target.shimmer).toBeCloseTo(1, 10);
  });

  it('a rise at the edge of the band is half of the way to it', () => {
    expect(regionTargets(edge)).toEqual({
      color: mixHex(BODY_BASE_COLOR, BODY_STATE_COLOR.up, 0.5),
      emissive: BODY_STATE_COLOR.up,
      emissiveIntensity: 0.05,
      shimmer: 0.5,
    });
  });

  it('a fall at the edge of the band is amber, seven tenths of the way, and has no shimmer', () => {
    expect(regionTargets(falling)).toEqual({
      color: mixHex(BODY_BASE_COLOR, BODY_STATE_COLOR.down, 0.7),
      emissive: BODY_STATE_COLOR.down,
      emissiveIntensity: 0.04,
      shimmer: 0,
    });
  });

  it('beside a chosen group everything else is the rest tone, whatever it has to say', () => {
    for (const visual of [untrained, held, rising, edge, falling, undefined]) {
      expect(regionTargets(visual, 'rest')).toEqual(AT_REST);
    }
  });

  it('the chosen group keeps its tone', () => {
    for (const visual of [held, rising, edge, falling]) {
      expect(regionTargets(visual, 'chosen')).toEqual(regionTargets(visual, 'plain'));
    }
    // A chosen group with nothing to say is the body's own colour — lighter
    // than the rest around it, so it still stands out.
    expect(regionTargets(untrained, 'chosen')).toEqual(SILENT);
    expect(SILENT.color).not.toBe(AT_REST.color);
  });

  it('with the data colours off the body says nothing, and a selection still sets the rest back', () => {
    expect(regionTargets(rising, 'plain', false)).toEqual(SILENT);
    expect(regionTargets(rising, 'chosen', false)).toEqual(SILENT);
    expect(regionTargets(rising, 'rest', false)).toEqual(AT_REST);
  });

  it('a rise that has faded out is neutral again, with nothing around it', () => {
    expect(regionTargets(bodyTone('rising', 60, 1))).toEqual(regionTargets(held));
    const half = regionTargets(bodyTone('rising', 60, 0.5));
    expect(half.color).toBe(mixHex(BODY_BASE_COLOR, BODY_STATE_COLOR.up, 0.5));
    expect(half.shimmer).toBeCloseTo(0.5, 10);
  });

  it('holds what it is handed to its range', () => {
    const wild = regionTargets({ tint: BODY_STATE_COLOR.up, mix: 3, glow: -1, shimmer: 9 });
    expect(wild).toEqual({ color: BODY_STATE_COLOR.up, emissive: BODY_STATE_COLOR.up, emissiveIntensity: 0, shimmer: 1 });
  });
});

describe('mixHex', () => {
  it('mixes channel by channel, and is its ends at 0 and 1', () => {
    expect(mixHex('#000000', '#ffffff', 0)).toBe('#000000');
    expect(mixHex('#000000', '#ffffff', 1)).toBe('#ffffff');
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mixHex('#e9e9ee', '#3ddc8c', 0.3)).toBe('#b5e5d1');
  });
});

describe('the region material', () => {
  it('is a plain surface: no metal, and the look\'s roughness', () => {
    expect(REGION_MATERIAL.metalness).toBe(0);
    expect(REGION_MATERIAL.roughness).toBe(0.62);
    expect(REGION_MATERIAL.easeRate).toBeGreaterThan(0);
  });
});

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
