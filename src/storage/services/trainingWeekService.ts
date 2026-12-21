import { today } from '../../core/clock';
import type { DateKey } from '../../core/dates';
import { weekStreak, type WeekStreak } from '../../core/streaks';
import { configSnapshotsRepository, gymSessionsRepository, pausePeriodsRepository, settingsRepository } from '../repositories';

/**
 * The week streak as of `date` (K4, D222): every week since the app was set
 * up against its own target — the one in force on its Monday — with the
 * weeks in a row that are at least held and the full weeks over all time.
 * Its `thisWeek` is what Home's «Diese Woche» states (block 2b): the
 * workouts of the running week against that week's own target.
 *
 * Derived from three stored things on every load: the days with a workout,
 * the config snapshots and the pauses. A workout dated after `date` — a
 * device whose clock was set back — is not part of it.
 */
export async function loadWeekStreak(date: DateKey = today()): Promise<WeekStreak> {
  const [sessions, snapshots, pauses, settings] = await Promise.all([
    gymSessionsRepository.getAll(),
    configSnapshotsRepository.list(),
    pausePeriodsRepository.getAll(),
    settingsRepository.get(),
  ]);
  return weekStreak(
    sessions.map((session) => session.date).concat(Object.keys(settings?.sixPackRatings ?? {})).filter((day) => day <= date),
    snapshots,
    pauses,
    date,
  );
}
