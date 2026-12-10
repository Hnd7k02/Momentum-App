import { beforeEach, describe, expect, it } from 'vitest';
import { dropDraft, forgetDrafts, keepDraft, takeDraft } from './sheetDraft';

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
