import { today } from '../../core/clock';
import type { DateKey } from '../../core/dates';
import { milestonesOf, milestonesReachedThrough, type Milestone, type Milestones } from '../../core/gym/milestones';
import type { ConfigSnapshotRecord, GymSessionRecord, GymSetRecord, PausePeriodRecord } from '../../core/model';
import { weekStreak, type WeekStreak } from '../../core/streaks';
import { configSnapshotsRepository, gymSessionsRepository, pausePeriodsRepository } from '../repositories';
import { loadAchievementFacts, type RecordDay } from './gymService';

/**
 * What «Erfolge» shows (block 5, K4, K5, contract §15): the streak with its
 * weeks, the milestones, and the latest records.
 *
 * **Every part of it is derived when it is read, and none is stored.** The
 * streak is `core/streaks` over the days with a workout, each week against
 * its own target; the milestones are `core/gym/milestones` over the sets,
 * the weight entries and that streak; the records are the days on which an
 * exercise's best set beat everything before it. Delete a set and the next
 * load gives another answer — there is nothing to recalculate, and no
 * store to disagree with the sets.
 */
export interface Achievements {
  streak: WeekStreak;
  milestones: Milestones;
  /** The latest days on which an exercise's record fell, newest first. */
  records: RecordDay[];
  /** Names for whatever the screen labels, by exercise id. */
  names: Map<string, string>;
}

export async function loadAchievements(reference: DateKey = today(), recordLimit = 3): Promise<Achievements> {
  const [facts, sessions, snapshots, pauses] = await Promise.all([
    loadAchievementFacts(reference, recordLimit),
    gymSessionsRepository.getAll(),
    configSnapshotsRepository.list(),
    pausePeriodsRepository.getAll(),
  ]);
  const { streak, milestones } = streakAndMilestones(facts, sessions, snapshots, pauses, reference);
  return { streak, milestones, records: facts.records, names: facts.names };
}

/**
 * The streak and the milestones over these workouts and these sets. A day
 * with a workout is a training day, and counts once however many it holds
 * (D250): the streak counts days (`core/streaks`).
 */
function streakAndMilestones(
  facts: { sets: readonly GymSetRecord[]; bodyweightGramsOn(date: DateKey): number | null },
  sessions: readonly GymSessionRecord[],
  snapshots: readonly ConfigSnapshotRecord[],
  pauses: readonly PausePeriodRecord[],
  reference: DateKey,
): { streak: WeekStreak; milestones: Milestones } {
  const trainingDays = sessions.map((session) => session.date).filter((day) => day <= reference);
  const streak = weekStreak(trainingDays, snapshots, pauses, reference);
  const milestones = milestonesOf({
    sets: facts.sets,
    bodyweightGramsOn: facts.bodyweightGramsOn,
    streak,
    trainingDays,
  });
  return { streak, milestones };
}

/**
 * The milestones a workout reached — what its closing screen names, of
 * each row the highest one — with the names of the exercises they are of.
 *
 * **Reached through this workout and not without it** (D240, D250): the
 * marks as of the end of its own day, read once with every set and every
 * workout there is up to then and once with this workout's left out; a
 * mark open without it and reached with it is this workout's. So a mark
 * that another workout of the same day reached as well — before it or
 * after it — is named by neither closing, and a week's mark is named only
 * where the day would not be a training day without this workout. What
 * later days reached is theirs: the closing of a workout read again a day
 * later names what it named on its day. Derived when it is asked for, and
 * stored nowhere. A workout that is not stored reached nothing.
 */
export async function loadMilestonesReachedBy(
  sessionId: string,
  reference: DateKey = today(),
): Promise<{ reached: Milestone[]; names: Map<string, string> }> {
  const [facts, sessions, snapshots, pauses] = await Promise.all([
    loadAchievementFacts(reference, 0),
    gymSessionsRepository.getAll(),
    configSnapshotsRepository.list(),
    pausePeriodsRepository.getAll(),
  ]);
  const workout = sessions.find((session) => session.id === sessionId);
  if (!workout) return { reached: [], names: facts.names };
  // As of the end of the workout's own day: a workout is never ahead of today.
  const day = workout.date < reference ? workout.date : reference;
  /** The milestones as of `day`, of the workouts `kept` lets in. */
  const asOfDay = (kept: (id: string) => boolean) =>
    streakAndMilestones(
      {
        sets: facts.sets.filter((set) => set.date <= day && kept(set.sessionId)),
        bodyweightGramsOn: facts.bodyweightGramsOn,
      },
      sessions.filter((session) => kept(session.id)),
      snapshots,
      pauses,
      day,
    ).milestones;
  return {
    reached: milestonesReachedThrough(
      asOfDay((id) => id !== sessionId),
      asOfDay(() => true),
    ),
    names: facts.names,
  };
}
