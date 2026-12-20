import { describe, expect, it } from 'vitest';
import { addDays } from '../dates';
import type { GymSetRecord, MuscleShare } from '../model';
import { exerciseTrends } from './trend';
import { gymStatus, groupLine } from './state';
import { exerciseDays, percentChange } from './performance';
import { exerciseDayInputs } from '../../storage/services/gymService';
import { workoutPlaces } from './workoutOrder';

const bench = 'ex_bench_press', push = 'ex_push_up';
const chest: MuscleShare[] = [{ muscle:'chest', share:70 }, { muscle:'triceps', share:20 }, { muscle:'shoulders', share:10 }];
const prior: MuscleShare[] = [{ muscle:'chest', share:60 }, { muscle:'triceps', share:25 }, { muscle:'core', share:15 }];
function set(n: number, order: number, kg: number, fields:Partial<GymSetRecord> = {}): GymSetRecord {
  const date = addDays('2026-11-02', n);
  return { id:n+'-'+order, date, sessionId:'s'+n, createdAt:date+'T12:00:00Z', order, reps:6,
    weightGrams:kg*1000, exerciseId:bench, shares:chest, ...fields };
}
function before(day:number, order=0) {
  return set(day, order, 0, {exerciseId:push, shares:prior, loadType:'bodyweight'});
}
function trial(values:number[], from:number) {
  return values.flatMap((v,i) => i>=from ? [before(i),before(i,1),before(i,2),set(i,3,v)] : [set(i,0,v)]);
}
function pipeline(rows:GymSetRecord[]) {
  const places = workoutPlaces(rows.map(({sessionId:id, date, createdAt}) => ({ id,date,createdAt,performedAt:createdAt })));
  const { inputs } = exerciseDayInputs(rows,places,()=>75000);
  const days = exerciseDays(inputs, { topSets:3, repsDivisor:30 });
  const trends = exerciseTrends(days);
  return { rows, places, days, trends, series:trends.find(t=>t.exerciseId===bench)! };
}
const changed = [100,100,100,100,90,89];
describe('Original trend with a change in exercise order', () => {
  it('counts all six days and propagates the drop to the group line and body', () => {
    const {trends,series} = pipeline(trial(changed,4));
    expect(series.sessions).toBe(6);
    expect(percentChange(series.ratio)).toBeCloseTo(-10);
    expect(groupLine(trends,'chest').slice(-1)[0]?.value).toBeCloseTo(-10);
    expect(gymStatus(trends,'2026-11-07',[]).muscles.find(m=>m.muscle==='chest')?.state).toBe('falling');
  });
});
