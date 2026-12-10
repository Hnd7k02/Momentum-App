import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';

/**
 * The two gestures of a list's row (WP4 block 4; contract §13): **dragged
 * by its handle** to another place, and **swiped to the left** to take it
 * away.
 *
 * Both are a finger's way and never the only one. The handle is a button:
 * the arrow keys move its row, and a tap on it — a finger that did not
 * drag, a key, a screen reader's activation — asks the host for the row's
 * actions (`onMenu`), where moving and removing stand as buttons. The
 * contract draws no arrows in the row; the second way is one tap away.
 *
 * What is decided here is only where a row goes. The host owns the list,
 * and a move is one call with two places.
 *
 * - **A drag begins on the handle and nowhere else**, so a finger on the
 *   row scrolls the page as on every screen (`touch-action: none` on the
 *   handle, `pan-y` on the row).
 * - **The place a dragged row takes is where its middle is** among the
 *   middles of the others, measured once when the drag begins
 *   (`placeOf`); the rows it passes step aside by its height (`stepAside`).
 * - **A swipe is a move that begins sideways and to the left.** One that
 *   begins up or down is the page's; one released before a third of the
 *   row, or 96px, springs back and takes nothing away.
 */

/** Rows a dragged row passes move aside by its height and the gap between rows. */
export interface RowBox {
  top: number;
  height: number;
}

/**
 * The place a row dragged by `dy` takes: the number of other rows whose
 * middle lies above its own.
 */
export function placeOf(rows: readonly RowBox[], from: number, dy: number): number {
  const dragged = rows[from];
  if (!dragged) return from;
  const middle = dragged.top + dragged.height / 2 + dy;
  let place = 0;
  rows.forEach((row, index) => {
    if (index === from) return;
    if (row.top + row.height / 2 < middle) place += 1;
  });
  return place;
}

/**
 * How far the row at `index` steps aside while the row at `from` is held
 * over `place`: by the dragged row's step, towards the gap it left.
 */
export function stepAside(index: number, from: number, place: number, step: number): number {
  if (index === from) return 0;
  if (from < place && index > from && index <= place) return -step;
  if (from > place && index >= place && index < from) return step;
  return 0;
}

/** A list with the item at `from` moved to `to`; the same list where nothing moves. */
export function moved<T>(list: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return [...list];
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item as T);
  return next;
}

/**
 * A finger must travel this far before a press on the handle is a drag. A
 * thumb that taps rolls a few points on a phone, and the handle scrolls
 * nothing (`touch-action: none`), so nothing else takes those points up: at
 * four the tap that opens the row's steps was a drag that moved nothing
 * (D241). Ten is the slop a phone allows a tap.
 */
const DRAG_STARTS_AT = 10;
/** Keep the finger's events with the row. A browser may refuse mid-gesture; the gesture goes on without. */
function capture(event: PointerEvent<HTMLElement>): void {
  try {
    event.currentTarget.setPointerCapture?.(event.pointerId);
  } catch {
    // Refused: the events still arrive while the finger is over the row.
  }
}

/** …and this far before a press on a row is a swipe or a scroll. */
const SWIPE_DECIDES_AT = 8;
/** A swipe released beyond this takes the row away: a third of it, at most this many pixels. */
const SWIPE_REMOVES_AT = 96;
/** Near an edge of the scroll port a held row scrolls the list. */
const EDGE = 56;
const EDGE_SPEED = 9;

interface DragState {
  from: number;
  place: number;
  dy: number;
}

/**
 * Sorting a list by its handles.
 *
 * `rowsOf` finds the rows — elements carrying `data-row` under the element
 * `listRef` is on. `handle(index)` goes on the row's handle button,
 * `rowStyle(index)` on the row.
 */
export function useRowDrag({
  count,
  onMove,
  onMenu,
}: {
  count: number;
  onMove(from: number, to: number): void;
  /** A tap on a handle: the row's actions, for whoever does not drag. */
  onMenu?(index: number): void;
}) {
  const listRef = useRef<HTMLElement | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const press = useRef<{
    index: number;
    pointer: number;
    y: number;
    boxes: RowBox[];
    step: number;
    port: HTMLElement | null;
    scrollAt: number;
    lastY: number;
    dragging: boolean;
    frame: number;
  } | null>(null);
  /** The press ended in a drag: the click that follows it is not a tap. */
  const dragged = useRef(false);

  const stop = useCallback(() => {
    const current = press.current;
    if (current && current.frame !== 0) cancelAnimationFrame(current.frame);
    press.current = null;
  }, []);
  useEffect(() => stop, [stop]);

  const update = () => {
    const current = press.current;
    if (!current || !current.dragging) return;
    const scrolled = current.port ? current.port.scrollTop - current.scrollAt : 0;
    const dy = current.lastY - current.y + scrolled;
    setDrag({ from: current.index, place: placeOf(current.boxes, current.index, dy), dy });
  };

  /** While a row is held near an edge of its scroll port the list moves under it. */
  const edge = () => {
    const current = press.current;
    if (!current || !current.dragging) return;
    const port = current.port;
    if (port) {
      const box = port.getBoundingClientRect();
      const before = port.scrollTop;
      if (current.lastY < box.top + EDGE) port.scrollTop = before - EDGE_SPEED;
      else if (current.lastY > box.bottom - EDGE) port.scrollTop = before + EDGE_SPEED;
      if (port.scrollTop !== before) update();
    }
    current.frame = requestAnimationFrame(edge);
  };

  const handle = (index: number) => ({
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const list = listRef.current;
      if (!list) return;
      const rows = [...list.querySelectorAll<HTMLElement>('[data-row]')];
      const boxes = rows.map((row) => {
        const box = row.getBoundingClientRect();
        return { top: box.top, height: box.height };
      });
      const own = boxes[index];
      if (!own) return;
      const next = boxes[index + 1] ?? null;
      const previous = boxes[index - 1] ?? null;
      const gap = next ? next.top - (own.top + own.height) : previous ? own.top - (previous.top + previous.height) : 0;
      const port = list.closest<HTMLElement>('[data-scroll-port]');
      dragged.current = false;
      press.current = {
        index,
        pointer: event.pointerId,
        y: event.clientY,
        boxes,
        step: own.height + gap,
        port,
        scrollAt: port?.scrollTop ?? 0,
        lastY: event.clientY,
        dragging: false,
        frame: 0,
      };
      capture(event);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const current = press.current;
      if (!current || current.pointer !== event.pointerId) return;
      current.lastY = event.clientY;
      if (!current.dragging) {
        if (Math.abs(event.clientY - current.y) < DRAG_STARTS_AT) return;
        current.dragging = true;
        dragged.current = true;
        current.frame = requestAnimationFrame(edge);
      }
      update();
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const current = press.current;
      if (!current || current.pointer !== event.pointerId) return;
      const was = current.dragging;
      const scrolled = current.port ? current.port.scrollTop - current.scrollAt : 0;
      const place = placeOf(current.boxes, current.index, event.clientY - current.y + scrolled);
      const from = current.index;
      stop();
      setDrag(null);
      if (was && place !== from) onMove(from, place);
    },
    onPointerCancel() {
      stop();
      setDrag(null);
    },
    onKeyDown(event: KeyboardEvent<HTMLElement>) {
      if (event.key === 'ArrowUp' && index > 0) {
        event.preventDefault();
        onMove(index, index - 1);
      } else if (event.key === 'ArrowDown' && index < count - 1) {
        event.preventDefault();
        onMove(index, index + 1);
      }
    },
    onClick(event: MouseEvent<HTMLElement>) {
      if (dragged.current) {
        // The click a browser sends after a drag belongs to the drag.
        dragged.current = false;
        event.preventDefault();
        return;
      }
      onMenu?.(index);
    },
  });

  const step = press.current?.step ?? 0;
  const rowStyle = (index: number): CSSProperties | undefined => {
    if (!drag) return undefined;
    if (index === drag.from) return { transform: `translateY(${drag.dy}px)` };
    const aside = stepAside(index, drag.from, drag.place, step);
    return aside === 0 ? undefined : { transform: `translateY(${aside}px)` };
  };

  return { listRef, handle, rowStyle, dragging: drag?.from ?? null };
}

/**
 * Taking a row away by a swipe to the left. `row(index)` goes on the row;
 * `offset(index)` is how far it has travelled, for its style.
 */
export function useRowSwipe({ onRemove }: { onRemove(index: number): void }) {
  const [swipe, setSwipe] = useState<{ index: number; dx: number } | null>(null);
  const press = useRef<{ index: number; pointer: number; x: number; y: number; width: number; swiping: boolean | null } | null>(null);
  /** The press ended in a swipe: the click that follows it opens nothing. */
  const swiped = useRef(false);

  const row = (index: number) => ({
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      // A new press is a new gesture: the click after it is its own. (Read
      // before the handle is told apart — a tap on a handle after a swipe
      // was swallowed otherwise, found by `plans.mjs`.)
      swiped.current = false;
      // The handle's press is a drag, never a swipe.
      if ((event.target as Element | null)?.closest('[data-handle]')) return;
      press.current = {
        index,
        pointer: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        width: event.currentTarget.getBoundingClientRect().width,
        swiping: null,
      };
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const current = press.current;
      if (!current || current.pointer !== event.pointerId || current.swiping === false) return;
      const dx = event.clientX - current.x;
      const dy = event.clientY - current.y;
      if (current.swiping === null) {
        if (Math.abs(dx) < SWIPE_DECIDES_AT && Math.abs(dy) < SWIPE_DECIDES_AT) return;
        // Sideways and to the left is a swipe; anything else is the page's.
        current.swiping = Math.abs(dx) > Math.abs(dy) && dx < 0;
        if (!current.swiping) return;
        swiped.current = true;
        capture(event);
      }
      setSwipe({ index: current.index, dx: Math.min(0, dx) });
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const current = press.current;
      press.current = null;
      if (!current || current.pointer !== event.pointerId || current.swiping !== true) return;
      const dx = event.clientX - current.x;
      setSwipe(null);
      if (-dx >= Math.min(SWIPE_REMOVES_AT, current.width / 3)) onRemove(current.index);
    },
    onPointerCancel() {
      press.current = null;
      setSwipe(null);
    },
    onClickCapture(event: MouseEvent<HTMLElement>) {
      if (!swiped.current) return;
      swiped.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  });

  const offset = (index: number): number => (swipe && swipe.index === index ? swipe.dx : 0);
  return { row, offset, swiping: swipe?.index ?? null };
}
