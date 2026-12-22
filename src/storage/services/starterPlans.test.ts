import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { catalogueLoadType } from '../../core/gym/catalogue';
import { closeDatabase, deleteDatabase } from '../db';
import { settingsRepository } from '../repositories';
import { STARTER_PLANS, createStarterPlans } from './starterPlans';
import { createTrainingPlan, deleteTrainingPlan, listTrainingPlans } from './trainingPlanService';

beforeEach(async () => {
  await deleteDatabase();
});
afterEach(async () => {
  await closeDatabase();
});

describe('the starter plans', () => {
  it('name exercises the catalogue has, each once', () => {
    for (const [names, ids] of STARTER_PLANS) {
      expect(new Set(ids).size, names.de).toBe(ids.length);
      for (const id of ids) expect(catalogueLoadType(id), id).toBeDefined();
    }
  });

  it('are put on a device without a plan, in their order, and once', async () => {
    await createStarterPlans();
    await createStarterPlans();
    const plans = await listTrainingPlans();
    expect(plans.map((plan) => plan.name).sort()).toEqual(['Beine', 'Pull', 'Push']);
    expect(new Set(plans.map((plan) => plan.createdAt)).size).toBe(3);
  });

  it('are named in the language of the device', async () => {
    await settingsRepository.getOrCreate({ language: 'en' });
    await createStarterPlans();
    expect((await listTrainingPlans()).map((plan) => plan.name).sort()).toEqual(['Legs', 'Pull', 'Push']);
  });

  it('leave a device alone that has a plan of its own', async () => {
    const own = await createTrainingPlan({ name: 'Meiner', exercises: [{ exerciseId: 'ex_bench_press' }] });
    await createStarterPlans();
    expect((await listTrainingPlans()).map((plan) => plan.id)).toEqual([own.id]);
    await deleteTrainingPlan(own.id);
  });
});
