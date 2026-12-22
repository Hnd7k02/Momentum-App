import { useEffect } from 'react';

/**
 * Keeps the display on while a screen is on show.
 *
 * Between two sets the phone lies on the bench, and a display that has gone
 * dark has to be unlocked before the next set can be confirmed. The browser
 * gives the lock back by itself when the app goes to the background, so it
 * is asked for again whenever the app is on show again.
 *
 * It is a comfort and nothing depends on it: a browser that has no lock, or
 * refuses one — a phone that is saving its battery — is not worth a word.
 */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return undefined;
    let lock: WakeLockSentinel | null = null;
    let over = false;
    const giveBack = (held: WakeLockSentinel | null) => void held?.release().catch(() => undefined);
    const ask = async () => {
      if (document.visibilityState !== 'visible') return;
      const held = await navigator.wakeLock.request('screen').catch(() => null);
      // Asked twice, or answered after the screen has gone: one lock is enough.
      if (over || (lock !== null && !lock.released)) giveBack(held);
      else lock = held;
    };
    void ask();
    document.addEventListener('visibilitychange', ask);
    return () => {
      over = true;
      document.removeEventListener('visibilitychange', ask);
      giveBack(lock);
    };
  }, [active]);
}
