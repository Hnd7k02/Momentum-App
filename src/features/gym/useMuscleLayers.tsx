import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { MUSCLE_CHART_RANGE_DEFAULT } from '../../core/config/constants';
import type { MuscleGroup } from '../../core/model';
import { Sheet } from '../../components';
import { MUSCLE_LABEL_KEYS, type MuscleView } from '../../components/BodyRenderer';
import { ChevronLeftIcon } from '../../components/Icons';
import { addDays } from '../../core/dates';
import { useT } from '../../i18n/I18nProvider';
import { useBackLayer } from '../../app/backLayer';
import { useToday } from '../../app/useToday';
import { useWeights } from '../../app/useWeights';
import { exerciseHistory, type GymOverview } from '../../storage/services/gymService';
import { BodyStage } from './BodyStage';
import { ExerciseDetail } from './ExerciseDetail';
import { useExerciseNamer } from './exerciseNames';
import { MuscleDot } from './MuscleRows';
import { SixPackResult } from '../plans/SixPack';
import { MuscleSheet } from './MuscleSheet';
import { toMuscleAnalytics, type MuscleAnalyticsView } from './muscleAnalytics';
import { exerciseChanges, toMuscleSheet } from './muscleSheet';
import { NOTHING_SHOWN, shownPerformance, type ShownPerformance } from './muscleState';

const NOTHING = () => undefined;

/**
 * A group's detail and the exercise detail opened from it, for whichever
 * screen shows the groups (block 7C, contract §9): Home, and «Alle
 * Muskelgruppen».
 *
 * **A tap opens the group's detail** — on a muscle of the body or on a
 * row. The selection *is* the open detail: there is one group chosen while
 * it stands and none once it has gone, and the body, the row and the
 * detail read the one `shownPerformance()`.
 *
 * **The detail is the body in close-up with the sheet above it** (block
 * 2b, contract §8, `final-muskel`). On Home the body is Home's own, and
 * its camera travels to the group. The list has no body: there the detail
 * brings its stage with it (`ownStage`) — Home's stage in shape, mounted
 * with the group chosen, so its first picture is of the group and its
 * still stands in close-up until then.
 *
 * **Back walks step by step** (`backLayer.ts`): from an exercise to the
 * detail it was opened from, from the detail to the screen — by the button
 * and by the browser's Back alike, and the address never changes. The
 * exercise detail lies on top of the screen instead of replacing it, so a
 * body beneath is never taken down.
 *
 * It computes nothing of its own: what the screen shows is
 * `shownPerformance()` over the core's status, the rows' view model
 * `toMuscleAnalytics()`, the detail `toMuscleSheet()`. **The range is the
 * detail's** — its chart and its work volume, and nothing else (K3): no
 * row, no figure and no colour depends on it.
 */
export function useMuscleLayers({
  overview,
  onStartTraining,
  ownStage = false,
}: {
  /** The history as of today; `null` while it loads and when the load failed. */
  overview: GymOverview | null;
  /** Starts a workout from the detail of a group that is not trained; absent, no button. */
  onStartTraining?: () => void;
  /** The screen has no body: the detail brings a stage with it. */
  ownStage?: boolean;
}): {
  /** What the screen shows; `null` until the history is there. */
  shown: ShownPerformance | null;
  /** The rows' view model. */
  analytics: MuscleAnalyticsView[] | null;
  /** The same groups in the flat figure's shape. */
  views: MuscleView[];
  /** The group whose detail stands, or `null`. */
  selected: MuscleGroup | null;
  /** Opens a group's detail, once there is something to open. */
  open(muscle: MuscleGroup): void;
  /** The detail and the exercise detail, to be rendered by the screen. */
  layers: ReactNode;
} {
  const t = useT();
  const today = useToday();
  const namer = useExerciseNamer();
  const weights = useWeights();
  const [selected, setSelected] = useState<MuscleGroup | null>(null);
  const [openExercise, setOpenExercise] = useState<string | null>(null);
  // The range of the detail's chart and work volume. It stays as it was
  // chosen from one group to the next, and is the default after a reload.
  const [rangeDays, setRangeDays] = useState<number>(MUSCLE_CHART_RANGE_DEFAULT);

  // Keep the actual lifts and their trend separate from today's completion.
  const measured = useMemo(() => overview ? shownPerformance(overview.status) : null, [overview]);
  const score = overview?.sixPackRating;
  const shown = useMemo(() => {
    if (!measured || score === undefined) return measured;
    return {
      ...measured,
      muscles: measured.muscles.map(entry => entry.muscle !== 'core' ? entry : {
        ...entry, sixPackDone: true, state: 'rising' as const, fade: 0,
      }),
    };
  }, [measured, score]);
  const analytics = useMemo(() => (overview && shown ? toMuscleAnalytics(overview, shown) : null), [overview, shown]);
  const views: MuscleView[] = useMemo(
    () => (shown ?? NOTHING_SHOWN).muscles.map((entry) => ({ muscle: entry.muscle, state: entry.state })),
    [shown],
  );

  /** The group whose detail stood last: where focus returns, and what a leaving sheet still shows. */
  const opened = useRef<MuscleGroup | null>(null);
  if (selected !== null) opened.current = selected;

  // Back closes what lies on top, one layer at a time: the exercise, then
  // the detail — and never leaves the screen for either (`backLayer.ts`).
  useBackLayer(selected !== null, () => setSelected(null));
  useBackLayer(openExercise !== null, () => setOpenExercise(null));

  /** The row of a group: where the detail came from, whichever way it was opened. */
  const rowOf = useCallback(
    (muscle: MuscleGroup | null): HTMLElement | null =>
      muscle === null ? null : document.querySelector<HTMLElement>(`.muscle-row__button[data-muscle="${muscle}"]`),
    [],
  );

  const from = addDays(today, -(rangeDays - 1));
  const sheet = useMemo(
    () =>
      selected === null || !overview || !measured
        ? null
        : toMuscleSheet({ muscle: selected, overview, shown: measured, from, to: today }),
    [selected, overview, measured, from, today],
  );

  /** One figure for one exercise, here and in the detail (D176). */
  const changes = useMemo(() => (overview ? exerciseChanges(overview) : null), [overview]);
  const exerciseName = useCallback(
    (id: string) => namer.name(id, overview?.names.get(id) ?? id),
    [namer, overview],
  );

  /** A group can be opened once there is something to open: its figures. */
  const open = useCallback(
    (muscle: MuscleGroup) => {
      if (overview !== null) setSelected(muscle);
    },
    [overview],
  );
  const sheetGroup = selected ?? opened.current;
  const sheetState = sheetGroup === null ? null : (shown?.muscles.find((entry) => entry.muscle === sheetGroup)?.state ?? null);

  const coreRating = sheetGroup === 'core' ? score : undefined;
  const layers = (
    <>
      {/* The stage of a detail opened where no body stands: the body in
          close-up, from its first picture. Everything on it is out of
          reach under the sheet, whose scrim takes the tap that closes. */}
      {ownStage && selected !== null ? (
        <div className="muscle-stage muscle-stage--over" data-body-stage aria-hidden="true">
          <BodyStage
            className="muscle-stage__body"
            risesInCloseUp
            muscles={shown?.muscles ?? null}
            views={views}
            selected={selected}
            onSelect={NOTHING}
          />
          <span className="muscle-stage__back">
            <ChevronLeftIcon size={22} />
          </span>
        </div>
      ) : null}

      {/*
        The group's detail. Its title is the group's name with the group's
        dot; it stands solid, with a clear scrim, so the window above it
        shows the body — at two heights, and out of the way while an
        exercise lies on top of it.
      */}
      <Sheet
        open={selected !== null}
        title={sheetGroup === null ? '' : t(MUSCLE_LABEL_KEYS[sheetGroup])}
        lead={sheetGroup === null ? undefined : <MuscleDot id={sheetGroup} pale={sheetState === 'untrained'} />}
        onClose={() => setSelected(null)}
        returnFocus={() => rowOf(opened.current)}
        detents
        overBody
        suspended={openExercise !== null}
        // The screen owns the layer (above): the detail and the exercise
        // detail opened from it walk back step by step.
        hostsBack
      >
        {coreRating !== undefined && <SixPackResult score={coreRating} />}
        {sheet && (coreRating === undefined || sheet.exercises.length > 0) ? (
          <MuscleSheet
            view={sheet}
            rangeDays={rangeDays}
            onRange={setRangeDays}
            exerciseName={exerciseName}
            onOpenExercise={setOpenExercise}
            exerciseUnit={(id) => overview?.units.get(id) ?? weights.unit}
            setUnit={(id) => overview?.setUnits.get(id)}
            // The workout lies over the screen, and a sheet would lie over
            // the workout: the detail goes first.
            onStartTraining={
              onStartTraining
                ? () => {
                    setSelected(null);
                    onStartTraining();
                  }
                : undefined
            }
          />
        ) : null}
      </Sheet>

      {/* One exercise, on top of the screen and of the detail it was opened
          from. Back — its button, and the browser's — leads to the detail. */}
      {openExercise !== null && overview ? (
        <ExerciseDetail
          name={exerciseName(openExercise)}
          comparison={overview.comparisons?.get(openExercise)}
          exerciseName={exerciseName}
          days={exerciseHistory(overview, openExercise)}
          trend={overview.trends.find((trend) => trend.exerciseId === openExercise)}
          change={changes?.get(openExercise) ?? null}
          unit={overview.units.get(openExercise)}
          record={overview.records.get(openExercise) ?? null}
          sets={overview.sets.filter((day) => day.exerciseId === openExercise)}
          unitOf={(setId) => overview.setUnits.get(setId)}
          muscle={sheetGroup ?? undefined}
          onClose={() => setOpenExercise(null)}
        />
      ) : null}
    </>
  );

  return { shown, analytics, views, selected, open, layers };
}
