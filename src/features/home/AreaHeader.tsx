import { useRef } from 'react';
import { SlidersIcon } from '../../components/Icons';
import { useT } from '../../i18n/I18nProvider';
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
  return (
    <div className="home-stage__top">
      <h1 className="home-stage__name">{t('app.name')}</h1>
      <div
        className="areas"
        role="group"
        aria-label="Momentum"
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
          <button key={name} aria-pressed={food === !!i} onClick={food === !!i ? undefined : change}>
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
