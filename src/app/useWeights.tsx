import { createContext, useContext, useMemo, type ReactNode } from 'react';
import {
  formatBodyweight,
  formatWeight,
  parseBodyweight,
  parseWeight,
  type DecimalMark,
  type WeightUnit,
} from '../core/gym/weight';
import { useI18n, useT } from '../i18n/I18nProvider';
import { decimalMark } from '../i18n/typography';

/**
 * The weight unit of the settings (WP3, P4), and the one formatter and the
 * one parser of a weight for every screen that shows or takes one.
 *
 * Since block 3a (K7, question 15) the setting is not the unit of every
 * weight: a set is shown in the unit it was typed in, and an exercise in
 * the unit of its latest set. The setting speaks for an exercise without a
 * set, for the bodyweight and for the work volume. So `format` and `parse`
 * take a unit, and fall back on the setting's where none is named.
 *
 * A weight is written with the decimal mark of the language — «62,5 kg» in
 * German, "62.5 kg" in English — and read with either.
 *
 * The shell provides the unit from the settings record. Without a provider
 * — tests, the introduction — it is kg.
 */
const WeightUnitContext = createContext<WeightUnit>('kg');

export function WeightUnitProvider({ unit, children }: { unit: WeightUnit; children: ReactNode }) {
  return <WeightUnitContext.Provider value={unit}>{children}</WeightUnitContext.Provider>;
}

export interface Weights {
  /** The unit of the settings. */
  unit: WeightUnit;
  /** "kg" or "lb", as it is written after a number: the setting's. */
  unitLabel: string;
  /** The decimal mark of the language. */
  mark: DecimalMark;
  /** "kg" or "lb", as it is written after a number. */
  label(unit: WeightUnit): string;
  /** Grams as text in a unit — the setting's where none is named — without the unit. */
  format(grams: number, unit?: WeightUnit): string;
  /** Typed text as whole grams; `null` when it is not a number. */
  parse(text: string, unit?: WeightUnit): number | null;
  /** A weight entry (kilograms) as text in the setting's unit. */
  formatBodyweight(kg: number): string;
  /** Typed text as kilograms; `null` when it is not a number. */
  parseBodyweight(text: string): number | null;
}

export function useWeights(): Weights {
  const unit = useContext(WeightUnitContext);
  const t = useT();
  const { language } = useI18n();
  const mark = decimalMark(language);
  const kg = t('unit.kg');
  const lb = t('unit.lb');
  return useMemo(
    () => ({
      unit,
      unitLabel: unit === 'lb' ? lb : kg,
      mark,
      label: (of: WeightUnit) => (of === 'lb' ? lb : kg),
      format: (grams: number, of: WeightUnit = unit) => formatWeight(grams, of, mark),
      parse: (text: string, of: WeightUnit = unit) => parseWeight(text, of),
      formatBodyweight: (weight: number) => formatBodyweight(weight, unit, mark),
      parseBodyweight: (text: string) => parseBodyweight(text, unit),
    }),
    [unit, kg, lb, mark],
  );
}
