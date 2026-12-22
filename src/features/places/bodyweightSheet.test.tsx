// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import { act, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setClock } from '../../core/clock';
import type { WeightUnit } from '../../core/gym/weight';
import { I18nProvider } from '../../i18n/I18nProvider';
import { ToastProvider } from '../../components/Toast';
import { forgetDrafts } from '../../components/sheetDraft';
import { forgetPress } from '../../components/pressOrigin';
import { resetBackLayers } from '../../app/backLayer';
import { WeightUnitProvider } from '../../app/useWeights';
import { closeDatabase, deleteDatabase } from '../../storage/db';
import { weightEntriesRepository } from '../../storage/repositories';
import { applyOnboarding } from '../../storage/services/configurationService';
import { mount, quiet, until, type Mounted } from '../../test/dom';
import { FakeHistory } from '../../test/history';
import { bodyweightLine } from './BodyweightHistory';
import { BodyweightSheet } from './BodyweightSheet';

/**
 * Weighing in: nothing is entered for the user, a weight far off the one
 * before it is asked about once, and an entry of the days that may still be
 * written can be corrected or taken away — with «Rückgängig».
 */
const entry = (date: string, kg: number) => ({ id: 'wt_' + date, date, kg, createdAt: date + 'T07:00:00.000Z', updatedAt: date + 'T07:00:00.000Z' });
let mounted: Mounted | null = null;
let history: FakeHistory;
const realHistory = window.history;
const at = (day: number) => setClock({ now: () => new Date(2026, 9, day, 9, 0, 0) });

beforeEach(async () => {
  await deleteDatabase();
  at(1);
  await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
  at(14);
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

let reopen: () => void;
function Host() {
  const [open, setOpen] = useState(true);
  reopen = () => setOpen(true);
  return <BodyweightSheet open={open} onClose={() => setOpen(false)} />;
}
async function open(entries: ReturnType<typeof entry>[], unit: WeightUnit = 'kg') {
  for (const each of entries) await weightEntriesRepository.put(each);
  mounted = await mount(
    <I18nProvider language="de" setLanguage={() => undefined}>
      <WeightUnitProvider unit={unit}>
        <ToastProvider>
          <Host />
        </ToastProvider>
      </WeightUnitProvider>
    </I18nProvider>,
  );
  await until(() => document.querySelector(`.bodyweight[data-entries="${entries.length}"]`) !== null);
}
const plain = (text: string | null | undefined) => (text ?? '').replace(/\u00A0/g, ' ').trim();
const field = () => document.querySelector<HTMLInputElement>('.bodyweight__field input')!;
const said = (selector: string) => plain(document.querySelector(selector)?.textContent);
const main = () => document.querySelector<HTMLButtonElement>('.sheet .main-button')!;
const worded = (words: string) => [...document.querySelectorAll<HTMLButtonElement>('button')].find((each) => plain(each.textContent) === words);
const click = (element: HTMLElement | undefined | null) => act(async () => element!.click());
async function type(text: string) {
  await act(async () => void field().dispatchEvent(new FocusEvent('focusin', { bubbles: true })));
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field(), text);
    field().dispatchEvent(new Event('input', { bubbles: true }));
  });
}
async function stored() {
  // What was written has been read again by the sheet before the test reads it.
  await quiet(3);
  return (await weightEntriesRepository.getAll()).sort((a, b) => a.date.localeCompare(b.date));
}
const days = async () => (await stored()).map((each) => [each.date, each.kg]);

describe('weighing in', () => {
  it('opens without a weight, and its button waits and says how', async () => {
    await open([]);
    expect([field().value, field().placeholder]).toEqual(['', '–']);
    expect(plain(main().textContent)).toBe('Gewicht wählen');
    expect(main().getAttribute('aria-disabled')).toBe('true');
    expect(said('[data-change]')).toBe('Noch kein Eintrag.');
    await click(main());
    expect(said('#bodyweight-say')).toBe('Bewege das Lineal, oder tippe auf die Zahl.');
    expect(await stored()).toEqual([]);
  });

  it('rests in grey on the weight in force, and stores what was chosen for today', async () => {
    await open([entry('2026-10-05', 79), entry('2026-10-09', 78.8)]);
    expect([field().value, field().placeholder]).toEqual(['', '78,8']);
    await click(document.querySelector<HTMLElement>('.step-field button'));
    expect(field().value).toBe('78,7');
    expect(plain(main().textContent)).toBe('78,7 kg sichern');
    await click(main());
    await until(() => document.querySelector('.bodyweight[data-entries="3"]') !== null);
    expect(await days()).toEqual([['2026-10-05', 79], ['2026-10-09', 78.8], ['2026-10-14', 78.7]]);
    expect(said('.bodyweight__done')).toBe('Gewicht gesichert');
    expect(said('[data-change]')).toBe('−0,1 kg seit dem letzten Eintrag');
    // The field waits for the next one.
    expect([field().value, field().placeholder]).toEqual(['', '78,7']);
  });

  it('asks once about a weight far off the one before it, and stores nothing until then', async () => {
    await open([entry('2026-10-09', 78.8)]);
    // Just under a tenth less is still a weight like any other.
    await type('71');
    await click(main());
    await until(() => said('.bodyweight__figure') === '71 kg');
    expect(await days()).toEqual([['2026-10-09', 78.8], ['2026-10-14', 71]]);
    await type('7,8');
    await click(main());
    expect(said('#bodyweight-say')).toBe('Möglich sind 20 bis 400 kg.');
    await type('87,8');
    await click(main());
    await until(() => worded('Korrigieren') !== undefined);
    expect(said('.bodyweight-ask')).toBe('87,8 kgDas sind 9 kg mehr als am 9. Oktober.');
    await click(worded('Korrigieren'));
    await until(() => worded('Korrigieren') === undefined);
    expect(field().value).toBe('87,8');
    expect((await days()).length).toBe(2);
    await click(main());
    await until(() => worded('87,8 kg stimmt') !== undefined);
    await click(worded('87,8 kg stimmt'));
    await until(() => said('.bodyweight__figure') === '87,8 kg');
    expect(await days()).toEqual([['2026-10-09', 78.8], ['2026-10-14', 87.8]]);
  });

  it('opens an entry of the days that may still be written, and takes it away with a way back', async () => {
    await open([entry('2026-10-05', 79), entry('2026-10-09', 78.8)]);
    // The fifth is more than seven days ago: a row that opens nothing.
    expect(document.querySelector('[data-day="2026-10-05"] button')).toBeNull();
    await click(document.querySelector<HTMLElement>('[data-day="2026-10-09"] button'));
    expect(said('.bodyweight__day')).toBe('Der Eintrag gilt für Freitag, 9. Oktober.');
    await type('78,4');
    await click(main());
    await until(() => said('[data-day="2026-10-09"]').includes('78,4'));
    expect(await days()).toEqual([['2026-10-05', 79], ['2026-10-09', 78.4]]);
    expect(document.querySelector('.bodyweight__day')).toBeNull();

    const before = await stored();
    await click(document.querySelector<HTMLElement>('[data-day="2026-10-09"] button'));
    await click(worded('Eintrag löschen'));
    await until(() => document.querySelector('.bodyweight[data-entries="1"]') !== null);
    expect(await days()).toEqual([['2026-10-05', 79]]);
    await click(worded('Rückgängig'));
    await until(() => document.querySelector('.bodyweight[data-entries="2"]') !== null);
    expect(await stored()).toEqual(before);
  });

  it('says that an entry of today is open, too: its row lies below the field it opens in', async () => {
    await open([entry('2026-10-14', 78.8)]);
    expect(document.querySelector('.bodyweight__day')).toBeNull();
    await click(document.querySelector<HTMLElement>('[data-day="2026-10-14"] button'));
    expect(said('.bodyweight__day')).toBe('Der Eintrag gilt für heute.');
    expect(document.activeElement?.className).toBe('bodyweight__day');
    await click(worded('Abbrechen'));
    expect(document.querySelector('.bodyweight__day')).toBeNull();
  });

  it('keeps the kilograms of a weight that is entered again as it is shown', async () => {
    await open([entry('2026-10-09', 80)], 'lb');
    expect(field().placeholder).toBe('176,37');
    await type('176,37');
    await click(main());
    await until(() => document.querySelector('.bodyweight[data-entries="2"]') !== null);
    expect(await days()).toEqual([['2026-10-09', 80], ['2026-10-14', 80]]);
  });

  it('Back keeps what was typed for the next opening, and the cross discards it', async () => {
    await open([entry('2026-10-09', 78.8)]);
    await type('78,3');
    await act(async () => void history.go(-1));
    await until(() => document.querySelector('.sheet') === null);
    await act(async () => reopen());
    await until(() => document.querySelector('.bodyweight__field input') !== null);
    expect(field().value).toBe('78,3');
    await click(document.querySelector<HTMLElement>('.sheet__close'));
    await until(() => document.querySelector('.sheet') === null);
    await act(async () => reopen());
    await until(() => document.querySelector('.bodyweight__field input') !== null);
    expect([field().value, field().placeholder]).toEqual(['', '78,8']);
    expect((await days()).length).toBe(1);
  });
});

describe('the line of the bodyweight', () => {
  it('places an entry by its day and its weight', () => {
    const [first, middle, last] = bodyweightLine([
      { date: '2026-10-01', kg: 80 },
      { date: '2026-10-02', kg: 78 },
      { date: '2026-10-11', kg: 79 },
    ]);
    expect([first!.x, last!.x]).toEqual([8, 312]);
    expect(middle!.x).toBeCloseTo(8 + 304 / 10);
    // The highest at the top, the lowest at the foot, and nothing in between is made up.
    expect([first!.y, last!.y, middle!.y]).toEqual([8, 48, 88]);
  });
  it('draws the same weight as a level line, and nothing without an entry', () => {
    expect(bodyweightLine([{ date: '2026-10-01', kg: 80 }, { date: '2026-10-04', kg: 80 }]).map((point) => point.y)).toEqual([48, 48]);
    expect(bodyweightLine([])).toEqual([]);
  });
});
