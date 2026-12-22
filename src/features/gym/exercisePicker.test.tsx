// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetBackLayers } from '../../app/backLayer';
import { forgetDrafts } from '../../components/sheetDraft';
import { setClock } from '../../core/clock';
import type { ExerciseRecord } from '../../core/model';
import { I18nProvider } from '../../i18n/I18nProvider';
import { closeDatabase, deleteDatabase } from '../../storage/db';
import { applyOnboarding } from '../../storage/services/configurationService';
import { addSet, createSession, ensureExerciseCatalogue } from '../../storage/services/gymService';
import { mount, quiet, until, type Mounted } from '../../test/dom';
import { FakeHistory } from '../../test/history';
import { ExercisePicker } from './ExercisePicker';

/** The search for an exercise by itself: its field, and what a swap leaves out of it. */

let mounted: Mounted | null = null;
let catalogue: ExerciseRecord[] = [];
let added: string[][] = [];
const realHistory = window.history;

beforeEach(async () => {
  await deleteDatabase();
  setClock({ now: () => new Date(2026, 9, 14, 9, 0, 0) });
  await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
  catalogue = await ensureExerciseCatalogue();
  added = [];
  Object.defineProperty(window, 'history', { value: new FakeHistory(), configurable: true });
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

async function open(props: Partial<Parameters<typeof ExercisePicker>[0]> = {}) {
  mounted = await mount(
    <I18nProvider language="de" setLanguage={() => undefined}>
      <ExercisePicker
        open
        exercises={catalogue}
        onClose={() => undefined}
        onAdd={(exercises) => added.push(exercises.map((exercise) => exercise.id))}
        onCreate={() => undefined}
        {...props}
      />
    </I18nProvider>,
  );
  await until(() => field() !== null);
  await quiet(4);
}

const plain = (text: string | null | undefined): string => (text ?? '').replace(/\u00a0/g, ' ').trim();
const field = () => document.querySelector<HTMLInputElement>('.gym-search__input')!;
const clear = () => document.querySelector<HTMLButtonElement>('button[aria-label="Suche leeren"]');
const row = (id: string) => document.querySelector<HTMLButtonElement>(`.gym-picker__row[data-exercise="${id}"]`);
const rows = () => [...document.querySelectorAll<HTMLElement>('.gym-picker__row')].map((element) => element.dataset.exercise);
const chip = (words: string) =>
  [...document.querySelectorAll<HTMLButtonElement>('.filter-chip')].find((element) => plain(element.textContent) === words)!;
const click = (target: HTMLElement) => act(async () => target.click());
const search = (text: string) =>
  act(async () => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    setter.call(field(), text);
    field().dispatchEvent(new Event('input', { bubbles: true }));
  });

describe('the search field', () => {
  it('has a cross as soon as something stands in it, and keeps the focus when it is emptied', async () => {
    await open();
    expect(clear()).toBeNull();
    await act(async () => field().focus());
    await search('Latzug');
    expect(rows()).toContain('ex_lat_pulldown');
    // A press on the cross does not take the focus either: the keyboard stays.
    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    await act(async () => void clear()!.dispatchEvent(press));
    expect(press.defaultPrevented).toBe(true);
    await click(clear()!);
    expect(field().value).toBe('');
    expect(document.activeElement).toBe(field());
    expect(clear()).toBeNull();
  });

  it('keeps what was searched for when a row is marked', async () => {
    await open();
    await search('Curls');
    const before = rows();
    await click(row('ex_biceps_curl')!);
    expect(field().value).toBe('Curls');
    expect(rows()).toEqual(before);
    expect(row('ex_biceps_curl')!.getAttribute('aria-pressed')).toBe('true');
    expect(added).toEqual([]);
  });
});

describe('a swap', () => {
  const swap = { name: 'Klimmzüge', group: 'back' as const };

  it('stands on the exercise’s own group, without a keypad; one tap takes a row', async () => {
    await open({ swap, taken: ['ex_pull_up'] });
    expect(plain(document.querySelector('.sheet h2')?.textContent)).toBe('Klimmzüge tauschen');
    expect(document.activeElement).not.toBe(field());
    expect(chip('Rücken').getAttribute('aria-pressed')).toBe('true');
    expect(row('ex_bench_press')).toBeNull();
    // Nothing is marked, and nothing waits to be added.
    expect(document.querySelector('.gym-picker__mark')).toBeNull();
    expect(row('ex_lat_pulldown')!.hasAttribute('aria-pressed')).toBe(false);
    expect([...document.querySelectorAll('button')].map((element) => plain(element.textContent))).not.toContain('Hinzufügen');
    await click(row('ex_lat_pulldown')!);
    expect(added).toEqual([['ex_lat_pulldown']]);
  });

  it('has what was used last on top', async () => {
    const session = await createSession('2026-10-14');
    await addSet({ sessionId: session.id, exerciseId: 'ex_barbell_row', reps: 8, weightGrams: 60000 });
    await addSet({ sessionId: session.id, exerciseId: 'ex_bench_press', reps: 8, weightGrams: 60000 });
    await open({ swap });
    await until(() => document.querySelector('[aria-labelledby="gym-picker-recent"]') !== null);
    const recent = [...document.querySelectorAll<HTMLElement>('[aria-labelledby="gym-picker-recent"] .gym-picker__row')];
    // Only of the group that is chosen.
    expect(recent.map((element) => element.dataset.exercise)).toEqual(['ex_barbell_row']);
  });

  it('leaves out what the workout holds, until it is searched for', async () => {
    await open({ swap, taken: ['ex_pull_up', 'ex_lat_pulldown'] });
    expect(row('ex_lat_pulldown')).toBeNull();
    await search('Latzug');
    expect(row('ex_lat_pulldown')!.getAttribute('aria-disabled')).toBe('true');
    await click(row('ex_lat_pulldown')!);
    expect(added).toEqual([]);
  });

  it('finds a name in any group, and stays in the one that was chosen by hand', async () => {
    await open({ swap });
    await search('Bankdrücken');
    expect(chip('Alle Muskeln').getAttribute('aria-pressed')).toBe('true');
    expect(row('ex_bench_press')).not.toBeNull();
    await click(clear()!);
    expect(chip('Rücken').getAttribute('aria-pressed')).toBe('true');

    await click(chip('Bizeps'));
    await search('Bankdrücken');
    expect(chip('Bizeps').getAttribute('aria-pressed')).toBe('true');
    expect(row('ex_bench_press')).toBeNull();
  });
});
