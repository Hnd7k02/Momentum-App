import { expect, it } from 'vitest';
import type { GymSetRecord } from '../model';
import { singles } from './singles';
const base: GymSetRecord = {
  date: '2026-12-20',
  exerciseId: 'a',
  id: 'one',
  sessionId: 'A',
  order: 0,
  createdAt: '2026-12-20T12:00:00Z',
  weightGrams: 110000,
  reps: 1,
  shares: [{ muscle: 'chest', share: 100 }],
};
it('P2 filters singles and keeps the earliest tie', () => {
  const sets: GymSetRecord[] = [
    base,
    { ...base, reps: 2, weightGrams: 115000 },
    { ...base, warmUp: true, weightGrams: 120000 },
    { ...base, id: 'two', order: 1, weightGrams: 112500 },
    { ...base, id: 'three', order: 2, weightGrams: 112500 },
  ];
  const [result] = singles(sets, [{ ...base, id: 'failed', weightGrams: 115000, success: false }], []);
  expect(result?.best?.id).toBe('two');
  expect(result?.best?.previous).toBe(110000);
  expect(result?.curve.map((r) => r.weightGrams)).toEqual([110000, 112500]);
  for (const loadType of ['bodyweight', 'assisted', 'timed'] as const)
    expect(singles([{ ...base, loadType }], [], [])).toHaveLength(0);
});
it('P3 re-derives after edits and backdates, keeping failures separate', () => {
  const a = {
    id: 'a',
    exerciseId: 'a',
    date: '2026-12-19',
    weightGrams: 109000,
    success: true,
    createdAt: base.createdAt,
  };
  const b = { ...base, id: 'b', sessionId: 'B', weightGrams: 112750 };
  expect(singles([b, base], [a], [])[0]?.best?.previous).toBe(110000);
  expect(singles([base], [a], [])[0]?.best?.previous).toBe(109000);
  expect(singles([b, base], [{ ...a, weightGrams: 113000 }], [])[0]?.best?.id).toBe('a');
  expect(singles([], [{ ...a, success: false }], [])[0]?.best).toBeUndefined();
});
