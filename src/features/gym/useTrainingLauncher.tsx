import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useToast } from '../../components/Toast';
import { today } from '../../core/clock';
import type { DateKey } from '../../core/dates';
import { duePlanId } from '../../core/gym/duePlan';
import type { ExerciseRecord, TrainingPlanRecord } from '../../core/model';
import { useT } from '../../i18n/I18nProvider';
import {
  draftFromPlan,
  listExercises,
  runningSessionOn,
  sessionsOn,
  type DayWorkout,
  type SessionDraft,
} from '../../storage/services/gymService';
import { byLastStarted, listTrainingPlans, planLastStarted, planWorkouts } from '../../storage/services/trainingPlanService';
import { planChoiceText, planGroups } from '../plans/planSummary';
import { WorkoutScreen } from '../workout/WorkoutScreen';
import { settingsRepository } from '../../storage/repositories';
import { PlanChooserSheet } from './PlanChooserSheet';

/**
 * Starting a workout, from wherever the button is.
 *
 * **Every start for a day goes through one decision** (D250): a running
 * workout of that day — a set and no `finishedAt` (`runningSessionOn`, the
 * function the dock's word reads too) — is continued. The dock asks nothing
 * then; a plan's card, the plan's own screen, «Freies Training» and the
 * starts beneath a day of «Letzte 7 Tage» chose something else, so the
 * workout that opens says that it is the one that runs (`plans.start.*`).
 * Only where none runs does a start do what it says.
 *
 * The dock then asks which workout (D239): the plans, the one whose turn it
 * is at the top, and «Freies Training» beneath them — and under «Heute» the
 * day's ended workouts, each a row that opens it, so that one can still be
 * looked at and corrected. Where nothing is there to ask about — no plan
 * that can be started, nothing ended today — a free workout opens at once.
 *
 * **A choice begins a workout of its own** (D250, replacing "a day has one
 * workout" of D128): it opens a draft and writes nothing, and the draft
 * becomes a session of its own with its first saved set — never one of the
 * day's ended workouts. A plan is started from its card and from its own
 * screen too (block 4, mockups 03 and 04: `startPlan`), and a day of
 * «Letzte 7 Tage» starts one or a free workout for itself (`startFree`).
 *
 * The host renders `overlay` — the chooser sheet and, while a workout is
 * open, the workout — **over itself** (block 3a, D185): the host stays
 * mounted beneath, its body held, and is told when the workout closes.
 *
 * The workout's day is fixed when it opens (WP3, B3). The host's `date` is
 * the day it shows — Heute's today or yesterday (D138), the hub's today —
 * and turns at midnight; a workout begun at 23:50 is still that day's
 * workout at 00:10, so its draft, its header and the bodyweight typed into
 * it stay on the day it was opened for. That day stays writable through the
 * next one (D133); a draft carried past that turns read-only like every
 * closed day, and is never moved to another day. Once the draft has become
 * a session the launcher holds the session's id, so a host that has to
 * mount the screen again resumes the session, not the draft.
 */
export function useTrainingLauncher({
  date,
  source,
  onClosed,
}: {
  date: DateKey;
  source?:{exerciseId:string;id:string};
  onClosed(): void;
}): {
  /** Opens a session: the given one, the day's running one, or the chooser. */
  start(sessionId?: string): void;
  /** Starts this plan as a workout of its own — or continues the day's running one, and says so (D250). */
  startPlan(plan: TrainingPlanRecord): void;
  /** Starts a free workout without asking — or continues the day's running one, and says so (D250). */
  startFree(): void;
  overlay: ReactNode;
  /** True while the logging screen is on top of the host. */
  open: boolean;
} {
  const t = useT();
  const toast = useToast();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ draft: SessionDraft; planName: string | null; free: boolean } | null>(null);
  /** What the chooser offers: the plans in their order, what each card says, and today's ended workouts. */
  const [plans, setPlans] = useState<{
    plans: TrainingPlanRecord[];
    /** The plan whose turn it is: the first of `plans` then, and `null` where nothing says so. */
    due: string | null;
    last: Map<string, DateKey>;
    exercises: Map<string, ExerciseRecord>;
    today: DayWorkout[];
    rating?: number;
  } | null>(null);
  /** The day the open workout belongs to, fixed when it opened. */
  const [openedFor, setOpenedFor] = useState<DateKey>(date);

  /**
   * What the workout that is opening has to be told. Said once it stands:
   * a workout dismisses whatever toast floats as it opens, and this hook's
   * effect runs after the screen's own.
   */
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    if (notice === null || sessionId === null) return;
    toast({ message: notice });
    setNotice(null);
  }, [notice, sessionId, toast]);

  const openSession = useCallback((id: string, day: DateKey) => {
    setPlans(null);
    setOpenedFor(day);
    setSessionId(id);
  }, []);

  /**
   * A free workout: a draft with nothing in it (WP3, P6). Opening it writes
   * nothing; it becomes a session of its own with its first saved set, as a
   * planned draft does (D128, D250).
   */
  const openFree = useCallback(() => {
    setPlans(null);
    setOpenedFor(date);
    setDraft({ draft: { planId: null, exercises: [] }, planName: null, free: true });
  }, [date]);

  /** A plan, as a draft of its own (D250): nothing is written until its first set. */
  const openPlan = useCallback(
    (plan: TrainingPlanRecord) => {
      setPlans(null);
      setOpenedFor(date);
      setDraft({ draft: draftFromPlan(plan), planName: plan.name, free: false });
    },
    [date],
  );

  /**
   * **The one decision of every start** (D250): the workout of the day that
   * runs is continued; only where none runs does `otherwise` begin what was
   * asked for. A start that chose something — a plan, a free workout — and
   * is continued in the running one instead says so, in words for today or
   * for another day; the dock chose nothing and is told nothing. Where
   * reading fails, `failed` opens what can open without it.
   */
  const continueOr = useCallback(
    (otherwise: () => void | Promise<void>, chose: boolean, failed: () => void) => {
      const day = date;
      void runningSessionOn(day)
        .then(async (running) => {
          if (running === null) {
            await otherwise();
            return;
          }
          openSession(running.id, day);
          if (chose) setNotice(t(day === today() ? 'plans.start.continues' : 'plans.start.continuesDay'));
        })
        .catch(() => failed());
    },
    [date, openSession, t],
  );

  const start = useCallback(
    (id?: string) => {
      if (id) {
        // The screen reads an existing session's own day from the session.
        openSession(id, date);
        return;
      }
      const day = date;
      // The workout that runs goes on, and nothing is asked (D250).
      continueOr(async () => {
        const [saved, last, workouts, exercises, ofDay, settings] = await Promise.all([
          listTrainingPlans(),
          planLastStarted(),
          planWorkouts(),
          listExercises(),
          sessionsOn(day),
          settingsRepository.get(),
        ]);
        // A plan without an exercise has nothing to start.
        const startable = saved.filter((plan) => plan.exercises.length > 0);
        // Nothing runs, so every workout of the day that holds a set is ended.
        const ended = ofDay.filter((workout) => workout.finishedAt !== null);
        const due = duePlanId(startable, workouts, day);
        const listed = byLastStarted(startable, last, new Map(workouts.map((workout) => [workout.planId, workout])));
        setPlans({
          plans: [...listed.filter((plan) => plan.id === due), ...listed.filter((plan) => plan.id !== due)],
          due,
          last,
          exercises: new Map(exercises.map((exercise) => [exercise.id, exercise])),
          today: ended,
          rating: settings?.sixPackRatings?.[day],
        });
      }, false, openFree);
    },
    [continueOr, date, openFree, openSession],
  );

  const startPlan = useCallback(
    (plan: TrainingPlanRecord) => continueOr(() => openPlan(plan), true, () => openPlan(plan)),
    [continueOr, openPlan],
  );

  const startFree = useCallback(() => continueOr(openFree, true, openFree), [continueOr, openFree]);

  const close = () => {
    setSessionId(null);
    setDraft(null);
    onClosed();
  };

  const open = sessionId !== null || draft !== null;
  const groupsOf = (plan: TrainingPlanRecord) => (plans ? planGroups(plan, plans.exercises) : []);

  const overlay = (
    <>
      {open ? (
        <WorkoutScreen
          sessionId={sessionId}
          draft={draft?.draft ?? null}
          planName={draft?.planName ?? null}
          free={draft?.free ?? false}
          date={openedFor}
          source={source}
          onSessionCreated={setSessionId}
          onClose={close}
        />
      ) : null}
      <PlanChooserSheet
        open={plans !== null}
        date={date}
        saved={plans?.rating}
        plans={plans?.plans ?? []}
        due={plans?.due ?? null}
        metaOf={(plan) => planChoiceText(plan, plans?.last.get(plan.id), groupsOf(plan), date, t)}
        // Where the line names the groups, no dots repeat them.
        groupsOf={(plan) => (plans?.last.has(plan.id) ? groupsOf(plan) : [])}
        today={plans?.today ?? []}
        onClose={() => setPlans(null)}
        onChoosePlan={startPlan}
        onFreeSession={startFree}
        onOpenWorkout={(id) => openSession(id, date)}
      />
    </>
  );

  return { start, startPlan, startFree, overlay, open };

}
