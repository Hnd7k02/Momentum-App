import { today } from '../../core/clock';
import { weekKeyOf, type DateKey } from '../../core/dates';
import { weekProgress, type WeekProgress } from '../../core/gym/weekProgress';
import { weekStreak, type WeekStreak } from '../../core/streaks';
import {
  configSnapshotsRepository,
  gymSessionsRepository,
  pausePeriodsRepository,
  settingsRepository,
} from '../repositories';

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

/**
 * The week streak as of `date` (K4, D222): every week since the app was set
 * up against its own target — the one in force on its Monday — with the
 * weeks in a row that are at least held and the full weeks over all time.
 *
 * Derived from three stored things on every load: the days with a workout,
 * the config snapshots and the pauses. A workout dated after `date` — a
 * device whose clock was set back — is not part of it.
 */
export async function loadWeekStreak(date: DateKey = today()): Promise<WeekStreak> {
  const [sessions, snapshots, pauses] = await Promise.all([
    gymSessionsRepository.getAll(),
    configSnapshotsRepository.list(),
    pausePeriodsRepository.getAll(),
  ]);
  return weekStreak(
    sessions.map((session) => session.date).filter((day) => day <= date),
    snapshots,
    pauses,
    date,
  );
}
