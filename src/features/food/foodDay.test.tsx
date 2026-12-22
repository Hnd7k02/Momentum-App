// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import { act, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetBackLayers } from '../../app/backLayer';
import { WeightUnitProvider } from '../../app/useWeights';
import { ToastOutlet, ToastProvider } from '../../components/Toast';
import { setClock } from '../../core/clock';
import { confirmation } from '../../core/food/weekly';
import type { Entry, Product, Slot } from '../../core/model/v5';
import { I18nProvider } from '../../i18n/I18nProvider';
import { closeDatabase, deleteDatabase } from '../../storage/db';
import { changeEntries, loadDiary, saveGoal, setComplete } from '../../storage/services/foodService';
import { freezeAt } from '../../storage/services/fixtures/device';
import { eventually, mount, until, type Mounted } from '../../test/dom';
import { FakeHistory } from '../../test/history';
import FoodScreen from './FoodScreen';

/**
 * The food day as it is read: what is left, what the meals hold, and the
 * same as last time with one tap. A day and its figures belong together,
 * whatever is still loading.
 */

const TODAY = '2026-12-21'; // a Monday
const YESTERDAY = '2026-12-20';
const FRIDAY = '2026-12-18';
const product = (name: string, values: Product['values']): Product => ({
  id: name,
  name,
  source: 'BLV',
  version: '7.1',
  unit: 'g',
  base: 100,
  values,
});
const salmon = product('Lachs, Zucht, roh', { kcal: 180, protein: 20, carbs: 0, fat: 11 });
const potato = product('Kartoffel, geschält, gedämpft', { kcal: 76, protein: 2, carbs: 15.6, fat: 0.1 });
const oats = product('Haferflocken', { kcal: 370, protein: 13, carbs: 59, fat: 7 });
const bar = product('Riegel', { kcal: 200 });

let mounted: Mounted | null = null;
let count = 0;
const realHistory = window.history;
const row = (date: string, slot: Slot, food: Product, amount: number): Entry => ({
  id: `row-${String(++count)}`,
  date,
  slot,
  food,
  amount,
  createdAt: `${date}T08:${String(count % 60).padStart(2, '0')}:00.000Z`,
});

beforeEach(async () => {
  await deleteDatabase();
  freezeAt(TODAY, 18);
  Object.defineProperty(window, 'history', { value: new FakeHistory(), configurable: true });
  resetBackLayers();
});
afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
  document.body.innerHTML = '';
  Object.defineProperty(window, 'history', { value: realHistory, configurable: true });
  setClock(null);
  await closeDatabase();
});

const plain = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
const page = () => document.querySelector<HTMLElement>('.food-layer:not([hidden])')!;
const button = (name: string) => {
  const found = [...page().querySelectorAll('button')].find((el) => (el.getAttribute('aria-label') ?? plain(el)).startsWith(name));
  if (!found) throw new Error(`no button «${name}»`);
  return found;
};
const tap = (el: HTMLElement) => act(async () => el.click());
const meals = () => [...page().querySelectorAll('.meal-row')].map(plain);
const today = async () => (await loadDiary(TODAY)).rows.map(({ slot, food, amount }) => [slot, food.name, amount]);

function Screen() {
  const [day, setDay] = useState<string | null>(null);
  return <FoodScreen day={day} setDay={setDay} gym={() => undefined} settings={() => undefined} position={0} />;
}
async function show(language: 'de' | 'en' = 'de') {
  mounted = await mount(
    <I18nProvider language={language} setLanguage={() => undefined}>
      <WeightUnitProvider unit="kg">
        <ToastProvider>
          <Screen />
          <ToastOutlet />
        </ToastProvider>
      </WeightUnitProvider>
    </I18nProvider>,
  );
  await until(() => document.querySelector('.meal-row') !== null);
}

describe('the food day', () => {
  it('says what is left, what of the goal is eaten, and what the energy is made of', async () => {
    await saveGoal({ id: YESTERDAY, targets: { kcal: 2400, protein: 160, carbs: 270, fat: 75 } });
    await changeEntries([row(TODAY, 'breakfast', oats, 100)]);
    await show();
    // 13 × 4 + 59 × 4 + 7 × 9 = 351 kcal: 15 %, 67 % and 18 % of it.
    expect(plain(page().querySelector('.food-ring'))).toBe(
      '2’030kcal übrig370 von 2’400 kcalEnergie aus Protein 15 %, Kohlenhydrate 67 %, Fett 18 %',
    );
    expect([...page().querySelectorAll('.macro-cols button')].map(plain)).toEqual([
      'Protein13 / 160 g',
      'Kohlenhydrate59 / 270 g',
      'Fett7 / 75 g',
    ]);
    expect(meals()[0]).toBe('FrühstückHaferflocken370 kcal');
  });

  it('an empty meal stands without a dash and offers the latest of the last seven days', async () => {
    await changeEntries([
      row(YESTERDAY, 'dinner', salmon, 150),
      row(YESTERDAY, 'dinner', potato, 200),
      row(FRIDAY, 'dinner', oats, 80),
      row(FRIDAY, 'breakfast', oats, 80),
      row('2026-12-13', 'lunch', oats, 80),
    ]);
    await show();
    expect(meals()).toEqual([
      'Frühstück296 kcal · HaferflockenWie Freitag',
      'Mittagessen',
      'Abendessen422 kcal · Lachs, KartoffelWie gestern',
      'Snacks',
    ]);
  });

  it('one tap enters the same amounts, a second one changes nothing, and «Rückgängig» takes them away', async () => {
    await changeEntries([row(YESTERDAY, 'dinner', salmon, 150), row(YESTERDAY, 'dinner', potato, 200)]);
    await show();
    const again = button('Abendessen: Wie gestern');
    await act(async () => {
      again.click();
      again.click();
    });
    await until(() => plain(document.querySelector('.toast')).startsWith('Abendessen eingetragen'));
    await eventually(async () => {
      const rows = await today();
      expect(rows).toHaveLength(2);
      expect(rows).toEqual(
        expect.arrayContaining([
          ['dinner', salmon.name, 150],
          ['dinner', potato.name, 200],
        ]),
      );
    });
    await until(() => meals()[2] === 'AbendessenLachs, Kartoffel422 kcal');
    await tap([...document.querySelectorAll<HTMLElement>('.toast button')].find((el) => plain(el) === 'Rückgängig')!);
    await eventually(async () => expect(await today()).toEqual([]));
  });

  it('never shows the figures of one day under the date of another', async () => {
    await changeEntries([row(TODAY, 'lunch', oats, 100), row(YESTERDAY, 'lunch', oats, 200)]);
    await show();
    const read = () => plain(page().querySelector('.food-date__day span')) + ' ' + plain(page().querySelector('.food-ring strong'));
    const seen = new Set([read()]);
    const watch = new MutationObserver(() => seen.add(read()));
    watch.observe(document.body, { subtree: true, childList: true, characterData: true });
    await tap(button('Vorheriger Tag'));
    await until(() => read().startsWith('Gestern'));
    await tap(button('Vorheriger Tag'));
    await until(() => read().startsWith('Samstag'));
    // The date itself leads back to today.
    await tap(page().querySelector<HTMLElement>('.food-date__day')!);
    await until(() => read().startsWith('Heute'));
    watch.disconnect();
    expect([...seen]).toEqual(['Heute 370', 'Gestern 740', 'Samstag, 19. Dezember 0']);
  });
});

describe('one meal', () => {
  it('has its sum and its foods, and offers of yesterday only what is not in it yet', async () => {
    await changeEntries([
      row(TODAY, 'dinner', salmon, 100),
      row(YESTERDAY, 'dinner', salmon, 150),
      row(YESTERDAY, 'dinner', potato, 200),
    ]);
    await show();
    await tap(button('Abendessen'));
    expect(plain(page().querySelector('.meal-sum'))).toBe('180 kcalProtein20 gKohlenhydrate0 gFett11 g');
    expect([...page().querySelectorAll('.eaten-row')].map(plain)).toEqual(['Lachs100 g · Zucht, roh180 kcal']);
    expect(plain(page().querySelector('.slot-again'))).toBe('Von gestern dazunehmen · 152 kcalKartoffel');
    await tap(button('Von gestern dazunehmen'));
    await until(() => page().querySelectorAll('.eaten-row').length === 2);
    expect(page().querySelector('.slot-again')).toBeNull();
  });
});

describe('the weekly history', () => {
  it('has its own page: off at first, then how a day is confirmed, and the weeks once there is one', async () => {
    await show();
    expect(plain(button('Wochenverlauf'))).toBe('WochenverlaufAus');
    expect(page().textContent).not.toContain('Tag vollständig erfasst');
    await tap(button('Wochenverlauf'));
    await tap(page().querySelector<HTMLElement>('.week-switch input')!);
    await until(() => page().querySelector('.week-report') !== null);
    expect(plain(page().querySelector('.week-report'))).toContain('Einen Tag bestätigst du unter seinen Mahlzeiten');
    expect(page().querySelectorAll('.week-row')).toHaveLength(0);
    await changeEntries([row('2026-12-15', 'lunch', oats, 500)]);
    await setComplete('2026-12-15', confirmation('2026-12-15', (await loadDiary('2026-12-15')).rows));
    await tap(button('Zurück'));
    await until(() => plain(button('Wochenverlauf')) === 'WochenverlaufEin');
    await tap(button('Wochenverlauf'));
    await until(() => page().querySelectorAll('.week-row').length === 4);
    expect(plain(page().querySelector('.week-row'))).toBe('14. Dezember1/7 bestätigt · 0/7 Wiegetage1’850 kcal–');
  });
});

describe('where a macro comes from', () => {
  it('begins with the macro that was tapped, the most first and a missing value last', async () => {
    await changeEntries([
      row(TODAY, 'breakfast', oats, 100),
      row(TODAY, 'lunch', salmon, 100),
      row(TODAY, 'lunch', bar, 100),
      row(TODAY, 'dinner', salmon, 50),
    ]);
    await show();
    await tap(button('Kohlenhydrate'));
    const cards = [...page().querySelectorAll('.macro-card')];
    expect(cards.map((card) => plain(card.querySelector('h2')))).toEqual([
      'Kohlenhydrate≥ 59 g',
      'Protein≥ 43 g',
      'Fett≥ 24 g',
    ]);
    // The fish has no carbohydrates and is no source of them; its two portions are one row.
    expect([...cards[0]!.querySelector('ul')!.children].map(plain)).toEqual(['Haferflocken59 g', 'Riegel–']);
    expect([...cards[1]!.querySelector('ul')!.children].map(plain)).toEqual([
      'LachsZucht, roh30 g',
      'Haferflocken13 g',
      'Riegel–',
    ]);
    expect(plain(cards[0]!.querySelector('small'))).toBe('3 von 4 Zutaten');
    expect(plain(page())).toContain('≥ heisst mindestens');
  });
});
