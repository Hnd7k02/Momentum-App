import { expect, it } from 'vitest';
import type { Entry, Slot } from '../model/v5';
import { habits } from './habits';

const eaten = (id: string, slot: Slot, ...days: number[]): Entry[] =>
  days.map((day) => ({
    id: `${id}-${slot}-${day}`,
    date: `2026-12-${String(day).padStart(2, '0')}`,
    slot,
    amount: 100,
    createdAt: '',
    food: { id, name: id, source: 'own', version: '1', unit: 'g', base: 100, values: { kcal: 100 } },
  }));

it('names what is eaten on several days at a meal, the most days first and then the latest', () => {
  const entries = [
    ...eaten('oats', 'breakfast', 1, 2, 3, 4),
    ...eaten('banana', 'breakfast', 1, 2),
    ...eaten('milk', 'breakfast', 3, 5),
    // Twice on one day is one day.
    ...eaten('cake', 'breakfast', 6, 6),
    ...eaten('rice', 'lunch', 1, 2),
  ];
  expect(habits(entries).breakfast).toEqual(['oats', 'milk', 'banana']);
});

it('is no list before three foods, and no long one after', () => {
  const many = ['a', 'b', 'c', 'd', 'e', 'f'].flatMap((id) => eaten(id, 'dinner', 1, 2));
  expect(habits(many.slice(0, 4)).dinner).toEqual([]);
  expect(habits(many).dinner).toHaveLength(5);
  expect(habits(many).snacks).toEqual([]);
});
