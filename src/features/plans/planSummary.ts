import { diffInDays, type DateKey } from '../../core/dates';
import type { Distribution } from '../../core/gym/distribution';
import type { ExerciseRecord, MuscleGroup, TrainingPlanRecord } from '../../core/model';
import type { Translator } from '../../i18n';
import { MUSCLE_LABEL_KEYS } from '../../components/BodyRenderer';
import { distributionOf, listExercises } from '../../storage/services/gymService';
import { listTrainingPlans } from '../../storage/services/trainingPlanService';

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
 * «6 Übungen · zuletzt vor 7 Tagen», or «6 Übungen · noch nie gestartet» —
 * which is a fact of its own and not a long time ago. A plan that holds
 * nothing yet cannot be started, and is told only that.
 */
export function planMetaText(
  plan: Pick<TrainingPlanRecord, 'exercises'>,
  lastStarted: DateKey | undefined,
  today: DateKey,
  t: Translator,
): string {
  const count = planCountText(plan.exercises.length, t);
  if (lastStarted === undefined) return plan.exercises.length === 0 ? count : t('plans.metaNever', { count });
  const days = diffInDays(lastStarted, today);
  const when =
    days <= 0
      ? t('muscle.lastTrained.today')
      : days === 1
        ? t('muscle.lastTrained.yesterday')
        : t('muscle.lastTrained.days', { count: days });
  return t('plans.meta', { count, when });
}

/**
 * The same line where a workout is chosen. A plan nobody has started yet
 * says what it trains: «Push» alone tells somebody on their first day
 * nothing, and dots without names no more.
 */
export function planChoiceText(
  plan: Pick<TrainingPlanRecord, 'exercises'>,
  lastStarted: DateKey | undefined,
  groups: readonly MuscleGroup[],
  today: DateKey,
  t: Translator,
): string {
  if (lastStarted !== undefined || groups.length === 0) return planMetaText(plan, lastStarted, today, t);
  return t('plans.metaGroups', {
    count: planCountText(plan.exercises.length, t),
    groups: groups.map((group) => t(MUSCLE_LABEL_KEYS[group])).join(', '),
  });
}

/** The groups a name calls the legs, however many of them a plan trains. */
const LEGS: readonly MuscleGroup[] = ['quadriceps', 'hamstringsGlutes', 'calves'];

/**
 * What a plan nobody has named could be called: by the one or two things it
 * trains («Brust und Trizeps», «Beine»), «Oberkörper» where there are more
 * and none of them is a leg, and «Mein Plan» for everything else. A name
 * another plan carries gets a number.
 */
export function suggestedPlanName(groups: readonly MuscleGroup[], taken: readonly string[], t: Translator): string {
  const parts = [...new Set(groups.map((group) => t(LEGS.includes(group) ? 'plans.suggest.legs' : MUSCLE_LABEL_KEYS[group])))];
  const [first, second] = parts;
  const name =
    first === undefined
      ? t('plans.suggest.any')
      : second === undefined
        ? first
        : parts.length === 2
          ? t('plans.suggest.two', { first, second })
          : t(groups.some((group) => LEGS.includes(group)) ? 'plans.suggest.any' : 'plans.suggest.upper');
  const names = new Set(taken.map((other) => other.trim().toLowerCase()));
  const numbered = (count: number): string => (count === 1 ? name : `${name} ${count}`);
  let count = 1;
  while (names.has(numbered(count).toLowerCase())) count += 1;
  return numbered(count);
}

/** The suggestion for these exercises, among the plans there are now. */
export async function suggestPlanName(lines: readonly { exerciseId: string }[], t: Translator): Promise<string> {
  const [plans, exercises] = await Promise.all([listTrainingPlans(), listExercises()]);
  const groups = planGroups(
    { exercises: lines.map(({ exerciseId }, order) => ({ exerciseId, name: exerciseId, order })) },
    new Map(exercises.map((exercise) => [exercise.id, exercise])),
  );
  return suggestedPlanName(groups, plans.map((plan) => plan.name), t);
}
