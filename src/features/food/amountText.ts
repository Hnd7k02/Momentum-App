import { countedIn, countText, decilitres, isItself, measureText, measureWord, type Measure } from '../../core/food/measures';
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

/** An amount in words: «120 g», «1½ Portionen», «2 dl» of milk and not its 206 g. */
export function useAmountText() {
  const { w, n, language } = useWords();
  /** The unit alone, as it stands after a number. */
  const unit = (food: Unit, amount: number) =>
    food.unit === 'portion' ? measureWord(portion, amount, language) : food.unit;
  const text = (food: Unit, amount: number) =>
    (food.unit === 'portion' ? countText(amount, n(amount, 2)) : n(amount, 2)) + '\u00a0' + unit(food, amount);
  const weighed = (food: Food, amount: number) => {
    const dl = decilitres(food, amount);
    return dl ? `${countText(dl, n(dl, 1))}\u00a0dl` : text(food, amount);
  };
  /** «2 Eier», «1 Glas»: the measure an amount is so many of. A portion of rice says nothing its grams do not. */
  const counted = (food: Food, amount: number): { measure: Measure; said: string } | null => {
    const measure = food.unit === 'portion' ? null : countedIn(food, amount);
    if (!measure || measure.name === 'Portion' || measure.name === 'dl') return null;
    const count = amount / measure.grams;
    // Nobody pours one and a half glasses, but 3 dl, and 70 g of oats were weighed: they are no 7 spoons.
    if (measure.name === 'Glas' && count % 1 && decilitres(food, amount)) return null;
    if (count > (measure.name === 'EL' || measure.name === 'TL' ? 4 : 9)) return null;
    return { measure, said: measureText(measure, count, language, n(count, 2)) };
  };
  return {
    unit,
    text,
    weighed,
    /** In a list: «2 Eier · 110 g», «1 Glas · 2 dl», «180 g». */
    full: (food: Food, amount: number) =>
      [counted(food, amount)?.said, weighed(food, amount)].filter(Boolean).join(' · '),
    /**
     * What a message says of a food that was just entered: «Reis · 180 g zum
     * Mittagessen», «Bier · 3 dl zum Abendessen», «2 Eier zum Frühstück».
     */
    entered(food: Food, amount: number, where: Parameters<typeof w>[0]) {
      const pieces = counted(food, amount);
      if (pieces && isItself(pieces.measure)) return `${pieces.said} ${w(where)}`;
      const said = decilitres(food, amount) ? null : pieces?.said;
      return `${labelOf(food).title} · ${said ?? weighed(food, amount)} ${w(where)}`;
    },
    /** An amount nobody typed, but worked out: whole grams from ten on, one decimal below. */
    about: (food: Unit, amount: number) =>
      food.unit === 'portion' ? text(food, amount) : n(amount, amount < 9.95 ? 1 : 0) + '\u00a0' + food.unit,
  };
}
