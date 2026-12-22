import { createContext, useContext, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented } from '../../components';
import { ChevronDownIcon } from '../../components/Icons';
import { useToday } from '../../app/useToday';
import { useToast } from '../../components/Toast';
import { useT } from '../../i18n/I18nProvider';
import { useWords } from '../../i18n/v5';
import { formatDayAndMonth, formatShortDate } from '../../i18n/format';
import { NBSP } from '../../i18n/typography';
import { shownChangeText } from './muscleState';
import { percentChange } from '../../core/gym/performance';
import type { Comparison, ContextDay, Correction, WorkoutContext } from '../../core/gym/comparable';
import { correctOrder } from '../../storage/services/reviews';
import './trainingOrder.css';

type Name = (id: string) => string;

/**
 * Told once an order was corrected, by a host that hears of no write: over a
 * workout the signal of the store is held back (`holdChanges`).
 */
export const OrderCorrected = createContext<() => void>(() => undefined);

/**
 * «Wie wird verglichen?» at the foot of an exercise's card, closed until
 * someone asks: whether only days in a similar order count or all of them,
 * the days with the place the exercise had on each, the way to correct it,
 * and what a day is worth (`children`).
 */
export function HowCompared({
  comparison,
  name,
  all,
  onAll,
  children,
}: {
  comparison?: Comparison;
  name?: Name;
  /** Every session is compared, whatever stood before the exercise. */
  all: boolean;
  onAll: (all: boolean) => void;
  children?: ReactNode;
}) {
  const { w } = useWords();
  const [open, setOpen] = useState(false);
  const panel = useId();
  return (
    <div className="order-compared">
      <button
        type="button"
        className="order-toggle"
        aria-expanded={open}
        aria-controls={open ? panel : undefined}
        onClick={() => setOpen(!open)}
      >
        {w('whichDays')}
        <ChevronDownIcon size={18} className="opens-here" />
      </button>
      {open ? (
        <div id={panel} className="order-panel">
          {comparison ? (
            <Segmented<'similar' | 'all'>
              label={w('basis')}
              value={all ? 'all' : 'similar'}
              options={[
                { value: 'similar', label: w('strength') },
                { value: 'all', label: w('allSessions') },
              ]}
              onChange={(next) => onAll(next === 'all')}
            />
          ) : null}
          {comparison && name && !all ? <ContextPicker comparison={comparison} name={name} /> : null}
          {children}
        </div>
      ) : null}
    </div>
  );
}

function priorNames(workout: WorkoutContext, name: Name) {
  const counts = new Map<string, number>();
  for (const row of workout.prior) counts.set(row.exerciseId, (counts.get(row.exerciseId) ?? 0) + 1);
  return Array.from(counts, ([id, count]) => count + ' × ' + name(id)).join(' · ');
}

function description(day: ContextDay, name: Name, w: ReturnType<typeof useWords>['w']) {
  const manual = day.workouts.some((work) => work.correction) ? w('manual') + ' · ' : '';
  if (day.key === null) return w('unknownOrder');
  if (day.key === 'mixed') return w('mixedOrder');
  if (day.key === 'fresh') return manual + w('noPrior');
  return manual + day.workouts.map((work) => priorNames(work, name) || w('withPrior')).join(' / ');
}

function ContextPicker({ comparison, name }: { comparison: Comparison; name: Name }) {
  const { days, speaking } = comparison;
  const { language, w } = useWords();
  const t = useT();
  const today = useToday();
  const [selected, choose] = useState('');
  const chosen = days.find((d) => d.date === selected) ?? days[days.length - 1]!;
  const track = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = track.current;
    if (!row) return;
    // Move only this strip when the screen rotates. scrollIntoView would
    // also move the exercise detail under the user's finger.
    const reveal = () => {
      const active = row.querySelector('[aria-pressed="true"]')?.getBoundingClientRect();
      if (!active) return;
      const bounds = row.getBoundingClientRect();
      if (active.right > bounds.right) row.scrollLeft += active.right - bounds.right;
      else if (active.left < bounds.left) row.scrollLeft -= bounds.left - active.left;
    };
    reveal();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(reveal);
    observer.observe(row);
    return () => observer.disconnect();
  }, [days.length, chosen.date]);
  const date = (d: string) => formatDayAndMonth(language, d, today);
  const change = shownChangeText(percentChange(chosen.ratio), language);
  /** The days the figure itself is made of: up to six weeks of them, so the first and the last are named. */
  const compared = days
    .filter((day) => day.included)
    .slice(-comparison.span)
    .map((day) => formatShortDate(language, day.date, today).replace(/ /g, NBSP));
  const elsewhere = speaking !== null && !chosen.included;
  const place = description(chosen, name, w);
  return (
    <div className="order-review">
      <p>
        {w('similarOrder')} {w('priorRule')}
      </p>
      <p>
        {compared.length > 0
          ? t('gym.detail.comparedDays', { from: compared[0]!, to: compared[compared.length - 1]! })
          : w('shortSeries')}
      </p>
      <div ref={track} role="group" aria-label={w('basis')} className="order-track">
        {days.map((day) => (
          <button
            type="button"
            key={day.date}
            aria-pressed={chosen.date === day.date}
            data-separate={!day.included}
            aria-label={date(day.date) + ' · ' + description(day, name, w)}
            onClick={() => choose(day.date)}
          >
            <i aria-hidden="true" />
            {day.date.slice(-2)}
          </button>
        ))}
      </div>
      <div className="order-chosen">
        <div aria-live="polite">
          <b>
            {date(chosen.date)} · {change ?? (elsewhere && chosen.key !== speaking ? w('differentOrder') : w('dayWork'))}
          </b>
          <span>{place}</span>
          {elsewhere ? <span>{w('separateOrder')}</span> : null}
        </div>
        {chosen.workouts.map((work, index) => {
          const before = priorNames(work, name);
          return (
            <div key={work.sessionId} className="order-workout">
              {chosen.workouts.length > 1 ? (
                <b>
                  {w('workNumber')} {index + 1} · {work.sets.length} {w('workingSets')}
                </b>
              ) : null}
              {/* What stood before it, where the line above does not name it. */}
              {place.includes(before) ? null : (
                <span>
                  {w('beforeWork')} · {before}
                </span>
              )}
              <CorrectionPicker workout={work} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** What the app read out of the order of the sets, and the way to say it better. */
function CorrectionPicker({ workout }: { workout: WorkoutContext }) {
  const { w } = useWords(),
    t = useT(),
    toast = useToast(),
    corrected = useContext(OrderCorrected);
  const [busy, setBusy] = useState(false);
  async function save(value: 'auto' | Correction) {
    setBusy(true);
    try {
      await correctOrder(workout.sessionId, workout.sets[0]!.exerciseId, value === 'auto' ? undefined : value);
      corrected();
    } catch {
      toast({ message: t('error.action') });
    } finally {
      setBusy(false);
    }
  }
  return (
    <label className="order-correction">
      {w('priorLabel')}
      <select
        disabled={busy}
        value={workout.correction ?? 'auto'}
        onChange={(e) => void save(e.target.value as 'auto' | Correction)}
      >
        <option value="auto">{w('automatic')}</option>
        <option value="yes">{w('orderYes')}</option>
        <option value="no">{w('orderNo')}</option>
      </select>
    </label>
  );
}
