import { useLayoutEffect, useRef } from 'react';
import { SlidersIcon } from '../../components/Icons';
import { useT } from '../../i18n/I18nProvider';

/**
 * The area this header stood on last. Gym and Food each bring a header of
 * their own; the mark under the word slides over once from where it was.
 * Nothing slides when the app opens.
 */
let last: boolean | null = null;
/** The other word was chosen with the focus on it, as by a keyboard: it stays there in the new header. */
let focused = false;

/**
 * Gym and Food, the two halves of the app, as the title of the screen: two
 * large words, the one in front in full white with a mark beneath it. A tap
 * on the other word changes over, and so does a swipe along the two.
 */
export function AreaHeader({
  food = false,
  change,
  settings,
}: {
  food?: boolean;
  change: () => void;
  settings: () => void;
}) {
  const t = useT();
  // Only a drag starting on this control can switch areas. Capture the
  // original button so a release over settings cannot click that button.
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const words = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const came = last !== null && last !== food;
    last = food;
    const box = words.current;
    if (!came || !box) return;
    const [gym, other] = [...box.querySelectorAll('button')];
    if (!gym || !other) return;
    if (focused) (food ? other : gym).focus({ preventScroll: true });
    focused = false;
    const apart = other.offsetLeft - gym.offsetLeft;
    box.style.setProperty('--area-from', `${food ? -apart : apart}px`);
    box.dataset.came = '';
  }, [food]);
  return (
    <div className="home-stage__top">
      <h1 className="visually-hidden">{t('app.name')}</h1>
      <div
        ref={words}
        className="areas"
        role="group"
        aria-label={t('home.areas')}
        // Said once: a page that hid this header and gives it back plays nothing again.
        onAnimationEnd={e => {
          if (e.animationName === 'area-mark') delete words.current?.dataset.came;
        }}
        onPointerDown={e => {
          if (!e.isPrimary || e.button !== 0) {
            start.current = null;
            dragged.current = true;
            return;
          }
          dragged.current = false;
          start.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          (e.target as Element).setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={e => {
          const from = start.current;
          if (!from || from.id !== e.pointerId) return;
          const dx = Math.abs(e.clientX - from.x);
          const dy = Math.abs(e.clientY - from.y);
          if (Math.max(dx, dy) > 9) dragged.current = true;
          if (dy > 22 || (dy > 9 && dy > dx)) start.current = null;
        }}
        onPointerCancel={() => { start.current = null; dragged.current = true; }}
        onPointerUp={e => {
          const from = start.current;
          start.current = null;
          if (!from || from.id !== e.pointerId) return;
          const dx = Math.abs(e.clientX - from.x);
          const dy = Math.abs(e.clientY - from.y);
          if (Math.max(dx, dy) > 9) dragged.current = true;
          if (dx >= 26 && dy <= 22 && dx >= 2 * dy) change();
        }}
        onClickCapture={e => {
          // A native click may follow a drag. Keyboard and VoiceOver
          // activation are independent of pointer movement.
          if (dragged.current && e.detail !== 0) e.stopPropagation();
        }}
      >
        {['Gym', 'Food'].map((name, i) => (
          <button
            key={name}
            aria-pressed={food === !!i}
            onClick={food === !!i ? undefined : e => {
              focused = e.currentTarget === document.activeElement;
              change();
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <button className="stage-button" aria-label={t('common.settings')} onClick={settings}>
        <SlidersIcon size={20} />
      </button>
    </div>
  );
}
