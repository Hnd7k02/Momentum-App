import { describe, expect, it } from 'vitest';
import { sideShowing } from './BodyPicture';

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
