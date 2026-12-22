import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import { diffInDays } from '../../core/dates';
import type { Single } from '../../core/gym/singles';
import { formatShortDate } from '../../i18n/format';
import { useWords } from '../../i18n/v5';
import { labelled } from './exhibit';
import type { Room } from './room';

/** What a character of a label is wide, about. */
const CHARACTER = 7.4;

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
  const steps = curve.map((single) => ({
    single,
    x: (100 * diffInDays(first.date, single.date)) / days,
    y: 100 - (100 * (single.weightGrams - first.weightGrams)) / (best.weightGrams - first.weightGrams),
    weight: room.weight(single.weightGrams, room.unitFor(single)),
    day: formatShortDate(language, single.date, room.today),
  }));
  /** A label is centred on its step and stays inside at both ends. */
  const placed = (texts: string[]) => {
    const widths = texts.map((text) => text.length * CHARACTER);
    const centres = steps.map(({ x }, i) => Math.min(width - widths[i]! / 2, Math.max(widths[i]! / 2, (x / 100) * width)));
    return { centres, kept: labelled(centres, widths) };
  };
  const weights = placed(steps.map((step) => step.weight));
  const dates = placed(steps.map((step) => step.day));
  const stair = steps.map(({ x, y }, i) => `${i ? `H${x}V` : `M${x} `}${y}`).join('');
  return (
    <div
      ref={box}
      className="pr-stair"
      role="img"
      aria-label={steps.map(({ single, day }) => `${day} ${room.said(single.weightGrams, room.unitFor(single))}`).join(', ')}
    >
      <svg viewBox="0 0 100 130" preserveAspectRatio="none">
        <path className="pr-stair__body" d={`${stair}H100V130H0Z`} />
        <path className="pr-stair__line" d={`${stair}H100`} />
      </svg>
      {steps.map(({ single, x, y, weight, day }, i) => (
        <Fragment key={single.id}>
          <i style={{ left: `${x}%`, top: `${y}%` }} />
          {weights.kept.has(i) && <b style={{ left: weights.centres[i], top: `${y}%` }}>{weight}</b>}
          {dates.kept.has(i) && <small style={{ left: dates.centres[i] }}>{day}</small>}
        </Fragment>
      ))}
    </div>
  );
}
