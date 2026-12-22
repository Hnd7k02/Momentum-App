import { describe, expect, it } from 'vitest';
import { MUSCLE_GROUPS } from '../../core/model';
import { overviewFrom, weekly } from '../gym/fixtures/overview';
import { toMuscleAnalytics, type MuscleAnalyticsView } from '../gym/muscleAnalytics';
import { MUSCLE_ORDERS, orderMuscles } from './muscleOrder';

/**
 * The order of «Alle Muskelgruppen» (block 2b, mockup 08). It moves rows
 * and changes none: whatever order is chosen, the ten views are the ones
 * the rule made.
 */

const trending = (percent: number): number[] => [100, 100, 100, 100 + percent, 100 + percent, 100 + percent];

const views = toMuscleAnalytics(
  overviewFrom([
    ...weekly('ex_chest_fly', trending(5), 3),
    ...weekly('ex_leg_extension', trending(-4), 1),
    ...weekly('ex_leg_curl', trending(1), 0),
    ...weekly('ex_biceps_curl', trending(8), 5),
    ...weekly('ex_calf_raise', [60, 60], 2),
    // Neglected: one for longer than the other.
    ...weekly('ex_lat_pulldown', trending(5), 20),
    ...weekly('ex_cable_crunch', trending(5), 40),
  ]),
);

const NAMES: Record<string, string> = {
  chest: 'Brust',
  back: 'Rücken',
  shoulders: 'Schultern',
  biceps: 'Bizeps',
  triceps: 'Trizeps',
  forearms: 'Unterarme',
  core: 'Rumpf',
  quadriceps: 'Quadrizeps',
  hamstringsGlutes: 'Beinbeuger & Gesäss',
  calves: 'Waden',
};
const names = {
  of: (view: MuscleAnalyticsView) => NAMES[view.id]!,
  compare: (a: string, b: string) => a.localeCompare(b, 'de'),
};
const ids = (order: (typeof MUSCLE_ORDERS)[number]) => orderMuscles(views, order, names).map((view) => view.id);

describe('orderMuscles', () => {
  it('knows the three orders of the mockup', () => {
    expect(MUSCLE_ORDERS).toEqual(['trend', 'name', 'recent']);
  });

  it('by trend: the figures from the highest down, then what is overdue the longest, «neu», not trained', () => {
    const order = ids('trend');
    expect(order.slice(0, 4)).toEqual(['biceps', 'chest', 'hamstringsGlutes', 'quadriceps']);
    expect(order.slice(4, 6)).toEqual(['core', 'back']);
    expect(order[6]).toBe('calves');
    // Whatever is not trained keeps the order of the model.
    const rest = MUSCLE_GROUPS.filter((muscle) => !order.slice(0, 7).includes(muscle));
    expect(order.slice(7)).toEqual(rest);
  });

  it('by name: as the app spells them, in its language', () => {
    expect(ids('name')).toEqual([
      'hamstringsGlutes',
      'biceps',
      'chest',
      'quadriceps',
      'back',
      'core',
      'shoulders',
      'triceps',
      'forearms',
      'calves',
    ]);
  });

  it('by last training: the latest first, a group never trained last', () => {
    const order = ids('recent');
    expect(order.slice(0, 7)).toEqual(['hamstringsGlutes', 'quadriceps', 'calves', 'chest', 'biceps', 'back', 'core']);
    expect(order.slice(7)).toEqual(MUSCLE_GROUPS.filter((muscle) => !order.slice(0, 7).includes(muscle)));
  });

  it('moves rows and changes none', () => {
    const before = JSON.stringify(views);
    for (const order of MUSCLE_ORDERS) {
      const sorted = orderMuscles(views, order, names);
      expect(sorted).toHaveLength(views.length);
      expect(new Set(sorted)).toEqual(new Set(views));
    }
    expect(JSON.stringify(views)).toBe(before);
  });

  it('never shuffles two rows that say the same', () => {
    const none = toMuscleAnalytics(overviewFrom([]));
    for (const order of ['trend', 'recent'] as const) {
      expect(orderMuscles(none, order, names).map((view) => view.id)).toEqual(MUSCLE_GROUPS);
    }
  });
});
