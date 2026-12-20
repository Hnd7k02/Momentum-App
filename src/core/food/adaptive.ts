import { addDays, startOfWeek, type DateKey } from '../dates';
import type { Goals } from '../model/v5';
import type { AdaptivePlan } from '../model/reviews';
import type { weeklySummary } from './weekly';
import { carbsLeft } from './nutrition';

// Experimental product parameters for synthetic histories only. No kg-to-kcal
// conversion. No training credit. Keep them out of normal and native builds.
export const adaptiveLab =
  import.meta.env.MODE === 'adaptive-lab' && import.meta.env.VITE_MOMENTUM_DB === 'momentum-gym-v8-lab';
const tolerance = 0.1;
const step = 100;
type History = ReturnType<typeof weeklySummary>;
export type Reason =
  'coverage' | 'gaps' | 'eligibility' | 'intake' | 'volatile' | 'onTrack' | 'wait' | 'limit' | 'kept';
export type Proposal = {
  kind: 'change';
  day: DateKey;
  from: Goals;
  kcal: number;
  difference: number;
  // Unset or fixed macros are never silently changed.
  carbs: number | null;
};
export type Result = Proposal | { kind: Reason };

export function assess(day: DateKey, plan: AdaptivePlan, goal: Goals | undefined, history: History): Result {
  if (plan.checked > day || addDays(plan.checked, 90) < day) return { kind: 'eligibility' };
  if (plan.kept === startOfWeek(day)) return { kind: 'kept' };
  const kcal = goal?.targets.kcal;
  if (!goal || !kcal || kcal < 1800 || kcal > 3600) return { kind: 'limit' };
  const { trend, meanKcal, count, weeks } = history;
  if (history.recurring) return { kind: 'gaps' };
  if (count < 3 || trend === null || meanKcal === null) return { kind: 'coverage' };
  const recent = weeks.slice(-count);
  const kg = recent.map((w) => w.kg!);
  if (
    kg.some((weight) => {
      const bmi = (weight * 10000) / (plan.cm * plan.cm);
      return !Number.isFinite(bmi) || bmi < 20 || bmi >= 30;
    })
  )
    return { kind: 'eligibility' };
  const slopes = kg.slice(1).map((v, i) => v - kg[i]!);
  if (slopes.some((d) => Math.abs(d) > 0.75) || Math.max(...slopes) - Math.min(...slopes) > 0.6)
    return { kind: 'volatile' };
  if (
    Math.abs(meanKcal - kcal) > kcal * 0.05 ||
    recent.slice(-2).some((week) => Math.abs(week.average! - kcal) > kcal * 0.1)
  )
    return { kind: 'intake' };
  const intended = plan.pace / 1000;
  const error = trend - intended;
  if (Math.abs(error) <= tolerance + 1e-8) return { kind: 'onTrack' };
  const direction = Math.sign(error);
  if (!slopes.slice(-2).every((d) => (d - intended) * direction > tolerance + 1e-8)) return { kind: 'wait' };
  const next = kcal - direction * step;
  if (next < 1800 || next > 3600) return { kind: 'limit' };
  const { protein, fat, carbs } = goal.targets;
  const left = carbsLeft(next, protein ?? 0, fat ?? 0);
  if (left < 0) return { kind: 'limit' };
  const all = protein !== undefined && fat !== undefined && carbs !== undefined;
  const difference = carbs === undefined ? 0 : Math.round((left - carbs) * 4);
  const conflict = all ? difference !== 0 : difference < 0;
  return {
    kind: 'change',
    from: goal,
    day,
    kcal: next,
    difference: conflict ? difference : 0,
    carbs: conflict ? left : null,
  };
}
