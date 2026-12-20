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
  it('preserves the reference pigments only for actual full rise and fall', () => {
    const up = bodyTone('rising', 80, 0);
    const down = bodyTone('falling', -50, 0);
    expect(pigment(up, 'plain', true).y).toBeCloseTo(.79);
    expect(pigment(down, 'chosen', true).x).toBeCloseTo(1.24);
    expect(pigment(up, 'rest', true).w).toBe(0);
    expect(pigment(up, 'plain', false)).toEqual(pigment(undefined, 'plain', true));
    expect(pigment(bodyTone('rising', 80, 1), 'plain', true).w).toBe(0);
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
