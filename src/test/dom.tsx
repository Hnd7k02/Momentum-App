import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';

/**
 * A minimal renderer for hook and component tests that need effects and a
 * DOM (WP3, Stage 1). The file using it opts in with
 * `// @vitest-environment happy-dom`; nothing else in the suite runs in a
 * DOM, so nothing else changes.
 */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

export interface Mounted {
  container: HTMLElement;
  rerender(node: ReactNode): Promise<void>;
  unmount(): Promise<void>;
}

export async function mount(node: ReactNode): Promise<Mounted> {
  const container = document.createElement('div');
  document.body.appendChild(container);
  let root: Root | null = null;
  await act(async () => {
    root = createRoot(container);
    root.render(node);
  });
  return {
    container,
    async rerender(next) {
      await act(async () => root!.render(next));
    },
    async unmount() {
      await act(async () => root!.unmount());
      container.remove();
    },
  };
}

/** Lets pending promises and the effects they trigger settle. */
export async function settle(): Promise<void> {
  await act(async () => {
    for (let i = 0; i < 5; i += 1) await Promise.resolve();
  });
}

/** How long a test waits for a screen or for storage before it fails. */
const WAIT_MS = 5_000;

/** A few milliseconds of the event loop, inside `act`: storage answers, and React renders what it said. */
async function turn(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
}

/**
 * `rounds` turns of the event loop, whatever happens in them — for what is
 * to stay as it is. What is to happen is waited for with `until` or
 * `eventually`, never with a number of rounds: on a busy machine fewer of
 * storage's turns fit into one.
 */
export async function quiet(rounds = 40): Promise<void> {
  for (let i = 0; i < rounds; i += 1) await turn();
}

/**
 * Waits until `ok` holds, and fails once `ms` have passed without it.
 *
 * The bound is time, not a number of rounds: under a full run a count of
 * rounds ran out while a write was still on its way. And running out is a
 * failure that names what was waited for — never a silent return into an
 * assertion about something else.
 */
export async function until(ok: () => boolean, ms = WAIT_MS): Promise<void> {
  const end = Date.now() + ms;
  while (!ok()) {
    if (Date.now() > end) throw new Error(`waited ${ms} ms, and this never held: ${ok.toString()}`);
    await turn();
  }
}

/**
 * Waits until `check` passes — an assertion about what storage holds — and
 * throws its last failure, with what was expected and what was there, once
 * `ms` have passed.
 *
 * A screen shows a change before its write has had its turn in the
 * screen's queue (a plan's line, its name, a set confirmed by leaving its
 * row), so storage read the moment the screen shows it, or after a fixed
 * number of rounds, can still be the storage of before: the plan's own
 * exercise was read so in a full run (planScreens.test.tsx).
 */
export async function eventually(check: () => unknown, ms = WAIT_MS): Promise<void> {
  const end = Date.now() + ms;
  for (;;) {
    try {
      await act(async () => {
        await check();
      });
      return;
    } catch (failure) {
      if (Date.now() > end) throw failure;
    }
    await turn();
  }
}
