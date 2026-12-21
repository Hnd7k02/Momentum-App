import { GYM } from '../../core/config/constants';
import { WEIGHT_UNITS, type WeightUnit } from '../../core/gym/weight';
import type { SettingsRecord } from '../../core/model';
import { ensureCurrentSnapshot } from '../configService';
import { settingsRepository } from '../repositories';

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
  await settingsRepository.completeOnboarding();
  return loadConfiguration();
}
