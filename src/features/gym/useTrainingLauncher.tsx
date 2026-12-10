import { useCallback, useState, type ReactNode } from 'react';
import type { DateKey } from '../../core/dates';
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
import { byLastStarted, listTrainingPlans, planLastStarted, planLastWorkouts } from '../../storage/services/trainingPlanService';
import { planGroups, planMetaText } from '../plans/planSummary';
import { WorkoutScreen } from '../workout/WorkoutScreen';
import { PlanChooserSheet } from './PlanChooserSheet';

/**
 * Starting a workout, from wherever the button is.
 *
 * **What the dock says and what its tap does read one function**
 * (`runningSessionOn`, D250): a running workout of the day — a set and no
 * `finishedAt` — is continued, and nothing is asked. Otherwise the tap asks
 * which workout (D239): the plans, the one started last at the top, and
 * «Freies Training» beneath them — and under «Heute» the day's ended
 * workouts, each a row that opens it, so that one can still be looked at
 * and corrected. Where nothing is there to ask about — no plan that can be
 * started, nothing ended today — a free workout opens at once.
 *
 * **A choice begins a workout of its own** (D250, replacing "a day has one
 * workout" of D128): it opens a draft and writes nothing, and the draft
 * becomes a session of its own with its first saved set — never the day's
 * other workout, ended or running. **A plan is started from its card and
 * from its own screen too** (block 4, mockups 03 and 04: `startPlan`), and
 * a day of «Letzte 7 Tage» starts one or a free workout for itself
 * (`startFree`): each begins a new one as well, and nothing says that
 * another goes on.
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
  onClosed,
}: {
  date: DateKey;
  onClosed(): void;
}): {
  /** Opens a session: the given one, the day's running one, or the chooser. */
  start(sessionId?: string): void;
  /** Starts this plan: a workout of its own, never the day's other one (D250). */
  startPlan(plan: TrainingPlanRecord): void;
  /** Starts a free workout, without asking: a workout of its own (D250). */
  startFree(): void;
  overlay: ReactNode;
  /** True while the logging screen is on top of the host. */
  open: boolean;
} {
  const t = useT();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ draft: SessionDraft; planName: string | null; free: boolean } | null>(null);
  /** What the chooser offers: the plans in their order, what each card says, and today's ended workouts. */
  const [plans, setPlans] = useState<{
    plans: TrainingPlanRecord[];
    last: Map<string, DateKey>;
    exercises: Map<string, ExerciseRecord>;
    today: DayWorkout[];
  } | null>(null);
  /** The day the open workout belongs to, fixed when it opened. */
  const [openedFor, setOpenedFor] = useState<DateKey>(date);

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

  const start = useCallback(
    (id?: string) => {
      if (id) {
        // The screen reads an existing session's own day from the session.
        openSession(id, date);
        return;
      }
      const day = date;
      void runningSessionOn(day)
        .then(async (running) => {
          // The workout that runs goes on, and nothing is asked (D250).
          if (running) {
            openSession(running.id, day);
            return;
          }
          const [saved, last, workouts, exercises, ofDay] = await Promise.all([
            listTrainingPlans(),
            planLastStarted(),
            planLastWorkouts(),
            listExercises(),
            sessionsOn(day),
          ]);
          // A plan without an exercise has nothing to start.
          const startable = saved.filter((plan) => plan.exercises.length > 0);
          // Nothing runs, so every workout of the day that holds a set is ended.
          const ended = ofDay.filter((workout) => workout.finishedAt !== null);
          if (startable.length === 0 && ended.length === 0) openFree();
          else {
            setPlans({
              plans: byLastStarted(startable, last, workouts),
              last,
              exercises: new Map(exercises.map((exercise) => [exercise.id, exercise])),
              today: ended,
            });
          }
        })
        .catch(() => openFree());
    },
    [date, openFree, openSession],
  );

  /** A plan, as a draft of its own (D250): nothing is written until its first set. */
  const startPlan = useCallback(
    (plan: TrainingPlanRecord) => {
      setPlans(null);
      setOpenedFor(date);
      setDraft({ draft: draftFromPlan(plan), planName: plan.name, free: false });
    },
    [date],
  );

  const startFree = openFree;

  const close = () => {
    setSessionId(null);
    setDraft(null);
    onClosed();
  };

  const open = sessionId !== null || draft !== null;

  const overlay = (
    <>
      {open ? (
        <WorkoutScreen
          sessionId={sessionId}
          draft={draft?.draft ?? null}
          planName={draft?.planName ?? null}
          free={draft?.free ?? false}
          date={openedFor}
          onSessionCreated={setSessionId}
          onClose={close}
        />
      ) : null}
      <PlanChooserSheet
        open={plans !== null}
        plans={plans?.plans ?? []}
        metaOf={(plan) => planMetaText(plan, plans?.last.get(plan.id), date, t)}
        groupsOf={(plan) => (plans ? planGroups(plan, plans.exercises) : [])}
        today={plans?.today ?? []}
        onClose={() => setPlans(null)}
        onChoosePlan={startPlan}
        onFreeSession={openFree}
        onOpenWorkout={(id) => openSession(id, date)}
      />
    </>
  );

  return { start, startPlan, startFree, overlay, open };

}
