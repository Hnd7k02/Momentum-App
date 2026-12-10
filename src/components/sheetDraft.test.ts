import { beforeEach, describe, expect, it } from 'vitest';
import { dropDraft, forgetDrafts, keepDraft, moveDraft, takeDraft } from './sheetDraft';

beforeEach(() => {
  forgetDrafts();
});

describe('what Back left behind for a sheet', () => {
  it('is handed back once, and is gone', () => {
    keepDraft('a', { name: 'Beine' });
    expect(takeDraft('a')).toEqual({ name: 'Beine' });
    expect(takeDraft('a')).toBeNull();
  });

  it('is kept under the thing it was typed for', () => {
    keepDraft('a', 1);
    expect(takeDraft('b')).toBeNull();
    expect(takeDraft('a')).toBe(1);
  });

  it('is forgotten whole when the data it was typed for is gone (D241)', () => {
    keepDraft('a', 1);
    keepDraft('b', 2);
    forgetDrafts();
    expect(takeDraft('a')).toBeNull();
    expect(takeDraft('b')).toBeNull();
  });
});

describe('a draft that turned out to be stored after all (D241)', () => {
  it('is dropped', () => {
    const draft = { name: 'Beine' };
    keepDraft('a', draft);
    dropDraft('a', draft);
    expect(takeDraft('a')).toBeNull();
  });

  it('never takes another draft with it: one kept since stays', () => {
    const first = { name: 'Beine' };
    const second = { name: 'Arme' };
    keepDraft('a', first);
    keepDraft('a', second);
    dropDraft('a', first);
    expect(takeDraft('a')).toBe(second);
  });

  it('changes nothing where the draft was handed back already', () => {
    const draft = { name: 'Beine' };
    keepDraft('a', draft);
    expect(takeDraft('a')).toBe(draft);
    dropDraft('a', draft);
    expect(takeDraft('a')).toBeNull();
  });
});

describe('a draft whose thing became another after Back (D250)', () => {
  it('moves there, and the thing it was kept for no longer has it', () => {
    const draft = { typed: '12' };
    keepDraft('workout:2026-10-14:free', draft);
    expect(moveDraft('workout:2026-10-14:free', draft, 'workout:session:gym_1')).toBe(true);
    expect(takeDraft('workout:2026-10-14:free')).toBeNull();
    expect(takeDraft('workout:session:gym_1')).toBe(draft);
  });

  it('moves as it is now, where it changed on the way', () => {
    const draft = { typed: '12' };
    const next = { typed: '' };
    keepDraft('a', draft);
    expect(moveDraft('a', draft, 'b', next)).toBe(true);
    expect(takeDraft('b')).toBe(next);
  });

  it('moves nothing where it was handed back already, or another has taken its place', () => {
    const draft = { typed: '12' };
    keepDraft('a', draft);
    expect(takeDraft('a')).toBe(draft);
    expect(moveDraft('a', draft, 'b')).toBe(false);
    expect(takeDraft('b')).toBeNull();

    const other = { typed: '9' };
    keepDraft('a', draft);
    keepDraft('a', other);
    expect(moveDraft('a', draft, 'b')).toBe(false);
    expect(takeDraft('a')).toBe(other);
    expect(takeDraft('b')).toBeNull();
  });
});
