// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetBackLayers } from '../../app/backLayer';
import { setClock } from '../../core/clock';
import { I18nProvider } from '../../i18n/I18nProvider';
import { closeDatabase, deleteDatabase } from '../../storage/db';
import { settingsRepository } from '../../storage/repositories';
import { applyOnboarding } from '../../storage/services/configurationService';
import { mount, quiet, until, type Mounted } from '../../test/dom';
import { FakeHistory } from '../../test/history';
import { SixPackSheet } from './SixPack';

/**
 * How the Sixpack workout went: nothing is chosen for the user (D197), a tap
 * on a number is that number, and nothing is stored until it is saved.
 */
const DAY = '2026-10-14';
const realHistory = window.history;
let mounted: Mounted | null = null;
let closed = 0;

beforeEach(async () => {
  await deleteDatabase();
  setClock({ now: () => new Date(2026, 9, 14, 9, 0, 0) });
  await applyOnboarding({ weeklyTarget: 3, weightUnit: 'kg' });
  Object.defineProperty(window, 'history', { value: new FakeHistory(), configurable: true });
  resetBackLayers();
  closed = 0;
});

afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
  await quiet(4);
  Object.defineProperty(window, 'history', { value: realHistory, configurable: true });
  setClock(null);
  await closeDatabase();
});

async function open(saved?: number) {
  mounted = await mount(
    <I18nProvider language="de" setLanguage={() => undefined}>
      <SixPackSheet date={DAY} saved={saved} onClose={() => { closed += 1; }} />
    </I18nProvider>,
  );
  await quiet(4);
}

const slider = () => document.querySelector<HTMLInputElement>('#six-rating')!;
const said = () => document.querySelector('.six-value')!.textContent;
const button = () => document.querySelector<HTMLButtonElement>('.sheet__footer .button--primary')!;
const unset = () => document.querySelector('.six-scale')!.hasAttribute('data-unset');

/** A finger at a share of the slider's width; its box is 361px wide, as on a phone of 393px. */
async function touch(x: number, type = 'pointerdown', buttons = 1) {
  vi.spyOn(slider(), 'getBoundingClientRect').mockReturnValue({ left: 16, width: 361 } as DOMRect);
  await act(async () => {
    slider().dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, buttons }));
  });
}
/** Where the number `value` stands: its middle, between the two halves of a thumb. */
const at = (value: number) => 16 + 14 + ((361 - 28) * value) / 10;

describe('the rating of the Sixpack workout', () => {
  it('opens without an answer: no number, no thumb, and a button that says what it waits for', async () => {
    await open();
    expect(said()).toBe('–/10');
    expect(unset()).toBe(true);
    expect(slider().getAttribute('aria-valuetext')).toBe('Noch keine Bewertung');
    expect(button().textContent).toBe('Bewertung wählen');
    expect(button().disabled).toBe(true);
  });

  it('takes the number under the finger — also where the thumb rests unseen — and says it on the button', async () => {
    await open();
    for (const value of [5, 0, 7, 10, 3]) {
      await touch(at(value));
      expect(said()).toBe(`${value}/10`);
    }
    expect(unset()).toBe(false);
    expect(slider().value).toBe('3');
    expect(slider().getAttribute('aria-valuetext')).toBeNull();
    expect(button().textContent).toBe('3/10 sichern');
    expect(button().disabled).toBe(false);
    // A finger drawn along it, and past its ends; a pointer that only passes over changes nothing.
    await touch(at(8), 'pointermove');
    expect(said()).toBe('8/10');
    await touch(600, 'pointermove');
    expect(said()).toBe('10/10');
    await touch(at(2), 'pointermove', 0);
    expect(said()).toBe('10/10');
  });

  it('is chosen with the keys as well', async () => {
    await open();
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(slider(), '6');
      slider().dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(said()).toBe('6/10');
  });

  it('stores what was chosen, a nought included, and can take it back', async () => {
    await open();
    await touch(at(0));
    await act(async () => button().click());
    await until(() => closed === 1);
    expect((await settingsRepository.getOrCreate()).sixPackRatings).toEqual({ [DAY]: 0 });
    await mounted!.unmount();

    await open(0);
    expect(said()).toBe('0/10');
    expect(unset()).toBe(false);
    const back = [...document.querySelectorAll<HTMLButtonElement>('.sheet__footer button')].find(
      (candidate) => candidate.textContent === 'Auf «Nicht gemacht» setzen',
    )!;
    await act(async () => back.click());
    await until(() => closed === 2);
    expect((await settingsRepository.getOrCreate()).sixPackRatings ?? {}).toEqual({});
  });
});
