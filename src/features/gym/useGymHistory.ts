import { useCallback } from 'react';
import type { DateKey } from '../../core/dates';
import { useLoadable } from '../../app/useLoadable';
import { useDataVersion } from '../../app/useDataVersion';
import { useToday } from '../../app/useToday';
import { gymSessionsRepository } from '../../storage/repositories';
import { loadGymOverview, type GymOverview } from '../../storage/services/gymService';

/**
 * The day of the latest workout, up to and including `today`; `null`
 * before the first.
 *
 * The latest **day**, not the session created last: a session can be
 * entered for yesterday after today's (D133), and the sentence built from
 * this names a day. A session dated after today — a device whose clock was
 * set back — is not "the last workout" of anything the screen shows.
 */
export function latestSessionDay(sessions: readonly { date: DateKey }[], today: DateKey): DateKey | null {
  let latest: DateKey | null = null;
  for (const session of sessions) {
    if (session.date > today) continue;
    if (latest === null || session.date > latest) latest = session.date;
  }
  return latest;
}

/**
 * Everything the Gym screens show about training, as of today: the whole
 * history, derived once (`loadGymOverview`).
 *
 * **It does not depend on a range.** A state is today's reading of every
 * session there is (K3); a range chooses only which part of a line and of
 * the work volume a screen shows, and the screen does that itself — so
 * changing the range loads nothing.
 *
 * It loads again when the day turns and after any committed write: a
 * finished workout reaches every screen, and a muscle is overdue on the
 * day it is due.
 *
 * Loading is told apart from "nothing arrived" and from a load that failed:
 * a screen holds its layout while the history is on its way (contract §12),
 * says so when it could not be loaded, and must not keep holding the layout
 * for a failure.
 *
 * With the overview comes one stored fact it cannot hold: the day of the
 * latest workout of all — a workout whose sets carry no value has no day in
 * the history, and "never trained" is true only when there is none
 * (`muscleGap`). Both are read in one load, so the screen never shows the
 * one without the other.
 */
export function useGymOverview(): {
  overview: GymOverview | null;
  /** The day of the most recent workout, `null` before the first. */
  latestSession: DateKey | null;
  loading: boolean;
  failed: boolean;
  reload(): Promise<void>;
} {
  const to = useToday();
  const version = useDataVersion();
  const load = useCallback(async () => {
    const [overview, sessions] = await Promise.all([loadGymOverview(to), gymSessionsRepository.getAll()]);
    return { overview, latestSession: latestSessionDay(sessions, to) };
  }, [to]);
  const { state, reload } = useLoadable(load, [to], [version], 'gym.overview');
  const value = state.status === 'ready' ? state.value : null;
  return {
    overview: value?.overview ?? null,
    latestSession: value?.latestSession ?? null,
    loading: state.status === 'loading',
    failed: state.status === 'failed',
    reload,
  };
}
