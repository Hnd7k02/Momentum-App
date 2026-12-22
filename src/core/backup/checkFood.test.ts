import { describe, expect, it } from 'vitest';
import { addDays, type DateKey } from '../dates';
import { sum } from '../food/nutrition';
import { checkFood } from './checkFood';
import { checkProfileFile } from './checkProfile';
import { parseBackup } from './format';

const today = '2026-12-22' as DateKey;
const on = (data: ReturnType<typeof checkFood>, day: DateKey) => data.foodEntries.filter((row) => row.date === day);

describe('the check data of Food', () => {
  it('is a backup the import takes, with the profile beside it', () => {
    const file = checkProfileFile(today);
    const parsed = parseBackup(JSON.stringify({ ...file, data: { ...file.data, ...checkFood(today) } }));
    expect(parsed.ok).toBe(true);
  });

  it('gives the same rows for the same day, and each row an id of its own', () => {
    const data = checkFood(today);
    expect(checkFood(today)).toEqual(data);
    expect(new Set(data.foodEntries.map((row) => row.id)).size).toBe(data.foodEntries.length);
  });

  it('holds days someone could have eaten, whichever weekday it is made for', () => {
    for (let shift = 0; shift < 7; shift += 1) {
      const day = addDays(today, shift);
      const data = checkFood(day);
      for (let back = 14; back > 0; back -= 1) {
        const rows = on(data, addDays(day, -back));
        const { value: kcal } = sum(rows, 'kcal');
        if (back === 5) continue;
        expect(kcal, `${back} days before ${day}`).toBeGreaterThan(1900);
        expect(kcal, `${back} days before ${day}`).toBeLessThan(3000);
      }
    }
  });

  it('leaves the dinner of today open, and nothing lies after today', () => {
    const data = checkFood(today);
    expect(on(data, today).map((row) => row.slot)).not.toContain('dinner');
    expect(on(data, today).length).toBeGreaterThan(5);
    expect(data.foodEntries.every((row) => row.date <= today)).toBe(true);
  });
});
