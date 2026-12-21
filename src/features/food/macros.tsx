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
 * `length` is the part of the ring that is filled at all.
 */
export function MacroArcs({ items, length = 1, r, gap }: { items: Portion[]; length?: number; r: number; gap: number }) {
  const { parts, rest } = macroShares(items);
  const arcs = [...MACROS.map((macro) => ({ macro, share: parts[macro] })), { macro: undefined, share: rest }].filter(
    (arc) => arc.share * length > 0.004,
  );
  const cut = arcs.length > 1 || length < 1 ? gap : 0;
  let start = 0;
  return (
    <>
      {arcs.map(({ macro, share }) => {
        const size = share * length * 100,
          from = start;
        start += size;
        return (
          <circle
            key={macro ?? 'rest'}
            data-macro={macro ?? 'rest'}
            cx="50"
            cy="50"
            r={r}
            pathLength="100"
            strokeDasharray={`${Math.max(0.6, size - (arcs.length > 1 ? cut : 0))} 100`}
            strokeDashoffset={-from}
          />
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
