import { useWeights } from '../../app/useWeights';
import { ChevronRightIcon } from '../../components/Icons';
import type { DateKey } from '../../core/dates';
import { diffInDays } from '../../core/dates';
import { formatShortDate } from '../../i18n/format';
import { useI18n, useT } from '../../i18n/I18nProvider';
import { withMinus } from '../../i18n/typography';
import type { BodyweightEntry } from '../../storage/services/bodyweightService';

/** The line's box, in its own units; the picture is stretched to the card's width. */
const CHART = { width: 320, height: 96, inset: 8 };

/** Where each entry stands in the chart: by its day across, by its weight up. */
export function bodyweightLine(entries: readonly { date: DateKey; kg: number }[]): { x: number; y: number }[] {
  const first = entries[0];
  const last = entries[entries.length - 1];
  if (!first || !last) return [];
  const span = Math.max(1, diffInDays(first.date, last.date));
  const { low, high } = ends(entries);
  const range = high - low;
  const usableHeight = CHART.height - 2 * CHART.inset;
  const usableWidth = CHART.width - 2 * CHART.inset;
  return entries.map((entry) => ({
    x: CHART.inset + (diffInDays(first.date, entry.date) / span) * usableWidth,
    // Entries that are all the same weight are a level line through the middle.
    y: range === 0 ? CHART.height / 2 : CHART.inset + (1 - (entry.kg - low) / range) * usableHeight,
  }));
}
const ends = (entries: readonly { kg: number }[]) => {
  const all = entries.map((entry) => entry.kg);
  return { low: Math.min(...all), high: Math.max(...all) };
};

/**
 * What was weighed so far: the last weight and what it is more or less than
 * the one before, a line over every entry, and the latest days. **Line and
 * numbers are neutral**: less weight is not progress by itself.
 */
export function BodyweightHistory({ entries, today, edit }: {
  /** Every entry, oldest first. */
  entries: readonly BodyweightEntry[];
  today: DateKey;
  /** An entry whose day may still be written opens in the field. */
  edit(entry: BodyweightEntry): void;
}) {
  const t = useT();
  const { language } = useI18n();
  const weights = useWeights();
  const last = entries[entries.length - 1];
  const day = (date: DateKey) => (date === today ? t('bodyweight.today') : formatShortDate(language, date, today));
  // Everything that can still be corrected, and never fewer than the last five.
  const recent = [...entries].reverse().filter((entry, i) => entry.open || i < 5);
  return (
    <>
      <section className="card bodyweight__past">
        <div className="bodyweight__head">
          {last && (
            <div>
              <p className="bodyweight__label">{t('bodyweight.current')}</p>
              <p className="bodyweight__figure">
                {weights.formatBodyweight(last.kg)}
                <small> {weights.unitLabel}</small>
              </p>
            </div>
          )}
          <p className="bodyweight__change" data-change role="status">
            {changeText()}
          </p>
        </div>
        {entries.length > 1 && <Chart entries={entries} day={day} />}
      </section>
      {recent.length > 0 && (
        <section className="card bodyweight__days">
          <h3 className="bodyweight__label">{t('bodyweight.history')}</h3>
          <ul className="bodyweight__list">
            {recent.map((entry) => {
              const row = (
                <>
                  <span>{day(entry.date)}</span>
                  <span>{t('bodyweight.entry', { weight: weights.formatBodyweight(entry.kg), unit: weights.unitLabel })}</span>
                </>
              );
              return (
                <li key={entry.id} data-day={entry.date}>
                  {entry.open ? (
                    <button type="button" onClick={() => edit(entry)}>
                      {row}
                      <ChevronRightIcon size={16} />
                    </button>
                  ) : (
                    row
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );

  function changeText(): string {
    const before = entries[entries.length - 2];
    if (!last) return t('bodyweight.empty');
    if (!before) return t('bodyweight.first');
    // The difference of what is shown, so the line never contradicts the two numbers.
    const shown = (kg: number) => Number(weights.formatBodyweight(kg).replace(',', '.'));
    const difference = Math.round((shown(last.kg) - shown(before.kg)) * 100) / 100;
    if (difference === 0) return t('bodyweight.same');
    const change = (difference < 0 ? withMinus(difference) : `+${String(difference)}`).replace('.', weights.mark);
    return t('bodyweight.change', { change, unit: weights.unitLabel });
  }
}

function Chart({ entries, day }: { entries: readonly BodyweightEntry[]; day(date: DateKey): string }) {
  const t = useT();
  const { formatBodyweight, unitLabel } = useWeights();
  const first = entries[0]!;
  const last = entries[entries.length - 1]!;
  const points = bodyweightLine(entries);
  const end = points[points.length - 1]!;
  const { low, high } = ends(entries);
  return (
    <div
      className="bodyweight__chart"
      role="img"
      aria-label={t('bodyweight.chart', {
        count: entries.length,
        first: formatBodyweight(first.kg),
        last: formatBodyweight(last.kg),
        unit: unitLabel,
      })}
    >
      {/* The highest and the lowest weight stand level with where the line reaches them. */}
      <div className="bodyweight__scale">
        {low !== high && <span>{formatBodyweight(high)}</span>}
        <span>{formatBodyweight(low)}</span>
      </div>
      <div className="bodyweight__line">
        <svg viewBox={`0 0 ${CHART.width} ${CHART.height}`} preserveAspectRatio="none" aria-hidden="true">
          <polyline points={points.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ')} />
        </svg>
        {/* The end point is laid over the picture, so it stays round however wide the card is. */}
        <i className="bodyweight__end" style={{ left: `${(end.x / CHART.width) * 100}%`, top: `${(end.y / CHART.height) * 100}%` }} />
      </div>
      <div className="bodyweight__dates">
        <span>{day(first.date)}</span>
        <span>{day(last.date)}</span>
      </div>
    </div>
  );
}
