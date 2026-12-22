import type { DateKey } from '../../core/dates';
import type { ExerciseTrend } from '../../core/gym/trend';
import type { MuscleGroup } from '../../core/model';
import { identityToken } from '../body/tokens';
import { formatDayAndMonth } from '../../i18n/format';
import { useI18n } from '../../i18n/I18nProvider';
import { useToday } from '../../app/useToday';
import { signedPercentText } from '../../i18n/typography';
import { exerciseLine } from './muscleSheet';
import type { ShownTrend } from './muscleState';
import './exerciseLineChart.css';

/**
 * The exercise detail's sessions as a line (contract §6; D175, D187).
 *
 * **At each session, the exercise's trend with that session as the last**
 * (`exerciseLine`) — the comparison its one figure is, session by session,
 * as the line of a group is its figure day by day. It begins on the
 * baseline of its first session, at nought (D170), and it ends on the
 * figure at the head of the detail.
 *
 * - **A small change still looks small** (D160, D163). The scale is the one
 *   the muscle rows share — 8 % reaches the edge (D180) — and never a scale
 *   from the smallest day to the largest, which made a fall of a tenth look
 *   like a collapse. A series that goes beyond 8 % widens the scale in
 *   steps of four, so nothing is cut off and nothing stands at the edge
 *   unless it is there.
 * - A series that only rises is drawn above its zero line and one that only
 *   falls below it; one that does both has the zero line in the middle.
 * - The line is the neutral data ink at 1.5px with round ends. Only the end
 *   point carries a colour: the state of the exercise's one figure by the
 *   one band (`core/gym/state.ts`), the data ink when it holds. The first
 *   and the last date stand beneath.
 * - **No figure stands at the line's end** (D176): it stands at the head,
 *   and the line ends on it.
 * - **An exercise that has said nothing yet draws no chart**: the detail
 *   says in a sentence how many sessions there are and when something will
 *   be said.
 *
 * This chart is a picture of the sessions and computes nothing that is
 * scored.
 */

/** The change, in percent, that reaches the edge of the plot at the least. */
export const LINE_SCALE = 8;

/** What the reach grows by when a change goes beyond it. */
const LINE_STEP = 4;

/**
 * What the line draws, in percent, oldest first: the baseline of the
 * exercise's first session at nought, then its trend at each session that
 * states one (`exerciseLine`). Empty for an exercise without a trend.
 */
export function lineValues(trend: ExerciseTrend | undefined): number[] {
  return exerciseLine(trend).map((point) => point.value);
}

/** How far the plot reaches from its zero line: the shared scale, or the next step above the largest change. */
export function lineReach(values: readonly number[]): number {
  const largest = values.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  return Math.max(LINE_SCALE, Math.ceil(largest / LINE_STEP - 1e-9) * LINE_STEP);
}

/**
 * The plot's range: from zero to the reach on each side the values go to.
 * A series that only rises is drawn above its zero line and one that only
 * falls below it, as the contract's sheet chart is; one that does both has
 * the zero line in the middle.
 */
export function lineRange(values: readonly number[]): { low: number; high: number } {
  const reach = lineReach(values);
  const low = values.some((value) => value < 0) ? -reach : 0;
  const high = values.some((value) => value > 0) || low === 0 ? reach : 0;
  return { low, high };
}

/**
 * Where a change stands in the plot, as a share of its height from the top:
 * 0 is the upper edge, 1 the lower. Linear in the change — twice the change
 * is twice the distance from the zero line.
 */
export function lineY(value: number, range: { low: number; high: number }): number {
  return (range.high - Math.max(range.low, Math.min(range.high, value))) / (range.high - range.low);
}

/**
 * A line of changes on a plot, as every large chart of Gym draws one: the
 * exercise detail's days and the muscle sheet's trend (block 7C).
 *
 * It draws what it is given and decides nothing: the values, the range they
 * stand in — anything beyond it stays at the edge — the state its end point
 * carries and the text that stands beside it. With words for a screen
 * reader it is a picture with a description; without, it is a picture of
 * what stands beside it and is hidden.
 *
 * Two or more values are a line. A single one is a dot where its value is:
 * one observation is a value, not yet a direction (contract §6).
 */
export function LinePlot({
  values,
  range,
  dates,
  endState,
  endText = null,
  label,
  variant,
  muscle,
}: {
  /** Oldest first, in percent. */
  values: readonly number[];
  range: { low: number; high: number };
  /** The first day drawn and, with more than one, the last. */
  dates: readonly DateKey[];
  /** What the end point says: a state's colour, or the text colour for held. */
  endState: ShownTrend;
  /** The figure beside the end point, on its height; `null` draws none. */
  endText?: string | null;
  label?: string;
  /** The sheet's chart is taller than the detail's. */
  variant?: 'sheet';
  /** The group whose colour the line takes (contract §2.4); without one it is neutral. */
  muscle?: MuscleGroup;
}) {
  const { language } = useI18n();
  // A first or last day of another year than the running one carries its year (D247).
  const today = useToday();
  const { low, high } = range;
  const y = (value: number): number => lineY(value, range);
  const x = (index: number): number => (values.length === 1 ? 0.5 : index / (values.length - 1));
  const end = values[values.length - 1] ?? 0;
  const inset = (share: number): string => `calc(3px + (100% - 6px) * ${share.toFixed(4)})`;
  const zero = y(0);
  const first = dates[0];
  const last = dates.length > 1 ? dates[dates.length - 1] : undefined;

  return (
    <div
      className={variant ? `gym-detail__chart exercise-line exercise-line--${variant}` : 'gym-detail__chart exercise-line'}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' as const })}
    >
      <div className="exercise-line__axis">
        {high > 0 ? <span className="exercise-line__label" style={{ top: inset(0) }}>{signedPercentText(high)}</span> : null}
        <span className="exercise-line__label" style={{ top: inset(zero) }}>{signedPercentText(0)}</span>
        {low < 0 ? <span className="exercise-line__label" style={{ top: inset(1) }}>{signedPercentText(low)}</span> : null}
        {/* Sizes the column: the widest label it holds. */}
        <span className="exercise-line__sizer">{signedPercentText(low < 0 ? low : high)}</span>
      </div>
      <div className="gym-detail__plot">
        <div className="exercise-line__plot" style={muscle ? { color: `var(${identityToken(muscle)})` } : undefined}>
          {high > 0 ? <span className="exercise-line__bound" style={{ top: inset(0) }} /> : null}
          {low < 0 ? <span className="exercise-line__bound" style={{ top: inset(1) }} /> : null}
          <span className="exercise-line__zero" style={{ top: inset(zero) }} />
          <svg className="exercise-line__svg" viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
            {values.length > 1 ? (
              <polyline
                className="exercise-line__line"
                points={values.map((value, index) => `${(x(index) * 100).toFixed(2)},${(y(value) * 100).toFixed(2)}`).join(' ')}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            ) : null}
          </svg>
          {values.length > 0 ? (
            <span
              className={`exercise-line__end exercise-line__end--${endState}`}
              style={{ left: inset(x(values.length - 1)), top: inset(y(end)) }}
            />
          ) : null}
        </div>
        {first ? (
          <div className="gym-detail__dates">
            <span>{formatDayAndMonth(language, first, today)}</span>
            {last ? <span>{formatDayAndMonth(language, last, today)}</span> : null}
          </div>
        ) : null}
      </div>
      {/* The figure, beside the end point and clear of the line. */}
      {endText !== null ? (
        <div className="exercise-line__endColumn">
          <span className={`exercise-line__value exercise-line__value--${endState}`} style={{ top: inset(y(end)) }}>
            {endText}
          </span>
          <span className="exercise-line__sizer">{endText}</span>
        </div>
      ) : null}
    </div>
  );
}

/**
 * The exercise detail's chart: at each session the exercise's trend as of
 * it, from the baseline of its first session.
 *
 * **Its end carries no figure** (D176). The exercise has one change — its
 * trend, which stands in the head of the detail and in the muscle sheet
 * (`exerciseChanges`) — and the line's last point is that very change, so a
 * figure beside it would say it twice. Its end point carries the state of
 * that figure, as every end point carries the state it stands for.
 */
export function ExerciseLineChart({
  trend,
  state = null,
  muscle,
}: {
  /** The exercise's trend over all of its sessions. */
  trend: ExerciseTrend | undefined;
  /** The state of the exercise's change; `null` with nothing to compare. */
  state?: ShownTrend | null;
  /** The group the detail was opened from: the line is drawn in its colour. */
  muscle?: MuscleGroup;
}) {
  const line = exerciseLine(trend);
  const values = line.map((point) => point.value);
  const dates = line.length === 0 ? [] : line.length === 1 ? [line[0]!.date] : [line[0]!.date, line[line.length - 1]!.date];
  return (
    <LinePlot
      values={values}
      range={lineRange(values)}
      dates={dates}
      endState={values.length > 1 ? (state ?? 'holding') : 'holding'}
      muscle={muscle}
    />
  );
}
