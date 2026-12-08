import { useCallback, useEffect, useState } from 'react';
import { layerDepth } from './backLayer';

/**
 * The places of the app (WP4 block 1a, contract §15).
 *
 * There is no tab bar. Home is where the app opens — after every reload,
 * whatever the address said (assumption A14) — and every other place is
 * one tap from it: «Pläne» and «Erfolge» in the dock, the settings at the
 * top right, «Alle Muskelgruppen» from the card under the body. Each has an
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
 */
export type Place = 'home' | 'plans' | 'achievements' | 'settings' | 'muscles';

export const PLACES: readonly Place[] = ['home', 'plans', 'achievements', 'settings', 'muscles'];

/** The address of each place: Home is the bare root. */
const ADDRESS: Record<Place, string> = {
  home: '#/',
  plans: '#/plans',
  achievements: '#/achievements',
  settings: '#/settings',
  muscles: '#/muscles',
};

/**
 * The two areas the old domain terminal switched between (WP3, D139). The
 * screens that read them — Heute, Bereiche — are no longer shown and leave
 * with block 1b; until then their code keeps its types.
 */
export type DomainTerminal = 'mental' | 'gym';
export const TERMINALS: readonly DomainTerminal[] = ['mental', 'gym'];
/** The muscle destination inside the old Gym area (WP2-2), likewise. */
export type GymSection = 'muscles';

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

const hasWindow = typeof window !== 'undefined' && typeof window.history !== 'undefined';

/**
 * The place and the one way to change it.
 *
 * `replace` rewrites the current history entry instead of adding one — for a
 * correction the user did not make. A user's own tap always pushes, so Back
 * always goes where they came from.
 */
export function useRoute(): {
  place: Place;
  navigate(next: Place, options?: { replace?: boolean }): void;
  /**
   * Leaves the current place the way it was entered: if the app pushed it,
   * Back walks the history entry, so no second Home is left behind it; if
   * the user arrived some other way, there is nothing to walk and Home
   * replaces it.
   */
  leave(): void;
} {
  // Home, always: the app opens there after every reload (A14).
  const [place, setPlace] = useState<Place>('home');

  useEffect(() => {
    if (!hasWindow) return undefined;
    // The address follows: whatever it said, the app stands on Home.
    if (window.location.hash !== ADDRESS.home) window.history.replaceState(null, '', ADDRESS.home);
    const onPop = () => {
      const parsed = parseRoute(window.location.hash);
      // An address that names no place leads to Home, and the address is
      // corrected to it, so state and address never disagree.
      const next = parsed ?? 'home';
      if (parsed === null) window.history.replaceState(window.history.state, '', ADDRESS.home);
      // A layer that Back closed leaves the place as it is (`backLayer.ts`).
      setPlace((previous) => (previous === next ? previous : next));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((next: Place, options?: { replace?: boolean }) => {
    setPlace(next);
    if (!hasWindow) return;
    const hash = ADDRESS[next];
    if (window.location.hash === hash) return;
    // A pushed entry is marked, so `leave` knows Back has somewhere to go.
    if (options?.replace) window.history.replaceState(null, '', hash);
    // On top lies the entry of a layer, not of a place: the move takes it
    // over. The place it lay on is still beneath, so Back has somewhere to
    // go exactly as after a push.
    else if (layerDepth(window.history.state) > 0) window.history.replaceState({ pushed: true }, '', hash);
    else window.history.pushState({ pushed: true }, '', hash);
  }, []);

  const leave = useCallback(() => {
    const pushed = hasWindow && (window.history.state as { pushed?: boolean } | null)?.pushed === true;
    if (pushed) window.history.back();
    else navigate('home', { replace: true });
  }, [navigate]);

  return { place, navigate, leave };
}
