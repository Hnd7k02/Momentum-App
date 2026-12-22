// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import { act, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetBackLayers } from '../../app/backLayer';
import { useDoubleTap } from '../../app/useDoubleTap';
import { WeightUnitProvider } from '../../app/useWeights';
import { forgetPress } from '../../components/pressOrigin';
import { forgetDrafts } from '../../components/sheetDraft';
import { ToastOutlet, ToastProvider } from '../../components/Toast';
import { setClock } from '../../core/clock';
import { I18nProvider } from '../../i18n/I18nProvider';
import { closeDatabase, deleteDatabase } from '../../storage/db';
import { gymSetsRepository } from '../../storage/repositories';
import { applyOnboarding } from '../../storage/services/configurationService';
import {
  addSet,
  draftFromPlan,
  ensureExerciseCatalogue,
  finishSession,
  recordBodyweight,
  startSessionFromDraft,
  type SessionDraft,
} from '../../storage/services/gymService';
import { createTrainingPlan } from '../../storage/services/trainingPlanService';
import { mount, quiet, until, type Mounted } from '../../test/dom';
import { FakeHistory } from '../../test/history';
import { WorkoutScreen } from './WorkoutScreen';

/**
 * How a row is left on a real phone: with the focus really in its field, and
 * with what a tap does to it. Chrome gives a tapped button the focus. Safari
 * gives it none; it hands it to the nearest thing around the button that
 * takes one, which is the workout itself.
 */

const WEDNESDAY = '2026-10-14';
const BENCH = 'ex_bench_press';
const KG = (n: number) => `Gewicht in Kilogramm, Bankdrücken, Satz ${n}`;
const REPS = (n: number, name = 'Bankdrücken') => `Wiederholungen, ${name}, Satz ${n}`;
const CONFIRM = (n: number) => `Satz ${n} von Bankdrücken bestätigen`;
const REMOVE = (n: number) => `Satz ${n} von Bankdrücken entfernen`;

let mounted: Mounted | null = null;
let closed = 0;
let history: FakeHistory;
const realHistory = window.history;
const today = () => setClock({ now: () => new Date(2026, 9, 14, 9, 0, 0) });

beforeEach(async () => {
  await deleteDatabase();
  setClock({ now: () => new Date(2026, 9, 7, 9, 0, 0) });
  await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
  await ensureExerciseCatalogue();
  today();
  closed = 0;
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

/** The app's own shell: a double tap on what gives way is one tap. */
function Shell({ children }: { children: ReactNode }) {
  return <div {...useDoubleTap()}>{children}</div>;
}

async function open(props: { sessionId?: string; draft?: SessionDraft }) {
  await mounted?.unmount();
  await quiet(4);
  mounted = await mount(
    <I18nProvider language="de" setLanguage={() => undefined}>
      <WeightUnitProvider unit="kg">
        <ToastProvider>
          <Shell>
            <WorkoutScreen
              sessionId={props.sessionId ?? null}
              draft={props.draft ?? null}
              planName="Push"
              free={false}
              date={WEDNESDAY}
              onClose={() => {
                closed += 1;
              }}
            />
          </Shell>
          <ToastOutlet />
        </ToastProvider>
      </WeightUnitProvider>
    </I18nProvider>,
  );
  await until(() => document.querySelector('.workout__bar') !== null);
  await quiet(6);
}

const draftOf = async (...ids: string[]) =>
  draftFromPlan(await createTrainingPlan({ name: 'Push', exercises: ids.map((exerciseId) => ({ exerciseId })) }));
/** A workout of today with one bench press set of 80 kg × 8 in it. */
async function begun(...ids: string[]): Promise<string> {
  const session = await startSessionFromDraft(await draftOf(BENCH, ...ids), WEDNESDAY);
  await addSet({ sessionId: session.id, exerciseId: BENCH, reps: 8, weightGrams: 80000 });
  return session.id;
}
async function lastWeek(exerciseId: string, weightGrams: number) {
  setClock({ now: () => new Date(2026, 9, 7, 18, 0, 0) });
  const session = await startSessionFromDraft(await draftOf(exerciseId), '2026-10-07');
  for (let set = 0; set < 2; set += 1) await addSet({ sessionId: session.id, exerciseId, reps: 8, weightGrams });
  await finishSession(session.id);
  today();
}

const plain = (text: string | null | undefined): string => (text ?? '').replace(/\u00a0/g, ' ').trim();
const find = <T extends HTMLElement>(selector: string, words: string): T => {
  const found = [...document.querySelectorAll<T>(selector)].find(
    (element) => element.getAttribute('aria-label') === words || plain(element.textContent) === words,
  );
  if (!found) throw new Error(`no ${selector} «${words}»`);
  return found;
};
const button = (words: string) => find<HTMLButtonElement>('button', words);
const field = (label: string) => find<HTMLInputElement>('input', label);
/** What stands in the open row, or in a done one, as a person reads it. */
const row = (kind: 'open' | 'done' = 'open') => {
  const element = document.querySelector(`.workout-card .workout-set--${kind}`)!;
  const inputs = [...element.querySelectorAll('input')].map((input) => input.value);
  return `${plain(element.querySelector('.workout-set__sign')?.textContent)}${inputs.join(' × ')}`;
};
const said = () => plain(document.querySelector('.toast .toast__message')?.textContent) || plain(document.querySelector('.workout-card__missing')?.textContent);
const stored = async (exerciseId = BENCH) =>
  (await gymSetsRepository.getAll())
    .filter((set) => set.exerciseId === exerciseId && set.date === WEDNESDAY)
    .sort((a, b) => a.order - b.order)
    .map((set) => `${set.weightGrams / 1000} × ${set.reps}`);

/** Types with the focus really in the field, as a keypad does. */
const type = (label: string, text: string) =>
  act(async () => {
    const input = field(label);
    input.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
const typeSet = async (n: number, load: string, reps: string) => {
  await type(KG(n), load);
  await type(REPS(n), reps);
};
/** «Fertig» above the keypad: the focus goes to nothing. */
const fertig = () => act(async () => (document.activeElement as HTMLElement).blur());

type Phone = (target: HTMLElement) => void;
const chrome: Phone = (target) => target.focus();
const safari: Phone = (target) => target.parentElement!.closest<HTMLElement>('[tabindex]')!.focus();
/** A finger on a button: the press, the focus it moves, its click. */
const finger = (target: HTMLElement, focus: Phone = safari) =>
  act(async () => {
    target.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    target.dispatchEvent(new Event('pointerup', { bubbles: true }));
    focus(target);
    target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: 340, clientY: 300 }));
  });
const wait = (ms: number) => act(async () => new Promise<void>((resolve) => setTimeout(resolve, ms)));

describe.each([
  ['Chrome', chrome],
  ['Safari', safari],
] as const)('a tap on something of the row’s own, in %s', (_, phone) => {
  it('the unit: the number stands in the other unit, and waits', async () => {
    await open({ draft: await draftOf(BENCH) });
    await typeSet(1, '135', '8');
    await finger(button('Pfund'), phone);
    await quiet();
    expect([row(), await stored()]).toEqual(['135 × 8', []]);
    await finger(button(CONFIRM(1)), phone);
    await until(() => document.querySelector('.workout-set--done') !== null);
    await quiet();
    expect(await stored()).toEqual(['61.235 × 8']);
  });

  it('the unit, after repetitions typed beside a tapped weight: the weight is the same plate', async () => {
    await lastWeek(BENCH, 60000);
    await open({ draft: await draftOf(BENCH) });
    await finger(button('Wie zuletzt'), phone);
    await type(REPS(1), '9');
    await finger(button('Pfund'), phone);
    await quiet();
    expect([row(), await stored()]).toEqual(['132,28 × 9', []]);
    await finger(button('Kilogramm'), phone);
    await quiet();
    expect(row()).toBe('60 × 9');
    await finger(button(CONFIRM(1)), phone);
    await until(() => document.querySelector('.workout-set--done') !== null);
    await quiet();
    expect(await stored()).toEqual(['60 × 9']);
  });

  it('a repetition more: the row says it, and waits for its check', async () => {
    await lastWeek(BENCH, 80000);
    await open({ draft: await draftOf(BENCH) });
    await typeSet(1, '80', '8');
    await finger(button('+1 Wdh.'), phone);
    await quiet();
    expect([row(), await stored()]).toEqual(['80 × 9', []]);
  });

  it('«Wie zuletzt» for the weight, where only the repetitions were typed', async () => {
    await recordBodyweight(80, '2026-10-07');
    await lastWeek('ex_dip', 20000);
    await open({ draft: await draftOf('ex_dip') });
    await type(REPS(1, 'Dips'), '7');
    await finger(button('Wie zuletzt'), phone);
    await quiet();
    expect([row(), await stored('ex_dip')]).toEqual(['+20 × 7', []]);
  });

  it('«Wie zuletzt» for the repetitions, at the first tap', async () => {
    await lastWeek(BENCH, 80000);
    await open({ draft: await draftOf(BENCH) });
    await type(KG(1), '82,5');
    await finger(button('Wie zuletzt'), phone);
    await quiet();
    expect([row(), said()]).toEqual(['82,5 × 8', '']);
  });

  it('the check: one set, or the caret where something is missing', async () => {
    await open({ draft: await draftOf(BENCH) });
    await type(KG(1), '80');
    await finger(button(CONFIRM(1)), phone);
    await quiet();
    expect(document.activeElement).toBe(field(REPS(1)));
    await type(REPS(1), '8');
    await finger(button(CONFIRM(1)), phone);
    await quiet();
    expect(await stored()).toEqual(['80 × 8']);
  });
});

describe('«Fertig», and then the check', () => {
  it('is one set; a tap later on takes it away', async () => {
    await open({ draft: await draftOf(BENCH) });
    await typeSet(1, '80', '8');
    await fertig();
    await wait(500);
    await finger(button(REMOVE(1)));
    await quiet();
    expect([await stored(), said()]).toEqual([['80 × 8'], '']);
    await wait(400);
    await finger(button(REMOVE(1)));
    await quiet();
    expect([await stored(), said()]).toEqual([[], 'Satz 1 von Bankdrücken entfernt.']);
  });
});

describe('a correction with the caret still in its field', () => {
  it('is stored when Back closes the workout', async () => {
    await open({ sessionId: await begun() });
    await type(REPS(1), '10');
    history.back();
    await until(() => closed > 0);
    expect(await stored()).toEqual(['80 × 10']);
  });

  it('is stored before a tap that takes no focus', async () => {
    await open({ sessionId: await begun() });
    await type(REPS(1), '10');
    await act(async () => button('Training beenden').click());
    await until(() => document.querySelector('.workout--done') !== null);
    await quiet();
    expect(await stored()).toEqual(['80 × 10']);
  });
});

describe('a write that the browser gives up', () => {
  /** The next write of a set fails, as with a full device or an app put away in that moment. */
  function nextWriteFails() {
    const real = IDBDatabase.prototype.transaction;
    let failed = false;
    const spy = vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(function (this: IDBDatabase, ...of) {
      const tx = real.apply(this, of);
      const stores = typeof of[0] === 'string' ? [of[0]] : [...(of[0] as Iterable<string>)];
      if (!failed && of[1] === 'readwrite' && stores.includes('gymSets')) {
        failed = true;
        queueMicrotask(() => tx.abort());
      }
      return tx;
    });
    return async () => {
      await until(() => failed);
      await quiet();
      spy.mockRestore();
    };
  }
  const FAILED = 'Das hat nicht geklappt. Versuch es noch einmal.';

  it.each(['Training beenden', 'Zurück'])('«%s» leaves the workout open, with the set in its row', async (words) => {
    await open({ draft: await draftOf(BENCH) });
    await typeSet(1, '80', '8');
    const over = nextWriteFails();
    await finger(button(words));
    await over();
    expect([await stored(), row(), said(), closed]).toEqual([[], '80 × 8', FAILED, 0]);
    // The next try goes through.
    await finger(button(CONFIRM(1)));
    await quiet();
    expect(await stored()).toEqual(['80 × 8']);
  });

  it('is said on the way to the next exercise', async () => {
    await open({ sessionId: await begun('ex_incline_press') });
    await typeSet(2, '80', '9');
    const over = nextWriteFails();
    await finger(button('Weiter: Schrägbank Kurzhantel'));
    await over();
    expect([await stored(), said()]).toEqual([['80 × 8'], FAILED]);
  });

  it('puts a corrected row back to what is stored', async () => {
    await open({ sessionId: await begun() });
    await type(REPS(1), '10');
    const over = nextWriteFails();
    await fertig();
    await over();
    expect([await stored(), row('done'), said()]).toEqual([['80 × 8'], '80 × 8', FAILED]);
  });
});

describe('a typed row that Back kept', () => {
  it('holds the end of the workout once, as one filled by a pill does', async () => {
    const sessionId = await begun();
    await open({ sessionId });
    await typeSet(2, '80', '9');
    history.back();
    await until(() => closed > 0);
    await open({ sessionId });
    expect(row()).toBe('80 × 9');
    await finger(button('Training beenden'));
    await quiet();
    expect([document.querySelector('.workout--done'), said()]).toEqual([null, 'Satz 2 ist noch nicht bestätigt.']);
    await wait(400);
    await finger(button('Training beenden'));
    await until(() => document.querySelector('.workout--done') !== null);
    expect(await stored()).toEqual(['80 × 8']);
  });
});

it('a comma typed twice is one', async () => {
  await open({ sessionId: await begun() });
  await typeSet(2, '82,,5', '8');
  await fertig();
  await quiet();
  await type(KG(1), '77,,5');
  await fertig();
  await quiet();
  expect(await stored()).toEqual(['77.5 × 8', '82.5 × 8']);
});
