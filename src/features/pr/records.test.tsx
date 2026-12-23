// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetBackLayers } from '../../app/backLayer';
import { WeightUnitProvider } from '../../app/useWeights';
import { forgetDrafts } from '../../components/sheetDraft';
import { ToastOutlet, ToastProvider } from '../../components/Toast';
import { setClock } from '../../core/clock';
import type { Attempt } from '../../core/model/v5';
import { I18nProvider } from '../../i18n/I18nProvider';
import { closeDatabase, deleteDatabase } from '../../storage/db';
import { weightEntriesRepository } from '../../storage/repositories/weight';
import { freezeAt, logWorkout, setUpDevice } from '../../storage/services/fixtures/device';
import { attempts, pins, saveAttempt } from '../../storage/services/singles';
import { eventually, mount, quiet, until, type Mounted } from '../../test/dom';
import { FakeHistory } from '../../test/history';
import Records from './Records';

/**
 * The PR room against real storage: what it shows of the sets and attempts
 * there are, that nothing is stored before «Geschafft» or «Nicht geschafft»,
 * and that every write can be taken back.
 */
const TODAY = '2026-10-14';
const BENCH = 'ex_bench_press';
let mounted: Mounted | null = null;
let history: FakeHistory;
const realHistory = window.history;

beforeEach(async () => {
  await deleteDatabase();
  forgetDrafts();
  freezeAt('2026-06-01');
  await setUpDevice();
  freezeAt(TODAY);
  history = new FakeHistory();
  Object.defineProperty(window, 'history', { value: history, configurable: true });
  resetBackLayers();
});
afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
  await quiet(4);
  Object.defineProperty(window, 'history', { value: realHistory, configurable: true });
  setClock(null);
  await closeDatabase();
});

const attempt = (date: string, kg: number, part: Partial<Attempt> = {}) =>
  saveAttempt({
    id: `${part.exerciseId ?? BENCH}-${date}-${kg}`, date, exerciseId: BENCH, weightGrams: kg * 1000, success: true, createdAt: `${date}T10:00:00.000Z`, ...part,
  });

async function open() {
  mounted = await mount(
    <I18nProvider language="de" setLanguage={() => undefined}>
      <WeightUnitProvider unit="kg">
        <ToastProvider>
          <Records onBack={() => undefined} />
          <ToastOutlet />
        </ToastProvider>
      </WeightUnitProvider>
    </I18nProvider>,
  );
  await until(() => document.querySelector('.pr-primary') !== null);
}

const plain = (element: Element | null | undefined) => (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
const text = (selector: string) => plain(document.querySelector(selector));
const texts = (selector: string) => [...document.querySelectorAll(selector)].map(plain);
const field = () => document.querySelector<HTMLInputElement>('.pr-figure input')!;
const click = (target: HTMLElement) => act(async () => target.click());
/** A tap on the button with these words, in what lies on top, once it stands there. */
async function tap(words: string, times = 1) {
  const found = () => [...document.querySelectorAll<HTMLButtonElement>('button')].filter((button) => plain(button) === words).pop();
  await until(() => found() !== undefined);
  const button = found()!;
  await act(async () => {
    for (let i = 0; i < times; i += 1) button.click();
  });
}
function type(input: HTMLInputElement, value: string, event = 'input') {
  return act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event(event, { bubbles: true }));
  });
}
/** What is stored, read inside `act`: the room may still be reading it too. */
async function stored(): Promise<Attempt[]> {
  let all: Attempt[] = [];
  await act(async () => {
    all = await attempts.getAll();
  });
  return all;
}
const kilos = async () => (await stored()).map((entry) => entry.weightGrams / 1000).sort((a, b) => a - b);

describe('the room before its first PR', () => {
  it('offers the lifts everybody knows, and the bar everybody begins with', async () => {
    await open();
    expect(text('.pr-empty h2')).toBe('Noch ist die Stange leer');
    expect(texts('.pr-shortcuts .pr-row')).toEqual(['Bankdrücken', 'Kniebeuge', 'Kreuzheben']);
    await click(document.querySelector<HTMLElement>('.pr-shortcuts .pr-row')!);
    expect(field().value).toBe('');
    expect(field().placeholder).toBe('20');
    expect(text('.pr-plates')).toBe('Nur die Stange, 20 kg');
    await quiet();
    expect(await kilos()).toEqual([]);
  });

  it('offers one\'s own exercises with their heaviest set, which is a set and no PR', async () => {
    await logWorkout('2026-10-12', [[BENCH, 60, 10], [BENCH, 67.5, 8], ['ex_squat', 85, 6]]);
    freezeAt(TODAY);
    await open();
    expect(texts('.pr-shortcuts .pr-row')).toEqual(['KniebeugeSchwerster Satz 85 kg × 6', 'BankdrückenSchwerster Satz 67,5 kg × 8']);
    expect(document.querySelectorAll('.pr-slide')).toHaveLength(0);
  });

  it('says of the very first PR that it is the first, and of the next exercise that it is new here', async () => {
    await open();
    await tap('Bankdrücken');
    await tap('Geschafft');
    await until(() => document.querySelector('.pr-won') !== null);
    expect(text('.pr-won h1')).toBe('Dein erster PR');
    await tap('Fertig');
    await tap('Kniebeuge');
    await tap('Geschafft');
    await until(() => document.querySelector('.pr-won') !== null);
    expect(text('.pr-won h1')).toBe('Neuer PR');
    expect(text('.pr-won .pr-label p')).toBe('Neu in der Sammlung');
    expect(await kilos()).toEqual([20, 20]);
  });
});

describe('an exhibit', () => {
  it('says what was lifted, when, against the bodyweight of that day, and what it is more', async () => {
    await weightEntriesRepository.put({ id: 'w', date: '2026-09-01', kg: 78, createdAt: 'x', updatedAt: 'x' });
    // Heavier since: the lift of October 3 is read against the weight of its own day.
    await weightEntriesRepository.put({ id: 'v', date: '2026-10-10', kg: 100, createdAt: 'x', updatedAt: 'x' });
    await attempt('2026-08-08', 95);
    await attempt('2026-10-03', 100);
    await open();
    expect(text('.pr-label__name')).toBe('Bankdrücken');
    expect(texts('.pr-slide .pr-label > *').slice(1)).toEqual(['100 kg', '3. Oktober', '+5 kg seit August']);
    // One exhibit is no collection yet.
    expect(document.querySelector('.pr-collection')).toBeNull();
  });

  it('keeps the workout source in the detail', async () => {
    await logWorkout('2026-10-12', [[BENCH, 110, 1]]);
    freezeAt(TODAY);
    await open();
    expect(texts('.pr-slide .pr-label > *')[2]).toBe('12. Oktober');
    await click(document.querySelector<HTMLElement>('.pr-slide')!);
    expect(text('.pr-layer .pr-label')).toContain('1 Wiederholung im Training');
    expect(await kilos()).toEqual([]);
  });

  it('has a page with every attempt, and a line only once its records span days', async () => {
    await attempt('2026-10-03', 95);
    await attempt('2026-10-03', 100, { createdAt: '2026-10-03T10:05:00.000Z' });
    await open();
    await click(document.querySelector<HTMLElement>('.pr-slide')!);
    expect(document.querySelector('.pr-stair')).toBeNull();
    await tap('Neuer Versuch');
    await type(field(), '105');
    await tap('Geschafft');
    await tap('Fertig');
    await until(() => document.querySelector('.pr-stair') !== null);
    expect(document.querySelector('.pr-stair')!.getAttribute('aria-label')!.replace(/\s+/g, ' ')).toBe('3. Okt. 95 kg, 3. Okt. 100 kg, 14. Okt. 105 kg');
    expect(texts('.pr-history .pr-row')).toEqual(['14. OktoberGeschafft105 kg+5 kg', '3. OktoberGeschafft100 kg+5 kg', '3. OktoberGeschafft95 kgErster PR']);
  });

  it('is put in front of all others, and let go again', async () => {
    await attempt('2026-08-08', 100);
    await attempt('2026-10-03', 140, { exerciseId: 'ex_squat' });
    await open();
    expect(texts('.pr-tile span')).toEqual(['Kniebeuge', 'Bankdrücken']);
    await click(document.querySelectorAll<HTMLElement>('.pr-tile')[1]!);
    await click(document.querySelector<HTMLElement>('.pr-slide[aria-current]')!);
    await tap('Ganz nach vorne');
    await until(() => text('.toast__message') === 'Bankdrücken steht jetzt ganz vorne');
    expect((await pins.get('pin'))?.exerciseId).toBe(BENCH);
    expect(texts('.pr-tile span')).toEqual(['Bankdrücken', 'Kniebeuge']);
    await tap('Steht ganz vorne');
    await until(() => text('.toast__message') === 'Der neueste PR steht wieder vorne');
    expect(await pins.get('pin')).toBeUndefined();
    await tap('Rückgängig');
    await eventually(async () => expect((await pins.get('pin'))?.exerciseId).toBe(BENCH));
  });
});

describe('a new attempt', () => {
  beforeEach(async () => {
    await attempt('2026-09-12', 100);
    await open();
    await tap('Neuer Versuch');
  });

  it('begins at the record, in grey, and loads the bar step by step without storing a thing', async () => {
    expect([field().value, field().placeholder]).toEqual(['', '100']);
    expect(text('.pr-feedback')).toBe('Dein Rekord vom 12. September');
    expect(text('.pr-plates')).toBe('Stange 20 kg · pro Seite 25 + 15');
    await click(document.querySelector<HTMLElement>('.pr-dial > button:last-child')!);
    expect(field().value).toBe('102,5');
    expect(text('.pr-feedback')).toBe('2,5 kg mehr als dein Rekord');
    expect(text('.pr-plates')).toBe('Stange 20 kg · pro Seite 25 + 15 + 1,25');
    expect(document.querySelectorAll('.pr-attempt [data-plate]')).toHaveLength(0);
    await tap('−10');
    expect(text('.pr-feedback')).toBe('7,5 kg weniger als dein Rekord');
    // What the plates of a gym cannot make is drawn as near as it goes, and not put into words.
    await type(field(), '101');
    expect(text('.pr-plates')).toBe('');
    await quiet();
    expect(await kilos()).toEqual([100]);
  });

  it('that beats the record is a PR with its step, and is taken back with one tap', async () => {
    await type(field(), '105');
    // Tapped twice in a hurry, it is still one attempt.
    await tap('Geschafft', 2);
    await until(() => document.querySelector('.pr-won') !== null);
    expect(text('.pr-won h1')).toBe('Neuer PR');
    expect(text('.pr-won .pr-label p')).toBe('+5 kg seit September');
    expect(document.querySelectorAll('.pr-won .pr-weight')).toHaveLength(1);
    expect(await kilos()).toEqual([100, 105]);
    await tap('Rückgängig');
    expect(document.querySelector('.pr-won')).toBeNull();
    await until(() => text('.pr-slide .pr-weight') === '100 kg');
    expect(await kilos()).toEqual([100]);
  });

  it('that does not is stored and said, without a celebration — a second one of the same weight too', async () => {
    await type(field(), '90');
    await tap('Geschafft');
    await until(() => text('.toast__message') !== '');
    expect(text('.toast__message')).toBe('90 kg gespeichert. Dein Rekord bleibt 100 kg.');
    await tap('Neuer Versuch');
    await type(field(), '90');
    await tap('Geschafft');
    await until(() => text('.toast__message').includes('schon'));
    expect(text('.toast__message')).toBe('90 kg gespeichert. Das stand an diesem Tag schon da.');
    expect(await kilos()).toEqual([90, 90, 100]);
    expect(document.querySelector('.pr-won')).toBeNull();
    await tap('Rückgängig');
    await eventually(async () => expect(await kilos()).toEqual([90, 100]));
  });

  it('that was missed is kept and changes no record', async () => {
    await type(field(), '110');
    await tap('Nicht geschafft');
    await until(() => text('.toast__message') !== '');
    expect(text('.toast__message')).toBe('110 kg als nicht geschafft gespeichert');
    expect(text('.pr-slide .pr-weight')).toBe('100 kg');
    expect((await stored()).find((entry) => entry.weightGrams === 110_000)?.success).toBe(false);
  });

  it('asks for a weight it can read, and knows no day after today', async () => {
    await type(field(), '1,25,5');
    await tap('Geschafft');
    expect(text('.pr-feedback')).toBe('Prüfe das Gewicht');
    const day = document.querySelector<HTMLInputElement>('.pr-date input')!;
    await type(day, '2026-10-13', 'change');
    expect(text('.pr-date')).toBe('Gestern');
    // An iPhone's calendar offers days beyond `max`.
    day.removeAttribute('max');
    await type(day, '2026-11-01', 'change');
    expect(text('.pr-date')).toBe('Heute');
    expect(await kilos()).toEqual([100]);
  });

  it('is entered in pounds where the plates are pounds, and is said in them from then on', async () => {
    const unit = () => document.querySelector<HTMLButtonElement>('.pr-unit')!;
    expect(unit().getAttribute('aria-label')).toBe('Einheit wechseln zu lb');
    // Nothing typed: the record in grey is the same weight in the other unit.
    await click(unit());
    expect([field().value, field().placeholder, text('.pr-unit b')]).toEqual(['', '220,46', 'lb']);
    await click(unit());
    expect([field().placeholder, text('.pr-unit b')]).toEqual(['100', 'kg']);
    // Typed: the number stays, as on the bar.
    await type(field(), '225');
    await click(unit());
    expect(field().value).toBe('225');
    expect(text('.pr-plates')).toBe('Stange 45 lb · pro Seite 2 × 45');
    await tap('Geschafft');
    await until(() => document.querySelector('.pr-won') !== null);
    expect(text('.pr-won .pr-weight')).toBe('225 lb');
    expect((await stored()).find((entry) => entry.date === TODAY)).toMatchObject({ weightGrams: 102_058, weightUnit: 'lb' });
    await tap('Fertig');
    expect(text('.pr-slide .pr-weight')).toBe('225 lb');
    // The next one begins where this one was: at 225 lb. The kilograms of September stay kilograms.
    await tap('Neuer Versuch');
    expect([field().placeholder, text('.pr-unit b')]).toEqual(['225', 'lb']);
    await click(document.querySelector<HTMLElement>('.pr-attempt .pr-head button')!);
    await click(document.querySelector<HTMLElement>('.pr-slide')!);
    expect(texts('.pr-history .pr-row__weight')).toEqual(['225 lb+4,54 lb', '100 kgErster PR']);
  });

  it('stands there again after Back, once, and is gone after its cross', async () => {
    const day = () => document.querySelector<HTMLInputElement>('.pr-date input')!;
    await type(field(), '107,5');
    await type(day(), '2026-10-01', 'change');
    await quiet(4);
    await act(async () => {
      history.back();
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
    await until(() => document.querySelector('.pr-attempt') === null);
    await tap('Neuer Versuch');
    expect([field().value, text('.pr-date')]).toEqual(['107,5', '1. Oktober']);
    await click(document.querySelector<HTMLElement>('.pr-attempt .pr-head button')!);
    await tap('Neuer Versuch');
    expect([field().value, text('.pr-date')]).toEqual(['', 'Heute']);
    expect(await kilos()).toEqual([100]);
  });

  it('can be for another exercise, those used last first; what is not lifted as a weight is not there', async () => {
    await click(document.querySelector<HTMLElement>('.pr-choice')!);
    expect(texts('.pr-picker h2')).toEqual(['Zuletzt genutzt', 'Alle Übungen']);
    expect(plain(document.querySelector('.pr-picker .pr-row'))).toBe('BankdrückenLanghantel · Brust100 kg');
    expect(document.querySelector('.pr-picker [data-exercise=ex_pull_up]')).toBeNull();
    await click(document.querySelector<HTMLElement>('.pr-picker [data-exercise=ex_squat]')!);
    expect(text('.pr-choice')).toBe('Kniebeuge');
    expect(field().placeholder).toBe('20');
  });

  it('that is older than the record it beats is a new PR, and neither the first nor new here', async () => {
    await type(field(), '120');
    await type(document.querySelector<HTMLInputElement>('.pr-date input')!, '2026-07-01', 'change');
    await tap('Geschafft');
    await until(() => document.querySelector('.pr-won') !== null);
    expect(text('.pr-won h1')).toBe('Neuer PR');
    expect(texts('.pr-won .pr-label p')).toEqual([]);
    await tap('Fertig');
    // With a second exhibit the line beneath the weight stays away too.
    await attempt('2026-10-01', 140, { exerciseId: 'ex_squat' });
    await until(() => document.querySelectorAll('.pr-slide').length === 2);
    await tap('Neuer Versuch');
    const other = text('.pr-choice') === 'Kniebeuge';
    await type(field(), other ? '150' : '130');
    await type(document.querySelector<HTMLInputElement>('.pr-date input')!, '2026-06-20', 'change');
    await tap('Geschafft');
    await until(() => document.querySelector('.pr-won') !== null);
    expect(texts('.pr-won .pr-label p')).toEqual([]);
  });

  it('keeps the day that was chosen when it was meant for another exercise', async () => {
    const day = () => document.querySelector<HTMLInputElement>('.pr-date input')!;
    const choose = async (exercise: string) => {
      await click(document.querySelector<HTMLElement>('.pr-choice')!);
      await click(document.querySelector<HTMLElement>(`.pr-picker [data-exercise=${exercise}]`)!);
    };
    await type(field(), '90');
    await quiet(4);
    await act(async () => {
      history.back();
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
    await until(() => document.querySelector('.pr-attempt') === null);
    await click(document.querySelector<HTMLElement>('.pr-slide')!);
    await tap('Neuer Versuch');
    // The draft Back had left stands here again; the other exercise has none.
    await choose('ex_squat');
    await type(day(), '2026-10-01', 'change');
    await quiet(4);
    await act(async () => {
      history.back();
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
    await until(() => document.querySelector('.pr-attempt') === null);
    await tap('Neuer Versuch');
    await type(day(), '2026-09-20', 'change');
    await choose('ex_squat');
    expect([text('.pr-choice'), text('.pr-date')]).toEqual(['Kniebeuge', '20. September']);
  });
});

describe('the page of an exhibit', () => {
  it('that changes with what was saved still says so, and takes it back', async () => {
    await attempt('2026-09-12', 100);
    await attempt('2026-09-13', 140, { exerciseId: 'ex_squat' });
    await attempt('2026-09-14', 60, { exerciseId: 'ex_squat' });
    await open();
    await click([...document.querySelectorAll<HTMLElement>('.pr-tile')].find((tile) => plain(tile).includes('Kniebeuge'))!);
    await click(document.querySelector<HTMLElement>('.pr-slide[aria-current], .pr-slide')!);
    await until(() => document.querySelector('.pr-history') !== null);
    const page = () => [...document.querySelectorAll('[role=dialog]')].map((layer) => layer.getAttribute('aria-label')).pop();
    const from = page();
    // Entered under the wrong exercise: the attempt goes to the other one, and the page with it.
    await click(document.querySelectorAll<HTMLElement>('.pr-history .pr-row')[0]!);
    const now = text('.pr-choice');
    await click(document.querySelector<HTMLElement>('.pr-choice')!);
    await click(document.querySelector<HTMLElement>(`.pr-picker [data-exercise=${now === 'Kniebeuge' ? BENCH : 'ex_squat'}]`)!);
    await tap('Geschafft');
    await until(() => text('.toast__message') === 'Versuch korrigiert');
    expect(page()).not.toBe(from);
    const moved = await stored();
    await tap('Rückgängig');
    await eventually(async () => expect(await stored()).not.toEqual(moved));
  });

  it('goes with its exercise, and does not come back with the next PR', async () => {
    await attempt('2026-09-12', 100);
    await attempt('2026-09-01', 140, { exerciseId: 'ex_squat' });
    await open();
    await click(document.querySelector<HTMLElement>('.pr-slide')!);
    await until(() => document.querySelector('.pr-history') !== null);
    // Its only single came from a workout, and was taken away there.
    await act(async () => {
      for (const entry of await attempts.getAll()) if (entry.exerciseId === BENCH) await attempts.remove(entry.id);
    });
    await until(() => document.querySelector('.pr-history') === null);
    await tap('Neuer Versuch');
    await type(field(), '150');
    await tap('Geschafft');
    await until(() => document.querySelector('.pr-won') !== null);
    await tap('Fertig');
    await quiet();
    expect(document.querySelector('.pr-won')).toBeNull();
    expect(document.querySelector('.pr-history')).toBeNull();
  });
});

describe('an attempt that is corrected', () => {
  it('keeps what is not touched, and every change is taken back', async () => {
    await attempt('2026-09-12', 100);
    await open();
    await click(document.querySelector<HTMLElement>('.pr-slide')!);
    const row = () => click(document.querySelector<HTMLElement>('.pr-history .pr-row')!);
    await row();
    expect([field().value, field().placeholder]).toEqual(['', '100']);
    await type(document.querySelector<HTMLInputElement>('.pr-date input')!, '2026-09-10', 'change');
    await tap('Geschafft');
    await until(() => text('.toast__message') === 'Versuch korrigiert');
    expect((await stored())[0]).toMatchObject({ date: '2026-09-10', weightGrams: 100_000 });
    // It was entered before an attempt knew its unit, and only its day was changed.
    expect((await stored())[0]).not.toHaveProperty('weightUnit');
    await tap('Rückgängig');
    await eventually(async () => expect((await stored())[0]?.date).toBe('2026-09-12'));

    await row();
    await tap('Entfernen');
    // With its last attempt the exercise leaves the room.
    await until(() => document.querySelector('.pr-empty') !== null);
    expect(document.querySelector('.pr-history')).toBeNull();
    expect(await kilos()).toEqual([]);
    await tap('Rückgängig');
    await until(() => document.querySelector('.pr-slide') !== null);
    expect(await kilos()).toEqual([100]);
  });
});
