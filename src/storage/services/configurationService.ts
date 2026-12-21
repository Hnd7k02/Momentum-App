import { GYM } from '../../core/config/constants';
import { WEIGHT_UNITS, type WeightUnit } from '../../core/gym/weight';
import { exerciseDisplayName } from '../../core/gym/catalogue';
import type { SettingsRecord } from '../../core/model';
import { ensureCurrentSnapshot } from '../configService';
import { settingsRepository } from '../repositories';
import { createTrainingPlan, listTrainingPlans } from './trainingPlanService';

/**
 * The three plans a new device starts with: the owner's own split. They are
 * plans like any other from then on — to rename, to change and to delete —
 * and a device that has a plan already gets none.
 */
const STARTER_PLANS: [string, string[]][] = [
  [
    'Push',
    [
      'ex_chest_press_machine',
      'ex_incline_press',
      'ex_chest_fly',
      'ex_shoulder_press_machine',
      'ex_lateral_raise',
      'ex_triceps_pushdown',
      'ex_overhead_cable_extension',
    ],
  ],
  [
    'Pull',
    [
      'ex_barbell_row',
      'ex_lat_pulldown',
      'ex_close_cable_row',
      'ex_cable_reverse_fly',
      'ex_bayesian_cable_curl',
      'ex_preacher_curl',
      'ex_hammer_curl',
    ],
  ],
  ['Legs', ['ex_leg_press', 'ex_bulgarian_split_squat', 'ex_leg_curl', 'ex_leg_extension', 'ex_calf_raise']],
];

/**
 * Everything the configuration surfaces read and write.
 *
 * Two invariants live here rather than in the UI:
 *
 * 1. The weekly target is configuration with a date. It stands in the
 *    settings as the value in force today and is copied into a snapshot
 *    whenever it changes, so a past week is read against the target it was
 *    lived under (`core/config/closure.ts`).
 * 2. The language and the weight unit are display preferences. They write
 *    no snapshot, because nothing derived reads them.
 */

export interface AppConfiguration {
  settings: SettingsRecord;
}

export async function loadConfiguration(): Promise<AppConfiguration> {
  return { settings: await settingsRepository.getOrCreate() };
}

/** A weekly target as the app stores it: a whole number from 1 to 7. */
export function clampWeeklyTarget(target: number): number {
  const rounded = Math.round(target);
  if (!Number.isFinite(rounded)) return GYM.DEFAULT_TARGET_PER_WEEK;
  return Math.min(GYM.MAX_TARGET_PER_WEEK, Math.max(GYM.MIN_TARGET_PER_WEEK, rounded));
}

/**
 * Changes the weekly target, effective today.
 *
 * It appends a snapshot, which is what makes the change apply forward and
 * never to a week already lived: a week takes its target from the snapshot
 * in force on its Monday (D127), so the week the change is made in keeps
 * the target it began with.
 */
export async function setWeeklyTarget(target: number): Promise<SettingsRecord> {
  const settings = await settingsRepository.update({ weeklyTarget: clampWeeklyTarget(target) });
  await ensureCurrentSnapshot();
  return settings;
}

/** What the introduction asks: how often a week, and in which unit. */
export interface OnboardingSelection {
  firstName?: string;
  weeklyTarget: number;
  weightUnit: WeightUnit;
}

/** Thrown when the introduction hands over something it could not have asked for. */
export class InvalidSelectionError extends Error {
  constructor(reason: string) {
    super(`Onboarding rejected: ${reason}`);
    this.name = 'InvalidSelectionError';
  }
}

/**
 * Writes the two choices of the introduction and marks it complete.
 *
 * **Nothing is chosen for the user** (D197): there is no default here to
 * fall back on. A target that is not a whole number from 1 to 7, or a unit
 * the app does not know, is refused — the introduction's «Weiter» waits
 * until both are chosen, so only a broken caller can send one.
 *
 * The first snapshot is written here, effective today: the first day a
 * workout can be written for. The three writes are each idempotent, so a
 * second attempt after a failure ends in the same state.
 */
export async function applyOnboarding(selection: OnboardingSelection): Promise<AppConfiguration> {
  const { weeklyTarget, weightUnit } = selection;
  if (!Number.isInteger(weeklyTarget) || weeklyTarget < GYM.MIN_TARGET_PER_WEEK || weeklyTarget > GYM.MAX_TARGET_PER_WEEK) {
    throw new InvalidSelectionError('the weekly target is not a whole number from 1 to 7');
  }
  if (!(WEIGHT_UNITS as readonly string[]).includes(weightUnit)) {
    throw new InvalidSelectionError('the weight unit is not one the app knows');
  }
  await settingsRepository.update({ weeklyTarget, weightUnit, firstName: selection.firstName });
  await ensureCurrentSnapshot();
  if ((await listTrainingPlans()).length === 0) {
    for (const [name, ids] of STARTER_PLANS) {
      await createTrainingPlan({
        name,
        exercises: ids.map((exerciseId) => ({ exerciseId, name: exerciseDisplayName(exerciseId, exerciseId, 'de') })),
      });
      // The list is ordered by when a plan was made: no two in one moment.
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
  }
  await settingsRepository.completeOnboarding();
  return loadConfiguration();
}
