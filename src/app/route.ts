import { useCallback, useEffect, useState } from 'react';
import { layerDepth, whenNoLayer } from './backLayer';

/**
 * The places of the app (WP4 block 1a, contract §15).
 *
 * There is no tab bar. Home is where the app opens — after every reload,
 * whatever the address said (assumption A14) — and every other place is
 * one tap from it: «Pläne» and «Hall of Fame» in the dock, the settings at
 * the top right, «Alle Muskelgruppen» from the card under the body. Each has an
 * address of its own, so the browser's Back and the gesture from the edge
 * of an iPhone walk the places the user visited, step by step; a place's
 * own back button leaves it the way it was entered.
 *
 * The hash is a mirror, not a second state: `navigate` writes the state and
 * the hash together, and a `popstate` reads the hash back into the state.
 * An address that names no place — typed, or left by an older build such as
 * `#/today` or `#/areas/gym` — leads to Home (A16).
 *
 * **Not a place is not the same as not in the history** (block 7C). A sheet
 * and the exercise detail each own a history entry with the address of the
 * place they lie on (`backLayer.ts`); the hash does not change, so this
 * file reads the same place back and nothing moves. A move made while such
 * an entry is on top takes that entry over instead of adding one, so no
 * entry without a place is left behind. A workout is not a place either.
 *
 * **A plan has an address of its own** (block 4, contract §15; the owner's
 * answer 4 at STOP 1a, D213): `#/plans/<id>` under «Pläne», and
 * `#/plans/new` for one that is being made and is not stored yet. So Back
 * walks from a plan to the list and from the list to Home, by the button
 * and by the browser alike.
 */
export type Place = 'home' | 'food' | 'plans' | 'achievements' | 'settings' | 'muscles';

/** Where the app stands: a place, and under «Pläne» the plan that is open. */
export interface Address {
  place: Place;
  /** A plan's id, `NEW_PLAN` for one in the making, `null` for none. */
  plan: string | null;
}

/** The address of a plan that is not stored yet. No id is spelled like it. */
export const NEW_PLAN = 'new';

export const PLACES: readonly Place[] = ['home', 'food', 'plans', 'achievements', 'settings', 'muscles'];

/** The address of each place: Home is the bare root. */
const ADDRESS: Record<Place, string> = {
  home: '#/',
  food:'#/food',
  plans: '#/plans',
  achievements: '#/achievements',
  settings: '#/settings',
  muscles: '#/muscles',
};

/** The place an address names, or `null` for one that names none. */
export function parseRoute(hash: string): Place | null {
  const path = hash.replace(/^#\/?/, '').replace(/\/+$/, '');
  if (path === '') return 'home';
  return (PLACES as readonly string[]).includes(path) && path !== 'home' ? (path as Place) : null;
}

/** The address of a place. */
export function formatRoute(place: Place): string {
  return ADDRESS[place];
}

/** What an address names — a place, and a plan under «Pläne» — or `null`. */
export function parseAddress(hash: string): Address | null {
  const path = hash.replace(/^#\/?/, '').replace(/\/+$/, '');
  const plan = /^plans\/([A-Za-z0-9_-]+)$/.exec(path);
  if (plan) return { place: 'plans', plan: plan[1]! };
  const place = parseRoute(hash);
  return place === null ? null : { place, plan: null };
}

/** The address of a place, or of a plan under «Pläne». */
export function formatAddress(address: Address): string {
  return address.place === 'plans' && address.plan !== null ? `${ADDRESS.plans}/${address.plan}` : ADDRESS[address.place];
}

const hasWindow = typeof window !== 'undefined' && typeof window.history !== 'undefined';

/**
 * The place and the one way to change it.
 *
 * `replace` rewrites the current history entry instead of adding one — for a
 * correction the user did not make. A user's own tap always pushes, so Back
 * always goes where they came from.
 */
export function useRoute(initialPlace: 'home' | 'food' = 'home'): {
  place: Place;
  /** The plan that is open under «Pläne»: its id, `NEW_PLAN`, or `null`. */
  plan: string | null;
  /**
   * `layer`: the place opens with a layer on it already — the goals of Food,
   * from the settings — and one entry stands for the two. Whoever was led to
   * the layer is back where he came from once it closes.
   */
  navigate(next: Place, options?: { replace?: boolean; layer?: boolean }): void;
  /**
   * Opens a plan under «Pläne». `replace` rewrites the entry — for a plan
   * in the making that has just been stored and takes its own address.
   */
  openPlan(plan: string, options?: { replace?: boolean }): void;
  /**
   * Leaves the current place the way it was entered: if the app pushed it,
   * Back walks the history entry, so no second Home is left behind it; if
   * the user arrived some other way, there is nothing to walk and Home
   * replaces it — or «Pläne», from a plan.
   */
  leave(): void;
} {
  // Only an explicit launch action can override the normal start on Home.
  const [initial] = useState(initialPlace);
  const [address, setAddress] = useState<Address>({ place: initial, plan: null });

  useEffect(() => {
    if (!hasWindow) return undefined;
    const launch = new URL(window.location.href);
    if (launch.searchParams.has('open') || launch.hash !== ADDRESS[initial]) {
      launch.searchParams.delete('open');
      launch.hash = ADDRESS[initial];
      window.history.replaceState(null, '', launch);
    }
    const onPop = () => {
      const parsed = parseAddress(window.location.hash);
      // An address that names no place leads to Home, and the address is
      // corrected to it, so state and address never disagree.
      const next = parsed ?? { place: 'home' as const, plan: null };
      if (parsed === null) window.history.replaceState(window.history.state, '', ADDRESS.home);
      // A layer that Back closed leaves the place as it is (`backLayer.ts`).
      setAddress((previous) => (previous.place === next.place && previous.plan === next.plan ? previous : next));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [initial]);

  const go = useCallback((next: Address, options?: { replace?: boolean; keep?: boolean; layer?: boolean }) => {
    setAddress((previous) => (previous.place === next.place && previous.plan === next.plan ? previous : next));
    if (!hasWindow) return;
    const hash = formatAddress(next);
    if (window.location.hash === hash) return;
    // A pushed entry is marked, so `leave` knows Back has somewhere to go.
    // `keep` rewrites the address and leaves the entry what it was.
    const pushed = { pushed: true, ...(options?.layer && { layer: 1 }) };
    if (options?.replace) window.history.replaceState(options.keep ? window.history.state : null, '', hash);
    // On top lies the entry of a layer, not of a place: the move takes it
    // over. The place it lay on is still beneath, so Back has somewhere to
    // go exactly as after a push.
    else if (layerDepth(window.history.state) > 0) window.history.replaceState(pushed, '', hash);
    else window.history.pushState(pushed, '', hash);
  }, []);

  const navigate = useCallback(
    (next: Place, options?: { replace?: boolean; layer?: boolean }) => go({ place: next, plan: null }, options),
    [go],
  );

  const openPlan = useCallback(
    (plan: string, options?: { replace?: boolean }) => {
      if (!options?.replace) {
        go({ place: 'plans', plan });
        return;
      }
      // The entry that is rewritten must be the screen's own: the sheet a
      // plan was just stored from is still taking its entry away. And it is
      // rewritten only while it still names the plan in the making — whoever
      // has moved on meanwhile is not thrown back onto the plan (D241).
      void whenNoLayer().then(() => {
        if (parseAddress(window.location.hash)?.plan !== NEW_PLAN) return;
        go({ place: 'plans', plan }, { replace: true, keep: true });
      });
    },
    [go],
  );

  const leave = useCallback(() => {
    const pushed = hasWindow && (window.history.state as { pushed?: boolean } | null)?.pushed === true;
    if (pushed) window.history.back();
    else if (hasWindow && parseAddress(window.location.hash)?.plan != null) navigate('plans', { replace: true });
    else navigate('home', { replace: true });
  }, [navigate]);

  return { place: address.place, plan: address.plan, navigate, openPlan, leave };
}
