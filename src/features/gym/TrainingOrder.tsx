import { useLayoutEffect, useRef, useState } from 'react';
import { Segmented } from '../../components';
import { useToday } from '../../app/useToday';
import { useToast } from '../../components/Toast';
import { useT } from '../../i18n/I18nProvider';
import { useWords } from '../../i18n/v5';
import { formatDayAndMonth } from '../../i18n/format';
import { shownChangeText } from './muscleState';
import { percentChange } from '../../core/gym/performance';
import {
  recentSequence,
  type Comparison,
  type ContextDay,
  type Correction,
  type WorkoutContext,
} from '../../core/gym/comparable';
import { correctOrder } from '../../storage/services/reviews';
import './trainingOrder.css';

type Name = (id: string) => string;
export function TrendTabs({ all, onChange }: { all: boolean; onChange: (all: boolean) => void }) {
  const { w } = useWords();
  return (
    <div className="order-tabs">
      <Segmented<'similar' | 'all'>
        label={w('basis')}
        value={all ? 'all' : 'similar'}
        options={[
          { value: 'similar', label: w('strength') },
          { value: 'all', label: w('allSessions') },
        ]}
        onChange={(next) => onChange(next === 'all')}
      />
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
  if (day.type === 'none') return manual + w('noPrior');
  if (day.type === 'prior')
    return manual + day.workouts.map((work) => priorNames(work, name) || w('withPrior')).join(' / ');
  return day.type === 'mixed' ? w('mixedOrder') : w('unknownOrder');
}

export function ContextPicker({ comparison, name }: { comparison: Comparison; name: Name }) {
  const { days, count, last, reference } = comparison;
  const suggestion = recentSequence(comparison);
  const { language, w } = useWords();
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
  const limit = count >= 6 ? 6 : 4;
  const sources = days.filter((d) => d.included).slice(-limit);
  return (
    <div className="order-review">
      <div className="order-basis">
        {last ? (
          <>
            {count < 6 ? w('provisional') + ' · ' : ''}
            {date(last)} · {count} {w('matchingDays')}
          </>
        ) : (
          w('shortSeries')
        )}
      </div>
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
      <div className="order-chosen" aria-live="polite">
        <b>
          {date(chosen.date)} · {change ?? (reference && !chosen.included ? w('differentOrder') : w('dayWork'))}
        </b>
        <span>{description(chosen, name, w)}</span>
      </div>
      {suggestion && (
        <details className="order-alternative">
          <summary>
            {w('newOrder')} {date(suggestion.since)}
          </summary>
          <p>
            <b>{shownChangeText(percentChange(suggestion.ratio), language)}</b> ·{' '}
            {suggestion.count < 6 ? w('provisional') + ' · ' : ''}
            {suggestion.count} {w('matchingDays')}
          </p>
          <p>{suggestion.dates.map(date).join(' · ')}</p>
          <p>{w('unchangedReference')}</p>
        </details>
      )}
      <details>
        <summary>{w('whichDays')}</summary>
        <p>{w('priorRule')}</p>
        {sources.length > 0 && <p>{sources.map((day) => date(day.date)).join(' · ')}</p>}
        {reference && !chosen.included && <p>{w('separateOrder')}</p>}
      </details>
    </div>
  );
}

function CorrectionPicker({ workout, name }: { workout: WorkoutContext; name: Name }) {
  const { w } = useWords(),
    t = useT(),
    toast = useToast();
  const [busy, setBusy] = useState(false);
  async function save(value: 'auto' | Correction) {
    setBusy(true);
    try {
      await correctOrder(workout.sessionId, workout.sets[0]!.exerciseId, value === 'auto' ? undefined : value);
    } catch {
      toast({ message: t('error.action') });
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="order-correction">
      {workout.prior.length > 0 && (
        <p>
          {w('beforeWork')} · {priorNames(workout, name)}
        </p>
      )}
      <label>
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
    </div>
  );
}

export function DayOrder({ day, name }: { day: ContextDay; name: Name }) {
  const { w } = useWords();
  return (
    <details className="order-history">
      <summary>{description(day, name, w)}</summary>
      {day.workouts.map((work, i) => (
        <div key={work.sessionId}>
          {day.workouts.length > 1 && (
            <b>
              {w('workNumber')} {i + 1} · {work.sets.length} {w('workingSets')}
            </b>
          )}
          <CorrectionPicker workout={work} name={name} />
        </div>
      ))}
    </details>
  );
}
