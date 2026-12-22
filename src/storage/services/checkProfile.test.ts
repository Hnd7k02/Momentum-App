import 'fake-indexeddb/auto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { checkProfileData, checkProfileFile } from '../../core/backup/checkProfile';
import { GYM_TREND } from '../../core/config/constants';
import { setClock } from '../../core/clock';
import { addDays, diffInDays, weekdayIndex, type DateKey } from '../../core/dates';
import { percentChange } from '../../core/gym/performance';
import { gymStatus, restingExercises, shownTenths, unevenGroup, type MuscleStateId } from '../../core/gym/state';
import { MUSCLE_GROUPS, type MuscleGroup } from '../../core/model';
import { canonicalJson } from '../../testing/canonical';
import { closeDatabase, deleteDatabase } from '../db';
import { collectBackupData, importBackup } from './backupService';
import { loadAchievements } from './achievementsService';
import { bodyweightFor, listBodyweight, loadGymOverview, loadSession, sessionsOn, type GymOverview } from './gymService';
import { listTrainingPlans, planLastStarted } from './trainingPlanService';
import { loadWeekStreak } from './trainingWeekService';
import { freezeAt } from './fixtures/device';

/**
 * The check profile, and what the app derives from it (WP4 block 2a).
 *
 * One device, written down (`core/backup/checkProfile.ts`), that shows the
 * six states, a neglect on its way to red and one that has arrived, a
 * pause that freezes, a streak with held and full weeks. It goes in as a backup, through the very path «Backup
 * importieren» takes, and is read back through the services the screens
 * call — so what is held here is what a screen is handed.
 *
 * Two kinds of assertion, on purpose:
 *
 * - **the table in the profile's own words** — which group is in which
 *   state, the streak, the full weeks — written out below, so a change of
 *   the rule fails with a sentence;
 * - **the golden files** (`.github/fixtures/wp4-profile/`), every number
 *   exact to the last bit, on the day of the last workout and on days after
 *   it. They change only when a rule changes, and then on purpose:
 *   `UPDATE_GOLDEN=1 npx vitest run src/storage/services/checkProfile.test.ts`.
 */

/** A Wednesday: the day the profile is made for in the golden files. */
const MADE_FOR: DateKey = '2026-12-09';

const golden = (name: string): URL => new URL(`../../../.github/fixtures/wp4-profile/${name}.json`, import.meta.url);

/** The same day as the exercise detail shows it under «Alle Trainings»: each trend over all of its sessions. */
async function allWorkouts(today: DateKey): Promise<GymOverview> {
  const view = await loadGymOverview(today);
  const trends = view.trends.map(t => view.comparisons!.get(t.exerciseId)!.original);
  return { ...view, trends, status: gymStatus(trends, today, view.pauses) };
}

/** What a golden file holds of one day: everything a screen shows, and nothing stored. */
async function derived(today: DateKey) {
  const overview = await loadGymOverview(today);
  const streak = await loadWeekStreak(today);
  return {
    today,
    status: overview.status,
    uneven: unevenGroups(overview),
    resting: restingByGroup(overview),
    trends: overview.trends.map((trend) => {
      const { speaking, count, last, original } = overview.comparisons!.get(trend.exerciseId)!;
      return {
        exerciseId: trend.exerciseId,
        sessions: trend.sessions,
        /** Which of its days are compared, how many they are, and the last of them. */
        similar: { speaking, count, last },
        basis: trend.basis,
        span: trend.span,
        raised: trend.raised,
        ratio: trend.ratio,
        shown: shownTenths(percentChange(trend.ratio)),
        firstDate: trend.firstDate,
        lastDate: trend.lastDate,
        allSessions: original.ratio,
      };
    }),
    records: [...overview.records.entries()].map(([exerciseId, record]) => ({
      exerciseId,
      date: record.date,
      score: record.best.score,
      reps: record.best.set.reps,
      weightGrams: record.best.set.weightGrams,
    })),
    streak,
    awaitingBodyweight: overview.awaitingBodyweight,
    warmUpOnly: overview.warmUpOnly,
  };
}

function unevenGroups(overview: GymOverview): MuscleGroup[] {
  return MUSCLE_GROUPS.filter((muscle) => unevenGroup(overview.trends, muscle, overview.pauses));
}

/** The exercises that rest, by group: listed, and giving the group's value nothing (D224). */
function restingByGroup(overview: GymOverview): Partial<Record<MuscleGroup, string[]>> {
  const out: Partial<Record<MuscleGroup, string[]>> = {};
  for (const muscle of MUSCLE_GROUPS) {
    const resting = [...restingExercises(overview.trends, muscle, overview.pauses)].sort();
    if (resting.length > 0) out[muscle] = resting;
  }
  return out;
}

function expectGolden(name: string, value: unknown): void {
  const text = canonicalJson(value);
  const file = golden(name);
  if (process.env.UPDATE_GOLDEN === '1' || !existsSync(file)) {
    if (process.env.UPDATE_GOLDEN !== '1') throw new Error(`No golden file ${name}.json — run with UPDATE_GOLDEN=1 to write it.`);
    writeFileSync(file, text);
    return;
  }
  expect(text).toBe(readFileSync(file, 'utf8'));
}

async function load(today: DateKey, madeFor: DateKey = today): Promise<void> {
  freezeAt(today);
  const result = await importBackup(JSON.stringify(checkProfileFile(madeFor)));
  if (!result.ok) throw new Error(`The check profile is refused: ${result.problem} ${result.details.join('; ')}`);
}

const stateOf = (overview: GymOverview, muscle: MuscleGroup) => overview.status.muscles.find((entry) => entry.muscle === muscle)!;

beforeEach(async () => {
  await deleteDatabase();
});

afterEach(async () => {
  setClock(null);
  await closeDatabase();
});

describe('the check profile is a backup this app takes', () => {
  it('imports whole, and exports the rows it was given', async () => {
    await load(MADE_FOR);
    expect(canonicalJson(await collectBackupData())).toBe(canonicalJson(checkProfileData(MADE_FOR)));
  });

  it('is the same rows for the same day, byte for byte', () => {
    expect(JSON.stringify(checkProfileFile(MADE_FOR))).toBe(JSON.stringify(checkProfileFile(MADE_FOR)));
  });

  it('says the order of every free workout as the app writes it: its exercises with a set, each once (D245)', () => {
    const data = checkProfileData(MADE_FOR);
    const free = data.gymSessions.filter((session) => session.exercises === undefined);
    expect(free.length).toBeGreaterThan(0);
    for (const session of free) {
      const logged = new Set(data.gymSets.filter((set) => set.sessionId === session.id).map((set) => set.exerciseId));
      expect([...(session.exerciseOrder ?? [])].sort()).toEqual([...logged].sort());
    }
    // A planned workout says its order in its lines, and only there.
    expect(data.gymSessions.some((session) => session.exercises !== undefined && session.exerciseOrder !== undefined)).toBe(false);
  });

  it('holds no workout after the day it is made for, on any weekday', () => {
    for (let offset = 0; offset < 7; offset += 1) {
      const today = addDays(MADE_FOR, offset);
      const data = checkProfileData(today);
      expect(data.gymSessions.every((session) => session.date <= today)).toBe(true);
      expect(data.gymSets.every((set) => set.date <= today)).toBe(true);
    }
  });
});

describe('what the profile shows on the day it is made for', () => {
  /** The table of the profile's header, as states. */
  const EXPECTED: Record<MuscleGroup, MuscleStateId> = {
    chest: 'rising',
    back: 'holding',
    shoulders: 'falling',
    biceps: 'rising',
    triceps: 'rising',
    core: 'overdue',
    quadriceps: 'overdue',
    hamstringsGlutes: 'holding',
    calves: 'new',
    forearms: 'untrained',
  };

  it('shows all six states, on every weekday', async () => {
    for (let offset = 0; offset < 7; offset += 1) {
      const today = addDays(MADE_FOR, offset);
      await deleteDatabase();
      await load(today);
      const overview = await loadGymOverview(today);
      const states = Object.fromEntries(overview.status.muscles.map((entry) => [entry.muscle, entry.state]));
      expect(states, `made for a day with weekday ${weekdayIndex(today)}`).toEqual(EXPECTED);
      expect(new Set(Object.values(states)).size).toBe(6);
      await closeDatabase();
    }
  });

  it('has two groups overdue and holds one of them back by the pause, on every weekday', async () => {
    for (let offset = 0; offset < 7; offset += 1) {
      const today = addDays(MADE_FOR, offset);
      await deleteDatabase();
      await load(today);
      const overview = await loadGymOverview(today);
      const quadriceps = stateOf(overview, 'quadriceps');
      const hamstrings = stateOf(overview, 'hamstringsGlutes');
      const core = stateOf(overview, 'core');
      // What was trained lately carries its full colour.
      for (const muscle of ['chest', 'triceps', 'shoulders', 'back', 'biceps', 'calves'] as const) {
        expect(stateOf(overview, muscle).fade, muscle).toBe(0);
      }
      // Up to two weeks ago: the figure stands.
      expect(hamstrings.idleDays).toBeGreaterThanOrEqual(8);
      expect(hamstrings.idleDays).toBeLessThanOrEqual(GYM_TREND.OVERDUE_AFTER_DAY);
      expect(hamstrings.tenths).not.toBeNull();
      // 22 to 28 calendar days ago, seven of them a pause: overdue, and not all red yet.
      expect(diffInDays(quadriceps.lastTrained!, today)).toBe(quadriceps.idleDays! + 7);
      expect(quadriceps.idleDays).toBeGreaterThan(GYM_TREND.OVERDUE_AFTER_DAY);
      expect(quadriceps.idleDays).toBeLessThan(GYM_TREND.OVERDUE_FULL_DAY);
      // Seven weeks ago: all of it.
      expect(core.idleDays).toBeGreaterThan(GYM_TREND.OVERDUE_FULL_DAY);
      for (const { change, tenths, fade } of [quadriceps, core]) expect({ change, tenths, fade }).toEqual({ change: null, tenths: null, fade: 0 });
      await closeDatabase();
    }
  });

  it('keeps all sets and identifies the changed comparison in the reference profile', async () => {
    await load(MADE_FOR);
    const view = await loadGymOverview(MADE_FOR);
    const all = await allWorkouts(MADE_FOR);
    expect(view.records).toEqual(all.records);
    expect(view.days).toEqual(all.days);
    const changes = view.trends.filter(t => t.ratio !== view.comparisons!.get(t.exerciseId)!.original.ratio);
    // The first two curls lack the pulldown. Two leg curls and one
    // extension lack the squat. The pull-ups gain a repetition each time at
    // one bodyweight, and the last of them came after other work.
    expect(changes.map(({ exerciseId }) => {
      const comparison = view.comparisons!.get(exerciseId)!;
      return [exerciseId, comparison.speaking, comparison.count, comparison.days.length, comparison.last];
    })).toEqual([
      ['ex_biceps_curl', 'late', 4, 6, '2026-12-04'],
      ['ex_leg_curl', 'after', 4, 6, '2026-11-15'],
      ['ex_leg_extension', 'after', 3, 4, '2026-11-15'],
      ['ex_pull_up', null, 0, 3, null],
    ]);
    expect(view.status.muscles.map(m => [m.muscle, m.tenths])).toEqual([
      ['chest', 71], ['back', -13], ['shoulders', -39], ['biceps', 45], ['triceps', 31],
      ['core', null], ['quadriceps', null], ['hamstringsGlutes', 13], ['calves', null], ['forearms', null],
    ]);
    expect(view.status.tenths).toBe(18);
    expect(view.status.direction).toBe('rising');
  });

  it('names the figures over all sessions', async () => {
    await load(MADE_FOR);
    const overview = await allWorkouts(MADE_FOR);
    const tenths = Object.fromEntries(overview.status.muscles.map((entry) => [entry.muscle, entry.tenths]));
    expect(tenths).toEqual({
      chest: 71,
      // Without the machine row, which rests, and with the pull-ups, which rise.
      back: -3,
      shoulders: -39,
      biceps: 53,
      triceps: 31,
      core: null,
      quadriceps: null,
      hamstringsGlutes: 10,
      calves: null,
      forearms: null,
    });
    expect(overview.status.rated).toEqual(['chest', 'back', 'shoulders', 'biceps', 'triceps', 'hamstringsGlutes']);
    expect(overview.status.strongest).toBe('chest');
    expect(overview.status.tenths).toBe(20);
    expect(overview.status.direction).toBe('rising');
    expect(unevenGroups(overview)).toEqual(['biceps']);
    // The machine row was last trained 29 days before the back's last training.
    expect(restingByGroup(overview)).toEqual({ back: ['ex_seated_row_machine'], biceps: ['ex_seated_row_machine'] });
    // The pull-up is loaded with the bodyweight on or before its day.
    expect(overview.awaitingBodyweight).toEqual([]);
    // A warm-up never counts, and the bench press has working sets beside it.
    expect(overview.warmUpOnly).toEqual([]);
  });

  it('counts seven weeks in a row and four full ones', async () => {
    await load(MADE_FOR);
    const streak = await loadWeekStreak(MADE_FOR);
    expect(streak.current).toBe(7);
    expect(streak.fullWeeks).toBe(4);
    expect(streak.weeks.map((week) => `${week.trainings}/${week.target} ${week.paused ? 'paused' : week.breaks ? 'breaks' : week.standing}`)).toEqual([
      '1/3 open', // the setup week: never a break
      '1/3 breaks',
      '3/3 full',
      '2/3 held',
      '3/3 full',
      '4/3 full', // the target is raised in this week and applies from the next
      '2/4 held',
      '0/4 paused',
      '4/4 full',
      '2/4 held',
      '1/4 open', // the running week
    ]);
    expect(streak.thisWeek?.running).toBe(true);
  });

  it('gives the same streak on every weekday', async () => {
    for (let offset = 0; offset < 7; offset += 1) {
      const today = addDays(MADE_FOR, offset);
      await deleteDatabase();
      await load(today);
      const streak = await loadWeekStreak(today);
      expect([streak.current, streak.fullWeeks], `weekday ${weekdayIndex(today)}`).toEqual([7, 4]);
      await closeDatabase();
    }
  });
});

describe('what the profile shows of blocks 4 and 5', () => {
  it('holds three plans, and the workout of last Friday was started from one of them', async () => {
    for (let offset = 0; offset < 7; offset += 1) {
      await deleteDatabase();
      const today = addDays(MADE_FOR, offset);
      await load(today);
      const plans = await listTrainingPlans();
      expect(plans.map((plan) => plan.name).sort(), today).toEqual(['Beine', 'Pull', 'Push']);
      expect(plans.every((plan) => plan.exercises.length === 4), today).toBe(true);
      const last = await planLastStarted();
      expect([...last.keys()], today).toEqual(['check_plan_pull']);
      // The Friday of the week before the running one.
      expect(weekdayIndex(last.get('check_plan_pull')!), today).toBe(4);
    }
  });

  it('holds a day with two workouts: «Pull» in the afternoon, a free one with the lateral raise in the evening (D250)', async () => {
    for (let offset = 0; offset < 7; offset += 1) {
      await deleteDatabase();
      const today = addDays(MADE_FOR, offset);
      await load(today);
      const friday = (await planLastStarted()).get('check_plan_pull')!;
      const workouts = await sessionsOn(friday);
      expect(
        workouts.map((workout) => [workout.sessionId, workout.planName, workout.sets]),
        today,
      ).toEqual([
        [`check_session_${friday}`, 'Pull', 12],
        [`check_session_${friday}_2`, null, 3],
      ]);
      expect(workouts.every((workout) => workout.finishedAt !== null), today).toBe(true);
      // The plan's own lines, and nothing added on the day: the lateral raise is the evening's.
      const pull = (await loadSession(`check_session_${friday}`, today))!;
      expect(pull.exercises.map((entry) => entry.exercise.id), today).toEqual(['ex_barbell_row', 'ex_lat_pulldown', 'ex_biceps_curl', 'ex_pull_up']);
      const evening = (await loadSession(`check_session_${friday}_2`, today))!;
      expect(evening.exercises.map((entry) => entry.exercise.id), today).toEqual(['ex_lateral_raise']);
      // Its last time is the Tuesday two weeks back — never the afternoon, which did not hold it.
      expect(evening.exercises[0]!.lastRecorded?.date, today).toBe(addDays(friday, -10));
      // One exercise-day of each of the day's exercises, whichever workout held it.
      const overview = await loadGymOverview(today);
      expect(overview.days.filter((day) => day.date === friday).map((day) => day.exerciseId).sort(), today).toEqual(
        ['ex_barbell_row', 'ex_biceps_curl', 'ex_lat_pulldown', 'ex_lateral_raise', 'ex_pull_up'],
      );
    }
  });

  it('reaches six milestones and leaves the others open, on every weekday', async () => {
    for (let offset = 0; offset < 7; offset += 1) {
      await deleteDatabase();
      const today = addDays(MADE_FOR, offset);
      await load(today);
      const { milestones } = await loadAchievements(today);
      const reached = milestones.series.flatMap((row) => row.marks.filter((mark) => mark.reachedOn !== null).map((mark) => mark.id));
      expect(reached, today).toEqual(['bench:40', 'bench:60', 'squat:60', 'pullUps:1', 'pullUps:5', 'streak:4']);
      expect(milestones.reached, today).toBe(6);
      // Closest: the squat, 85 kg of the 100 it takes.
      expect(milestones.nextUp?.next?.id, today).toBe('squat:100');
    }
  });

  it('has a bodyweight with a history of ten entries — and every pull-up is loaded as it was with two', async () => {
    await load(MADE_FOR);
    const entries = await listBodyweight();
    expect(entries).toHaveLength(10);
    expect(entries[0]!.kg).toBe(80);
    expect(entries[entries.length - 1]!.kg).toBe(78.8);
    // The weight in force on the three days of pull-ups: 80 kg, then 79,2 kg twice.
    const pullUpDays = [...new Set(checkProfileData(MADE_FOR).gymSets.filter((set) => set.exerciseId === 'ex_pull_up').map((set) => set.date))].sort();
    expect(await Promise.all(pullUpDays.map((day) => bodyweightFor(day)))).toEqual([80, 79.2, 79.2]);
  });

  it('shows a record and the quiet notes in the workout of this week\'s Monday', async () => {
    await load(MADE_FOR);
    const monday = addDays(MADE_FOR, -weekdayIndex(MADE_FOR));
    const records = (await loadAchievements(MADE_FOR)).records;
    expect(records[0]).toMatchObject({ exerciseId: 'ex_triceps_pushdown', date: monday, by: { what: 'reps', reps: 1 } });
  });
});

describe('the golden files', () => {
  it('holds every derived number on the day of the last workout', async () => {
    await load(MADE_FOR);
    expectGolden(`made-${MADE_FOR}-read-${MADE_FOR}`, await derived(MADE_FOR));
  });

  // The same device, read on later days: nothing is logged, a rise fades,
  // one group after another is overdue, and the running week ends short of held.
  for (const later of [1, 7, 14, 22]) {
    const day = addDays(MADE_FOR, later);
    it(`holds every derived number ${later} days later, on ${day}`, async () => {
      await load(day, MADE_FOR);
      expectGolden(`made-${MADE_FOR}-read-${day}`, await derived(day));
    });
  }
});
