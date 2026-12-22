// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetBackLayers } from '../../app/backLayer';
import type { SettingsActions } from '../../app/useMomentum';
import { WeightUnitProvider } from '../../app/useWeights';
import { ToastOutlet, ToastProvider } from '../../components/Toast';
import { setClock } from '../../core/clock';
import { I18nProvider } from '../../i18n/I18nProvider';
import { closeDatabase, deleteDatabase } from '../../storage/db';
import { applyOnboarding, loadConfiguration } from '../../storage/services/configurationService';
import { setGoals } from '../../storage/services/goalsService';
import { recordBodyweight } from '../../storage/services/gymService';
import { mount, quiet, until, type Mounted } from '../../test/dom';
import { FakeHistory } from '../../test/history';
import { SettingsScreen } from './SettingsScreen';

/**
 * «Einstellungen»: who you are comes first, and nothing is entered in two
 * places — the first name in its row, the weight behind its row, and what
 * Food asks in Food, one tap away.
 */
const realHistory = window.history;
let mounted: Mounted | null = null;
let names: string[] = [];
let calls: string[] = [];

beforeEach(async () => {
  await deleteDatabase();
  setClock({ now: () => new Date(2026, 9, 14, 9, 0, 0) });
  await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
  Object.defineProperty(window, 'history', { value: new FakeHistory(), configurable: true });
  resetBackLayers();
  names = [];
  calls = [];
});

afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
  await quiet(4);
  Object.defineProperty(window, 'history', { value: realHistory, configurable: true });
  setClock(null);
  await closeDatabase();
});

async function open() {
  const configuration = await loadConfiguration();
  const actions: SettingsActions = {
    setFirstName: (name) => names.push(name),
    setWeeklyTarget: () => undefined,
    setLanguage: () => undefined,
    setWeightUnit: () => undefined,
    reload: () => undefined,
  };
  mounted = await mount(
    <I18nProvider language="de" setLanguage={() => undefined}>
      <WeightUnitProvider unit="kg">
        <ToastProvider>
          <SettingsScreen
            configuration={configuration}
            actions={actions}
            onBack={() => calls.push('back')}
            onOpenGoals={() => calls.push('goals')}
          />
          <ToastOutlet />
        </ToastProvider>
      </WeightUnitProvider>
    </I18nProvider>,
  );
  await quiet(8);
}

const plain = (text: string | null | undefined) => (text ?? '').replace(/\u00a0/g, ' ').trim();
const nameField = () => document.querySelector<HTMLInputElement>('[data-setting="name"] input')!;
const row = (title: string) =>
  [...document.querySelectorAll<HTMLElement>('.settings-card .row')].find((candidate) => plain(candidate.querySelector('.row__title')?.textContent) === title)!;
const type = (text: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(nameField(), text);
    nameField().dispatchEvent(new Event('input', { bubbles: true }));
  });

describe('«Einstellungen»', () => {
  it('begins with you, then the training, the data and the app', async () => {
    await open();
    expect([...document.querySelectorAll('.settings-place .place__label')].map((label) => plain(label.textContent))).toEqual(['Du', 'Training', 'Daten', 'App']);
  });

  it('stores the first name when its field is left, trimmed, and once', async () => {
    await open();
    expect(nameField().placeholder).toBe('Hinzufügen');
    await type('  Alex ');
    expect(names).toEqual([]);
    await act(async () => nameField().dispatchEvent(new FocusEvent('focusout', { bubbles: true })));
    expect(names).toEqual(['Alex']);
    expect(nameField().value).toBe('Alex');
  });

  it('stores a name that is still being typed when Back takes the screen away', async () => {
    await open();
    await type('Alex');
    await mounted!.unmount();
    mounted = null;
    expect(names).toEqual(['Alex']);
  });

  it('writes nothing for a field that was only visited', async () => {
    await open();
    await act(async () => nameField().dispatchEvent(new FocusEvent('focusout', { bubbles: true })));
    expect(names).toEqual([]);
  });

  it('says what the bodyweight is for until there is one, and then the weight itself', async () => {
    await open();
    expect(plain(row('Körpergewicht').querySelector('.row__subtitle')?.textContent)).toBe('Für Übungen mit Körpergewicht und deine Tagesziele');
    await act(async () => { await recordBodyweight(80.5, '2026-10-14'); });
    await until(() => document.querySelector('[data-bodyweight]') !== null);
    expect(plain(document.querySelector('[data-bodyweight]')?.textContent)).toBe('80,5 kg');
    expect(row('Körpergewicht').querySelector('.row__subtitle')).toBeNull();
  });

  it('says what the daily goals are for until there are some, and then their energy', async () => {
    await open();
    await until(() => row('Tagesziele').querySelector('.row__subtitle') !== null);
    await act(async () => { await setGoals({ id: '2026-10-14', targets: { kcal: 2450 } }); });
    await until(() => document.querySelector('[data-goal]') !== null);
    expect(plain(document.querySelector('[data-goal]')?.textContent)).toBe('2’450 kcal');
    expect(row('Tagesziele').querySelector('.row__subtitle')).toBeNull();
  });

  it('leads to the daily goals, which are entered in Food and not here', async () => {
    await open();
    await act(async () => row('Tagesziele').click());
    expect(calls).toEqual(['goals']);
  });
});
