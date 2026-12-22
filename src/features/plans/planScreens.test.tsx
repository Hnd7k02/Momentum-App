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
 * A plan stores every change at once, and one in the making begins with its
 * exercises and is stored with the first of them — under the name that was
 * typed, or one that says what it trains. A line is moved and taken away
 * without a gesture too (contract §13), and whatever is taken away comes back
 * as itself (D131). The gestures themselves are a finger's:
 * `rowGestures.test.ts` holds their arithmetic and `scripts/verify/plans.mjs`
 * the finger.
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
const searching = () => pickerRow('ex_squat') !== null;
const closeSearch = async () => {
  await click(document.querySelector<HTMLButtonElement>('.sheet__close')!);
  await until(() => !searching());
};
const undoButton = () => document.querySelector<HTMLButtonElement>('.toast .toast__action');
const toastText = () => plain(document.querySelector('.toast .toast__message')?.textContent);
const storedLines = async (id: string) =>
  [...((await getTrainingPlan(id))?.exercises ?? [])].sort((a, b) => a.order - b.order).map((line) => line.exerciseId);

async function plan(name: string, ids: string[]) {
  return createTrainingPlan({ name, exercises: ids.map((exerciseId) => ({ exerciseId })) });
}

describe('a plan in the making', () => {
  it('begins with its exercises: the search stands by itself, once, and closed without a choice the name is next', async () => {
    await openPlan(NEW_PLAN);
    await until(searching);
    expect(document.activeElement).not.toBe(nameField());
    expect(nameField().value).toBe('');
    expect(lineNames()).toEqual([]);

    await closeSearch();
    expect(document.activeElement).toBe(nameField());
    expect(plain(document.querySelector('.stage-header__subtitle')?.textContent)).toBe('Noch nicht gespeichert: Füge eine erste Übung hinzu.');
    expect(isWorded('Starten')).toBe(false);
    expect(isWorded('Plan löschen')).toBe(false);
    await quiet(6);
    // It does not come back, and nothing was stored.
    expect(searching()).toBe(false);
    expect(await listTrainingPlans()).toEqual([]);
  });

  it('is stored under a name that was typed first, with its first exercises and not before', async () => {
    await openPlan(NEW_PLAN);
    await until(searching);
    await closeSearch();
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

  it('is named after what it trains where nobody named it, stored at once, and keeps a name given later', async () => {
    await plan('Beine', ['ex_leg_press']);
    await openPlan(NEW_PLAN);
    await until(() => pickerRow('ex_squat') !== null);
    await click(pickerRow('ex_squat'));
    await click(worded('1 hinzufügen'));
    await until(() => calls.length > 0);
    expect(lineNames()).toEqual(['Kniebeuge']);
    // «Beine» is taken.
    expect(nameField().value).toBe('Beine 2');
    const id = calls[0]!.slice('stored:'.length);
    expect((await getTrainingPlan(id))?.name).toBe('Beine 2');
    expect(await storedLines(id)).toEqual(['ex_squat']);

    // Another exercise names nothing again, and neither does an emptied field.
    await typeAndLeave(nameField(), 'Montag');
    await eventually(async () => expect((await getTrainingPlan(id))?.name).toBe('Montag'));
    await click(worded('Übung hinzufügen'));
    await until(() => pickerRow('ex_bench_press') !== null);
    await click(pickerRow('ex_bench_press'));
    await click(worded('1 hinzufügen'));
    await eventually(async () => expect(await storedLines(id)).toEqual(['ex_squat', 'ex_bench_press']));
    expect((await getTrainingPlan(id))?.name).toBe('Montag');
    expect(await listTrainingPlans()).toHaveLength(2);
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

  it('puts it back too where the plan was left and opened again meanwhile, and the next change keeps it', async () => {
    const stored = await plan('Push', ['ex_bench_press', 'ex_dip', 'ex_lateral_raise']);
    const place = (name: string) =>
      frame(
        <PlanScreen key={name} planId={stored.id} onBack={() => undefined} onStored={() => undefined} onGone={() => calls.push('gone')} />,
      );
    mounted = await mount(place('first'));
    await until(() => lineNames().length === 3);
    await click(named('Dips verschieben'));
    await click(worded('Entfernen'));
    await until(() => undoButton() !== null);
    await mounted.rerender(place('again'));
    await until(() => lineNames().length === 2);
    await click(undoButton()!);
    await until(() => lineNames().length === 3);
    expect(lineNames()).toEqual(['Bankdrücken', 'Dips', 'Seitheben']);
    await key(named('Dips verschieben'), 'ArrowUp');
    await eventually(async () => expect(await storedLines(stored.id)).toEqual(['ex_dip', 'ex_bench_press', 'ex_lateral_raise']));
  });

  it('puts it back beside a name typed there meanwhile: neither takes the other away', async () => {
    const stored = await plan('Push', ['ex_bench_press', 'ex_dip', 'ex_lateral_raise']);
    const place = (name: string) =>
      frame(
        <PlanScreen key={name} planId={stored.id} onBack={() => undefined} onStored={() => undefined} onGone={() => calls.push('gone')} />,
      );
    mounted = await mount(place('first'));
    await until(() => lineNames().length === 3);
    await click(named('Dips verschieben'));
    await click(worded('Entfernen'));
    await until(() => undoButton() !== null);
    await mounted.rerender(place('again'));
    await until(() => lineNames().length === 2);
    if (!nameField()) await click(named('Name ändern'));
    // The tap takes the focus out of the field on its way.
    await typeAndLeave(nameField(), 'Push B');
    await click(undoButton()!);
    await eventually(async () => {
      expect(await storedLines(stored.id)).toEqual(['ex_bench_press', 'ex_dip', 'ex_lateral_raise']);
      expect((await getTrainingPlan(stored.id))!.name).toBe('Push B');
    });
    await until(() => lineNames().length === 3);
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
  /** The first exercise of a new plan: its search stands already. */
  const addFirst = async (exerciseId: string) => {
    await until(() => pickerRow(exerciseId) !== null);
    await click(pickerRow(exerciseId));
    await click(worded('1 hinzufügen'));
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

  it('stores a plan in the making whose exercises were added a moment ago, and leaves no draft of it', async () => {
    await openPlan(NEW_PLAN);
    await until(() => pickerRow('ex_squat') !== null);
    await click(pickerRow('ex_squat'));
    // Added, and gone before its name was looked for.
    worded('1 hinzufügen').click();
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
    await until(searching);
    await closeSearch();
    await act(async () => type(nameField(), 'Zug'));
    await leaveScreen();
    expect(await listTrainingPlans()).toEqual([]);
    await openPlan(NEW_PLAN);
    expect(nameField().value).toBe('Zug');
    // Its exercises are what it still needs.
    await until(searching);
  });

  it('a plan whose first write is still on its way when the screen goes is one plan, and no draft', async () => {
    await openPlan(NEW_PLAN);
    await addFirst('ex_squat');
    // The blur asks for the write, and the screen is gone before storage has answered.
    type(nameField(), 'Montag');
    nameField().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await leaveScreen();
    await eventually(async () => expect((await listTrainingPlans()).map((entry) => entry.name)).toEqual(['Montag']));

    await openPlan(NEW_PLAN);
    expect(nameField().value).toBe('');
    expect(lineNames()).toEqual([]);
    await typeAndLeave(nameField(), 'Arme');
    await quiet(6);
    // Nothing of the first plan came along: a name alone is no plan.
    expect((await listTrainingPlans()).map((entry) => entry.name)).toEqual(['Montag']);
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
    expect(plain(card.querySelector('.plan-card__meta')?.textContent)).toBe('3 Übungen · noch nie gestartet');
    expect([...card.querySelectorAll('.plan-card__group')].map((element) => plain(element.textContent))).toEqual(['Brust', 'Trizeps', 'Schultern']);
    // One control beside the card itself: its start. A copy is made on the plan's own screen.
    expect([...card.querySelectorAll('button')].map((button) => button.getAttribute('aria-label'))).toEqual([null, 'Push A starten']);
    await click(card.querySelector<HTMLElement>('.plan-card__main')!);
    expect(calls).toEqual([`open:${push.id}`]);
  });

  it('says how many there are, keeps the Sixpack-Workout after them, and drops the hint once four fill the page', async () => {
    const said = () => plain(document.querySelector('.stage-header__subtitle')?.textContent);
    const hint = () => document.querySelector('.plans-place__hint') !== null;
    await plan('Push', ['ex_bench_press']);
    await openPlans();
    expect(said()).toBe('1 Plan');
    expect(hint()).toBe(true);
    expect([...document.querySelectorAll('.plan-card__name')].map((element) => plain(element.textContent))).toEqual(['Push', 'Sixpack-Workout']);
    await mounted?.unmount();

    for (const name of ['Pull', 'Beine', 'Arme']) await plan(name, ['ex_dip']);
    await openPlans();
    expect(said()).toBe('4 Pläne');
    expect(hint()).toBe(false);
    expect([...document.querySelectorAll('.plan-card__name')].map((element) => plain(element.textContent)).pop()).toBe('Sixpack-Workout');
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
