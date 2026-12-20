import { createContext, useSyncExternalStore } from 'react';

export const FirstName = createContext<string | undefined>(undefined);

const room = typeof window !== 'undefined' && window.matchMedia?.('(min-width: 22em)');
function subscribe(refresh: () => void) {
  if (!room) return () => {};
  room.addEventListener('change', refresh);
  return () => room.removeEventListener('change', refresh);
}
function fits() {
  return !room || room.matches;
}

// Only use the optional salutation where there is room for a short name.
export function useGreeting(value: string | undefined) {
  const wide = useSyncExternalStore(subscribe, fits);
  const name = value?.trim();
  return wide && name && name.length <= 12 ? name : undefined;
}
