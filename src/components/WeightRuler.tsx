import { useWeights } from '../app/useWeights';
import { GRAMS_PER_POUND, type WeightUnit } from '../core/gym/weight';
import { RulerField, type StepFieldProps } from './RulerField';

/** Where a range of kilograms ends in a unit, in tenths of it: inside the range, never a hair beyond. */
export function endsIn(unit: WeightUnit, { min, max }: { min: number; max: number }) {
  if (unit === 'kg') return { min, max };
  const pounds = (kg: number, round: (tenths: number) => number) => round((kg * 10000) / GRAMS_PER_POUND) / 10;
  return { min: pounds(min, Math.ceil), max: pounds(max, Math.floor) };
}

/**
 * The ruler for a body's weight: kilograms in and out, shown and set in the
 * unit of the settings, in steps of a tenth of it.
 */
export function WeightRuler({ value, onChange, min, max, rest, ...field }: Omit<StepFieldProps, 'unit' | 'step' | 'write'>) {
  const { unit, unitLabel, formatBodyweight, parseBodyweight } = useWeights();
  const shown = (kg: number) => Number(formatBodyweight(kg).replace(',', '.'));
  const ends = endsIn(unit, { min, max });
  return (
    <RulerField
      {...field}
      {...ends}
      unit={unitLabel}
      step={0.1}
      major={10}
      // The first tap on − or + counts from here: rounded pounds may lie a hair outside.
      rest={Math.min(ends.max, Math.max(ends.min, shown(rest)))}
      value={value === null ? null : shown(value)}
      onChange={(next) => onChange(next === null ? null : parseBodyweight(String(next)))}
    />
  );
}
