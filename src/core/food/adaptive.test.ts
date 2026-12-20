import { expect, it } from 'vitest';
import type { AdaptivePlan } from '../model/reviews';
import { assess } from './adaptive';
import { weeklySummary } from './weekly';

const day = '2026-12-21';
const plan: AdaptivePlan = {
  id: 'adaptive',
  kind: 'adaptive',
  version: 1,
  checked: day,
  kept: null,
  cm: 180,
  pace: 0,
};
function check(weights: number[], pace: AdaptivePlan['pace'] = 0, kcal = 2400, average = kcal) {
  const history = weeklySummary(day, undefined, [], [], []);
  history.count = weights.length;
  history.meanKcal = average;
  history.weeks.forEach((w, i) => Object.assign(w, { kg: weights[i], average }));
  history.trend = (weights[weights.length - 1]! - weights[0]!) / (weights.length - 1);
  return assess(day, { ...plan, pace }, { id: '2026-10-01', targets: { kcal, protein: 180, fat: 72 } }, history);
}

it('requires repeated deviations for maintaining, losing and gaining', () => {
  expect(check([80, 80, 80, 80])).toEqual({ kind: 'onTrack' });
  expect(check([80, 80, 80, 80], -200)).toMatchObject({ kind: 'change', kcal: 2300 });
  expect(check([80, 80, 80, 80], 300)).toMatchObject({ kind: 'change', kcal: 2500 });
  expect(check([80, 79.8, 79.6, 79.4], -200)).toEqual({ kind: 'onTrack' });
  expect(check([80, 80.2, 80.4, 80.6], 200)).toEqual({ kind: 'onTrack' });
  expect(check([80, 80, 80, 80.45])).toEqual({ kind: 'wait' });
  expect(check([80, 80.2, 80.4, 80.6])).toMatchObject({ kind: 'change', kcal: 2300 });
});
it('pauses for unstable weight, low BMI, sparse data, poor adherence and step limits', () => {
  expect(check([80, 80.1, 82, 80])).toEqual({ kind: 'volatile' });
  expect(check([58, 58, 58, 58], -200)).toEqual({ kind: 'eligibility' });
  expect(check([80, 80])).toEqual({ kind: 'coverage' });
  expect(check([80, 80, 80, 80], 200, 2400, 2100)).toEqual({ kind: 'intake' });
  expect(check([80, 80, 80, 80], -200, 1800)).toEqual({ kind: 'limit' });
  expect(check([80, 80, 80, 80], 200, 3600)).toEqual({ kind: 'limit' });
});
