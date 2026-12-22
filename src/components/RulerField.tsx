import { memo, useEffect, useLayoutEffect, useRef } from 'react';
import type { DecimalMark } from '../core/gym/weight';
import { useI18n, useT } from '../i18n/I18nProvider';
import { decimalMark } from '../i18n/typography';
import { MinusIcon, PlusIcon } from './Icons';
import { NumberField } from './NumberField';
import './ruler.css';

/** CSS pixels between two steps of the ruler (`ruler.css` draws them). */
const TICK = 9;
/** So long without a scroll event, and the ruler has come to rest. */
const REST_MS = 160;

export interface StepFieldProps {
  /** The name of the field, with its unit in words. */
  label: string;
  unit: string;
  /** What is chosen; `null` while nothing is. A typed number may lie outside the ends. */
  value: number | null;
  onChange(value: number | null): void;
  min: number;
  max: number;
  step: number;
  /** Where − and + begin, and the ruler rests, while nothing is chosen. */
  rest: number;
  /** The resting number stands grey in the figure, as last time's; otherwise a dash does. */
  ghost?: boolean;
  /** Another way to write the number than with the decimals of its step. */
  write?(value: number): string;
  invalid?: boolean;
  describedBy?: string | undefined;
}

const steps = (min: number, max: number, step: number) => Math.max(0, Math.round((max - min) / step));
const valueAt = (index: number, min: number, step: number) => Number((min + index * step).toFixed(3));

/** A number set with a thumb: large, between − and +, and a tap into it types it. Nothing is chosen by itself. */
export function StepField({ label, unit, value, onChange, min, max, step, rest, ghost = false, write, invalid = false, describedBy }: StepFieldProps) {
  const t = useT();
  const mark = decimalMark(useI18n().language);
  const text = (number: number) => {
    if (write) return write(number);
    const places = Math.min(2, (String(number).split('.')[1] ?? '').length);
    return number.toFixed(Math.max(step < 1 ? 1 : 0, places)).replace('.', mark);
  };
  const nudge = (by: 1 | -1) => {
    const from = value ?? (ghost ? rest : null);
    if (from === null) return onChange(rest);
    // To the next step: a number typed between two of them lands on one.
    const at = (from - min) / step;
    const next = by < 0 ? Math.ceil(at - 1e-6) - 1 : Math.floor(at + 1e-6) + 1;
    onChange(valueAt(Math.min(steps(min, max, step), Math.max(0, next)), min, step));
  };
  return (
    <div className="step-field" data-empty={value === null ? '' : undefined}>
      <button type="button" aria-label={t('stepField.less', { label })} onClick={() => nudge(-1)}>
        <MinusIcon size={22} />
      </button>
      <label className="step-field__figure">
        <NumberField
          label={label}
          value={value}
          onChange={onChange}
          write={text}
          rest={ghost ? text(rest) : '–'}
          decimal={step < 1}
          digits={7}
          invalid={invalid}
          describedBy={describedBy}
          onKey={(event) => {
            if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
            event.preventDefault();
            nudge(event.key === 'ArrowUp' ? 1 : -1);
          }}
        />
        <span className="step-field__unit" aria-hidden="true">
          {unit}
        </span>
      </label>
      <button type="button" aria-label={t('stepField.more', { label })} onClick={() => nudge(1)}>
        <PlusIcon size={22} />
      </button>
    </div>
  );
}

/**
 * The same number with a ruler under it, for a finger: the quick way to a
 * weight or a height. The ruler is the browser's own scroller, so it runs on
 * and comes to rest as everything on the phone does — and it ends where the
 * number has to end.
 *
 * Who writes is always clear. While a finger or its momentum moves the ruler
 * the number follows, and nothing moves the ruler; a number that is typed or
 * stepped moves the ruler, and that writes nothing back.
 */
export function RulerField({ major, ...field }: StepFieldProps & { /** Steps between two numbers on the ruler. */ major: number }) {
  const { value, onChange, min, max, step, rest } = field;
  const mark = decimalMark(useI18n().language);
  const port = useRef<HTMLDivElement>(null);
  /** On the ruler now; the ruler moves by hand; and the number follows it. */
  const finger = useRef(false);
  const moving = useRef(false);
  const follows = useRef(false);
  const timer = useRef(0);
  const last = steps(min, max, step);
  const bound = (index: number) => Math.min(last, Math.max(0, Math.round(index)));
  const index = bound(((value ?? rest) - min) / step);

  // At once, not in a slide: a transform on the way would move the lines the scroller snaps to.
  const place = useRef(() => {});
  place.current = () => {
    if (port.current && !moving.current) port.current.scrollLeft = index * TICK;
  };
  useLayoutEffect(() => place.current(), [index, last]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const take = () => {
    moving.current = follows.current = true;
  };
  const settle = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (finger.current) return;
      moving.current = follows.current = false;
      place.current();
    }, REST_MS);
  };
  const lift = () => {
    finger.current = false;
    settle();
  };
  return (
    <div className="ruler-field">
      <StepField
        {...field}
        onChange={(next) => {
          follows.current = false;
          onChange(next);
        }}
      />
      <div className="ruler" aria-hidden="true">
        <div
          className="ruler__port"
          ref={port}
          tabIndex={-1}
          onTouchStart={() => {
            finger.current = true;
            take();
          }}
          onTouchEnd={lift}
          onTouchCancel={lift}
          onWheel={() => {
            take();
            settle();
          }}
          onScroll={(event) => {
            if (!moving.current) return;
            settle();
            const next = valueAt(bound(event.currentTarget.scrollLeft / TICK), min, step);
            if (follows.current && next !== value) onChange(next);
          }}
          onClick={(event) => {
            // A tap on a line chooses it.
            const box = event.currentTarget.getBoundingClientRect();
            const off = event.clientX - box.left - box.width / 2;
            moving.current = follows.current = false;
            onChange(valueAt(bound((event.currentTarget.scrollLeft + off) / TICK), min, step));
          }}
        >
          <Scale min={min} step={step} last={last} major={major} mark={mark} />
        </div>
      </div>
    </div>
  );
}

/** The lines and the numbers, drawn once: a ruler moves, it does not change. */
const Scale = memo(function Scale({ min, step, last, major, mark }: {
  min: number;
  step: number;
  last: number;
  major: number;
  mark: DecimalMark;
}) {
  return (
    <div className="ruler__scale">
      {Array.from({ length: last + 1 }, (_, i) => {
        const value = valueAt(i, min, step);
        // Counted from nought, so the numbers stand at 67 and at 68 wherever the ruler begins.
        const at = Math.round(value / step);
        const long = at % major === 0;
        return (
          <i key={i} data-long={long ? '' : undefined} data-half={!long && at % (major / 2) === 0 ? '' : undefined}>
            {long && <b>{String(value).replace('.', mark)}</b>}
          </i>
        );
      })}
    </div>
  );
});
