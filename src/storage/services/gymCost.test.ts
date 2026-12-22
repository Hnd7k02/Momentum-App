import {emptyV5} from '../../core/model/v5'
import 'fake-indexeddb/auto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { setClock } from '../../core/clock';
import { BACKUP_FORMAT, BACKUP_FORMAT_VERSION, type BackupFile } from '../../core/backup/format';
import { buildConfigSnapshot } from '../../core/config/snapshot';
import { addDays, startOfWeek, weekKeyOf, type DateKey } from '../../core/dates';
import { catalogueDistribution, catalogueEntry, catalogueRecords } from '../../core/gym/catalogue';
import { workVolumeByWeek } from '../../core/gym/volume';
import { SCHEMA_VERSION, type GymSessionRecord, type GymSetRecord, type PausePeriodRecord } from '../../core/model';
import { APP_VERSION } from '../../core/config/app';
import { closeDatabase, deleteDatabase } from '../db';
import { importBackup } from './backupService';
import { loadAchievements } from './achievementsService';
import { loadGymOverview, overviewOf, type GymOverview } from './gymService';
import { loadWeekStreak } from './trainingWeekService';

/**
 * What loading and deriving the Gym data costs, measured rather than
 * assumed (block 2a; in the place of `replayPerformance.test.ts`, which
 * went with the rating it measured).
 *
 * The architectural rule — store what happened, derive everything else on
 * every load — is free only while deriving is cheap. Since block 2a a
 * state is today's reading of the **whole** history (K3 has no time
 * window), so every screen that shows a state reads every set there is.
 * This holds that question open with a number: three years of four
 * workouts a week, about fifteen thousand sets.
 *
 * Two things are measured, because they answer differently:
 *
 * - **deriving** (`overviewOf`): pure, the same on every device but for its
 *   speed — the part this app's code decides;
 * - **loading and deriving** (`loadGymOverview`): through the database of
 *   the test, which is not a phone's. Its number says nothing about a
 *   device; it guards against the load turning quadratic.
 *
 * The budgets are deliberately loose — an order of magnitude above what
 * the work costs here — because this is a regression guard, not a
 * benchmark. A tight budget on a shared runner is a flaky test, and a
 * flaky test is worse than none. The numbers are printed, so they are on
 * the record and not only asserted against.
 */

const WEEKS = 156;
const TODAY: DateKey = '2026-12-09';
const START: DateKey = startOfWeek(addDays(TODAY, -7 * (WEEKS - 1)));

/** Four workouts a week, six exercises each: twelve exercises, each twice a week. */
const SPLIT: readonly (readonly string[])[] = [
  ['ex_bench_press', 'ex_incline_press', 'ex_overhead_press', 'ex_lateral_raise', 'ex_triceps_pushdown', 'ex_chest_fly'],
  ['ex_barbell_row', 'ex_lat_pulldown', 'ex_biceps_curl', 'ex_hammer_curl', 'ex_pull_up', 'ex_deadlift'],
  ['ex_squat', 'ex_leg_press', 'ex_leg_extension', 'ex_leg_curl', 'ex_calf_raise', 'ex_cable_crunch'],
];
const WEEKDAYS = [0, 1, 3, 4];
/** A budget for the pure derivation of three years, in milliseconds. */
const DERIVE_BUDGET_MS = 250;
/** A budget for the load through the test's database, in milliseconds. */
const LOAD_BUDGET_MS = 4000;

const stamp = (day: DateKey, hour = 12): string => `${day}T${String(hour).padStart(2, '0')}:00:00.000Z`;

function buildHistory(): BackupFile {
  const gymSessions: GymSessionRecord[] = [];
  const gymSets: GymSetRecord[] = [];
  let workout = 0;
  for (let week = 0; week < WEEKS; week += 1) {
    for (const weekday of WEEKDAYS) {
      const date = addDays(START, week * 7 + weekday);
      if (date > TODAY) continue;
      const exercises = SPLIT[workout % SPLIT.length]!;
      workout += 1;
      gymSessions.push({
        id: `cost_session_${date}`,
        date,
        weekKey: weekKeyOf(date),
        performedAt: stamp(date, 17),
        planId: null,
        finishedAt: stamp(date, 18),
        note: null,
        configSnapshotId: 'cost_config',
        createdAt: stamp(date, 17),
        updatedAt: stamp(date, 18),
      });
      let order = 0;
      for (const exerciseId of exercises) {
        const entry = catalogueEntry(exerciseId);
        const shares = catalogueDistribution(exerciseId);
        if (!entry || !shares) throw new Error(`no catalogue entry for ${exerciseId}`);
        // A slow rise with a wave on it, so trends rise, hold and fall over the years.
        const base = 40 + week * 0.25 + 3 * Math.sin(week / 5 + order);
        const sets: [number, number, boolean][] = [
          [base * 0.6, 10, true],
          [base, 8, false],
          [base, 8 - (week % 2), false],
          [base * 0.95, 7, false],
        ];
        for (const [kg, reps, warmUp] of sets) {
          gymSets.push({
            id: `cost_set_${date}_${exerciseId}_${order}`,
            sessionId: `cost_session_${date}`,
            exerciseId,
            date,
            weightGrams: Math.round(kg * 2) * 500,
            reps,
            weightUnit: 'kg',
            order,
            shares: shares.map((share) => ({ ...share })),
            loadType: entry.loadType ?? 'external',
            ...(warmUp ? { warmUp: true as const } : {}),
            createdAt: stamp(date, 17),
          });
          order += 1;
        }
      }
    }
  }
  // Two pauses a year, a week each.
  const pausePeriods: PausePeriodRecord[] = [];
  for (let week = 20; week < WEEKS; week += 26) {
    const from = addDays(START, week * 7);
    pausePeriods.push({ id: `cost_pause_${from}`, from, to: addDays(from, 6), reason: null, createdAt: stamp(from, 8), updatedAt: stamp(from, 8) });
  }
  const byId = <T extends { id: string }>(a: T, b: T): number => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: stamp(TODAY, 20),
    app: { name: 'Momentum', version: APP_VERSION },
    data: {
      settings: {
        id: 'settings',
        language: 'de',
        firstUseDate: START,
        weeklyTarget: 4,
        weightUnit: 'kg',
        warmUpMarkUsed: true,
        onboardingCompletedAt: stamp(START, 8),
        createdAt: stamp(START, 8),
        updatedAt: stamp(START, 8),
      },
      configSnapshots: [{ id: 'cost_config', effectiveFrom: START, createdAt: stamp(START, 8), config: buildConfigSnapshot(4) }],
      exercises: catalogueRecords(stamp(START, 8)).sort(byId),
      gymPlans: [],
      gymSessions: gymSessions.sort(byId),
      gymSets: gymSets.sort(byId),
      // The pull-up is a bodyweight exercise: a weight a quarter, read back by date.
      weightEntries: Array.from({ length: 12 }, (_, index) => {
        const date = addDays(START, index * 91);
        return { id: `cost_weight_${date}`, date, kg: 80 - index * 0.3, createdAt: stamp(date, 8), updatedAt: stamp(date, 8) };
      }),
      ...emptyV5(),
    reviews: [],
      pausePeriods,
    },
  };
}

/** The median of several runs: one slow run on a busy machine says nothing. */
async function median(label: string, runs: number, run: () => Promise<unknown> | unknown): Promise<number> {
  const times: number[] = [];
  for (let index = 0; index < runs; index += 1) {
    const started = performance.now();
    await run();
    times.push(performance.now() - started);
  }
  times.sort((a, b) => a - b);
  const middle = times[Math.floor(times.length / 2)]!;
  console.log(`gym cost: ${label} — median ${middle.toFixed(1)} ms of ${runs} runs (${times.map((time) => time.toFixed(0)).join(', ')})`);
  return middle;
}

let file: BackupFile;
let overview: GymOverview;

beforeAll(async () => {
  await deleteDatabase();
  const [year, month, day] = TODAY.split('-').map(Number) as [number, number, number];
  setClock({ now: () => new Date(year, month - 1, day, 21, 0, 0) });
  file = buildHistory();
  const result = await importBackup(JSON.stringify(file));
  if (!result.ok) throw new Error(result.details.join('; '));
  overview = await loadGymOverview();
}, 120_000);

afterAll(async () => {
  setClock(null);
  await closeDatabase();
});

describe('three years of four workouts a week', () => {
  it('is the history the measure is about', () => {
    expect(file.data.gymSessions.length).toBeGreaterThan(600);
    expect(file.data.gymSets.length).toBeGreaterThan(14_000);
    // Every exercise of every workout is a session with a value, and all
    // eighteen exercises state a trend.
    expect(overview.days).toHaveLength(file.data.gymSessions.length * 6);
    expect(overview.trends).toHaveLength(18);
    expect(overview.trends.every((trend) => trend.ratio !== null)).toBe(true);
    expect(overview.status.rated.length).toBeGreaterThanOrEqual(8);
    expect(overview.awaitingBodyweight).toEqual([]);
  });

  it('derives everything from the sets within its budget', async () => {
    const source = {
      today: overview.today,
      metric: overview.metric,
      sets: overview.sets,
      pauses: overview.pauses,
      names: overview.names,
      awaitingBodyweight: overview.awaitingBodyweight,
    };
    const elapsed = await median(`deriving sessions, trends, states and records from ${file.data.gymSets.length} sets`, 7, () => overviewOf(source));
    expect(elapsed).toBeLessThan(DERIVE_BUDGET_MS);
    // And it is the same answer every time: nothing is cached between two runs.
    expect(overviewOf(source).status).toEqual(overview.status);
  });

  it('loads and derives within its budget', async () => {
    const elapsed = await median(`loading and deriving ${file.data.gymSets.length} sets`, 3, () => loadGymOverview());
    expect(elapsed).toBeLessThan(LOAD_BUDGET_MS);
  }, 60_000);

  it('adds up the work volume of every week within its budget', async () => {
    const elapsed = await median('the work volume by group and week', 5, () => workVolumeByWeek(overview.sets));
    expect(elapsed).toBeLessThan(DERIVE_BUDGET_MS);
    expect(workVolumeByWeek(overview.sets).chest.length).toBeGreaterThan(150);
  });

  it('reads the streak of every week since the first within its budget', async () => {
    const elapsed = await median(`the streak over ${WEEKS} weeks`, 3, () => loadWeekStreak());
    expect(elapsed).toBeLessThan(LOAD_BUDGET_MS);
    const streak = await loadWeekStreak();
    expect(streak.weeks).toHaveLength(WEEKS);
    expect(streak.fullWeeks).toBeGreaterThan(140);
  }, 60_000);

  it('reads what «Erfolge» shows — the milestones and the latest records — within its budget', async () => {
    // Collected marks and records are derived on every load and stored
    // nowhere (D240): this is what that costs over the whole history.
    const elapsed = await median(`milestones and records from ${file.data.gymSets.length} sets`, 3, () => loadAchievements());
    expect(elapsed).toBeLessThan(LOAD_BUDGET_MS);
    const shown = await loadAchievements();
    expect(shown.milestones.total).toBe(46);
    expect(shown.records.length).toBeLessThanOrEqual(3);
  }, 60_000);

  it('does not grow faster than the history: twice the sets cost about twice the time', async () => {
    // A quadratic step would make the whole history cost four times its
    // half. Measured on the pure derivation, where nothing else is in the way.
    const half = overview.sets.filter((day) => day.date >= addDays(TODAY, -7 * (WEEKS / 2)));
    const source = (sets: GymOverview['sets']) => ({
      today: overview.today,
      metric: overview.metric,
      sets,
      pauses: overview.pauses,
      names: overview.names,
      awaitingBodyweight: [],
    });
    // One beside the other, and the quickest of each: a machine that is busy
    // for a second slows both, and takes nothing from the quickest.
    const times: { whole: number[]; part: number[] } = { whole: [], part: [] };
    for (let run = 0; run < 9; run += 1)
      for (const [name, sets] of [['whole', overview.sets], ['part', half]] as const) {
        const started = performance.now();
        overviewOf(source(sets));
        times[name].push(performance.now() - started);
      }
    const [whole, part] = [Math.min(...times.whole), Math.min(...times.part)];
    console.log(`gym cost: the whole history ${whole.toFixed(1)} ms, half of it ${part.toFixed(1)} ms`);
    // Loose on purpose: a timer's noise at a few milliseconds is large.
    expect(whole).toBeLessThan(Math.max(part, 1) * 3.5 + 5);
  });
});
