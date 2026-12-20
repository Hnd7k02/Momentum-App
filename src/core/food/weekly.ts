import { addDays, daysOfWeek, startOfWeek, type DateKey } from '../dates';
import { median } from '../gym/performance';
import type { WeightEntryRecord } from '../model';
import type { Review } from '../model/reviews';
import type { Entry } from '../model/v5';
import { sum } from './nutrition';

export function confirmation(day: DateKey, entries: Entry[]): Extract<Review, { kind: 'complete' }> | null {
  if (!entries.length || entries.some((e) => e.date !== day) || sum(entries, 'kcal').partial) return null;
  const items = entries
    .map((e) => JSON.stringify([e.id, e.food.id, e.food.version, e.amount, e.slot, sum([e], 'kcal').value]))
    .sort();
  return { kind: 'complete', id: day, day, items };
}

export function confirmed(note: Review | undefined, signature: ReturnType<typeof confirmation>) {
  return (
    note?.kind === 'complete' &&
    signature !== null &&
    note.day === signature.day &&
    note.items.length === signature.items.length &&
    note.items.every((item, i) => signature.items[i] === item)
  );
}

// Review the four completed calendar weeks. No calorie conversion, no prescription.
// A new target begins a new observation window. Never reach back over a gap.
export function weeklySummary(
  today: DateKey,
  since: DateKey | undefined,
  entries: Entry[],
  weights: WeightEntryRecord[],
  notes: Review[],
) {
  const start = addDays(startOfWeek(today), -28);
  const byDate = new Map<string, Entry[]>();
  for (const entry of entries) {
    const rows = byDate.get(entry.date) ?? [];
    rows.push(entry);
    byDate.set(entry.date, rows);
  }
  const marks = new Map(notes.map((n) => [n.id, n]));
  const latest = new Map<string, WeightEntryRecord>();
  for (const weight of weights) {
    const prev = latest.get(weight.date);
    if (!prev || weight.updatedAt > prev.updatedAt || (weight.updatedAt === prev.updatedAt && weight.id > prev.id))
      latest.set(weight.date, weight);
  }
  const weeks = Array.from({ length: 4 }, (_, i) => {
    const date = addDays(start, i * 7);
    const kcal: number[] = [],
      kg: number[] = [],
      gaps: number[] = [];
    daysOfWeek(date).forEach((key, index) => {
      const rows = byDate.get(key) ?? [];
      if (confirmed(marks.get(key), confirmation(key, rows))) kcal.push(sum(rows, 'kcal').value);
      else gaps.push(index);
      const body = latest.get(key);
      if (body) kg.push(body.kg);
    });
    return {
      date,
      kg: kg.length ? median(kg) : null,
      weighed: kg.length,
      days: kcal.length,
      gaps,
      average: kcal.length ? kcal.reduce((s, v) => s + v, 0) / kcal.length : null,
      ready: (!since || date >= since) && kg.length >= 3 && kcal.length >= 6,
    };
  });
  const run = weeks.slice(1 + weeks.reduce((last, week, i) => (week.ready ? last : i), -1));
  // A complete fourth-oldest week must not hide a new weekly blind spot.
  // Alternating missing Saturdays and Sundays still omit weekend intake.
  const recent = run.slice(-3);
  const recurring = recent.length === 3 && (
    recent[0]!.gaps.some((day) => recent.every((w) => w.gaps.includes(day))) ||
    recent.every((w) => w.gaps.some((day) => day >= 5))
  );
  const slopes: number[] = [];
  if (run.length >= 3 && !recurring) {
    for (let i = 0; i < run.length; i++)
      for (let j = i + 1; j < run.length; j++) slopes.push((run[j]!.kg! - run[i]!.kg!) / (j - i));
  }
  const days = run.reduce((n, week) => n + week.days, 0);
  const intake = run.reduce((total, week) => total + (week.average ?? 0) * week.days, 0);
  return { weeks, days, meanKcal: slopes.length ? intake / days : null, recurring, trend: slopes.length ? median(slopes) : null, count: run.length };
}
