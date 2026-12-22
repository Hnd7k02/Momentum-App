import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { BODY_REGIONS, INERT_REGION } from './muscleMeshMap';
import { studioMaterial, studioPalette, coveredByShorts, pigment } from './studio';
import { bodyTone } from './tokens';

describe('Forma III', () => {
  it('binds every mobile mesh to its own live colour and keeps the study paint out of empty profiles', () => {
    const tones = studioPalette();
    [INERT_REGION, ...BODY_REGIONS].forEach((region, i) => {
      const material = studioMaterial(region, tones);
      expect(material.uniforms.region!.value).toBe(i);
      expect(material.uniforms.tones!.value).toBe(tones);
      expect(tones[i]).toEqual(pigment(undefined, 'plain', true));
      material.dispose();
    });
    expect(new Set(tones).size).toBe(11);
  });
  it('paints a full rise green, a full fall and a long neglect red, and neither while the colours are off', () => {
    const up = bodyTone('rising', 60);
    const down = bodyTone('falling', -80);
    const shades = (tone: typeof up, role: 'plain' | 'chosen') => pigment(tone, role, true).toArray().map((part) => Number(part.toFixed(3)));
    expect(shades(up, 'plain')).toEqual([0.156, 0.79, 0.362, 1]);
    expect(shades(down, 'chosen')).toEqual([1.3, 0.2, 0.13, 1]);
    expect(pigment(bodyTone('overdue', null, 0, { idleDays: 28 }), 'plain', true)).toEqual(pigment(down, 'plain', true));
    expect(pigment(up, 'rest', true).w).toBe(0);
    expect(pigment(up, 'plain', false)).toEqual(pigment(undefined, 'plain', true));
  });
  it('goes from amber to red with the heat, and loses its green step by step on the way', () => {
    const greens = [-21, -35, -50, -65, -80].map((tenths) => pigment(bodyTone('falling', tenths), 'plain', true).y);
    expect([...greens].sort((a, b) => b - a)).toEqual(greens);
    // The first fall is an amber: clearly less blue than the body, and no red yet.
    const first = pigment(bodyTone('falling', -21), 'plain', true);
    expect(first.z).toBeLessThan(0.2);
    expect(first.y / first.x).toBeGreaterThan(0.5);
  });
  it('keeps what holds and what is new neutral: neither green nor amber leads', () => {
    for (const tone of [bodyTone('holding', 10), bodyTone('new', null), bodyTone('rising', 60, 1)]) {
      const { x, y, z } = pigment(tone, 'plain', true);
      expect(Math.abs(x - y)).toBeLessThan(0.05);
      expect(z).toBeGreaterThan(x);
    }
  });
  it('masks the curved waistband and hem without masking hands or visible thighs', () => {
    const covered = (x: number, h: number) => coveredByShorts(new Vector3(x, 536-h, 0).multiplyScalar(1.75 / 536));
    for (const sign of [-1, 1]) {
      expect(covered(sign * 30, 290)).toBe(true);
      expect(covered(sign * 30, 325)).toBe(false);
      expect(covered(sign * 54, 318)).toBe(false);
      expect(covered(sign * 30, 318)).toBe(true);
      expect(covered(sign * 100, 290)).toBe(false);
      expect(covered(sign * 20, 230)).toBe(false);
    }
  });
});
