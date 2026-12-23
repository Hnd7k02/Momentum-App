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
  // Keep the short swipe on the words independent of the page gesture. Capture the
  // original button so a release over settings cannot click that button.
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const words = useRef<HTMLDivElement>(null);
  const switchArea = useRef(change);
  switchArea.current = change;
  useLayoutEffect(() => {
    const port = words.current?.closest<HTMLElement>('.place__scroll');
    if (!port) return;
    let origin: Touch | undefined;
    let distance = 0;
    let suppress = false;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const finish = (commit: boolean) => {
      origin = undefined;
      if (!distance) {
        port.style.translate = '';
        return;
      }
      const dx = distance;
      distance = 0;
      port.style.translate = '';
      if (!reduce) port.animate?.([{ translate: dx + 'px' }, { translate: commit ? (food ? '100%' : '-100%') : '0px' }], {duration: commit ? 120 : 175, easing: 'ease-out'});
      if (commit) switchArea.current();
    };
    const cancel = () => finish(false);
    const down = (e: TouchEvent) => {
      cancel();
      suppress = false;
      const touch = e.touches[0];
      if (!touch || e.touches.length !== 1 || touch.clientX < 25 || touch.clientX > window.innerWidth - 25 ||
        (e.target as Element).closest('.areas,.muscle-stage__body,input,textarea,[role="slider"],[role="dialog"],canvas')) return;
      origin = touch;
    };
    const move = (e: TouchEvent) => {
      if (!origin) return;
      const t = e.touches[0];
      if (!t || e.touches.length !== 1 || !e.cancelable) return cancel();
      const x = t.clientX - origin.clientX;
      const y = t.clientY - origin.clientY;
      if (!suppress) {
        if (Math.max(Math.abs(x), Math.abs(y)) < 9) return;
        if (Math.abs(x) < Math.abs(y) * 1.5 || (food ? x < 0 : x > 0)) return cancel();
      }
      suppress = true;
      e.preventDefault();
      distance = food ? Math.max(0,x) : Math.min(0,x);
      if (!reduce) port.style.translate = distance + 'px';
    };
    const up = () => finish(Math.abs(distance) >= Math.min(80, port.clientWidth * 0.19));
    const click = (e: MouseEvent) => {
      if (suppress && e.detail) { e.preventDefault(); e.stopPropagation(); suppress = false; }
    };
    port.addEventListener('touchstart',down,{ passive: true });
    port.addEventListener('touchmove',move,{ passive: false });
    port.addEventListener('touchend',up);
    port.addEventListener('touchcancel',cancel);
    port.addEventListener('click',click,true);
    return () => {
      port.removeEventListener('touchstart',down);
      port.removeEventListener('touchmove',move);
      port.removeEventListener('touchend',up);
      port.removeEventListener('touchcancel',cancel);
      port.removeEventListener('click',click,true);
      port.style.translate = '';
    };
  }, [food]);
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
