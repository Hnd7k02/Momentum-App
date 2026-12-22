import { Fragment } from 'react';
import type { Portion } from '../../core/food/nutrition';
import type { Nutrient } from '../../core/model/v5';
import { macroShares } from '../../core/food/macros';
import './macros.css';

/** The one order the three stand in everywhere, each in its own colour (`macros.css`). */
export const MACROS = ['protein', 'carbs', 'fat'] as const satisfies readonly Nutrient[];
export type Macro = (typeof MACROS)[number];

/** A bar towards a goal, in the colour of its macro where it is one. */
export function Meter({ value, macro }: { value: number; macro?: Macro }) {
  return (
    <span className="food-meter" data-macro={macro}>
      <i style={{ width: Math.min(100, value * 100) + '%' }} />
    </span>
  );
}

/** The dot before the name of a macro. Never alone: the name stands beside it. */
export function MacroDot({ macro }: { macro: Macro }) {
  return <i className="macro-dot" data-macro={macro} aria-hidden="true" />;
}

/**
 * Arcs of a ring, split by the energy each macro brings. What the three do
 * not explain (a missing value, alcohol) stays in the text's own colour.
 * `length` is the part of the ring that is filled at all. An arc that does
 * not close can end round: `cap` is half its stroke, and like `gap` it is
 * counted in hundredths of the ring.
 */
export function MacroArcs({
  items,
  length = 1,
  r,
  gap,
  cap = 0,
}: {
  items: Portion[];
  length?: number;
  r: number;
  gap: number;
  cap?: number;
}) {
  const { parts, rest } = macroShares(items);
  const arcs = [...MACROS.map((macro) => ({ macro, share: parts[macro] })), { macro: undefined, share: rest }].filter(
    (arc) => arc.share * length > 0.004,
  );
  const cut = arcs.length > 1 ? gap / 2 : 0,
    end = length < 1 ? cap : cut;
  const arc = (macro: Macro | undefined, from: number, size: number, round = false) => (
    <circle
      data-macro={macro ?? 'rest'}
      cx="50"
      cy="50"
      r={r}
      pathLength="100"
      strokeLinecap={round ? 'round' : undefined}
      strokeDasharray={`${size} 100`}
      strokeDashoffset={-from}
    />
  );
  let start = 0;
  return (
    <>
      {arcs.map(({ macro, share }, i) => {
        const first = i === 0,
          last = i === arcs.length - 1,
          from = start + (first ? end : cut);
        start += share * length * 100;
        const size = Math.max(0.6, start - (last ? end : cut) - from);
        return (
          <Fragment key={macro ?? 'rest'}>
            {arc(macro, from, size)}
            {end !== cut && first && arc(macro, from, 0.01, true)}
            {end !== cut && last && arc(macro, from + size, 0.01, true)}
          </Fragment>
        );
      })}
    </>
  );
}

/** A small ring that says what a food is made of; plain where that is not known. */
export function MacroRing({ items, size = 32 }: { items: Portion[]; size?: number }) {
  const { known } = macroShares(items);
  return (
    <svg className="macro-ring" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="40" />
      {known && <MacroArcs items={items} r={40} gap={4} />}
    </svg>
  );
}

/** One bar split by the energy of the three macros, in grams. */
export function MacroSplit({ grams }: { grams: Partial<Record<Macro, number>> }) {
  const energy = { protein: 4 * (grams.protein ?? 0), carbs: 4 * (grams.carbs ?? 0), fat: 9 * (grams.fat ?? 0) };
  return (
    <span className="macro-split" aria-hidden="true">
      {MACROS.map((macro) => energy[macro] > 0 && <i key={macro} data-macro={macro} style={{ flexGrow: energy[macro] }} />)}
    </span>
  );
}
