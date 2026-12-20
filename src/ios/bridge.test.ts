import { expect, it } from 'vitest';
import { access, weeklyWeights, send } from './bridge';

it('keeps sharing off for absent or malformed settings and refuses native calls from the web', async () => {
  expect(access({ widgets: 1, weights: 'true' })).toEqual({ widgets: false, weights: false });
  await expect(send({ action: 'weights' })).rejects.toThrow('Local iOS app required');
});

it('uses one reading per day, rejects zero and invalid dates and preserves manual history on revocation', () => {
  const from = '2026-03-23', to = '2026-03-29';
  const manual = [{ id: 'manual', date: from, kg: 80, createdAt: from, updatedAt: from }];
  const samples = [
    { day: from, grams: 81000 }, { day: to, grams: 81250 }, { day: to, grams: 81250 },
    { day: '2026-03-22', grams: 79000 }, { day: '2026-03-24', grams: 0 }, { day: '2026-03-26', grams: 1.5 },
  ];
  const merged = weeklyWeights(manual, samples, from, to);
  expect(merged.map(row => row.kg)).toEqual([80, 81.25]);
  expect(weeklyWeights(manual, [], from, to)).toEqual(manual);
  expect(weeklyWeights(manual, null, from, to)).toEqual(manual);
  expect(manual).toHaveLength(1);
});
