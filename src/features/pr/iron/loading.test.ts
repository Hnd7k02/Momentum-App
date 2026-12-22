import { describe, expect, it } from 'vitest';
import { GRAMS_PER_POUND } from '../../../core/gym/weight';
import { implementOf, inUnit, loadBar, loadStack } from './loading';

/** One side of the bar, as it is said: the biggest plate first. */
const side = (weight: number, unit: 'kg' | 'lb' = 'kg') => loadBar(weight, unit).plates.map((plate) => plate.weight);

describe('the plates on a bar', () => {
  it('are the ones a gym would hang on it, the biggest inside', () => {
    expect(side(100)).toEqual([25, 15]);
    expect(side(140)).toEqual([25, 25, 10]);
    expect(side(172.5)).toEqual([25, 25, 25, 1.25]);
    expect(side(105)).toEqual([25, 15, 2.5]);
    expect(side(60)).toEqual([20]);
  });

  it('weigh with the bar exactly what was lifted, at every step of 2.5 kg and 5 lb', () => {
    for (const [unit, step, most] of [['kg', 2.5, 400], ['lb', 5, 900]] as const) {
      const empty = loadBar(0, unit).bar;
      for (let weight = empty; weight <= most; weight += step) {
        const load = loadBar(weight, unit);
        expect(load.exact, `${weight} ${unit}`).toBe(true);
        expect(load.bar + 2 * load.plates.reduce((sum, plate) => sum + plate.weight, 0)).toBe(weight);
      }
    }
  });

  it('are pound plates on a pound bar, whatever whole grams made of the pounds', () => {
    expect(side(inUnit(Math.round(225 * GRAMS_PER_POUND), 'lb'), 'lb')).toEqual([45, 45]);
    expect(side(135, 'lb')).toEqual([45]);
    expect(loadBar(45, 'lb').plates).toEqual([]);
  });

  it('come as near as they can where the weight does not divide, and say so', () => {
    expect(loadBar(101, 'kg')).toMatchObject({ exact: false });
    expect(side(101)).toEqual([25, 15]);
    expect(side(102)).toEqual([25, 15, 1.25]);
    // Lighter than the bar: the bar alone, and no claim that it is right.
    expect(loadBar(15, 'kg')).toMatchObject({ plates: [], exact: false });
    expect(loadBar(20, 'kg')).toMatchObject({ plates: [], exact: true });
  });

  it('carry the colour lifters know, the small ones none', () => {
    expect(loadBar(20 + 2 * 78.75, 'kg').plates.map((plate) => plate.ring)).toEqual([25, 25, 25, undefined, undefined]);
    // A pound plate has the colour of the kilogram plate of its size.
    expect(loadBar(45 + 2 * 115, 'lb').plates.map((plate) => [plate.weight, plate.ring])).toEqual([[45, 20], [45, 20], [25, 10]]);
  });
});

describe('the pin of a stack', () => {
  it('stands under the slabs that weigh what was moved', () => {
    expect(loadStack(45)).toEqual({ step: 5, slabs: 9, extra: false });
    expect(loadStack(60)).toEqual({ step: 5, slabs: 12, extra: false });
    expect(loadStack(200)).toEqual({ step: 20, slabs: 10, extra: false });
  });

  it('leaves a small weight on top for the rest', () => {
    expect(loadStack(47.5)).toEqual({ step: 5, slabs: 9, extra: true });
    expect(loadStack(2.5)).toEqual({ step: 5, slabs: 1, extra: false });
  });

  it('never runs out of slabs', () => {
    for (const weight of [1, 61, 121, 241, 601, 1201, 9999]) expect(loadStack(weight).slabs).toBeLessThanOrEqual(12);
  });
});

it('shows an exercise with what it is done with', () => {
  expect(implementOf('ex_bench_press')).toBe('barbell');
  expect(implementOf('ex_incline_press')).toBe('dumbbell');
  expect(implementOf('ex_leg_press')).toBe('stack');
  expect(implementOf('ex_ez_bar_curl')).toBe('ezBar');
  expect(implementOf('ex_kettlebell_swing')).toBe('kettlebell');
  // Loaded at one end, and an exercise of the user's own: no bar is claimed.
  expect(implementOf('ex_t_bar_row')).toBe('weight');
  expect(implementOf('own-1')).toBe('weight');
});
