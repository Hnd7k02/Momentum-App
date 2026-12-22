import { describe, expect, it } from 'vitest';
import { MUSCLE_GROUPS } from '../../core/model';
import { litLayers, litOf, litStill, sideShowing } from './BodyPicture';
import { LIT_REGIONS } from './litRegions';
import { bodyTone } from './tokens';

/**
 * Which side of the body the closing shows (D241): the one that shows more
 * of the day's work, weighed by the shares of its sets — never by counting
 * groups, which showed a day of rows from the front.
 */
describe('the side of the body that shows more of the work', () => {
  it('is the back for a set of rows: seventy of it went to the back and twenty to the biceps', () => {
    expect(sideShowing({ back: 70, biceps: 20 })).toBe('back');
  });

  it('is the back for a pull day, though as many groups face the front', () => {
    // Rows, pulldowns, pull-ups and curls, three sets each.
    expect(sideShowing({ back: 3 * 70 + 3 * 70 + 3 * 70, biceps: 3 * 20 + 3 * 30 + 3 * 30 + 3 * 100 })).toBe('back');
  });

  it('is the front for a push day: the triceps face away and hold the smaller part', () => {
    expect(sideShowing({ chest: 6 * 70, shoulders: 3 * 100 + 3 * 30, triceps: 6 * 20 + 3 * 100 })).toBe('front');
  });

  it('is the back where a leg day went to hamstrings and calves more than to the quadriceps', () => {
    expect(sideShowing({ quadriceps: 3 * 100, hamstringsGlutes: 3 * 100, calves: 3 * 100 })).toBe('back');
    expect(sideShowing({ quadriceps: 3 * 60 + 3 * 100, hamstringsGlutes: 3 * 40 })).toBe('front');
  });

  it('is the front where both sides hold the same, and where nothing was trained', () => {
    expect(sideShowing({ chest: 100, back: 100 })).toBe('front');
    expect(sideShowing({})).toBe('front');
  });
});

/** A lit picture is the body's own mix, laid as pictures: the figure's surface, the colour on it, the red over the amber. */
describe('a group lit in a picture', () => {
  const lit = (...args: Parameters<typeof bodyTone>) => litOf({ id: 'chest', ...bodyTone(...args) });

  it('is as green as the body has it, and nothing where nobody trained the group', () => {
    expect(lit('rising', 60)).toEqual({ muscle: 'chest', tone: 'up', strength: 1 });
    expect(lit('rising', 18)).toEqual({ muscle: 'chest', tone: 'up', strength: 0.6 });
    expect(lit('rising', 60, 0.5)!.strength).toBe(0.5);
    expect(lit('untrained', null)).toBeNull();
  });

  it('is the figure\'s own surface where a group holds, is new, or has lost its green', () => {
    for (const held of [lit('holding', 4), lit('new', null), lit('rising', 60, 1)]) expect(held).toEqual({ muscle: 'chest', tone: 'hold' });
    expect(litLayers({ tone: 'hold' }, true)).toEqual([['hold', 1]]);
  });

  it('goes from amber to red with a fall', () => {
    expect(lit('falling', -21)).toEqual({ muscle: 'chest', tone: 'down', heat: 0 });
    expect(litLayers(lit('falling', -21)!, false)).toEqual([['down', 1]]);
    expect(litLayers(lit('falling', -80)!, false)).toEqual([['down', 1], ['strong', 1]]);
  });

  it('lies on the figure\'s own surface where the still steps back, and on the still itself where it does not', () => {
    expect(litLayers({ tone: 'up', strength: 0.5 }, true)).toEqual([['hold', 1], ['up', 0.5]]);
    expect(litLayers({ tone: 'up', strength: 0.5 }, false)).toEqual([['up', 0.5]]);
  });

  /** Home's stage while the body loads: a body that is grey first says for a moment that nothing has changed. */
  it('stands on the still in the body\'s place as the body will show it', () => {
    const visuals = [
      { id: 'chest', state: 'rising', tenths: 60, fade: 0, ...bodyTone('rising', 60) },
      { id: 'back', state: 'overdue', tenths: null, fade: 0, ...bodyTone('overdue', null, 0, { idleDays: 28 }) },
      { id: 'calves', state: 'untrained', tenths: null, fade: 0, ...bodyTone('untrained', null) },
    ] as const;
    expect(litStill(visuals, null)).toEqual([
      { muscle: 'chest', tone: 'up', strength: 1 },
      { muscle: 'back', tone: 'down', heat: 1 },
    ]);
    // Beside a chosen group everything steps back but the group, trained or not.
    expect(litStill(visuals, 'back')).toEqual([{ muscle: 'back', tone: 'down', heat: 1 }]);
    expect(litStill(visuals, 'calves')).toEqual([{ muscle: 'calves', tone: 'hold' }]);
  });

  it('has every tone of every group, from each side the group is seen from', () => {
    for (const side of ['front', 'back'] as const) {
      for (const region of Object.values(LIT_REGIONS[side])) expect(Object.keys(region).sort()).toEqual(['down', 'hold', 'strong', 'up']);
    }
    for (const muscle of MUSCLE_GROUPS) expect(LIT_REGIONS.front[muscle] ?? LIT_REGIONS.back[muscle], muscle).toBeDefined();
  });
});
