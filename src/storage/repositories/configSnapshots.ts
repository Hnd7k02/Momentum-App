import { nowIso, today } from '../../core/clock';
import type { DateKey } from '../../core/dates';
import { createId } from '../../core/ids';
import type { AppConfigSnapshot, ConfigSnapshotRecord } from '../../core/model';
import { STORES } from '../db';
import { createRepository } from './base';

const repo = createRepository<ConfigSnapshotRecord>(STORES.configSnapshots);

function byEffectiveFrom(a: ConfigSnapshotRecord, b: ConfigSnapshotRecord): number {
  return a.effectiveFrom.localeCompare(b.effectiveFrom) || a.createdAt.localeCompare(b.createdAt);
}

export const configSnapshotsRepository = {
  async list(): Promise<ConfigSnapshotRecord[]> {
    return (await repo.getAll()).sort(byEffectiveFrom);
  },

  async get(id: string): Promise<ConfigSnapshotRecord | undefined> {
    return repo.get(id);
  },

  /**
   * Appends a snapshot effective today. Called whenever the configuration
   * changes — the weekly target. Two changes on the same day collapse into
   * one snapshot, which keeps the log proportional to real change rather
   * than to tapping.
   */
  async append(config: AppConfigSnapshot, effectiveFrom: DateKey = today()): Promise<ConfigSnapshotRecord> {
    const existing = (await configSnapshotsRepository.list()).find(
      (snapshot) => snapshot.effectiveFrom === effectiveFrom,
    );
    const record: ConfigSnapshotRecord = {
      id: existing?.id ?? createId('cfg'),
      effectiveFrom,
      createdAt: existing?.createdAt ?? nowIso(),
      config,
    };
    await repo.put(record);
    return record;
  },

  async replaceAll(records: ConfigSnapshotRecord[]): Promise<void> {
    await repo.clear();
    await repo.putMany(records);
  },
};
