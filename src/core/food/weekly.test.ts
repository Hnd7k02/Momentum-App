import { expect, it } from 'vitest';
import { addDays } from '../dates';
import type { Entry } from '../model/v5';
import { weeklySummary, confirmation, confirmed } from './weekly';

const start = '2026-03-02',
  today = addDays(start, 28);
const entries: Entry[] = Array.from({ length: 28 }, (_, i) => {
  const date = addDays(start, i);
  return {
    date,
    id: date,
    createdAt: date + 'T11:00:00Z',
    amount: 1,
    slot: 'breakfast',
    food: {
      id: 'meal',
      source: 'own',
      unit: 'portion',
      version: '1',
      base: 1,
      name: 'Test',
      values: { kcal: 2400 },
    },
  };
});
const marks = entries.map((e) => confirmation(e.date, [e])!);
function weights(delta: number) {
  return entries.map(({ date, createdAt, id }, i) => ({
    date,
    createdAt,
    id,
    updatedAt: createdAt,
    kg: 80 + Math.floor(i / 7) * delta + (i === 26 ? 4 : 0),
  }));
}
for (const delta of [0, -0.2, 0.3])
  it('reports the measured slope ' + delta + ' despite a single outlier over DST', () => {
    const body = weights(delta);
    const duplicate = { ...body[0]!, id: 'old', updatedAt: '2026-03-02T07:00:00Z', kg: 100 };
    const stats = weeklySummary(today, start, entries, [duplicate, ...body], marks);
    expect(stats.trend).toBeCloseTo(delta);
    expect(stats.weeks[0]).toMatchObject({ weighed: 7, days: 7, average: 2400, kg: 80 });
  });
it('only uses explicit confirmations and invalidates them on changes', () => {
  const e = entries[0]!;
  expect(confirmed(marks[0], confirmation(start, [{ ...e, amount: 2 }]))).toBe(false);
  expect(
    confirmation(start, [{ ...e, food: { ...e.food, source: 'own', unit: 'portion', base: 1, values: {} } }]),
  ).toBeNull();
  expect(weeklySummary(today, start, entries, weights(0), []).trend).toBeNull();
});
it('pauses after a target change, with systematic gaps, missing weights or too few complete weeks', () => {
  const stats = weeklySummary(
    today,
    start,
    entries,
    weights(0),
    marks.filter((_, i) => i % 7 !== 6),
  );
  expect(stats.recurring).toBe(true);
  expect(stats.trend).toBeNull();
  expect(weeklySummary(today, addDays(start, 8), entries, weights(0), marks).trend).toBeNull();
  expect(weeklySummary(today, start, entries, [], marks).trend).toBeNull();
  expect(weeklySummary(today, start, entries, weights(0), marks.slice(10)).trend).toBeNull();
});
