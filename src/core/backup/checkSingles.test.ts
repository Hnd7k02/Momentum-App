import { describe, expect, it } from 'vitest';
import type { DateKey } from '../dates';
import { checkProfileFile } from './checkProfile';
import { checkSingles } from './checkSingles';
import { parseBackup } from './format';

const today = '2026-12-22' as DateKey;

describe('the heavy singles of the check data', () => {
  it('are a backup the import takes, with the profile beside them', () => {
    const file = checkProfileFile(today);
    const parsed = parseBackup(JSON.stringify({ ...file, data: { ...file.data, ...checkSingles(today) } }));
    expect(parsed.ok).toBe(true);
  });

  it('are the same rows for the same day, each with an id of its own, and none ahead', () => {
    const { prAttempts } = checkSingles(today);
    expect(checkSingles(today)).toEqual({ prAttempts });
    expect(new Set(prAttempts.map((row) => row.id)).size).toBe(prAttempts.length);
    expect(prAttempts.every((row) => row.date < today)).toBe(true);
  });

  it('show both: lifts that went up and one that did not', () => {
    const { prAttempts } = checkSingles(today);
    expect(new Set(prAttempts.filter((row) => row.success).map((row) => row.exerciseId)).size).toBe(3);
    expect(prAttempts.some((row) => !row.success)).toBe(true);
  });
});
