import { today } from '../core/clock';
import { buildConfigSnapshot, configSnapshotsEqual } from '../core/config/snapshot';
import type { DateKey } from '../core/dates';
import type { ConfigSnapshotRecord } from '../core/model';
import { configSnapshotsRepository, settingsRepository } from './repositories';

/**
 * Keeps the configuration log honest.
 *
 * Every workout references the snapshot in force when it was written, and
 * every configuration change appends a new snapshot — but only if something
 * in it actually changed.
 */

/** Thrown when something asks for the configuration of a device the introduction has not set up. */
export class NotSetUpError extends Error {
  constructor() {
    super('Momentum is not set up yet: there is no weekly target');
    this.name = 'NotSetUpError';
  }
}

/**
 * Returns the snapshot record new entries should reference, appending one
 * first if the configuration has drifted from the state in force on the day.
 *
 * Compared with the snapshot in force on `effectiveFrom`, not the latest: a
 * snapshot dated later exists only where a clock was once ahead, and drift
 * measured against it would leave today's own snapshot behind the change.
 * Such a later snapshot is not history yet — no day has been lived under it —
 * so it takes the current configuration too, or a change made today would be
 * undone on its date.
 *
 * The configuration is the weekly target in the settings, with the write
 * window and the metric this build writes (`buildConfigSnapshot`). Until the
 * introduction has set a target there is no configuration and no snapshot:
 * a day before the first one has nothing written for it.
 */
export async function ensureCurrentSnapshot(effectiveFrom: DateKey = today()): Promise<ConfigSnapshotRecord> {
  const [settings, all] = await Promise.all([settingsRepository.get(), configSnapshotsRepository.list()]);
  const weeklyTarget = settings?.weeklyTarget ?? null;
  if (weeklyTarget === null) throw new NotSetUpError();
  const config = buildConfigSnapshot(weeklyTarget);
  for (const later of all.filter((snapshot) => snapshot.effectiveFrom > effectiveFrom)) {
    if (!configSnapshotsEqual(later.config, config)) await configSnapshotsRepository.append(config, later.effectiveFrom);
  }
  const inForce = [...all].reverse().find((snapshot) => snapshot.effectiveFrom <= effectiveFrom);
  if (inForce && configSnapshotsEqual(inForce.config, config)) return inForce;
  return configSnapshotsRepository.append(config, effectiveFrom);
}
