import { useRef, type MouseEvent } from 'react';

type Tap = { at: number; x: number; y: number };

/**
 * What makes room for something else under the finger: the dock, the bar at
 * the foot of a screen, a page, a question or a sheet, and the check of a
 * set — once it has stored one, the check that takes it away lies there.
 */
export const GIVES_WAY = [
  'dock',
  'sheet__footer',
  'workout__bar',
  'workout-set__confirm',
  'workout-set__check',
  'plans-place__bar',
  'plan-place__foot',
  'pr-foot',
  'food-bar',
  'food-foot',
  'goal-foot',
] as const;
const MAKES_ROOM = GIVES_WAY.map((name) => `.${name}`).join(', ');

/**
 * A double tap on such a button is one tap, for the whole app: the second
 * half would start another workout, take the set away again, or store an
 * attempt nobody made. A tap elsewhere or a typed digit in between makes
 * them two, and a key (`detail` is 0) means what it is pressed on.
 */
export function useDoubleTap() {
  const last = useRef<Tap | null>(null);
  return {
    onInputCapture() {
      last.current = null;
    },
    onClickCapture(event: MouseEvent) {
      const before = last.current,
        // When the finger tapped, not when a busy phone came to it.
        tap = { at: event.timeStamp, x: event.clientX, y: event.clientY };
      const same =
        before && event.detail > 0 && tap.at - before.at < 350 && Math.hypot(tap.x - before.x, tap.y - before.y) < 44;
      if (same) {
        event.preventDefault();
        event.stopPropagation();
      }
      last.current = same || (event.target as Element).closest(MAKES_ROOM) ? tap : null;
    },
  };
}
