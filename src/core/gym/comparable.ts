import { GYM_TREND } from '../config/constants';
import type { DateKey } from '../dates';
import type { GymSetRecord } from '../model';
import { shareOf, sharesEnough } from './distribution';
import { compareSetsDone, type WorkoutPlaces } from './workoutOrder';
import { trendOfValues, type ExerciseTrend } from './trend';

export type PriorWork = 'none' | 'prior' | 'unknown' | 'mixed';
export type Correction = 'yes' | 'no';
export interface WorkoutContext {
  sessionId: string;
  type: PriorWork;
  prior: GymSetRecord[];
  sets: GymSetRecord[];
  correction?: Correction;
  key: string | null;
}
export interface ContextDay {
  date: DateKey;
  type: PriorWork;
  workouts: WorkoutContext[];
  included: boolean;
  ratio: number | null;
  key: string | null;
}
export interface Comparison {
  days: ContextDay[];
  reference: string | null;
  count: number;
  last: DateKey | null;
  original: ExerciseTrend;
}

export const correctionId = (session: string, exercise: string) => JSON.stringify([session, exercise]);

function overlaps(set: GymSetRecord, target: GymSetRecord) {
  return target.shares.some(
    ({ muscle, share }) => sharesEnough(share) && sharesEnough(shareOf(set.shares, muscle)),
  );
}

// Same prior exercises in the same order. Keep one set distinct from a
// block of two or three. Do not infer how strenuous those sets were.
function pattern(sets: GymSetRecord[]) {
  const runs: [string, number][] = [];
  for (const set of sets) {
    const last = runs[runs.length - 1];
    if (last && last[0] === set.exerciseId) last[1]++;
    else runs.push([set.exerciseId, 1]);
  }
  return JSON.stringify(runs.map(([id, n]) => [id, n === 1 ? 1 : n <= 3 ? 2 : n <= 5 ? 4 : n]));
}

function context(
  work: GymSetRecord[],
  sets: GymSetRecord[],
  uncertain: boolean,
  correction?: Correction,
): WorkoutContext {
  const target = sets[0]!;
  const end = sets[sets.length - 1]!.order;
  const other = work.filter((s) => s.order < end && s.exerciseId !== target.exerciseId && overlaps(s, target));
  const prior = other.filter((s) => s.order < target.order);
  const type: PriorWork = correction
    ? correction === 'yes'
      ? 'prior'
      : 'none'
    : uncertain
      ? 'unknown'
      : other.length !== prior.length
        ? 'mixed'
        : prior.length
          ? 'prior'
          : 'none';
  const key =
    type === 'none' ? 'none' : type === 'prior' ? (prior.length && !uncertain ? pattern(prior) : 'manual') : null;
  return { sessionId: target.sessionId, type, prior: uncertain ? [] : prior, sets, key, correction };
}

// Older profiles contain only an ISO instant and the intended workout day.
// Keep a mismatch uncertain. Inferring an offset from the current device
// would change the same workout each time it crosses a time-zone boundary.
function capturedOn(day: DateKey, stamp: string, local?: DateKey) {
  return (local ?? stamp.slice(0, 10)) === day;
}

export function workoutContexts(
  sets: readonly GymSetRecord[],
  places: WorkoutPlaces,
  corrections = new Map<string, Correction>(),
) {
  const bySession = new Map<string, GymSetRecord[]>();
  for (const row of sets) {
    if (row.warmUp || !(row.seconds ? row.seconds > 0 : row.reps > 0)) continue;
    const list = bySession.get(row.sessionId);
    if (list) list.push(row);
    else bySession.set(row.sessionId, [row]);
  }
  const byDay = new Map<string, WorkoutContext[]>();
  const compare = compareSetsDone(places);
  for (const [session, work] of bySession) {
    work.sort(compare);
    const place = places.get(session);
    const uncertain =
      !place ||
      !capturedOn(place.date, place.performedAt, place.capturedDayV1) ||
      work.some(
        (s, i) =>
          s.date !== place.date ||
          s.order === work[i - 1]?.order ||
          !capturedOn(s.date, s.createdAt, s.capturedDayV1) ||
          (i > 0 && s.createdAt < work[i - 1]!.createdAt),
      );
    const exercises = new Map<string, GymSetRecord[]>();
    for (const set of work) {
      const list = exercises.get(set.exerciseId);
      if (list) list.push(set);
      else exercises.set(set.exerciseId, [set]);
    }
    for (const [id, rows] of exercises) {
      const part = context(work, rows, uncertain, corrections.get(correctionId(session, id)));
      const k = JSON.stringify([id, rows[0]!.date]);
      const list = byDay.get(k);
      if (list) list.push(part);
      else byDay.set(k, [part]);
    }
  }
  for (const parts of byDay.values()) parts.sort((a, b) => compare(a.sets[0]!, b.sets[0]!));
  return byDay;
}

// Walk forward only. A later run can never change an earlier reading.
// One vote per calendar day, regardless of how many workouts contributed.
export function comparableTrend(original: ExerciseTrend, contexts: ReturnType<typeof workoutContexts>) {
  const groups = new Map<string, number[]>();
  let reference: string | null = null;
  let last: DateKey | null = null;
  const days: ContextDay[] = [];
  for (const point of original.series) {
    const workouts = contexts.get(JSON.stringify([original.exerciseId, point.date])) ?? [];
    const first = workouts[0];
    const mixed = workouts.some((w) => w.key !== first?.key || w.type !== first?.type);
    const key = mixed ? null : (first?.key ?? null);
    const type = mixed ? 'mixed' : (first?.type ?? 'unknown');
    let ratio: number | null = null;
    if (key !== null) {
      const values = groups.get(key) ?? [];
      values.push(point.value);
      groups.set(key, values);
      if (reference === null && values.length >= GYM_TREND.MIN_SESSIONS) reference = key;
      if (reference === key) {
        ratio = trendOfValues(values).ratio;
        last = point.date;
      }
    }
    days.push({ date: point.date, workouts, type, key, included: false, ratio });
  }
  const count = reference
    ? groups.get(reference)!.length
    : Math.max(0, ...Array.from(groups.values(), (v) => v.length));
  for (const day of days) day.included = reference !== null && day.key === reference;
  const comparison: Comparison = { days, reference, count, last, original };
  const result: ExerciseTrend = {
    ...original,
    ...trendOfValues(reference ? groups.get(reference)! : []),
    series: original.series.map((p, i) => ({ ...p, ratio: days[i]!.ratio, separate: !days[i]!.included })),
  };
  return { result, comparison };
}

// Suggest a second comparison only for a sustained change, independent of
// whether the new trend is favourable. Never silently replace the reference.
export function recentSequence({ days, original, reference }: Comparison) {
  const key = days[days.length - 1]?.key;
  if (!key || !reference || key === reference) return null;
  let start = days.length - 1;
  while (start > 0 && days[start - 1]!.key === key) start--;
  if (days.length - start < GYM_TREND.MIN_SESSIONS) return null;
  const next = original.series.slice(start);
  const { ratio, compared } = trendOfValues(next.map((day) => day.value));
  if (ratio === null) return null;
  return {
    since: next[0]!.date,
    count: next.length,
    dates: next.slice(-2 * compared).map((point) => point.date),
    ratio,
  };
}
