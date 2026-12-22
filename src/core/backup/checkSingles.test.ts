import { describe, expect, it } from 'vitest';
import type { DateKey } from '../dates';
import { suggest } from '../food/profile';
import { checkFile } from './checkFile';
import { checkSingles } from './checkSingles';
import { parseBackup } from './format';

const today = '2026-12-22' as DateKey;

describe('the heavy singles of the check data', () => {
  it('are part of a file the import takes, with everything beside them', () => {
    const file = checkFile(today);
    expect(parseBackup(JSON.stringify(file)).ok).toBe(true);
    expect(file.data.prAttempts.length).toBeGreaterThan(5);
    expect(file.data.foodEntries.length).toBeGreaterThan(50);
    expect(file.data.gymSets.length).toBeGreaterThan(50);
  });

  it('come with answers the calculator can work with', () => {
    const { settings, weightEntries } = checkFile(today).data;
    const latest = weightEntries.reduce((a, b) => (a.date > b.date ? a : b));
    expect(suggest(settings!.body!, latest.kg, 2026)?.kind).toBe('targets');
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
