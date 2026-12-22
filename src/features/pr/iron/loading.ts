import { catalogueEntry, type Equipment } from '../../../core/gym/catalogue';
import { GRAMS_PER_POUND, type WeightUnit } from '../../../core/gym/weight';

/**
 * How a weight is loaded: which plates hang on the bar, how far down the pin
 * of a stack goes. The drawing (`Implement.tsx`) and the words under it
 * («pro Seite 25 + 15 + 2,5») read the same answer, so they cannot disagree.
 */

/** A plate as it hangs in a gym; sizes in millimetres. */
export interface Plate {
  weight: number;
  diameter: number;
  width: number;
  /** The colour lifters know it by, named after the kilogram plate that has it. */
  ring?: 25 | 20 | 15 | 10;
}

const PLATES: Record<WeightUnit, readonly Plate[]> = {
  kg: [
    { weight: 25, diameter: 450, width: 50, ring: 25 },
    { weight: 20, diameter: 450, width: 42, ring: 20 },
    { weight: 15, diameter: 400, width: 38, ring: 15 },
    { weight: 10, diameter: 325, width: 34, ring: 10 },
    { weight: 5, diameter: 228, width: 28 },
    { weight: 2.5, diameter: 190, width: 21 },
    { weight: 1.25, diameter: 160, width: 16 },
  ],
  lb: [
    { weight: 45, diameter: 450, width: 42, ring: 20 },
    { weight: 35, diameter: 400, width: 38, ring: 15 },
    { weight: 25, diameter: 325, width: 34, ring: 10 },
    { weight: 10, diameter: 228, width: 28 },
    { weight: 5, diameter: 190, width: 21 },
    { weight: 2.5, diameter: 160, width: 16 },
  ],
};

const BARS = { barbell: { kg: 20, lb: 45 }, ezBar: { kg: 10, lb: 25 } } as const;

export interface BarLoad {
  bar: number;
  /** One side, from the inside out: the biggest plate first. */
  plates: Plate[];
  /** Whether bar and plates weigh exactly what was asked for. */
  exact: boolean;
}

/** Grams as a number in a unit, without the dust pounds gather as whole grams. */
export const inUnit = (grams: number, unit: WeightUnit): number =>
  Math.round((grams / (unit === 'lb' ? GRAMS_PER_POUND : 1000)) * 100) / 100;

/** The plates of one side — as near to the weight as the plates of a gym come. */
export function loadBar(weight: number, unit: WeightUnit, kind: keyof typeof BARS = 'barbell'): BarLoad {
  const bar = BARS[kind][unit];
  const kinds = PLATES[unit];
  const smallest = kinds[kinds.length - 1]!.weight;
  const wanted = (weight - bar) / 2;
  const side = Math.max(0, Math.round(wanted / smallest) * smallest);
  const plates: Plate[] = [];
  let rest = side;
  for (const plate of kinds)
    for (; rest >= plate.weight; rest -= plate.weight) plates.push(plate);
  return { bar, plates, exact: Math.abs(side - wanted) < 0.01 };
}

export const STACK_SLABS = 12;

export interface StackLoad {
  /** What one slab weighs. */
  step: number;
  /** The slabs that are lifted: the pinned one and all above it. */
  slabs: number;
  /** Whether a small weight rides on top for what the slabs leave over. */
  extra: boolean;
}

/** Where the pin goes: into the lightest usual stack that still holds the weight. */
export function loadStack(weight: number): StackLoad {
  const step = [5, 10, 20, 50, 100].find((slab) => slab * STACK_SLABS >= weight) ?? weight / STACK_SLABS;
  const slabs = Math.max(1, Math.floor(weight / step + 1e-6));
  return { step, slabs, extra: weight - slabs * step > 0.01 };
}

export type ImplementKind = 'barbell' | 'ezBar' | 'smith' | 'dumbbell' | 'kettlebell' | 'stack' | 'weight';

const KINDS: Partial<Record<Equipment, ImplementKind>> = {
  barbell: 'barbell',
  ezBar: 'ezBar',
  smith: 'smith',
  dumbbell: 'dumbbell',
  kettlebell: 'kettlebell',
  cable: 'stack',
  machine: 'stack',
};

/**
 * What an exercise is shown as. An exercise of the user's own names no
 * equipment, and a T-bar is loaded at one end only: both stand here as a
 * plain iron weight rather than as a bar they are not.
 */
export function implementOf(exerciseId: string): ImplementKind {
  const equipment = catalogueEntry(exerciseId)?.equipment;
  return (exerciseId !== 'ex_t_bar_row' && equipment && KINDS[equipment]) || 'weight';
}
