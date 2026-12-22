import { countText, measureWord, type Measure } from '../../core/food/measures';
import { labelOf } from '../../core/food/names';
import type { Food } from '../../core/model/v5';
import { useWords } from '../../i18n/v5';

type Unit = Pick<Food, 'unit'>;
const portion: Measure = { name: 'Portion', grams: 1 };

/** A meal of the day as a button and a message name it: «Zum Frühstück», «… zum Frühstück». */
export const slotWords = {
  breakfast: { short: 'breakfast', to: 'toBreakfast', said: 'forBreakfast' },
  lunch: { short: 'noon', to: 'toLunch', said: 'forLunch' },
  dinner: { short: 'evening', to: 'toDinner', said: 'forDinner' },
  snacks: { short: 'snacks', to: 'toSnacks', said: 'forSnacks' },
} as const;

/** An amount in the food's own unit, in words: «120 g», «1½ Portionen». */
export function useAmountText() {
  const { w, n, language } = useWords();
  /** The unit alone, as it stands after a number. */
  const unit = (food: Unit, amount: number) =>
    food.unit === 'portion' ? measureWord(portion, amount, language) : food.unit;
  const text = (food: Unit, amount: number) =>
    (food.unit === 'portion' ? countText(amount, n(amount, 2)) : n(amount, 2)) + '\u00a0' + unit(food, amount);
  return {
    unit,
    text,
    /** What a message says of a food that was just entered: «Reis · 180 g zum Mittagessen». */
    entered: (food: Food, amount: number, where: Parameters<typeof w>[0]) =>
      `${labelOf(food).title} · ${text(food, amount)} ${w(where)}`,
    /** An amount nobody typed, but worked out: whole grams from ten on, one decimal below. */
    about: (food: Unit, amount: number) =>
      food.unit === 'portion' ? text(food, amount) : n(amount, amount < 9.95 ? 1 : 0) + '\u00a0' + food.unit,
  };
}
