import type { DateKey } from '../dates';
import type { WeightUnit } from '../gym/weight';
// Keep values from entries and external products within the backup format.
export const MAX_FOOD_AMOUNT = 10_000_000;
export const units = {
  kcal: 'kcal',
  protein: 'g',
  carbs: 'g',
  fat: 'g',
  sugar: 'g',
  starch: 'g',
  fibre: 'g',
  sat: 'g',
  mono: 'g',
  poly: 'g',
  a: 'µg',
  b6: 'mg',
  b12: 'µg',
  c: 'mg',
  d: 'µg',
  e: 'mg',
  folate: 'µg',
  magnesium: 'mg',
  calcium: 'mg',
  iron: 'mg',
  zinc: 'mg',
  potassium: 'mg',
  iodine: 'µg',
  selenium: 'µg',
} as const;
export type Nutrient = keyof typeof units;
/** Missing keys are unknown. Zero is a measurement. */
export type Values = Partial<Record<Nutrient, number>>;
export type Goals = {
  id: DateKey;
  targets: Partial<Record<'protein' | 'carbs' | 'fat' | 'kcal', number>>;
  profile?: 'm' | 'f';
};
export const slots = ['breakfast', 'lunch', 'dinner', 'snacks'] as const;
export type Slot = (typeof slots)[number];
export interface Product {
  id: string;
  name: string;
  brand?: string;
  code?: string;
  source: 'BLV' | 'OFF' | 'own';
  version: string;
  unit: 'g' | 'ml' | 'portion';
  base: number;
  portion?: number;
  packageAmount?: number;
  values: Values;
}
export interface Ingredient {
  food: Product;
  amount: number;
}
export interface Recipe {
  id: string;
  name: string;
  source: 'meal';
  version: string;
  ingredients: Ingredient[];
  yield: number;
  unit: 'portion';
}
export type Food = Product | Recipe;
export interface SavedFood {
  id: string;
  food: Food;
  favorite: boolean;
  last?: number;
  used?: string;
}
export interface Entry {
  id: string;
  date: DateKey;
  slot: Slot;
  food: Food;
  amount: number;
  createdAt: string;
}
export interface Attempt {
  id: string;
  date: DateKey;
  exerciseId: string;
  weightGrams: number;
  /** The unit it was typed in, as a set's (K7). An attempt from before it was asked has none. */
  weightUnit?: WeightUnit;
  success: boolean;
  createdAt: string;
}
export interface V5Data {
  foods: SavedFood[];
  foodEntries: Entry[];
  foodGoals: Goals[];
  prAttempts: Attempt[];
  prPin: { id: 'pin'; exerciseId: string }[];
}
export const emptyV5 = (): V5Data => ({ foods: [], foodEntries: [], foodGoals: [], prAttempts: [], prPin: [] });
