// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetBackLayers } from '../../app/backLayer';
import { NEW_PLAN } from '../../app/route';
import { WeightUnitProvider } from '../../app/useWeights';
import { ToastOutlet, ToastProvider } from '../../components/Toast';
import { forgetDrafts } from '../../components/sheetDraft';
import { setClock } from '../../core/clock';
import { I18nProvider } from '../../i18n/I18nProvider';
import { closeDatabase, deleteDatabase } from '../../storage/db';
import { exercisesRepository } from '../../storage/repositories';
import { applyOnboarding } from '../../storage/services/configurationService';
import { ensureExerciseCatalogue } from '../../storage/services/gymService';
import { createTrainingPlan, getTrainingPlan, listTrainingPlans } from '../../storage/services/trainingPlanService';
import { eventually, mount, quiet, until, type Mounted } from '../../test/dom';
import { FakeHistory } from '../../test/history';
import { PlansScreen } from '../places/PlansScreen';
import { PlanScreen } from './PlanScreen';

/**
 * «Pläne» and one plan, against real storage (WP4 block 4, D239).
 *
 * A plan stores every change at once, and one in the making is stored
 * when it has a name and a first exercise — never before, and never with
 * anything nobody chose. A line is moved and taken away without a gesture
 * too (contract §13), and whatever is taken away comes back as itself
 * (D131). The gestures themselves are a finger's: `rowGestures.test.ts`
 * holds their arithmetic and `scripts/verify/plans.mjs` the finger.
 */

let mounted: Mounted | null = null;
let history: FakeHistory;
const realHistory = window.history;
const calls: string[] = [];

beforeEach(async () => {
  await deleteDatabase();
  setClock({ now: () => new Date(2026, 9, 14, 9, 0, 0) });
  await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
  await ensureExerciseCatalogue();
  calls.length = 0;
  history = new FakeHistory();
  Object.defineProperty(window, 'history', { value: history, configurable: true });
  resetBackLayers();
  forgetDrafts();
});

afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
  await quiet(4);
  Object.defineProperty(window, 'history', { value: realHistory, configurable: true });
  setClock(null);
  await closeDatabase();
});

const frame = (screen: JSX.Element) => (
  <I18nProvider language="de" setLanguage={() => undefined}>
    <WeightUnitProvider unit="kg">
      <ToastProvider>
        {screen}
        <ToastOutlet />
      </ToastProvider>
    </WeightUnitProvider>
  </I18nProvider>
);

async function openPlan(planId: string) {
  mounted = await mount(
    frame(
      <PlanScreen
        planId={planId}
        onBack={() => calls.push('back')}
        onStored={(id) => calls.push(`stored:${id}`)}
        onGone={() => calls.push('gone')}
      />,
    ),
  );
  await until(() => document.querySelector('.plan-place__add') !== null);
  await quiet(4);
}

async function openPlans() {
  mounted = await mount(
    frame(
      <PlansScreen
        onBack={() => calls.push('back')}
        onOpenPlan={(id) => calls.push(`open:${id}`)}
        onNewPlan={() => calls.push('new')}
      />,
    ),
  );
  await until(() => document.querySelector('.plan-cards, .place-empty') !== null);
  await quiet(4);
}

const plain = (text: string | null | undefined): string => (text ?? '').replace(/ /g, ' ').trim();
const click = (target: HTMLElement) => act(async () => target.click());
const worded = (words: string): HTMLButtonElement => {
  const found = [...document.querySelectorAll<HTMLButtonElement>('button')].find((candidate) => plain(candidate.textContent) === words);
  if (!found) throw new Error(`no button «${words}»`);
  return found;
};
const isWorded = (words: string) => [...document.querySelectorAll('button')].some((candidate) => plain(candidate.textContent) === words);
const named = (label: string): HTMLButtonElement => {
  const found = document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
  if (!found) throw new Error(`no button ${label}`);
  return found;
};
function type(input: HTMLInputElement, text: string): void {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  setter.call(input, text);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
const typeAndLeave = (input: HTMLInputElement, text: string) =>
  act(async () => {
    type(input, text);
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
  });
const key = (target: HTMLElement, name: string) =>
  act(async () => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
  });

const nameField = () => document.querySelector<HTMLInputElement>('.plan-name__field')!;
const lineNames = () => [...document.querySelectorAll('.plan-line .plan-line__name')].map((element) => plain(element.textContent));
const pickerRow = (exerciseId: string) => document.querySelector<HTMLButtonElement>(`.gym-picker__row[data-exercise="${exerciseId}"]`)!;
const undoButton = () => document.querySelector<HTMLButtonElement>('.toast .toast__action');
const toastText = () => plain(document.querySelector('.toast .toast__message')?.textContent);
const storedLines = async (id: string) =>
  [...((await getTrainingPlan(id))?.exercises ?? [])].sort((a, b) => a.order - b.order).map((line) => line.exerciseId);

async function plan(name: string, ids: string[]) {
  return createTrainingPlan({ name, exercises: ids.map((exerciseId) => ({ exerciseId })) });
}

describe('a plan in the making', () => {
  it('opens empty, and is stored when it has a name and a first exercise — not before', async () => {
    await openPlan(NEW_PLAN);
    expect(nameField().value).toBe('');
    expect(lineNames()).toEqual([]);
    expect(document.body.textContent).toContain('Noch nicht gespeichert');
    expect(isWorded('Starten')).toBe(false);
    expect(isWorded('Plan löschen')).toBe(false);

    await typeAndLeave(nameField(), 'Push A');
    await quiet(6);
    // A name alone is no plan.
    expect(await listTrainingPlans()).toEqual([]);
    expect(calls).toEqual([]);

    await click(worded('Übung hinzufügen'));
    await until(() => pickerRow('ex_bench_press') !== null);
    await click(pickerRow('ex_bench_press'));
    await click(pickerRow('ex_dip'));
    expect(pickerRow('ex_bench_press').getAttribute('aria-pressed')).toBe('true');
    await click(worded('2 hinzufügen'));
    await until(() => calls.length > 0);

    const plans = await listTrainingPlans();
    expect(plans.map((entry) => entry.name)).toEqual(['Push A']);
    expect(await storedLines(plans[0]!.id)).toEqual(['ex_bench_press', 'ex_dip']);
    // It takes its own address from now on.
    expect(calls).toEqual([`stored:${plans[0]!.id}`]);
    expect(lineNames()).toEqual(['Bankdrücken', 'Dips']);
  });

  it('stores exercises chosen before the name as soon as the name stands', async () => {
    await openPlan(NEW_PLAN);
    await click(worded('Übung hinzufügen'));
    await until(() => pickerRow('ex_squat') !== null);
    await click(pickerRow('ex_squat'));
    await click(worded('1 hinzufügen'));
    await quiet(6);
    expect(await listTrainingPlans()).toEqual([]);
    expect(lineNames()).toEqual(['Kniebeuge']);

    await typeAndLeave(nameField(), 'Beine');
    await until(() => calls.length > 0);
    const plans = await listTrainingPlans();
    expect(plans.map((entry) => entry.name)).toEqual(['Beine']);
    expect(await storedLines(plans[0]!.id)).toEqual(['ex_squat']);
  });
});

describe('a plan that exists', () => {
  it('moves a line by its handle’s actions and by the arrow keys, and stores the order at once', async () => {
    const stored = await plan('Push', ['ex_bench_press', 'ex_dip', 'ex_lateral_raise']);
    await openPlan(stored.id);
    expect(lineNames()).toEqual(['Bankdrücken', 'Dips', 'Seitheben']);

    // A tap on the handle: the row's actions (contract §13).
    await click(named('Bankdrücken verschieben'));
    expect(isWorded('Nach oben')).toBe(false);
    await click(worded('Nach unten'));
    await quiet(8);
    expect(lineNames()).toEqual(['Dips', 'Bankdrücken', 'Seitheben']);
    await eventually(async () => expect(await storedLines(stored.id)).toEqual(['ex_dip', 'ex_bench_press', 'ex_lateral_raise']));

    await key(named('Seitheben verschieben'), 'ArrowUp');
    await quiet(8);
    expect(lineNames()).toEqual(['Dips', 'Seitheben', 'Bankdrücken']);
    await eventually(async () => expect(await storedLines(stored.id)).toEqual(['ex_dip', 'ex_lateral_raise', 'ex_bench_press']));
    // The first line has nowhere to go up to.
    await key(named('Dips verschieben'), 'ArrowUp');
    await quiet(4);
    expect(await storedLines(stored.id)).toEqual(['ex_dip', 'ex_lateral_raise', 'ex_bench_press']);
  });

  it('takes a line away with «Rückgängig», which puts it back in its place', async () => {
    const stored = await plan('Push', ['ex_bench_press', 'ex_dip', 'ex_lateral_raise']);
    await openPlan(stored.id);
    await click(named('Dips verschieben'));
    await click(worded('Entfernen'));
    await quiet(8);
    await eventually(async () => expect(await storedLines(stored.id)).toEqual(['ex_bench_press', 'ex_lateral_raise']));
    expect(toastText()).toContain('Dips');

    await click(undoButton()!);
    await quiet(8);
    expect(lineNames()).toEqual(['Bankdrücken', 'Dips', 'Seitheben']);
    await eventually(async () => expect(await storedLines(stored.id)).toEqual(['ex_bench_press', 'ex_dip', 'ex_lateral_raise']));
  });

  it('may be emptied, and then cannot be started', async () => {
    const stored = await plan('Kurz', ['ex_plank']);
    await openPlan(stored.id);
    expect(isWorded('Starten')).toBe(true);
    await click(named('Plank verschieben'));
    await click(worded('Entfernen'));
    await quiet(8);
    await eventually(async () => expect(await storedLines(stored.id)).toEqual([]));
    expect((await getTrainingPlan(stored.id))?.name).toBe('Kurz');
    expect(isWorded('Starten')).toBe(false);
  });

  it('keeps its name when the field is left empty, and stores a new one when it is left', async () => {
    const stored = await plan('Push', ['ex_bench_press']);
    await openPlan(stored.id);
    await typeAndLeave(nameField(), '   ');
    await quiet(6);
    expect(nameField().value).toBe('Push');
    expect((await getTrainingPlan(stored.id))?.name).toBe('Push');

    await typeAndLeave(nameField(), 'Push A');
    await eventually(async () => expect((await getTrainingPlan(stored.id))?.name).toBe('Push A'));
  });

  it('does not offer an exercise twice: one that is in the plan stands marked and takes no tap', async () => {
    const stored = await plan('Push', ['ex_bench_press']);
    await openPlan(stored.id);
    await click(worded('Übung hinzufügen'));
    await until(() => pickerRow('ex_bench_press') !== null);
    expect(pickerRow('ex_bench_press').getAttribute('aria-disabled')).toBe('true');
    expect(plain(pickerRow('ex_bench_press').querySelector('.gym-picker__meta')?.textContent)).toMatch(/^Schon dabei/);
    await click(pickerRow('ex_bench_press'));
    // Nothing is marked: the button still waits.
    expect(worded('Hinzufügen').disabled).toBe(true);
  });

  it('is deleted at once, and «Rückgängig» brings the same plan back', async () => {
    const stored = await plan('Push', ['ex_bench_press', 'ex_dip']);
    await openPlan(stored.id);
    await click(worded('Plan löschen'));
    await until(() => calls.includes('back'));
    expect(await listTrainingPlans()).toEqual([]);
    expect(toastText()).toContain('Push');

    await click(undoButton()!);
    await eventually(async () => {
      const back = await getTrainingPlan(stored.id);
      expect(back?.name).toBe('Push');
      expect(back?.createdAt).toBe(stored.createdAt);
      expect(await storedLines(stored.id)).toEqual(['ex_bench_press', 'ex_dip']);
    });
  });

  it('is duplicated under a name that says so', async () => {
    const stored = await plan('Push', ['ex_bench_press', 'ex_dip']);
    await openPlan(stored.id);
    await click(worded('Plan duplizieren'));
    await until(() => toastText() !== '');
    const plans = await listTrainingPlans();
    expect(plans.map((entry) => entry.name).sort()).toEqual(['Push', 'Push (Kopie)']);
    const copy = plans.find((entry) => entry.id !== stored.id)!;
    expect(await storedLines(copy.id)).toEqual(['ex_bench_press', 'ex_dip']);
  });
});

/**
 * Back unmounts the screen without a blur (D241): what was typed into the
 * name and not left is stored like any other change, and a plan whose first
 * write was still on its way is a plan — never a draft as well.
 */
describe('a screen that goes with something typed (D241)', () => {
  const leaveScreen = async () => {
    await mounted?.unmount();
    mounted = null;
    await quiet(8);
  };
  const addOne = async (exerciseId: string) => {
    await click(worded('Übung hinzufügen'));
    await until(() => pickerRow(exerciseId) !== null);
    await click(pickerRow(exerciseId));
    await click(worded('1 hinzufügen'));
    await quiet(6);
  };

  it('stores a new name of a plan that exists, though the field was never left', async () => {
    const stored = await plan('Push', ['ex_bench_press']);
    await openPlan(stored.id);
    await act(async () => type(nameField(), 'Push B'));
    await leaveScreen();
    await eventually(async () => expect((await getTrainingPlan(stored.id))?.name).toBe('Push B'));
    expect(await storedLines(stored.id)).toEqual(['ex_bench_press']);
  });

  it('writes nothing for a plan that was only looked at', async () => {
    const stored = await plan('Push', ['ex_bench_press']);
    setClock({ now: () => new Date(2026, 9, 15, 9, 0, 0) });
    await openPlan(stored.id);
    await act(async () => nameField().dispatchEvent(new FocusEvent('focusout', { bubbles: true })));
    await leaveScreen();
    expect((await getTrainingPlan(stored.id))?.updatedAt).toBe(stored.updatedAt);
  });

  it('stores a plan in the making that has its exercise and a name typed, and leaves no draft of it', async () => {
    await openPlan(NEW_PLAN);
    await addOne('ex_squat');
    await act(async () => type(nameField(), 'Beine'));
    expect(await listTrainingPlans()).toEqual([]);
    await leaveScreen();
    await eventually(async () => expect((await listTrainingPlans()).map((entry) => entry.name)).toEqual(['Beine']));
    const plans = await listTrainingPlans();
    expect(await storedLines(plans[0]!.id)).toEqual(['ex_squat']);
    // It is gone from here, so it takes no address.
    expect(calls).toEqual([]);

    await openPlan(NEW_PLAN);
    expect(nameField().value).toBe('');
    expect(lineNames()).toEqual([]);
  });

  it('keeps a name alone as a draft for the next new plan, and stores nothing', async () => {
    await openPlan(NEW_PLAN);
    await act(async () => type(nameField(), 'Zug'));
    await leaveScreen();
    expect(await listTrainingPlans()).toEqual([]);
    await openPlan(NEW_PLAN);
    expect(nameField().value).toBe('Zug');
  });

  it('a plan whose first write is still on its way when the screen goes is one plan, and no draft', async () => {
    await openPlan(NEW_PLAN);
    await addOne('ex_squat');
    // The blur asks for the write, and the screen is gone before storage has answered.
    type(nameField(), 'Beine');
    nameField().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await leaveScreen();
    await eventually(async () => expect((await listTrainingPlans()).map((entry) => entry.name)).toEqual(['Beine']));

    await openPlan(NEW_PLAN);
    expect(nameField().value).toBe('');
    expect(lineNames()).toEqual([]);
    await typeAndLeave(nameField(), 'Arme');
    await quiet(6);
    // Nothing of the first plan came along: a name alone is no plan.
    expect((await listTrainingPlans()).map((entry) => entry.name)).toEqual(['Beine']);
  });

  it('a plan deleted from its screen stays deleted when the screen goes', async () => {
    const stored = await plan('Push', ['ex_bench_press']);
    await openPlan(stored.id);
    await click(worded('Plan löschen'));
    await until(() => calls.includes('back'));
    await leaveScreen();
    expect(await listTrainingPlans()).toEqual([]);
    await openPlan(NEW_PLAN);
    expect(nameField().value).toBe('');
  });
});

describe('an exercise of one’s own (O4, K2)', () => {
  it('shows how it will count before it is saved, and joins the plan with what was marked', async () => {
    const stored = await plan('Push', ['ex_bench_press']);
    await openPlan(stored.id);
    await click(worded('Übung hinzufügen'));
    await until(() => pickerRow('ex_dip') !== null);
    await click(pickerRow('ex_dip'));
    await click(worded('Nicht dabei? Eigene Übung anlegen'));

    const group = (id: string) => document.querySelector<HTMLElement>(`[aria-labelledby="${id}"]`)!;
    const chip = (within: HTMLElement, words: string) =>
      [...within.querySelectorAll<HTMLButtonElement>('.filter-chip')].find((candidate) => plain(candidate.textContent) === words)!;
    const legend = () => [...document.querySelectorAll('.gym-own__legend li')].map((item) => plain(item.textContent));

    // Nothing is chosen for the user: no main muscle, no distribution, and no save.
    expect(legend()).toEqual([]);
    expect(worded('Speichern und hinzufügen').disabled).toBe(true);

    const nameInput = document.querySelector<HTMLInputElement>('input[aria-label="Name"]')!;
    await act(async () => type(nameInput, 'Landmine Press'));
    await click(chip(group('gym-own-primary'), 'Schultern'));
    expect(legend()).toEqual(['Schultern 100 %']);
    await click(chip(group('gym-own-others'), 'Brust'));
    expect(legend()).toEqual(['Schultern 70 %', 'Brust 30 %']);
    await click(chip(group('gym-own-others'), 'Trizeps'));
    expect(legend()).toEqual(['Schultern 60 %', 'Brust 20 %', 'Trizeps 20 %']);
    // A third one waits: at most two.
    expect(chip(group('gym-own-others'), 'Rumpf').getAttribute('aria-disabled')).toBe('true');

    await click(worded('Speichern und hinzufügen'));
    await until(() => lineNames().length === 3);
    const own = (await exercisesRepository.getAll()).find((exercise) => exercise.name === 'Landmine Press')!;
    expect(own.builtIn).toBe(false);
    expect(own.muscles).toEqual(['shoulders', 'chest', 'triceps']);
    // What was marked before comes along, and the new one after it — once the
    // screen's queue has stored what it shows already.
    await eventually(async () => expect(await storedLines(stored.id)).toEqual(['ex_bench_press', 'ex_dip', own.id]));
  });
});

describe('«Pläne»', () => {
  it('offers the first plan where there is none, beside the Sixpack-Workout that is always there', async () => {
    await openPlans();
    expect([...document.querySelectorAll('.plan-card__name')].map((element) => plain(element.textContent))).toEqual(['Sixpack-Workout']);
    await click(worded('Ersten Plan erstellen'));
    expect(calls).toEqual(['new']);
  });

  it('shows a card per plan with its exercises and groups, and opens it by a tap', async () => {
    const push = await plan('Push A', ['ex_bench_press', 'ex_dip', 'ex_lateral_raise']);
    await openPlans();
    const card = document.querySelector<HTMLElement>(`.plan-card[data-plan="${push.id}"]`)!;
    expect(plain(card.querySelector('.plan-card__name')?.textContent)).toBe('Push A');
    expect(plain(card.querySelector('.plan-card__meta')?.textContent)).toBe('3 Übungen');
    expect([...card.querySelectorAll('.plan-card__group')].map((element) => plain(element.textContent))).toEqual(['Brust', 'Trizeps', 'Schultern']);
    await click(card.querySelector<HTMLElement>('.plan-card__main')!);
    expect(calls).toEqual([`open:${push.id}`]);
  });

  it('duplicates a plan from its card', async () => {
    const push = await plan('Push A', ['ex_bench_press']);
    await openPlans();
    await click(named('Push A duplizieren'));
    await until(() => document.querySelectorAll('.plan-card[data-plan]').length === 2);
    const plans = await listTrainingPlans();
    expect(plans.map((entry) => entry.name).sort()).toEqual(['Push A', 'Push A (Kopie)']);
    expect(plans.some((entry) => entry.id === push.id)).toBe(true);
  });

  it('deletes a plan without a gesture too, and «Rückgängig» brings it back as itself', async () => {
    const push = await plan('Push A', ['ex_bench_press']);
    await openPlans();
    const main = document.querySelector<HTMLElement>(`.plan-card[data-plan="${push.id}"] .plan-card__main`)!;
    await key(main, 'Delete');
    await until(() => document.querySelector('.plan-card[data-plan]') === null);
    expect(await listTrainingPlans()).toEqual([]);
    // The toast is said once the list has read again.
    await until(() => undoButton() !== null);
    await click(undoButton()!);
    await until(() => document.querySelector('.plan-card[data-plan]') !== null);
    expect((await getTrainingPlan(push.id))?.createdAt).toBe(push.createdAt);
  });

  it('does not offer to start a plan without an exercise', async () => {
    await plan('Voll', ['ex_bench_press']);
    const empty = await plan('Leer', ['ex_plank']);
    const { updateTrainingPlan } = await import('../../storage/services/trainingPlanService');
    await updateTrainingPlan(empty.id, { name: 'Leer', exercises: [] });
    await openPlans();
    expect(document.querySelector('button[aria-label="Voll starten"]')).not.toBeNull();
    expect(document.querySelector('button[aria-label="Leer starten"]')).toBeNull();
    expect(plain(document.querySelector(`.plan-card[data-plan="${empty.id}"] .plan-card__meta`)?.textContent)).toBe('Noch keine Übung');
  });
});
