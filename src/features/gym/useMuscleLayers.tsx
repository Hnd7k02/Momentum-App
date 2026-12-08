import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import type { MuscleGroup } from '../../core/model';
import { Sheet } from '../../components';
import { MUSCLE_LABEL_KEYS, type MuscleView } from '../../components/BodyRenderer';
import { addDays, type DateKey } from '../../core/dates';
import type { ExerciseDayInput } from '../../core/gym/performance';
import { useT } from '../../i18n/I18nProvider';
import { useBackLayer } from '../../app/backLayer';
import { useToday } from '../../app/useToday';
import { exerciseHistory, type GymHistory } from '../../storage/services/gymService';
import { ExerciseDetail } from './ExerciseDetail';
import { useExerciseNamer } from './exerciseNames';
import { MuscleDot } from './MuscleRows';
import { MuscleSheet } from './MuscleSheet';
import { toMuscleAnalytics, type MuscleAnalyticsView } from './muscleAnalytics';
import { changeWords } from './changeWords';
import { exerciseChanges, toMuscleSheet } from './muscleSheet';
import { NOTHING_SHOWN, shownPerformance, type ShownPerformance } from './muscleState';

/**
 * A group's sheet and the exercise detail opened from it, for whichever
 * screen shows the groups (block 7C, contract §9) — Muskelgruppen as it
 * was, Home and «Alle Muskelgruppen» since WP4 block 1a. Taken out of
 * `GymProgress` without a change to what it does.
 *
 * **A tap opens the group's sheet** — on a muscle of the body or on a row.
 * The selection *is* the open sheet: there is one group chosen while its
 * sheet stands and none once it has gone, and the body, the row and the
 * sheet read the one `shownPerformance()`.
 *
 * **Back walks step by step** (`backLayer.ts`): from an exercise to the
 * sheet it was opened from, from the sheet to the screen — by the button
 * and by the browser's Back alike, and the address never changes. The
 * exercise detail lies on top of the screen instead of replacing it, so a
 * body beneath is never taken down.
 *
 * It computes nothing of its own: the range as the screen shows it is
 * `shownPerformance()`, the rows' view model `toMuscleAnalytics()`, the
 * sheet `toMuscleSheet()`.
 */
export function useMuscleLayers({
  history,
  sets,
  lastTrained,
  rangeDays,
  onRange,
  onStartTraining,
  overBody = true,
}: {
  /** The range's history; `null` while it loads and when the load failed. */
  history: GymHistory | null;
  /** The range's exercise-days with all of their sets, for the work volume (D152). */
  sets: readonly ExerciseDayInput[] | null;
  /** Each group's latest day before the range; `null` where it was not read. */
  lastTrained: Partial<Record<MuscleGroup, DateKey>> | null;
  /** The range the history was loaded for. */
  rangeDays: number;
  /** Changes the screen's range — from the sheet, which shows the same one. */
  onRange(days: number): void;
  /** Starts a workout from a sheet's empty state; absent, no button. */
  onStartTraining?: () => void;
  /**
   * Whether a body stands above the sheet: then it is solid over a clear
   * scrim at two heights, so the body shows the group above it (D185).
   * Without a body it dims the screen as every other sheet does.
   */
  overBody?: boolean;
}): {
  /** The range as the screen shows it; `null` until the history is there. */
  shown: ShownPerformance | null;
  /** The rows' view model over the same range. */
  analytics: MuscleAnalyticsView[] | null;
  /** The same groups in the flat figure's shape. */
  views: MuscleView[];
  /** The group whose sheet stands, or `null`. */
  selected: MuscleGroup | null;
  /** Opens a group's sheet, once there is something to open. */
  open(muscle: MuscleGroup): void;
  /** The sheet and the exercise detail, to be rendered by the screen. */
  layers: ReactNode;
} {
  const t = useT();
  const today = useToday();
  const namer = useExerciseNamer();
  const [selected, setSelected] = useState<MuscleGroup | null>(null);
  const [openExercise, setOpenExercise] = useState<string | null>(null);

  const shown = useMemo(() => (history ? shownPerformance(history.days, history.overall) : null), [history]);
  const analytics = useMemo(() => (history && shown ? toMuscleAnalytics(history, shown) : null), [history, shown]);
  const views: MuscleView[] = useMemo(
    () =>
      (shown ?? NOTHING_SHOWN).muscles.map((entry) => ({
        muscle: entry.muscle,
        state: entry.state,
        detail: changeWords(entry.change, t)?.text ?? null,
      })),
    [shown, t],
  );

  /** The group whose sheet stood last: where focus returns, and what a leaving sheet still shows. */
  const opened = useRef<MuscleGroup | null>(null);
  if (selected !== null) opened.current = selected;

  // Back closes what lies on top, one layer at a time: the exercise, then
  // the sheet — and never leaves the screen for either (`backLayer.ts`).
  useBackLayer(selected !== null, () => setSelected(null));
  useBackLayer(openExercise !== null, () => setOpenExercise(null));

  /** The row of a group: where the sheet came from, whichever way it was opened. */
  const rowOf = useCallback(
    (muscle: MuscleGroup | null): HTMLElement | null =>
      muscle === null ? null : document.querySelector<HTMLElement>(`.muscle-row__button[data-muscle="${muscle}"]`),
    [],
  );

  const sheet = useMemo(
    () =>
      selected === null || !history || !shown || !sets
        ? null
        : toMuscleSheet({
            muscle: selected,
            history,
            shown,
            sets,
            from: addDays(today, -(rangeDays - 1)),
            to: today,
            lastTrained,
          }),
    [selected, history, shown, sets, today, rangeDays, lastTrained],
  );

  /** One figure for one exercise, here and in the sheet (D176). */
  const changes = useMemo(() => (history ? exerciseChanges(history) : null), [history]);
  const exerciseName = useCallback(
    (id: string) => namer.name(id, history?.names.get(id) ?? id),
    [namer, history],
  );

  /** A group can be opened once there is something to open: its figures. */
  const open = useCallback(
    (muscle: MuscleGroup) => {
      if (history !== null) setSelected(muscle);
    },
    [history],
  );
  const sheetGroup = selected ?? opened.current;
  const sheetView = sheetGroup === null ? null : (analytics?.find((view) => view.id === sheetGroup) ?? null);

  const layers = (
    <>
      {/*
        The group's sheet. Its title is the group's name with the group's
        dot; over a body it stands solid, with a clear scrim, so the window
        above it shows the body — at two heights, and out of the way while
        an exercise lies on top of it.
      */}
      <Sheet
        open={selected !== null}
        title={sheetGroup === null ? '' : t(MUSCLE_LABEL_KEYS[sheetGroup])}
        lead={
          sheetGroup === null ? undefined : (
            <MuscleDot id={sheetGroup} untrained={sheetView?.dataState === 'no-history'} />
          )
        }
        onClose={() => setSelected(null)}
        returnFocus={() => rowOf(opened.current)}
        detents
        overBody={overBody}
        suspended={openExercise !== null}
        // The screen owns the layer (above): the sheet and the exercise
        // detail opened from it walk back step by step.
        hostsBack
      >
        {sheet ? (
          <MuscleSheet
            view={sheet}
            rangeDays={rangeDays}
            onRange={onRange}
            exerciseName={exerciseName}
            onOpenExercise={setOpenExercise}
            onStartTraining={onStartTraining}
          />
        ) : null}
      </Sheet>

      {/* One exercise, on top of the screen and of the sheet it was opened
          from. Back — its button, and the browser's — leads to the sheet. */}
      {openExercise !== null && history ? (
        <ExerciseDetail
          name={exerciseName(openExercise)}
          days={exerciseHistory(history, openExercise)}
          change={changes?.get(openExercise) ?? null}
          comparison={history?.metric?.comparison ?? 'firstLast'}
          rangeDays={rangeDays}
          onClose={() => setOpenExercise(null)}
        />
      ) : null}
    </>
  );

  return { shown, analytics, views, selected, open, layers };
}
