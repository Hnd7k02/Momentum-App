import { today } from '../../core/clock';
import { weekKeyOf, type DateKey } from '../../core/dates';
import { weekProgress, type WeekProgress } from '../../core/gym/weekProgress';
import { gymSessionsRepository, settingsRepository } from '../repositories';

/**
 * The training week as Home states it: the workouts logged in the
 * Monday-to-Sunday week of `date` against the weekly target the user has
 * set, or `null` before a target exists.
 *
 * A count against the target in force **today**, not a judgement of the
 * week: whether a week was held or full, and the target of the week's own
 * Monday (D127, `weekTargetOn`), come with the streak (K4, block 2a).
 * It reads two stored facts and stores nothing.
 */
export async function loadTrainingWeek(date: DateKey = today()): Promise<WeekProgress | null> {
  const [settings, sessions] = await Promise.all([
    settingsRepository.get(),
    gymSessionsRepository.listByWeek(weekKeyOf(date)),
  ]);
  const target = settings?.weeklyTarget ?? null;
  if (target === null) return null;
  return weekProgress(sessions.length, target, weekKeyOf(date));
}
