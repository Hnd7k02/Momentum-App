// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../components/Toast';
import { setClock } from '../../core/clock';
import { addDays } from '../../core/dates';
import { comparableTrend, workoutContexts } from '../../core/gym/comparable';
import { exerciseDays, percentChange } from '../../core/gym/performance';
import { exerciseTrends } from '../../core/gym/trend';
import { workoutPlaces } from '../../core/gym/workoutOrder';
import type { GymSetRecord, MuscleShare } from '../../core/model';
import { I18nProvider } from '../../i18n/I18nProvider';
import { exerciseDayInputs } from '../../storage/services/gymService';
import { mount, type Mounted } from '../../test/dom';
import { ExerciseDetail } from './ExerciseDetail';
import { METRIC } from './fixtures/overview';

const correctOrder = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock('../../storage/services/reviews', () => ({ correctOrder }));

/**
 * «Wie wird verglichen?»: everything about the comparison stands in one
 * panel at the foot of the exercise's card — closed until someone asks, and
 * with every function it had when it stood open.
 */

const BENCH = 'ex_bench_press';
const chest: MuscleShare[] = [
  { muscle: 'chest', share: 70 },
  { muscle: 'triceps', share: 30 },
];
const dayOf = (week: number) => addDays('2026-10-12', 7 * week);

function set(week: number, order: number, fields: Partial<GymSetRecord>): GymSetRecord {
  const date = dayOf(week);
  return {
    id: `${week}-${order}`, date, sessionId: `s${week}`, createdAt: `${date}T12:00:00Z`, order,
    reps: 6, weightGrams: 80_000, exerciseId: BENCH, shares: chest, ...fields,
  };
}

/** Five weeks of the bench press; in the last but one, two sets of push-ups stood before it. */
const rows = [80, 80, 80, 60, 82.5].flatMap((kg, week) => [
  ...(week === 3 ? [0, 1].map((order) => set(week, order, { exerciseId: 'ex_push_up', loadType: 'bodyweight', weightGrams: 0 })) : []),
  set(week, 2, { weightGrams: kg * 1000 }),
]);

function detail() {
  const places = workoutPlaces(rows.map(({ sessionId: id, date, createdAt }) => ({ id, date, createdAt, performedAt: createdAt })));
  const { inputs } = exerciseDayInputs(rows, places, () => 75_000);
  const days = exerciseDays(inputs, METRIC);
  const { result, comparison } = comparableTrend(
    exerciseTrends(days).find((trend) => trend.exerciseId === BENCH)!,
    workoutContexts(rows, places),
  );
  return (
    <I18nProvider language="de" setLanguage={() => undefined}>
      <ToastProvider>
        <ExerciseDetail
          name="Bankdrücken"
          days={days.filter((day) => day.exerciseId === BENCH).reverse()}
          trend={result}
          change={percentChange(result.ratio)}
          comparison={comparison}
          exerciseName={(id) => (id === 'ex_push_up' ? 'Liegestütz' : id)}
          onClose={() => undefined}
        />
      </ToastProvider>
    </I18nProvider>
  );
}

let mounted: Mounted | null = null;
beforeEach(async () => {
  setClock({ now: () => new Date(2026, 10, 10, 12, 0, 0) });
  mounted = await mount(detail());
});
afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
  correctOrder.mockClear();
  setClock(null);
});

const find = <T extends HTMLElement>(selector: string) => mounted!.container.querySelector<T>(selector);
const tap = (element: HTMLElement) => act(async () => element.click());
const toggle = () => find<HTMLButtonElement>('.order-toggle')!;
const option = (label: string) =>
  [...mounted!.container.querySelectorAll<HTMLButtonElement>('.segmented__option')].find((button) => button.textContent === label)!;
/** The words, a no-break space read as a space. */
const words = (selector: string) => find(selector)!.textContent!.replace(/\u00a0/g, ' ');

describe('«Wie wird verglichen?» at the foot of an exercise', () => {
  it('is closed at first, opens at a tap and closes again', async () => {
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(find('.order-panel')).toBeNull();
    await tap(toggle());
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(toggle().getAttribute('aria-controls')).toBe(find('.order-panel')!.id);
    await tap(toggle());
    expect(find('.order-panel')).toBeNull();
  });

  it('names the days the figure is made of, and shows every day with its place', async () => {
    await tap(toggle());
    // The fourth week stood after other work: it is none of the compared days.
    expect(words('.order-review')).toContain('Verglichene Tage: 12. Okt., 19. Okt., 26. Okt., 9. Nov.');
    const days = [...mounted!.container.querySelectorAll('.order-track button')];
    expect(days.map((day) => day.getAttribute('data-separate'))).toEqual(['false', 'false', 'false', 'true', 'false']);
    expect(words('.order-panel')).toContain('Jeder Punkt ist der Trend bis zu dieser Einheit');
    expect(words('.order-panel')).toContain('Der Wert einer Übung ist das Mittel');
  });

  it('says of a chosen day what stood before, and lets it be corrected there', async () => {
    await tap(toggle());
    await tap(mounted!.container.querySelectorAll<HTMLButtonElement>('.order-track button')[3]!);
    expect(words('.order-chosen')).toContain('2. November');
    expect(words('.order-chosen')).toContain('2 × Liegestütz');
    const select = find<HTMLSelectElement>('.order-chosen select')!;
    expect(select.value).toBe('auto');
    await act(async () => {
      select.value = 'no';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(correctOrder).toHaveBeenCalledWith('s3', BENCH, 'no');
  });

  it('compares every session where that is chosen, and the caption says so once it is folded away', async () => {
    expect(words('.gym-detail__caption')).toBe('Letzte 2 Einheiten gegen die 2 davor');
    await tap(toggle());
    await tap(option('Alle Einheiten'));
    expect(find('.order-track')).toBeNull();
    await tap(toggle());
    expect(words('.gym-detail__caption')).toBe('Alle Einheiten · Letzte 2 Einheiten gegen die 3 davor');
    await tap(toggle());
    await tap(option('Krafttrend'));
    expect(words('.gym-detail__caption')).toBe('Letzte 2 Einheiten gegen die 2 davor');
  });
});
