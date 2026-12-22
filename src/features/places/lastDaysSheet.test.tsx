// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetBackLayers } from '../../app/backLayer';
import { WeightUnitProvider } from '../../app/useWeights';
import { forgetPress } from '../../components/pressOrigin';
import { forgetDrafts } from '../../components/sheetDraft';
import { ToastOutlet, ToastProvider } from '../../components/Toast';
import { setClock } from '../../core/clock';
import type { TrainingPlanRecord } from '../../core/model';
import { I18nProvider } from '../../i18n/I18nProvider';
import { closeDatabase, deleteDatabase } from '../../storage/db';
import { gymSessionsRepository, settingsRepository } from '../../storage/repositories';
import { applyOnboarding } from '../../storage/services/configurationService';
import {
  addSet,
  createSession,
  draftFromPlan,
  ensureExerciseCatalogue,
  finishSession,
  startSessionFromDraft,
} from '../../storage/services/gymService';
import { createTrainingPlan } from '../../storage/services/trainingPlanService';
import { mount, type Mounted } from '../../test/dom';
import { FakeHistory } from '../../test/history';
import { LastDaysSheet } from './LastDaysSheet';

/**
 * «Letzte 7 Tage» with more than one workout on a day (D250).
 *
 * A day's name says how many workouts it holds; each of them is a row that
 * opens it, in the order they began, and beneath them — or alone, on a day
 * without one — the plans and «Freies Training» begin another: a workout
 * of its own, unless one of the day runs — that one goes on, and the sheet
 * says so before the tap as the workout does after it.
 * A day before the setup offers nothing.
 */

/**
 * Set up on Friday 9 October, read on Wednesday 14 October: two days of
 * the seven lie before the setup.
 */
const YESTERDAY = '2026-10-13';
const MONDAY = '2026-10-12';
let mounted: Mounted | null = null;
let shut = 0;
const realHistory = window.history;

beforeEach(async () => {
  await deleteDatabase();
  setClock({ now: () => new Date(2026, 9, 9, 9, 0, 0) });
  await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
  await ensureExerciseCatalogue();
  setClock({ now: () => new Date(2026, 9, 14, 9, 0, 0) });
  Object.defineProperty(window, 'history', { value: new FakeHistory(), configurable: true });
  resetBackLayers();
  forgetDrafts();
  forgetPress();
  shut = 0;
});

afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
  await quiet(4);
  document.body.innerHTML = '';
  Object.defineProperty(window, 'history', { value: realHistory, configurable: true });
  setClock(null);
  await closeDatabase();
});

async function until(ok: () => boolean, rounds = 120): Promise<void> {
  for (let i = 0; i < rounds && !ok(); i += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
  }
}
const quiet = (rounds = 30) => until(() => false, rounds);

/** The Sixpack-Workout's row, between the plans and the free workout. */
const SIX = 'Sixpack-Workout | Nicht gemacht';
const SIX_EN = 'Six-pack workout | Not done';

const plain = (text: string | null | undefined): string => (text ?? '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
const sheet = () => document.querySelector<HTMLElement>('.last-days');
const workout = () => document.querySelector<HTMLElement>('.workout');
const day = (date: string) => document.querySelector<HTMLButtonElement>(`.last-days__day[data-date="${date}"]`)!;
/** What the chosen day lists, in its order: each row's name and what it says beneath, and the headings between. */
const listed = () =>
  [...(document.querySelector('.last-days .plan-chooser')?.children ?? [])].map((child) =>
    child.classList.contains('plan-chooser__label')
      ? `# ${plain(child.textContent)}`
      : child.classList.contains('last-days__closed')
        ? `! ${plain(child.textContent)}`
        : `${plain(child.querySelector('.plan-choice__name')?.textContent)} | ${plain(child.querySelector('.plan-choice__meta')?.textContent)}`,
  );

async function showSheet(language: 'de' | 'en' = 'de') {
  mounted = await mount(
    <I18nProvider language={language} setLanguage={() => undefined}>
      <WeightUnitProvider unit="kg">
        <ToastProvider>
          <LastDaysSheet
            open
            onClose={() => {
              shut += 1;
            }}
          />
          <ToastOutlet />
        </ToastProvider>
      </WeightUnitProvider>
    </I18nProvider>,
  );
  await until(() => document.querySelector('.last-days__day') !== null);
  await quiet(6);
}

/** A workout of `date`, begun at `hour`, with `sets` sets of its exercise, ended. */
async function logged(date: string, hour: number, sets: number, plan?: TrainingPlanRecord) {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  setClock({ now: () => new Date(y, m - 1, d, hour, 0, 0) });
  const session = plan ? await startSessionFromDraft(draftFromPlan(plan), date, date) : await createSession(date, date);
  for (let n = 0; n < sets; n += 1) {
    await addSet({ sessionId: session.id, exerciseId: plan?.exercises[0]?.exerciseId ?? 'ex_lateral_raise', reps: 12, weightGrams: 10_000 }, date);
  }
  await finishSession(session.id, date);
  setClock({ now: () => new Date(2026, 9, 14, 9, 0, 0) });
  return session;
}

/** A workout of `date`, typed in today (14 October) at `hour`: it began on the day it was typed. Ended. */
async function enteredLater(date: string, hour: number, sets: number, plan?: TrainingPlanRecord) {
  const typed = '2026-10-14';
  setClock({ now: () => new Date(2026, 9, 14, Math.floor(hour), (hour % 1) * 60, 0) });
  const session = plan ? await startSessionFromDraft(draftFromPlan(plan), date, typed) : await createSession(date, typed);
  for (let n = 0; n < sets; n += 1) {
    await addSet({ sessionId: session.id, exerciseId: plan?.exercises[0]?.exerciseId ?? 'ex_lateral_raise', reps: 12, weightGrams: 10_000 }, typed);
  }
  await finishSession(session.id, typed);
  setClock({ now: () => new Date(2026, 9, 14, 9, 0, 0) });
  return session;
}

describe('«Letzte 7 Tage» (D250)', () => {
  it('says in a day’s name how many workouts it holds', async () => {
    const pull = await createTrainingPlan({ name: 'Pull', exercises: [{ exerciseId: 'ex_lat_pulldown' }] });
    await logged(YESTERDAY, 17, 4, pull);
    await logged(YESTERDAY, 19, 3);
    await logged(MONDAY, 18, 2);
    await showSheet();
    expect(day(YESTERDAY).getAttribute('aria-label')).toBe('Dienstag, 13. Oktober, mit 2 Trainings');
    expect(day(MONDAY).getAttribute('aria-label')).toBe('Montag, 12. Oktober, mit Training');
    expect(day('2026-10-11').getAttribute('aria-label')).toBe('Sonntag, 11. Oktober');
    expect([...document.querySelectorAll('.last-days__day[data-has]')].map((element) => element.getAttribute('data-date'))).toEqual([MONDAY, YESTERDAY]);
  });

  it('lists every workout of the day in the order it began, and offers another beneath them', async () => {
    const pull = await createTrainingPlan({ name: 'Pull', exercises: [{ exerciseId: 'ex_lat_pulldown' }] });
    // Stored the evening's first: the order is the one they began in.
    await logged(YESTERDAY, 19, 3);
    await logged(YESTERDAY, 17, 4, pull);
    await showSheet();
    expect(day(YESTERDAY).getAttribute('aria-pressed')).toBe('true');
    expect(listed()).toEqual([
      'Pull | 4 Sätze',
      'Freies Training | 3 Sätze',
      '# Noch ein Training',
      'Pull | 1 Übung',
      SIX,
      'Freies Training | ',
    ]);
  });

  it('tells two workouts of one name apart by the time they began', async () => {
    await logged(YESTERDAY, 7, 2);
    await logged(YESTERDAY, 19, 1);
    await showSheet('en');
    expect(listed()).toEqual([
      'Free workout | 2 sets · started at 07:00',
      'Free workout | 1 set · started at 19:00',
      '# Another workout',
      SIX_EN,
      'Free workout | ',
    ]);
    expect(day(YESTERDAY).getAttribute('aria-label')).toBe('Tuesday 13 October, with 2 workouts');
  });

  it('names no clock time of another day: a workout entered later says its place in the day instead (D250)', async () => {
    // One begun on its day at 07:00; two typed in today, the 14th, for the 13th.
    await logged(YESTERDAY, 7, 2);
    await enteredLater(YESTERDAY, 8, 1);
    await enteredLater(YESTERDAY, 8.5, 3);
    await showSheet();
    // In the order they began: the 13th's own first, then the two in the order they were typed.
    expect(listed()).toEqual([
      'Freies Training | 2 Sätze · begonnen um 07:00',
      'Freies Training | 1 Satz · Training 2 von 3',
      'Freies Training | 3 Sätze · Training 3 von 3',
      '# Noch ein Training',
      SIX,
      'Freies Training | ',
    ]);
    // In English too; and where the name is the day's only one, nothing is needed.
    await mounted?.unmount();
    mounted = null;
    const pull = await createTrainingPlan({ name: 'Pull', exercises: [{ exerciseId: 'ex_lat_pulldown' }] });
    await enteredLater(MONDAY, 9, 2, pull);
    await enteredLater(MONDAY, 10, 1, pull);
    await enteredLater(MONDAY, 11, 1);
    await showSheet('en');
    await act(async () => day(MONDAY).click());
    expect(listed()).toEqual([
      'Pull | 2 sets · workout 1 of 3',
      'Pull | 1 set · workout 2 of 3',
      'Free workout | 1 set',
      '# Another workout',
      'Pull | 1 exercise',
      SIX_EN,
      'Free workout | ',
    ]);
  });

  it('offers the plans and «Freies Training» alone on a day without a workout, and nothing on a day before the setup', async () => {
    await createTrainingPlan({ name: 'Pull', exercises: [{ exerciseId: 'ex_lat_pulldown' }] });
    await showSheet();
    expect(listed()).toEqual(['Pull | 1 Übung', SIX, 'Freies Training | ']);
    await act(async () => day('2026-10-08').click());
    expect(document.querySelector('.last-days .plan-chooser')).toBeNull();
    expect(plain(document.querySelector('.last-days__closed')?.textContent)).toBe(
      'An diesem Tag war Momentum noch nicht eingerichtet. Für ihn lässt sich nichts eintragen.',
    );
    expect(document.querySelectorAll('.last-days .plan-choice')).toHaveLength(0);
  });

  it('takes a forgotten Sixpack-Workout for the chosen day, and says it like any training', async () => {
    await showSheet();
    await act(async () => day(MONDAY).click());
    const row = () => [...document.querySelectorAll<HTMLButtonElement>('.last-days .plan-choice')].find((entry) => plain(entry.textContent).startsWith('Sixpack-Workout'))!;
    expect(plain(row().textContent)).toBe('Sixpack-WorkoutNicht gemacht');
    await act(async () => row().click());
    expect(plain(document.querySelector('.six-day')?.textContent)).toBe('Der Eintrag gilt für Montag, 12. Oktober.');
    await act(async () => {
      const slider = document.querySelector<HTMLInputElement>('#six-rating')!;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(slider, '7');
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => document.querySelector<HTMLButtonElement>('.sheet:has(.six-form) .button--primary')!.click());
    await until(() => document.querySelector('.six-form') === null && plain(row().textContent).includes('7/10'));
    // Back on the day it was entered for, with the day's mark.
    expect(plain(row().textContent)).toBe('Sixpack-WorkoutGemacht · 7/10');
    expect(day(MONDAY).getAttribute('aria-pressed')).toBe('true');
    expect(day(MONDAY).getAttribute('aria-label')).toBe('Montag, 12. Oktober, mit Training');
    expect((await settingsRepository.getOrCreate()).sixPackRatings).toEqual({ [MONDAY]: 7 });
    expect(shut).toBe(0);
  });

  it('opens a workout of the day from its row', async () => {
    const first = await logged(YESTERDAY, 9, 2);
    await logged(YESTERDAY, 19, 1);
    await showSheet();
    await act(async () => document.querySelector<HTMLButtonElement>(`.last-days .plan-choice[data-session="${first.id}"]`)!.click());
    await until(() => document.querySelectorAll('.workout-card .workout-set--done').length === 2);
    expect(shut).toBe(1);
    expect(document.querySelectorAll('.workout-card .workout-set--done')).toHaveLength(2);
    // The workout of another day names its day.
    expect(plain(document.querySelector('.workout-stage__day')?.textContent)).toBe('Dienstag, 13. Oktober');
  });

  it('begins a workout of its own for the day with «Freies Training», beside the ones it has', async () => {
    const first = await logged(YESTERDAY, 9, 2);
    await showSheet();
    await act(async () => document.querySelector<HTMLButtonElement>('.last-days .plan-choice[data-free]')!.click());
    await until(() => workout() !== null);
    await quiet(6);
    // A draft of its own, on the chosen day: nothing of the morning in it, and nothing stored.
    expect(document.querySelectorAll('.workout-card .workout-set--done')).toHaveLength(0);
    expect(plain(document.querySelector('.workout-stage__day')?.textContent)).toBe('Dienstag, 13. Oktober');
    expect((await gymSessionsRepository.listByDate(YESTERDAY)).map((session) => session.id)).toEqual([first.id]);
    expect(sheet()).not.toBeNull();
  });

  it('continues the workout of the day that runs when a plan or «Freies Training» is chosen beneath it, and says so', async () => {
    const pull = await createTrainingPlan({ name: 'Pull', exercises: [{ exerciseId: 'ex_lat_pulldown' }] });
    // Typed in today for yesterday, and never ended.
    const typed = '2026-10-14';
    const running = await createSession(YESTERDAY, typed);
    await addSet({ sessionId: running.id, exerciseId: 'ex_lateral_raise', reps: 12, weightGrams: 10_000 }, typed);
    await showSheet();
    // The words over the choices say before the tap what it will do: no promise of another.
    expect(listed()).toEqual([
      'Freies Training | 1 Satz',
      '# An diesem Tag läuft noch ein Training. Was du hier wählst, setzt es fort – ein weiteres beginnt nach «Beenden».',
      'Pull | 1 Übung',
      SIX,
      'Freies Training | ',
    ]);
    await act(async () => document.querySelector<HTMLButtonElement>(`.last-days .plan-choice[data-plan="${pull.id}"]`)!.click());
    await until(() => document.querySelectorAll('.workout-card .workout-set--done').length === 1 && document.querySelector('.toast') !== null);
    await quiet(6);
    expect(shut).toBe(1);
    expect(plain(document.querySelector('.toast .toast__message')?.textContent)).toBe('An diesem Tag läuft schon ein Training. Es geht dort weiter.');
    expect(plain(document.querySelector('.workout-stage__day')?.textContent)).toBe('Dienstag, 13. Oktober');
    expect((await gymSessionsRepository.listByDate(YESTERDAY)).map((session) => session.id)).toEqual([running.id]);
  });

  it('says over the choices that a workout of the day runs only while one does: ended, they offer another again', async () => {
    const typed = '2026-10-14';
    // An ended one, and one typed in today for yesterday and never ended.
    await logged(YESTERDAY, 7, 2);
    const running = await createSession(YESTERDAY, typed);
    await addSet({ sessionId: running.id, exerciseId: 'ex_lateral_raise', reps: 12, weightGrams: 10_000 }, typed);
    await showSheet('en');
    expect(listed()).toEqual([
      'Free workout | 2 sets · started at 07:00',
      'Free workout | 1 set · workout 2 of 2',
      '# A workout of this day is still running. What you choose here continues it – another one begins after “Finish”.',
      SIX_EN,
      'Free workout | ',
    ]);

    await mounted?.unmount();
    mounted = null;
    await finishSession(running.id, typed);
    await showSheet('en');
    expect(listed()).toEqual([
      'Free workout | 2 sets · started at 07:00',
      'Free workout | 1 set · workout 2 of 2',
      '# Another workout',
      SIX_EN,
      'Free workout | ',
    ]);
  });
});
