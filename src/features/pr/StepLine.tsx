import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import { diffInDays } from '../../core/dates';
import type { Single } from '../../core/gym/singles';
import { formatShortDate } from '../../i18n/format';
import { useWords } from '../../i18n/v5';
import { climbed, labelled } from './exhibit';
import type { Room } from './room';

/** What a character of a label is wide, about. */
const CHARACTER = 7.4;
/** The ground beneath the first record, in pixels. */
const GROUND = 31;

/**
 * The records over time: a record holds until the next one is higher, so
 * the line is a stair, and its last step runs on to today. The days are to
 * scale. Every step carries its weight and its day where they have room;
 * the rows beneath say them all.
 */
export function StepLine({ curve, room }: { curve: Single[]; room: Room }) {
  const { language } = useWords();
  const box = useRef<HTMLDivElement>(null);
  const [width, measure] = useState(0);
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return undefined;
    const read = () => measure(element.offsetWidth);
    read();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(read);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const first = curve[0]!;
  const best = curve[curve.length - 1]!;
  const days = Math.max(1, diffInDays(first.date, room.today));
  const height = climbed(best.weightGrams, first.weightGrams, best.weightGrams);
  const foot = height + GROUND;
  const steps = curve.map((single) => ({
    single,
    /** Along the line in percent, down from the best in pixels. */
    x: (100 * diffInDays(first.date, single.date)) / days,
    y: height - climbed(single.weightGrams, first.weightGrams, best.weightGrams),
    weight: room.weight(single.weightGrams, room.unitFor(single)),
    day: formatShortDate(language, single.date, room.today),
  }));
  const along = (i: number) => (steps[i] ? (steps[i]!.x / 100) * width : Infinity);
  /** A label is centred on its step; where that would lead past the line's end, it stands flush with it. */
  const placed = (texts: string[], onLine: boolean) => {
    const widths = texts.map((text) => text.length * CHARACTER);
    const centres = widths.map((wide, i) => Math.min(width - wide / 2, Math.max(wide / 2, along(i))));
    // Over the line, a label ends before the next step goes up through it.
    const fits = (i: number) => !onLine || centres[i]! + widths[i]! / 2 < along(i + 1);
    const at = (i: number, top: number) => {
      const half = widths[i]! / 2;
      const end = along(i) < half ? { left: 0 } : along(i) > width - half ? { right: 0 } : null;
      return { style: { top, ...(end ?? { left: centres[i] }) }, 'data-flush': end ? '' : undefined };
    };
    return { at, kept: labelled(centres, widths, fits) };
  };
  const weights = placed(steps.map((step) => step.weight), true);
  const dates = placed(steps.map((step) => step.day), false);
  const stair = steps.map(({ x, y }, i) => `${i ? `H${x}V` : `M${x} `}${y}`).join('');
  return (
    <div
      ref={box}
      className="pr-stair"
      style={{ height }}
      role="img"
      aria-label={steps.map(({ single, day }) => `${day} ${room.said(single.weightGrams, room.unitFor(single))}`).join(', ')}
    >
      <svg viewBox={`0 0 100 ${foot}`} height={foot} preserveAspectRatio="none">
        <path className="pr-stair__body" d={`${stair}H100V${foot}H0Z`} />
        <path className="pr-stair__line" d={`${stair}H100`} />
      </svg>
      {steps.map(({ single, x, y, weight, day }, i) => (
        <Fragment key={single.id}>
          <i style={{ left: `${x}%`, top: y }} />
          {weights.kept.has(i) && <b {...weights.at(i, y)}>{weight}</b>}
          {dates.kept.has(i) && <small {...dates.at(i, foot)}>{day}</small>}
        </Fragment>
      ))}
    </div>
  );
}
