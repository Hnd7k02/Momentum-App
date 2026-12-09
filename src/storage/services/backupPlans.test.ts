import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setClock } from '../../core/clock';
import { canonicalJson } from '../../testing/canonical';
import { closeDatabase, deleteDatabase } from '../db';
import { gymSessionsRepository } from '../repositories';
import { applyOnboarding } from './configurationService';
import { exportBackup, importBackup, inspectBackup } from './backupService';
import { addSet, draftFromPlan, ensureExerciseCatalogue, loadSession, startSessionFromDraft } from './gymService';
import { createTrainingPlan, listTrainingPlans } from './trainingPlanService';

/**
 * Plans and session snapshots in a backup (WP2-1M).
 *
 * No new store, no new collection and no new envelope version: the plans
 * live in `gymPlans`, which format version 2 already carries, and the
 * snapshot is a field on a session row. So a file written before WP2-1
 * still imports, a file written after it round-trips whole, and a file
 * carrying a `gymPlans` record of the shape the store was originally
 * declared for is neither refused nor shown as a plan.
 */

function freezeAt(day: string, hour = 9): void {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  setClock({ now: () => new Date(y, m - 1, d, hour, 0, 0) });
}

const MONDAY = '2026-03-02';

beforeEach(async () => {
  await deleteDatabase();
  freezeAt(MONDAY);
  await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
  await ensureExerciseCatalogue();
});

afterEach(async () => {
  setClock(null);
  await closeDatabase();
});

describe('a backup with plans and plan sessions', () => {
  it('round-trips plans, the session snapshot and the sets exactly', async () => {
    const plan = await createTrainingPlan({
      name: 'Push A',
      exercises: [{ exerciseId: 'ex_bench_press' }, { exerciseId: 'ex_dip' }],
    });
    const session = await startSessionFromDraft(draftFromPlan(plan), MONDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });

    const before = await exportBackup();
    const plansBefore = canonicalJson(await listTrainingPlans());
    const sessionBefore = canonicalJson(await gymSessionsRepository.get(session.id));
    const viewBefore = canonicalJson(await loadSession(session.id));

    await deleteDatabase();
    const result = await importBackup(JSON.stringify(before));
    expect(result.ok).toBe(true);

    expect(canonicalJson(await listTrainingPlans())).toBe(plansBefore);
    expect(canonicalJson(await gymSessionsRepository.get(session.id))).toBe(sessionBefore);
    expect(canonicalJson(await loadSession(session.id))).toBe(viewBefore);
    expect(canonicalJson((await exportBackup()).data)).toBe(canonicalJson(before.data));
  });

  it('refuses a file without its plans: absent is not empty', async () => {
    const file = await exportBackup();
    const data = file.data as unknown as Record<string, unknown>;
    delete data.gymPlans;
    const result = await importBackup(JSON.stringify({ ...file, data }));
    expect(result.ok).toBe(false);
  });

  it('refuses a record in the plans that is not a training plan', async () => {
    const file = await exportBackup();
    const other = {
      id: 'plan_other',
      daysPerWeek: 3,
      muscles: ['chest'],
      createdAt: '2025-01-01T00:00:00.000Z',
      updatedAt: '2025-01-01T00:00:00.000Z',
    };
    const result = inspectBackup(JSON.stringify({ ...file, data: { ...file.data, gymPlans: [other] } }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.details.join('\n')).toMatch(/gymPlans\[0\] is not a training plan/);
  });

  it('refuses a training plan record that is malformed', async () => {
    const file = await exportBackup();
    const broken = {
      id: 'plan_x',
      kind: 'userTrainingPlan',
      version: 1,
      name: 'Push',
      exercises: [{ exerciseId: '', name: 'x', order: 0 }],
      createdAt: '2026-03-02T09:00:00.000Z',
      updatedAt: '2026-03-02T09:00:00.000Z',
    };
    const result = inspectBackup(JSON.stringify({ ...file, data: { ...file.data, gymPlans: [broken] } }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.problem).toBe('malformed');
      expect(result.details.join('\n')).toMatch(/gymPlans\[0\]/);
    }
  });

  it('refuses a training plan from a version it does not know', async () => {
    const file = await exportBackup();
    const future = {
      id: 'plan_y',
      kind: 'userTrainingPlan',
      version: 2,
      name: 'Push',
      exercises: [],
      createdAt: '2026-03-02T09:00:00.000Z',
      updatedAt: '2026-03-02T09:00:00.000Z',
    };
    const result = inspectBackup(JSON.stringify({ ...file, data: { ...file.data, gymPlans: [future] } }));
    expect(result.ok).toBe(false);
  });
});
