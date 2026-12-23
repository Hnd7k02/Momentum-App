/**
 * The training plans Momentum offers as a start («Vorlagen», V8,
 * `docs/v8/04-trainingsplaene-und-name.md`). Taking one over makes a plan of
 * the user's own, which knows nothing of the template any more.
 *
 * The six of «Push, Pull, Beine» are the owner's: their exercises and their
 * order are written down there and stay as they are. The other two splits
 * follow one rule: the heavy lifts over several joints first — the free ones
 * before the machines —, pushing and pulling in turn, then the exercises for
 * one muscle, and the trunk last.
 */
export const templateGroups = [
  {
    title: 'splitPushPullLegs',
    days: 'splitPushPullLegsDays',
    templates: [
      {
        names: { de: 'Push A', en: 'Push A' },
        focus: 'chestFirst',
        exercises: [
          'ex_bench_press',
          'ex_incline_press',
          'ex_high_to_low_cable_fly',
          'ex_cable_lateral_raise',
          'ex_overhead_cable_extension',
          'ex_triceps_pushdown',
        ],
      },
      {
        names: { de: 'Push B', en: 'Push B' },
        focus: 'tricepsFirst',
        exercises: [
          'ex_overhead_cable_extension',
          'ex_lateral_raise_machine',
          'ex_incline_press_machine',
          'ex_chest_press_machine',
          'ex_cable_fly_low_to_high',
          'ex_triceps_pushdown',
        ],
      },
      {
        names: { de: 'Pull A', en: 'Pull A' },
        focus: 'backFirst',
        exercises: [
          'ex_lat_pulldown_neutral',
          'ex_close_cable_row',
          'ex_seated_row_machine',
          'ex_reverse_fly_machine',
          'ex_bayesian_cable_curl',
          'ex_hammer_curl',
        ],
      },
      {
        names: { de: 'Pull B', en: 'Pull B' },
        focus: 'bicepsFirst',
        exercises: [
          'ex_preacher_curl',
          'ex_lat_pulldown',
          'ex_straight_arm_pulldown',
          'ex_seated_row_machine',
          'ex_reverse_fly_machine',
          'ex_rope_hammer_curl',
        ],
      },
      {
        names: { de: 'Beine A', en: 'Legs A' },
        focus: 'quadFirst',
        exercises: ['ex_squat', 'ex_leg_press', 'ex_leg_extension', 'ex_seated_leg_curl', 'ex_calf_raise'],
      },
      {
        names: { de: 'Beine B', en: 'Legs B' },
        focus: 'hamFirst',
        exercises: ['ex_romanian_deadlift', 'ex_hip_thrust', 'ex_bulgarian_split_squat', 'ex_leg_curl', 'ex_seated_calf_raise'],
      },
    ],
  },
  {
    title: 'splitUpperLower',
    days: 'splitUpperLowerDays',
    templates: [
      {
        names: { de: 'Oberkörper', en: 'Upper body' },
        focus: 'chestBackFirst',
        exercises: [
          'ex_bench_press',
          'ex_lat_pulldown',
          'ex_shoulder_press_machine',
          'ex_seated_row_machine',
          'ex_triceps_pushdown',
          'ex_cable_curl',
        ],
      },
      {
        names: { de: 'Unterkörper', en: 'Lower body' },
        focus: 'squatFirst',
        exercises: ['ex_squat', 'ex_romanian_deadlift', 'ex_leg_extension', 'ex_leg_curl', 'ex_calf_raise', 'ex_cable_crunch'],
      },
    ],
  },
  {
    title: 'splitFullBody',
    days: 'splitFullBodyDays',
    templates: [
      {
        names: { de: 'Ganzkörper A', en: 'Full body A' },
        focus: 'squatFirst',
        exercises: ['ex_squat', 'ex_bench_press', 'ex_barbell_row', 'ex_shoulder_press_machine', 'ex_leg_curl', 'ex_plank'],
      },
      {
        names: { de: 'Ganzkörper B', en: 'Full body B' },
        focus: 'deadliftFirst',
        exercises: ['ex_romanian_deadlift', 'ex_incline_press', 'ex_lat_pulldown', 'ex_leg_press', 'ex_lateral_raise', 'ex_cable_crunch'],
      },
      {
        names: { de: 'Ganzkörper zu Hause', en: 'Full body at home' },
        focus: 'atHome',
        exercises: ['ex_bodyweight_squat', 'ex_push_up', 'ex_glute_bridge', 'ex_inverted_row',
          'ex_pike_push_up', 'ex_bodyweight_calf_raise', 'ex_plank'],
      },
    ],
  },
] as const;

export type PlanTemplate = (typeof templateGroups)[number]['templates'][number];

const sameName = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();

/** A plan that carries the template's name already — in either language: «Beine A» was «Legs A» until December 2026. */
export function planOfTemplate<P extends { name: string }>(template: PlanTemplate, plans: readonly P[]): P | undefined {
  return plans.find((plan) => sameName(plan.name, template.names.de) || sameName(plan.name, template.names.en));
}

export function copyName(name: string, names: readonly string[], suffix: string) {
  const taken = new Set(names.map((n) => n.trim().toLowerCase()));
  if (!taken.has(name.toLowerCase())) return name;
  let n = 1;
  while (true) {
    const candidate = name + ' (' + suffix + (n > 1 ? ' ' + n : '') + ')';
    if (!taken.has(candidate.toLowerCase())) return candidate;
    n++;
  }
}
