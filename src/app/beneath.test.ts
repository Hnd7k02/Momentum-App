// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetStanding, standOver } from './beneath';

/**
 * What lies beneath a standing layer takes no input (D244). The browser's
 * part — that an inert element takes no focus — is held in the browser
 * suites; here it is which elements are made inert, and that each is given
 * back.
 */

function build(): void {
  document.body.innerHTML = `
    <div id="root">
      <div class="app">
        <main>
          <div class="place">
            <input id="name" />
            <div class="workout" id="workout"><input id="set" /></div>
          </div>
        </main>
        <div class="toast-anchor" data-above-layers=""><button id="undo">Rückgängig</button></div>
        <div class="banner" id="banner"><button>Aktualisieren</button></div>
      </div>
    </div>
    <div class="sheet-scrim" id="sheet"><input id="search" /></div>
    <div class="sheet-scrim" id="second"><input id="other" /></div>`;
}

const el = (id: string): HTMLElement => document.getElementById(id)!;
const inert = (): string[] =>
  Array.from(document.querySelectorAll('[inert]'))
    .map((element) => element.id || element.className)
    .sort();
/** Whether a keyboard could still come to rest on it. */
const reachable = (id: string): boolean => el(id).closest('[inert]') === null;

const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(build);
afterEach(() => {
  resetStanding();
  document.body.innerHTML = '';
});

describe('what a standing layer covers', () => {
  it('is inert under a layer inside the app — and the toast above it is not', () => {
    const leave = standOver(() => el('workout'));

    expect(reachable('set')).toBe(true);
    expect(reachable('name')).toBe(false);
    expect(reachable('search')).toBe(false);
    expect(reachable('undo')).toBe(true);
    // The banner lies in the shell's flow, beneath the layer.
    expect(reachable('banner')).toBe(false);

    leave();
    expect(inert()).toEqual([]);
  });

  it('is everything else under a sheet, the workout included', () => {
    const leaveWorkout = standOver(() => el('workout'));
    const leaveSheet = standOver(() => el('sheet'));

    expect(reachable('search')).toBe(true);
    expect(reachable('set')).toBe(false);
    expect(reachable('name')).toBe(false);
    expect(reachable('other')).toBe(false);

    // The sheet goes: the workout is the top again, and its host stays out of reach.
    leaveSheet();
    expect(reachable('set')).toBe(true);
    expect(reachable('name')).toBe(false);

    leaveWorkout();
    expect(inert()).toEqual([]);
  });

  it('leaves alone what is inert by its own word, coming and going', () => {
    el('second').setAttribute('inert', '');
    el('second').setAttribute('data-suspended', '');

    const leave = standOver(() => el('sheet'));
    expect(reachable('other')).toBe(false);
    leave();

    expect(el('second').hasAttribute('inert')).toBe(true);
    expect(inert()).toEqual(['second']);
  });

  it('does not take back a sheet that began to leave while it was covered', () => {
    const leaveLower = standOver(() => el('second'));
    const leaveUpper = standOver(() => el('sheet'));
    expect(reachable('other')).toBe(false);

    // The lower sheet is closed beneath the upper one and says so itself.
    el('second').setAttribute('data-leaving', '');
    leaveLower();
    leaveUpper();

    expect(el('second').hasAttribute('inert')).toBe(true);
  });

  it('covers what a render puts beside the layer afterwards', async () => {
    const leave = standOver(() => el('workout'));
    const late = document.createElement('input');
    late.id = 'late';
    document.querySelector('.place')!.append(late);
    await tick();

    expect(reachable('late')).toBe(false);
    leave();
    expect(inert()).toEqual([]);
  });

  it('follows a layer whose element is replaced', async () => {
    let current: HTMLElement | null = el('workout');
    const leave = standOver(() => current);

    const done = document.createElement('div');
    done.id = 'done';
    done.innerHTML = '<input id="plan-name" />';
    el('workout').replaceWith(done);
    current = done;
    await tick();

    expect(reachable('plan-name')).toBe(true);
    expect(reachable('name')).toBe(false);
    leave();
    expect(inert()).toEqual([]);
  });

  it('is nothing once the layer is gone from the document without a word', async () => {
    standOver(() => (el('workout')?.isConnected ? el('workout') : null));
    el('workout').remove();
    await tick();

    expect(inert()).toEqual([]);
  });
});
