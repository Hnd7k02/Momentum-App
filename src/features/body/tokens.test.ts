import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { GYM_TREND } from '../../core/config/constants';
import { MUSCLE_STATE_IDS, type MuscleStateId } from '../../core/gym/state';
import { MUSCLE_GROUPS } from '../../core/model';
import { MUSCLE_STATE_KEYS, type MuscleState as RendererMuscleState } from '../../components/BodyRenderer';
import { BODY_REGIONS, REGION_FACING } from './muscleMeshMap';
import {
  BODY_BASE_COLOR,
  BODY_GROUND,
  BODY_LIGHT,
  BODY_LOOK,
  BODY_MIX,
  BODY_REST_COLOR,
  BODY_SHIMMER,
  BODY_STATE_COLOR,
  BODY_UNLIT,
  IDENTITY_COLOR,
  REGION_MATERIAL,
  RISE_SCALE,
  bodyTone,
  identityToken,
  stateIntensity,
  type MuscleState,
} from './tokens';

const TOKENS_CSS = readFileSync(fileURLToPath(new URL('../../styles/tokens.css', import.meta.url)), 'utf8');

/**
 * The body's ids are Momentum's ids, and its five states are the core's
 * five states. Neither is looked up through a table, so the only way they
 * can drift is silently — these make that loud.
 */

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
// Compile-time: the body's MuscleState is the core's and the flat figure's, name for name.
const statesAgree: Equal<MuscleState, MuscleStateId> = true;
const figureAgrees: Equal<MuscleState, RendererMuscleState> = true;

describe('muscle-map tokens follow the domain', () => {
  it('the body regions are the ten muscle groups, in the same order', () => {
    expect([...BODY_REGIONS]).toEqual([...MUSCLE_GROUPS]);
  });

  it('every group has an identity colour and a facing', () => {
    expect(Object.keys(IDENTITY_COLOR).sort()).toEqual([...MUSCLE_GROUPS].sort());
    expect(Object.keys(REGION_FACING).sort()).toEqual([...MUSCLE_GROUPS].sort());
  });

  it('the five states are the core\'s, and each has its word', () => {
    expect(statesAgree && figureAgrees).toBe(true);
    expect(Object.keys(MUSCLE_STATE_KEYS).sort()).toEqual([...MUSCLE_STATE_IDS].sort());
  });
});

/**
 * A muscle's own colour (contract §2.4): the dot before its name, the line
 * of its row and of its chart, its volume bars. Its ten values are written
 * in `tokens.css`; this file only reads them.
 */
describe('the muscle colours', () => {
  const kebab = (id: string) => id.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
  const declared = (name: string) => TOKENS_CSS.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6});`, 'i'))?.[1]?.toLowerCase();
  const channel = (value: number) => {
    const srgb = value / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  const luminance = ([r, g, b]: [number, number, number]) =>
    0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  const hexRgb = (hex: string): [number, number, number] =>
    [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as [number, number, number];

  it('reads each group\'s hue from the --muscle-* token of its name', () => {
    for (const id of MUSCLE_GROUPS) {
      expect(declared(`--muscle-${kebab(id)}`), id).toBeDefined();
      expect(IDENTITY_COLOR[id]).toBe(declared(`--muscle-${kebab(id)}`));
    }
    expect(new Set(Object.values(IDENTITY_COLOR)).size).toBe(MUSCLE_GROUPS.length);
  });

  it('names the token of each group for a var(), so CSS never restates a hue', () => {
    for (const id of MUSCLE_GROUPS) {
      expect(identityToken(id)).toBe(`--muscle-${kebab(id)}`);
      expect(TOKENS_CSS).toContain(`${identityToken(id)}:`);
    }
  });

  it('keeps the ten approved hues: three of them as O5 changed them (D207)', () => {
    // The table of contract §2.4. Reading the token back from the token file
    // would agree with any value at all; this is the one place the hues are
    // pinned. Shoulders, biceps and core took the column «Mit O5» at STOP 0
    // (WP4, D207): amber, violet and ochre lay too close to the stage's
    // violet and to each other.
    expect(IDENTITY_COLOR).toEqual({
      chest: '#d9654e', // terracotta
      back: '#2e6fb7', // steel blue
      shoulders: '#e07606', // orange
      biceps: '#a443c2', // purple
      triceps: '#c45d9e', // magenta
      core: '#a89f1c', // olive
      quadriceps: '#1f9e94', // teal
      hamstringsGlutes: '#8c6239', // bronze
      calves: '#4fb3e8', // sky blue
      forearms: '#6e7b8b', // slate
    });
  });

  it('clears 3:1 on a white card, but for the two the contract names (§2.4, §13)', () => {
    // There is one card now, white (WP4 block 1a). Calves and core do not
    // reach 3:1 as a mark on it, and the contract names them: a muscle's
    // colour never stands alone, its name is beside it.
    const ground = luminance(hexRgb('#ffffff'));
    const below: string[] = [];
    for (const id of MUSCLE_GROUPS) {
      const dot = luminance(hexRgb(IDENTITY_COLOR[id]));
      if ((ground + 0.05) / (dot + 0.05) < 3) below.push(id);
    }
    expect(below.sort()).toEqual(['calves', 'core']);
  });
});

describe('the body\'s colours (contract §7, §8)', () => {
  const token = (name: string) => TOKENS_CSS.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6});`, 'i'))![1]!.toLowerCase();

  it('has one colour of its own and one rest tone, from tokens.css', () => {
    expect(BODY_BASE_COLOR).toBe('#e9e9ee');
    expect(BODY_REST_COLOR).toBe('#c4c4ce');
    expect(BODY_BASE_COLOR).toBe(token('--body-base'));
    expect(BODY_REST_COLOR).toBe(token('--body-rest'));
    expect(BODY_UNLIT).toBe('#000000');
    expect(BODY_LIGHT).toEqual({ sky: '#ffffff', ground: '#cdcdda', fill: '#dfe4f5' });
  });

  it('carries the stage\'s three state colours and no others', () => {
    expect(BODY_STATE_COLOR).toEqual({ up: token('--stage-up'), hold: token('--stage-hold'), down: token('--stage-down') });
    expect(BODY_STATE_COLOR).toEqual({ up: '#3ddc8c', hold: '#bfefd6', down: '#f2b441' });
  });

  it('no longer knows the tones of WP3: held, dimmed, inert, sky, the data ink, the status palette (§2.6)', () => {
    for (const gone of ['--body-held', '--body-dimmed', '--body-inert', '--sky-', '--data-ink', '--status-']) {
      expect(TOKENS_CSS, gone).not.toContain(gone);
    }
  });

  it('grows a rise from the edge of the band to +8,0 % (O11a)', () => {
    // The first figure that rises is one tenth beyond the band.
    expect(RISE_SCALE).toEqual({ fromTenths: GYM_TREND.BAND_TENTHS + 1, toTenths: 80 });
    expect(RISE_SCALE.fromTenths).toBe(21);
    expect(stateIntensity('rising', 21)).toBe(0);
    expect(stateIntensity('rising', 80)).toBe(1);
    // Evenly between them, and no further beyond.
    expect(stateIntensity('rising', 50.5)).toBeCloseTo(0.5, 10);
    expect(stateIntensity('rising', 240)).toBe(1);
    let last = -1;
    for (let tenths = 21; tenths <= 80; tenths += 1) {
      const now = stateIntensity('rising', tenths);
      expect(now).toBeGreaterThan(last);
      last = now;
    }
    // Only a rise has a strength.
    for (const state of ['holding', 'new', 'falling', 'untrained'] as const) {
      expect(stateIntensity(state, 60)).toBe(0);
      expect(stateIntensity(state, -60)).toBe(0);
    }
    expect(stateIntensity('rising', null)).toBe(0);
  });

  it('begins a rise at three tenths of the full strength (D167) and ends it at all of it', () => {
    expect(BODY_MIX.rising).toEqual({ mixFrom: 0.3, mixTo: 1, glowFrom: 0.05, glowTo: 0.15 });
    expect(bodyTone('rising', 21)).toEqual({ tint: BODY_STATE_COLOR.up, mix: 0.3, glow: 0.05, shimmer: 0.3 });
    const full = bodyTone('rising', 80);
    expect(full.tint).toBe(BODY_STATE_COLOR.up);
    expect(full.mix).toBeCloseTo(1, 10);
    expect(full.glow).toBeCloseTo(0.15, 10);
    expect(full.shimmer).toBeCloseTo(1, 10);
    expect(bodyTone('rising', 150)).toEqual(full);
  });

  it('gives holding and new the one light green, and falling the one amber — neither graded (O11b)', () => {
    const hold = { tint: BODY_STATE_COLOR.hold, mix: 0.9, glow: 0, shimmer: 0 };
    expect(bodyTone('holding', 0)).toEqual(hold);
    expect(bodyTone('holding', -20)).toEqual(hold);
    expect(bodyTone('holding', 20)).toEqual(hold);
    expect(bodyTone('new', null)).toEqual(hold);
    const down = { tint: BODY_STATE_COLOR.down, mix: 0.7, glow: 0.04, shimmer: 0 };
    expect(bodyTone('falling', -21)).toEqual(down);
    expect(bodyTone('falling', -180)).toEqual(down);
  });

  it('gives only a rise a shimmer (contract §7)', () => {
    for (const state of MUSCLE_STATE_IDS) {
      const tone = bodyTone(state, state === 'falling' ? -50 : 50);
      expect(tone.shimmer > 0, state).toBe(state === 'rising');
    }
    expect(BODY_SHIMMER).toEqual({ color: '#82dba6', strength: 0.55, reach: 0.05 });
  });

  it('leaves an untrained group the body\'s own colour', () => {
    expect(bodyTone('untrained', null)).toEqual({ tint: null, mix: 0, glow: 0, shimmer: 0 });
    expect(bodyTone('untrained', 40, 0.5)).toEqual({ tint: null, mix: 0, glow: 0, shimmer: 0 });
  });

  it('fades a colour evenly back to the body\'s own, its glow and its shimmer with it', () => {
    const fresh = bodyTone('rising', 60);
    const half = bodyTone('rising', 60, 0.5);
    expect(half.tint).toBe(fresh.tint);
    expect(half.mix).toBeCloseTo(fresh.mix / 2, 10);
    expect(half.glow).toBeCloseTo(fresh.glow / 2, 10);
    expect(half.shimmer).toBeCloseTo(fresh.shimmer / 2, 10);
    // Gone, the colour is still named: the group is not untrained yet.
    expect(bodyTone('falling', -30, 1)).toEqual({ tint: BODY_STATE_COLOR.down, mix: 0, glow: 0, shimmer: 0 });
    expect(bodyTone('holding', 0, 0.25).mix).toBeCloseTo(0.675, 10);
    // A fade outside its range is held to it.
    expect(bodyTone('holding', 0, -1)).toEqual(bodyTone('holding', 0, 0));
    expect(bodyTone('holding', 0, 4)).toEqual(bodyTone('holding', 0, 1));
  });

  it('stands on a light spot in the stage\'s own light, with a violet shadow (addendum §2, D257)', () => {
    const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as [number, number, number];
    // Violet both: black over white made a brown patch of it.
    for (const colour of [BODY_GROUND.glow, BODY_GROUND.shadow]) {
      const [r, g, b] = channels(colour);
      expect(b).toBeGreaterThan(r);
      expect(r).toBeGreaterThan(g);
    }
    expect(Math.min(...channels(BODY_GROUND.glow))).toBeGreaterThan(Math.max(...channels(BODY_GROUND.shadow)));
    // The light stays a hint, and reaches further than the shadow it frames.
    expect(BODY_GROUND.glowStrength).toBeLessThan(0.5);
    expect(BODY_GROUND.glowRadius).toBeGreaterThan(BODY_GROUND.shadowRadius);
  });
});

describe('the body\'s light is read, never restated', () => {
  it('keeps the light of block 7A, every value from tokens.css (contract §8)', () => {
    const raw = (name: string) => TOKENS_CSS.match(new RegExp(`${name}:\\s*([^;]+);`))![1]!.trim();
    // No tone mapping: a status colour on the body is the colour of its material.
    expect(raw('--body-tone-mapping')).toBe('none');
    expect(BODY_LOOK.toneMapping).toBe('none');
    expect(BODY_LOOK.exposure).toBe(1);
    // Little light from everywhere, a key from above left, a light from behind, a weak fill.
    expect(BODY_LOOK.hemisphere).toBe(0.6);
    expect(BODY_LOOK.key).toEqual({ position: [-1.9, 3, 2.2], intensity: 1.1 });
    expect(BODY_LOOK.fill).toEqual({ position: [2.4, 0.9, 1.5], intensity: 0.3 });
    expect(BODY_LOOK.back).toEqual({ position: [0.9, 2.4, -2.6], intensity: 2 });
    expect(BODY_LOOK.surface).toEqual({ roughness: 0.62, inertRoughness: 0.7, environment: 0.3 });
    // The key comes from the front and from above, the back light from behind.
    expect(BODY_LOOK.key.position[2]).toBeGreaterThan(0);
    expect(BODY_LOOK.back.position[2]).toBeLessThan(0);
    // The regions' material is the look's, not a second number.
    expect(REGION_MATERIAL.roughness).toBe(BODY_LOOK.surface.roughness);
    // Each number is written once, in the token file.
    for (const [name, value] of [
      ['--body-exposure', BODY_LOOK.exposure], ['--body-light-hemisphere', BODY_LOOK.hemisphere],
      ['--body-light-key', BODY_LOOK.key.intensity], ['--body-light-fill-strength', BODY_LOOK.fill.intensity],
      ['--body-light-back', BODY_LOOK.back.intensity], ['--body-roughness', BODY_LOOK.surface.roughness],
      ['--body-roughness-inert', BODY_LOOK.surface.inertRoughness], ['--body-environment', BODY_LOOK.surface.environment],
    ] as const) {
      expect(Number(raw(name)), name).toBe(value);
    }
  });

});
