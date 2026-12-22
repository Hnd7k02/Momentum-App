import { describe, expect, it } from 'vitest';
import { BODY_REGIONS, INERT_REGION } from './muscleMeshMap';
import { studioMaterial, studioPalette, pigment } from './studio';
import { bodyTone } from './tokens';
import type { MuscleVisual, RegionRole } from './useMuscleHighlight';

describe('the body in the studio (Forma IV)', () => {
  it('gives every region a colour of its own that can move, and no other region\'s', () => {
    const tones = studioPalette();
    const names = [INERT_REGION, ...BODY_REGIONS];
    names.forEach((region, i) => {
      const material = studioMaterial(region, tones);
      expect(material.name).toBe(region);
      // The very object, not a copy: what the hook eases is what is drawn.
      expect(material.uniforms.tone!.value).toBe(tones[i]);
      expect(tones[i]).toEqual(pigment(undefined, 'plain', true));
      material.dispose();
    });
    expect(new Set(tones).size).toBe(names.length);
  });

  const plain = (visual: MuscleVisual | undefined, role: RegionRole = 'plain') => pigment(visual, role, true);
  const figure = plain(undefined);

  it('leaves what holds, what is new and a rise long gone the figure\'s own surface', () => {
    for (const tone of [bodyTone('holding', 10), bodyTone('holding', -20), bodyTone('new', null), bodyTone('rising', 60, 1)]) {
      expect(plain(tone)).toEqual(figure);
    }
    // A surface, not a paint: neither green nor red leads.
    expect(figure.w).toBe(0);
    expect(Math.abs(figure.x - figure.y)).toBeLessThan(0.02);
  });

  it('draws a muscle nobody trains a shade duller, of the same kind — and as the figure once it is chosen', () => {
    const dull = plain(bodyTone('untrained', null));
    expect(dull.w).toBe(0);
    for (const at of ['x', 'y', 'z'] as const) {
      expect(dull[at]).toBeLessThan(figure[at] * 0.85);
      expect(dull[at]).toBeGreaterThan(figure[at] * 0.65);
    }
    expect(plain(bodyTone('untrained', null), 'chosen')).toEqual(figure);
  });

  it('goes to green step by step, and all the way with a full rise', () => {
    const steps = [18, 25, 35, 45, 60].map((tenths) => plain(bodyTone('rising', tenths)));
    steps.forEach((tone, i) => {
      expect(tone.y).toBeGreaterThan(tone.x);
      if (i > 0) expect(tone.y / tone.x).toBeGreaterThan(steps[i - 1]!.y / steps[i - 1]!.x);
    });
    expect(steps[4]!.w).toBe(1);
  });

  it('goes from amber to red with a fall, and the same way with a neglect', () => {
    const falls = [-21, -35, -50, -65, -80].map((tenths) => plain(bodyTone('falling', tenths)));
    falls.forEach((tone, i) => {
      expect(tone.x).toBeGreaterThan(tone.y);
      if (i > 0) expect(tone.y / tone.x).toBeLessThan(falls[i - 1]!.y / falls[i - 1]!.x);
    });
    // The first fall is an amber already, the last a red.
    expect(falls[0]!.y / falls[0]!.x).toBeGreaterThan(0.4);
    expect(falls[4]!.y / falls[4]!.x).toBeLessThan(0.25);
    expect(plain(bodyTone('overdue', null, 0, { idleDays: 28 }))).toEqual(falls[4]);
  });

  it('steps everything back beside a chosen group, which keeps its colour', () => {
    const up = bodyTone('rising', 60);
    const down = bodyTone('falling', -50);
    const rest = plain(up, 'rest');
    for (const tone of [down, bodyTone('holding', 0), bodyTone('untrained', null), undefined]) expect(plain(tone, 'rest')).toEqual(rest);
    expect(rest.w).toBe(0);
    expect(rest.x).toBeLessThan(plain(bodyTone('untrained', null)).x);
    for (const tone of [up, down]) expect(plain(tone, 'chosen')).toEqual(plain(tone));
  });

  it('is one figure without a colour while the history is not there', () => {
    for (const tone of [bodyTone('rising', 60), bodyTone('falling', -80), bodyTone('untrained', null)]) {
      expect(pigment(tone, 'plain', false)).toEqual(figure);
      expect(pigment(tone, 'chosen', false)).toEqual(figure);
    }
  });

  it('holds what it is handed to its range', () => {
    expect(plain({ ...bodyTone('rising', 60), mix: 3 })).toEqual(plain(bodyTone('rising', 60)));
    expect(plain({ ...bodyTone('rising', 60), mix: -1 })).toEqual(figure);
  });

  it('draws light, hollows, cloth and seams from the colour the file carries', () => {
    const material = studioMaterial('chest', studioPalette());
    expect(material.vertexColors).toBe(true);
    expect(material.vertexShader).toContain('baked=color');
    material.dispose();
  });
});
