import { useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { useWords } from '../../i18n/v5';
import { Label, Piece, useFacts } from './Label';
import type { Exhibit } from './exhibit';
import type { Room, RoomData } from './room';

const still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * The exhibits side by side. The browser scrolls and snaps, so the row
 * follows the finger; this only says how far each one stands from the
 * middle (`--away`), which is how much of the light it gets, and which one
 * is in front.
 */
export function Gallery({
  rows,
  at,
  room,
  bodyOn,
  onAt,
  onOpen,
}: {
  rows: Exhibit[];
  at: number;
  room: Room;
  bodyOn: RoomData['bodyOn'];
  onAt(index: number): void;
  onOpen(id: string): void;
}) {
  const { w } = useWords();
  const facts = useFacts(room, bodyOn);
  const track = useRef<HTMLUListElement>(null);
  const shown = useRef(at);
  /** Where a move that no finger makes is going: what it passes on the way is not in front. */
  const target = useRef<number | null>(null);
  const order = rows.map((row) => row.id).join();
  const lastOrder = useRef('');

  function light() {
    const list = track.current;
    const width = (list?.firstElementChild as HTMLElement | null)?.offsetWidth;
    if (!list || !width) return;
    const place = list.scrollLeft / width;
    Array.from(list.children as HTMLCollectionOf<HTMLElement>).forEach((stand, i) => {
      const away = Math.min(1, Math.abs(place - i));
      stand.style.setProperty('--away', away.toFixed(3));
      stand.toggleAttribute('data-near', away < 0.5);
    });
    if (target.current !== null) {
      if (Math.abs(place - target.current) < 0.02) target.current = null;
      return;
    }
    const nearest = Math.max(0, Math.min(rows.length - 1, Math.round(place)));
    if (nearest === shown.current) return;
    shown.current = nearest;
    onAt(nearest);
  }

  useLayoutEffect(() => {
    const list = track.current;
    const stand = list?.children[at] as HTMLElement | undefined;
    if (list && stand?.offsetWidth && (at !== shown.current || order !== lastOrder.current)) {
      // One or two steps are walked; a new order or a far one is simply there.
      const walk = order === lastOrder.current && Math.abs(at - shown.current) <= 2 && !still();
      target.current = walk ? at : null;
      shown.current = at;
      list.scrollTo({ left: at * stand.offsetWidth, behavior: walk ? 'smooth' : 'instant' });
    }
    lastOrder.current = order;
    if (list?.contains(document.activeElement)) stand?.querySelector('button')?.focus({ preventScroll: true });
    light();
  });

  function walk(event: KeyboardEvent) {
    const next = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: rows.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    if (rows[next]) onAt(next);
  }
  const release = () => {
    target.current = null;
  };

  return (
    <ul
      ref={track}
      className="pr-track"
      aria-label={w('prRoom')}
      onScroll={light}
      onKeyDown={walk}
      onPointerDown={release}
      onWheel={release}
    >
      {rows.map((row, i) => {
        const said = facts(row);
        const { best } = row;
        const unit = room.unitFor(best);
        return (
          <li key={row.id} className="pr-stand">
            <button
              className="pr-slide"
              tabIndex={i === at ? 0 : -1}
              aria-current={i === at || undefined}
              aria-label={[room.name(row.id), room.said(best.weightGrams, unit), ...said.said, said.gain]
                .filter(Boolean)
                .join(', ')}
              onClick={() => (i === at ? onOpen(row.id) : onAt(i))}
            >
              <span className="pr-piece">
                {Math.abs(i - at) <= 2 && <Piece exerciseId={row.id} grams={best.weightGrams} unit={unit} />}
              </span>
              <Label row={row} room={room} facts={said} place={rows.length > 1 ? `${i + 1}/${rows.length}` : undefined} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
