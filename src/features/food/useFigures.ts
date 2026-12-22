import { sum, type Portion } from '../../core/food/nutrition';
import type { Nutrient } from '../../core/model/v5';
import { useWords } from '../../i18n/v5';

/** How the amounts of Food are printed, in one place. */
export function useFigures() {
  const { n } = useWords();
  /**
   * As far as a kitchen scale knows it: whole from ten on, one decimal below.
   * A trace is said as one, never as a nought.
   */
  const fine = (value: number) => (value > 0 && value < 0.05 ? '< ' + n(0.1) : n(value, value < 9.95 ? 1 : 0));
  /** «531», «≥ 531» where a food says nothing about it, «–» where none does. */
  const total = (items: Portion[], key: Nutrient, print = (value: number) => n(value, 0)) => {
    const { value, known, partial } = sum(items, key);
    return known || !items.length ? (partial ? '≥ ' : '') + print(value) : '–';
  };
  return { fine, total };
}
