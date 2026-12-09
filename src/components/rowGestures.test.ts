import { describe, expect, it } from 'vitest';
import { moved, placeOf, stepAside, type RowBox } from './rowGestures';

/** Five rows of 54px with a gap of 8px, as a list of the app has them. */
const ROWS: RowBox[] = [0, 1, 2, 3, 4].map((index) => ({ top: 100 + index * 62, height: 54 }));
const STEP = 62;

describe('where a dragged row goes', () => {
  it('stays where it is until its middle has passed the middle of a neighbour', () => {
    expect(placeOf(ROWS, 2, 0)).toBe(2);
    expect(placeOf(ROWS, 2, 61)).toBe(2);
    expect(placeOf(ROWS, 2, -61)).toBe(2);
  });

  it('takes the place of the row whose middle it has passed, down and up', () => {
    expect(placeOf(ROWS, 2, 63)).toBe(3);
    expect(placeOf(ROWS, 2, 125)).toBe(4);
    expect(placeOf(ROWS, 2, -63)).toBe(1);
    expect(placeOf(ROWS, 2, -125)).toBe(0);
  });

  it('never leaves the list, however far the finger goes', () => {
    expect(placeOf(ROWS, 0, -5000)).toBe(0);
    expect(placeOf(ROWS, 0, 5000)).toBe(4);
    expect(placeOf(ROWS, 4, 5000)).toBe(4);
  });

  it('a row that is not there moves nowhere', () => {
    expect(placeOf(ROWS, 9, 100)).toBe(9);
    expect(placeOf([], 0, 100)).toBe(0);
  });
});

describe('the rows a dragged row passes step aside', () => {
  it('up by its step when it is dragged down past them', () => {
    // The row at 1 is held over place 3: rows 2 and 3 move up, the others stay.
    expect([0, 1, 2, 3, 4].map((index) => stepAside(index, 1, 3, STEP))).toEqual([0, 0, -STEP, -STEP, 0]);
  });

  it('down by its step when it is dragged up past them', () => {
    expect([0, 1, 2, 3, 4].map((index) => stepAside(index, 3, 0, STEP))).toEqual([STEP, STEP, STEP, 0, 0]);
  });

  it('and nothing moves while it is over its own place', () => {
    expect([0, 1, 2, 3, 4].map((index) => stepAside(index, 2, 2, STEP))).toEqual([0, 0, 0, 0, 0]);
  });

  it('what the rows show is the list the drop makes', () => {
    // Wherever a row is dropped, the order on screen — each row at its
    // place plus what it stepped aside by — is the order `moved` returns.
    for (let from = 0; from < 5; from += 1) {
      for (let place = 0; place < 5; place += 1) {
        const seen = [0, 1, 2, 3, 4]
          .map((index) => ({ index, at: index === from ? place : index + stepAside(index, from, place, 1) }))
          .sort((a, b) => a.at - b.at)
          .map((row) => row.index);
        expect(seen).toEqual(moved([0, 1, 2, 3, 4], from, place));
      }
    }
  });
});

describe('a list with one item moved', () => {
  it('puts the item at its new place and keeps the order of the rest', () => {
    expect(moved(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moved(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c']);
  });

  it('is the same list where nothing moves or a place is outside it', () => {
    const list = ['a', 'b', 'c'];
    expect(moved(list, 1, 1)).toEqual(list);
    expect(moved(list, -1, 1)).toEqual(list);
    expect(moved(list, 1, 3)).toEqual(list);
    expect(moved(list, 1, 1)).not.toBe(list);
  });
});
