import { useMemo } from 'react';
import { useToday } from '../../app/useToday';
import { useWeights } from '../../app/useWeights';
import { exerciseDisplayName } from '../../core/gym/catalogue';
import type { Series } from '../../core/gym/singles';
import type { WeightUnit } from '../../core/gym/weight';
import { addDays, type DateKey } from '../../core/dates';
import type { ExerciseRecord, GymSetRecord } from '../../core/model';
import { formatDayAndMonth, formatMonth } from '../../i18n/format';
import { NBSP } from '../../i18n/typography';
import { useWords } from '../../i18n/v5';
import type { loadSingles } from '../../storage/services/singles';
import { brokenRecord } from './exhibit';
import { inUnit, loadBar, type ImplementKind } from './iron/loading';

export type RoomData = Awaited<ReturnType<typeof loadSingles>> & { exercises: ExerciseRecord[] };

/**
 * How the room speaks: names, weights and days, in one place. A weight is
 * said in the unit it was typed in; an attempt entered by hand carries none
 * and takes its exercise's, the unit of the latest set.
 */
export function useRoom({ exercises, latest }: RoomData) {
  const { w, language } = useWords();
  const { unit: setting, mark, format, label } = useWeights();
  const today = useToday();
  return useMemo(() => {
    const names = new Map(exercises.map((e) => [e.id, exerciseDisplayName(e.id, e.name, language)]));
    const unitOf = (exerciseId: string): WeightUnit => latest.get(exerciseId)?.weightUnit ?? setting;
    const said = (grams: number, unit: WeightUnit) => `${format(grams, unit)}${NBSP}${label(unit)}`;
    const day = (date: DateKey) => formatDayAndMonth(language, date, today);
    const number = (value: number) => String(value).replace('.', mark);
    return {
      today,
      name: (exerciseId: string) => names.get(exerciseId) ?? exerciseId,
      unitOf,
      /** The unit of one single: its own, or its exercise's. */
      unitFor: (of: { exerciseId: string; weightUnit?: WeightUnit }) => of.weightUnit ?? unitOf(of.exerciseId),
      weight: format,
      unitLabel: label,
      /** «100 kg» */
      said,
      /** «67,5 kg × 8» */
      set: (set: GymSetRecord) => `${said(set.weightGrams, set.weightUnit ?? unitOf(set.exerciseId))} × ${set.reps}`,
      day,
      /** «Heute», «Gestern», «12. Dezember» */
      dayNear: (date: DateKey) =>
        date === today ? w('prToday') : date === addDays(today, -1) ? w('prYesterday') : day(date),
      /** «+5 kg» «seit September»: what the record is more than the one it broke, and since when that stood. */
      gain(row: Series): [more: string, since: string] | null {
        const before = brokenRecord(row);
        if (!before || !row.best) return null;
        const more = `+${said(row.best.weightGrams - before.weightGrams, row.best.weightUnit ?? unitOf(row.id))}`;
        if (before.date === row.best.date) return [more, ''];
        const sameMonth = before.date.slice(0, 7) === row.best.date.slice(0, 7);
        return [more, `${w('prSince')} ${sameMonth ? day(before.date) : formatMonth(language, before.date, today)}`];
      },
      /** «Stange 20 kg · pro Seite 25 + 15»: nothing where the plates would not come out right. */
      plates(kind: ImplementKind, grams: number, unit: WeightUnit): string {
        if (kind !== 'barbell') return '';
        const { bar, plates, exact } = loadBar(inUnit(grams, unit), unit);
        if (!exact) return '';
        const count = new Map<number, number>();
        for (const plate of plates) count.set(plate.weight, (count.get(plate.weight) ?? 0) + 1);
        const side = [...count].map(([plate, times]) => (times > 1 ? `${times} × ` : '') + number(plate)).join(' + ');
        const empty = `${number(bar)}${NBSP}${label(unit)}`;
        return side ? `${w('prBar')} ${empty} · ${w('prPerSide')} ${side}` : `${w('prBarOnly')}, ${empty}`;
      },
    };
  }, [exercises, latest, language, w, setting, mark, format, label, today]);
}

export type Room = ReturnType<typeof useRoom>;
