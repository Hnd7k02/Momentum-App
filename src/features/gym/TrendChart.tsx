import { useId } from 'react';
import type { DateKey } from '../../core/dates';
import type { MuscleGroup } from '../../core/model';
import { formatDayShort, formatMonthShort } from '../../i18n/format';
import { useI18n } from '../../i18n/I18nProvider';
import { signedPercentText } from '../../i18n/typography';
import { identityToken } from '../body/tokens';
import type { MuscleTrendPoint } from './muscleAnalytics';
import type { ShownTrend } from './muscleState';
import { chartPath, chartPoints, chartRange, chartTicks, chartY, endValueBelow } from './trendChart';
import './trendChart.css';

/**
 * The chart of the muscle detail (block 2b, contract §6, `final-muskel`):
 * the group's line in its own colour, 2.8px, over a wash of the same colour
 * that runs from 24 % to nothing; a dashed line at the top of the scale
 * with its label, a fine zero line with «0 %», the months beneath; the end
 * point with a ring, and the end value beside it in the state's ink.
 *
 * **The line is the muscle's, the end is the state's.** The colour of the
 * line says which muscle this is and rates nothing; the end point and the
 * value beside it say how it is going — green, amber, or the text colour
 * for a group that holds (contract §2.3). The line ends on the figure at
 * the head of the sheet: its last point is the group's value today.
 *
 * It draws what it is given and decides nothing (`trendChart.ts` has the
 * geometry). With words for a screen reader it is a picture with a
 * description.
 */
export function TrendChart({
  line,
  from,
  to,
  muscle,
  endState,
  endText,
  label,
}: {
  /** The observations, oldest first — from the baseline of the first day, or from the point before the range. */
  line: readonly MuscleTrendPoint[];
  /** The range the chart shows, both ends included. */
  from: DateKey;
  to: DateKey;
  muscle: MuscleGroup;
  /** What the end point says. */
  endState: ShownTrend;
  /** The figure beside the end point. */
  endText: string;
  label: string;
}) {
  const { language } = useI18n();
  const gradient = `trend-fill-${useId().replace(/:/g, '')}`;
  const range = chartRange(line.map((point) => point.value));
  const points = chartPoints(line, from, to, range);
  const first = points[0];
  const end = points[points.length - 1];
  const zero = chartY(0, range);
  const path = chartPath(points);
  const ticks = chartTicks(from, to);
  const share = (value: number): string => `${(value * 100).toFixed(2)}%`;
  // The value stands beside its point, away from the zero line unless the
  // line comes from there (`endValueBelow`), and inside the plot at either edge.
  const valueSide = end && end.x > 0.82 ? 'left' : end && end.x < 0.18 ? 'right' : 'middle';
  const valueBelow = endValueBelow(points);

  return (
    <div className="trend-chart" role="img" aria-label={label} style={{ color: `var(${identityToken(muscle)})` }}>
      <div className="trend-chart__axis" aria-hidden="true">
        {range.high > 0 ? <span style={{ top: share(0) }}>{signedPercentText(range.high)}</span> : null}
        <span style={{ top: share(zero) }}>{signedPercentText(0)}</span>
        {range.low < 0 ? <span style={{ top: share(1) }}>{signedPercentText(range.low)}</span> : null}
        {/* Sizes the column: the widest label it holds. */}
        <i>{signedPercentText(range.low < 0 ? range.low : range.high)}</i>
      </div>
      <div className="trend-chart__column" aria-hidden="true">
        <div className="trend-chart__plot">
          {range.high > 0 ? <span className="trend-chart__bound" style={{ top: share(0) }} /> : null}
          {range.low < 0 ? <span className="trend-chart__bound" style={{ top: share(1) }} /> : null}
          <span className="trend-chart__zero" style={{ top: share(zero) }} />
          {first && end && points.length > 1 ? (
            <svg className="trend-chart__svg" viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
              <defs>
                {/* From the line to the zero line: strongest where the line ends up, nothing at nought. */}
                <linearGradient id={gradient} x1="0" x2="0" y1={end.value < 0 ? '1' : '0'} y2={end.value < 0 ? '0' : '1'}>
                  <stop offset="0" stopColor="currentColor" style={{ stopOpacity: 'var(--chart-fill)' }} />
                  <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                className="trend-chart__fill"
                d={`${path} L${(end.x * 100).toFixed(2)} ${(zero * 100).toFixed(2)} L${(first.x * 100).toFixed(2)} ${(zero * 100).toFixed(2)} Z`}
                fill={`url(#${gradient})`}
              />
              <path className="trend-chart__line" d={path} vectorEffect="non-scaling-stroke" />
            </svg>
          ) : null}
          {end ? (
            <>
              <span className={`trend-chart__end trend-chart__end--${endState}`} style={{ left: share(end.x), top: share(end.y) }} />
              <span
                className={`trend-chart__value trend-chart__value--${endState} trend-chart__value--${valueSide}${valueBelow ? ' trend-chart__value--below' : ''}`}
                style={{ left: share(end.x), top: share(end.y) }}
              >
                {endText}
              </span>
            </>
          ) : null}
        </div>
        <div className="trend-chart__ticks">
          {ticks.map((tick) => (
            <span key={tick.date} style={{ left: share(tick.x) }}>
              {tick.kind === 'month' ? formatMonthShort(language, tick.date) : formatDayShort(language, tick.date)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
