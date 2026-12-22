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
import { gymSessionsRepository, gymSetsRepository } from '../../storage/repositories';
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
import { mount, quiet, until, type Mounted } from '../../test/dom';
import { FakeHistory } from '../../test/history';
import { useTrainingLauncher } from './useTrainingLauncher';

/**
 * «Training starten», wherever it stands (D250, replacing "a day has one
 * workout" of D128, D233 and D239).
 *
 * A running workout of the day goes on and nothing is asked; otherwise the
 * chooser asks — the plans, «Freies Training», and under «Heute» the
 * day's ended workouts, each a row that opens it — and a choice begins a
 * workout of its own, created with its first set. Without a plan and with
 * nothing ended today a free workout opens at once.
 */

const DAY = '2026-10-14';
let mounted: Mounted | null = null;
let launcher: ReturnType<typeof useTrainingLauncher> | null = null;
const realHistory = window.history;

function Host({ date }: { date: string }) {
  const own = useTrainingLauncher({ date, onClosed: () => undefined });
  launcher = own;
  return <>{own.overlay}</>;
}

beforeEach(async () => {
  await deleteDatabase();
  setClock({ now: () => new Date(2026, 9, 7, 9, 0, 0) });
  await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
  await ensureExerciseCatalogue();
  setClock({ now: () => new Date(2026, 9, 14, 9, 0, 0) });
  Object.defineProperty(window, 'history', { value: new FakeHistory(), configurable: true });
  resetBackLayers();
  forgetDrafts();
  forgetPress();
  launcher = null;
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

async function host(language: 'de' | 'en' = 'de', date: string = DAY) {
  mounted = await mount(
    <I18nProvider language={language} setLanguage={() => undefined}>
      <WeightUnitProvider unit="kg">
        <ToastProvider>
          <Host date={date} />
          <ToastOutlet />
        </ToastProvider>
      </WeightUnitProvider>
    </I18nProvider>,
  );
}

const plain = (text: string | null | undefined): string => (text ?? '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
const chooser = () => document.querySelector<HTMLElement>('.plan-chooser');
const workout = () => document.querySelector<HTMLElement>('.workout');
const progress = () => plain(document.querySelector('.workout-stage__progress')?.textContent);
/** Which workout stands, and the exercise on its stage — not what its head counts beside the name. */
const standing = () => `${progress().split(' · ')[0]} | ${plain(document.querySelector('.workout-stage__name')?.textContent)}`;
const doneRows = () => document.querySelectorAll('.workout-card .workout-set--done').length;
const toastText = () => document.querySelector('.toast .toast__message')?.textContent ?? null;
/** What the chooser lists, in its order: each row's name and what it says beneath, and the headings between. */
const listed = () =>
  [...chooser()!.children].map((child) =>
    child.classList.contains('plan-chooser__label')
      ? `# ${plain(child.textContent)}`
      : `${plain(child.querySelector('.plan-choice__name')?.textContent)} | ${plain(child.querySelector('.plan-choice__meta')?.textContent)}`,
  );

/** The plan that carries a word over its name, and the word. */
const due = (): string[] | null => {
  const words = document.querySelector<HTMLElement>('.plan-choice__due');
  return words && [plain(words.closest('.plan-choice')?.querySelector('.plan-choice__name')?.textContent), plain(words.textContent)];
};

async function start() {
  await act(async () => launcher!.start());
  await until(() => chooser() !== null || workout() !== null);
  await quiet(6);
}

/** «Freies Training», from the chooser. */
async function free() {
  await act(async () => document.querySelector<HTMLButtonElement>('.plan-choice--free')!.click());
  await until(() => workout() !== null);
}
const searching = () => document.querySelector('.gym-picker__row') !== null;

async function plan(name: string, exerciseIds: string[]): Promise<TrainingPlanRecord> {
  return createTrainingPlan({ name, exercises: exerciseIds.map((exerciseId) => ({ exerciseId })) });
}

/** A workout of the day, begun at `hour`, with `sets` bench sets — ended unless it is to run. */
async function workoutAt(
  hour: number,
  sets: number,
  options: { plan?: TrainingPlanRecord; running?: boolean; date?: string } = {},
) {
  const date = options.date ?? DAY;
  setClock({ now: () => new Date(2026, 9, 14, hour, 0, 0) });
  const session = options.plan ? await startSessionFromDraft(draftFromPlan(options.plan), date, DAY) : await createSession(date, DAY);
  for (let n = 0; n < sets; n += 1) {
    await addSet({ sessionId: session.id, exerciseId: options.plan?.exercises[0]?.exerciseId ?? 'ex_bench_press', reps: 8, weightGrams: 60_000 }, DAY);
  }
  if (!options.running) await finishSession(session.id, DAY);
  setClock({ now: () => new Date(2026, 9, 14, 20, 0, 0) });
  return session;
}

describe('«Training starten» (D250)', () => {
  it('asks without a plan too — the Sixpack-Workout can be done on any day — and a free workout stores nothing yet', async () => {
    await host();
    await start();
    expect(workout()).toBeNull();
    expect(listed()).toEqual(['Sixpack-Workout | Heute · Nicht gemacht', 'Freies Training | Ohne Plan, Übungen laufend wählen']);
    await act(async () => document.querySelector<HTMLButtonElement>('.plan-choice--free')!.click());
    await until(() => workout() !== null);
    await quiet(6);
    // An empty free workout says only its name.
    expect(plain(document.querySelector('.workout-stage__name--alone')?.textContent)).toBe('Freies Training');
    expect(await gymSessionsRepository.getAll()).toEqual([]);
  });

  it('asks where there is a plan: the plans and «Freies Training», and no «Heute» on a day with nothing ended', async () => {
    await plan('Pull', ['ex_lat_pulldown', 'ex_barbell_row']);
    await host();
    await start();
    expect(workout()).toBeNull();
    expect(listed()).toEqual([
      // Never started: what it trains stands there by name, and no dot beside it.
      'Pull | 2 Übungen · Rücken',
      'Sixpack-Workout | Heute · Nicht gemacht',
      'Freies Training | Ohne Plan, Übungen laufend wählen',
    ]);
    // One plan has no turn to wait for.
    expect(due()).toBeNull();
  });

  it('puts the plan whose turn it is first, with a word over its name, and leaves the others as they were', async () => {
    const push = await plan('Push', ['ex_bench_press']);
    const pull = await plan('Pull', ['ex_lat_pulldown']);
    const legs = await plan('Beine', ['ex_leg_press']);
    await workoutAt(9, 1, { plan: legs, date: '2026-10-08' });
    await workoutAt(9, 1, { plan: push, date: '2026-10-10' });
    await workoutAt(9, 1, { plan: pull, date: '2026-10-12' });
    await host();
    await start();
    // «Beine» was longest ago; the rest stands as before, the latest first.
    expect(listed().slice(0, 3)).toEqual([
      'Beine | 1 Übung · zuletzt vor 6 Tagen',
      'Pull | 1 Übung · zuletzt vor 2 Tagen',
      'Push | 1 Übung · zuletzt vor 4 Tagen',
    ]);
    expect(due()).toEqual(['Beine', 'Als Nächstes dran']);
  });

  it('says nothing about a turn before a plan was ever started', async () => {
    await plan('Push', ['ex_bench_press']);
    await plan('Pull', ['ex_lat_pulldown']);
    await host();
    await start();
    expect(due()).toBeNull();
  });

  it('begins a free workout with its search, once: closed without a choice, the empty page stands', async () => {
    await host();
    await start();
    await free();
    await until(searching);
    await act(async () => [...document.querySelectorAll<HTMLButtonElement>('.sheet__close')].pop()!.click());
    await until(() => !searching());
    await quiet(10);
    expect(searching()).toBe(false);
    expect(workout()).not.toBeNull();
    expect(await gymSessionsRepository.getAll()).toEqual([]);
  });

  it('opens a free workout that Back put away as it was left, without the search over it', async () => {
    await host();
    await start();
    await free();
    await until(searching);
    await act(async () => document.querySelector<HTMLButtonElement>('.gym-picker__row[data-exercise="ex_bench_press"]')!.click());
    await act(async () => [...document.querySelectorAll<HTMLButtonElement>('.sheet__footer button')].find((button) => plain(button.textContent) === '1 hinzufügen')!.click());
    await until(() => !searching() && progress() !== '');
    await act(async () => window.history.back());
    await until(() => workout() === null);

    await start();
    await free();
    await until(() => progress() !== '');
    await quiet(10);
    expect(standing()).toBe('Freies Training | Bankdrücken');
    expect(searching()).toBe(false);
  });

  it('continues the workout that runs, and asks nothing and says nothing', async () => {
    await plan('Pull', ['ex_lat_pulldown']);
    const running = await workoutAt(9, 2, { running: true });
    await host();
    await start();
    expect(chooser()).toBeNull();
    expect(standing()).toBe('Freies Training | Bankdrücken');
    expect(doneRows()).toBe(2);
    // The dock chose nothing: there is nothing to say about what it opens.
    expect(toastText()).toBeNull();
    expect(searching()).toBe(false);
    expect((await gymSessionsRepository.getAll()).map((session) => session.id)).toEqual([running.id]);
  });

  it('asks again once the workout is ended, with the ended one under «Heute» — without a plan as well', async () => {
    await workoutAt(9, 3);
    await host();
    await start();
    expect(workout()).toBeNull();
    expect(listed()).toEqual(['Sixpack-Workout | Heute · Nicht gemacht', 'Freies Training | Ohne Plan, Übungen laufend wählen', '# Heute', 'Freies Training | 3 Sätze']);
  });

  it('opens an ended workout from its row under «Heute», with its sets, to correct it', async () => {
    const pull = await plan('Pull', ['ex_lat_pulldown']);
    const ended = await workoutAt(9, 2, { plan: pull });
    await host();
    await start();
    expect(listed()).toEqual([
      'Pull | 1 Übung · zuletzt heute',
      'Sixpack-Workout | Heute · Nicht gemacht',
      'Freies Training | Ohne Plan, Übungen laufend wählen',
      '# Heute',
      'Pull | 2 Sätze',
    ]);
    await act(async () => document.querySelector<HTMLButtonElement>(`.plan-choice[data-session="${ended.id}"]`)!.click());
    await until(() => doneRows() === 2 && progress().startsWith('Pull'));
    expect(standing()).toBe('Pull | Latzug');
    expect(doneRows()).toBe(2);
    // Opening it writes nothing: it stays ended until a new set reopens it (D137).
    expect((await gymSessionsRepository.get(ended.id))!.finishedAt).not.toBeNull();
  });

  it('begins a workout of its own with a choice: nothing until its first set, then a session beside the ended one', async () => {
    const pull = await plan('Pull', ['ex_lat_pulldown']);
    const ended = await workoutAt(9, 2, { plan: pull });
    const before = await gymSetsRepository.listBySession(ended.id);
    await host();
    await start();
    await act(async () => document.querySelector<HTMLButtonElement>(`.plan-choice[data-plan="${pull.id}"]`)!.click());
    await until(() => workout() !== null);
    await quiet(6);
    // A draft of its own: no done row of the morning, and nothing stored.
    expect(doneRows()).toBe(0);
    expect(toastText()).toBeNull();
    expect(await gymSessionsRepository.getAll()).toHaveLength(1);

    // Its first set makes a session of its own, on the same day.
    const kg = document.querySelector<HTMLInputElement>('input[aria-label="Gewicht in Kilogramm, Latzug, Satz 1"]')!;
    const reps = document.querySelector<HTMLInputElement>('input[aria-label="Wiederholungen, Latzug, Satz 1"]')!;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    await act(async () => {
      for (const [input, value] of [[kg, '55'], [reps, '10']] as const) {
        input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
        setter.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    await act(async () => document.querySelector<HTMLButtonElement>('button[aria-label="Satz 1 von Latzug bestätigen"]')!.click());
    await until(() => doneRows() === 1);
    await quiet(10);
    const sessions = await gymSessionsRepository.listByDate(DAY);
    expect(sessions).toHaveLength(2);
    const fresh = sessions.find((session) => session.id !== ended.id)!;
    expect(fresh.planId).toBe(pull.id);
    expect(fresh.finishedAt).toBeNull();
    // The ended one is untouched: still ended, its sets as they were.
    expect((await gymSessionsRepository.get(ended.id))!.finishedAt).not.toBeNull();
    expect(await gymSetsRepository.listBySession(ended.id)).toEqual(before);
  });

  it('tells two ended workouts of one name apart by the time they began, in the order they began', async () => {
    await workoutAt(18, 1);
    await workoutAt(7, 4);
    await host();
    await start();
    expect(listed()).toEqual([
      'Sixpack-Workout | Heute · Nicht gemacht',
      'Freies Training | Ohne Plan, Übungen laufend wählen',
      '# Heute',
      'Freies Training | 4 Sätze · begonnen um 07:00',
      'Freies Training | 1 Satz · begonnen um 18:00',
    ]);
  });

  it('says it in English, too', async () => {
    const pull = await plan('Pull', ['ex_lat_pulldown']);
    await workoutAt(9, 2, { plan: pull });
    await workoutAt(11, 1, { plan: pull });
    await host('en');
    await start();
    expect(listed()).toEqual([
      'Pull | 1 exercise · last today',
      'Six-pack workout | Today · Not done',
      'Free workout | No plan, pick exercises as you go',
      '# Today',
      'Pull | 2 sets · started at 09:00',
      'Pull | 1 set · started at 11:00',
    ]);
  });
});

/**
 * Every start for a day goes through the one decision the dock's goes
 * through (D250): a workout of that day that runs is continued, and a start
 * that chose a plan or a free workout says so. Only where none runs does
 * the choice begin a workout of its own.
 */
describe('a plan or a free workout started while one runs (D250)', () => {
  async function opened() {
    await until(() => workout() !== null && doneRows() > 0 && toastText() !== null);
    await quiet(6);
  }

  it('a plan from its card continues the workout that runs, says so, and stores nothing new', async () => {
    const pull = await plan('Pull', ['ex_lat_pulldown']);
    const running = await workoutAt(9, 2, { running: true });
    await host();
    await act(async () => launcher!.startPlan(pull));
    await opened();
    expect(standing()).toBe('Freies Training | Bankdrücken');
    expect(doneRows()).toBe(2);
    expect(toastText()).toBe('Heute läuft schon ein Training. Es geht dort weiter.');
    expect((await gymSessionsRepository.getAll()).map((session) => session.id)).toEqual([running.id]);
  });

  it('«Freies Training» does the same', async () => {
    const pull = await plan('Pull', ['ex_lat_pulldown']);
    const running = await workoutAt(9, 1, { plan: pull, running: true });
    await host();
    await act(async () => launcher!.startFree());
    await opened();
    expect(standing()).toBe('Pull | Latzug');
    expect(doneRows()).toBe(1);
    expect(toastText()).toBe('Heute läuft schon ein Training. Es geht dort weiter.');
    expect((await gymSessionsRepository.getAll()).map((session) => session.id)).toEqual([running.id]);
  });

  it('on another day it is the workout of that day that runs, and the words say «an diesem Tag»', async () => {
    const pull = await plan('Pull', ['ex_lat_pulldown']);
    const yesterday = '2026-10-13';
    // Today's workout runs as well: it is not the one a start for yesterday continues.
    await workoutAt(8, 1, { running: true });
    const running = await workoutAt(9, 2, { running: true, date: yesterday });
    await host('de', yesterday);
    await act(async () => launcher!.startPlan(pull));
    await opened();
    expect(doneRows()).toBe(2);
    expect(toastText()).toBe('An diesem Tag läuft schon ein Training. Es geht dort weiter.');
    expect((await gymSessionsRepository.listByDate(yesterday)).map((session) => session.id)).toEqual([running.id]);
  });

  it('says it in English, too', async () => {
    const pull = await plan('Pull', ['ex_lat_pulldown']);
    await workoutAt(9, 2, { running: true });
    await host('en');
    await act(async () => launcher!.startPlan(pull));
    await opened();
    expect(toastText()).toBe('A workout is already running today. It continues there.');
    await mounted?.unmount();
    mounted = null;
    await workoutAt(9, 1, { running: true, date: '2026-10-12' });
    await host('en', '2026-10-12');
    await act(async () => launcher!.startFree());
    await opened();
    expect(toastText()).toBe('A workout is already running on this day. It continues there.');
  });

  it('once the workout is ended, a plan from its card begins a workout of its own and says nothing', async () => {
    const pull = await plan('Pull', ['ex_lat_pulldown']);
    const ended = await workoutAt(9, 2);
    await host();
    await act(async () => launcher!.startPlan(pull));
    await until(() => workout() !== null);
    await quiet(10);
    expect(standing()).toBe('Pull | Latzug');
    expect(doneRows()).toBe(0);
    expect(toastText()).toBeNull();
    expect((await gymSessionsRepository.getAll()).map((session) => session.id)).toEqual([ended.id]);
  });

  it('once the workout is ended, «Freies Training» begins one of its own and says nothing', async () => {
    const ended = await workoutAt(9, 2);
    await host();
    await act(async () => launcher!.startFree());
    await until(() => workout() !== null);
    await quiet(10);
    expect(doneRows()).toBe(0);
    expect(plain(document.querySelector('.workout-stage__name--alone')?.textContent)).toBe('Freies Training');
    expect(toastText()).toBeNull();
    expect((await gymSessionsRepository.getAll()).map((session) => session.id)).toEqual([ended.id]);
  });
});
