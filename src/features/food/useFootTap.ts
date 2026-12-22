import { useRef, type MouseEvent } from 'react';

type Tap = { at: number; x: number; y: number };
/** The button of a page, of the goals and their questions, of a sheet, and «Fertig» beside what a meal holds. */
const FEET = '.food-foot, .goal-foot, .food-bar, .sheet__footer';

/**
 * A double tap on the button at the foot is one tap. The button closes its
 * page, and a moment later the dock or the button of the next page stands in
 * its place: the second half would open another page, or enter an amount
 * nobody has seen yet. A tap elsewhere or a typed digit in between makes them
 * two, and a key (`detail` is 0) means what it is pressed on.
 */
export function useFootTap() {
  const last = useRef<Tap | null>(null);
  return {
    onInputCapture() {
      last.current = null;
    },
    onClickCapture(event: MouseEvent) {
      const before = last.current,
        tap = { at: performance.now(), x: event.clientX, y: event.clientY };
      const same =
        before && event.detail > 0 && tap.at - before.at < 350 && Math.hypot(tap.x - before.x, tap.y - before.y) < 44;
      if (same) event.stopPropagation();
      last.current = same || (event.target as Element).closest(FEET) ? tap : null;
    },
  };
}
