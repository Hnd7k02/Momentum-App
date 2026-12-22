import { useRef } from 'react';
import { useKeyboardFit } from '../app/useKeyboardFit';

/** Put into a sheet: while a phone's keyboard is open the sheet stands on it, its button in reach. */
export function OnKeyboard() {
  const scrim = useRef<HTMLElement | null>(null);
  useKeyboardFit(scrim);
  return <span hidden ref={(mark) => (scrim.current = mark?.closest<HTMLElement>('.sheet-scrim') ?? null)} />;
}
