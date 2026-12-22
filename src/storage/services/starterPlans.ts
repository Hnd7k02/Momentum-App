import { exerciseDisplayName } from '../../core/gym/catalogue';
import type { Language } from '../../core/model';
import { settingsRepository } from '../repositories';
import { createTrainingPlan, listTrainingPlans } from './trainingPlanService';

/**
 * The three plans a new device starts with: the owner's own split. From then
 * on they are plans like any other — to rename, to change and to delete.
 */
export const STARTER_PLANS: readonly (readonly [Record<Language, string>, readonly string[]])[] = [
  [
    { de: 'Push', en: 'Push' },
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
    { de: 'Pull', en: 'Pull' },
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
  [
    { de: 'Beine', en: 'Legs' },
    ['ex_leg_press', 'ex_bulgarian_split_squat', 'ex_leg_curl', 'ex_leg_extension', 'ex_calf_raise'],
  ],
];

/**
 * Puts the starter plans on a device that has no plan, named in the language
 * it speaks. Asked for by the end of the introduction, before its settings
 * are stored: whoever has to tap twice gets three plans and not six.
 */
export async function createStarterPlans(): Promise<void> {
  if ((await listTrainingPlans()).length > 0) return;
  const { language } = await settingsRepository.getOrCreate();
  for (const [names, ids] of STARTER_PLANS) {
    await createTrainingPlan({
      name: names[language],
      exercises: ids.map((exerciseId) => ({ exerciseId, name: exerciseDisplayName(exerciseId, exerciseId, language) })),
    });
    // The list is ordered by when a plan was made: no two in one moment.
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}
