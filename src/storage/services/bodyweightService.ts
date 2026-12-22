import { today } from '../../core/clock';
import { sessionWritable, snapshotOn } from '../../core/config/closure';
import type { DateKey } from '../../core/dates';
import type { WeightEntryRecord } from '../../core/model';
import { configSnapshotsRepository } from '../repositories';
import { weightEntriesRepository } from '../repositories/weight';
import { assertSessionWritable } from './writeRule';

/** A weight entry, and whether its day may still be written (D133). */
export interface BodyweightEntry {
  id: string;
  date: DateKey;
  kg: number;
  open: boolean;
}

/** Every weight entry, oldest first. */
export async function loadBodyweight(reference: DateKey = today()): Promise<BodyweightEntry[]> {
  const [entries, snapshots] = await Promise.all([weightEntriesRepository.getAll(), configSnapshotsRepository.list()]);
  return entries.map(({ id, date, kg }) => ({
    id,
    date,
    kg,
    open: sessionWritable(date, reference, snapshotOn(snapshots, date)),
  }));
}

/** Takes an entry away, within the days that may still be written, and returns it for an undo. */
export async function removeBodyweight(id: string, reference: DateKey = today()): Promise<WeightEntryRecord> {
  const record = await weightEntriesRepository.get(id);
  if (!record) throw new Error('Missing weight entry');
  await assertSessionWritable(record.date, reference);
  await weightEntriesRepository.remove(id);
  return record;
}

/** Puts the same entry back, unless its day has another one by now. */
export async function restoreBodyweight(record: WeightEntryRecord, reference: DateKey = today()): Promise<void> {
  await assertSessionWritable(record.date, reference);
  if ((await weightEntriesRepository.listByDate(record.date)).length) throw new Error('The day has an entry');
  await weightEntriesRepository.put(record);
}
