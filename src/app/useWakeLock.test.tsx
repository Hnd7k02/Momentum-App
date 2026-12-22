// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type Mounted } from '../test/dom';
import { useWakeLock } from './useWakeLock';

/** The display stays on for as long as a screen asks for it. */

interface Held {
  released: boolean;
  release: () => Promise<void>;
}
let held: Held[] = [];
let answer: () => Promise<Held>;
let shown: DocumentVisibilityState = 'visible';
let mounted: Mounted | null = null;

const lock = (): Held => {
  const one: Held = {
    released: false,
    release: async () => {
      one.released = true;
    },
  };
  held.push(one);
  return one;
};
const onNow = () => held.filter((one) => !one.released).length;
const Screen = ({ active }: { active: boolean }) => {
  useWakeLock(active);
  return null;
};
const open = async (active = true) => {
  mounted = await mount(<Screen active={active} />);
};
const close = async () => {
  await mounted?.unmount();
  mounted = null;
};
const show = (state: DocumentVisibilityState) =>
  act(async () => {
    shown = state;
    // The browser takes the lock back by itself when the app goes to the background.
    if (state === 'hidden') for (const one of held) one.released = true;
    document.dispatchEvent(new Event('visibilitychange'));
  });

beforeEach(() => {
  held = [];
  shown = 'visible';
  answer = async () => lock();
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => shown);
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: () => answer() } });
});

afterEach(async () => {
  await close();
  Reflect.deleteProperty(navigator, 'wakeLock');
  vi.restoreAllMocks();
});

describe('useWakeLock', () => {
  it('holds one lock while the screen stands, and gives it back when it goes', async () => {
    await open();
    expect(onNow()).toBe(1);
    await close();
    expect(onNow()).toBe(0);
  });

  it('holds none for a screen that does not ask', async () => {
    await open(false);
    expect(held).toEqual([]);
  });

  it('asks again whenever the app is on show again', async () => {
    await open();
    await show('hidden');
    expect(onNow()).toBe(0);
    await show('visible');
    expect(onNow()).toBe(1);
    // Told twice, it still holds one.
    await show('visible');
    expect(onNow()).toBe(1);
  });

  it('gives back a lock that was answered after the screen had gone', async () => {
    let arrive: (one: Held) => void = () => undefined;
    answer = () => new Promise((resolve) => (arrive = resolve));
    await open();
    await close();
    await act(async () => arrive(lock()));
    expect(held).toHaveLength(1);
    expect(onNow()).toBe(0);
  });

  it('is silent where the browser refuses, or has none', async () => {
    answer = async () => {
      throw new Error('refused');
    };
    await open();
    await close();
    Reflect.deleteProperty(navigator, 'wakeLock');
    await open();
    expect(onNow()).toBe(0);
  });
});
