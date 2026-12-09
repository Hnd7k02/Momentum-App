import { MUSCLE_SHARE_THRESHOLD } from '../config/constants';
import { MUSCLE_GROUPS, type MuscleGroup, type MuscleShare } from '../model';

/**
 * How much of one exercise each muscle group is worth (K2, D220).
 *
 * **An exercise is worth 100, however many groups it names.** Every
 * exercise carries a fixed distribution — whole percents that add up to
 * 100 — and every set stores the one it was logged under as a fact. Until
 * WP4 the shares followed from roles (70 % to the primaries, 30 % to the
 * rest, D92); now they are written down per exercise, as curated estimates
 * (`catalogue.ts`), and derived by one rule for an exercise the user made.
 *
 * ## Belonging
 *
 * An exercise **belongs to** a group from a share of 20 (question 17). One
 * rule, for everything that asks: the state and the trend of the group,
 * whether and when it was trained, the exercises listed in its detail and
 * its work volume. A smaller share is shown in the distribution bar of the
 * exercise and counts for nothing — a row with forearms at 10 does not
 * train the forearms.
 */

/** A distribution: each group once, whole shares of 1 to 100, adding up to 100. */
export type Distribution = readonly MuscleShare[];

const KNOWN: readonly string[] = MUSCLE_GROUPS;

/**
 * Whether a value is a distribution: a list with at least one entry, each a
 * known group named once with a whole share from 1 to 100, and the shares
 * adding up to 100. What a stored set and a file must satisfy.
 */
export function isDistribution(value: unknown): value is MuscleShare[] {
  if (!Array.isArray(value) || value.length === 0) return false;
  const seen = new Set<string>();
  let total = 0;
  for (const entry of value) {
    if (typeof entry !== 'object' || entry === null) return false;
    const { muscle, share } = entry as { muscle?: unknown; share?: unknown };
    if (typeof muscle !== 'string' || !KNOWN.includes(muscle) || seen.has(muscle)) return false;
    if (typeof share !== 'number' || !Number.isInteger(share) || share < 1 || share > 100) return false;
    seen.add(muscle);
    total += share;
  }
  return total === 100;
}

/** A group's share of an exercise, 0 where the distribution does not name it. */
export function shareOf(distribution: Distribution, muscle: MuscleGroup): number {
  for (const entry of distribution) if (entry.muscle === muscle) return entry.share;
  return 0;
}

/** Whether a share is enough to belong (question 17): 20 or more. */
export function sharesEnough(share: number): boolean {
  return share >= MUSCLE_SHARE_THRESHOLD;
}

/** Whether an exercise with this distribution belongs to the group. */
export function belongsTo(distribution: Distribution, muscle: MuscleGroup): boolean {
  return sharesEnough(shareOf(distribution, muscle));
}

/** The groups an exercise belongs to, in the distribution's own order. */
export function groupsOf(distribution: Distribution): MuscleGroup[] {
  return distribution.filter((entry) => sharesEnough(entry.share)).map((entry) => entry.muscle);
}

/** The sum of a distribution's shares — 100 for every valid one. */
export function totalShare(distribution: Distribution): number {
  return distribution.reduce((sum, entry) => sum + entry.share, 0);
}

/**
 * The distribution of an exercise the user made (O4, D220): they choose one
 * primary group and up to two more, and nobody types a percentage.
 *
 * ```
 *   one group       100
 *   two groups      70 / 30
 *   three groups    60 / 20 / 20
 * ```
 *
 * With 60/20/20 every chosen group belongs: the proposal 60/25/15 would
 * have let the second secondary count for nothing, which is not what
 * choosing it says.
 *
 * `null` for a choice the rule has no answer for — no primary, a primary
 * named twice among the others, or more than two others. The services
 * refuse such a choice (`gymService.createExercise`), so no stored exercise
 * of the user's is without a distribution.
 */
/** How many groups an exercise of the user's own names at most: one primary and two more (O4). */
export const CUSTOM_GROUPS_MAX = 3;

export function customDistribution(
  primary: MuscleGroup,
  secondaries: readonly MuscleGroup[] = [],
): MuscleShare[] | null {
  const others = [...new Set(secondaries)];
  if (others.length !== secondaries.length || others.includes(primary) || others.length > CUSTOM_GROUPS_MAX - 1) return null;
  if (others.length === 0) return [{ muscle: primary, share: 100 }];
  if (others.length === 1) {
    return [
      { muscle: primary, share: 70 },
      { muscle: others[0]!, share: 30 },
    ];
  }
  return [
    { muscle: primary, share: 60 },
    { muscle: others[0]!, share: 20 },
    { muscle: others[1]!, share: 20 },
  ];
}

/**
 * The distribution that follows from an exercise's own roles: its one
 * primary group and the rest of its groups, by the rule above. `null` where
 * the roles are not a choice the rule covers.
 */
export function distributionFromRoles(
  muscles: readonly MuscleGroup[],
  primaryMuscles: readonly MuscleGroup[] | undefined,
): MuscleShare[] | null {
  if (!primaryMuscles || primaryMuscles.length !== 1) return null;
  const primary = primaryMuscles[0]!;
  if (!muscles.includes(primary)) return null;
  return customDistribution(
    primary,
    muscles.filter((muscle) => muscle !== primary),
  );
}
