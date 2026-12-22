import { describe, expect, it } from 'vitest';
import { MUSCLE_STATE_IDS } from '../../core/gym/state';
import { MUSCLE_GROUPS } from '../../core/model';
import { shownAs } from '../gym/fixtures/overview';
import type { ShownMuscle } from '../gym/muscleState';
import { BODY_REGIONS } from './muscleMeshMap';
import { BODY_STATE_COLOR, bodyTone } from './tokens';
import { drawnTone, toBodyVisuals, toneOfState, visualsByMuscle } from './bodyVisuals';

const shown = shownAs;

const SAMPLE: ShownMuscle[] = [
  shown('chest', 'rising', 12), shown('back', 'falling', -6), shown('shoulders', 'holding', 0),
  shown('biceps', 'new', null), shown('triceps', 'untrained', null), shown('core', 'rising', 7),
  shown('quadriceps', 'holding', -2), shown('hamstringsGlutes', 'holding', 1.4), shown('calves', 'overdue', null, 0, 28),
  shown('forearms', 'rising', 4.2, 0.5),
];

describe('toBodyVisuals', () => {
  it('maps all ten muscle groups, in region order, even when some are absent from the input', () => {
    const visuals = toBodyVisuals(SAMPLE.slice(0, 4));
    expect(visuals.map((v) => v.id)).toEqual([...BODY_REGIONS]);
    expect(visuals.map((v) => v.id)).toEqual([...MUSCLE_GROUPS]);
    expect(visuals.slice(4).every((v) => v.state === 'untrained' && v.tint === null && v.tenths === null)).toBe(true);
  });

  it('takes the state, the shown tenths and the fade as the screen has them, and derives none', () => {
    const visuals = toBodyVisuals(SAMPLE);
    for (const entry of SAMPLE) {
      const visual = visuals.find((v) => v.id === entry.muscle)!;
      expect(visual.state).toBe(entry.state);
      expect(visual.tenths).toBe(entry.status.tenths);
      expect(visual.fade).toBe(entry.fade);
    }
    expect(visuals.find((v) => v.id === 'chest')!.tenths).toBe(120);
    expect(visuals.find((v) => v.id === 'hamstringsGlutes')!.tenths).toBe(14);
  });

  it('gives each group the tone the contract gives its state, from tokens.ts', () => {
    for (const visual of toBodyVisuals(SAMPLE)) {
      const entry = SAMPLE.find((one) => one.muscle === visual.id)!;
      expect({ tint: visual.tint, mix: visual.mix, glow: visual.glow, shimmer: visual.shimmer, heat: visual.heat }).toEqual(
        bodyTone(visual.state, visual.tenths, visual.fade, entry.status),
      );
    }
  });

  it('hands on the days of a neglected group and that a rise is an early one', () => {
    const visuals = toBodyVisuals(SAMPLE);
    expect(visuals.find((v) => v.id === 'calves')).toMatchObject({ tint: BODY_STATE_COLOR.down, heat: 1, tenths: null });
    const first = shown('chest', 'rising', 12);
    const [early] = toBodyVisuals([{ ...first, status: { ...first.status, early: true } }]);
    expect(early!.mix).toBeLessThan(visuals.find((v) => v.id === 'chest')!.mix);
  });

  it('draws a faded rise weaker, and in the same colour', () => {
    const visuals = toBodyVisuals(SAMPLE);
    const faded = visuals.find((v) => v.id === 'forearms')!;
    expect(faded.tint).toBe(BODY_STATE_COLOR.up);
    expect(faded.mix).toBeCloseTo(bodyTone('rising', 42).mix / 2, 10);
  });

  it('holds a group in its state whatever its figure: the body compares nothing', () => {
    // −2,0 % holds, and holds in the light neutral: no band is read here.
    const [visual] = toBodyVisuals([shown('chest', 'holding', -2)]);
    expect(visual!.tint).toBe(BODY_STATE_COLOR.hold);
    // A state handed in with a figure that would not give it stays that state.
    const [odd] = toBodyVisuals([shown('chest', 'falling', 9)]);
    expect(odd!.tint).toBe(BODY_STATE_COLOR.down);
  });
});

describe('visualsByMuscle', () => {
  it('hands the viewer the tone of every group and nothing else', () => {
    const visuals = toBodyVisuals(SAMPLE);
    const byMuscle = visualsByMuscle(visuals);
    expect(Object.keys(byMuscle).sort()).toEqual([...MUSCLE_GROUPS].sort());
    for (const visual of visuals) {
      expect(byMuscle[visual.id]).toEqual({ tint: visual.tint, mix: visual.mix, glow: visual.glow, shimmer: visual.shimmer, heat: visual.heat });
    }
  });
});

/**
 * What the body says of a group, read back from what it draws: the check
 * in the browser compares it with the row's word, so it must come from the
 * colours and not from the state it is compared with.
 */
describe('drawnTone', () => {
  const byMuscle = visualsByMuscle(toBodyVisuals(SAMPLE));

  it('reads the tone of every state back from the colour it is given', () => {
    for (const entry of SAMPLE) {
      expect(drawnTone(byMuscle[entry.muscle], true), entry.muscle).toBe(toneOfState(entry.state));
    }
  });

  it('has four tones for six states: holding and new share the light neutral, falling and overdue the way to red', () => {
    expect(MUSCLE_STATE_IDS.map((state) => toneOfState(state))).toEqual(['up', 'hold', 'down', 'down', 'hold', 'base']);
  });

  it('is neutral for a rise that has faded all the way, and green for every one that has not', () => {
    for (const [fade, tone] of [[0, 'up'], [0.75, 'up'], [1, 'hold']] as const) {
      const [visual] = toBodyVisuals([shown('chest', 'rising', 5, fade)]);
      expect(drawnTone(visualsByMuscle([visual!]).chest, true), String(fade)).toBe(tone);
      expect(toneOfState('rising', fade)).toBe(tone);
    }
  });

  it('says nothing before the history is there', () => {
    expect(drawnTone(byMuscle.chest, false)).toBeNull();
    expect(drawnTone(undefined, true)).toBeNull();
  });

  it('takes a colour it does not know for the body\'s own', () => {
    expect(drawnTone({ tint: '#123456', mix: 1 }, true)).toBe('base');
    expect(drawnTone({ tint: null }, true)).toBe('base');
  });
});
