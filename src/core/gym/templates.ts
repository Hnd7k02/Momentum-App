export const templates = [
  [
    'Push A',
    'chestFirst',
    [
      'ex_bench_press',
      'ex_incline_press',
      'ex_high_to_low_cable_fly',
      'ex_cable_lateral_raise',
      'ex_overhead_cable_extension',
      'ex_triceps_pushdown',
    ],
  ],
  [
    'Push B',
    'tricepsFirst',
    [
      'ex_overhead_cable_extension',
      'ex_lateral_raise_machine',
      'ex_incline_press_machine',
      'ex_chest_press_machine',
      'ex_cable_fly_low_to_high',
      'ex_triceps_pushdown',
    ],
  ],
  [
    'Pull A',
    'backFirst',
    [
      'ex_lat_pulldown_neutral',
      'ex_close_cable_row',
      'ex_seated_row_machine',
      'ex_reverse_fly_machine',
      'ex_bayesian_cable_curl',
      'ex_hammer_curl',
    ],
  ],
  [
    'Pull B',
    'bicepsFirst',
    [
      'ex_preacher_curl',
      'ex_lat_pulldown',
      'ex_straight_arm_pulldown',
      'ex_seated_row_machine',
      'ex_reverse_fly_machine',
      'ex_rope_hammer_curl',
    ],
  ],
  ['Legs A', 'quadFirst', ['ex_squat', 'ex_leg_press', 'ex_leg_extension', 'ex_seated_leg_curl', 'ex_calf_raise']],
  [
    'Legs B',
    'hamFirst',
    ['ex_romanian_deadlift', 'ex_hip_thrust', 'ex_bulgarian_split_squat', 'ex_leg_curl', 'ex_seated_calf_raise'],
  ],
] as const;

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
