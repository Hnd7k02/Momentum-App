import { macroShares } from '../../core/food/macros';
import { sum, type Portion } from '../../core/food/nutrition';
import { useWords } from '../../i18n/v5';
import { MACROS, MacroArcs, MacroDot } from './macros';
import './product.css';

/**
 * What an amount holds: the calories in a ring that says what they are made
 * of, and the three macros beside it. A value nobody knows is a dash, and a
 * sum with a gap says «at least».
 */
export function Facts({ items }: { items: Portion[] }) {
  const { w, n } = useWords();
  const { known } = macroShares(items);
  const text = (key: 'kcal' | (typeof MACROS)[number]) => {
    const total = sum(items, key);
    if (!total.known) return null;
    const digits = key !== 'kcal' && total.value < 9.95 ? 1 : 0;
    return (total.partial ? '≥\u00a0' : '') + n(total.value, digits);
  };
  return (
    <div className="facts">
      <p className="facts__ring">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="45" />
          {known && <MacroArcs items={items} r={45} gap={3} />}
        </svg>
        <b>{text('kcal') ?? '–'}</b>
        <span>kcal</span>
      </p>
      <dl>
        {MACROS.map((macro) => (
          <div key={macro}>
            <dt>
              <MacroDot macro={macro} />
              {w(macro)}
            </dt>
            <dd>
              {text(macro) ?? '–'}
              {text(macro) && <small>{'\u00a0'}g</small>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
