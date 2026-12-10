import { nowIso, today } from '../../core/clock';
import type { Language, SettingsRecord } from '../../core/model';
import type { WeightUnit } from '../../core/gym/weight';
import { STORES } from '../db';
import { createRepository } from './base';

const repo = createRepository<SettingsRecord>(STORES.settings);
const SETTINGS_ID = 'settings';

/** The record of a device before its introduction: nothing chosen, nothing set up. */
export function dayOneSettings(defaults: Partial<SettingsRecord> = {}): SettingsRecord {
  const stamp = nowIso();
  return {
    id: SETTINGS_ID,
    language: 'de',
    firstUseDate: today(),
    weeklyTarget: null,
    onboardingCompletedAt: null,
    createdAt: stamp,
    updatedAt: stamp,
    ...defaults,
  };
}

export const settingsRepository = {
  async get(): Promise<SettingsRecord | undefined> {
    return repo.get(SETTINGS_ID);
  },

  /** Reads settings, creating the day-one record on first launch. */
  async getOrCreate(defaults: Partial<SettingsRecord> = {}): Promise<SettingsRecord> {
    const existing = await repo.get(SETTINGS_ID);
    if (existing) return existing;
    const created = dayOneSettings(defaults);
    await repo.put(created);
    return created;
  },

  async update(patch: Partial<Omit<SettingsRecord, 'id' | 'createdAt'>>): Promise<SettingsRecord> {
    const current = await settingsRepository.getOrCreate();
    const next: SettingsRecord = { ...current, ...patch, id: SETTINGS_ID, updatedAt: nowIso() };
    await repo.put(next);
    return next;
  },

  async setLanguage(language: Language): Promise<SettingsRecord> {
    return settingsRepository.update({ language });
  },

  async setWeightUnit(weightUnit: WeightUnit): Promise<SettingsRecord> {
    return settingsRepository.update({ weightUnit });
  },

  /**
   * Records that a set has been marked as a warm-up, once (D175). Written
   * the first time only: every later mark finds it there and writes nothing.
   */
  async noteWarmUpMarkUsed(): Promise<void> {
    const current = await settingsRepository.getOrCreate();
    if (current.warmUpMarkUsed !== true) await settingsRepository.update({ warmUpMarkUsed: true });
  },

  async completeOnboarding(): Promise<SettingsRecord> {
    return settingsRepository.update({ onboardingCompletedAt: nowIso() });
  },

  async replaceAll(record: SettingsRecord | null): Promise<void> {
    await repo.clear();
    if (record) await repo.put({ ...record, id: SETTINGS_ID });
  },
};
