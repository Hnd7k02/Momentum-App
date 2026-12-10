import { useCallback, useEffect, useState } from 'react';
import { Button, LoadFailure, Sheet } from '../../components';
import { keepDraft, takeDraft } from '../../components/sheetDraft';
import { useToast } from '../../components/Toast';
import type { DateKey } from '../../core/dates';
import { diffInDays } from '../../core/dates';
import { formatShortDate, formatWeekdayDate } from '../../i18n/format';
import { useI18n, useT } from '../../i18n/I18nProvider';
import { withMinus } from '../../i18n/typography';
import { useDataVersion } from '../../app/useDataVersion';
import { useLoadable } from '../../app/useLoadable';
import { useToday } from '../../app/useToday';
import { useWeights } from '../../app/useWeights';
import { listBodyweight, recordBodyweight } from '../../storage/services/gymService';

/**
 * The bodyweight, with its history (addendum §4, block 5).
 *
 * Where the weight is entered: a field for today's, a line over every
 * entry there is, and what the last entry is more or less than the one
 * before it. **Line and number are neutral** — never a state's green or
 * amber: less weight is not progress by itself, and the bodyweight enters
 * no rating. It is read back by a bodyweight set on the set's own day and
 * by nothing else, so an entry made today changes no workout already
 * logged.
 *
 * An entry is today's: one a day, and a second one on the same day
 * replaces the first (`recordBodyweight`). The field starts empty; a
 * weight is written only when something was typed.
 *
 * **It is the one place a weight is entered** (D235, answer 6; D241). The
 * card of a bodyweight exercise in the workout says the value and opens
 * this sheet — for the workout's own day (`day`), which is today's but for
 * a workout of a past day: the body that did those sets is the one that
 * counts for them, and the sheet says which day its entry is for. There it
 * closes once the weight is stored (`onSaved`).
 */

const DRAFT_KEY = 'bodyweight';

/** The line's box, in its own units; the picture is stretched to the card's width. */
const CHART = { width: 320, height: 88, inset: 8 };

interface Point {
  date: DateKey;
  kg: number;
}

/** Where each entry stands in the chart: by its day across, by its weight up. */
export function bodyweightLine(entries: readonly Point[]): { x: number; y: number }[] {
  const first = entries[0];
  const last = entries[entries.length - 1];
  if (!first || !last) return [];
  const span = Math.max(1, diffInDays(first.date, last.date));
  let low = first.kg;
  let high = first.kg;
  for (const entry of entries) {
    low = Math.min(low, entry.kg);
    high = Math.max(high, entry.kg);
  }
  const range = high - low;
  const usableHeight = CHART.height - 2 * CHART.inset;
  const usableWidth = CHART.width - 2 * CHART.inset;
  return entries.map((entry) => ({
    x: CHART.inset + (diffInDays(first.date, entry.date) / span) * usableWidth,
    // Entries that are all the same weight are a level line through the middle.
    y: range === 0 ? CHART.height / 2 : CHART.inset + (1 - (entry.kg - low) / range) * usableHeight,
  }));
}

export function BodyweightSheet({
  open,
  onClose,
  day,
  onSaved,
}: {
  open: boolean;
  onClose(): void;
  /** The day the entry is for; today's where none is named. */
  day?: DateKey;
  /** The weight is stored: a host that opened the sheet for that one entry closes it. */
  onSaved?(): void;
}) {
  const t = useT();
  const { language } = useI18n();
  const toast = useToast();
  const weights = useWeights();
  const today = useToday();
  const entryDay = day ?? today;
  const version = useDataVersion();
  const load = useCallback(() => listBodyweight(), []);
  const { state, reload } = useLoadable(load, [], [version]);
  const entries = state.status === 'ready' ? state.value : null;
  const [value, setValue] = useState('');
  const [failed, setFailed] = useState(false);

  // What Back left in the field stands again; every other way out discarded it.
  useEffect(() => {
    if (!open) return;
    setValue(takeDraft<string>(DRAFT_KEY) ?? '');
    setFailed(false);
  }, [open]);

  const last = entries?.[entries.length - 1] ?? null;
  const before = entries && entries.length > 1 ? (entries[entries.length - 2] ?? null) : null;
  const typed = weights.parseBodyweight(value);
  const valid = typed !== null && typed > 0;

  const save = () => {
    if (!valid || typed === null) return;
    // The weight in force, typed again as it is shown, stays exactly what it
    // was: parsing its rounded pounds would record 80.014 kg for 80 kg. In
    // force on the day the entry is for — a workout of a past day reads the
    // latest entry on or before its own date, not today's.
    const inForce = [...(entries ?? [])].reverse().find((entry) => entry.date <= entryDay) ?? null;
    const same = inForce !== null && typed === weights.parseBodyweight(weights.formatBodyweight(inForce.kg));
    void recordBodyweight(same && inForce ? inForce.kg : typed, entryDay)
      .then(() => {
        setValue('');
        toast({ message: t('bodyweight.saved') });
        onSaved?.();
        return reload();
      })
      .catch(() => setFailed(true));
  };

  const changeText = (): string | null => {
    if (!last) return null;
    if (!before) return t('bodyweight.first');
    // The difference of what is shown, so the line never contradicts the two numbers.
    const shown = (kg: number) => Number(weights.formatBodyweight(kg).replace(',', '.'));
    const difference = Math.round((shown(last.kg) - shown(before.kg)) * 100) / 100;
    if (difference === 0) return t('bodyweight.same');
    const change = (difference < 0 ? withMinus(difference) : `+${String(difference)}`).replace('.', weights.mark);
    return t('bodyweight.change', { change, unit: weights.unitLabel });
  };

  const points = entries ? bodyweightLine(entries) : [];
  const end = points[points.length - 1];
  const recent = entries ? [...entries].reverse().slice(0, 5) : [];

  return (
    <Sheet
      open={open}
      title={t('settings.bodyweight')}
      onClose={onClose}
      onBack={() => keepDraft(DRAFT_KEY, value)}
      footer={
        <Button variant="primary" block disabled={!valid} onClick={save}>
          {t('gym.bodyweight.save')}
        </Button>
      }
    >
      <div className="bodyweight" data-entries={entries?.length ?? ''}>
        {state.status === 'failed' ? (
          <LoadFailure title={t('error.load.body')} onRetry={reload} />
        ) : (
          <>
            <div className="bodyweight__head">
              <p className="bodyweight__label">{t('bodyweight.current')}</p>
              <p className="bodyweight__figure">
                {last ? (
                  <>
                    {weights.formatBodyweight(last.kg)}
                    <small> {weights.unitLabel}</small>
                  </>
                ) : (
                  '–'
                )}
              </p>
              <p className="bodyweight__change" data-change role="status">
                {entries === null ? '' : (changeText() ?? t('bodyweight.empty'))}
              </p>
            </div>

            {entries && entries.length > 1 && end ? (
              <div
                className="bodyweight__chart"
                role="img"
                aria-label={t('bodyweight.chart', {
                  count: entries.length,
                  first: weights.formatBodyweight(entries[0]?.kg ?? 0),
                  last: weights.formatBodyweight(last?.kg ?? 0),
                  unit: weights.unitLabel,
                })}
              >
                <svg viewBox={`0 0 ${CHART.width} ${CHART.height}`} preserveAspectRatio="none" aria-hidden="true">
                  <polyline points={points.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ')} />
                </svg>
                {/* The end point is laid over the picture, so it stays round
                    however wide the card is. */}
                <i
                  className="bodyweight__end"
                  style={{ left: `${(end.x / CHART.width) * 100}%`, top: `${(end.y / CHART.height) * 100}%` }}
                />
              </div>
            ) : null}

            {entryDay === today ? null : (
              <p className="bodyweight__day" data-entry-day={entryDay}>
                {t('bodyweight.forDay', { day: formatWeekdayDate(language, entryDay) })}
              </p>
            )}
            <label className="bodyweight__field">
              <span className="visually-hidden">
                {t('gym.bodyweight.label', { unitName: t(`unit.${weights.unit}.name`) })}
              </span>
              <input
                className="field"
                value={value}
                inputMode="decimal"
                autoComplete="off"
                placeholder={last ? weights.formatBodyweight(last.kg) : ''}
                onChange={(event) => {
                  setFailed(false);
                  setValue(event.target.value.replace(/[^0-9.,]/g, ''));
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') save();
                }}
              />
              <span className="bodyweight__unit" aria-hidden="true">
                {weights.unitLabel}
              </span>
            </label>
            {failed ? (
              <p className="bodyweight__failed" role="alert">
                {t('bodyweight.failed')}
              </p>
            ) : null}
            <p className="bodyweight__hint">{t('bodyweight.hint')}</p>

            {recent.length > 0 ? (
              <>
                <h3 className="bodyweight__label bodyweight__label--list">{t('bodyweight.history')}</h3>
                <ul className="bodyweight__list">
                  {recent.map((entry) => (
                    <li key={entry.date} data-day={entry.date}>
                      <span>{entry.date === today ? t('bodyweight.today') : formatShortDate(language, entry.date, today)}</span>
                      <span>
                        {t('bodyweight.entry', { weight: weights.formatBodyweight(entry.kg), unit: weights.unitLabel })}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </>
        )}
      </div>
    </Sheet>
  );
}
