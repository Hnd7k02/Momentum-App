import { createContext, useContext } from 'react';
import type { Entry, Food, Ingredient, Recipe, Slot } from '../../core/model/v5';
import type { Portion } from '../../core/food/nutrition';
import type { Diary } from '../../storage/services/foodService';
import type { Macro } from './macros';
export type Page = {
  kind:
    | 'day'
    | 'goals'
    | 'nutrients'
    | 'macros'
    | 'week'
    | 'meals'
    | 'slot'
    | 'search'
    | 'favorites'
    | 'scan'
    | 'manual'
    | 'product'
    | 'recipe';
  adaptive?: boolean;
  slot?: Slot;
  food?: Food;
  meal?: Recipe;
  row?: Entry;
  code?: string;
  amount?: number;
  ingredient?: (items: Portion[]) => void;
  /** Ingredients are chosen: what the meal holds by now, for the bar at the foot. */
  basket?: { name: string; items: Ingredient[] };
  /** What the search begins with, and the name of a food of one's own. */
  query?: string;
  macro?: Macro;
  /** How often something was added since this list was opened: the bar with the meal stands. */
  added?: number;
};
export type Flow = {
  data: Diary;
  page: Page;
  open: (p: Page) => void;
  /** Change the page that is open, without a step for Back: another meal, say. */
  change: (p: Partial<Page>) => void;
  back: () => void;
  /** Out of every page something was looked for on, to what it is entered in. */
  done: () => void;
  home: () => void;
  /** Change the page that was opened from this one; `only` closes what lies above it. */
  above: (p: Partial<Page>, only?: boolean) => void;
  /** A second tap while the first is still being stored is dropped, unless it says that it waits. */
  write: (fn: () => Promise<void>, after?: () => void, waits?: boolean) => void;
  /**
   * Store entries and return to the list they were chosen from: the search,
   * the favourites, a meal, the day. Always with «Rückgängig».
   */
  book: (rows: Entry[], previous?: Entry[], message?: string) => void;
};
export const Context = createContext<Flow | null>(null);
export function useFlow() {
  return useContext(Context)!;
}
