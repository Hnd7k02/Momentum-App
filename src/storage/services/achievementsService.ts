import { today } from '../../core/clock';
import type { DateKey } from '../../core/dates';
import { milestonesOf, milestonesReachedOn, type Milestone, type Milestones } from '../../core/gym/milestones';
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
  const trainingDays = sessions.map((session) => session.date).filter((day) => day <= reference);
  const streak = weekStreak(trainingDays, snapshots, pauses, reference);
  const milestones = milestonesOf({
    sets: facts.sets,
    bodyweightGramsOn: facts.bodyweightGramsOn,
    streak,
    trainingDays,
  });
  return { streak, milestones, records: facts.records, names: facts.names };
}

/**
 * The milestones first reached on `date` — what the closing screen of that
 * day's workout names, of each row the highest one — with the names of the
 * exercises they are of.
 */
export async function loadMilestonesReachedOn(
  date: DateKey,
  reference: DateKey = today(),
): Promise<{ reached: Milestone[]; names: Map<string, string> }> {
  const achievements = await loadAchievements(reference, 0);
  return { reached: milestonesReachedOn(achievements.milestones, date), names: achievements.names };
}
