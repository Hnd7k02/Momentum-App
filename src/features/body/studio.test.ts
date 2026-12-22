import { describe, expect, it } from 'vitest';
import { BODY_REGIONS, INERT_REGION } from './muscleMeshMap';
import { studioMaterial, studioPalette, pigment } from './studio';
import { bodyTone } from './tokens';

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

  it('keeps the full pigments for a full rise and a full fall, and none for silence', () => {
    const up = bodyTone('rising', 80, 0);
    const down = bodyTone('falling', -50, 0);
    const silent = pigment(undefined, 'plain', true);
    expect(pigment(up, 'plain', true).y).toBeGreaterThan(pigment(up, 'plain', true).x);
    expect(pigment(down, 'chosen', true).x).toBeGreaterThan(pigment(down, 'chosen', true).z);
    expect(pigment(up, 'rest', true).w).toBe(0);
    expect(pigment(up, 'plain', false)).toEqual(silent);
    expect(pigment(bodyTone('rising', 80, 1), 'plain', true).w).toBe(0);
  });

  it('draws light, hollows, cloth and seams from the colour the file carries', () => {
    const material = studioMaterial('chest', studioPalette());
    expect(material.vertexColors).toBe(true);
    expect(material.vertexShader).toContain('baked=color');
    material.dispose();
  });
});
