import { useRef } from 'react';
import { ENERGY } from '../../core/food/macros';
import { percents } from '../../core/food/profile';
import { useWords } from '../../i18n/v5';
import { MACROS, MacroSplit, type Macro } from './macros';

type Grams = Record<Macro, number>;

/** Share only the energy left after the third value. When carbohydrates
 * are fixed, the movable boundary is between carbohydrates and fat. */
function boundaries(grams: Grams, fixed: Macro[], kcal: number) {
  if (!(kcal > 0) || MACROS.some(m => grams[m] <= 0)) return [];
  const available = MACROS.filter(m => !fixed.includes(m));
  const parts = percents(grams);
  return available.slice(1).flatMap((right, i) => {
    const left = available[i]!;
    const other = MACROS.find(m => m !== left && m !== right)!;
    const budget = kcal - grams[other] * ENERGY[other];
    if (budget < ENERGY[left] + ENERGY[right]) return [];
    const offset = right === 'fat' ? kcal - budget : 0;
    const percent = right === 'fat' ? 100 - parts.fat : parts.protein;
    const distribute = (energy: number) => {
      const max = Math.floor((budget - ENERGY[right]) / ENERGY[left]);
      const value = Math.min(max, Math.max(1, Math.round(energy / ENERGY[left])));
      return { ...grams, [left]: value, [right]: Math.round((budget - value * ENERGY[left]) / ENERGY[right]) };
    };
    return [{ left, right, offset, percent, distribute }];
  });
}

export function GoalSplit({ grams, kcal, fixed, change }: {
  grams: Grams;
  kcal: number;
  fixed: Macro[];
  change(grams: Grams): void;
}) {
  const { w, n } = useWords();
  const drag = useRef<{ start: number; index?: number } | null>(null);
  const handles = boundaries(grams, fixed, kcal);
  return (
    <>
      <div className="goal-drag">
        <MacroSplit grams={grams} />
        {handles.map(({ left, right, percent, distribute }, i) => (
          <button
            type="button"
            key={left}
            role="slider"
            aria-label={w(left) + ' / ' + w(right)}
            aria-valuenow={percent}
            aria-valuetext={n(grams[left]) + ' g / ' + n(grams[right]) + ' g'}
            style={{ left: percent + '%' }}
            onPointerDown={e => {
              if (!e.isPrimary || e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { start: e.clientX };
            }}
            onLostPointerCapture={() => { drag.current = null; }}
            onPointerMove={e => {
              const finger = drag.current;
              if (!finger || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const box = e.currentTarget.parentElement!.getBoundingClientRect();
              if (finger.index === undefined) {
                const dx = e.clientX - finger.start;
                if (Math.abs(dx) < 2) return;
                // The two 44px targets can overlap. Keep the chosen handle for
                // the entire drag, even if the two dots pass under one finger.
                if (handles.length === 2) {
                  const [a, b] = handles.map(h => box.left + h.percent * box.width / 100);
                  finger.index = b! - a! < 12 ? (dx < 0 ? 0 : 1) : (finger.start < (a! + b!) / 2 ? 0 : 1);
                } else finger.index = i;
              }
              const selected = handles[finger.index];
              if (selected) change(selected.distribute((e.clientX - box.left) * kcal / box.width - selected.offset));
            }}
            onKeyDown={e => {
              if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
              e.preventDefault();
              const step = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1;
              change(distribute((grams[left] + step) * ENERGY[left]));
            }}
          />
        ))}
      </div>
      {fixed.length && kcal && MACROS.every(m => grams[m] > 0)
        ? <p>{w('goalPinned')}</p>
        : handles.length > 0 && <p>{w('goalDrag')}</p>}
    </>
  );
}
