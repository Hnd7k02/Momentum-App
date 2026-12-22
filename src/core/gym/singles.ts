import type { GymSetRecord, GymSessionRecord } from '../model';
import type { Attempt } from '../model/v5';
import type { WeightUnit } from './weight';
export interface Single extends Attempt {
  sessionId?: string;
  order?: number;
  /** The unit a workout's set was typed in. An attempt entered by hand has none. */
  weightUnit?: WeightUnit;
  record: boolean;
  previous?: number;
}
export type Series = { id: string; best?: Single; timeline: Single[]; curve: Single[] };
export function qualifies(s: GymSetRecord) {
  return (
    !s.warmUp &&
    s.reps === 1 &&
    s.weightGrams > 0 &&
    s.seconds === undefined &&
    (s.loadType ?? 'external') === 'external'
  );
}
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
export function singles(sets: GymSetRecord[], attempts: Attempt[], sessions: GymSessionRecord[], pin?: string) {
  const all = new Map<string, Series>();
  const places = new Map(sessions.map((s) => [s.id, s.performedAt + ' ' + s.createdAt + ' ' + s.id]));
  const position = (s: Single) =>
    s.sessionId ? (places.get(s.sessionId) ?? s.createdAt + ' ' + s.sessionId) : s.createdAt;
  function add(s: Single) {
    let row = all.get(s.exerciseId);
    if (!row) {
      row = { id: s.exerciseId, timeline: [], curve: [] };
      all.set(row.id, row);
    }
    row.timeline.push(s);
  }
  for (const s of sets) if (qualifies(s)) add({ ...s, success: true, record: false });
  for (const a of attempts) add({ ...a, record: false });
  for (const row of all.values()) {
    row.timeline.sort(
      (a, b) =>
        cmp(a.date, b.date) ||
        cmp(position(a), position(b)) ||
        (a.order ?? 0) - (b.order ?? 0) ||
        cmp(a.createdAt, b.createdAt) ||
        cmp(a.id, b.id),
    );
    for (const s of row.timeline) {
      s.previous = row.best?.weightGrams;
      if (s.success && s.weightGrams > (s.previous ?? 0)) {
        s.record = true;
        row.best = s;
        row.curve.push(s);
      }
    }
  }
  return [...all.values()].sort(
    (a, b) =>
      Number(b.id === pin) - Number(a.id === pin) ||
      cmp(b.best?.date ?? '', a.best?.date ?? '') ||
      cmp(b.best?.createdAt ?? '', a.best?.createdAt ?? '') ||
      cmp(a.id, b.id),
  );
}
