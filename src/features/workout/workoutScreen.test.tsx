// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setClock } from '../../core/clock';
import type { GymSetRecord } from '../../core/model';
import { I18nProvider } from '../../i18n/I18nProvider';
import { ToastOutlet, ToastProvider } from '../../components/Toast';
import { forgetDrafts } from '../../components/sheetDraft';
import { forgetPress } from '../../components/pressOrigin';
import { resetBackLayers } from '../../app/backLayer';
import { stillness } from '../../app/stillness';
import { WeightUnitProvider } from '../../app/useWeights';
import type { WeightUnit } from '../../core/gym/weight';
import { closeDatabase, deleteDatabase, runTransaction, toPromise } from '../../storage/db';
import { gymSessionsRepository, gymSetsRepository, settingsRepository } from '../../storage/repositories';
import { applyOnboarding } from '../../storage/services/configurationService';
import {
  addSet,
  draftFromPlan,
  ensureExerciseCatalogue,
  finishSession,
  loadWorkoutSummary,
  createSession,
  listBodyweight,
  recordBodyweight,
  removeSet,
  startSessionFromDraft,
  toggleWarmUp,
  type SessionDraft,
} from '../../storage/services/gymService';
import { createTrainingPlan, listTrainingPlans } from '../../storage/services/trainingPlanService';
import { eventually, mount, quiet, until, type Mounted } from '../../test/dom';
import { FakeHistory } from '../../test/history';
import { WorkoutScreen } from './WorkoutScreen';

/**
 * The workout against real storage (WP4 block 3a; the queue's cases from
 * WP3, Stage 2).
 *
 * What is new is on top: the row a set is confirmed in starts empty with
 * last time in grey, and only what is typed is stored (K6, D251), a set
 * carries the unit it was typed in (K7), and an exercise is a weight, the
 * body or a hold (K8). What is underneath is the
 * workout it always was: nothing stored before the first set (D128), every
 * action decided from what is stored when its turn comes (D131), an undo
 * that puts back what went, and a session that goes with its last set and
 * comes back as itself (D137).
 */

const WEDNESDAY = '2026-10-14';
const LAST_WEDNESDAY = '2026-10-07';
let mounted: Mounted | null = null;
let closedCount = 0;
let history: FakeHistory;
const realHistory = window.history;

beforeEach(async () => {
  await deleteDatabase();
  // Set up a week ago, so last week's workout has a day it could be written on.
  setClock({ now: () => new Date(2026, 9, 7, 9, 0, 0) });
  await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
  await ensureExerciseCatalogue();
  setClock({ now: () => new Date(2026, 9, 14, 9, 0, 0) });
  closedCount = 0;
  history = new FakeHistory();
  Object.defineProperty(window, 'history', { value: history, configurable: true });
  resetBackLayers();
  forgetDrafts();
  forgetPress();
});

afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
  await quiet(4);
  Object.defineProperty(window, 'history', { value: realHistory, configurable: true });
  setClock(null);
  await closeDatabase();
});

interface OpenProps {
  sessionId?: string | null;
  draft?: SessionDraft | null;
  free?: boolean;
  unit?: WeightUnit;
  language?: 'de' | 'en';
  /** The day the workout is opened for; the Wednesday the tests stand on where none is named. */
  date?: string;
}

const tree = (props: OpenProps) => (
  <I18nProvider language={props.language ?? 'de'} setLanguage={() => undefined}>
    <WeightUnitProvider unit={props.unit ?? 'kg'}>
      <ToastProvider>
        <WorkoutScreen
          sessionId={props.sessionId ?? null}
          draft={props.draft ?? null}
          planName={props.draft ? 'Push' : null}
          free={props.free ?? false}
          date={props.date ?? WEDNESDAY}
          onClose={() => {
            closedCount += 1;
          }}
        />
        <ToastOutlet />
      </ToastProvider>
    </WeightUnitProvider>
  </I18nProvider>
);

async function open(props: OpenProps) {
  mounted = await mount(tree(props));
  await until(() => document.querySelector('.workout__bar') !== null);
  await quiet(6);
}

const plain = (text: string | null | undefined): string => (text ?? '').replace(/ /g, ' ').trim();
const stageName = () => plain(document.querySelector('.workout-stage__name')?.textContent);
const progress = () => plain(document.querySelector('.workout-stage__progress')?.textContent);
const doneRows = () => [...document.querySelectorAll<HTMLElement>('.workout-card .workout-set--done')];
const openRow = () => document.querySelector<HTMLElement>('.workout-card .workout-set--open');
const readFields = (row: HTMLElement, read: (input: HTMLInputElement) => string): string =>
  plain(
    [
      // The sign stands in the box of its number, laid over its field.
      row.querySelector('.workout-set__sign')?.textContent ?? '',
      ...[...row.querySelector('.workout-set__fields')!.querySelectorAll<HTMLElement>('input, .workout-set__unit, .workout-set__times')].map((element) =>
        element instanceof HTMLInputElement ? read(element) : element.textContent,
      ),
    ]
      .join(' ')
      .replace(/ +/g, ' '),
  ).replace(/^([+−]) /, '$1');
/** What stands in a row's fields, with their units. */
const rowText = (row: HTMLElement): string => readFields(row, (input) => input.value);
/** What stands grey in a row: the placeholders of its fields, with their units (D251). */
const greyText = (row: HTMLElement): string => readFields(row, (input) => input.placeholder);
const lastLine = () => plain(document.querySelector('.workout-card__last')?.textContent);
const missing = () => plain(document.querySelector('.workout-card__missing')?.textContent);
const hints = () => [...document.querySelectorAll('.workout-card__hint')].map((element) => plain(element.textContent));
/** The pills under the open row, and one of them by its words. */
const pills = () => [...document.querySelectorAll('.workout-pill')].map((element) => plain(element.textContent));
const pill = (words: string): HTMLButtonElement => {
  const found = [...document.querySelectorAll<HTMLButtonElement>('.workout-pill')].find((element) => plain(element.textContent) === words);
  if (!found) throw new Error(`no pill «${words}»`);
  return found;
};
/** The lists beneath the card by their names, and what stands in one. */
const lists = () => [...document.querySelectorAll('.workout-list')].map((list) => list.getAttribute('aria-label'));
const namesIn = (list: 'Als Nächstes' | 'Erledigt') =>
  [...document.querySelectorAll(`.workout-list[aria-label="${list}"] .workout-row__name`)].map((element) => plain(element.textContent));
/** The buttons at the foot, each by its words — or its name, where it has none — with its weight where it has one. */
const bar = () =>
  [...document.querySelectorAll<HTMLButtonElement>('.workout__bar button')].map((element) => {
    const words = plain(element.textContent) || element.getAttribute('aria-label');
    return element.dataset.weight ? `${words} (${element.dataset.weight})` : words;
  });
const button = (label: string): HTMLButtonElement => {
  const found = document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
  if (!found) throw new Error(`no button ${label}`);
  return found;
};
const hasButton = (label: string) => document.querySelector(`button[aria-label="${label}"]`) !== null;
const field = (label: string): HTMLInputElement => {
  const found = document.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`);
  if (!found) throw new Error(`no field ${label}`);
  return found;
};
const otherRow = (exerciseId: string) => document.querySelector<HTMLButtonElement>(`.workout-row[data-exercise="${exerciseId}"]`);
/** The closing screen, once «Beenden» was tapped with something stored. */
const closing = () => document.querySelector<HTMLElement>('.workout--done');
/** A button by the words on it. */
const worded = (words: string): HTMLButtonElement => {
  const found = [...document.querySelectorAll<HTMLButtonElement>('button')].find((candidate) => plain(candidate.textContent) === words);
  if (!found) throw new Error(`no button «${words}»`);
  return found;
};
const isWorded = (words: string) => [...document.querySelectorAll('button')].some((candidate) => plain(candidate.textContent) === words);
const sheetText = () => plain(document.querySelector('.sheet')?.textContent);
/** The search for an exercise is open. */
const searching = () => document.querySelector('.sheet .gym-search__input') !== null;
const note = (row: HTMLElement) => plain(row.querySelector('.workout-set__note')?.textContent);
const undoButton = () => document.querySelector<HTMLButtonElement>('.toast .toast__action');
const toastText = () => document.querySelector('.toast .toast__message')?.textContent ?? null;

/** Types as a person does: the field takes the focus, then the text. */
function type(input: HTMLInputElement, text: string): void {
  input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  setter.call(input, text);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
/** The field loses the focus — to `next`, or to nothing focusable. */
function leave(input: HTMLInputElement, next: Element | null = null): void {
  input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: next }));
}
/** A tap on `target` while `field` still has the focus: blur first, then the click. */
async function tapAway(from: HTMLInputElement, target: HTMLElement): Promise<void> {
  await act(async () => {
    leave(from, target);
    target.click();
  });
}
/** A finger on `target` while `field` has the focus, as a phone sends it: the press, the blur it brings, then its click. */
async function pressAway(from: HTMLInputElement, target: HTMLElement): Promise<void> {
  await act(async () => {
    target.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    leave(from, target);
    target.click();
  });
}
const click = (target: HTMLElement) => act(async () => target.click());
/** The sessions of the day the workout is on — last week's is history. */
const todaysSessions = async () => (await gymSessionsRepository.getAll()).filter((entry) => entry.date === WEDNESDAY);

async function setsOf(exerciseId: string): Promise<GymSetRecord[]> {
  return (await gymSetsRepository.getAll())
    .filter((set) => set.exerciseId === exerciseId && set.date === WEDNESDAY)
    .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
}

async function planDraft(ids: string[]): Promise<SessionDraft> {
  const plan = await createTrainingPlan({ name: 'Push', exercises: ids.map((exerciseId) => ({ exerciseId })) });
  return draftFromPlan(plan);
}

/** A finished workout a week ago, or on another day of October since: what «Zuletzt» and the grey row read. */
async function lastWeek(exerciseId: string, sets: { reps: number; weightGrams: number; weightUnit?: WeightUnit; seconds?: number }[], day = 7) {
  setClock({ now: () => new Date(2026, 9, day, 18, 0, 0) });
  const session = await startSessionFromDraft(
    { planId: null, exercises: [{ exerciseId, name: exerciseId, order: 0, source: 'extra' }] },
    `2026-10-${String(day).padStart(2, '0')}`,
  );
  for (const set of sets) await addSet({ sessionId: session.id, exerciseId, ...set });
  await finishSession(session.id);
  setClock({ now: () => new Date(2026, 9, 14, 9, 0, 0) });
}

const BENCH_REPS = (n: number) => `Wiederholungen, Bankdrücken, Satz ${n}`;
const BENCH_KG = (n: number) => `Gewicht in Kilogramm, Bankdrücken, Satz ${n}`;
const BENCH_LB = (n: number) => `Gewicht in Pfund, Bankdrücken, Satz ${n}`;
const CONFIRM = (n: number, name = 'Bankdrücken') => `Satz ${n} von ${name} bestätigen`;
/** Types a bench press's row, the weight and then the reps — a row is only what is typed (D251). */
const typeBench = (n: number, load: string, reps: string, unit: 'kg' | 'lb' = 'kg') =>
  act(async () => {
    type(field(unit === 'kg' ? BENCH_KG(n) : BENCH_LB(n)), load);
    type(field(BENCH_REPS(n)), reps);
  });
const FIRST_HINT = 'Trag die Werte ein. Mit «Fertig» oder dem Haken ist der Satz gespeichert.';
const STILL_EMPTY = 'Noch leer: «Wie zuletzt» tippen oder Werte eintragen.';

describe('a workout that is opened', () => {
  it('shows one exercise on its stage, the others by what is left to do, and writes nothing', async () => {
    await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press', 'ex_dip']) });

    expect(stageName()).toBe('Bankdrücken');
    // How much is done, and not where one is: a mark for each exercise, none done yet, one on the stage.
    expect(progress()).toBe('Push · 0 von 3 erledigt');
    expect(document.querySelectorAll('.workout-stage__marks i')).toHaveLength(3);
    expect(document.querySelectorAll('.workout-stage__marks i[data-on]')).toHaveLength(0);
    expect(document.querySelectorAll('.workout-stage__marks i[data-now]')).toHaveLength(1);
    // The distribution a set is logged under, every share by its name.
    expect([...document.querySelectorAll('.workout-legend li')].map((item) => plain(item.textContent))).toEqual(['Brust 70 %', 'Trizeps 20 %', 'Schultern 10 %']);
    expect(document.querySelector('.workout-window')?.getAttribute('aria-label')).toBe('Ausschnitt des Körpers: Brust');
    expect(document.querySelector('.workout-window img')).not.toBeNull();
    expect(lists()).toEqual(['Als Nächstes']);
    expect(namesIn('Als Nächstes')).toEqual(['Schrägbank Kurzhantel', 'Dips']);

    // Passed over is not done: the first one still stands under «Als Nächstes».
    await click(otherRow('ex_incline_press')!);
    expect(stageName()).toBe('Schrägbank Kurzhantel');
    expect(progress()).toBe('Push · 0 von 3 erledigt');
    expect(lists()).toEqual(['Als Nächstes']);
    expect(namesIn('Als Nächstes')).toEqual(['Bankdrücken', 'Dips']);

    await quiet();
    expect(await gymSessionsRepository.getAll()).toEqual([]);
    expect(await gymSetsRepository.getAll()).toEqual([]);
  });

  it('holds whatever draws beneath it still, and lets go when it closes', async () => {
    expect(stillness.isWanted()).toBe(false);
    await open({ free: true });
    expect(stillness.isWanted()).toBe(true);
    await click(button('Zurück'));
    await until(() => closedCount > 0);
    await mounted!.unmount();
    mounted = null;
    expect(stillness.isWanted()).toBe(false);
  });

  it('a free workout without an exercise says what to do', async () => {
    await open({ free: true });
    expect(stageName()).toBe('Freies Training');
    expect(plain(document.querySelector('.workout__body')?.textContent)).toContain('Noch keine Übung');
  });
});

describe('the check of a row with something missing', () => {
  it('puts the caret where it is missing: the sentence lies behind a phone’s keyboard', async () => {
    await open({ draft: await planDraft(['ex_bench_press', 'ex_dip', 'ex_plank']) });
    // An exercise's first row, with nothing in it: its weight comes first.
    await click(button(CONFIRM(1)));
    expect(missing()).toBe('Trag zuerst Gewicht und Wiederholungen ein.');
    expect(document.activeElement).toBe(field(BENCH_KG(1)));
    await act(async () => type(field(BENCH_KG(1)), '80'));
    await click(button(CONFIRM(1)));
    expect(missing()).toBe('Trag zuerst die Wiederholungen ein.');
    expect(document.activeElement).toBe(field(BENCH_REPS(1)));
    await act(async () => type(field(BENCH_KG(1)), ''));
    await act(async () => type(field(BENCH_REPS(1)), '8'));
    await click(button(CONFIRM(1)));
    expect(document.activeElement).toBe(field(BENCH_KG(1)));
    expect(await setsOf('ex_bench_press')).toEqual([]);

    // Nothing added is a set of the body: only its repetitions are missing.
    await typeBench(1, '80', '8');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await click(otherRow('ex_dip')!);
    await click(button(CONFIRM(1, 'Dips')));
    expect(document.activeElement).toBe(field('Wiederholungen, Dips, Satz 1'));
    await click(otherRow('ex_plank')!);
    await click(button(CONFIRM(1, 'Plank')));
    expect(document.activeElement).toBe(field('Sekunden, Plank, Satz 1'));
  });

  it('opens no keyboard over the pills that would fill it', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    await open({ draft: await planDraft(['ex_bench_press']) });
    await click(button(CONFIRM(1)));
    expect(missing()).toBe(STILL_EMPTY);
    expect(document.activeElement).not.toBeInstanceOf(HTMLInputElement);
  });
});

describe('a row starts empty, and last time stands grey in it (D251)', () => {
  it('last time’s set at its place stands grey, and only what is typed is stored', async () => {
    await lastWeek('ex_bench_press', [
      { reps: 8, weightGrams: 80000 },
      { reps: 7, weightGrams: 80000 },
    ]);
    await open({ draft: await planDraft(['ex_bench_press']) });

    expect(lastLine()).toBe('Zuletzt: 80 kg × 8, 7');
    // The fields are empty; last time is their placeholder.
    expect(rowText(openRow()!)).toBe('kg × Wdh.');
    expect(greyText(openRow()!)).toBe('80 kg × 8 Wdh.');
    expect(pills()).toEqual(['Wie zuletzt', '+1 Wdh.', '+2,5 kg']);
    expect(hints()).toEqual([]);
    expect(await todaysSessions()).toEqual([]);

    // The check of a row nobody filled stores nothing, and says how it is filled.
    await click(button(CONFIRM(1)));
    await quiet();
    expect(missing()).toBe(STILL_EMPTY);
    expect(doneRows()).toHaveLength(0);
    expect(await todaysSessions()).toEqual([]);

    // Typed — the grey numbers themselves — and the check stores what was typed.
    await typeBench(1, '80', '8');
    expect(missing()).toBe('');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await quiet();
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps, set.weightUnit])).toEqual([[80000, 8, 'kg']]);
    expect(await todaysSessions()).toHaveLength(1);
    expect(rowText(doneRows()[0]!)).toBe('80 kg × 8 Wdh.');

    // The second row: empty, with last time's second set in grey.
    expect(rowText(openRow()!)).toBe('kg × Wdh.');
    expect(greyText(openRow()!)).toBe('80 kg × 7 Wdh.');
    await typeBench(2, '80', '7');
    await click(button(CONFIRM(2)));
    await until(() => doneRows().length === 2);
    await quiet();
    // As many sets as last time: no row stands by itself; one more is asked for.
    expect(openRow()).toBeNull();
    await click(button('Satz zu Bankdrücken hinzufügen'));
    expect(rowText(openRow()!)).toBe('kg × Wdh.');
    expect(greyText(openRow()!)).toBe('80 kg × 7 Wdh.');
    // The grey numbers are the set before, and the pill says so.
    expect(pills()[0]).toBe('Wie Satz 2');
    await quiet();
    expect(await setsOf('ex_bench_press')).toHaveLength(2);
  });

  it('a row half typed says which field is missing, and with both typed it stores them — never the grey numbers', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    await open({ draft: await planDraft(['ex_bench_press']) });

    await act(async () => type(field(BENCH_REPS(1)), '6'));
    await click(button(CONFIRM(1)));
    await quiet();
    expect(missing()).toBe('Trag zuerst das Gewicht ein.');
    expect(await setsOf('ex_bench_press')).toEqual([]);

    await act(async () => type(field(BENCH_REPS(1)), ''));
    await act(async () => type(field(BENCH_KG(1)), '82,5'));
    await click(button(CONFIRM(1)));
    await quiet();
    expect(missing()).toBe('Trag zuerst die Wiederholungen ein.');
    expect(await setsOf('ex_bench_press')).toEqual([]);

    await act(async () => type(field(BENCH_REPS(1)), '6'));
    await tapAway(field(BENCH_REPS(1)), button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await quiet();
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps])).toEqual([[82500, 6]]);
    expect(rowText(doneRows()[0]!)).toBe('82,5 kg × 6 Wdh.');
  });

  it('a row with nothing grey and something missing says what, and writes nothing', async () => {
    await open({ draft: await planDraft(['ex_bench_press']) });
    expect(rowText(openRow()!)).toBe('kg × Wdh.');
    expect(greyText(openRow()!)).toBe('kg × Wdh.');
    expect(openRow()!.querySelector('input[placeholder]')).toBeNull();
    expect(pills()).toEqual([]);
    expect(hints()).toEqual([FIRST_HINT]);

    await click(button(CONFIRM(1)));
    expect(missing()).toBe('Trag zuerst Gewicht und Wiederholungen ein.');
    await act(async () => type(field(BENCH_REPS(1)), '8'));
    expect(missing()).toBe('');
    await click(button(CONFIRM(1)));
    expect(missing()).toBe('Trag zuerst das Gewicht ein.');
    await quiet();
    expect(await gymSessionsRepository.getAll()).toEqual([]);
    expect(await gymSetsRepository.getAll()).toEqual([]);
  });

  it('a double tap is one set', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }, { reps: 8, weightGrams: 80000 }]);
    await open({ draft: await planDraft(['ex_bench_press']) });
    await typeBench(1, '80', '8');
    await act(async () => {
      button(CONFIRM(1)).click();
      button(CONFIRM(1)).click();
    });
    await until(() => doneRows().length === 1);
    await quiet();
    expect(await setsOf('ex_bench_press')).toHaveLength(1);
  });

  it('speaks English with a point, and says what the grey numbers are', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 62500 }]);
    await open({ draft: await planDraft(['ex_bench_press']), language: 'en' });
    expect(lastLine()).toBe('Last time: 62.5 kg × 8');
    expect(rowText(openRow()!)).toBe('kg × Reps');
    expect(greyText(openRow()!)).toBe('62.5 kg × 8 Reps');
    expect(pills()).toEqual(['As last time', '+1 rep', '+2.5 kg']);

    const [load, reps] = [...openRow()!.querySelectorAll('input')];
    await act(async () => {
      type(load!, '62.5');
      type(reps!, '8');
    });
    await click(openRow()!.querySelector<HTMLButtonElement>('.workout-set__confirm')!);
    await until(() => doneRows().length === 1);
    await click(document.querySelector<HTMLButtonElement>('.workout-add')!);
    expect(greyText(openRow()!)).toBe('62.5 kg × 8 Reps');
    expect(pills()[0]).toBe('As set 1');
  });

  it('a tap into a field marks nothing: the caret stands after the number, and again when the tap ends', async () => {
    const session = await startSessionFromDraft(await planDraft(['ex_bench_press']), WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 12, weightGrams: 82500, weightUnit: 'kg' });
    await open({ sessionId: session.id });
    const select = vi.spyOn(HTMLInputElement.prototype, 'select');
    try {
      const weight = field(BENCH_KG(1));
      expect(weight.type).toBe('text');
      expect(weight.value).toBe('82,5');
      await act(async () => weight.focus());
      expect(document.activeElement).toBe(weight);
      expect([weight.selectionStart, weight.selectionEnd]).toEqual([4, 4]);
      // Safari places its own caret where the finger lifts, after the focus: the end of that tap puts it after the number again.
      weight.setSelectionRange(0, 4);
      await act(async () => {
        document.dispatchEvent(new Event('mouseup', { bubbles: true }));
      });
      expect([weight.selectionStart, weight.selectionEnd]).toEqual([4, 4]);

      // The open row as well, once something is typed in it.
      await act(async () => type(field(BENCH_REPS(2)), '10'));
      await act(async () => field(BENCH_REPS(2)).focus());
      expect([field(BENCH_REPS(2)).selectionStart, field(BENCH_REPS(2)).selectionEnd]).toEqual([2, 2]);
      expect(select).not.toHaveBeenCalled();
    } finally {
      select.mockRestore();
    }
  });
});

describe('a set confirms itself when it was typed (D237, D251)', () => {
  it('typed and left: the set is stored as if its check had been tapped, and the next row stands', async () => {
    await lastWeek('ex_bench_press', [
      { reps: 8, weightGrams: 80000 },
      { reps: 7, weightGrams: 80000 },
    ]);
    await open({ draft: await planDraft(['ex_bench_press']) });
    expect(await todaysSessions()).toEqual([]);

    await typeBench(1, '82,5', '8');
    // «Fertig» on the keyboard: the focus goes to nothing.
    await act(async () => leave(field(BENCH_REPS(1))));
    await until(() => doneRows().length === 1);
    await quiet();
    // The first set made the session (D128), with what was typed.
    expect(await todaysSessions()).toHaveLength(1);
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps, set.weightUnit])).toEqual([[82500, 8, 'kg']]);
    expect(rowText(doneRows()[0]!)).toBe('82,5 kg × 8 Wdh.');
    expect(rowText(openRow()!)).toBe('kg × Wdh.');
    expect(greyText(openRow()!)).toBe('80 kg × 7 Wdh.');
  });

  it('nothing typed: leaving the row writes nothing and says nothing, and its check says what is missing', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    await open({ draft: await planDraft(['ex_bench_press']) });

    // Visited, and left again.
    await act(async () => field(BENCH_KG(1)).dispatchEvent(new FocusEvent('focusin', { bubbles: true })));
    await act(async () => leave(field(BENCH_KG(1))));
    await quiet();
    expect(doneRows()).toHaveLength(0);
    expect(await todaysSessions()).toEqual([]);
    expect(missing()).toBe('');

    // The grey numbers are no set: the check stores nothing.
    await click(button(CONFIRM(1)));
    await quiet();
    expect(missing()).toBe(STILL_EMPTY);
    expect(doneRows()).toHaveLength(0);
    expect(await todaysSessions()).toEqual([]);
  });

  it('from the weight to the reps of the same row writes nothing yet', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    await open({ draft: await planDraft(['ex_bench_press']) });

    await act(async () => type(field(BENCH_KG(1)), '85'));
    await act(async () => leave(field(BENCH_KG(1)), field(BENCH_REPS(1))));
    await quiet();
    expect(doneRows()).toHaveLength(0);
    expect(missing()).toBe('');
    expect(await setsOf('ex_bench_press')).toEqual([]);

    await act(async () => type(field(BENCH_REPS(1)), '6'));
    await act(async () => leave(field(BENCH_REPS(1))));
    await until(() => doneRows().length === 1);
    await quiet();
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps])).toEqual([[85000, 6]]);
  });

  it('typed and emptied again: the row waits, and says nothing when it is left', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    await open({ draft: await planDraft(['ex_bench_press']) });

    await act(async () => type(field(BENCH_REPS(1)), '9'));
    await act(async () => type(field(BENCH_REPS(1)), ''));
    await act(async () => leave(field(BENCH_REPS(1))));
    await quiet();
    expect(missing()).toBe('');
    expect(doneRows()).toHaveLength(0);
    expect(await todaysSessions()).toEqual([]);
    expect(greyText(openRow()!)).toBe('80 kg × 8 Wdh.');
  });

  it('a row left half typed is not stored and says what is missing — never a nought', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    await open({ draft: await planDraft(['ex_bench_press']) });

    // The reps typed, the weight left grey.
    await act(async () => type(field(BENCH_REPS(1)), '8'));
    await act(async () => leave(field(BENCH_REPS(1))));
    await quiet();
    expect(missing()).toBe('Trag zuerst das Gewicht ein.');
    expect(doneRows()).toHaveLength(0);
    expect(await setsOf('ex_bench_press')).toEqual([]);
    expect(await todaysSessions()).toEqual([]);

    // A new exercise: only the weight typed, and the row left.
    await mounted!.unmount();
    mounted = null;
    await open({ draft: await planDraft(['ex_incline_press']) });
    const load = 'Gewicht in Kilogramm, Schrägbank Kurzhantel, Satz 1';
    await act(async () => type(field(load), '24'));
    await act(async () => leave(field(load)));
    await quiet();
    expect(missing()).toBe('Trag zuerst die Wiederholungen ein.');
    expect(await gymSetsRepository.getAll().then((all) => all.filter((set) => set.date === WEDNESDAY))).toEqual([]);
  });

  it('the grey number typed in pounds is the grams of the set it came from — the number typed is the number shown (D130)', async () => {
    // 60 kg stand grey as 132,28 lb; typed so, they are that set's 60 000 g — never 60 001 g, a gram more than last time.
    await lastWeek('ex_bench_press', [{ reps: 5, weightGrams: 60000, weightUnit: 'lb' }]);
    await open({ draft: await planDraft(['ex_bench_press']), unit: 'lb' });
    expect(rowText(openRow()!)).toBe('lb × Wdh.');
    expect(greyText(openRow()!)).toBe('132,28 lb × 5 Wdh.');

    await typeBench(1, '132,28', '5', 'lb');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await quiet();
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps, set.weightUnit])).toEqual([[60000, 5, 'lb']]);
    expect(rowText(doneRows()[0]!)).toBe('132,28 lb × 5 Wdh.');
    // The same set as last time: no record, and no note.
    expect(note(doneRows()[0]!)).toBe('');
    expect(doneRows()[0]!.hasAttribute('data-record')).toBe(false);
  });

  it('an exercise in pounds today with last time in kilograms: the grey pounds typed are last time’s grams, another number its own', async () => {
    await lastWeek('ex_bench_press', [
      { reps: 8, weightGrams: 60000 },
      { reps: 8, weightGrams: 60000 },
    ]);
    await open({ draft: await planDraft(['ex_bench_press']) });
    // Today's first set typed in pounds makes the exercise's unit pounds (K7).
    await click(button('Pfund'));
    await typeBench(1, '100', '8', 'lb');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await quiet();

    // Last time's second set, 60 kg, stands grey in pounds — and typed so, it is those 60 000 g.
    expect(greyText(openRow()!)).toBe('132,28 lb × 8 Wdh.');
    await typeBench(2, '132,28', '8', 'lb');
    await click(button(CONFIRM(2)));
    await until(() => doneRows().length === 2);
    await quiet();
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps, set.weightUnit])).toEqual([
      [45359, 8, 'lb'],
      [60000, 8, 'lb'],
    ]);
    expect(rowText(doneRows()[1]!)).toBe('132,28 lb × 8 Wdh.');
    // Not a gram more than last time's set: no «Rekord +0 lb», and no quiet note either.
    expect(note(doneRows()[1]!)).toBe('');
    expect(doneRows()[1]!.hasAttribute('data-record')).toBe(false);

    // Another number is the number typed: its own grams.
    await click(button('Satz zu Bankdrücken hinzufügen'));
    expect(greyText(openRow()!)).toBe('132,28 lb × 8 Wdh.');
    await typeBench(3, '132,3', '8', 'lb');
    await click(button(CONFIRM(3)));
    await until(() => doneRows().length === 3);
    await quiet();
    expect((await setsOf('ex_bench_press')).map((set) => set.weightGrams)).toEqual([45359, 60000, 60010]);
    expect(rowText(doneRows()[2]!)).toBe('132,3 lb × 8 Wdh.');
  });

  it('typed, and the check tapped: one finger leaves the row and confirms it — one set', async () => {
    await lastWeek('ex_bench_press', [
      { reps: 8, weightGrams: 80000 },
      { reps: 8, weightGrams: 80000 },
    ]);
    await open({ draft: await planDraft(['ex_bench_press']) });

    // Safari gives the tapped button no focus: the field is left to nothing, and then the click arrives.
    await typeBench(1, '80', '9');
    await act(async () => {
      leave(field(BENCH_REPS(1)));
      await new Promise((resolve) => setTimeout(resolve, 0));
      button(CONFIRM(1)).click();
    });
    await until(() => doneRows().length >= 1);
    await quiet();
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps])).toEqual([[80000, 9]]);

    // And late: the click of a row that was confirmed long ago adds nothing (D131).
    const stale = button(CONFIRM(2));
    await typeBench(2, '80', '7');
    await act(async () => leave(field(BENCH_REPS(2))));
    await until(() => doneRows().length === 2);
    await quiet();
    await act(async () => stale.click());
    await quiet();
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps])).toEqual([
      [80000, 9],
      [80000, 7],
    ]);
  });

  it('a finger on the unit of the row is not leaving: the number stands in the other unit and waits', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    await open({ draft: await planDraft(['ex_bench_press']) });

    await act(async () => type(field(BENCH_KG(1)), '135'));
    await tapAway(field(BENCH_KG(1)), button('Pfund'));
    await quiet();
    expect(await setsOf('ex_bench_press')).toEqual([]);
    expect(missing()).toBe('');
    expect(rowText(openRow()!)).toBe('135 lb × Wdh.');

    await act(async () => type(field(BENCH_REPS(1)), '8'));
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await quiet();
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps, set.weightUnit])).toEqual([[61235, 8, 'lb']]);
  });

  it('typed, and «Beenden» tapped: the set is stored first, and the workout it belongs to is finished', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 60000 }]);
    await open({ draft: await planDraft(['ex_bench_press']) });

    await typeBench(1, '60', '10');
    await tapAway(field(BENCH_REPS(1)), button('Training beenden'));
    await until(() => closing() !== null);
    const sessions = await todaysSessions();
    expect(sessions).toHaveLength(1);
    expect(sessions[0]!.finishedAt).not.toBeNull();
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps])).toEqual([[60000, 10]]);
  });

  it('half typed, and «Beenden» pressed: the row says what is missing, the press goes no further, and nothing is stored', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 60000 }]);
    await open({ draft: await planDraft(['ex_bench_press']) });

    await act(async () => type(field(BENCH_REPS(1)), '10'));
    // The press brings the blur, and a phone sends its click to «Beenden» all the same.
    await pressAway(field(BENCH_REPS(1)), button('Training beenden'));
    await quiet();
    expect(missing()).toBe('Trag zuerst das Gewicht ein.');
    expect(closing()).toBeNull();
    expect(closedCount).toBe(0);
    expect(await todaysSessions()).toEqual([]);
    // What was typed stands, to be finished.
    expect(rowText(openRow()!)).toBe('kg × 10 Wdh.');

    // The next press is a press of its own: typed in full, «Beenden» stores the set first and finishes.
    await act(async () => type(field(BENCH_KG(1)), '60'));
    await pressAway(field(BENCH_KG(1)), button('Training beenden'));
    await until(() => closing() !== null);
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps])).toEqual([[60000, 10]]);
    expect((await todaysSessions())[0]!.finishedAt).not.toBeNull();
  });

  it('typed, and another exercise tapped: the set is stored, and the other exercise stands on the stage', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 60000 }]);
    await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press']) });

    await typeBench(1, '62,5', '8');
    await tapAway(field(BENCH_REPS(1)), otherRow('ex_incline_press')!);
    await until(() => stageName() === 'Schrägbank Kurzhantel');
    await quiet();
    // The stage changes at the tap; the set left behind is stored when its turn in the queue comes.
    await eventually(async () => expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps])).toEqual([[62500, 8]]));
  });

  it('half typed, and another exercise pressed: the row says what is missing, and the exercise stays on the stage', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 60000 }]);
    await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press']) });

    await act(async () => type(field(BENCH_KG(1)), '62,5'));
    await pressAway(field(BENCH_KG(1)), otherRow('ex_incline_press')!);
    await quiet();
    expect(stageName()).toBe('Bankdrücken');
    expect(missing()).toBe('Trag zuerst die Wiederholungen ein.');
    expect(await setsOf('ex_bench_press')).toEqual([]);
  });

  it('nothing typed, and another exercise pressed: the press goes on, and nothing is said', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 60000 }]);
    await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press']) });

    await act(async () => field(BENCH_KG(1)).dispatchEvent(new FocusEvent('focusin', { bubbles: true })));
    await pressAway(field(BENCH_KG(1)), otherRow('ex_incline_press')!);
    await until(() => stageName() === 'Schrägbank Kurzhantel');
    await quiet();
    expect(missing()).toBe('');
    expect(await setsOf('ex_bench_press')).toEqual([]);
  });

  describe('a click that took no focus leaves the row all the same (D241)', () => {
    /** Types with the focus really in the field, as a keypad does. */
    const typeFocused = (input: HTMLInputElement, text: string) =>
      act(async () => {
        input.focus();
        type(input, text);
      });

    it('typed, and «Beenden» clicked with the focus still in the field: the set is stored first', async () => {
      await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 60000 }]);
      await open({ draft: await planDraft(['ex_bench_press']) });

      await typeFocused(field(BENCH_KG(1)), '60');
      await typeFocused(field(BENCH_REPS(1)), '10');
      expect(document.activeElement).toBe(field(BENCH_REPS(1)));
      // No blur, no press: the click alone — a screen reader's double tap, or a browser that leaves the focus.
      await click(button('Training beenden'));
      await until(() => closing() !== null);
      const sessions = await todaysSessions();
      expect(sessions).toHaveLength(1);
      expect(sessions[0]!.finishedAt).not.toBeNull();
      expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps])).toEqual([[60000, 10]]);
    });

    it('half typed, and «Beenden» clicked with the focus still in the field: what is missing is said, and the workout stays open', async () => {
      await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 60000 }]);
      await open({ draft: await planDraft(['ex_bench_press']) });

      await typeFocused(field(BENCH_REPS(1)), '10');
      await click(button('Training beenden'));
      await quiet();
      expect(missing()).toBe('Trag zuerst das Gewicht ein.');
      expect(closing()).toBeNull();
      expect(closedCount).toBe(0);
      expect(await todaysSessions()).toEqual([]);
    });

    it('typed, and another exercise clicked: the set is stored, once, and the other exercise stands on the stage', async () => {
      await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 60000 }]);
      await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press']) });

      await typeFocused(field(BENCH_KG(1)), '62,5');
      await typeFocused(field(BENCH_REPS(1)), '8');
      await click(otherRow('ex_incline_press')!);
      await until(() => stageName() === 'Schrägbank Kurzhantel');
      await quiet();
      await eventually(async () => expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps])).toEqual([[62500, 8]]));
    });

    it('the row’s own check and its unit are not leaving, and a row nobody typed in waits', async () => {
      await lastWeek('ex_bench_press', [
        { reps: 8, weightGrams: 80000 },
        { reps: 8, weightGrams: 80000 },
      ]);
      await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press']) });

      // The unit: the number stands in the other unit and waits.
      await typeFocused(field(BENCH_KG(1)), '135');
      await click(button('Pfund'));
      await quiet();
      expect(await setsOf('ex_bench_press')).toEqual([]);
      expect(missing()).toBe('');
      expect(rowText(openRow()!)).toBe('135 lb × Wdh.');

      // The check: one set, not two.
      await typeFocused(field(BENCH_REPS(1)), '8');
      await click(button(CONFIRM(1)));
      await until(() => doneRows().length === 1);
      await quiet();
      expect((await setsOf('ex_bench_press')).map((set) => [set.reps, set.weightUnit])).toEqual([[8, 'lb']]);

      // Nothing typed in the next row: a click elsewhere writes nothing and says nothing.
      await act(async () => openRow()!.querySelector<HTMLInputElement>('input')!.focus());
      await click(otherRow('ex_incline_press')!);
      await until(() => stageName() === 'Schrägbank Kurzhantel');
      await quiet();
      expect(missing()).toBe('');
      expect(await setsOf('ex_bench_press')).toHaveLength(1);
    });

    it('typed, the unit tapped, then «Beenden»: the focus left the field long ago, and the set is stored all the same', async () => {
      await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
      await open({ draft: await planDraft(['ex_bench_press']) });

      await typeFocused(field(BENCH_KG(1)), '135');
      await typeFocused(field(BENCH_REPS(1)), '8');
      // A tap on the unit takes the focus there, as a browser does — and on a phone to nothing.
      await act(async () => {
        button('Pfund').focus();
        button('Pfund').click();
      });
      await act(async () => button('Pfund').blur());
      expect(openRow()!.contains(document.activeElement)).toBe(false);
      await quiet();
      expect(await setsOf('ex_bench_press')).toEqual([]);
      expect(rowText(openRow()!)).toBe('135 lb × 8 Wdh.');

      await click(button('Training beenden'));
      await until(() => closing() !== null);
      expect((await setsOf('ex_bench_press')).map((set) => [set.reps, set.weightUnit])).toEqual([[8, 'lb']]);
      expect((await todaysSessions())[0]!.finishedAt).not.toBeNull();
    });

    it('half typed, the unit tapped, then «Beenden»: what is missing is said, and the workout stays open', async () => {
      await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
      await open({ draft: await planDraft(['ex_bench_press']) });

      await typeFocused(field(BENCH_KG(1)), '135');
      await act(async () => {
        button('Pfund').focus();
        button('Pfund').click();
      });
      await act(async () => button('Pfund').blur());
      await click(button('Training beenden'));
      await quiet();
      expect(missing()).toBe('Trag zuerst die Wiederholungen ein.');
      expect(closing()).toBeNull();
      expect(closedCount).toBe(0);
      expect(await setsOf('ex_bench_press')).toEqual([]);
    });

    it('a set far above the rest, and «Beenden» clicked with the focus still in the field: the question comes first', async () => {
      await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
      await open({ draft: await planDraft(['ex_bench_press']) });

      await typeFocused(field(BENCH_KG(1)), '800');
      await typeFocused(field(BENCH_REPS(1)), '8');
      await click(button('Training beenden'));
      await until(() => document.querySelector('.sheet') !== null);
      await quiet();
      // The click went no further: the workout is not closed over the question.
      expect(closing()).toBeNull();
      expect(closedCount).toBe(0);
      expect(sheetText()).toContain('Stimmt das?');
      expect(await setsOf('ex_bench_press')).toEqual([]);

      await click(worded('800 kg stimmt'));
      await until(() => doneRows().length === 1);
      await quiet();
      expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps])).toEqual([[800000, 8]]);
    });

    it('the click of the press whose blur raised the question goes no further either', async () => {
      await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
      await open({ draft: await planDraft(['ex_bench_press']) });

      await typeBench(1, '800', '8');
      // A press on «Beenden»: its blur raises the question — and a phone still sends its click to «Beenden».
      await act(async () => leave(field(BENCH_REPS(1)), button('Training beenden')));
      await until(() => document.querySelector('.sheet') !== null);
      await click(button('Training beenden'));
      await quiet();
      expect(closing()).toBeNull();
      expect(closedCount).toBe(0);
      expect(sheetText()).toContain('Stimmt das?');

      // Inside the sheet a click is a click.
      await click(worded('Korrigieren'));
      await until(() => document.querySelector('.sheet') === null);
      expect(rowText(openRow()!)).toBe('800 kg × 8 Wdh.');
      expect(await setsOf('ex_bench_press')).toEqual([]);
    });

    it('a set taken away leaves a row that starts like any other: what was typed for it is no draft', async () => {
      await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
      await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press']) });

      await typeBench(1, '82,5', '8');
      await click(button(CONFIRM(1)));
      await until(() => doneRows().length === 1);
      await quiet();
      await click(button('Satz 1 von Bankdrücken entfernen'));
      await until(() => doneRows().length === 0);
      await quiet();
      // The row is empty again, last time in grey — not what was typed for the set that is gone.
      expect(rowText(openRow()!)).toBe('kg × Wdh.');
      expect(greyText(openRow()!)).toBe('80 kg × 8 Wdh.');

      // And a tap elsewhere stores nothing: nothing is typed in it.
      await click(otherRow('ex_incline_press')!);
      await until(() => stageName() === 'Schrägbank Kurzhantel');
      await quiet();
      expect(await setsOf('ex_bench_press')).toEqual([]);
    });
  });

  describe('a row left half typed holds one tap, not every one (D251)', () => {
    /** Types with the focus really in the field, as a keypad does — and where a tap takes none, it stays there. */
    const typeFocused = (input: HTMLInputElement, text: string) =>
      act(async () => {
        input.focus();
        type(input, text);
      });

    it('«Beenden» twice with the focus in the field: the first is held and says what is missing, the second ends the workout', async () => {
      await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 60000 }]);
      await open({ draft: await planDraft(['ex_bench_press']) });

      await typeFocused(field(BENCH_REPS(1)), '10');
      await click(button('Training beenden'));
      await quiet();
      expect(missing()).toBe('Trag zuerst das Gewicht ein.');
      expect(closedCount).toBe(0);
      expect(await todaysSessions()).toEqual([]);
      // The focus is still in the field: the next tap leaves the row again.
      expect(document.activeElement).toBe(field(BENCH_REPS(1)));

      // Nothing typed since: the tap goes through, and nothing of the half row is stored.
      await click(button('Training beenden'));
      await until(() => closedCount > 0);
      await quiet();
      expect(closedCount).toBe(1);
      expect(closing()).toBeNull();
      expect(await todaysSessions()).toEqual([]);
      expect(await setsOf('ex_bench_press')).toEqual([]);
    });

    it('with something stored the second «Beenden» shows the closing, and the half row is not in it', async () => {
      const session = await startSessionFromDraft(await planDraft(['ex_bench_press']), WEDNESDAY);
      await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });
      await open({ sessionId: session.id });

      await typeFocused(field(BENCH_REPS(2)), '12');
      await click(button('Training beenden'));
      await quiet();
      expect(missing()).toBe('Trag zuerst das Gewicht ein.');
      expect(closing()).toBeNull();

      await click(button('Training beenden'));
      await until(() => closing() !== null);
      expect((await gymSessionsRepository.get(session.id))!.finishedAt).not.toBeNull();
      expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps])).toEqual([[60000, 8]]);
    });

    it('«Zurück» twice: the second closes the workout, which keeps running, and its own back button keeps nothing', async () => {
      const session = await startSessionFromDraft(await planDraft(['ex_bench_press']), WEDNESDAY);
      await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });
      await open({ sessionId: session.id });

      await typeFocused(field(BENCH_REPS(2)), '12');
      await click(button('Zurück'));
      await quiet();
      expect(closedCount).toBe(0);
      expect(missing()).toBe('Trag zuerst das Gewicht ein.');

      await click(button('Zurück'));
      await until(() => closedCount > 0);
      expect(closedCount).toBe(1);
      expect(await setsOf('ex_bench_press')).toHaveLength(1);
      expect((await gymSessionsRepository.get(session.id))!.finishedAt).toBeNull();

      await mounted!.unmount();
      mounted = null;
      await open({ sessionId: session.id });
      expect(rowText(openRow()!)).toBe('kg × Wdh.');
    });

    it('another exercise twice: the second takes the stage, and what was typed stays in the row it was typed in', async () => {
      await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 60000 }]);
      await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press']) });

      await typeFocused(field(BENCH_KG(1)), '62,5');
      await click(otherRow('ex_incline_press')!);
      await quiet();
      expect(stageName()).toBe('Bankdrücken');
      expect(missing()).toBe('Trag zuerst die Wiederholungen ein.');

      await click(otherRow('ex_incline_press')!);
      await until(() => stageName() === 'Schrägbank Kurzhantel');
      await quiet();
      expect(missing()).toBe('');
      expect(await gymSessionsRepository.getAll().then((all) => all.filter((entry) => entry.date === WEDNESDAY))).toEqual([]);

      // Back on the stage, the row holds what was typed, and a leave of it is held again only once it is typed into.
      await click(otherRow('ex_bench_press')!);
      await until(() => stageName() === 'Bankdrücken');
      expect(field(BENCH_KG(1)).value).toBe('62,5');
      expect(await setsOf('ex_bench_press')).toEqual([]);
    });

    it('typed into again, the next leave is held again', async () => {
      await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 60000 }]);
      await open({ draft: await planDraft(['ex_bench_press']) });

      await typeFocused(field(BENCH_REPS(1)), '10');
      await click(button('Training beenden'));
      await quiet();
      expect(missing()).toBe('Trag zuerst das Gewicht ein.');

      // Still half typed, but typed into: held once more, and said once more.
      await typeFocused(field(BENCH_REPS(1)), '12');
      expect(missing()).toBe('');
      await click(button('Training beenden'));
      await quiet();
      expect(missing()).toBe('Trag zuerst das Gewicht ein.');
      expect(closedCount).toBe(0);

      await click(button('Training beenden'));
      await until(() => closedCount > 0);
      expect(closedCount).toBe(1);
      expect(await todaysSessions()).toEqual([]);
    });

    it('the row’s check is no leave: it says what is missing every time', async () => {
      await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 60000 }]);
      await open({ draft: await planDraft(['ex_bench_press']) });

      await typeFocused(field(BENCH_REPS(1)), '10');
      await click(button('Training beenden'));
      await quiet();
      expect(missing()).toBe('Trag zuerst das Gewicht ein.');
      for (const unit of ['Pfund', 'Kilogramm']) {
        // The unit of the row says nothing of what is missing; the check says it again.
        await click(button(unit));
        expect(missing()).toBe('');
        await click(button(CONFIRM(1)));
        await quiet();
        expect(missing()).toBe('Trag zuerst das Gewicht ein.');
      }
      expect(closedCount).toBe(0);
      expect(await todaysSessions()).toEqual([]);
    });

    it('by the press’s blur: the first press is held, the second goes through', async () => {
      await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 60000 }]);
      await open({ draft: await planDraft(['ex_bench_press']) });

      await act(async () => type(field(BENCH_REPS(1)), '10'));
      await pressAway(field(BENCH_REPS(1)), button('Training beenden'));
      await quiet();
      expect(missing()).toBe('Trag zuerst das Gewicht ein.');
      expect(closedCount).toBe(0);

      await pressAway(field(BENCH_REPS(1)), button('Training beenden'));
      await until(() => closedCount > 0);
      expect(closedCount).toBe(1);
      expect(await todaysSessions()).toEqual([]);
    });

    it('by a click after the row’s own unit: the first is held, the next goes through', async () => {
      await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
      await open({ draft: await planDraft(['ex_bench_press']) });
      /** A tap on the unit takes the focus there, and then to nothing. */
      const unitTapped = (input: HTMLInputElement, unit: string) =>
        act(async () => {
          input.focus();
          button(unit).focus();
          button(unit).click();
          button(unit).blur();
        });

      await typeFocused(field(BENCH_KG(1)), '135');
      await unitTapped(field(BENCH_KG(1)), 'Pfund');
      await click(button('Training beenden'));
      await quiet();
      expect(missing()).toBe('Trag zuerst die Wiederholungen ein.');
      expect(closedCount).toBe(0);

      // Back in the field and to the unit again, nothing typed: the next tap goes through.
      await unitTapped(field(BENCH_LB(1)), 'Kilogramm');
      expect(openRow()!.contains(document.activeElement)).toBe(false);
      await click(button('Training beenden'));
      await until(() => closedCount > 0);
      expect(closedCount).toBe(1);
      expect(await todaysSessions()).toEqual([]);
    });
  });

  it('a hold is confirmed the same way', async () => {
    await lastWeek('ex_plank', [{ reps: 0, weightGrams: 0, seconds: 60 }]);
    await open({ draft: await planDraft(['ex_plank']) });
    const seconds = 'Sekunden, Plank, Satz 1';
    await act(async () => type(field(seconds), '75'));
    await act(async () => leave(field(seconds)));
    await until(() => doneRows().length === 1);
    await quiet();
    expect((await setsOf('ex_plank')).map((set) => set.seconds)).toEqual([75]);
  });
});

describe('kg and lb at the set (K7)', () => {
  it('the grey load follows the unit, a typed one keeps its number, and the set says its unit', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 60000 }, { reps: 8, weightGrams: 60000 }]);
    await open({ draft: await planDraft(['ex_bench_press']) });
    expect(button('Kilogramm').getAttribute('aria-pressed')).toBe('true');
    expect(greyText(openRow()!)).toBe('60 kg × 8 Wdh.');

    await click(button('Pfund'));
    expect(button('Pfund').getAttribute('aria-pressed')).toBe('true');
    // Last time stands grey in the row's unit; the fields stay empty.
    expect(rowText(openRow()!)).toBe('lb × Wdh.');
    expect(greyText(openRow()!)).toBe('132,28 lb × 8 Wdh.');
    // Last time was typed in kilograms and says so beside a row in pounds.
    expect(lastLine()).toBe('Zuletzt: 60 kg × 8, 8');
    // Nothing is written by choosing a unit.
    await quiet();
    expect(await gymSetsRepository.getAll().then((all) => all.filter((set) => set.date === WEDNESDAY))).toEqual([]);

    // Untouched, the check writes nothing: the grey pounds are no set.
    await click(button(CONFIRM(1)));
    await quiet();
    expect(missing()).toBe(STILL_EMPTY);
    expect(await setsOf('ex_bench_press')).toEqual([]);

    // A typed number is the number, in the row's unit — and stands unchanged.
    await typeBench(1, '135', '8', 'lb');
    await tapAway(field(BENCH_REPS(1)), button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await quiet();
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.weightUnit])).toEqual([[61235, 'lb']]);
    expect(rowText(doneRows()[0]!)).toBe('135 lb × 8 Wdh.');
    // The next row: last time's second set, grey in pounds.
    expect(greyText(openRow()!)).toBe('132,28 lb × 8 Wdh.');
  });

  it('a load a pill put there is the same load in the other unit, to the gram', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    await open({ draft: await planDraft(['ex_bench_press']) });
    await click(pill('Wie zuletzt'));
    await click(button('Pfund'));
    expect(rowText(openRow()!)).toBe('176,37 lb × 8 Wdh.');
    // One step more, to pounds and back again: the plates stay the plates.
    await click(button('Kilogramm'));
    await click(pill('+2,5 kg'));
    await click(button('Pfund'));
    expect(rowText(openRow()!)).toBe('181,88 lb × 8 Wdh.');
    await click(button('Kilogramm'));
    expect(rowText(openRow()!)).toBe('82,5 kg × 8 Wdh.');
    await click(button('Pfund'));
    await click(pill('Wie zuletzt'));
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.weightUnit])).toEqual([[80000, 'lb']]);
  });

  it('is remembered per exercise: the unit of its latest set, whatever the setting says', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 61235, weightUnit: 'lb' }]);
    await lastWeek('ex_squat', [{ reps: 5, weightGrams: 100000 }]).catch(() => undefined);
    await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press']), unit: 'kg' });

    expect(button('Pfund').getAttribute('aria-pressed')).toBe('true');
    expect(lastLine()).toBe('Zuletzt: 135 lb × 8');
    expect(rowText(openRow()!)).toBe('lb × Wdh.');
    expect(greyText(openRow()!)).toBe('135 lb × 8 Wdh.');
    // An exercise without a set takes the setting's unit.
    await click(otherRow('ex_incline_press')!);
    expect(button('Kilogramm').getAttribute('aria-pressed')).toBe('true');
  });

  it('a set keeps the unit it was typed in when the exercise moves to the other', async () => {
    const session = await startSessionFromDraft(await planDraft(['ex_bench_press']), WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000, weightUnit: 'kg' });
    await open({ sessionId: session.id });
    await click(button('Pfund'));
    expect(rowText(doneRows()[0]!)).toBe('60 kg × 8 Wdh.');
    // The set before stands grey in the row's unit.
    expect(rowText(openRow()!)).toBe('lb × Wdh.');
    expect(greyText(openRow()!)).toBe('132,28 lb × 8 Wdh.');
  });
});

describe('the three kinds of exercise (K8)', () => {
  it('the body: what is added carries its plus, and nothing added is a set', async () => {
    await recordBodyweight(80, WEDNESDAY);
    await open({ draft: await planDraft(['ex_dip']) });
    expect(rowText(openRow()!)).toBe('+kg × Wdh.');
    expect(plain(document.querySelector('.workout-weight__text')?.textContent)).toBe('Dein Körpergewicht (80 kg) zählt mit.');

    await act(async () => type(field('Wiederholungen, Dips, Satz 1'), '8'));
    await tapAway(field('Wiederholungen, Dips, Satz 1'), button(CONFIRM(1, 'Dips')));
    await until(() => doneRows().length === 1);
    await quiet();
    expect((await setsOf('ex_dip')).map((set) => [set.reps, set.weightGrams])).toEqual([[8, 0]]);
    expect(rowText(doneRows()[0]!)).toBe('+0 kg × 8 Wdh.');
  });

  it('the body: a grey added weight is not read — an empty one is nothing added (K8, D251)', async () => {
    await recordBodyweight(80, LAST_WEDNESDAY);
    await lastWeek('ex_dip', [{ reps: 8, weightGrams: 5000 }]);
    await open({ draft: await planDraft(['ex_dip']) });
    expect(rowText(openRow()!)).toBe('+kg × Wdh.');
    expect(greyText(openRow()!)).toBe('+5 kg × 8 Wdh.');

    await act(async () => type(field('Wiederholungen, Dips, Satz 1'), '8'));
    await act(async () => leave(field('Wiederholungen, Dips, Satz 1')));
    await until(() => doneRows().length === 1);
    await quiet();
    expect((await setsOf('ex_dip')).map((set) => [set.reps, set.weightGrams])).toEqual([[8, 0]]);
    expect(rowText(doneRows()[0]!)).toBe('+0 kg × 8 Wdh.');
  });

  it('the body without a weight entered says so, and its card opens the one sheet a weight is entered in (D235, D241)', async () => {
    await open({ draft: await planDraft(['ex_dip']) });
    expect(plain(document.querySelector('.workout-weight__text')?.textContent)).toBe('Trag dein Körpergewicht ein, damit diese Sätze zählen.');
    // The card holds no field of its own.
    expect(document.querySelector('.workout-weight input')).toBeNull();
    await click([...document.querySelectorAll<HTMLButtonElement>('.workout-link')].find((element) => element.textContent === 'Eintragen')!);
    await until(() => document.querySelector('.sheet .bodyweight') !== null);
    // Today's workout: the sheet names no day.
    expect(document.querySelector('.sheet .bodyweight__day')).toBeNull();
    const weight = document.querySelector<HTMLInputElement>('.sheet .bodyweight__field input')!;
    await act(async () => type(weight, '80,5'));
    await click(worded('80,5 kg sichern'));
    // Stored, the sheet closes by itself and the card says the value.
    await until(() => document.querySelector('.sheet') === null);
    await until(() => plain(document.querySelector('.workout-weight__text')?.textContent).includes('80,5'));
    expect(plain(document.querySelector('.workout-weight__text')?.textContent)).toBe('Dein Körpergewicht (80,5 kg) zählt mit.');
    expect((await listBodyweight()).map((entry) => [entry.date, entry.kg])).toEqual([[WEDNESDAY, 80.5]]);
  });

  it('a weight taken away in that sheet is gone from the card too, however the sheet is left', async () => {
    await recordBodyweight(80, LAST_WEDNESDAY, LAST_WEDNESDAY);
    await recordBodyweight(85);
    await open({ draft: await planDraft(['ex_dip']) });
    const card = () => plain(document.querySelector('.workout-weight__text')?.textContent);
    await until(() => card().includes('85'));
    await click([...document.querySelectorAll<HTMLButtonElement>('.workout-link')].find((element) => element.textContent === 'Ändern')!);
    await until(() => document.querySelector('.sheet .bodyweight') !== null);
    const today = [...document.querySelectorAll<HTMLButtonElement>('.sheet button')].find((element) => plain(element.textContent).includes('85'));
    await click(today!);
    await until(() => isWorded('Eintrag löschen'));
    await click(worded('Eintrag löschen'));
    await eventually(async () => expect((await listBodyweight()).map((entry) => entry.kg)).toEqual([80]));
    await click(document.querySelector<HTMLButtonElement>('.sheet__close')!);
    await until(() => document.querySelector('.sheet') === null);
    await until(() => card().includes('80'));
    expect(card()).toBe('Dein Körpergewicht (80 kg) zählt mit.');
  });

  it('the workout of a past day takes the weight for its own day, and the sheet says which', async () => {
    const MONDAY = '2026-10-12';
    await open({ draft: await planDraft(['ex_dip']), date: MONDAY });
    await click([...document.querySelectorAll<HTMLButtonElement>('.workout-link')].find((element) => element.textContent === 'Eintragen')!);
    await until(() => document.querySelector('.sheet .bodyweight') !== null);
    expect(plain(document.querySelector('.sheet .bodyweight__day')?.textContent)).toBe('Der Eintrag gilt für Montag, 12. Oktober.');
    await act(async () => type(document.querySelector<HTMLInputElement>('.sheet .bodyweight__field input')!, '79'));
    await click(worded('79 kg sichern'));
    await until(() => document.querySelector('.sheet') === null);
    await until(() => plain(document.querySelector('.workout-weight__text')?.textContent).includes('79'));
    expect((await listBodyweight()).map((entry) => [entry.date, entry.kg])).toEqual([[MONDAY, 79]]);
  });

  it('an assisted exercise carries its minus, waits for its assistance, and takes an explicit 0', async () => {
    const name = 'Klimmzüge assistiert';
    await open({ draft: await planDraft(['ex_assisted_pull_up']) });
    expect(rowText(openRow()!)).toBe('−kg × Wdh.');

    await act(async () => type(field(`Wiederholungen, ${name}, Satz 1`), '8'));
    await tapAway(field(`Wiederholungen, ${name}, Satz 1`), button(CONFIRM(1, name)));
    await quiet();
    // Reps alone are not a set: how much the machine took off is part of it.
    expect(missing()).toBe('Trag zuerst das Gewicht ein.');
    expect(await gymSessionsRepository.getAll()).toHaveLength(0);

    await act(async () => type(field(`Hilfsgewicht in Kilogramm, ${name}, Satz 1`), '0'));
    await tapAway(field(`Hilfsgewicht in Kilogramm, ${name}, Satz 1`), button(CONFIRM(1, name)));
    await until(() => doneRows().length === 1);
    await quiet();
    expect((await setsOf('ex_assisted_pull_up')).map((set) => [set.reps, set.weightGrams])).toEqual([[8, 0]]);
  });

  it('a hold is its seconds: no weight, no repetitions and no unit', async () => {
    await lastWeek('ex_plank', [{ reps: 0, weightGrams: 0, seconds: 60 }]);
    await open({ draft: await planDraft(['ex_plank']) });

    expect(lastLine()).toBe('Zuletzt: 60 Sek.');
    expect(rowText(openRow()!)).toBe('Sekunden');
    expect(greyText(openRow()!)).toBe('60 Sekunden');
    expect(document.querySelector('.workout-unit')).toBeNull();

    await act(async () => type(field('Sekunden, Plank, Satz 1'), '75'));
    await tapAway(field('Sekunden, Plank, Satz 1'), button(CONFIRM(1, 'Plank')));
    await until(() => doneRows().length === 1);
    await quiet();
    const [set] = await setsOf('ex_plank');
    expect([set!.seconds, set!.reps, set!.weightGrams, set!.weightUnit]).toEqual([75, 0, 0, undefined]);
    expect(rowText(doneRows()[0]!)).toBe('75 Sekunden');

    // Corrected where it stands; a hold of no seconds is no hold.
    await act(async () => type(field('Sekunden, Plank, Satz 1'), '80'));
    await act(async () => leave(field('Sekunden, Plank, Satz 1')));
    await quiet();
    await eventually(async () => expect((await setsOf('ex_plank')).map((entry) => entry.seconds)).toEqual([80]));
    await act(async () => type(field('Sekunden, Plank, Satz 1'), '0'));
    await act(async () => leave(field('Sekunden, Plank, Satz 1')));
    await quiet();
    expect((await setsOf('ex_plank')).map((entry) => entry.seconds)).toEqual([80]);
  });
});

describe('removing an exercise while its first set is being saved', () => {
  it('in a plan draft: the exercise goes with the set the tap before it saved, and the undo puts both back', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 60000 }]);
    await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press']) });

    await typeBench(1, '60', '8');
    await act(async () => {
      button(CONFIRM(1)).click();
      button('Bankdrücken aus dem Training entfernen').click();
    });
    await until(() => undoButton() !== null);
    await quiet();
    // The removal took its turn after the set: the set is gone with it.
    expect(toastText()).toBe('Bankdrücken entfernt.');
    expect(stageName()).toBe('Schrägbank Kurzhantel');
    expect(await setsOf('ex_bench_press')).toHaveLength(0);

    await click(undoButton()!);
    await until(() => stageName() === 'Bankdrücken');
    await quiet();
    expect((await setsOf('ex_bench_press')).map((set) => [set.reps, set.weightGrams])).toEqual([[8, 60000]]);
    expect(doneRows()).toHaveLength(1);
  });

  it('an undo of a draft line lands in the session the draft has become meanwhile', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 60000 }]);
    await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press', 'ex_dip']) });

    await click(otherRow('ex_incline_press')!);
    await click(button('Schrägbank Kurzhantel aus dem Training entfernen'));
    await until(() => undoButton() !== null && stageName() === 'Bankdrücken');

    // Within the undo's few seconds the first set is saved, and with it
    // the session the draft becomes.
    await typeBench(1, '60', '8');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    expect(await gymSessionsRepository.getAll().then((all) => all.filter((entry) => entry.date === WEDNESDAY))).toHaveLength(1);

    await click(undoButton()!);
    await until(() => stageName() === 'Schrägbank Kurzhantel');
    await quiet();
    const sessions = (await gymSessionsRepository.getAll()).filter((entry) => entry.date === WEDNESDAY);
    expect(sessions).toHaveLength(1);
    expect(sessions[0]!.exercises!.map((line) => line.exerciseId)).toEqual(['ex_bench_press', 'ex_incline_press', 'ex_dip']);
  });

  it('an undo the closed day refuses leaves the exercise off the page, and says so (D133)', async () => {
    const session = await createSession(WEDNESDAY, WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });
    await addSet({ sessionId: session.id, exerciseId: 'ex_incline_press', reps: 10, weightGrams: 20000 });
    await open({ sessionId: session.id });
    await click(button('Bankdrücken aus dem Training entfernen'));
    await until(() => undoButton() !== null);
    await quiet();
    // The day closes while the undo still stands: eight days on.
    setClock({ now: () => new Date(2026, 9, 22, 9, 0, 0) });
    await click(undoButton()!);
    await until(() => toastText() === 'Rückgängig ging nicht mehr – dieser Tag ist abgeschlossen.');
    await quiet();
    expect(await setsOf('ex_bench_press')).toEqual([]);
    expect(stageName()).toBe('Schrägbank Kurzhantel');
    expect(otherRow('ex_bench_press')).toBeNull();
  });
});

describe('a set that is done', () => {
  async function bench(unit: WeightUnit = 'kg', setUnit: WeightUnit = unit) {
    const session = await startSessionFromDraft(await planDraft(['ex_bench_press']), WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000, weightUnit: setUnit });
    await open({ sessionId: session.id, unit });
    return session;
  }

  it('its check takes it away, and the undo puts it back as stored — with the edit the same tap saved', async () => {
    await bench();
    await act(async () => type(field(BENCH_REPS(1)), '10'));
    await tapAway(field(BENCH_REPS(1)), button('Satz 1 von Bankdrücken entfernen'));
    await until(() => undoButton() !== null);
    await quiet();
    expect(await setsOf('ex_bench_press')).toHaveLength(0);

    await click(undoButton()!);
    await until(() => doneRows().length === 1);
    await quiet();
    expect((await setsOf('ex_bench_press')).map((set) => set.reps)).toEqual([10]);
  });

  it('taken away in a workout that was opened again, it leaves its exercise on the stage', async () => {
    const session = await startSessionFromDraft(await planDraft(['ex_bench_press', 'ex_incline_press']), WEDNESDAY);
    for (const [at, exerciseId] of ['ex_bench_press', 'ex_incline_press', 'ex_bench_press', 'ex_incline_press'].entries()) {
      setClock({ now: () => new Date(2026, 9, 14, 9, at, 0) });
      await addSet({ sessionId: session.id, exerciseId, reps: 8, weightGrams: 50000 });
    }
    await open({ sessionId: session.id });
    const stage = stageName();
    expect(doneRows()).toHaveLength(2);
    await click(doneRows()[1]!.querySelector<HTMLButtonElement>('.workout-set__check')!);
    await until(() => doneRows().length === 1);
    expect(stageName()).toBe(stage);
    await click(doneRows()[0]!.querySelector<HTMLButtonElement>('.workout-set__check')!);
    await until(() => doneRows().length === 0);
    expect(stageName()).toBe(stage);
  });

  it('what stood before an exercise, corrected in the history over the workout, holds there at once', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    await open({ draft: await planDraft(['ex_bench_press']) });
    await click(document.querySelector<HTMLButtonElement>('button.workout-card__last')!);
    await until(() => document.querySelector('.order-toggle') !== null);
    await click(document.querySelector<HTMLButtonElement>('.order-toggle')!);
    const choice = () => document.querySelector<HTMLSelectElement>('.order-correction select')!;
    expect(choice().value).toBe('auto');
    await act(async () => {
      choice().value = 'yes';
      choice().dispatchEvent(new Event('change', { bubbles: true }));
    });
    await until(() => !choice().disabled);
    await quiet(6);
    expect(choice().value).toBe('yes');
    expect(stageName()).toBe('Bankdrücken');
  });

  it('no undo follows the user out of the workout', async () => {
    await bench();
    await act(async () => {
      button('Satz 1 von Bankdrücken entfernen').click();
      button('Zurück').click();
    });
    await until(() => closedCount > 0);
    await quiet();
    expect(closedCount).toBe(1);
    expect(document.querySelector('.toast')).toBeNull();
  });

  it('a workout that is emptied goes with its last set, and the next set brings it back under the same id (D137)', async () => {
    const session = await bench();
    await click(button('Satz 1 von Bankdrücken entfernen'));
    await until(() => undoButton() !== null);
    await quiet();
    expect(await gymSessionsRepository.getAll()).toEqual([]);
    // The workout stays on screen, its exercise waiting for a set.
    expect(stageName()).toBe('Bankdrücken');
    expect(openRow()).not.toBeNull();

    await act(async () => type(field(BENCH_REPS(1)), '5'));
    await act(async () => type(field(BENCH_KG(1)), '70'));
    await tapAway(field(BENCH_KG(1)), button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await quiet();
    const back = await gymSessionsRepository.getAll();
    expect(back.map((entry) => entry.id)).toEqual([session.id]);
    expect((await setsOf('ex_bench_press')).map((set) => [set.reps, set.weightGrams])).toEqual([[5, 70000]]);
  });

  it('typed in pounds, keeps its grams when its field is only visited or the same value typed again', async () => {
    await bench('lb', 'lb');
    const weight = field(BENCH_LB(1));
    expect(weight.value).toBe('132,28');
    await act(async () => {
      weight.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      leave(weight);
    });
    await act(async () => type(weight, '132.28'));
    await act(async () => leave(weight));
    await quiet();
    expect((await setsOf('ex_bench_press')).map((set) => set.weightGrams)).toEqual([60000]);

    await act(async () => type(field(BENCH_LB(1)), '135'));
    await act(async () => leave(field(BENCH_LB(1))));
    await quiet();
    await eventually(async () => expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.weightUnit])).toEqual([[61235, 'lb']]));
  });

  it('an emptied field is not a zero, for the load or for the repetitions', async () => {
    await bench();
    await act(async () => type(field(BENCH_KG(1)), ''));
    await act(async () => leave(field(BENCH_KG(1))));
    await act(async () => type(field(BENCH_REPS(1)), ''));
    await act(async () => leave(field(BENCH_REPS(1))));
    await quiet();
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps])).toEqual([[60000, 8]]);
    expect(rowText(doneRows()[0]!)).toBe('60 kg × 8 Wdh.');
  });

  it('keeps the last value typed, even when it is the stored one again', async () => {
    await bench();
    await act(async () => type(field(BENCH_REPS(1)), '10'));
    await act(async () => leave(field(BENCH_REPS(1))));
    await act(async () => type(field(BENCH_REPS(1)), '8'));
    await act(async () => leave(field(BENCH_REPS(1))));
    await quiet();
    expect((await setsOf('ex_bench_press')).map((set) => set.reps)).toEqual([8]);
  });
});

describe('the warm-up mark (D151, D175)', () => {
  const mark = (number: number) => button(`Aufwärmsatz: Satz ${number} von Bankdrücken`);

  async function bench(sets: [reps: number, kg: number][]): Promise<string> {
    const session = await startSessionFromDraft(await planDraft(['ex_bench_press']), WEDNESDAY);
    for (const [reps, kg] of sets) {
      await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps, weightGrams: kg * 1000 });
    }
    return session.id;
  }

  it('is the set’s number: a named toggle, off at first, and not on a row that is no set yet', async () => {
    await open({ sessionId: await bench([[10, 40], [8, 60]]) });
    for (const number of [1, 2]) {
      expect(mark(number).getAttribute('aria-pressed')).toBe('false');
      expect(mark(number).textContent).toBe(String(number));
    }
    expect(openRow()!.querySelector('button.workout-set__mark')).toBeNull();
    expect(hints()).toContain('Tippe auf die Satznummer, um einen Satz als Aufwärmsatz zu markieren.');
  });

  it('marks the set with a letter, stores it, and the hint goes for good', async () => {
    await open({ sessionId: await bench([[10, 40], [8, 60]]) });
    await click(mark(1));
    await until(() => mark(1).getAttribute('aria-pressed') === 'true');
    await quiet();
    expect(mark(1).textContent).toBe('A');
    expect((await setsOf('ex_bench_press')).map((set) => set.warmUp)).toEqual([true, undefined]);
    expect((await settingsRepository.get())?.warmUpMarkUsed).toBe(true);
    expect(hints()).not.toContain('Tippe auf die Satznummer, um einen Satz als Aufwärmsatz zu markieren.');

    await click(mark(1));
    await until(() => mark(1).getAttribute('aria-pressed') === 'false');
    await quiet();
    expect(hints()).not.toContain('Tippe auf die Satznummer, um einen Satz als Aufwärmsatz zu markieren.');
  });

  it('a warm-up set takes no place among last time’s sets: the next row is still the first working set', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    const session = await startSessionFromDraft(await planDraft(['ex_bench_press']), WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 10, weightGrams: 40000 });
    await open({ sessionId: session.id });
    expect(openRow()).toBeNull();
    await click(mark(1));
    await until(() => openRow() !== null);
    expect(rowText(openRow()!)).toBe('kg × Wdh.');
    expect(greyText(openRow()!)).toBe('80 kg × 8 Wdh.');
    expect(pills()[0]).toBe('Wie zuletzt');
  });

  it('cannot be changed on a closed day, and the day says so', async () => {
    const id = await bench([[10, 40]]);
    await mounted?.unmount();
    // Eight days on: the day is past the seven it can be written for (K11).
    setClock({ now: () => new Date(2026, 9, 22, 9, 0, 0) });
    await open({ sessionId: id });
    expect(mark(1).disabled).toBe(true);
    expect(plain(document.querySelector('.workout-card__closed')?.textContent)).toBe('Dieser Tag ist abgeschlossen.');
    expect(openRow()).toBeNull();
    expect(hasButton('Satz zu Bankdrücken hinzufügen')).toBe(false);
  });
});

describe('leaving the workout', () => {
  it('Back closes it like a layer and keeps what was typed for the next opening', async () => {
    const draft = await planDraft(['ex_bench_press', 'ex_incline_press']);
    await open({ draft });
    await quiet(4);
    expect(history.length).toBe(2);

    await click(otherRow('ex_incline_press')!);
    await act(async () => type(field('Wiederholungen, Schrägbank Kurzhantel, Satz 1'), '12'));
    await click(button('Pfund'));
    history.back();
    await until(() => closedCount > 0);
    expect(closedCount).toBe(1);
    expect(await gymSessionsRepository.getAll()).toEqual([]);

    await mounted!.unmount();
    mounted = null;
    await open({ draft });
    expect(stageName()).toBe('Schrägbank Kurzhantel');
    expect(field('Wiederholungen, Schrägbank Kurzhantel, Satz 1').value).toBe('12');
    expect(button('Pfund').getAttribute('aria-pressed')).toBe('true');
  });

  it('keeps what Back left per workout: another workout of the day opens without it (D250)', async () => {
    setClock({ now: () => new Date(2026, 9, 14, 8, 0, 0) });
    const morning = await createSession(WEDNESDAY, WEDNESDAY);
    await addSet({ sessionId: morning.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });
    await finishSession(morning.id);
    setClock({ now: () => new Date(2026, 9, 14, 18, 0, 0) });
    const evening = await createSession(WEDNESDAY, WEDNESDAY);
    await addSet({ sessionId: evening.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });

    await open({ sessionId: morning.id });
    await act(async () => type(field(BENCH_REPS(2)), '12'));
    history.back();
    await until(() => closedCount > 0);

    // The evening's workout: as many sets as the morning's, so no row stands open — and none of the morning's.
    await mounted!.unmount();
    mounted = null;
    await open({ sessionId: evening.id });
    expect(openRow()).toBeNull();

    await mounted!.unmount();
    mounted = null;
    await open({ sessionId: morning.id });
    expect(field(BENCH_REPS(2)).value).toBe('12');
  });

  it('keeps a draft by the choice it was opened with: one plan’s rows never stand in another’s (D250)', async () => {
    const push = await planDraft(['ex_bench_press']);
    const other = await planDraft(['ex_bench_press']);
    await open({ draft: push });
    await act(async () => type(field(BENCH_REPS(1)), '12'));
    history.back();
    await until(() => closedCount > 0);

    await mounted!.unmount();
    mounted = null;
    await open({ draft: other });
    expect(field(BENCH_REPS(1)).value).toBe('');

    await mounted!.unmount();
    mounted = null;
    await open({ draft: push });
    expect(field(BENCH_REPS(1)).value).toBe('12');
  });

  /**
   * Back lands while `write` is on its way: a transaction on the same stores
   * that keeps itself alive lets it read, and holds what it writes.
   */
  async function backWhile(write: () => Promise<void>): Promise<void> {
    let holds = true;
    const held = runTransaction(['gymSessions', 'gymSets'], 'readonly', async (tx) => {
      while (holds) await toPromise(tx.objectStore('gymSets').count());
    });
    try {
      await write();
      history.back();
      await quiet(10);
      // Closing waits for the write in flight; what Back kept was kept when it landed.
      expect(closedCount).toBe(0);
    } finally {
      holds = false;
      await held;
    }
    await until(() => closedCount > 0);
    await quiet();
  }

  it('keeps it under the session the first set made: the workout has it, a new draft of the plan does not (D250)', async () => {
    const draft = await planDraft(['ex_bench_press']);
    await open({ draft });
    await typeBench(1, '60', '8');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await act(async () => type(field(BENCH_REPS(2)), '9'));
    history.back();
    await until(() => closedCount > 0);
    const [session] = await todaysSessions();

    await mounted!.unmount();
    mounted = null;
    await open({ draft });
    expect(field(BENCH_REPS(1)).value).toBe('');
    expect(greyText(openRow()!)).toBe('60 kg × 8 Wdh.');

    await mounted!.unmount();
    mounted = null;
    await open({ sessionId: session!.id });
    expect(field(BENCH_REPS(2)).value).toBe('9');
  });

  it('Back while the first set is making the session: what it kept goes with the session, and no new draft of the plan finds it (D250)', async () => {
    const draft = await planDraft(['ex_bench_press', 'ex_incline_press']);
    const INCLINE_REPS = 'Wiederholungen, Schrägbank Kurzhantel, Satz 1';
    await open({ draft });
    await click(otherRow('ex_incline_press')!);
    await act(async () => type(field(INCLINE_REPS), '12'));
    await click(otherRow('ex_bench_press')!);
    await typeBench(1, '60', '8');

    await backWhile(() => click(button(CONFIRM(1))));
    const [session, ...more] = await todaysSessions();
    expect(more).toEqual([]);
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps])).toEqual([[60000, 8]]);

    // A new workout of the plan on the same day: nothing of what was typed in the other.
    await mounted!.unmount();
    mounted = null;
    await open({ draft });
    await click(otherRow('ex_incline_press')!);
    expect(field(INCLINE_REPS).value).toBe('');

    // The workout by its session — as «Training fortsetzen» opens it: what was typed stands.
    await mounted!.unmount();
    mounted = null;
    await open({ sessionId: session!.id });
    expect(stageName()).toBe('Bankdrücken');
    await click(otherRow('ex_incline_press')!);
    expect(field(INCLINE_REPS).value).toBe('12');

    // And the row that became a set is no draft: taken away, its row starts empty (D241).
    await click(otherRow('ex_bench_press')!);
    await click(button('Satz 1 von Bankdrücken entfernen'));
    await until(() => doneRows().length === 0);
    await quiet();
    expect(rowText(openRow()!)).toBe('kg × Wdh.');
  });

  it('a planned workout emptied and left by Back comes back as itself with its next set (D137)', async () => {
    const draft = await planDraft(['ex_bench_press']);
    const session = await startSessionFromDraft(draft, WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });
    await open({ sessionId: session.id });
    await click(button('Satz 1 von Bankdrücken entfernen'));
    await until(() => undoButton() !== null);
    await quiet();
    expect(await gymSessionsRepository.getAll()).toEqual([]);
    history.back();
    await until(() => closedCount > 0);

    // Nothing runs, so the plan opens as a draft; its next set brings back the session it was.
    await mounted!.unmount();
    mounted = null;
    await open({ draft });
    await typeBench(1, '70', '5');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await quiet();
    const back = await gymSessionsRepository.getAll();
    expect(back.map((entry) => entry.id)).toEqual([session.id]);
    expect(back[0]!.exercises).toEqual(session.exercises);
    expect((await setsOf('ex_bench_press')).map((set) => [set.sessionId, set.weightGrams, set.reps])).toEqual([[session.id, 70000, 5]]);
  });

  it('a free workout emptied and left by Back comes back as itself, with its exercise on the page (D137)', async () => {
    const session = await createSession(WEDNESDAY, WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });
    await open({ sessionId: session.id });
    await click(button('Satz 1 von Bankdrücken entfernen'));
    await until(() => undoButton() !== null);
    await quiet();
    expect(await gymSessionsRepository.getAll()).toEqual([]);
    history.back();
    await until(() => closedCount > 0);

    await mounted!.unmount();
    mounted = null;
    await open({ free: true });
    expect(stageName()).toBe('Bankdrücken');
    await typeBench(1, '70', '5');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await quiet();
    expect((await gymSessionsRepository.getAll()).map((entry) => entry.id)).toEqual([session.id]);
    expect((await setsOf('ex_bench_press')).map((set) => set.sessionId)).toEqual([session.id]);
  });

  it('Back while the last set is being taken away: what it kept names the session that went, and only its own kind finds it (D137, D250)', async () => {
    const draft = await planDraft(['ex_bench_press']);
    const session = await startSessionFromDraft(draft, WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });
    await open({ sessionId: session.id });

    await backWhile(() => click(button('Satz 1 von Bankdrücken entfernen')));
    expect(await gymSessionsRepository.getAll()).toEqual([]);

    // A free workout of the day is another kind: it starts empty, and its set is a session of its own.
    await mounted!.unmount();
    mounted = null;
    await open({ free: true });
    expect(document.querySelector('.workout-card')).toBeNull();

    // The plan's draft is the workout that was emptied: its next set brings it back.
    await mounted!.unmount();
    mounted = null;
    await open({ draft });
    await typeBench(1, '70', '5');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await quiet();
    expect((await gymSessionsRepository.getAll()).map((entry) => entry.id)).toEqual([session.id]);
  });

  it('Back while an exercise is being removed and its workout emptied: the next free workout of the day starts without it (D137, D250)', async () => {
    const session = await createSession(WEDNESDAY, WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });
    await open({ sessionId: session.id });
    await backWhile(() => click(button('Bankdrücken aus dem Training entfernen')));
    expect(await gymSessionsRepository.getAll()).toEqual([]);

    // What Back kept names the session that went — and not the exercise the user removed.
    await mounted!.unmount();
    mounted = null;
    await open({ free: true });
    expect(stageName()).toBe('Freies Training');
    expect(document.querySelector('.workout-card')).toBeNull();
    expect(otherRow('ex_bench_press')).toBeNull();

    // Its next set brings that session back as itself (D137).
    await click(worded('Übung hinzufügen'));
    await until(() => document.querySelector('.gym-picker__row[data-exercise="ex_squat"]') !== null);
    await click(document.querySelector<HTMLElement>('.gym-picker__row[data-exercise="ex_squat"]')!);
    await click(worded('1 hinzufügen'));
    await until(() => stageName() === 'Kniebeuge');
    await act(async () => {
      type(field('Gewicht in Kilogramm, Kniebeuge, Satz 1'), '80');
      type(field('Wiederholungen, Kniebeuge, Satz 1'), '5');
    });
    await click(button(CONFIRM(1, 'Kniebeuge')));
    await until(() => doneRows().length === 1);
    await quiet();
    expect((await gymSessionsRepository.getAll()).map((entry) => entry.id)).toEqual([session.id]);
    expect(otherRow('ex_bench_press')).toBeNull();
  });

  it('Back while an exercise is being removed from a workout it does not empty: the workout opens without it', async () => {
    const session = await createSession(WEDNESDAY, WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });
    await addSet({ sessionId: session.id, exerciseId: 'ex_incline_press', reps: 10, weightGrams: 20000 });
    await open({ sessionId: session.id });
    expect(stageName()).toBe('Bankdrücken');
    await backWhile(() => click(button('Bankdrücken aus dem Training entfernen')));
    expect(await setsOf('ex_bench_press')).toEqual([]);

    await mounted!.unmount();
    mounted = null;
    await open({ sessionId: session.id });
    expect(stageName()).toBe('Schrägbank Kurzhantel');
    expect(otherRow('ex_bench_press')).toBeNull();
    expect(document.querySelectorAll('.workout-row')).toHaveLength(0);
  });

  it('its own back button is a decision: a row asked for is not kept, and the workout keeps running', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 60000 }]);
    const session = await startSessionFromDraft(await planDraft(['ex_bench_press']), WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });
    await open({ sessionId: session.id });
    await click(button('Satz zu Bankdrücken hinzufügen'));
    expect(openRow()).not.toBeNull();
    await click(button('Zurück'));
    await until(() => closedCount > 0);
    expect((await gymSessionsRepository.get(session.id))!.finishedAt).toBeNull();

    await mounted!.unmount();
    mounted = null;
    await open({ sessionId: session.id });
    expect(openRow()).toBeNull();
    expect(await setsOf('ex_bench_press')).toHaveLength(1);
  });

  it('a finger on its own back button leaves the row: what was typed is a set before the screen closes (D237)', async () => {
    const session = await startSessionFromDraft(await planDraft(['ex_bench_press']), WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });
    await open({ sessionId: session.id });
    await typeBench(2, '60', '12');
    await tapAway(field(BENCH_REPS(2)), button('Zurück'));
    await until(() => closedCount > 0);
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps])).toEqual([
      [60000, 8],
      [60000, 12],
    ]);
    expect((await gymSessionsRepository.get(session.id))!.finishedAt).toBeNull();
  });

  it('half typed, a finger on its own back button: the row says what is missing, and the workout stays (D251)', async () => {
    const session = await startSessionFromDraft(await planDraft(['ex_bench_press']), WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });
    await open({ sessionId: session.id });
    // The set before stands grey; only the reps are typed.
    expect(greyText(openRow()!)).toBe('60 kg × 8 Wdh.');
    await act(async () => type(field(BENCH_REPS(2)), '12'));
    await pressAway(field(BENCH_REPS(2)), button('Zurück'));
    await quiet();
    expect(closedCount).toBe(0);
    expect(missing()).toBe('Trag zuerst das Gewicht ein.');
    expect(await setsOf('ex_bench_press')).toHaveLength(1);
  });

  it('«Beenden» finishes the workout once the set of the same tap is stored', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 60000 }]);
    await open({ draft: await planDraft(['ex_bench_press']) });
    await typeBench(1, '60', '8');
    await act(async () => {
      button(CONFIRM(1)).click();
      button('Training beenden').click();
    });
    await until(() => closing() !== null);
    const sessions = (await gymSessionsRepository.getAll()).filter((entry) => entry.date === WEDNESDAY);
    expect(sessions).toHaveLength(1);
    expect(sessions[0]!.finishedAt).not.toBeNull();
    expect(await setsOf('ex_bench_press')).toHaveLength(1);
  });

  it('«Beenden» on a workout without a set writes nothing', async () => {
    await open({ draft: await planDraft(['ex_bench_press']) });
    await click(button('Training beenden'));
    await until(() => closedCount > 0);
    expect(await gymSessionsRepository.getAll()).toEqual([]);
  });
});

/**
 * A phone throws a page away whenever it likes. What belongs together is one
 * write: a workout left without a set would count for its week and stand
 * nowhere to be taken away.
 */
describe('a page that is gone after its first write', () => {
  const REMOVE_SET = 'Satz 1 von Bankdrücken entfernen';
  const REMOVE_EXERCISE = 'Bankdrücken aus dem Training entfernen';
  /** A planned workout with one set, open on the page. */
  const withOneSet = async () => {
    const session = await startSessionFromDraft(await planDraft(['ex_bench_press', 'ex_incline_press']), WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });
    await open({ sessionId: session.id });
  };
  const emptiedBy = async (label: string) => {
    await withOneSet();
    await click(button(label));
    await until(() => undoButton() !== null);
    await quiet();
  };
  const steps: [string, () => Promise<unknown>, () => Promise<void>][] = [
    ['the first set', async () => open({ draft: await planDraft(['ex_bench_press']) }).then(() => typeBench(1, '60', '8')), () => click(button(CONFIRM(1)))],
    ['the last set taken away', withOneSet, () => click(button(REMOVE_SET))],
    ['the undo of that', () => emptiedBy(REMOVE_SET), () => click(undoButton()!)],
    ['the next set of a workout that was emptied', () => emptiedBy(REMOVE_SET).then(() => typeBench(1, '70', '5')), () => click(button(CONFIRM(1)))],
    ['the exercise taken away with its set', withOneSet, () => click(button(REMOVE_EXERCISE))],
    ['the undo of that exercise', () => emptiedBy(REMOVE_EXERCISE), () => click(undoButton()!)],
  ];

  it.each(steps)('%s: every workout has a set, and every set its workout (D128, D137)', async (_, before, step) => {
    await before();
    const real = IDBDatabase.prototype.transaction;
    let writes = 0;
    const gone = vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(function (this: IDBDatabase, ...of) {
      if (of[1] === 'readwrite' && (writes += 1) > 1) throw new Error('the page is gone');
      return real.apply(this, of);
    });
    try {
      await step();
      await until(() => writes > 0);
      await quiet();
    } finally {
      gone.mockRestore();
    }
    const workouts = (await gymSessionsRepository.getAll()).map((session) => session.id);
    expect(workouts).toEqual([...new Set((await gymSetsRepository.getAll()).map((set) => set.sessionId))]);
  });
});

describe('the other exercises', () => {
  const meta = (exerciseId: string) => plain(otherRow(exerciseId)!.querySelector('.workout-row__plan')!.textContent);

  it('say what comes, how far a begun one is, and what was done', async () => {
    await lastWeek('ex_incline_press', [{ reps: 10, weightGrams: 30000 }, { reps: 10, weightGrams: 30000 }, { reps: 9, weightGrams: 30000 }]);
    const session = await startSessionFromDraft(await planDraft(['ex_bench_press', 'ex_incline_press', 'ex_plank']), WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });
    await open({ sessionId: session.id });

    expect(meta('ex_incline_press')).toBe('3 Sätze · zuletzt 30 kg × 10');
    expect(meta('ex_plank')).toBe('Noch nie gemacht');
    // The first time with an exercise, a set is a set: done once it has left the stage.
    await click(otherRow('ex_incline_press')!);
    expect(namesIn('Erledigt')).toEqual(['Bankdrücken']);
    expect(meta('ex_bench_press')).toBe('1 Satz');
    expect(progress()).toBe('Push · 1 von 3 erledigt');
    // Its groups in words, for whoever does not see their dots.
    expect(plain(otherRow('ex_bench_press')!.querySelector('.visually-hidden')!.textContent)).toBe('Brust, Trizeps');

    // Begun, against last time's three.
    await act(async () => {
      type(field('Gewicht in Kilogramm, Schrägbank Kurzhantel, Satz 1'), '30');
      type(field('Wiederholungen, Schrägbank Kurzhantel, Satz 1'), '10');
    });
    await click(button(CONFIRM(1, 'Schrägbank Kurzhantel')));
    await until(() => doneRows().length === 1);
    await click(otherRow('ex_plank')!);
    expect(namesIn('Als Nächstes')).toEqual(['Schrägbank Kurzhantel']);
    expect(meta('ex_incline_press')).toBe('1 von 3 Sätzen');
    expect(progress()).toBe('Push · 1 von 3 erledigt');
  });
});

describe('a record, live (block 3b, contract §10)', () => {
  it('a set that beats the exercise’s record says so in its row, and one that only beats last time says by how much', async () => {
    await lastWeek('ex_bench_press', [
      { reps: 8, weightGrams: 80000 },
      { reps: 8, weightGrams: 80000 },
    ]);
    await open({ draft: await planDraft(['ex_bench_press']) });
    expect(document.querySelector('.workout-window')?.hasAttribute('data-lit')).toBe(false);

    await typeBench(1, '82,5', '8');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1 && doneRows()[0]!.hasAttribute('data-record'));
    expect(note(doneRows()[0]!)).toBe('Rekord +2,5 kg');
    // It fell just now: the row pulses once, and the muscle is lit in the window.
    expect(doneRows()[0]!.hasAttribute('data-fresh')).toBe(true);
    expect(document.querySelector('.workout-window')?.getAttribute('aria-label')).toBe('Ausschnitt des Körpers: Brust, Rekord');
    expect(document.querySelector('.workout-window')?.hasAttribute('data-lit')).toBe(true);
    const flashed = document.querySelector('.workout-window [data-flash]');
    expect(flashed).not.toBeNull();
    // The pulse over, the picture that flashed stays: a new one in its place would light up a second time.
    await act(async () => {
      for (const name of ['animationend', 'webkitAnimationEnd']) doneRows()[0]!.dispatchEvent(new Event(name, { bubbles: true }));
    });
    expect(doneRows()[0]!.hasAttribute('data-fresh')).toBe(false);
    expect(document.querySelector('.workout-window .body-picture__lit')).toBe(flashed);

    // More than last time at this place, and no record: what it is more, and the row as it is.
    await typeBench(2, '80', '9');
    await click(button(CONFIRM(2)));
    await until(() => doneRows().length === 2);
    await quiet();
    expect(doneRows()[1]!.hasAttribute('data-record')).toBe(false);
    expect(note(doneRows()[1]!)).toBe('Besser als letztes Mal: +1 Wdh.');

    // Nothing of it is stored: a set is what was done, and no more.
    for (const set of await setsOf('ex_bench_press')) {
      expect(Object.keys(set).sort()).toEqual(['capturedDayV1', 'createdAt', 'date', 'exerciseId', 'id', 'loadType', 'order', 'reps', 'sessionId', 'shares', 'weightGrams', 'weightUnit']);
    }
  });

  it('one repetition more than last time lights the muscle too — without the flash a record has', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 90000 }]);
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }, { reps: 8, weightGrams: 80000 }], 10);
    await open({ draft: await planDraft(['ex_bench_press']) });

    // As last time: nothing to say, and nothing lit.
    await typeBench(1, '80', '8');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await quiet();
    expect(note(doneRows()[0]!)).toBe('');
    expect(document.querySelector('.workout-window')?.hasAttribute('data-lit')).toBe(false);

    await typeBench(2, '80', '9');
    await click(button(CONFIRM(2)));
    await until(() => doneRows().length === 2);
    await quiet();
    expect(note(doneRows()[1]!)).toBe('Besser als letztes Mal: +1 Wdh.');
    expect(doneRows()[1]!.hasAttribute('data-record')).toBe(false);
    expect(document.querySelector('.workout-window')?.getAttribute('aria-label')).toBe('Ausschnitt des Körpers: Brust, besser als letztes Mal');
    expect(document.querySelector('.workout-window')?.hasAttribute('data-lit')).toBe(true);
    expect(document.querySelectorAll('.workout-window [data-flash]')).toHaveLength(0);
  });

  it('the first day of an exercise sets the mark and reports none (A7)', async () => {
    await open({ draft: await planDraft(['ex_bench_press']) });
    await act(async () => type(field(BENCH_KG(1)), '80'));
    await act(async () => type(field(BENCH_REPS(1)), '8'));
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await quiet();
    expect(doneRows()[0]!.hasAttribute('data-record')).toBe(false);
    expect(note(doneRows()[0]!)).toBe('');
  });

  it('a record that stood when the workout was opened is shown and does not pulse again', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    const session = await startSessionFromDraft({ planId: null, exercises: [{ exerciseId: 'ex_bench_press', name: 'Bankdrücken', order: 0, source: 'extra' }] }, WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 9, weightGrams: 80000, weightUnit: 'kg' });
    await open({ sessionId: session.id });
    expect(doneRows()[0]!.hasAttribute('data-record')).toBe(true);
    expect(note(doneRows()[0]!)).toBe('Rekord +1 Wdh.');
    expect(doneRows()[0]!.hasAttribute('data-fresh')).toBe(false);
  });
});

describe('a set far above the rest is asked about (K6, O3)', () => {
  it('nothing is stored until the answer; «Korrigieren» keeps the row, «… stimmt» stores it', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    await open({ draft: await planDraft(['ex_bench_press']) });

    await typeBench(1, '800', '8');
    await click(button(CONFIRM(1)));
    await until(() => document.querySelector('.sheet') !== null);
    await quiet();
    expect(sheetText()).toContain('Stimmt das?');
    expect(sheetText()).toContain('800 kg × 8');
    expect(sheetText()).toContain('Deine höchste Last bei dieser Übung: 80 kg. Das wäre zehnmal so viel.');
    expect(await setsOf('ex_bench_press')).toEqual([]);
    expect(await todaysSessions()).toEqual([]);

    await click(worded('Korrigieren'));
    await until(() => document.querySelector('.sheet') === null);
    await quiet();
    expect(await setsOf('ex_bench_press')).toEqual([]);
    expect(rowText(openRow()!)).toBe('800 kg × 8 Wdh.');

    // Asked again for the same row, and this time it is right.
    await click(button(CONFIRM(1)));
    await until(() => document.querySelector('.sheet') !== null);
    await click(worded('800 kg stimmt'));
    await until(() => doneRows().length === 1);
    await quiet();
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps])).toEqual([[800000, 8]]);
  });

  it('half as much again is not asked about, and neither is an exercise’s first ordinary load', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press']) });
    await typeBench(1, '120', '8');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    expect(document.querySelector('.sheet')).toBeNull();
    expect((await setsOf('ex_bench_press')).map((set) => set.weightGrams)).toEqual([120000]);
  });

  it('on an exercise’s first day a step up from the warm-up is not asked about — only a load of 200 kg and more', async () => {
    await open({ draft: await planDraft(['ex_bench_press']) });
    await act(async () => type(field(BENCH_KG(1)), '40'));
    await act(async () => type(field(BENCH_REPS(1)), '12'));
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await typeBench(2, '62,5', '12');
    await click(button(CONFIRM(2)));
    await until(() => doneRows().length === 2);
    expect(document.querySelector('.sheet')).toBeNull();
    await typeBench(3, '625', '12');
    await click(button(CONFIRM(3)));
    await until(() => document.querySelector('.sheet') !== null);
    expect(sheetText()).toContain('625 kg × 12');
    expect(await setsOf('ex_bench_press')).toHaveLength(2);
  });

  it('a done set corrected to such a load is asked about too, and «Korrigieren» leaves it as it is stored', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    const session = await startSessionFromDraft({ planId: null, exercises: [{ exerciseId: 'ex_bench_press', name: 'Bankdrücken', order: 0, source: 'extra' }] }, WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 80000, weightUnit: 'kg' });
    await open({ sessionId: session.id });

    await act(async () => type(field(BENCH_KG(1)), '8000'));
    await act(async () => leave(field(BENCH_KG(1))));
    await until(() => document.querySelector('.sheet') !== null);
    expect((await setsOf('ex_bench_press')).map((set) => set.weightGrams)).toEqual([80000]);
    await click(worded('Korrigieren'));
    await until(() => document.querySelector('.sheet') === null);
    await quiet();
    expect((await setsOf('ex_bench_press')).map((set) => set.weightGrams)).toEqual([80000]);
    expect(rowText(doneRows()[0]!)).toBe('80 kg × 8 Wdh.');
  });
});

describe('the closing (block 3b, contract §10)', () => {
  const figure = (metric: string): string | null => {
    const found = closing()!.querySelector(`[data-metric="${metric}"] dd`);
    return found && plain((found.querySelector('[aria-hidden]') ?? found).textContent);
  };
  /** The rows of «Heute gegen letztes Mal»: the exercise, its best set, and what is said of it. */
  const againstRows = () =>
    [...closing()!.querySelectorAll<HTMLElement>('.done-exercise')].map((row) => [
      plain(row.querySelector('.done-exercise__name')?.textContent),
      plain(row.querySelector('.done-exercise__set')?.textContent),
      row.querySelector<HTMLElement>('.done-exercise__says')?.dataset.says ?? null,
      plain(row.querySelector('.done-exercise__says')?.textContent),
    ]);
  const against = () => plain(closing()!.querySelector('.done-against__title')?.textContent);
  /** The body of the closing: the side it stands from, and each group that side shows in the tone laid over it last. */
  const body = () => {
    const tones: Record<string, string> = {};
    for (const picture of closing()!.querySelectorAll<HTMLElement>('.done-stage__body [data-lit]')) tones[picture.dataset.lit!] = picture.dataset.tone!;
    return { side: closing()!.querySelector<HTMLElement>('.done-stage__body')!.dataset.side, tones };
  };
  /** Ends the workout and waits for what its closing says. */
  const finish = async () => {
    await click(button('Training beenden'));
    await until(() => closing()?.querySelector('.done-exercise') != null);
  };

  it('«Beenden» with something stored says what was done, and «Fertig» closes', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    await open({ draft: await planDraft(['ex_bench_press']) });
    await typeBench(1, '82,5', '8');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await finish();
    expect(closedCount).toBe(0);

    expect(plain(closing()!.querySelector('.done-stage__name')?.textContent)).toBe('Push');
    expect(figure('sets')).toBe('1');
    expect(figure('better')).toBe('1 / 1');
    expect(plain(closing()!.querySelector('[data-metric="better"] .visually-hidden')?.textContent)).toBe('1 von 1 Übung');
    // One set has no duration to speak of, and nothing is said of it.
    expect(figure('duration')).toBeNull();
    expect(against()).toBe('Heute gegen letztes Mal');
    expect(againstRows()).toEqual([['Bankdrücken', '82,5 kg × 8', 'record', 'Rekord +2,5 kg']]);
    expect(plain(closing()!.querySelector('.done-week')?.textContent)).toContain('Diese Woche1 / 3');
    // A record, and the groups it was made with are green.
    expect(closing()!.querySelector('.done-stage__body')?.getAttribute('aria-label')).toBe(
      'Der Körper mit dem, was in diesem Training trainiert wurde: Brust, Trizeps. Grün, weil besser als letztes Mal: Brust, Trizeps.',
    );
    expect(body()).toEqual({ side: 'front', tones: { chest: 'up' } });
    // How the groups that did most of the work stand now, under a head that says so: the one that did more of it first.
    expect(plain(closing()!.querySelector('.done-stage__most .done-stage__label')?.textContent)).toBe('Trend');
    const most = [...closing()!.querySelectorAll('.done-stage__most [data-muscle]')];
    expect(most.map((entry) => plain(entry.textContent))).toEqual(['Brust +3,1 %', 'Trizeps +3,1 %']);
    // A planned workout is a plan already.
    expect(isWorded('Als Plan speichern')).toBe(false);
    expect((await todaysSessions())[0]!.finishedAt).not.toBeNull();

    await click(worded('Fertig'));
    await until(() => closedCount > 0);
    expect(closedCount).toBe(1);
  });

  it('says of every exercise, in the workout’s order, how it went against last time — in one word or one step', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    // A record from before last time, which today does not reach.
    await lastWeek('ex_incline_press', [{ reps: 10, weightGrams: 40000 }]);
    await lastWeek('ex_incline_press', [{ reps: 10, weightGrams: 30000 }], 10);
    await lastWeek('ex_squat', [{ reps: 5, weightGrams: 100000 }]);
    await lastWeek('ex_barbell_row', [{ reps: 10, weightGrams: 60000 }]);
    const session = await createSession(WEDNESDAY);
    const done = (exerciseId: string, reps: number, weightGrams: number, seconds?: number) =>
      addSet({ sessionId: session.id, exerciseId, reps, weightGrams, weightUnit: 'kg', ...(seconds === undefined ? {} : { seconds }) });
    await done('ex_bench_press', 8, 80000);
    await done('ex_bench_press', 8, 82500);
    await done('ex_incline_press', 9, 32500);
    await done('ex_squat', 5, 100000);
    await done('ex_barbell_row', 8, 60000);
    await done('ex_plank', 0, 0, 45);
    await toggleWarmUp((await done('ex_leg_press', 12, 60000)).id);
    await open({ sessionId: session.id, free: true });
    await finish();

    expect(againstRows()).toEqual([
      ['Bankdrücken', '82,5 kg × 8', 'record', 'Rekord +2,5 kg'],
      ['Schrägbank Kurzhantel', '32,5 kg × 9', 'better', 'Besser als letztes Mal: +2,5 kg'],
      ['Kniebeuge', '100 kg × 5', 'same', 'gleich'],
      ['Langhantelrudern', '60 kg × 8', 'less', 'weniger'],
      ['Plank', '45 Sek.', 'first', 'erstes Mal'],
      // A warm-up is compared with nothing: what is left to say is that it was done.
      ['Beinpresse', '1 Satz', null, ''],
    ]);
    // Four of the six have a last time, and the new ones are no miss.
    expect(figure('better')).toBe('2 / 4');
    expect(figure('sets')).toBe('7');
    // Green is what the two presses were made with. What stayed the same, was new or fell short is plain: never red for one evening.
    expect(body()).toEqual({
      side: 'front',
      tones: { chest: 'up', shoulders: 'up', biceps: 'hold', core: 'hold', quadriceps: 'hold' },
    });
    // All of it where the exercise is chiefly the group's, and a lighter one where the group helped.
    const strength = (muscle: string) =>
      closing()!.querySelector<HTMLElement>(`.done-stage__body [data-lit="${muscle}"][data-tone="up"]`)!.style.getPropertyValue('--lit');
    expect(strength('chest')).toBe('');
    expect(Number(strength('shoulders'))).toBeCloseTo(0.6 + 0.4 * (5 / 30), 5);
  });

  it('without a last time there is no comparison: no figure for it, and the card is called something else', async () => {
    await open({ draft: await planDraft(['ex_bench_press']) });
    await typeBench(1, '60', '8');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await finish();
    expect(figure('better')).toBeNull();
    expect(against()).toBe('Deine Übungen');
    expect(againstRows()).toEqual([['Bankdrücken', '60 kg × 8', 'first', 'erstes Mal']]);
  });

  it('the workout of another day is not «heute»', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    const yesterday = await createSession('2026-10-13');
    await addSet({ sessionId: yesterday.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 80000, weightUnit: 'kg' });
    await open({ sessionId: yesterday.id, free: true, date: '2026-10-13' });
    await finish();
    expect(against()).toBe('Gegen letztes Mal');
    // No «0 / 1» at the end of a weak day: the row says it.
    expect(figure('better')).toBeNull();
    expect(againstRows()).toEqual([['Bankdrücken', '80 kg × 8', 'same', 'gleich']]);
    // Nothing was better, and nothing is green — in no word either.
    expect(body().tones).toEqual({ chest: 'hold' });
    expect(closing()!.querySelector('.done-stage__body')?.getAttribute('aria-label')).not.toContain('Grün');
  });

  it('the body stands from the side where something was better, however much of the day was on the other', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    await lastWeek('ex_barbell_row', [{ reps: 8, weightGrams: 60000 }]);
    const session = await createSession(WEDNESDAY);
    // Three sets of the chest as last time, and one of the back that is a record.
    for (const reps of [8, 8, 8]) await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps, weightGrams: 80000, weightUnit: 'kg' });
    await addSet({ sessionId: session.id, exerciseId: 'ex_barbell_row', reps: 9, weightGrams: 60000, weightUnit: 'kg' });
    await open({ sessionId: session.id, free: true });
    await finish();
    expect(figure('better')).toBe('1 / 2');
    expect(body()).toEqual({ side: 'back', tones: { back: 'up', triceps: 'hold' } });
  });

  it('«Zurück zum Training» leads into the workout again, and only the next set opens it anew', async () => {
    await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press']) });
    await typeBench(1, '80', '8');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await finish();

    await click(button('Zurück zum Training'));
    await until(() => closing() === null);
    expect(closedCount).toBe(0);
    expect(stageName()).toBe('Bankdrücken');
    expect(rowText(doneRows()[0]!)).toBe('80 kg × 8 Wdh.');
    expect(document.activeElement).toBe(document.querySelector('.workout'));
    // Looking is no training: the workout stays ended until something is added to it.
    expect((await todaysSessions())[0]!.finishedAt).not.toBeNull();

    await typeBench(2, '80', '9');
    await click(button(CONFIRM(2)));
    await until(() => doneRows().length === 2);
    await quiet();
    expect((await todaysSessions()).map((session) => session.finishedAt)).toEqual([null]);

    await finish();
    expect(figure('sets')).toBe('2');
    await click(worded('Fertig'));
    await until(() => closedCount > 0);
    expect(closedCount).toBe(1);
  });

  it('the browser’s Back leads to the workout too, and from there out of it', async () => {
    await open({ draft: await planDraft(['ex_bench_press']) });
    await typeBench(1, '80', '8');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await finish();
    await quiet();
    expect(history.length).toBe(3);

    await act(async () => history.back());
    await until(() => closing() === null);
    expect(closedCount).toBe(0);
    expect(doneRows()).toHaveLength(1);

    await act(async () => history.back());
    await until(() => closedCount > 0);
    expect(closedCount).toBe(1);
  });

  it('a second workout of the day closes on a week that counts the day once, in training days (D250)', async () => {
    setClock({ now: () => new Date(2026, 9, 14, 8, 0, 0) });
    const morning = await createSession(WEDNESDAY, WEDNESDAY);
    await addSet({ sessionId: morning.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });
    await finishSession(morning.id);
    setClock({ now: () => new Date(2026, 9, 14, 18, 0, 0) });
    const evening = await createSession(WEDNESDAY, WEDNESDAY);
    await addSet({ sessionId: evening.id, exerciseId: 'ex_squat', reps: 5, weightGrams: 80000 });
    await open({ sessionId: evening.id, free: true });
    await click(button('Training beenden'));
    await until(() => closing() !== null && closing()!.querySelector('.done-week__text') !== null);
    // Two workouts, one training day: a target of three is held from two days, so one is missing —
    // a training day, not a workout: a third workout today would not hold the week.
    expect(plain(closing()!.querySelector('.done-week__count')?.textContent)).toBe('1 / 3');
    expect(plain(closing()!.querySelector('.done-week__text')?.textContent)).toBe('Noch ein Trainingstag, und die Woche ist gehalten.');
    // The first squats of all: there is nothing to say of the legs yet, and nothing is said.
    expect(closing()!.querySelector('.done-stage__most')).toBeNull();
  });

  /** The sentence under «Diese Woche» after a workout on the last of `days`, each with one, at the device's target of three. */
  const sentenceAfter = async (days: string[], at: Date): Promise<string> => {
    let last = '';
    for (const day of days) {
      setClock({ now: () => new Date(`${day}T18:00:00`) });
      last = (await createSession(day)).id;
      await addSet({ sessionId: last, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 80000, weightUnit: 'kg' });
      await finishSession(last);
    }
    setClock({ now: () => at });
    await open({ sessionId: last, free: true, date: days[days.length - 1]! });
    await finish();
    return plain(closing()!.querySelector('.done-week__text')?.textContent);
  };
  const SATURDAY = '2026-10-17';
  const SUNDAY = '2026-10-18';
  it.each([
    ['one day short of held, and one left', [SATURDAY], 'Noch ein Trainingstag, und die Woche ist gehalten.'],
    ['a week that cannot be held any more', [SUNDAY], 'Am Montag beginnt eine neue Woche.'],
    ['held, with a day left to fill it', ['2026-10-16', SATURDAY], 'Die Woche ist gehalten, deine Streak beginnt. Noch ein Trainingstag, und sie ist voll.'],
    ['held, and over tonight', [SATURDAY, SUNDAY], 'Die Woche ist gehalten, deine Streak beginnt.'],
    ['full, and the first of its streak', [WEDNESDAY, SATURDAY, SUNDAY], 'Die Woche ist voll, deine Streak beginnt.'],
    ['full, after a week that was held', ['2026-10-08', '2026-10-10', WEDNESDAY, SATURDAY, SUNDAY], 'Die Woche ist voll, deine Streak läuft weiter.'],
  ])('the week promises nothing it has no days for, and a streak only goes on where there is one — %s', async (_, days, sentence) => {
    expect(await sentenceAfter(days, new Date(`${days[days.length - 1]!}T19:00:00`))).toBe(sentence);
  });
  it('the workout of yesterday leaves today to train', async () => {
    expect(await sentenceAfter([SATURDAY], new Date(`${SUNDAY}T19:00:00`))).toBe('Noch ein Trainingstag, und die Woche ist gehalten.');
  });
  it('and not once today has one of its own: a day counts once (D250)', async () => {
    expect(await sentenceAfter([SUNDAY, SATURDAY], new Date(`${SUNDAY}T19:00:00`))).toBe('Die Woche ist gehalten, deine Streak beginnt.');
  });

  it('a free workout is saved as a plan with the exercises of the day in their order', async () => {
    const session = await createSession(WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_dip', reps: 8, weightGrams: 0, weightUnit: 'kg' });
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000, weightUnit: 'kg' });
    await open({ sessionId: session.id, free: true });
    await click(button('Training beenden'));
    await until(() => closing() !== null && isWorded('Als Plan speichern'));

    await click(worded('Als Plan speichern'));
    const planName = () => document.querySelector<HTMLInputElement>('.sheet input')!;
    // A name after what was trained stands in the field: a suggestion, to keep or to change.
    await until(() => planName()?.value === 'Trizeps und Brust');
    await act(async () => type(planName(), ''));
    // Without a name it says so and saves nothing.
    await click(worded('Plan speichern'));
    await quiet();
    expect(planName().value).toBe('');
    expect(await listTrainingPlans()).toEqual([]);
    await act(async () => type(planName(), 'Dienstag'));
    await click(worded('Plan speichern'));
    await until(() => document.querySelector('.done__saved') !== null);
    const plans = await listTrainingPlans();
    expect(plans.map((plan) => [plan.name, plan.exercises.map((line) => line.exerciseId)])).toEqual([['Dienstag', ['ex_dip', 'ex_bench_press']]]);
    expect(isWorded('Als Plan speichern')).toBe(false);
  });

  it('nothing of the closing is stored: it is read again from the sets', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    await open({ draft: await planDraft(['ex_bench_press']) });
    await typeBench(1, '82,5', '8');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await click(button('Training beenden'));
    await until(() => closing() !== null);
    const session = (await todaysSessions())[0]!;
    expect(Object.keys(session).sort()).toEqual(Object.keys((await gymSessionsRepository.getAll()).find((entry) => entry.date === LAST_WEDNESDAY)!).sort());
    const summary = await loadWorkoutSummary(session.id);
    expect(summary!.exercises.map(({ exerciseId, best, says }) => [exerciseId, best?.set.weightGrams, says])).toEqual([
      ['ex_bench_press', 82500, { kind: 'record', by: { what: 'load', grams: 2500 } }],
    ]);
    // What the set went to, over the groups it counts for: the shoulders hold a tenth of a bench press and take nothing.
    expect(summary!.work).toEqual({ chest: 70, triceps: 20 });
    // Take the set away and the record is gone with it.
    await act(async () => {
      await removeSet(summary!.exercises[0]!.best!.set.id);
    });
    expect((await loadWorkoutSummary(session.id))?.exercises ?? []).toEqual([]);
  });

  it('a set added two days later does not stretch the workout over those days (D241)', async () => {
    const session = await createSession(WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000, weightUnit: 'kg' });
    setClock({ now: () => new Date(2026, 9, 14, 9, 40, 0) });
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000, weightUnit: 'kg' });
    expect((await loadWorkoutSummary(session.id))!.minutes).toBe(40);

    // Friday evening, through «Letzte 7 Tage»: one more set for Wednesday's workout.
    setClock({ now: () => new Date(2026, 9, 16, 20, 0, 0) });
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 6, weightGrams: 60000, weightUnit: 'kg' });
    const summary = await loadWorkoutSummary(session.id);
    expect(summary!.sets).toBe(3);
    expect(summary!.minutes).toBe(40);
  });
});

/**
 * Sorting and removing under «Als Nächstes» (K9, WP4 block 4, D239). The
 * finger's drag and swipe are the browser suite's; here are the second way
 * (contract §13) and what is stored: the order of a planned workout in the
 * session's own snapshot, never in the plan.
 */
describe('the order of the workout (K9)', () => {
  const nextNames = () => namesIn('Als Nächstes');
  const press = (target: HTMLElement, name: string) =>
    act(async () => {
      target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
    });

  it('a draft is sorted on the page, and the session it becomes carries that order — the plan keeps its own', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 80000 }]);
    const draft = await planDraft(['ex_bench_press', 'ex_incline_press', 'ex_dip', 'ex_plank']);
    await open({ draft });
    expect(nextNames()).toEqual(['Schrägbank Kurzhantel', 'Dips', 'Plank']);
    expect(plain(document.querySelector('.workout-list .place__label')?.textContent)).toBe('Als Nächstes · ziehen zum Umsortieren');

    // The handle is a button with a name; a tap on it offers the row's actions.
    await click(button('Schrägbank Kurzhantel verschieben'));
    expect(isWorded('Nach oben')).toBe(false);
    await click(worded('Nach unten'));
    await until(() => nextNames()[0] === 'Dips');
    expect(nextNames()).toEqual(['Dips', 'Schrägbank Kurzhantel', 'Plank']);
    // The exercise on the stage is the one it was, and nothing is stored yet.
    expect(stageName()).toBe('Bankdrücken');
    expect(await todaysSessions()).toEqual([]);

    await typeBench(1, '80', '8');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    const session = (await todaysSessions())[0]!;
    expect([...session.exercises!].sort((a, b) => a.order - b.order).map((line) => line.exerciseId)).toEqual([
      'ex_bench_press',
      'ex_dip',
      'ex_incline_press',
      'ex_plank',
    ]);

    // Once it is a session, the arrow keys on the handle move a row and the snapshot follows.
    await press(button('Plank verschieben'), 'ArrowUp');
    await until(() => nextNames()[1] === 'Plank');
    await quiet(8);
    expect(nextNames()).toEqual(['Dips', 'Plank', 'Schrägbank Kurzhantel']);
    const stored = (await todaysSessions())[0]!;
    expect([...stored.exercises!].sort((a, b) => a.order - b.order).map((line) => line.exerciseId)).toEqual([
      'ex_bench_press',
      'ex_dip',
      'ex_plank',
      'ex_incline_press',
    ]);
    const plan = (await listTrainingPlans())[0]!;
    expect(plan.exercises.map((line) => line.exerciseId)).toEqual(['ex_bench_press', 'ex_incline_press', 'ex_dip', 'ex_plank']);
  });

  it('a row is taken away from there without a gesture too, and «Rückgängig» puts it back in its place', async () => {
    await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press', 'ex_dip']) });
    await click(button('Schrägbank Kurzhantel verschieben'));
    await click(worded('Entfernen'));
    await until(() => nextNames().length === 1);
    expect(nextNames()).toEqual(['Dips']);
    expect(toastText()).toContain('Schrägbank Kurzhantel');
    await click(undoButton()!);
    await until(() => nextNames().length === 2);
    expect(nextNames()).toEqual(['Schrägbank Kurzhantel', 'Dips']);
  });

  it('a free workout tells its session the order of the day, and opens in it again (question 16, D245)', async () => {
    // Two sets each last time: with one of them done, an exercise is still to do.
    for (const [id, weightGrams] of [['ex_bench_press', 60000], ['ex_incline_press', 20000], ['ex_lat_pulldown', 45000]] as const) {
      await lastWeek(id, [{ reps: 8, weightGrams }, { reps: 8, weightGrams }]);
    }
    const order = async () => (await todaysSessions())[0]?.exerciseOrder;
    const log = async (name: string, kg: string, reps: string) => {
      await act(async () => {
        type(field(`Gewicht in Kilogramm, ${name}, Satz 1`), kg);
        type(field(`Wiederholungen, ${name}, Satz 1`), reps);
      });
      await click(button(CONFIRM(1, name)));
      await until(() => doneRows().length === 1);
      await quiet(8);
    };

    await open({ free: true });
    await click(worded('Übung hinzufügen'));
    await until(() => document.querySelector('.gym-picker__row[data-exercise="ex_bench_press"]') !== null);
    for (const id of ['ex_bench_press', 'ex_incline_press', 'ex_lat_pulldown', 'ex_plank']) {
      await click(document.querySelector<HTMLElement>(`.gym-picker__row[data-exercise="${id}"]`)!);
    }
    await click(worded('4 hinzufügen'));
    await until(() => nextNames().length === 3);

    // The first set makes the session, and the session says the order of
    // what has a set: a picked row is no fact (D128).
    await log('Bankdrücken', '60', '8');
    expect(await order()).toEqual(['ex_bench_press']);
    expect((await todaysSessions())[0]!.exercises).toBeUndefined();
    await click(otherRow('ex_incline_press')!);
    await until(() => stageName() === 'Schrägbank Kurzhantel');
    await log('Schrägbank Kurzhantel', '20', '10');
    await click(otherRow('ex_lat_pulldown')!);
    await until(() => stageName() === 'Latzug');
    await log('Latzug', '45', '10');
    expect(await order()).toEqual(['ex_bench_press', 'ex_incline_press', 'ex_lat_pulldown']);

    // Sorted: the session follows, and the row without a set is on the page only.
    await click(otherRow('ex_bench_press')!);
    await until(() => stageName() === 'Bankdrücken');
    expect(nextNames()).toEqual(['Schrägbank Kurzhantel', 'Latzug', 'Plank']);
    await press(button('Latzug verschieben'), 'ArrowUp');
    await until(() => nextNames()[0] === 'Latzug');
    await quiet(8);
    expect(await order()).toEqual(['ex_bench_press', 'ex_lat_pulldown', 'ex_incline_press']);

    // Taken away, the session forgets it; «Rückgängig» puts it back in its place.
    await click(button('Latzug verschieben'));
    await click(worded('Entfernen'));
    await until(() => nextNames().length === 2);
    await quiet(8);
    expect(await order()).toEqual(['ex_bench_press', 'ex_incline_press']);
    await click(undoButton()!);
    await until(() => nextNames().length === 3);
    await quiet(8);
    expect(nextNames()).toEqual(['Latzug', 'Schrägbank Kurzhantel', 'Plank']);
    expect(await order()).toEqual(['ex_bench_press', 'ex_lat_pulldown', 'ex_incline_press']);

    // Left and opened again: the order of the day stands, and so does the closing's.
    const id = (await todaysSessions())[0]!.id;
    await mounted!.unmount();
    forgetDrafts();
    await open({ sessionId: id });
    expect(stageName()).toBe('Bankdrücken');
    expect(nextNames()).toEqual(['Latzug', 'Schrägbank Kurzhantel']);
    expect((await loadWorkoutSummary(id))!.exercises.map((entry) => entry.exerciseId)).toEqual([
      'ex_bench_press',
      'ex_lat_pulldown',
      'ex_incline_press',
    ]);
  });

  it('a free workout without a set is sorted on the page, and stores nothing for it', async () => {
    await open({ free: true });
    await click(worded('Übung hinzufügen'));
    await until(() => document.querySelector('.gym-picker__row[data-exercise="ex_bench_press"]') !== null);
    for (const id of ['ex_bench_press', 'ex_dip', 'ex_plank']) {
      await click(document.querySelector<HTMLElement>(`.gym-picker__row[data-exercise="${id}"]`)!);
    }
    await click(worded('3 hinzufügen'));
    await until(() => nextNames().length === 2);
    // The first of them is the one to log now.
    expect(stageName()).toBe('Bankdrücken');
    expect(nextNames()).toEqual(['Dips', 'Plank']);

    await press(button('Plank verschieben'), 'ArrowUp');
    await until(() => nextNames()[0] === 'Plank');
    expect(nextNames()).toEqual(['Plank', 'Dips']);
    await quiet();
    expect(await gymSessionsRepository.getAll()).toEqual([]);
  });

  it('a list of one has nothing to sort, and «Erledigt» has checks and no handles', async () => {
    await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press']) });
    expect(plain(document.querySelector('.workout-list .place__label')?.textContent)).toBe('Als Nächstes');
    await typeBench(1, '60', '8');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await click(otherRow('ex_incline_press')!);
    expect(lists()).toEqual(['Erledigt']);
    expect(document.querySelector('.workout-list [data-handle]')).toBeNull();
    expect(document.querySelectorAll('.workout-list .workout-item__done')).toHaveLength(1);
  });
});

/**
 * The pills under the open row (beside D251): the grey numbers made the
 * row's own by an explicit tap. A tap fills; only the check stores.
 */
describe('a set filled in by its pills', () => {
  const twoSets = () => lastWeek('ex_bench_press', [{ reps: 11, weightGrams: 52500 }, { reps: 10, weightGrams: 52500 }]);

  it('a tap fills the row and writes nothing — not when the row is left either; its check stores it', async () => {
    await twoSets();
    await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press']) });
    const before = document.activeElement;
    await click(pill('Wie zuletzt'));
    expect(rowText(openRow()!)).toBe('52,5 kg × 11 Wdh.');
    // No keypad: the focus went into no field.
    expect(document.activeElement).toBe(before);

    // A field visited and left again changes nothing: the row was filled, not typed.
    await act(async () => field(BENCH_REPS(1)).focus());
    await act(async () => leave(field(BENCH_REPS(1))));
    await quiet();
    expect(await setsOf('ex_bench_press')).toEqual([]);
    expect(await todaysSessions()).toEqual([]);

    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    await quiet();
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps, set.weightUnit])).toEqual([[52500, 11, 'kg']]);
    // The next row is empty again, with its own pills.
    expect(rowText(openRow()!)).toBe('kg × Wdh.');
    expect(pills()).toEqual(['Wie zuletzt', '+1 Wdh.', '+2,5 kg']);
  });

  it('«+» counts on from what stands in the row, and fills the other field too', async () => {
    await twoSets();
    await open({ draft: await planDraft(['ex_bench_press']) });
    await click(pill('+1 Wdh.'));
    expect(rowText(openRow()!)).toBe('52,5 kg × 12 Wdh.');
    await click(pill('+2,5 kg'));
    expect(rowText(openRow()!)).toBe('55 kg × 12 Wdh.');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps])).toEqual([[55000, 12]]);
  });

  it('«Wie zuletzt» fills only what is empty; a row completed by typing is stored when it is left, as always', async () => {
    await twoSets();
    await open({ draft: await planDraft(['ex_bench_press']) });
    await act(async () => type(field(BENCH_KG(1)), '55'));
    await click(pill('Wie zuletzt'));
    expect(rowText(openRow()!)).toBe('55 kg × 11 Wdh.');

    await act(async () => type(field(BENCH_REPS(1)), '9'));
    await act(async () => leave(field(BENCH_REPS(1))));
    await until(() => doneRows().length === 1);
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.reps])).toEqual([[55000, 9]]);
  });

  it('keeps the exact grams of last time in pounds', async () => {
    await lastWeek('ex_bench_press', [{ reps: 5, weightGrams: 60000, weightUnit: 'lb' }]);
    await open({ draft: await planDraft(['ex_bench_press']), unit: 'lb' });
    expect(pills()).toEqual(['Wie zuletzt', '+1 Wdh.', '+5 lb']);
    await click(pill('Wie zuletzt'));
    expect(rowText(openRow()!)).toBe('132,28 lb × 5 Wdh.');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    expect((await setsOf('ex_bench_press')).map((set) => [set.weightGrams, set.weightUnit])).toEqual([[60000, 'lb']]);
  });

  it('says «Wie Satz 1» where the grey numbers are the set before, and stands nowhere without grey numbers', async () => {
    await open({ draft: await planDraft(['ex_bench_press']) });
    expect(pills()).toEqual([]);
    await typeBench(1, '60', '8');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    expect(pills()).toEqual(['Wie Satz 1', '+1 Wdh.', '+2,5 kg']);
    await click(button(CONFIRM(2)));
    expect(missing()).toBe('Noch leer: «Wie Satz 1» tippen oder Werte eintragen.');
    await click(pill('Wie Satz 1'));
    expect(missing()).toBe('');
    expect(rowText(openRow()!)).toBe('60 kg × 8 Wdh.');
  });

  it('offers a hold five seconds more, and the machine’s help no step', async () => {
    await lastWeek('ex_plank', [{ reps: 0, weightGrams: 0, seconds: 45 }]);
    await lastWeek('ex_assisted_pull_up', [{ reps: 8, weightGrams: 20000 }]);
    await open({ draft: await planDraft(['ex_plank', 'ex_assisted_pull_up']) });
    expect(pills()).toEqual(['Wie zuletzt', '+5 Sek.']);
    await click(pill('+5 Sek.'));
    expect(rowText(openRow()!)).toBe('50 Sekunden');
    await click(button(CONFIRM(1, 'Plank')));
    await until(() => doneRows().length === 1);
    await click(otherRow('ex_assisted_pull_up')!);
    expect(pills()).toEqual(['Wie zuletzt', '+1 Wdh.']);
    await click(pill('Wie zuletzt'));
    expect(rowText(openRow()!)).toBe('−20 kg × 8 Wdh.');
  });

  it.each([
    ['another exercise', () => otherRow('ex_incline_press')!],
    ['«Training beenden»', () => button('Training beenden')],
    ['«Zurück»', () => button('Zurück')],
    ['«Übung hinzufügen»', () => worded('Übung hinzufügen')],
  ])('holds the first tap on %s, once: the row waits for its check', async (_, target) => {
    await twoSets();
    await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press']) });
    await click(pill('Wie zuletzt'));
    await click(target());
    await quiet();
    expect(missing()).toBe('Satz 1 ist noch nicht bestätigt.');
    expect(stageName()).toBe('Bankdrücken');
    expect(closedCount).toBe(0);
    expect(searching()).toBe(false);

    // The next one goes through, and nothing was stored.
    await click(target());
    await until(() => stageName() !== 'Bankdrücken' || closedCount > 0 || searching());
    await quiet();
    expect(await setsOf('ex_bench_press')).toEqual([]);
  });

  it('the values stay in the row that was left, and the next tap away is held again once a pill was tapped again', async () => {
    await twoSets();
    await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press']) });
    await click(pill('Wie zuletzt'));
    await click(otherRow('ex_incline_press')!);
    await click(otherRow('ex_incline_press')!);
    expect(stageName()).toBe('Schrägbank Kurzhantel');
    await click(otherRow('ex_bench_press')!);
    expect(rowText(openRow()!)).toBe('52,5 kg × 11 Wdh.');
    expect(missing()).toBe('');

    await click(pill('+1 Wdh.'));
    await click(otherRow('ex_incline_press')!);
    expect(stageName()).toBe('Bankdrücken');
    expect(missing()).toBe('Satz 1 ist noch nicht bestätigt.');
  });
});

/** The button at the foot leads on: to the next exercise, then to the end. */
describe('what comes next', () => {
  const log = async (exerciseId: string, name: string, number: number) => {
    await act(async () => {
      type(field(`Gewicht in Kilogramm, ${name}, Satz ${number}`), '40');
      type(field(`Wiederholungen, ${name}, Satz ${number}`), '8');
    });
    await click(button(CONFIRM(number, name)));
    await until(() => doneRows().length === number);
    expect(await setsOf(exerciseId)).toHaveLength(number);
  };

  it('planned: from the first set on to the next exercise, and with a set of each to the end', async () => {
    await lastWeek('ex_incline_press', [{ reps: 8, weightGrams: 40000 }]);
    await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press']) });
    expect(bar()).toEqual(['Übung hinzufügen']);

    // The row still stands open: its check is the page's main button.
    await log('ex_bench_press', 'Bankdrücken', 1);
    expect(openRow()).not.toBeNull();
    expect(bar()).toEqual(['Weiter: Schrägbank Kurzhantel (tint)', 'Übung hinzufügen']);
    await log('ex_bench_press', 'Bankdrücken', 2);
    await log('ex_bench_press', 'Bankdrücken', 3);
    expect(openRow()).toBeNull();
    expect(bar()).toEqual(['Weiter: Schrägbank Kurzhantel (main)', 'Übung hinzufügen']);

    await click(worded('Weiter: Schrägbank Kurzhantel'));
    expect(stageName()).toBe('Schrägbank Kurzhantel');
    expect(bar()).toEqual(['Übung hinzufügen']);
    await log('ex_incline_press', 'Schrägbank Kurzhantel', 1);
    expect(progress()).toBe('Push · 2 von 2 erledigt');
    expect(bar()).toEqual(['Training beenden (main)', 'Übung hinzufügen']);
    await click(worded('Training beenden'));
    await until(() => closing() !== null);
    expect((await todaysSessions())[0]!.finishedAt).not.toBeNull();
  });

  it('starts with the third: «Weiter» leads to the first one passed over, which stands under «Als Nächstes» all along', async () => {
    await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press', 'ex_lat_pulldown']) });
    await click(otherRow('ex_lat_pulldown')!);
    expect(namesIn('Als Nächstes')).toEqual(['Bankdrücken', 'Schrägbank Kurzhantel']);
    await log('ex_lat_pulldown', 'Latzug', 1);
    expect(namesIn('Als Nächstes')).toEqual(['Bankdrücken', 'Schrägbank Kurzhantel']);
    await click(worded('Weiter: Bankdrücken'));
    expect(stageName()).toBe('Bankdrücken');
    expect(namesIn('Als Nächstes')).toEqual(['Schrägbank Kurzhantel']);
    expect(namesIn('Erledigt')).toEqual(['Latzug']);
  });

  it('a begun exercise is no «Weiter», and as long as one is left the end is not the main button', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 40000 }, { reps: 8, weightGrams: 40000 }]);
    await lastWeek('ex_incline_press', [{ reps: 8, weightGrams: 40000 }]);
    await open({ draft: await planDraft(['ex_bench_press', 'ex_incline_press']) });
    await log('ex_bench_press', 'Bankdrücken', 1);
    await click(worded('Weiter: Schrägbank Kurzhantel'));
    await log('ex_incline_press', 'Schrägbank Kurzhantel', 1);
    expect(openRow()).toBeNull();
    expect(namesIn('Als Nächstes')).toEqual(['Bankdrücken']);
    expect(bar()).toEqual(['Training beenden (tint)', 'Übung hinzufügen']);
  });

  it('free: another exercise, with the end beside it', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 40000 }, { reps: 8, weightGrams: 40000 }]);
    const session = await createSession(WEDNESDAY, WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 40000 });
    await open({ sessionId: session.id });
    expect(bar()).toEqual(['Übung hinzufügen (tint)', 'Beenden']);
    await log('ex_bench_press', 'Bankdrücken', 2);
    expect(bar()).toEqual(['Übung hinzufügen (main)', 'Beenden (tint)']);
    await click(document.querySelector<HTMLElement>('.workout-step--beside')!);
    await until(() => closing() !== null);
  });

  it('a workout without an exercise asks for one', async () => {
    await open({ free: true });
    expect(bar()).toEqual(['Übung hinzufügen (main)']);
  });
});

/** An added exercise stands where one is, and another one can take its place. */
describe('adding and swapping an exercise', () => {
  const planned = ['ex_bench_press', 'ex_incline_press', 'ex_dip'];
  const pickRow = (exerciseId: string) => document.querySelector<HTMLElement>(`.gym-picker__row[data-exercise="${exerciseId}"]`);
  /** Marks exercises in the search and adds them. */
  const addThrough = async (openSearch: HTMLElement, ids: string[]) => {
    await click(openSearch);
    await until(() => pickRow(ids[0]!) !== null);
    for (const id of ids) await click(pickRow(id)!);
    await click(worded(`${ids.length} hinzufügen`));
    await until(() => !searching());
    await quiet();
  };
  const searchFor = (text: string) => act(async () => type(document.querySelector<HTMLInputElement>('.gym-search__input')!, text));
  /** Swaps the exercise on the stage for `to`, found by its name. */
  const swapStage = async (to: string, name: string) => {
    await click(worded('Übung tauschen'));
    await until(() => searching());
    await searchFor(name);
    await until(() => pickRow(to) !== null);
    await click(pickRow(to)!);
    await until(() => stageName() === name);
    await quiet();
  };
  const lines = async () => {
    const [session] = await todaysSessions();
    return [...(session?.exercises ?? [])].sort((a, b) => a.order - b.order).map((line) => line.exerciseId);
  };

  it('a draft: what is added stands after the one on the stage, in the order it was marked', async () => {
    await open({ draft: await planDraft(planned) });
    await addThrough(worded('Übung hinzufügen'), ['ex_lat_pulldown', 'ex_plank']);
    expect(stageName()).toBe('Latzug');
    expect(namesIn('Als Nächstes')).toEqual(['Bankdrücken', 'Plank', 'Schrägbank Kurzhantel', 'Dips']);
    expect(await todaysSessions()).toEqual([]);
  });

  it('a stored planned workout, started with the third: one added there, and the first two still stand under «Als Nächstes»', async () => {
    const session = await startSessionFromDraft(await planDraft(planned), WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_dip', reps: 8, weightGrams: 0 });
    await open({ sessionId: session.id });
    expect(stageName()).toBe('Dips');
    await addThrough(button('Übung hinzufügen'), ['ex_lat_pulldown']);
    expect(stageName()).toBe('Latzug');
    expect(namesIn('Als Nächstes')).toEqual(['Bankdrücken', 'Schrägbank Kurzhantel']);
    expect(namesIn('Erledigt')).toEqual(['Dips']);
    expect(await lines()).toEqual(['ex_bench_press', 'ex_incline_press', 'ex_dip', 'ex_lat_pulldown']);
  });

  it('a free workout keeps the same place', async () => {
    const session = await createSession(WEDNESDAY, WEDNESDAY);
    for (const exerciseId of ['ex_bench_press', 'ex_incline_press']) {
      await addSet({ sessionId: session.id, exerciseId, reps: 8, weightGrams: 40000 });
    }
    await open({ sessionId: session.id });
    expect(stageName()).toBe('Bankdrücken');
    await addThrough(worded('Übung hinzufügen'), ['ex_lat_pulldown']);
    await act(async () => {
      type(field('Gewicht in Kilogramm, Latzug, Satz 1'), '40');
      type(field('Wiederholungen, Latzug, Satz 1'), '8');
    });
    await click(button(CONFIRM(1, 'Latzug')));
    await until(() => doneRows().length === 1);
    await quiet();
    expect((await todaysSessions())[0]!.exerciseOrder).toEqual(['ex_bench_press', 'ex_lat_pulldown', 'ex_incline_press']);
  });

  it('a draft: one tap swaps the exercise in its place, the plan keeps its own, and «Rückgängig» brings it back', async () => {
    await open({ draft: await planDraft(planned) });
    await click(otherRow('ex_incline_press')!);
    await click(worded('Übung tauschen'));
    await until(() => searching());
    // For one exercise: its name in the title, its main muscle chosen, no keypad and nothing to mark.
    expect(sheetText()).toContain('Schrägbank Kurzhantel tauschen');
    expect(document.activeElement).not.toBe(document.querySelector('.gym-search__input'));
    expect(document.querySelector('.gym-picker__mark')).toBeNull();
    expect(worded('Brust').getAttribute('aria-pressed')).toBe('true');
    await searchFor('Butterfly');
    await until(() => document.querySelector('.gym-picker__row') !== null);
    const picked = document.querySelector<HTMLElement>('.gym-picker__row')!;
    const id = picked.dataset.exercise!;
    await click(picked);
    await until(() => stageName() !== 'Schrägbank Kurzhantel');
    await quiet();
    const name = stageName();
    expect(plain(toastText())).toBe(`${name} statt Schrägbank Kurzhantel`);
    expect(namesIn('Als Nächstes')).toEqual(['Bankdrücken', 'Dips']);
    expect(await todaysSessions()).toEqual([]);

    // The session it becomes holds the new one in the old one's place; the plan is not touched.
    await click(otherRow('ex_bench_press')!);
    await typeBench(1, '60', '8');
    await click(button(CONFIRM(1)));
    await until(() => doneRows().length === 1);
    expect(await lines()).toEqual(['ex_bench_press', id, 'ex_dip']);
    expect((await listTrainingPlans())[0]!.exercises.map((line) => line.exerciseId)).toEqual(planned);

    await click(undoButton()!);
    await until(() => stageName() === 'Schrägbank Kurzhantel');
    await quiet();
    expect(await lines()).toEqual(planned);
  });

  it('a stored planned workout: sets that were done stay with the old one, and the new one stands after it', async () => {
    const session = await startSessionFromDraft(await planDraft(planned), WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });
    await open({ sessionId: session.id });
    await swapStage('ex_lat_pulldown', 'Latzug');
    expect(await lines()).toEqual(['ex_bench_press', 'ex_lat_pulldown', 'ex_incline_press', 'ex_dip']);
    expect(await setsOf('ex_bench_press')).toHaveLength(1);
    expect(namesIn('Erledigt')).toEqual(['Bankdrücken']);

    // Undone, the new one goes and the old one is on the stage again, with its set.
    await click(undoButton()!);
    await until(() => stageName() === 'Bankdrücken');
    await quiet();
    expect(await lines()).toEqual(planned);
    expect(doneRows()).toHaveLength(1);

    // One without a set makes room for the new one.
    await click(otherRow('ex_incline_press')!);
    await swapStage('ex_lat_pulldown', 'Latzug');
    expect(await lines()).toEqual(['ex_bench_press', 'ex_lat_pulldown', 'ex_dip']);
  });

  it('a set done at the new one meanwhile keeps it in the workout when the swap is undone', async () => {
    const session = await startSessionFromDraft(await planDraft(planned), WEDNESDAY);
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });
    await open({ sessionId: session.id });
    await click(otherRow('ex_incline_press')!);
    await swapStage('ex_lat_pulldown', 'Latzug');
    const undo = undoButton()!;
    await addSet({ sessionId: session.id, exerciseId: 'ex_lat_pulldown', reps: 8, weightGrams: 45000 });
    await click(undo);
    await until(() => stageName() === 'Schrägbank Kurzhantel');
    await quiet();
    expect((await lines()).sort()).toEqual([...planned, 'ex_lat_pulldown'].sort());
    expect(await setsOf('ex_lat_pulldown')).toHaveLength(1);
  });

  it('a free workout: the same, from a row’s menu too — and there the stage stays as it is', async () => {
    await open({ free: true });
    await addThrough(worded('Übung hinzufügen'), ['ex_bench_press', 'ex_incline_press', 'ex_dip']);
    expect(stageName()).toBe('Bankdrücken');
    await click(button('Schrägbank Kurzhantel verschieben'));
    await click(worded('Tauschen'));
    await until(() => searching());
    await searchFor('Latzug');
    await until(() => pickRow('ex_lat_pulldown') !== null);
    await click(pickRow('ex_lat_pulldown')!);
    await until(() => namesIn('Als Nächstes').includes('Latzug'));
    await quiet();
    expect(stageName()).toBe('Bankdrücken');
    expect(namesIn('Als Nächstes')).toEqual(['Latzug', 'Dips']);
    expect(await gymSessionsRepository.getAll()).toEqual([]);

    await click(undoButton()!);
    await until(() => namesIn('Als Nächstes').includes('Schrägbank Kurzhantel'));
    expect(namesIn('Als Nächstes')).toEqual(['Schrägbank Kurzhantel', 'Dips']);
    expect(stageName()).toBe('Bankdrücken');
  });
});

describe('the way to an exercise’s history', () => {
  it('«Zuletzt» opens the exercise detail over the workout, and Back closes it alone', async () => {
    await lastWeek('ex_bench_press', [{ reps: 8, weightGrams: 60000 }]);
    await open({ draft: await planDraft(['ex_bench_press']) });
    await act(async () => type(field(BENCH_REPS(1)), '12'));
    const last = document.querySelector<HTMLElement>('button.workout-card__last')!;
    expect(plain(last.getAttribute('aria-label'))).toBe('Zuletzt: 60 kg × 8. Verlauf von Bankdrücken öffnen');
    await click(last);
    await until(() => document.querySelector('.gym-detail') !== null);
    await quiet();
    history.back();
    await until(() => document.querySelector('.gym-detail') === null);
    expect(closedCount).toBe(0);
    // The row is as it was left.
    expect(rowText(openRow()!)).toBe('kg × 12 Wdh.');
  });

  it('an exercise without a last time has none', async () => {
    await open({ draft: await planDraft(['ex_bench_press']) });
    expect(document.querySelector('button.workout-card__last')).toBeNull();
  });
});

describe('the display', () => {
  it('stays on while the workout stands, and no longer', async () => {
    let held = 0;
    const lock = { request: async () => ((held += 1), { release: async () => void (held -= 1) }) };
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: lock });
    try {
      await open({ draft: await planDraft(['ex_bench_press']) });
      expect(held).toBe(1);
      await click(button('Zurück'));
      await until(() => closedCount > 0);
      await mounted!.unmount();
      mounted = null;
      expect(held).toBe(0);
    } finally {
      Reflect.deleteProperty(navigator, 'wakeLock');
    }
  });
});
