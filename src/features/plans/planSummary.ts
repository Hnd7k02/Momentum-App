import { diffInDays, type DateKey } from '../../core/dates';
import type { Distribution } from '../../core/gym/distribution';
import type { ExerciseRecord, MuscleGroup, TrainingPlanRecord } from '../../core/model';
import type { Translator } from '../../i18n';
import { distributionOf } from '../../storage/services/gymService';

/**
 * What a plan's card says about it (WP4 block 4, mockups 02 and 03): how
 * many exercises it holds, when it was last started, and the groups it
 * trains. Read from the plan, the exercises and the sessions each time;
 * nothing of it is stored.
 */

/** The group an exercise trains most: its largest share, the first of equals. */
export function mainGroupOf(shares: Distribution): MuscleGroup | null {
  let best: { muscle: MuscleGroup; share: number } | null = null;
  for (const share of shares) if (!best || share.share > best.share) best = share;
  return best?.muscle ?? null;
}

/** The distribution of an exercise, `[]` for one that cannot be resolved. */
export function sharesOf(exercise: ExerciseRecord | undefined, exerciseId: string): Distribution {
  try {
    return distributionOf(exercise, exerciseId);
  } catch {
    return [];
  }
}

/**
 * The groups a plan trains: the main group of each exercise, each once, in
 * the order the plan first reaches it — «Push A» is chest, shoulders,
 * triceps because that is the order it is trained in.
 */
export function planGroups(
  plan: Pick<TrainingPlanRecord, 'exercises'>,
  exercises: ReadonlyMap<string, ExerciseRecord>,
): MuscleGroup[] {
  const groups: MuscleGroup[] = [];
  for (const line of [...plan.exercises].sort((a, b) => a.order - b.order)) {
    const main = mainGroupOf(sharesOf(exercises.get(line.exerciseId), line.exerciseId));
    if (main !== null && !groups.includes(main)) groups.push(main);
  }
  return groups;
}

/** «6 Übungen», «1 Übung», «Noch keine Übung». */
export function planCountText(count: number, t: Translator): string {
  if (count === 0) return t('plans.countNone');
  return count === 1 ? t('plans.countOne') : t('plans.count', { count });
}

/**
 * «6 Übungen · zuletzt vor 7 Tagen» — and only the count for a plan nobody
 * has started: never started is no data, not a long time ago.
 */
export function planMetaText(
  plan: Pick<TrainingPlanRecord, 'exercises'>,
  lastStarted: DateKey | undefined,
  today: DateKey,
  t: Translator,
): string {
  const count = planCountText(plan.exercises.length, t);
  if (lastStarted === undefined) return count;
  const days = diffInDays(lastStarted, today);
  const when =
    days <= 0
      ? t('muscle.lastTrained.today')
      : days === 1
        ? t('muscle.lastTrained.yesterday')
        : t('muscle.lastTrained.days', { count: days });
  return t('plans.meta', { count, when });
}
