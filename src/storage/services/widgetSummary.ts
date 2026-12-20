import { weekTargetOn } from '../../core/config/closure';
import { startOfWeek, type DateKey } from '../../core/dates';
import { sum } from '../../core/food/nutrition';
import type { Summary } from '../../ios/bridge';
import { configSnapshotsRepository, gymSessionsRepository } from '../repositories';
import { loadWidgetFood } from './foodService';
import { loadRunningWorkout } from './gymService';

// Read only the active week and today's food. The bridge never needs the
// full diary, product library, personal weights, exercise names or set IDs.
export async function loadWidgetSummary(day: DateKey): Promise<Summary> {
  const monday = startOfWeek(day);
  const [sessions, config, workout, { rows, goal }] = await Promise.all([
    gymSessionsRepository.listByDateRange(monday, day),
    configSnapshotsRepository.list(),
    loadRunningWorkout(day),
    loadWidgetFood(day),
  ]);
  const target = weekTargetOn(config, monday);
  const calories = sum(rows, 'kcal');
  return {
    day,
    days: new Set(sessions.map(session => session.date)).size,
    ...(target === null ? {} : { target }),
    active: workout !== null,
    kcal: calories.partial ? null : Math.round(calories.value),
    ...(goal && goal > 0 ? { goal } : {}),
  };
}
