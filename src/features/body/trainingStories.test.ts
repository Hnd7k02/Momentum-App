import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setClock } from '../../core/clock';
import { addDays, type DateKey } from '../../core/dates';
import { exerciseDayValue, percentChange } from '../../core/gym/performance';
import { directionOf, walkSessions } from '../../core/gym/trend';
import type { MuscleGroup } from '../../core/model';
import { closeDatabase, deleteDatabase } from '../../storage/db';
import { settingsRepository } from '../../storage/repositories';
import { addSet, createSession, finishSession, loadGymOverview, loadWorkoutSummary, recordBodyweight } from '../../storage/services/gymService';
import { switchPauseOn } from '../../storage/services/pauseService';
import { freezeAt, logWorkout, setUpDevice, type SetSpec } from '../../storage/services/fixtures/device';
import { toMuscleSheet } from '../gym/muscleSheet';
import { shownPerformance } from '../gym/muscleState';
import { toBodyVisuals } from './bodyVisuals';
import { BODY_STATE_COLOR } from './tokens';

/**
 * When a muscle is green, when neutral and when red — told as training,
 * from the sets on a device to the colour the body is given.
 *
 * The owner's words: whoever trains and gets better sees green on the
 * body; whoever trains poorly or neglects a muscle sees it turn red; and
 * in between it is neutral. The limits themselves are held in
 * `core/gym/trend.test.ts` and `state.test.ts`; these are the stories they
 * are there for.
 */

/** The colours in plain words: `own` is the body's own, with nothing said. */
type Colour = 'green' | 'neutral' | 'amber' | 'red' | 'own';

const START: DateKey = '2026-03-02';
const BENCH = 'ex_bench_press';
const FLY = 'ex_chest_fly';
const SQUAT = 'ex_squat';
const PULL_UP = 'ex_pull_up';

/** Three equal working sets. */
const three = (exerciseId: string, kg: number, reps: number): SetSpec[] => [0, 1, 2].map(() => [exerciseId, kg, reps] as const);

async function colourOn(day: DateKey, muscle: MuscleGroup = 'chest'): Promise<Colour> {
  const { status } = await loadGymOverview(day);
  const { tint, mix, heat } = toBodyVisuals(shownPerformance(status).muscles).find((entry) => entry.id === muscle)!;
  if (tint === null || mix === 0) return 'own';
  if (tint === BODY_STATE_COLOR.up) return 'green';
  if (tint === BODY_STATE_COLOR.hold) return 'neutral';
  return heat < 0.5 ? 'amber' : 'red';
}

/** The day of the `index`-th workout, twice a week. */
const dayOf = (index: number, from: DateKey = START) => addDays(from, Math.round(index * 3.5));

/** Trains twice a week — or on the days named, counted from `from` — and says the muscle's colour after each workout. */
async function train(
  workouts: readonly (readonly SetSpec[])[],
  muscle: MuscleGroup = 'chest',
  from: DateKey = START,
  days?: readonly number[],
): Promise<Colour[]> {
  const colours: Colour[] = [];
  for (const [index, sets] of workouts.entries()) {
    const day = days === undefined ? dayOf(index, from) : addDays(from, days[index]!);
    await logWorkout(day, sets);
    colours.push(await colourOn(day, muscle));
  }
  return colours;
}

const times = <T>(count: number, value: (index: number) => T): T[] => Array.from({ length: count }, (_, index) => value(index));

beforeEach(async () => {
  await deleteDatabase();
  freezeAt(START);
  await setUpDevice();
});

afterEach(async () => {
  setClock(null);
  await closeDatabase();
});

describe('who gets better sees green', () => {
  it('from the second workout on, and on through every step up in weight', async () => {
    // Eight to twelve repetitions, then 2,5 kg more and back to eight.
    const steps = [8, 9, 10, 11, 12].map((reps) => three(BENCH, 80, reps));
    const heavier = [8, 9, 10, 11, 12].map((reps) => three(BENCH, 82.5, reps));
    expect(await train([...steps, ...heavier, three(BENCH, 85, 8)])).toEqual(['neutral', ...times(10, () => 'green')]);
  });

  it('on the very day of a good workout, and neutral again when it stays the only one', async () => {
    const colours = await train(times(14, (index) => three(BENCH, 80, index === 6 ? 10 : 8)));
    expect(colours[6]).toBe('green');
    expect(colours.slice(0, 6)).toEqual(times(6, () => 'neutral'));
    // It counts for the week after it, and is held against nobody later.
    expect(colours.slice(7)).toEqual(['green', 'green', ...times(5, () => 'neutral')]);
  });

  it('with more weight and fewer repetitions — but not at any price', async () => {
    const before = times(4, () => three(BENCH, 80, 10));
    // Five kilograms more, and most of the repetitions stand.
    expect((await train([...before, three(BENCH, 85, 8)]))[4]).toBe('green');
    await deleteDatabase();
    freezeAt(START);
    await setUpDevice();
    // Five kilograms more, and half of them are gone.
    expect((await train([...before, three(BENCH, 85, 5), three(BENCH, 85, 5)])).slice(-2)).toEqual(['neutral', 'red']);
  });
});

describe('who keeps the level stays neutral', () => {
  it('a set more or less changes nothing', async () => {
    const reps = [8, 7, 8, 7, 7, 8, 6, 8, 8, 7];
    const plateau = reps.map((last): SetSpec[] => [[BENCH, 80, 8], [BENCH, 80, 8], [BENCH, 80, last]]);
    expect(await train(plateau)).toEqual(times(10, () => 'neutral'));
  });
});

describe('who gets weaker sees amber, then red', () => {
  const steady = times(5, () => three(BENCH, 80, 8));

  it('not for one weak workout, but for the second in a row — and a normal one clears it', async () => {
    const colours = await train([...steady, three(BENCH, 80, 7), three(BENCH, 80, 7), three(BENCH, 80, 8)]);
    expect(colours.slice(-3)).toEqual(['neutral', 'amber', 'neutral']);
  });

  it('red where it is a lot', async () => {
    const colours = await train([...steady, three(BENCH, 72.5, 7), three(BENCH, 72.5, 7)]);
    expect(colours.slice(-2)).toEqual(['neutral', 'red']);
  });
});

describe('what is another workout, and no change', () => {
  const sets = (kg: number, ...reps: number[]): SetSpec[] => reps.map((count) => [BENCH, kg, count] as const);

  it('a light week, also when its second evening falls a day later', async () => {
    const days = [...times(5, (week) => [week * 7, week * 7 + 3]).flat(), 35, 39, 42, 45];
    const workouts = days.map((day) => (day === 35 || day === 39 ? sets(67.5, 8, 8, 8) : sets(80, 10, 9, 8)));
    expect(await train(workouts, 'chest', START, days)).toEqual(times(14, () => 'neutral'));
  });

  it('a warm-up nobody marked: lighter or heavier it says nothing', async () => {
    const colours = await train(times(16, (index) => [...sets(index < 9 || index > 12 ? 60 : 50, 10), ...sets(80, 8, 8)]));
    expect(colours).toEqual(times(16, () => 'neutral'));
  });

  it('and one hard set after a ramp speaks for itself: a little more every week, whatever steps lead up to it', async () => {
    const lift = (kg: number, reps: number): SetSpec => ['ex_deadlift', kg, reps];
    const ramp = (week: number): SetSpec[] => [lift(60, 5), lift(100, 5), ...(week < 6 ? [lift(120, 3)] : []), lift(130 + 2.5 * week, 5)];
    const colours = await train(times(12, ramp), 'back', START, times(12, (week) => week * 7));
    expect(colours).toEqual(['neutral', 'neutral', ...times(10, () => 'green')]);
  });

  it('one heavy set and two lighter ones after it: a repetition more or less with the day', async () => {
    const reps = [5, 6, 5, 4, 5, 5, 6, 5, 4, 5, 6, 5, 5, 4, 5, 6];
    const evening = (kg: number, top: number): SetSpec[] => [...sets(kg, top), ...sets(75, 10, 10)];
    expect(await train(reps.map((top) => evening(100, top)))).toEqual(times(16, () => 'neutral'));
    // Less on the bar for a whole week is weaker, although the light sets stay what they were.
    const lighter = await train(times(3, () => evening(95, 5)), 'chest', dayOf(16));
    expect(lighter).toEqual(['neutral', 'neutral', 'red']);
  });

  it('a heavy evening among evenings of ten', async () => {
    const colours = await train(times(16, (index) => (index % 4 === 3 ? sets(92.5, 4, 4, 4) : sets(75, 10, 10, 9))));
    expect(colours).toEqual(times(16, () => 'neutral'));
  });

  it('twelves after eights: they begin level, and turn green as they get better', async () => {
    const eights = times(10, () => sets(80, 8, 8, 8));
    const twelves = [sets(67.5, 12, 11, 10), sets(67.5, 12, 12, 11), sets(67.5, 12, 12, 12), ...times(3, (index) => sets(70, 12, 11 + Math.min(index, 1), 10 + index)), sets(72.5, 12, 11, 11), sets(72.5, 12, 12, 12)];
    const colours = (await train([...eights, ...twelves])).slice(10);
    expect(colours.filter((colour) => colour === 'amber' || colour === 'red')).toEqual([]);
    expect(colours.slice(-2)).toEqual(['green', 'green']);
  });

  it('a plank as long as it goes, a few seconds more or less', async () => {
    const evenings = [[70, 55, 45], [66, 58, 44], [72, 52, 47], [68, 55, 42], [74, 57, 46], [65, 54, 45], [69, 53, 41], [71, 58, 48], [66, 51, 44], [64, 54, 43]];
    const colours: Colour[] = [];
    for (const [index, seconds] of evenings.entries()) {
      const day = dayOf(index);
      freezeAt(day);
      const session = await createSession(day, day);
      for (const held of seconds) await addSet({ sessionId: session.id, exerciseId: 'ex_plank', reps: 0, weightGrams: 0, seconds: held }, day);
      await finishSession(session.id, day);
      colours.push(await colourOn(day, 'core'));
    }
    expect(colours).toEqual(times(10, () => 'neutral'));
  });
});

describe('the closing screen and the body agree on an evening', () => {
  /** What «Heute gegen letztes Mal» says of the one exercise, and the muscle's colour the same evening. */
  async function evening(index: number, sets: readonly SetSpec[], muscle: MuscleGroup = 'chest') {
    const session = await logWorkout(dayOf(index), sets);
    const summary = (await loadWorkoutSummary(session.id, dayOf(index)))!;
    return [summary.exercises[0]!.says!.kind, await colourOn(dayOf(index), muscle)];
  }

  it('better is green, a set left out is neither better nor worse, and three again are no progress', async () => {
    const steady: SetSpec[] = [[BENCH, 80, 9], [BENCH, 80, 8], [BENCH, 80, 7]];
    await train(times(6, () => steady));
    expect(await evening(6, steady.slice(0, 1))).toEqual(['same', 'neutral']);
    expect(await evening(7, steady)).toEqual(['same', 'neutral']);
    expect(await evening(8, three(BENCH, 80, 9))).toEqual(['better', 'green']);
  });

  it('the same pull-ups are the same, however much lighter the user got', async () => {
    const pullUps: SetSpec[] = [[PULL_UP, 0, 8], [PULL_UP, 0, 7], [PULL_UP, 0, 6]];
    for (let index = 0; index < 8; index += 1) {
      freezeAt(dayOf(index));
      await recordBodyweight(85 - index * 0.6, dayOf(index), dayOf(index));
      if (index < 3) await logWorkout(dayOf(index), pullUps);
      else expect(await evening(index, pullUps, 'back')).toEqual(['same', 'neutral']);
    }
  });
});

describe('who neglects a muscle sees it turn red', () => {
  /** The chest got better, and then only the legs were trained. */
  async function onlyLegsSince(last: DateKey): Promise<void> {
    for (const days of [4, 11, 18, 25, 32, 39]) await logWorkout(addDays(last, days), three(SQUAT, 100, 5));
  }

  it('green for ten days, back to neutral by day 14, then amber, and red for as long as it lasts', async () => {
    const workouts = times(6, (index) => three(BENCH, 80, 5 + index));
    expect((await train(workouts))[5]).toBe('green');
    const last = dayOf(5);
    await onlyLegsSince(last);
    const after = (days: number) => colourOn(addDays(last, days));
    expect([await after(1), await after(10), await after(13)]).toEqual(['green', 'green', 'green']);
    expect(await after(14)).toBe('neutral');
    expect([await after(15), await after(20)]).toEqual(['amber', 'amber']);
    expect([await after(22), await after(28), await after(200)]).toEqual(['red', 'red', 'red']);
    // The legs were trained all the while.
    expect(await colourOn(addDays(last, 39), 'quadriceps')).toBe('neutral');
  });

  it('and one workout clears it', async () => {
    await train(times(6, () => three(BENCH, 80, 8)));
    const back = addDays(dayOf(5), 40);
    expect(await colourOn(back)).toBe('red');
    await logWorkout(back, three(BENCH, 80, 8));
    expect(await colourOn(back)).toBe('neutral');
  });

  it('nothing is held against who only tried it', async () => {
    await logWorkout(START, three('ex_cable_crunch', 20, 12));
    expect(await colourOn(START, 'core')).toBe('neutral');
    expect(await colourOn(addDays(START, 14), 'core')).toBe('neutral');
    // No red: the body's own colour, as for a muscle never trained.
    expect(await colourOn(addDays(START, 15), 'core')).toBe('own');
    expect(await colourOn(addDays(START, 100), 'core')).toBe('own');
  });

  it('pull-ups nobody typed a bodyweight for are training of the back, and its sheet says what is missing', async () => {
    const said = async (day: DateKey) => {
      const overview = await loadGymOverview(day);
      const shown = shownPerformance(overview.status);
      const { state, bodyweightMissing, lastTrained } = toMuscleSheet({ muscle: 'back', overview, shown, from: addDays(day, -27), to: day });
      return { state, bodyweightMissing, lastTrained };
    };
    const pullUps: SetSpec[] = [[PULL_UP, 0, 8], [PULL_UP, 0, 7], [PULL_UP, 0, 6]];
    await train(times(6, () => three('ex_lat_pulldown', 60, 10)), 'back');
    const from = addDays(dayOf(5), 4);
    const colours = await train(times(8, () => pullUps), 'back', from);
    expect(colours.filter((colour) => colour === 'amber' || colour === 'red')).toEqual([]);
    // The figure of the pulldowns stands until they rest; then nothing is left to compare.
    expect(await said(from)).toEqual({ state: 'holding', bodyweightMissing: false, lastTrained: from });
    expect(await said(dayOf(7, from))).toEqual({ state: 'new', bodyweightMissing: true, lastTrained: dayOf(7, from) });
    // With a bodyweight they are sets like any other.
    freezeAt(addDays(from, 28));
    await recordBodyweight(80, addDays(from, 28), addDays(from, 28));
    await logWorkout(addDays(from, 28), pullUps);
    expect((await said(addDays(from, 28))).bodyweightMissing).toBe(false);
  });

  it('a Sixpack-Workout is training of the core', async () => {
    await train(times(5, () => three('ex_cable_crunch', 20, 12)), 'core');
    const day = addDays(dayOf(4), 30);
    expect(await colourOn(day, 'core')).toBe('red');
    freezeAt(day);
    await settingsRepository.rateSixPack(day, 7);
    expect(await colourOn(day, 'core')).toBe('neutral');
    expect(await colourOn(addDays(day, 1), 'core')).toBe('neutral');
  });

  it('a pause holds every colour where it was', async () => {
    await train(times(6, (index) => three(BENCH, 80, 5 + index)));
    const last = dayOf(5);
    freezeAt(addDays(last, 3));
    await switchPauseOn('today', addDays(last, 3));
    expect(await colourOn(addDays(last, 60))).toBe('green');
  });
});

describe('who comes back after weeks begins anew', () => {
  it('weaker is no fall, and the way back is green', async () => {
    await train(times(6, () => three(BENCH, 80, 9)));
    const back = addDays(dayOf(5), 35);
    const rebuild = [72.5, 75, 77.5, 80].map((kg) => three(BENCH, kg, 8));
    expect(await train(rebuild, 'chest', back)).toEqual(['neutral', 'green', 'green', 'green']);
  });
});

describe('training freely never freezes a colour', () => {
  /** The chest after `sets` sets of the cable fly. */
  const after = (sets: number, reps: number): SetSpec[] => [
    ...times(sets, (): SetSpec => [FLY, 15, 12]),
    ...three(BENCH, 80, reps),
  ];

  it('a new order: first a neutral time, and green from the second workout that is better', async () => {
    await train(times(8, () => after(0, 8)));
    // The bench press now comes after the fly, and starts a repetition lower.
    const next = await train([after(3, 7), after(3, 8), after(3, 9)], 'chest', dayOf(8));
    expect(next).toEqual(['neutral', 'green', 'green']);
  });

  it('now this order, now that: what gets better everywhere is green', async () => {
    const order = [0, 3, 4, 0, 6, 3, 0, 6];
    const colours = await train(order.map((sets, index) => after(sets, 6 + index - (sets > 0 ? 1 : 0))));
    expect(colours.slice(3)).toEqual(times(5, () => 'green'));
  });

  it('a superset counts like any other', async () => {
    const superset = (reps: number): SetSpec[] => times(3, () => [[BENCH, 80, reps], [FLY, 15, 12]] as SetSpec[]).flat();
    expect(await train([7, 8, 9, 10].map(superset))).toEqual(['neutral', 'green', 'green', 'green']);
  });

  it('a workout entered a day later counts like any other', async () => {
    const colours: Colour[] = [];
    for (const [index, reps] of [7, 8, 9, 10].entries()) {
      const day = dayOf(index);
      const typedOn = addDays(day, 1);
      freezeAt(typedOn);
      const session = await createSession(day, typedOn);
      for (const [exerciseId, kg, count] of three(BENCH, 80, reps)) {
        await addSet({ sessionId: session.id, exerciseId, reps: count, weightGrams: kg * 1000 }, typedOn);
      }
      await finishSession(session.id, typedOn);
      colours.push(await colourOn(typedOn));
    }
    expect(colours).toEqual(['neutral', 'green', 'green', 'green']);
  });
});

describe('over many lives, with good and bad days', () => {
  /** Numbers that look like chance and are the same on every run. */
  function chance(seed: number): () => number {
    let state = seed * 7919 + 1;
    const next = () => (state = (state * 48271) % 2147483647) / 2147483647;
    for (let index = 0; index < 5; index += 1) next();
    // The form of a day: most of them near nought, a few far from it.
    return () => Math.sqrt(-2 * Math.log(next())) * Math.cos(2 * Math.PI * next());
  }

  /**
   * Forty people train an exercise twice a week for half a year: three sets
   * of 8 to 12, repetitions first and then 2,5 kg more. Their strength moves
   * by `perWeek`, the form of a day by one and a half percent either way,
   * and `load` is what a plan makes of a week. Which share of the evenings
   * from the seventh week on is green, neutral and red, in percent.
   */
  function lives(perWeek: number, load: (week: number) => number = () => 1) {
    const said = { rising: 0, holding: 0, falling: 0 };
    for (let person = 1; person <= 40; person += 1) {
      const form = chance(person);
      let kg = 80;
      const sessions = times(52, (index) => {
        const week = Math.floor(index / 2);
        const strength = 108 * (1 + perWeek) ** (index / 2) * (1 + 0.015 * form());
        const grams = kg * load(week) * 1000;
        const reps = times(3, (set) => Math.max(1, Math.min(12, Math.floor(30 * ((strength * 1000 * (1 - 0.02 * set)) / grams - 1)))));
        if (load(week) === 1 && reps.every((count) => count === 12)) kg += 2.5;
        const sets = reps.map((count, order) => ({ id: String(order), order, reps: load(week) === 1 ? count : 8, weightGrams: grams }));
        return { date: dayOf(index), ...exerciseDayValue(sets, { repsDivisor: 30, topSets: 3 })! };
      });
      for (const { stated } of walkSessions(sessions, () => 'all').slice(12)) said[directionOf(percentChange(stated.ratio))!] += 1;
    }
    const all = said.rising + said.holding + said.falling;
    return { green: (100 * said.rising) / all, red: (100 * said.falling) / all };
  }

  it('who gets stronger is green on four evenings of five, and never red', () => {
    const { green, red } = lives(0.008);
    expect(green).toBeGreaterThan(78);
    expect(red).toBeLessThan(0.5);
  });

  it('who stays level is neutral on more than four of five, and as good as never red', () => {
    const { green, red } = lives(0);
    expect(green).toBeLessThan(18);
    expect(red).toBeLessThan(1);
  });

  it('who loses a percent a week is red again and again, and hardly ever green', () => {
    const { green, red } = lives(-0.01);
    expect(green).toBeLessThan(3);
    expect(red).toBeGreaterThan(35);
  });

  it('a light week every fifth week makes as good as nobody red, and leaves what was gained green', () => {
    const { green, red } = lives(0.005, (week) => (week % 5 === 4 ? 0.85 : 1));
    expect(green).toBeGreaterThan(45);
    expect(red).toBeLessThan(1.5);
  });
});
