// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastOutlet, ToastProvider } from '../../components/Toast';
import { forgetDrafts } from '../../components/sheetDraft';
import { setClock } from '../../core/clock';
import { local } from '../../core/food/catalogue';
import type { Entry, Food, Product, Recipe } from '../../core/model/v5';
import { I18nProvider } from '../../i18n/I18nProvider';
import { closeDatabase, deleteDatabase } from '../../storage/db';
import { changeEntries, entry, loadDiary, remember } from '../../storage/services/foodService';
import { lookup } from '../../storage/services/products';
import { freezeAt, setUpDevice } from '../../storage/services/fixtures/device';
import { eventually, mount, quiet, until, type Mounted } from '../../test/dom';
import { Context, type Flow, type Page } from './context';
import { Manual } from './Manual';
import { RecipePage } from './Meals';
import { ProductPage } from './Product';
import { Scanner } from './Scanner';
import { Library } from './Search';

/**
 * One food and its amount, a food of one's own, a meal of one's own and the
 * scanner, each page by itself against real storage. How the pages follow
 * one another is walked in a browser (`scripts/verify/recipe-v5.mjs`,
 * `scan-v5.mjs`, `food-v5.mjs`).
 */
vi.mock('../../storage/services/products', async (original) => ({
  ...(await original<typeof import('../../storage/services/products')>()),
  lookup: vi.fn(),
}));

const date = '2026-12-20';
let mounted: Mounted | null = null;
let opened: Page[], above: Partial<Page>[], booked: { rows: Entry[]; previous?: Entry[]; message?: string }[], left: number;

beforeEach(async () => {
  await deleteDatabase();
  freezeAt(date);
  await setUpDevice(3);
  forgetDrafts();
  opened = [];
  above = [];
  booked = [];
  left = 0;
  vi.mocked(lookup).mockReset();
});
afterEach(async () => {
  await close();
  vi.unstubAllGlobals();
  setClock(null);
  await closeDatabase();
});
async function close() {
  await mounted?.unmount();
  mounted = null;
  await quiet(2);
}
async function show(Screen: () => JSX.Element, page: Partial<Page> = {}) {
  await close();
  const flow: Flow = {
    data: await loadDiary(date),
    page: { kind: 'product', slot: 'breakfast', ...page },
    open: (p) => opened.push(p),
    change: () => undefined,
    back: () => {
      left += 1;
    },
    done: () => undefined,
    home: () => undefined,
    above: (p) => above.push(p),
    write: (fn, after) => void fn().then(after),
    book: (rows, previous, message) => booked.push({ rows, previous, message }),
  };
  mounted = await mount(
    <I18nProvider language="de" setLanguage={() => undefined}>
      <ToastProvider>
        <Context.Provider value={flow}>
          <Screen />
        </Context.Provider>
        <ToastOutlet />
      </ToastProvider>
    </I18nProvider>,
  );
}

const plain = (text: string | null | undefined) => (text ?? '').replace(/\u00a0/g, ' ').trim();
const page = () => plain(document.body.textContent);
const button = (words: string) => {
  const all = [...document.querySelectorAll<HTMLButtonElement>('button')];
  const found = all.find((b) => plain(b.getAttribute('aria-label') ?? b.textContent) === words);
  if (!found) throw new Error(`no button «${words}» among ${all.map((b) => plain(b.textContent)).join(' | ')}`);
  return found;
};
const primary = () => document.querySelector<HTMLButtonElement>('.primary')!;
const field = (at = 0) => document.querySelectorAll<HTMLInputElement>('input:not([type=file])')[at]!;
const tap = (target: HTMLElement) => act(async () => target.click());
const enter = (input: HTMLInputElement) => act(async () => input.focus());
const leave = (input: HTMLInputElement) => act(async () => input.blur());
const type = (input: HTMLInputElement, text: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
const undo = () => tap(document.querySelector<HTMLButtonElement>('.toast__action')!);
const library = async () => (await loadDiary(date)).library;

const banana = local('', 'de').find((food) => food.id === 'blv-381') as Product;
const oats = local('', 'de').find((food) => food.id === 'blv-198') as Product;
const milk = local('', 'de').find((food) => food.id === 'blv-62') as Product;
const porridge: Recipe = {
  id: 'meal-1',
  name: 'Porridge',
  source: 'meal',
  version: '1',
  unit: 'portion',
  yield: 2,
  ingredients: [
    { food: oats, amount: 80 },
    { food: banana, amount: 120 },
  ],
};

describe('one food and its amount', () => {
  it('opens with the usual piece and says what it holds before anything is stored', async () => {
    await show(ProductPage, { food: banana, amount: 120 });
    expect(field().value).toBe('120');
    expect(page()).toContain('ca. 1 Banane');
    expect(button('1 Banane').getAttribute('aria-pressed')).toBe('true');
    expect(plain(primary().textContent)).toBe('Zum Frühstück · 108 kcal');
    expect(booked).toEqual([]);
    await tap(primary());
    expect(booked[0]!.rows).toMatchObject([{ slot: 'breakfast', amount: 120, food: { id: 'blv-381' } }]);
    expect(plain(booked[0]!.message)).toBe('1 Banane zum Frühstück');
  });

  it('keeps the old number grey until a digit replaces it, and marks nothing', async () => {
    const select = vi.spyOn(HTMLInputElement.prototype, 'select');
    await show(ProductPage, { food: banana, amount: 120 });
    await enter(field());
    expect([field().value, field().placeholder]).toEqual(['', '120']);
    await type(field(), '72,5');
    expect(plain(primary().textContent)).toBe('Zum Frühstück · 65 kcal');
    await type(field(), '');
    await leave(field());
    expect(field().value).toBe('120');
    expect(select).not.toHaveBeenCalled();
    select.mockRestore();
  });

  it('counts on in the piece that is chosen, and in grams once grams were typed', async () => {
    await show(ProductPage, { food: banana, amount: 120 });
    await tap(button('Mehr · Menge'));
    expect(field().value).toBe('240');
    expect(page()).toContain('ca. 2 Bananen');
    await tap(button('Weniger · Menge'));
    await tap(button('Weniger · Menge'));
    await tap(button('Weniger · Menge'));
    expect(field().value).toBe('60');
    await enter(field());
    await type(field(), '135');
    await tap(button('Mehr · Menge'));
    expect(field().value).toBe('140');
    expect(page()).not.toContain('ca.');
    await tap(button('2 Bananen'));
    expect(field().value).toBe('240');
    await tap(button('Mehr · Menge'));
    expect(field().value).toBe('360');
  });

  it('counts a drink in decilitres from the start, a glass being two of them', async () => {
    await show(ProductPage, { food: milk });
    expect(button('2 dl').getAttribute('aria-pressed')).toBe('true');
    expect(page()).toContain('ca. 2 dl');
    await tap(button('Mehr · Menge'));
    expect(field().value).toBe('309');
    expect(button('3 dl').getAttribute('aria-pressed')).toBe('true');
    await tap(primary());
    expect(plain(booked[0]!.message)).toBe('Vollmilch · 3 dl zum Frühstück');
  });

  it('stores nothing that is no amount, and says so on the button', async () => {
    await show(ProductPage, { food: banana, amount: 120 });
    for (const text of ['0', ',', '.']) {
      await enter(field());
      await type(field(), text);
      await leave(field());
      expect(field().value).toBe(text);
      expect(plain(primary().textContent)).toBe('Menge eingeben');
      await tap(primary());
      expect(document.activeElement).toBe(field());
    }
    expect(booked).toEqual([]);
  });

  it('is said in a measure one counts, and in grams where it was weighed', async () => {
    const said = async (food: Food, amount: number) => {
      booked = [];
      await show(ProductPage, { food, amount });
      await tap(primary());
      return plain(booked[0]!.message).replace(' zum Frühstück', '');
    };
    expect(await said(banana, 60)).toBe('½ Banane');
    expect(await said(banana, 135)).toBe('Banane · 135 g');
    expect(await said(oats, 20)).toBe('Haferflocken · 2 EL');
    expect(await said(oats, 70)).toBe('Haferflocken · 70 g');
    expect(await said(milk, 206)).toBe('Vollmilch · 2 dl');
    expect(await said(milk, 200)).toBe('Vollmilch · 200 g');
    expect(await said({ ...banana, id: 'bar', name: 'Riegel', source: 'own', portion: 55 }, 55)).toBe('Riegel · 55 g');
  });

  it('never rounds an amount nobody touched', async () => {
    const row = entry({ date, slot: 'lunch', food: banana, amount: 133.333333 });
    await show(ProductPage, { food: banana, row });
    expect(field().value).toBe('133,33');
    await enter(field());
    await leave(field());
    await tap(button('Abendessen'));
    await tap(button('Speichern · 120 kcal'));
    expect(booked).toEqual([{ rows: [{ ...row, slot: 'dinner' }], previous: [row], message: undefined }]);
  });

  it('writes a value nobody knows as a dash, never as a nought', async () => {
    const bar: Product = {
      id: 'bar',
      name: 'Riegel',
      source: 'own',
      version: '1',
      base: 100,
      unit: 'g',
      values: { kcal: 354, protein: 36 },
    };
    await show(ProductPage, { food: bar });
    expect([...document.querySelectorAll('.facts dd')].map((d) => plain(d.textContent))).toEqual(['36 g', '–', '–']);
    expect(document.querySelectorAll('.facts__ring [data-macro]')).toHaveLength(0);
  });
});

describe('several foods in one search', () => {
  const Search = () => (
    <div className="place__scroll">
      <Library active />
    </div>
  );
  const all = () => document.querySelector<HTMLButtonElement>('.food-together');
  const looked = async (query: string, more: Partial<Page> = {}) => {
    await show(Search, { kind: 'search', query, ...more });
    return plain(all()?.textContent);
  };

  it('go in with one tap, and the row says which they are and how much', async () => {
    expect(await looked('Brot mit Butter und Konfi')).toBe(
      'Alles zusammen · 256 kcalBrot 50 g + Butter 10 g + Konfitüre 20 g',
    );
    await tap(all()!);
    await tap(all()!);
    expect(booked[0]!.rows.map(({ slot, amount }) => [slot, amount])).toEqual([
      ['breakfast', 50],
      ['breakfast', 10],
      ['breakfast', 20],
    ]);
    expect(plain(booked[0]!.message)).toBe('3 Lebensmittel zum Frühstück');
    const times = booked[0]!.rows.map(({ createdAt }) => createdAt);
    expect(times).toEqual([...new Set(times)].sort());
    // A second tap before the list has gone stores the same three.
    expect(booked[1]!.rows).toEqual(booked[0]!.rows);
  });

  it('keep the amounts that were typed, and all of them count', async () => {
    expect(await looked('80 g Haferflocken mit 2 dl Milch')).toContain('Haferflocken 80 g + Milch 2 dl');
    expect(await looked('Poulet mit Reis und Salat mit Dressing')).toMatch(/Poulet .* \+ Reis .* \+ Blattsalat .* \+ Salatsauce/);
    const taken: unknown[] = [];
    await looked('2 Eier und Brot', { ingredient: (items) => taken.push(...items.map(({ amount }) => amount)) });
    await tap(all()!);
    expect([taken, booked]).toEqual([[110, 50], []]);
  });

  it('an amount that was typed holds for what Open Food Facts answers too', async () => {
    const branded: Product = { ...oats, id: 'off-1', name: 'Zwergenriegel', source: 'OFF', code: '7610807000696', portion: 25 };
    vi.mocked(lookup).mockResolvedValue([{ food: branded }]);
    await looked('30 g Zwergenriegel');
    const ask = [...document.querySelectorAll<HTMLButtonElement>('.food-way')].find((row) => plain(row.textContent).includes('online'))!;
    await tap(ask);
    expect(vi.mocked(lookup).mock.calls[0]!.slice(0, 2)).toEqual(['search', 'Zwergenriegel']);
    await tap([...document.querySelectorAll<HTMLButtonElement>('.food-plus')][0]!);
    expect(booked[0]!.rows.map(({ food, amount }) => [food.name, amount])).toEqual([['Zwergenriegel', 30]]);
  });

  it('are chosen one by one where a part is only similar, its amount unknown, or the same food twice', async () => {
    expect(await looked('Skyr mit Beeren')).toBe('');
    expect(document.querySelectorAll('.result').length).toBeGreaterThan(1);
    expect(await looked('2 Dosen Reis und Brot')).toBe('');
    expect(await looked('Brot')).toBe('');
    // Twice the same food is not what somebody had on the plate.
    expect(await looked('Poulet und Huhn')).toBe('');
  });
});

describe('a food of one’s own', () => {
  const inputs = { name: 0, kcal: 1, protein: 2 };
  const save = () => tap(button('Speichern und Menge wählen'));

  it('says of each field what is missing, and stores nothing', async () => {
    await show(Manual);
    await save();
    expect([...document.querySelectorAll('[role=alert]')].map((e) => e.textContent)).toEqual([
      'Name fehlt',
      'Kalorien fehlen',
    ]);
    expect(document.activeElement).toBe(field(inputs.name));
    await type(field(inputs.name), 'Skyr');
    expect(page()).not.toContain('Name fehlt');
    await type(field(inputs.kcal), ',');
    await save();
    expect(page()).toContain('Zahl prüfen');
    // A comma typed twice is one.
    await type(field(inputs.kcal), '62,,5');
    expect(field(inputs.kcal).value).toBe('62,5');
    expect(await library()).toEqual([]);
  });

  it('keeps unknown what was left empty, and is one food however often it is stored', async () => {
    await show(Manual);
    await type(field(inputs.name), 'Skyr');
    await type(field(inputs.kcal), '62,5');
    await save();
    await until(() => opened.length === 1);
    expect(opened[0]).toMatchObject({ kind: 'product', food: { name: 'Skyr', source: 'own', values: { kcal: 62.5 } } });
    await type(field(inputs.protein), '0');
    await save();
    await until(() => opened.length === 2);
    const rows = await library();
    expect(rows.map((row) => (row.food as Product).values)).toEqual([{ kcal: 62.5, protein: 0 }]);
  });

  it('begins with a capital, however it was searched for', async () => {
    await show(Manual, { query: 'protein shake' });
    expect(field(inputs.name).value).toBe('Protein shake');
    await show(Manual, { query: '7up' });
    expect(field(inputs.name).value).toBe('7up');
  });

  it('stands there again after Back, until it is stored', async () => {
    await show(Manual);
    await type(field(inputs.name), 'Skyr');
    await show(Manual);
    expect(field(inputs.name).value).toBe('Skyr');
    await type(field(inputs.kcal), '62');
    await save();
    await until(() => opened.length === 1);
    await show(Manual);
    expect(field(inputs.name).value).toBe('');
  });

  it('corrects one value of a food and leaves every other as it was', async () => {
    await show(Manual, { food: banana });
    await type(field(inputs.kcal), '95');
    await save();
    await until(() => opened.length === 1);
    const { food } = opened[0] as { food: Product };
    expect(food).toMatchObject({ id: banana.id, source: 'own', portion: 120 });
    expect(food.values).toEqual({ ...banana.values, kcal: 95 });
  });
});

describe('a meal of one’s own', () => {
  const amounts = () => [...document.querySelectorAll<HTMLInputElement>('.meal-line input')];
  const names = () => [...document.querySelectorAll('.meal-line b')].map((b) => plain(b.textContent));

  it('says what is missing instead of storing half a meal', async () => {
    await show(RecipePage);
    await tap(button('Speichern'));
    expect(plain(primary().textContent)).toBe('Name fehlt');
    await type(field(), 'Porridge');
    expect(plain(primary().textContent)).toBe('Zutat fehlt');
    await tap(primary());
    expect(await library()).toEqual([]);
  });

  it('takes one ingredient after the other, each with a way back', async () => {
    await show(RecipePage);
    await tap(button('Zutat hinzufügen'));
    const search = opened[0]!;
    expect(search).toMatchObject({ kind: 'search', basket: { name: 'Neues Meal', items: [] } });
    await act(async () => search.ingredient!([{ food: oats, amount: 80 }]));
    await act(async () => search.ingredient!([{ food: banana, amount: 120 }]));
    expect(names()).toEqual(['Haferflocken', 'Banane, roh']);
    expect(above[1]!.basket!.items).toHaveLength(2);
    await undo();
    expect(names()).toEqual(['Haferflocken']);
    expect(above[2]!.basket!.items).toHaveLength(1);
    // «Haferflocken mit Banane» from the search: both at once, and both go again.
    await act(async () => search.ingredient!([oats, banana].map((food) => ({ food, amount: 100 }))));
    expect(page()).toContain('2 Zutaten zum Meal');
    expect(names()).toEqual(['Haferflocken', 'Haferflocken', 'Banane, roh']);
    await undo();
    expect(names()).toEqual(['Haferflocken']);
  });

  it('stores what its fields say, for as many portions as it makes', async () => {
    await remember(porridge);
    await show(RecipePage, { meal: porridge });
    expect(page()).toContain('ergibt 2 Portionen à 206 kcal');
    await enter(amounts()[1]!);
    await type(amounts()[1]!, '90');
    await tap(button('Mehr · Portionen'));
    expect(page()).toContain('ergibt 3 Portionen à 129 kcal');
    await tap(button('Speichern'));
    await until(() => left === 1);
    const [row] = await library();
    expect(row!.food).toMatchObject({ id: 'meal-1', yield: 3, ingredients: [{ amount: 80 }, { amount: 90 }] });
    expect((row!.food as Recipe).ingredients[0]!.food).toEqual(oats);
  });

  it('loses nothing to Back, and nothing to a tap on the wrong bin', async () => {
    await show(RecipePage, { meal: porridge });
    await type(field(), 'Porridge gross');
    await tap(button('Entfernen · Haferflocken'));
    expect(names()).toEqual(['Banane, roh']);
    await undo();
    expect(names()).toEqual(['Haferflocken', 'Banane, roh']);
    await tap(button('Entfernen · Banane, roh'));
    await show(RecipePage, { meal: porridge });
    expect(field().value).toBe('Porridge gross');
    expect(names()).toEqual(['Haferflocken']);
  });

  it('is deleted at once, and comes back as the row it was', async () => {
    await remember(porridge, true);
    await changeEntries([entry({ date, slot: 'lunch', food: porridge, amount: 1.5 })], [], true);
    const before = await library();
    expect(before[0]).toMatchObject({ favorite: true, last: 1.5 });
    await show(RecipePage, { meal: porridge });
    await tap(button('Meal löschen'));
    await until(() => left === 1);
    expect(await library()).toEqual([]);
    await undo();
    await eventually(async () => expect(await library()).toEqual(before));
    // The day keeps what was eaten either way.
    expect((await loadDiary(date)).rows).toHaveLength(1);
  });
});

describe('the scanner', () => {
  const code = '7610000000011';
  const alert = () => plain(document.querySelector('[role=alert]')?.textContent);

  it('lets a number be typed in peace, and says what is wrong once it is left', async () => {
    await show(Scanner);
    await enter(field());
    await type(field(), '761000');
    expect(alert()).toBe('');
    await leave(field());
    expect(alert()).toBe('Ein Barcode hat 8, 12 oder 13 Ziffern.');
    await enter(field());
    await type(field(), '7610000000012');
    expect(alert()).toBe('');
    await leave(field());
    expect(alert()).toBe('Eine Ziffer stimmt nicht. Bitte vergleichen.');
    await enter(field());
    await type(field(), code + '1');
    expect(alert()).toBe('Ein Barcode hat 8, 12 oder 13 Ziffern.');
    expect(lookup).not.toHaveBeenCalled();
  });

  it('asks nobody before the tap, and an unknown code leads to a food of one’s own', async () => {
    vi.mocked(lookup).mockResolvedValue([]);
    await show(Scanner);
    await type(field(), code);
    await quiet(6);
    expect(lookup).not.toHaveBeenCalled();
    await tap(button('Online suchen'));
    await until(() => page().includes('Produkt nicht gefunden'));
    expect(lookup).toHaveBeenCalledWith('code', code, 'de');
    await tap(button('Selbst erfassen'));
    expect(opened).toMatchObject([{ kind: 'manual', code, slot: 'breakfast' }]);
  });

  it('opens a food that carries the code without asking anyone', async () => {
    const own: Food = { ...banana, id: 'own', source: 'own', code };
    await remember(own);
    await show(Scanner);
    await type(field(), code);
    expect(opened).toMatchObject([{ kind: 'product', food: { id: 'own' } }]);
    expect(lookup).not.toHaveBeenCalled();
  });

  it('starts the camera again on a tap, however it went off', async () => {
    const camera = vi.fn().mockRejectedValue(new Error('denied'));
    vi.stubGlobal('isSecureContext', true);
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: camera }, onLine: true, userAgent: '' });
    await show(Scanner);
    await until(() => page().includes('Kamera nicht verfügbar'));
    expect(camera).toHaveBeenCalledTimes(1);
    await tap(button('Nochmals scannen'));
    await until(() => camera.mock.calls.length === 2);
  });
});
