// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mount, type Mounted } from '../test/dom';
import { resetBackLayers, useBackLayer } from './backLayer';
import { NEW_PLAN, PLACES, formatAddress, formatRoute, parseAddress, parseRoute, useRoute } from './route';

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

/**
 * A plan has an address under «Pläne» (WP4 block 4, contract §15): its id,
 * or `new` for one in the making. Anything else under a place names nothing.
 */
describe('the address of a plan', () => {
  it('reads a plan under «Pläne», and a place without one', () => {
    expect(parseAddress('#/plans/plan_abc-1')).toEqual({ place: 'plans', plan: 'plan_abc-1' });
    expect(parseAddress(`#/plans/${NEW_PLAN}`)).toEqual({ place: 'plans', plan: NEW_PLAN });
    expect(parseAddress('#/plans')).toEqual({ place: 'plans', plan: null });
    expect(parseAddress('#/')).toEqual({ place: 'home', plan: null });
    expect(parseAddress('#/settings')).toEqual({ place: 'settings', plan: null });
  });

  it('finds nothing deeper than a plan, under another place, or in a name that is no id', () => {
    for (const hash of ['#/plans/a/b', '#/settings/plan_1', '#/plans/a b', '#/plans/%3Cscript%3E', '#/today']) {
      expect(parseAddress(hash), hash).toBeNull();
    }
  });

  it('writes an address it reads back', () => {
    expect(formatAddress({ place: 'plans', plan: 'plan_1' })).toBe('#/plans/plan_1');
    expect(formatAddress({ place: 'plans', plan: null })).toBe('#/plans');
    // Only «Pläne» has anything beneath it.
    expect(formatAddress({ place: 'settings', plan: 'plan_1' })).toBe('#/settings');
    for (const address of [{ place: 'plans' as const, plan: 'plan_1' }, { place: 'home' as const, plan: null }]) {
      expect(parseAddress(formatAddress(address))).toEqual(address);
    }
  });
});

function Layer({ onBack }: { onBack(): void }) {
  useBackLayer(true, onBack);
  return null;
}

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
    resetBackLayers();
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

  it('opens a place on a layer as one entry, so that one Back leads where it was opened from', async () => {
    await act(async () => current.navigate('settings'));
    const entries = window.history.length;
    await act(async () => current.navigate('food', { layer: true }));
    const closed: string[] = [];
    const layer = await mount(<Layer onBack={() => closed.push(current.place)} />);
    expect(window.history.length).toBe(entries + 1);
    await act(async () => {
      window.history.replaceState({ pushed: true }, '', '#/settings');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(closed).toHaveLength(1);
    expect(current.place).toBe('settings');
    await layer.unmount();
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
  it('opens a plan as an entry of its own, and Back walks plan, «Pläne», Home', async () => {
    await act(async () => current.navigate('plans'));
    await act(async () => current.openPlan('plan_1'));
    expect([current.place, current.plan]).toEqual(['plans', 'plan_1']);
    expect(window.location.hash).toBe('#/plans/plan_1');

    await act(async () => {
      window.history.replaceState({ pushed: true }, '', '#/plans');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect([current.place, current.plan]).toEqual(['plans', null]);
  });

  it('gives a plan that has just been stored its address without a new entry', async () => {
    await act(async () => current.navigate('plans'));
    await act(async () => current.openPlan(NEW_PLAN));
    const entries = window.history.length;
    await act(async () => current.openPlan('plan_9', { replace: true }));
    expect(window.location.hash).toBe('#/plans/plan_9');
    expect(window.history.length).toBe(entries);
    // The entry is still one the app pushed: leaving walks back.
    expect((window.history.state as { pushed?: boolean }).pushed).toBe(true);
    expect(current.plan).toBe('plan_9');
  });

  it('does not rewrite the address of someone who has left the plan in the making (D241)', async () => {
    await act(async () => current.navigate('plans'));
    await act(async () => current.openPlan(NEW_PLAN));
    // The plan was stored, but the user is on Home by the time the address may be rewritten.
    await act(async () => {
      window.history.replaceState(null, '', '#/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await act(async () => current.openPlan('plan_9', { replace: true }));
    expect(window.location.hash).toBe('#/');
    expect([current.place, current.plan]).toEqual(['home', null]);
  });

  it('leaves a plan that was not walked into for «Pläne», never for Home', async () => {
    await act(async () => {
      window.history.replaceState(null, '', '#/plans/plan_1');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect([current.place, current.plan]).toEqual(['plans', 'plan_1']);
    await act(async () => current.leave());
    expect([current.place, current.plan]).toEqual(['plans', null]);
    expect(window.location.hash).toBe('#/plans');
  });
});
