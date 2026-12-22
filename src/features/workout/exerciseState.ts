import type { SessionExercise } from '../../storage/services/gymService';
import { FIRST_TIME_SETS, workingSets } from './nextSet';

/**
 * Where each exercise of the workout stands, and what follows from it.
 *
 * **One answer for the whole page**: the lists «Als Nächstes» and
 * «Erledigt», the count and the marks at the head and the button at the
 * foot all read `standingOf`, so they can never disagree. It is derived
 * from the sets on every load, like everything else; the exercise on the
 * stage and whether its row is open are the screen's.
 */
export type Standing = 'untouched' | 'begun' | 'done';

type Entry = Pick<SessionExercise, 'sets' | 'lastRecorded'> & { exercise: Pick<SessionExercise['exercise'], 'id'> };

/**
 * Untouched without a set; done with as many working sets as last time.
 * An exercise without a last time has its row open for `FIRST_TIME_SETS`
 * while it is on the stage — and once the user has moved on, one set is
 * enough: nothing says that he wanted more. A set more than that, asked
 * for with «Satz», makes a done exercise no less done.
 */
export function standingOf(entry: Pick<Entry, 'sets' | 'lastRecorded'>, onStage: boolean): Standing {
  if (entry.sets.length === 0) return 'untouched';
  const needed = entry.lastRecorded?.sets.length || (onStage ? FIRST_TIME_SETS : 1);
  return workingSets(entry.sets) >= needed ? 'done' : 'begun';
}

export interface Outline<E extends Entry> {
  /** The other exercises that still have sets to come, in the workout's order: «Als Nächstes». */
  open: E[];
  /** The other exercises that have all of theirs: «Erledigt». */
  done: E[];
  /** Every exercise's standing, in the workout's order. */
  standings: Standing[];
  /** How many are done, the one on the stage included. */
  doneCount: number;
  /** Where «Weiter» leads: the next exercise without a set after the one on the stage, else the first before it. */
  next: E | null;
}

export function outlineOf<E extends Entry>(exercises: readonly E[], stageId: string | null): Outline<E> {
  const standings = exercises.map((entry) => standingOf(entry, entry.exercise.id === stageId));
  const others = exercises.map((entry, at) => ({ entry, at, standing: standings[at]! })).filter(({ entry }) => entry.exercise.id !== stageId);
  const stageAt = exercises.findIndex((entry) => entry.exercise.id === stageId);
  const waiting = others.filter(({ standing }) => standing === 'untouched');
  return {
    open: others.filter(({ standing }) => standing !== 'done').map(({ entry }) => entry),
    done: others.filter(({ standing }) => standing === 'done').map(({ entry }) => entry),
    standings,
    doneCount: standings.filter((standing) => standing === 'done').length,
    next: (waiting.find(({ at }) => at > stageAt) ?? waiting[0])?.entry ?? null,
  };
}

/**
 * What the button at the foot does:
 *
 * - `first` — nothing is in the workout yet: adding an exercise is all there is to do.
 * - `add` — the exercise on the stage has no set yet: its row is what comes next, and the bar offers another exercise.
 * - `next` — «Weiter: Latzug».
 * - `end` — every exercise of a planned workout has a set.
 * - `addOrEnd` — the same in a free one, which has no list that could be through.
 */
export type BarStep = 'first' | 'add' | 'next' | 'end' | 'addOrEnd';

export function barStep(outline: Pick<Outline<Entry>, 'next'>, stage: Pick<Entry, 'sets'> | null, free: boolean): BarStep {
  if (stage === null) return 'first';
  if (stage.sets.length === 0) return 'add';
  if (outline.next !== null) return 'next';
  return free ? 'addOrEnd' : 'end';
}

/**
 * The workout's order after «Als Nächstes» was sorted: its rows take each
 * other's places, and the exercise on the stage and the finished ones keep
 * theirs.
 */
export function reordered(all: readonly string[], rows: readonly string[]): string[] {
  const own = new Set(rows);
  const queue = [...rows];
  return all.map((id) => (own.has(id) ? queue.shift()! : id));
}

/** A list with one more item directly after another — at its end where that one is not in it. */
export function insertedAfter<T>(list: readonly T[], item: T, isBefore: (item: T) => boolean): T[] {
  const at = list.findIndex(isBefore);
  const next = [...list];
  next.splice(at === -1 ? next.length : at + 1, 0, item);
  return next;
}
