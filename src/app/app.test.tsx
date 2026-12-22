// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import { act } from 'react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { resetBackLayers } from './backLayer';
import { App } from './App';
import { setClock } from '../core/clock';
import { closeDatabase, deleteDatabase } from '../storage/db';
import { createTrainingPlan } from '../storage/services/trainingPlanService';
import { freezeAt, setUpDevice } from '../storage/services/fixtures/device';
import { mount, quiet, until, type Mounted } from '../test/dom';
import { FakeHistory } from '../test/history';

/** The whole app, for what only holds where a screen and the shell around it meet. */
let mounted: Mounted | null = null;
let history: FakeHistory;
const realHistory = window.history;

beforeEach(async () => {
  await deleteDatabase();
  freezeAt('2026-10-01');
  await setUpDevice();
  freezeAt('2026-10-14');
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

const plain = (element: Element | null | undefined) => (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
const home = () => document.querySelector<HTMLElement>('.home__scroll');
const button = (words: string) =>
  [...document.querySelectorAll<HTMLButtonElement>('button')].filter((element) => plain(element) === words).pop();
/** A finger's tap at one place, `at` milliseconds: `detail` is what tells it from a key. */
const finger = (target: Element, at: number) =>
  act(async () => {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, clientX: 196, clientY: 790, detail: 1 });
    Object.defineProperty(event, 'timeStamp', { value: at });
    target.dispatchEvent(event);
  });
const free = () =>
  [...document.querySelectorAll<HTMLButtonElement>('.sheet button')].find((element) => plain(element).startsWith('Freies Training'));
async function open() {
  mounted = await mount(<App />);
  await until(() => home() !== null && button('Training starten') !== undefined);
  await quiet();
}
const back = () =>
  act(async () => {
    history.back();
    await new Promise((resolve) => setTimeout(resolve, 5));
  });

it('takes a double tap on «Training starten» for one: the choice stands, and nothing of it is chosen', async () => {
  await createTrainingPlan({ name: 'Push', exercises: [{ exerciseId: 'ex_bench_press' }] });
  await open();
  await finger(button('Training starten')!, 1000);
  await until(() => free() !== undefined);
  await finger(free()!, 1180);
  await quiet();
  expect(document.querySelector('.workout')).toBeNull();
  expect(document.querySelector('.sheet')).not.toBeNull();
  // Seen and then tapped, it begins.
  await finger(free()!, 2400);
  await until(() => document.querySelector('.workout') !== null);
});

it('comes back to Home where Home was, not where a workout over it was scrolled to', async () => {
  await open();
  home()!.scrollTop = 120;
  await act(async () => home()!.dispatchEvent(new Event('scroll')));
  await act(async () => button('Training starten')!.click());
  await quiet();
  // Where the device has plans, the choice stands first.
  if (!document.querySelector('.workout')) await act(async () => free()!.click());
  await until(() => document.querySelector('.workout [data-scroll-port]') !== null);
  await act(async () => {
    const port = document.querySelector<HTMLElement>('.workout [data-scroll-port]')!;
    port.scrollTop = 640;
    port.dispatchEvent(new Event('scroll'));
  });
  await back();
  await until(() => document.querySelector('.workout') === null);
  await act(async () => document.querySelector<HTMLButtonElement>('.dock__item')!.click()); // «Pläne»
  await until(() => home() === null);
  await back();
  await until(() => home() !== null);
  expect(home()!.scrollTop).toBe(120);
});
