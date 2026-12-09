import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { MUSCLE_GROUPS } from '../../core/model';
// @ts-expect-error — a build tool in plain JavaScript, without types of its own.
import { regionBoxesOf, regionBoxesSource } from '../../../tools/body/region-boxes.mjs';
import { FOCUS, focusOn } from './framing';
import { REGION_FACING } from './muscleMeshMap';
import { REGION_BOXES } from './regionBoxes';
import { regionPictureBox, startAzimuth, stillTransform, stillWindow } from './stillWindow';

const MODEL = fileURLToPath(new URL('../../../public/models/momentum-body.glb', import.meta.url));
const SOURCE = fileURLToPath(new URL('./regionBoxes.ts', import.meta.url));

describe('the table of region boxes', () => {
  it('is what the tool makes of the shipped model, byte for byte', () => {
    const made = regionBoxesSource(regionBoxesOf(readFileSync(MODEL))) as string;
    expect(readFileSync(SOURCE, 'utf8')).toBe(made);
  });

  it('names the ten groups and no other region', () => {
    expect(Object.keys(REGION_BOXES).sort()).toEqual([...MUSCLE_GROUPS].sort());
    for (const id of MUSCLE_GROUPS) {
      const [x0, y0, z0, x1, y1, z1] = REGION_BOXES[id];
      expect(x1).toBeGreaterThan(x0);
      expect(y1).toBeGreaterThan(y0);
      expect(z1).toBeGreaterThan(z0);
    }
  });
});

describe('the still in close-up', () => {
  const STRIP = { top: 0, bottom: 0.56 };
  const ASPECT = 393 / 487;

  it('shows a group from the side it faces: the front, or the back', () => {
    for (const id of MUSCLE_GROUPS) expect(startAzimuth(id)).toBe(REGION_FACING[id] === 180 ? 180 : 0);
  });

  it('finds every group inside the picture, from its side', () => {
    for (const id of MUSCLE_GROUPS) {
      const box = regionPictureBox(id, startAzimuth(id), ASPECT)!;
      expect(box, id).not.toBeNull();
      expect(box.x0, id).toBeGreaterThan(0);
      expect(box.x1, id).toBeLessThan(1);
      expect(box.y0, id).toBeGreaterThan(0);
      expect(box.y1, id).toBeLessThan(1);
    }
  });

  it('puts the chest above the thighs and the thighs above the calves', () => {
    const middle = (id: 'chest' | 'quadriceps' | 'calves') => {
      const box = regionPictureBox(id, startAzimuth(id), ASPECT)!;
      return (box.y0 + box.y1) / 2;
    };
    expect(middle('chest')).toBeLessThan(middle('quadriceps'));
    expect(middle('quadriceps')).toBeLessThan(middle('calves'));
  });

  it('mirrors left and right between the front and the back', () => {
    const front = regionPictureBox('biceps', 0, ASPECT)!;
    const back = regionPictureBox('biceps', 180, ASPECT)!;
    // A group that lies evenly about the body's axis: both are centred.
    expect((front.x0 + front.x1) / 2).toBeCloseTo(0.5, 2);
    expect((back.x0 + back.x1) / 2).toBeCloseTo(0.5, 2);
  });

  it('is the window the camera is given: focusOn of the same box', () => {
    for (const id of MUSCLE_GROUPS) {
      const window = stillWindow(id, STRIP, ASPECT)!;
      const expected = focusOn(regionPictureBox(id, startAzimuth(id), ASPECT)!, STRIP);
      expect(window.zoom).toBe(expected.zoom);
      expect(window.centre).toEqual(expected.centre);
      expect(window.zoom).toBeGreaterThanOrEqual(1);
      expect(window.zoom).toBeLessThanOrEqual(FOCUS.zoomMax);
    }
  });

  it('brings the window\'s centre to the middle of the box', () => {
    // scale(z) translate(tx, ty) from the top left corner: a point p of the
    // picture lands at z · (p + t). The window's centre must land at 0.5.
    const window = { zoom: 2, centre: { x: 0.4, y: 0.3 } };
    const css = stillTransform(window);
    const [, zoom, tx, ty] = /scale\(([\d.]+)\) translate\((-?[\d.]+)%, (-?[\d.]+)%\)/.exec(css)!;
    expect(Number(zoom) * (window.centre.x + Number(tx) / 100)).toBeCloseTo(0.5, 5);
    expect(Number(zoom) * (window.centre.y + Number(ty) / 100)).toBeCloseTo(0.5, 5);
  });

  it('leaves the whole picture as it is at zoom 1', () => {
    expect(stillTransform({ zoom: 1, centre: { x: 0.5, y: 0.5 } })).toBe('scale(1.0000) translate(0.000%, 0.000%)');
  });
});
