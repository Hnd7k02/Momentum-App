import { GYM_DURATION } from '../config/constants';
import { toDateKey, type DateKey } from '../dates';

/**
 * How long a workout took (D238, D241): the time between its sets, as the
 * closing screen says it.
 *
 * A workout has no clock of its own — `finishedAt` is read by nothing
 * derived (D129) — so its length is read from when its sets were saved.
 * From the first to the last is right for a workout done in one go, and
 * wrong the moment a set arrives later: one added two days afterwards
 * through «Letzte 7 Tage» would make an hour of training fifty.
 *
 * So the sets are read as **sittings**: two sets saved more than an hour
 * apart do not belong to the same one. A workout's length is the sum of
 * its sittings, and only a sitting that **began on the workout's own day**
 * is one — a set typed in on a later day was not trained then, while a
 * workout left open over midnight began on its day and counts whole.
 *
 * No answer is `null`, never zero: a workout with one set, one whose sets
 * were all written down on another day, one whose sittings each hold a
 * single set. The screen prints a dash for it.
 *
 * Pure, derived on every load and stored nowhere. It enters no state, no
 * streak and no record: it is a figure on one screen.
 */
export function workoutMinutes(savedAt: readonly string[], day: DateKey): number | null {
  const stamps = savedAt
    .map((iso) => new Date(iso).getTime())
    .filter((at) => !Number.isNaN(at))
    .sort((a, b) => a - b);
  const gap = GYM_DURATION.SITTING_GAP_MINUTES * 60_000;

  let total = 0;
  let counted = false;
  let start: number | null = null;
  let previous: number | null = null;
  const close = () => {
    if (start === null || previous === null || previous === start) return;
    if (toDateKey(new Date(start)) !== day) return;
    total += previous - start;
    counted = true;
  };
  for (const at of stamps) {
    if (previous !== null && at - previous > gap) {
      close();
      start = at;
    }
    if (start === null) start = at;
    previous = at;
  }
  close();

  return counted ? Math.max(1, Math.round(total / 60_000)) : null;
}
