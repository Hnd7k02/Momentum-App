import { describe, expect, it } from 'vitest';
import { barStep, insertedAfter, outlineOf, reordered, standingOf } from './exerciseState';

/** Where each exercise stands: what the lists, the head and the bar read. */

const sets = (count: number, warmUps = 0) =>
  Array.from({ length: count + warmUps }, (_, at) => ({ id: `${at}`, ...(at < warmUps ? { warmUp: true as const } : {}) })) as never[];
const lastTime = (count: number) =>
  count === 0 ? null : { date: '2026-10-07', sets: Array.from({ length: count }, () => ({ weightGrams: 60000, reps: 8 })) };
/** An exercise with so many sets today and last time. */
const entry = (id: string, today: number, last: number, warmUps = 0) => ({
  exercise: { id },
  sets: sets(today, warmUps),
  lastRecorded: lastTime(last),
});
const ids = (entries: { exercise: { id: string } }[]) => entries.map((item) => item.exercise.id);

describe('one exercise', () => {
  it('is untouched, begun, and done with as many working sets as last time', () => {
    expect(standingOf(entry('a', 0, 3), true)).toBe('untouched');
    expect(standingOf(entry('a', 1, 3), true)).toBe('begun');
    expect(standingOf(entry('a', 2, 3), false)).toBe('begun');
    expect(standingOf(entry('a', 3, 3), true)).toBe('done');
    expect(standingOf(entry('a', 5, 3), false)).toBe('done');
  });

  it('is begun with a warm-up alone, and a warm-up is none of its sets', () => {
    expect(standingOf(entry('a', 0, 3, 1), true)).toBe('begun');
    expect(standingOf(entry('a', 2, 3, 1), true)).toBe('begun');
    expect(standingOf(entry('a', 0, 0, 1), false)).toBe('begun');
  });

  it('without a last time has three sets to come on the stage, and is done from the first once it has left it', () => {
    expect(standingOf(entry('a', 1, 0), true)).toBe('begun');
    expect(standingOf(entry('a', 3, 0), true)).toBe('done');
    expect(standingOf(entry('a', 1, 0), false)).toBe('done');
    expect(standingOf(entry('a', 0, 0), false)).toBe('untouched');
  });
});

describe('the whole workout', () => {
  it('splits the others by what is left to do and not by their place', () => {
    const outline = outlineOf([entry('a', 0, 3), entry('b', 2, 3), entry('c', 1, 3), entry('d', 3, 3), entry('e', 0, 0)], 'c');
    expect(ids(outline.open)).toEqual(['a', 'b', 'e']);
    expect(ids(outline.done)).toEqual(['d']);
    expect(outline.standings).toEqual(['untouched', 'begun', 'begun', 'done', 'untouched']);
    expect(outline.doneCount).toBe(1);
  });

  it('counts the one on the stage too, which stands in neither list', () => {
    const outline = outlineOf([entry('a', 3, 3), entry('b', 3, 3)], 'b');
    expect(outline.doneCount).toBe(2);
    expect(ids(outline.done)).toEqual(['a']);
    expect(outline.open).toEqual([]);
  });

  it('«Weiter» leads to the next one without a set, else to the first before — never to a begun one', () => {
    const all = [entry('a', 0, 3), entry('b', 0, 3), entry('c', 1, 3), entry('d', 1, 3), entry('e', 0, 3)];
    expect(outlineOf(all, 'c').next?.exercise.id).toBe('e');
    expect(outlineOf(all.slice(0, 4), 'c').next?.exercise.id).toBe('a');
    expect(outlineOf([entry('a', 1, 3), entry('b', 1, 3)], 'b').next).toBeNull();
    // The one on the stage is no way on, not even where it is the only one without a set.
    expect(outlineOf([entry('a', 1, 3), entry('b', 0, 3)], 'b').next).toBeNull();
  });

  it('an empty one has nothing in it', () => {
    expect(outlineOf([], null)).toEqual({ open: [], done: [], standings: [], doneCount: 0, next: null });
  });
});

describe('the button at the foot', () => {
  const step = (all: ReturnType<typeof entry>[], stage: string | null, free: boolean) =>
    barStep(outlineOf(all, stage), all.find((item) => item.exercise.id === stage) ?? null, free);

  it('adds an exercise while the one on the stage has no set', () => {
    expect(step([], null, true)).toBe('first');
    expect(step([], null, false)).toBe('first');
    expect(step([entry('a', 0, 3), entry('b', 0, 3)], 'a', false)).toBe('add');
    expect(step([entry('a', 0, 3)], 'a', true)).toBe('add');
  });

  it('leads on from the first set', () => {
    expect(step([entry('a', 1, 3), entry('b', 0, 3)], 'a', false)).toBe('next');
    expect(step([entry('a', 0, 3), entry('b', 3, 3)], 'b', true)).toBe('next');
  });

  it('ends a planned workout once every exercise has a set; a free one can always grow', () => {
    expect(step([entry('a', 1, 3), entry('b', 1, 3)], 'b', false)).toBe('end');
    expect(step([entry('a', 1, 3), entry('b', 1, 3)], 'b', true)).toBe('addOrEnd');
  });
});

describe('the order', () => {
  it('sorted rows take each other’s places; the stage and the finished ones keep theirs', () => {
    expect(reordered(['a', 'stage', 'b', 'done', 'c'], ['c', 'a', 'b'])).toEqual(['c', 'stage', 'a', 'done', 'b']);
    expect(reordered(['a', 'stage'], ['a'])).toEqual(['a', 'stage']);
  });

  it('something new stands directly after the one it was added at, or at the end', () => {
    expect(insertedAfter(['a', 'b', 'c'], 'new', (item) => item === 'a')).toEqual(['a', 'new', 'b', 'c']);
    expect(insertedAfter(['a', 'b'], 'new', () => false)).toEqual(['a', 'b', 'new']);
    expect(insertedAfter<string>([], 'new', () => false)).toEqual(['new']);
  });
});
