import { today } from '../../core/clock';
import type { DateKey } from '../../core/dates';
import { settingsRepository } from '../repositories';
import { assertSessionWritable } from './writeRule';

/**
 * Stores how the Sixpack-Workout of a day went, or takes it back (`null`).
 * It is a training day like any other, so it follows the same write rule:
 * today and the days before it that may still be written (D132, D133).
 */
export async function rateSixPack(date: DateKey, score: number | null, reference: DateKey = today()): Promise<void> {
  await assertSessionWritable(date, reference);
  await settingsRepository.rateSixPack(date, score);
}
