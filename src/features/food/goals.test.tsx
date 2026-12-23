// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import { act, useCallback } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetBackLayers } from '../../app/backLayer';
import { useDataVersion } from '../../app/useDataVersion';
import { useLoadable } from '../../app/useLoadable';
import { WeightUnitProvider } from '../../app/useWeights';
import { ToastOutlet, ToastProvider } from '../../components/Toast';
import { forgetPress } from '../../components/pressOrigin';
import { forgetDrafts } from '../../components/sheetDraft';
import { setClock } from '../../core/clock';
import type { BodyProfile } from '../../core/model/body';
import type { Goals } from '../../core/model/v5';
import { I18nProvider } from '../../i18n/I18nProvider';
import { closeDatabase, deleteDatabase } from '../../storage/db';
import { settingsRepository, weightEntriesRepository } from '../../storage/repositories';
import { freezeAt, setUpDevice } from '../../storage/services/fixtures/device';
import { loadDiary } from '../../storage/services/foodService';
import { setGoals } from '../../storage/services/goalsService';
import { mount, quiet, until, type Mounted } from '../../test/dom';
import { FakeHistory } from '../../test/history';
import { Context } from './context';
import { GoalsPage } from './Goals';

/**
 * The way to a daily target: four questions that open unanswered, a
 * suggestion that is stored only when it is taken over — with the answers
 * behind it — and the page of the numbers, which nothing changes by itself.
 */
const TODAY = '2026-12-21';
const mine: BodyProfile = { aim: 'lose', birthYear: 1996, heightCm: 183, sex: 'm', day: 0, sport: 1, goalKg: 75, pace: 200 };
let mounted: Mounted | null = null;
let history: FakeHistory;
const realHistory = window.history;
let left: string[] = [];

beforeEach(async () => {
  await deleteDatabase();
  freezeAt('2026-12-01');
  await setUpDevice(3);
  freezeAt(TODAY);
  left = [];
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

/** The page as Food holds it: today's data, a write, and the two ways out. */
function Host() {
  const { state } = useLoadable(useCallback(() => loadDiary(TODAY), []), [], [useDataVersion()]);
  if (state.status !== 'ready') return null;
  const never = () => {
    throw new Error('not here');
  };
  return (
    <Context.Provider
      value={{
        data: state.value,
        page: { kind: 'goals' },
        open: never,
        change: never,
        back: () => void left.push('back'),
        done: never,
        home: () => void left.push('home'),
        above: never,
        write: (fn, after) => void fn().then(after),
        book: never,
      }}
    >
      <GoalsPage />
    </Context.Provider>
  );
}
async function open({ weight = 78.8, goal, body }: { weight?: number | null; goal?: Goals; body?: BodyProfile } = {}) {
  if (weight) await weigh('2026-12-19', weight);
  if (goal) await setGoals(goal, body);
  mounted = await mount(
    <I18nProvider language="de" setLanguage={() => undefined}>
      <WeightUnitProvider unit="kg">
        <ToastProvider>
          <Host />
          <ToastOutlet />
        </ToastProvider>
      </WeightUnitProvider>
    </I18nProvider>,
  );
  await until(() => document.querySelector('.goal-page h1') !== null);
  await quiet(4);
}
const weigh = (date: string, kg: number) => weightEntriesRepository.put({ id: 'wt_' + date, date, kg, createdAt: date + 'T07:00:00.000Z', updatedAt: date + 'T07:00:00.000Z' });
const plain = (text: string | null | undefined) => (text ?? '').replace(/\u00A0/g, ' ').trim();
const title = () => plain(document.querySelector('.goal-page h1')?.textContent);
const page = () => plain(document.querySelector('.goal-page')?.textContent);
const said = () => plain(document.querySelector('.goal-page [role=alert]')?.textContent);
const find = (words: string) => [...document.querySelectorAll<HTMLButtonElement>('button')].find((each) => plain(each.textContent) === words);
const click = async (element: HTMLElement | null | undefined) => {
  await act(async () => element!.click());
  await quiet(3);
};
const tap = (words: string) => click(find(words));
const row = (name: string) => click([...document.querySelectorAll<HTMLButtonElement>('.goal-rows button')].find((each) => plain(each.textContent).startsWith(name)));
const choose = (words: string) => click([...document.querySelectorAll<HTMLElement>('.option')].find((each) => plain(each.querySelector('b')?.textContent) === words)!.querySelector('input'));
const field = (label: string) => document.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!;
/** Into the field, a number or the delete key, and out again. */
async function type(label: string, text: string) {
  await act(async () => void field(label).dispatchEvent(new FocusEvent('focusin', { bubbles: true })));
  await act(async () => {
    if (!text) return void field(label).dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field(label), text);
    field(label).dispatchEvent(new Event('input', { bubbles: true }));
  });
  await act(async () => void field(label).dispatchEvent(new FocusEvent('focusout', { bubbles: true })));
}
const back = async () => {
  await act(async () => void history.go(-1));
  await quiet(4);
};
const goal = async () => (await loadDiary(TODAY)).goal;
const body = async () => (await settingsRepository.get())?.body;

describe('the four questions', () => {
  it('open unanswered, say what is missing, and store nothing until the suggestion is taken over', async () => {
    await open();
    expect(title()).toBe('Was möchtest du erreichen?');
    expect(document.querySelector('.option input:checked')).toBeNull();
    await tap('Weiter');
    expect([title(), said()]).toEqual(['Was möchtest du erreichen?', 'Wähle, was du erreichen möchtest.']);
    await choose('Abnehmen');
    await tap('Weiter');

    expect(title()).toBe('Über dich');
    await tap('Weiter');
    expect(said()).toBe('Wähle eine der beiden Angaben.');
    await choose('Männlich');
    await tap('Weiter');
    expect(said()).toBe('Gib dein Geburtsjahr mit vier Ziffern ein.');
    await type('Geburtsjahr', '1950');
    // Said at once: this age is not one the calculator knows.
    expect(said()).toContain('18 bis 64 Jahre');
    await type('Geburtsjahr', '1996');
    await tap('Weiter');
    expect(said()).toBe('Wähle deine Grösse.');
    await type('Grösse in Zentimeter', '183');
    await tap('Weiter');

    expect(title()).toBe('Dein Alltag');
    await choose('Sitzend');
    await tap('Weiter');
    expect(said()).toBe('Wähle, was am ehesten passt.');
    await choose('Regelmässig');
    await tap('Weiter');

    expect(title()).toBe('Dein Gewicht');
    expect(page()).toContain('78,8 kggewogen am 19. Dez.');
    expect(page()).toContain('Möglich sind 67 bis 78,7 kg.');
    await type('Zielgewicht in Kilogramm', '60');
    expect(document.querySelector('.goal-range')?.hasAttribute('data-wrong')).toBe(true);
    await type('Zielgewicht in Kilogramm', '75');
    await tap('Vorschlag ansehen');
    expect(said()).toBe('Wähle dein Zieldatum.');
    await type('Bis wann?', '2027-05-17');
    await tap('Vorschlag ansehen');

    expect(title()).toBe('Dein Vorschlag');
    expect(page()).toContain('2’660 kcal200 kcal unter deinem geschätzten Bedarf von 2’860 kcal');
    expect(page()).toContain('empfohlenen Mengen für Männer');

    // Every answer is a tap away, and the suggestion one tap further.
    await row('Über dich');
    expect([title(), document.querySelector('.goal-progress')]).toEqual(['Über dich', null]);
    await type('Geburtsjahr', '1986');
    await tap('Vorschlag ansehen');
    expect(page()).toContain('Bedarf von 2’780 kcal');
    await row('Über dich');
    await type('Geburtsjahr', '1996');
    await back();
    expect([title(), page().includes('Bedarf von 2’860 kcal')]).toEqual(['Dein Vorschlag', true]);
    expect([await goal(), await body()]).toEqual([undefined, undefined]);

    await tap('Als Ziel übernehmen');
    await until(() => left.includes('home'));
    expect(await goal()).toEqual({ id: TODAY, targets: { kcal: 2660, protein: 133, fat: 89, carbs: 332 }, profile: 'm' });
    expect(await body()).toEqual({...mine, pace: undefined, goalDate:'2027-05-17'});
    await tap('Rückgängig');
    await until(() => document.querySelector('.toast') === null);
    await quiet(4);
    expect([await goal(), await body()]).toEqual([undefined, undefined]);
  });

  it('Back goes one question back, and every answer is still there', async () => {
    await open();
    await choose('Gewicht halten');
    await tap('Weiter');
    await choose('Weiblich');
    await type('Geburtsjahr', '1990');
    await type('Grösse in Zentimeter', '168');
    await tap('Weiter');
    expect(title()).toBe('Dein Alltag');
    await back();
    expect([title(), field('Geburtsjahr').value]).toEqual(['Über dich', '1990']);
    await back();
    expect(title()).toBe('Was möchtest du erreichen?');
    expect(plain(document.querySelector('.option:has(input:checked) b')?.textContent)).toBe('Gewicht halten');
    expect(left).toEqual([]);
    await click(document.querySelector<HTMLElement>('.goal-bar button'));
    expect(left).toEqual(['back']);
  });

  it('ask for a weight that is not there, and record it where weights are recorded', async () => {
    await open({ weight: null });
    await choose('Gewicht halten');
    await tap('Weiter');
    await choose('Männlich');
    await type('Geburtsjahr', '1991');
    await type('Grösse in Zentimeter', '180');
    await tap('Weiter');
    await choose('Gemischt');
    await choose('Regelmässig');
    await tap('Weiter');
    await tap('Vorschlag ansehen');
    expect(said()).toBe('Trag zuerst dein Gewicht ein.');
    await tap('Eintragen');
    await until(() => document.querySelector('.sheet .bodyweight__field input') !== null);
    await type('Körpergewicht in Kilogramm', '76');
    await tap('76 kg sichern');
    await until(() => document.querySelector('.sheet') === null);
    expect((await weightEntriesRepository.getAll()).map(({ date, kg }) => [date, kg])).toEqual([[TODAY, 76]]);
    await until(() => page().includes('76 kgheute gewogen'));
    // Nothing more is asked of whoever keeps his weight.
    expect(document.querySelector('.ruler-field')).toBeNull();
    await tap('Vorschlag ansehen');
    // The formula's 3’087 kcal, rounded to ten.
    expect(page()).toContain('3’090 kcalSo viel verbrauchst du geschätzt am Tag');
  });
});

describe('without a target to propose', () => {
  it('says the need and why, and fills nothing in', async () => {
    const small: BodyProfile = { ...mine, sex: 'f', birthYear: 1964, heightCm: 150, sport: 0, goalKg: 48 };
    await open({ weight: 52, goal: { id: '2026-12-10', targets: { kcal: 1500 } }, body: small });
    await tap('Neu berechnen');
    expect(page()).toContain('Geschätzter Bedarf1’380 kcal');
    expect(page()).toContain('Unter 1’600 kcal am Tag macht Momentum keinen Vorschlag.');
    await row('Gewicht');
    expect(document.querySelector('.goal-date')).toBeNull();
    await tap('Vorschlag ansehen');
    await tap('Kalorien selbst festlegen');
    // The target of before, not the need.
    expect(field('Kalorien pro Tag').value).toBe('1’500');
    // A look back at the need takes nothing away that was typed.
    await type('Kalorien pro Tag', '1450');
    await back();
    expect(title()).toBe('Dein Vorschlag');
    await tap('Kalorien selbst festlegen');
    expect(field('Kalorien pro Tag').value).toBe('1’450');
  });
});

describe('the targets by hand', () => {
  it('are the way past the questions, and need one number', async () => {
    await open();
    await tap('Von Hand eingeben');
    expect(title()).toBe('Tagesziele');
    await tap('Ziele speichern');
    expect(said()).toBe('Gib mindestens einen Wert ein.');
    await type('Protein (g)', '120,5');
    await tap('Ziele speichern');
    await until(() => left.includes('home'));
    expect(await goal()).toEqual({ id: TODAY, targets: { protein: 120.5 } });
    expect(await body()).toBeUndefined();
  });

  it('say whether the three make up the calories, and change nothing by themselves', async () => {
    await open({ goal: { id: TODAY, targets: { kcal: 2400, protein: 120, fat: 80, carbs: 195 } } });
    expect(page()).toContain('1’980 von 2’400 kcal verteilt');
    await type('Fett (g)', '');
    // A value that is missing is no nought: nothing is counted up.
    expect(page()).not.toContain('verteilt');
    await type('Fett (g)', '80');
    expect(field('Kohlenhydrate (g)').value).toBe('195');
    expect(document.querySelectorAll('.goal-drag button')).toHaveLength(1);
    await click(document.querySelector<HTMLElement>('[aria-label="Fett freigeben"]'));
    expect(field('Fett (g)').value).toBe('80');
    expect(document.querySelectorAll('.goal-drag button')).toHaveLength(2);
    await tap('Kohlenhydrate anpassen');
    expect(field('Kohlenhydrate (g)').value).toBe('300');
    expect(page()).toContain('Passt zu 2’400 kcal');
    await click(document.querySelector<HTMLElement>('button[aria-label="Kalorien pro Tag: mehr"]'));
    expect([field('Kalorien pro Tag').value, field('Kohlenhydrate (g)').value]).toEqual(['2’450', '300']);
    await tap('Ziele speichern');
    expect(left).not.toContain('home');
    await tap('Kohlenhydrate anpassen');
    await tap('Ziele speichern');
    await until(() => left.includes('home'));
    expect((await goal())?.targets).toEqual({ kcal: 2450, protein: 120, fat: 80, carbs: 313 });
  });

  it('are removed at once, and put back', async () => {
    const before: Goals = { id: TODAY, targets: { kcal: 2400 }, profile: 'f' };
    await open({ goal: before });
    await tap('Ziele entfernen');
    await until(() => left.includes('home'));
    expect(await goal()).toEqual({ id: TODAY, targets: {}, profile: 'f' });
    await tap('Rückgängig');
    await quiet(6);
    expect(await goal()).toEqual(before);
  });
});

describe('the answers behind a target', () => {
  const goalThen: Goals = { id: '2026-12-10', targets: { kcal: 2660, protein: 133, fat: 89, carbs: 332 }, profile: 'f' };

  it('keeps an early date on demand, previews the bounded estimate and saves only on acceptance', async () => {
    await open({ goal: goalThen, body: mine });
    await tap('Neu berechnen');
    const early = '2026-12-25';
    await type('Bis wann?', early);
    expect(plain(document.querySelector('.goal-date-info .goal-tinted')?.textContent)).toBe('20. Jan. 2027');
    await tap('Vorschlag ansehen');
    expect(title()).toBe('Dein Gewicht');
    await tap('Empfehlung übersteuern');
    expect(field('Bis wann?').value).toBe(early);
    expect(page()).toContain('Dein Wunschdatum bleibt');
    expect(page()).toContain('0,91 kg pro Woche');
    await tap('Rückgängig');
    expect(field('Bis wann?').value).toBe(early);
    expect(find('Empfehlung übersteuern')).toBeDefined();
    await tap('Empfehlung übersteuern');
    await tap('Vorschlag ansehen');
    expect(title()).toBe('Dein Vorschlag');
    expect(page()).toContain('1’860 kcal');
    expect(page()).toContain('20. Jan. 2027');
    expect((await goal())?.targets).toEqual(goalThen.targets);
    expect(await body()).toEqual(mine);
    await tap('Als Ziel übernehmen');
    await until(() => left.includes('home'));
    expect((await goal())?.targets.kcal).toBe(1860);
    expect((await body())?.goalDate).toBe(early);
    expect(await body()).not.toHaveProperty('pace');
    await tap('Rückgängig');
    await until(() => document.querySelector('.toast') === null);
    expect(await body()).toEqual(mine);
  });

  it('requires fresh consent after editing and keeps the recommended date tappable', async () => {
    await open({ goal: goalThen, body: mine });
    await tap('Neu berechnen');
    for (const date of [TODAY, '2026-12-20']) {
      await type('Bis wann?', date);
      expect(find('Empfehlung übersteuern')).toBeUndefined();
      await tap('Vorschlag ansehen');
      expect(title()).toBe('Dein Gewicht');
    }
    await type('Bis wann?', '2026-12-25');
    await tap('Empfehlung übersteuern');
    await type('Bis wann?', '2026-12-26');
    expect(find('Empfehlung übersteuern')).toBeDefined();
    await tap('Empfehlung übersteuern');
    await type('Zielgewicht in Kilogramm', '74');
    expect(find('Empfehlung übersteuern')).toBeDefined();
    await click(document.querySelector<HTMLButtonElement>('.goal-date-info .goal-tinted'));
    expect(field('Bis wann?').value).toBe('2027-01-27');
    expect(find('Empfehlung übersteuern')).toBeUndefined();
    await tap('Vorschlag ansehen');
    expect(title()).toBe('Dein Vorschlag');
    expect(page()).not.toContain('Dein Wunschdatum bleibt');
    expect(await body()).toEqual(mine);
  });

  it('stand under it, each a tap away, and the next suggestion begins with them', async () => {
    await open({ goal: goalThen, body: mine });
    expect(plain(document.querySelector('.goal-own')?.textContent)).toContain('Abnehmen auf 75 kg · jetzt 78,8 kgMännlich · Jahrgang 1996 · 183 cmAlltag sitzend, regelmässig Sport');
    await tap('Neu berechnen');
    await type('Bis wann?', '2027-05-17');
    await tap('Vorschlag ansehen');
    expect(title()).toBe('Dein Vorschlag');
    await row('Alltag');
    await choose('Gemischt');
    await tap('Vorschlag ansehen');
    expect(page()).toContain('200 kcal unter deinem geschätzten Bedarf von 3’220 kcal');
    // Whose amounts vitamins are compared with was chosen before: it stays, and nothing is said of it.
    expect(page()).not.toContain('empfohlenen Mengen');
    await tap('Als Ziel übernehmen');
    await until(() => left.includes('home'));
    expect(await goal()).toEqual({ id: TODAY, targets: { kcal: 3020, protein: 151, fat: 101, carbs: 377 }, profile: 'f' });
    expect((await body())?.day).toBe(1);
  });

  it('say when the weight has moved by two kilograms since, and change no target', async () => {
    await open({ weight: 81.2, goal: goalThen, body: mine });
    expect(document.querySelector('.goal-moved')).toBeNull();
    await mounted!.unmount();
    await weigh('2026-12-08', 81.2);
    await open({ weight: 78.8 });
    expect(plain(document.querySelector('.goal-moved')?.textContent)).toBe('Seit deinem Ziel wiegst du 2,4 kg weniger.');
    expect(await goal()).toEqual(goalThen);
  });
});
