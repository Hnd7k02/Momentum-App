import {emptyV5} from '../model/v5'
import { APP_VERSION } from '../config/app';
import { buildConfigSnapshot } from '../config/snapshot';
import { addDays, startOfWeek, weekKeyOf, type DateKey } from '../dates';
import { catalogueDistribution, catalogueEntry, catalogueRecords } from '../gym/catalogue';
import {
  SCHEMA_VERSION,
  TRAINING_PLAN_KIND,
  TRAINING_PLAN_VERSION,
  type GymSessionRecord,
  type GymSetRecord,
  type TrainingPlanRecord,
} from '../model';
import { BACKUP_FORMAT, BACKUP_FORMAT_VERSION, type BackupData, type BackupFile } from './format';

/**
 * The check profile of the Gym app (WP4 block 2a): **one device, written
 * down, that shows everything the core derives** — the six states, a pause
 * whose days do not count, «uneinheitlich», a trend of two against two, an
 * exercise nobody trains any more, a record, and a streak with held and
 * full weeks, a break, a week of a pause and a target that changed.
 *
 * It is the stored facts of such a device and nothing derived: a backup's
 * data (`BackupData`), the very shape «Backup importieren» takes. The
 * golden files are what the app derives from it
 * (`storage/services/checkProfile.test.ts`), and a preview can load it.
 *
 * **It is written in weeks before `today`**, not in dates: a training
 * stands on a weekday of the week that many weeks back. So the profile
 * shows the same states whichever day it is made for — every stretch below
 * was chosen so that it holds on all seven weekdays:
 *
 * | Group | What it shows | Why |
 * |---|---|---|
 * | Brust | steigt, the strongest | bench press, last trained this week's Monday |
 * | Trizeps | steigt | pushdown, and a fifth of the bench press |
 * | Schultern | fällt | lateral raise, 3 to 9 days ago |
 * | Rücken | hält | row and pulldown — and a machine row not trained for five weeks, which rests (D224; read literally, K3 would let it count) |
 * | Bizeps | steigt, «uneinheitlich» | the curl rises, the pulldown falls: more than ten points apart |
 * | Quadrizeps | überfällig, on its way to red | last trained 22 to 28 days ago, of which 7 were a pause: 15 to 21 count |
 * | Beinbeuger und Gesäss | hält | last trained 8 to 14 days ago, the last days before it is overdue |
 * | Waden | neu | two sessions, and no clear rise |
 * | Rumpf | überfällig, all red | five sessions, the last six weeks ago |
 * | Unterarme | nicht trainiert | never |
 *
 * The weeks (target 3, raised to 4 in the fifth week back, which applies
 * from the week after, D127): the setup week with one workout, which never
 * breaks; an open week, which does; then full, held, full, full, held, the
 * week of the pause, full, held — seven weeks in a row — and the running
 * week with its Monday.
 *
 * Since block 5 it also holds what the screens of blocks 4 and 5 show:
 * three plans, one of them started last Friday; a bodyweight with a history
 * of ten entries; and — in what it already had — milestones reached (the
 * bench press at 60 kg, five pull-ups, a streak of four weeks) and open
 * ones, and a Monday whose workout carries a record and the quiet notes.
 *
 * Since D250 last Friday holds two workouts, the owner's own case: «Pull»
 * in the afternoon, ended, and a free one in the evening with the lateral
 * raise. The day counts once, and its exercise-days are what they were
 * with one workout — no figure the profile shows moved with it.
 *
 * Nothing here is random and nothing reads a clock: the same `today` gives
 * the same rows, byte for byte.
 */

/** A weekday of a week before today's: `[weeks back, 0 = Monday … 6 = Sunday]`. */
type Slot = readonly [weeksBack: number, weekday: number];

/** One set: kilograms as typed, repetitions, and whether it is a warm-up. */
type SetSpec = readonly [kg: number, reps: number, warmUp?: 'warmUp'];

interface ExercisePlan {
  exerciseId: string;
  sessions: readonly (readonly [Slot, readonly SetSpec[]])[];
}

const MON = 0;
const TUE = 1;
const WED = 2;
const THU = 3;
const FRI = 4;
const SAT = 5;
const SUN = 6;

/** Three sets at one weight. */
const at = (kg: number, ...reps: number[]): SetSpec[] => reps.map((count) => [kg, count] as const);

/** The warm-up every bench press begins with: marked, so it never counts (D151). */
const WARM_UP: SetSpec = [40, 10, 'warmUp'];

const PLANS: readonly ExercisePlan[] = [
  {
    // Brust: steigt. Eight sessions, each begun with a warm-up; the seventh
    // has a fourth, lighter set, which the mean of the best three leaves out.
    exerciseId: 'ex_bench_press',
    sessions: [
      [[8, MON], [WARM_UP, ...at(60, 8, 8, 7)]],
      [[7, TUE], [WARM_UP, ...at(60, 8, 8, 8)]],
      [[6, MON], [WARM_UP, ...at(62.5, 8, 7, 7)]],
      [[5, MON], [WARM_UP, ...at(62.5, 8, 8, 7)]],
      [[4, THU], [WARM_UP, ...at(62.5, 8, 8, 8)]],
      [[2, MON], [WARM_UP, ...at(65, 8, 8, 6)]],
      [[1, THU], [WARM_UP, ...at(67.5, 8, 7, 6), [60, 8]]],
      [[0, MON], [WARM_UP, ...at(67.5, 8, 8, 7)]],
    ],
  },
  {
    // Trizeps: steigt, a little.
    exerciseId: 'ex_triceps_pushdown',
    sessions: [
      [[6, MON], at(25, 12, 12, 11)],
      [[5, MON], at(25, 12, 12, 12)],
      [[4, THU], at(25, 13, 12, 12)],
      [[2, MON], at(25, 13, 13, 12)],
      [[1, THU], at(25, 13, 13, 13)],
      [[0, MON], at(25, 14, 13, 13)],
    ],
  },
  {
    // Schultern: fällt. The last two sessions lost more than a repetition a set.
    exerciseId: 'ex_lateral_raise',
    sessions: [
      [[8, WED], at(10, 12, 12, 12)],
      [[7, FRI], at(10, 13, 12, 12)],
      [[6, WED], at(10, 13, 13, 12)],
      [[5, TUE], at(10, 12, 12, 11)],
      [[2, TUE], at(10, 11, 11, 10)],
      [[1, FRI], at(10, 11, 10, 10)],
    ],
  },
  {
    // Rücken: hält.
    exerciseId: 'ex_barbell_row',
    sessions: [
      [[8, WED], at(52.5, 10, 10, 9)],
      [[7, FRI], at(52.5, 10, 10, 10)],
      [[6, WED], at(52.5, 10, 10, 9)],
      [[5, TUE], at(52.5, 10, 10, 10)],
      [[2, TUE], at(52.5, 10, 10, 10)],
      [[1, FRI], at(52.5, 11, 10, 10)],
    ],
  },
  {
    // Four sessions: two against two. It falls, and makes Bizeps uneven.
    exerciseId: 'ex_lat_pulldown',
    sessions: [
      [[6, WED], at(55, 11, 11, 10)],
      [[5, TUE], at(55, 10, 10, 10)],
      [[2, TUE], at(55, 9, 9, 9)],
      [[1, FRI], at(55, 9, 9, 8)],
    ],
  },
  {
    // Not trained for five weeks — and still one of the exercises of Rücken
    // and Bizeps: a trend has no window of time (K3).
    exerciseId: 'ex_seated_row_machine',
    sessions: [
      [[10, THU], at(45, 10, 10, 10)],
      [[9, WED], at(45, 10, 10, 10)],
      [[8, FRI], at(45, 11, 10, 10)],
      [[7, TUE], at(45, 11, 11, 11)],
      [[6, FRI], at(45, 12, 11, 11)],
      [[5, THU], at(45, 12, 12, 11)],
    ],
  },
  {
    // Bizeps: steigt.
    exerciseId: 'ex_biceps_curl',
    sessions: [
      [[8, WED], at(12, 10, 10, 9)],
      [[7, FRI], at(12, 10, 10, 10)],
      [[6, WED], at(12, 10, 10, 10)],
      [[5, TUE], at(12.5, 10, 10, 10)],
      [[2, TUE], at(12.5, 12, 12, 11)],
      [[1, FRI], at(12.5, 12, 12, 12)],
    ],
  },
  {
    // Bodyweight: the load is the weight entry on or before the day. Three
    // sessions — no trend yet.
    exerciseId: 'ex_pull_up',
    sessions: [
      [[5, SAT], at(0, 6, 5, 5)],
      [[2, SAT], at(0, 6, 6, 5)],
      [[1, FRI], at(0, 7, 6, 5)],
    ],
  },
  {
    // Quadrizeps: last trained on the Sunday before the pause.
    exerciseId: 'ex_squat',
    sessions: [
      [[8, FRI], at(80, 6, 6, 5)],
      [[7, TUE], at(80, 6, 6, 6)],
      [[6, FRI], at(82.5, 6, 6, 5)],
      [[5, THU], at(85, 5, 5, 5)],
      [[4, SUN], at(85, 6, 5, 5)],
    ],
  },
  {
    exerciseId: 'ex_leg_extension',
    sessions: [
      [[6, FRI], at(40, 12, 12, 12)],
      [[5, THU], at(40, 12, 12, 11)],
      [[5, SAT], at(40, 13, 12, 12)],
      [[4, SUN], at(42.5, 12, 11, 11)],
    ],
  },
  {
    // Beinbeuger und Gesäss: hält, last trained 8 to 14 days ago.
    exerciseId: 'ex_leg_curl',
    sessions: [
      [[8, FRI], at(35, 12, 12, 11)],
      [[7, TUE], at(35, 12, 12, 12)],
      [[6, FRI], at(35, 12, 12, 12)],
      [[5, SAT], at(35, 12, 12, 12)],
      [[4, SUN], at(35, 12, 12, 12)],
      [[2, SUN], at(35, 12, 12, 12)],
    ],
  },
  {
    // Waden: neu. One repetition more is no rise.
    exerciseId: 'ex_calf_raise',
    sessions: [
      [[1, THU], at(60, 15, 15, 14)],
      [[0, MON], at(60, 15, 15, 15)],
    ],
  },
  {
    // Rumpf: trained, and not for six weeks.
    exerciseId: 'ex_cable_crunch',
    sessions: [
      [[10, THU], at(30, 15, 15, 15)],
      [[9, WED], at(30, 15, 15, 15)],
      [[8, MON], at(30, 16, 15, 15)],
      [[7, TUE], at(30, 16, 16, 15)],
      [[6, MON], at(30, 16, 16, 16)],
    ],
  },
];

/** The week the device was set up in, and the day: a Tuesday. */
const SETUP: Slot = [10, TUE];
/** The target is raised on the Wednesday of the fifth week back, and applies from the fourth. */
const TARGET_CHANGE: Slot = [5, WED];
/** The week of the pause: Monday to Sunday, three weeks back. */
const PAUSE_WEEK = 3;
const FIRST_TARGET = 3;
const SECOND_TARGET = 4;

/**
 * Bodyweights: a history of ten entries (block 5, addendum §4), for the
 * line in the settings. **The weight in force on each day of pull-ups is
 * what it was with two entries** — 80 kg five weeks back, 79,2 kg after —
 * so no bodyweight set is loaded differently and no golden file moves: an
 * entry between two others changes only the days it is the latest for.
 */
const WEIGHTS: readonly (readonly [Slot, number])[] = [
  [SETUP, 80],
  [[9, MON], 80.6],
  [[7, MON], 80.3],
  [[6, MON], 80],
  [[5, SUN], 79.6],
  [[4, THU], 79.2],
  [[3, WED], 79.5],
  [[2, FRI], 79.2],
  [[1, SAT], 78.9],
  [[0, MON], 78.8],
];

/**
 * The plans the device holds (block 4): three, in the order they were made.
 * «Pull» was started last Friday — that day's first workout names it and
 * carries its own snapshot — so the chooser has a plan that says when it
 * was last started.
 */
const PLAN_SPECS: readonly { id: string; name: string; exercises: readonly string[] }[] = [
  { id: 'check_plan_push', name: 'Push', exercises: ['ex_bench_press', 'ex_incline_press', 'ex_lateral_raise', 'ex_triceps_pushdown'] },
  { id: 'check_plan_pull', name: 'Pull', exercises: ['ex_barbell_row', 'ex_lat_pulldown', 'ex_biceps_curl', 'ex_pull_up'] },
  { id: 'check_plan_legs', name: 'Beine', exercises: ['ex_squat', 'ex_leg_extension', 'ex_leg_curl', 'ex_calf_raise'] },
];
/** The workout started from «Pull»: the afternoon's of its day. */
const PLANNED: { slot: Slot; planId: string } = {
  slot: [1, FRI],
  planId: 'check_plan_pull',
};

/**
 * A second workout of the planned day (D250): free, begun in the evening
 * after «Pull» was ended, with the exercises listed here. Each of them is
 * trained that day in this workout alone.
 */
const EVENING: { slot: Slot; exercises: readonly string[] } = {
  slot: [1, FRI],
  exercises: ['ex_lateral_raise'],
};

function dayOf(today: DateKey, [weeksBack, weekday]: Slot): DateKey {
  return addDays(startOfWeek(today), weekday - 7 * weeksBack);
}

/** Noon in UTC of a day: a time that names the day in every zone a test runs in. */
const stamp = (day: DateKey, hour = 12): string => `${day}T${String(hour).padStart(2, '0')}:00:00.000Z`;

/** The stored rows of the check profile, made for `today`. */
export function checkProfileData(today: DateKey): BackupData {
  const setupDay = dayOf(today, SETUP);
  const changeDay = dayOf(today, TARGET_CHANGE);
  const pauseFrom = dayOf(today, [PAUSE_WEEK, MON]);
  const pauseTo = dayOf(today, [PAUSE_WEEK, SUN]);

  const configSnapshots = [
    { id: 'check_config_1', effectiveFrom: setupDay, createdAt: stamp(setupDay, 8), config: buildConfigSnapshot(FIRST_TARGET) },
    { id: 'check_config_2', effectiveFrom: changeDay, createdAt: stamp(changeDay, 8), config: buildConfigSnapshot(SECOND_TARGET) },
  ];
  const snapshotOn = (day: DateKey): string => (day >= changeDay ? 'check_config_2' : 'check_config_1');

  const sessions = new Map<string, GymSessionRecord>();
  const gymSets: GymSetRecord[] = [];
  /** A set's place in its workout: the order the exercises are written down in. */
  const placed = new Map<string, number>();
  const eveningDay = dayOf(today, EVENING.slot);
  /** The workout of a day a set of an exercise stands in, and the hour it was begun. */
  const workoutOf = (date: DateKey, exerciseId: string): { id: string; hour: number } =>
    date === eveningDay && EVENING.exercises.includes(exerciseId)
      ? { id: `check_session_${date}_2`, hour: 19 }
      : { id: `check_session_${date}`, hour: 17 };

  for (const plan of PLANS) {
    const entry = catalogueEntry(plan.exerciseId);
    const shares = catalogueDistribution(plan.exerciseId);
    if (!entry || !shares) throw new Error(`The check profile names an exercise the catalogue does not have: ${plan.exerciseId}`);
    const loadType = entry.loadType ?? 'external';
    for (const [slot, sets] of plan.sessions) {
      const date = dayOf(today, slot);
      if (date > today) throw new Error(`The check profile has a workout after today: ${date}`);
      const workout = workoutOf(date, plan.exerciseId);
      if (!sessions.has(workout.id)) {
        sessions.set(workout.id, {
          id: workout.id,
          date,
          weekKey: weekKeyOf(date),
          performedAt: stamp(date, workout.hour),
          planId: null,
          finishedAt: stamp(date, workout.hour + 1),
          note: null,
          configSnapshotId: snapshotOn(date),
          createdAt: stamp(date, workout.hour),
          updatedAt: stamp(date, workout.hour + 1),
        });
      }
      sets.forEach(([kg, reps, warmUp], index) => {
        const order = placed.get(workout.id) ?? 0;
        placed.set(workout.id, order + 1);
        gymSets.push({
          id: `check_set_${date}_${plan.exerciseId}_${index + 1}`,
          sessionId: workout.id,
          exerciseId: plan.exerciseId,
          date,
          weightGrams: Math.round(kg * 1000),
          reps,
          // The unit it was typed in (K7): the profile trains in kilograms.
          weightUnit: 'kg',
          order,
          // The distribution it was logged under, as a fact on the set (K2).
          shares: shares.map((share) => ({ ...share })),
          loadType,
          ...(warmUp ? { warmUp: true as const } : {}),
          createdAt: stamp(date, workout.hour),
        });
      });
    }
  }

  const byId = <T extends { id: string }>(a: T, b: T): number => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

  // The plans, with each exercise under the name the device stores for it.
  const exercises = catalogueRecords(stamp(setupDay, 8)).sort(byId);
  const nameOf = (exerciseId: string): string => {
    const record = exercises.find((exercise) => exercise.id === exerciseId);
    if (!record) throw new Error(`The check profile plans an exercise the catalogue does not have: ${exerciseId}`);
    return record.name;
  };
  const gymPlans: TrainingPlanRecord[] = PLAN_SPECS.map((plan, index) => ({
    id: plan.id,
    kind: TRAINING_PLAN_KIND,
    version: TRAINING_PLAN_VERSION,
    name: plan.name,
    exercises: plan.exercises.map((exerciseId, order) => ({ exerciseId, name: nameOf(exerciseId), order })),
    createdAt: stamp(setupDay, 9 + index),
    updatedAt: stamp(setupDay, 9 + index),
  }));

  // The one planned workout: it names its plan and owns its structure.
  const plannedSession = sessions.get(`check_session_${dayOf(today, PLANNED.slot)}`);
  const plannedFrom = PLAN_SPECS.find((plan) => plan.id === PLANNED.planId);
  if (!plannedSession || !plannedFrom) throw new Error('The check profile has no workout on the day its plan was started.');
  if (!sessions.has(`check_session_${eveningDay}_2`)) throw new Error('The check profile has no second workout on its evening.');
  plannedSession.planId = plannedFrom.id;
  plannedSession.exercises = plannedFrom.exercises.map((exerciseId, order) => ({
    exerciseId,
    name: nameOf(exerciseId),
    order,
    source: 'plan' as const,
  }));

  // Every other workout is a free one, and says the order of its exercises
  // as the app writes it with the first set (D245): here, as they were logged.
  for (const session of sessions.values()) {
    if (session.exercises !== undefined) continue;
    const logged = gymSets.filter((set) => set.sessionId === session.id).sort((a, b) => a.order - b.order);
    session.exerciseOrder = [...new Set(logged.map((set) => set.exerciseId))];
  }

  return {
    settings: {
      id: 'settings',
      language: 'de',
      firstUseDate: setupDay,
      weeklyTarget: SECOND_TARGET,
      weightUnit: 'kg',
      warmUpMarkUsed: true,
      onboardingCompletedAt: stamp(setupDay, 8),
      createdAt: stamp(setupDay, 8),
      updatedAt: stamp(changeDay, 8),
    },
    configSnapshots,
    // In the order an export writes them, so the file is one an export could be.
    exercises,
    gymPlans: gymPlans.sort(byId),
    gymSessions: [...sessions.values()].sort(byId),
    gymSets: gymSets.sort(byId),
    weightEntries: WEIGHTS.map(([slot, kg]) => {
      const date = dayOf(today, slot);
      return { id: `check_weight_${date}`, date, kg, createdAt: stamp(date, 8), updatedAt: stamp(date, 8) };
    }),
    ...emptyV5(),
    reviews: [],
    pausePeriods: [
      {
        id: 'check_pause_1',
        from: pauseFrom,
        to: pauseTo,
        reason: null,
        createdAt: stamp(addDays(pauseFrom, -2), 8),
        updatedAt: stamp(addDays(pauseFrom, -2), 8),
      },
    ],
  };
}

/** The check profile as the file «Backup importieren» takes. */
export function checkProfileFile(today: DateKey): BackupFile {
  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: stamp(today, 12),
    app: { name: 'Momentum', version: APP_VERSION },
    data: checkProfileData(today),
  };
}
