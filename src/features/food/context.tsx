import { createContext, useContext } from 'react';
import type { Entry, Food, Recipe, Slot } from '../../core/model/v5';
import type { Diary } from '../../storage/services/foodService';
export type Page = {
  kind:
    | 'day'
    | 'goals'
    | 'nutrients'
    | 'macros'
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
  ingredient?: (food: Food, amount: number) => void;
  query?: string;
  macro?: 'fat' | 'protein' | 'carbs';
};
export type Flow = {
  data: Diary;
  page: Page;
  open: (p: Page) => void;
  back: () => void;
  home: () => void;
  backToRecipe: () => void;
  write: (fn: () => Promise<void>, after?: () => void) => void;
  book: (rows: Entry[], previous?: Entry[]) => void;
};
export const Context = createContext<Flow | null>(null);
export function useFlow() {
  return useContext(Context)!;
}
