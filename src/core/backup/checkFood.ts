import { addDays, weekdayIndex, type DateKey } from '../dates';
import { local } from '../food/catalogue';
import type { Entry, Food, Goals, Product, Recipe, SavedFood, Slot } from '../model/v5';

/**
 * Two weeks of Food for the check data: what someone who trains might have
 * written down, up to this afternoon — so that a preview shows a day with
 * meals, a week behind it, favourites, a meal of one's own, and a dinner
 * that is still open.
 *
 * Stored facts and nothing derived, like the profile beside it. Every food
 * is the catalogue's own (`blv-…`), but for one product written down by hand;
 * no figure here is made up for a real brand. The same `today` gives the same
 * rows.
 */
type Line = readonly [food: string, amount: number];

const OWN: Product = {
  id: 'check_food_protein',
  name: 'Proteinpulver Vanille',
  source: 'own',
  version: '1',
  unit: 'g',
  base: 100,
  portion: 30,
  values: { kcal: 380, protein: 78, carbs: 8, fat: 5 },
};

const BREAKFAST: readonly (readonly Line[])[] = [
  [['198', 70], ['1194', 200], ['381', 120], ['273', 25], ['994', 150]],
  [['1268', 100], ['505', 100], ['348', 110], ['1070', 110], ['994', 150]],
  [['820', 90], ['472', 20], ['1070', 110], ['389', 125], ['994', 150]],
];
const LUNCH: readonly (readonly Line[])[] = [
  [['13276', 180], ['1065', 270], ['1005', 150], ['591', 10]],
  [['1064', 300], ['13297', 150], ['348', 110], ['591', 10]],
  [['13354', 150], ['14258', 270], ['1654', 150], ['591', 10]],
];
const DINNER: readonly (readonly Line[])[] = [
  [['13258', 180], ['14258', 270], ['1005', 150], ['591', 10]],
  [['1070', 165], ['1268', 150], ['555', 30], ['348', 110]],
  [['1064', 300], ['13276', 150], ['1654', 150], ['591', 10]],
];
const SNACKS: readonly (readonly Line[])[] = [
  [['bowl', 1], ['378', 150]],
  [[OWN.id, 30], ['381', 120]],
  [['58', 180], ['273', 25], ['378', 150]],
];

export interface CheckFood {
  foods: SavedFood[];
  foodEntries: Entry[];
  foodGoals: Goals[];
}

export function checkFood(today: DateKey): CheckFood {
  const catalogue = new Map(local('', 'de').map((food) => [food.id, food]));
  const product = (id: string): Product => {
    const food = id === OWN.id ? OWN : catalogue.get(`blv-${id}`);
    if (!food) throw new Error(`The check data names a food the catalogue does not have: ${id}`);
    return food;
  };
  const bowl: Recipe = {
    id: 'check_food_bowl',
    name: 'Quark-Bowl mit Beeren',
    source: 'meal',
    version: '1',
    unit: 'portion',
    yield: 1,
    ingredients: [
      { food: product('71'), amount: 250 },
      { food: product('389'), amount: 125 },
      { food: product('198'), amount: 40 },
    ],
  };
  const food = (id: string): Food => (id === 'bowl' ? bowl : product(id));

  const foodEntries: Entry[] = [];
  const add = (date: DateKey, slot: Slot, time: string, lines: readonly Line[]) =>
    lines.forEach(([id, amount], at) => {
      foodEntries.push({
        id: `check_entry_${date}_${slot}_${at}`,
        date,
        slot,
        food: food(id),
        amount,
        createdAt: `${date}T${time}:0${at}.000Z`,
      });
    });
  for (let back = 14; back >= 0; back -= 1) {
    const date = addDays(today, -back);
    const turn = (list: readonly (readonly Line[])[], step: number) => list[(back + step) % list.length]!;
    // A weekend starts with a plait; one evening was never written down.
    const weekend = weekdayIndex(date) >= 5;
    add(date, 'breakfast', '06:40', weekend ? BREAKFAST[2]! : BREAKFAST[back % 2]!);
    add(date, 'lunch', '11:20', turn(LUNCH, 0));
    if (back % 4 !== 3) add(date, 'snacks', '14:50', turn(SNACKS, 0));
    if (back !== 0 && back !== 5) add(date, 'dinner', '18:10', turn(DINNER, 1));
  }

  // The library is what the last use of every food left behind.
  const saved = new Map<string, SavedFood>();
  const favourites = new Set(['blv-198', 'blv-13276', 'blv-71', 'blv-381', bowl.id]);
  for (const row of foodEntries) {
    saved.set(row.food.id, {
      id: row.food.id,
      food: row.food,
      favorite: favourites.has(row.food.id),
      last: row.amount,
      used: row.createdAt,
    });
  }
  return {
    foods: [...saved.values()].sort((a, b) => a.id.localeCompare(b.id)),
    foodEntries,
    foodGoals: [{ id: addDays(today, -14), targets: { kcal: 2500, protein: 160, carbs: 296, fat: 75 } }],
  };
}
