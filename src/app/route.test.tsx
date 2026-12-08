// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mount, type Mounted } from '../test/dom';
import { PLACES, formatRoute, parseRoute, useRoute } from './route';

/**
 * The places of WP4 block 1a (contract §15, A14, A16): Home and the places
 * one tap from it, each with an address of its own. The hash mirrors the
 * place; an address that names no place — typed, or left by an older build
 * — leads to Home, and the app opens on Home after every reload.
 */
describe('parseRoute', () => {
  it('reads Home from the bare root, with or without a slash', () => {
    expect(parseRoute('')).toBe('home');
    expect(parseRoute('#')).toBe('home');
    expect(parseRoute('#/')).toBe('home');
  });

  it('reads every other place by its name', () => {
    expect(parseRoute('#/plans')).toBe('plans');
    expect(parseRoute('#/achievements')).toBe('achievements');
    expect(parseRoute('#/settings')).toBe('settings');
    expect(parseRoute('#/muscles')).toBe('muscles');
    expect(parseRoute('#/plans/')).toBe('plans');
  });

  it('finds no place in an address of WP3 or one that was typed', () => {
    for (const hash of ['#/today', '#/progress', '#/rank', '#/areas', '#/areas/gym', '#/areas/gym/muscles', '#/home', '#/nowhere']) {
      expect(parseRoute(hash)).toBeNull();
    }
  });
});

describe('formatRoute', () => {
  it('writes an address every place reads back', () => {
    expect(formatRoute('home')).toBe('#/');
    for (const place of PLACES) expect(parseRoute(formatRoute(place))).toBe(place);
  });
});

type Route = ReturnType<typeof useRoute>;
let current: Route;
function Host() {
  current = useRoute();
  return <p id="place">{current.place}</p>;
}

describe('useRoute', () => {
  let mounted: Mounted | null = null;
  beforeEach(async () => {
    window.history.replaceState(null, '', '#/settings');
    mounted = await mount(<Host />);
  });
  afterEach(async () => {
    await mounted?.unmount();
    mounted = null;
    window.history.replaceState(null, '', '#/');
  });

  it('opens on Home whatever the address said, and corrects the address (A14)', () => {
    expect(current.place).toBe('home');
    expect(window.location.hash).toBe('#/');
  });

  it('pushes a place the user asks for, marked so that leaving walks back', async () => {
    const before = window.history.length;
    await act(async () => current.navigate('plans'));
    expect(current.place).toBe('plans');
    expect(window.location.hash).toBe('#/plans');
    expect(window.history.length).toBe(before + 1);
    expect((window.history.state as { pushed?: boolean }).pushed).toBe(true);
  });

  it('leaves to Home by replacing when there is nothing to walk back to', async () => {
    await act(async () => current.navigate('settings', { replace: true }));
    expect(window.history.state).toBeNull();
    await act(async () => current.leave());
    expect(current.place).toBe('home');
    expect(window.location.hash).toBe('#/');
  });

  it('leads an address without a place to Home when Back reaches it (A16)', async () => {
    await act(async () => current.navigate('muscles'));
    await act(async () => {
      window.history.replaceState(null, '', '#/areas/gym');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(current.place).toBe('home');
    expect(window.location.hash).toBe('#/');
  });
});
