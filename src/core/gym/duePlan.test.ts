import { describe, expect, it } from 'vitest';
import type { DateKey } from '../dates';
import { duePlanId } from './duePlan';
import type { WorkoutPlace } from './workoutOrder';

const TODAY: DateKey = '2026-12-21';
const line = { exerciseId: 'ex_bench_press', name: 'Bench Press', order: 0 };

/** A plan made on `made`, at midday so that no time zone moves its day. */
const plan = (id: string, made: string, lines = 1) => ({
  id,
  createdAt: `${made}T12:00:00.000Z`,
  exercises: Array.from({ length: lines }, () => line),
});
const workouts = (days: Record<string, string>): Map<string, WorkoutPlace> =>
  new Map(
    Object.entries(days).map(([id, stamp]) => {
      const [date, time = '18:00'] = stamp.split(' ');
      const at = `${date}T${time}:00.000Z`;
      return [id, { id: `session_${id}`, date: date!, performedAt: at, createdAt: at }];
    }),
  );
const due = (plans: ReturnType<typeof plan>[], days: Record<string, string>) => duePlanId(plans, workouts(days), TODAY);

const PUSH = plan('push', '2026-09-01');
const PULL = plan('pull', '2026-09-02');
const LEGS = plan('legs', '2026-09-03');

describe('the plan whose turn it is', () => {
  it('is the one started longest ago, whatever the order of the list', () => {
    const days = { push: '2026-12-19', pull: '2026-12-17', legs: '2026-12-15' };
    expect(due([PUSH, PULL, LEGS], days)).toBe('legs');
    expect(due([LEGS, PULL, PUSH], days)).toBe('legs');
    // Legs done today: the next one round.
    expect(due([PUSH, PULL, LEGS], { ...days, legs: '2026-12-21' })).toBe('pull');
  });

  it('is told apart on one day by which workout began first', () => {
    expect(due([PUSH, PULL], { push: '2026-12-19 18:00', pull: '2026-12-19 07:00' })).toBe('pull');
  });

  it('leaves out a plan nobody has used for three weeks', () => {
    const days = { push: '2026-12-19', pull: '2026-12-17', legs: '2026-11-30' };
    expect(due([PUSH, PULL, LEGS], days)).toBe('legs');
    expect(due([PUSH, PULL, LEGS], { ...days, legs: '2026-11-29' })).toBe('pull');
  });

  it('is a new plan never started before the others, the one made first of them', () => {
    const days = { push: '2026-12-19', pull: '2026-12-17' };
    const upper = plan('upper', '2026-12-20');
    const lower = plan('lower', '2026-12-18');
    expect(due([PUSH, PULL, upper], days)).toBe('upper');
    expect(due([PUSH, PULL, upper, lower], days)).toBe('lower');
    // Made long ago and never started is not in use.
    expect(due([PUSH, PULL, LEGS], days)).toBe('pull');
  });

  it('is nobody’s where nothing was started yet: a new device has three plans and no first one', () => {
    expect(due([plan('a', '2026-12-21'), plan('b', '2026-12-21'), plan('c', '2026-12-21')], {})).toBeNull();
    // Workouts of a plan that is gone say nothing about the ones that stand.
    expect(due([plan('a', '2026-12-21'), plan('b', '2026-12-21')], { deleted: '2026-12-20' })).toBeNull();
  });

  it('needs two in use', () => {
    expect(due([PUSH], { push: '2026-12-19' })).toBeNull();
    expect(due([PUSH, PULL], { push: '2026-12-19', pull: '2026-10-01' })).toBeNull();
    expect(due([], {})).toBeNull();
  });

  it('never is a plan without an exercise: it cannot be started', () => {
    expect(due([PUSH, PULL, plan('empty', '2026-12-20', 0)], { push: '2026-12-19', pull: '2026-12-17' })).toBe('pull');
    expect(due([PUSH, plan('empty', '2026-12-20', 0)], { push: '2026-12-19' })).toBeNull();
  });
});
