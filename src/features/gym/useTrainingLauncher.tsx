import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { DateKey } from '../../core/dates';
import type { ExerciseRecord, TrainingPlanRecord } from '../../core/model';
import { useToast } from '../../components/Toast';
import { useT } from '../../i18n/I18nProvider';
import { draftFromPlan, existingSessionForDay, listExercises, type SessionDraft } from '../../storage/services/gymService';
import { byLastStarted, listTrainingPlans, planLastStarted } from '../../storage/services/trainingPlanService';
import { planGroups, planMetaText } from '../plans/planSummary';
import { WorkoutScreen } from '../workout/WorkoutScreen';
import { PlanChooserSheet } from './PlanChooserSheet';

/**
 * Starting a workout, from wherever the button is.
 *
 * Today's quick-log action and the Gym hub's primary action are the same
 * flow, so it lives once: the day's existing session is continued; failing
 * that, saved plans are offered (with the free session second) or, with no
 * plan saved, the free session opens directly. Choosing a plan or the free
 * session opens a draft and writes nothing; the session is persisted inside
 * the logging screen with the first saved set (WP2-1; free sessions since
 * WP3, P6).
 *
 * **A plan is started from its card and from its own screen too** (block
 * 4, mockups 03 and 04: `startPlan`). A day has one workout (D128): where
 * the day's is there already, that one opens and a line says so — a second
 * plan never replaces what was begun.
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
  /** Opens a session: the given one, the day's existing one, or the chooser. */
  start(sessionId?: string): void;
  /** Starts this plan — or continues the day's workout where there is one. */
  startPlan(plan: TrainingPlanRecord): void;
  /** Starts a free workout, without asking — or continues the day's where there is one. */
  startFree(): void;
  overlay: ReactNode;
  /** True while the logging screen is on top of the host. */
  open: boolean;
} {
  const t = useT();
  const toast = useToast();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ draft: SessionDraft; planName: string | null; free: boolean } | null>(null);
  /** What the chooser offers: the plans in their order, and what each card says. */
  const [plans, setPlans] = useState<{
    plans: TrainingPlanRecord[];
    last: Map<string, DateKey>;
    exercises: Map<string, ExerciseRecord>;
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
    setOpenedFor(day);
    setSessionId(id);
  }, []);

  /**
   * A free workout: a draft with nothing in it (WP3, P6). Opening it writes
   * nothing; it becomes the day's session with its first saved set, as a
   * planned draft does.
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
      void existingSessionForDay(day)
        .then(async (existing) => {
          // One session per calendar day: continued, whichever way it began.
          if (existing) {
            openSession(existing.id, day);
            return;
          }
          const [saved, last, exercises] = await Promise.all([listTrainingPlans(), planLastStarted(), listExercises()]);
          // A plan without an exercise has nothing to start.
          const startable = saved.filter((plan) => plan.exercises.length > 0);
          if (startable.length === 0) openFree();
          else {
            setPlans({
              plans: byLastStarted(startable, last),
              last,
              exercises: new Map(exercises.map((exercise) => [exercise.id, exercise])),
            });
          }
        })
        .catch(() => openFree());
    },
    [date, openFree, openSession],
  );

  const openPlan = useCallback(
    (plan: TrainingPlanRecord) => {
      setPlans(null);
      setOpenedFor(date);
      setDraft({ draft: draftFromPlan(plan), planName: plan.name, free: false });
    },
    [date],
  );

  const startPlan = useCallback(
    (plan: TrainingPlanRecord) => {
      const day = date;
      void existingSessionForDay(day)
        .then((existing) => {
          if (!existing) {
            openPlan(plan);
            return;
          }
          // One workout a day: the one begun goes on, and says so — in
          // words that hold for one that was ended, too (D241).
          openSession(existing.id, day);
          setNotice(t(existing.finishedAt === null ? 'plans.start.continues' : 'plans.start.exists'));
        })
        .catch(() => openPlan(plan));
    },
    [date, openPlan, openSession, t],
  );

  const startFree = useCallback(() => {
    const day = date;
    void existingSessionForDay(day)
      .then((existing) => {
        if (existing) openSession(existing.id, day);
        else openFree();
      })
      .catch(() => openFree());
  }, [date, openFree, openSession]);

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
        onClose={() => setPlans(null)}
        onChoosePlan={openPlan}
        onFreeSession={openFree}
      />
    </>
  );

  return { start, startPlan, startFree, overlay, open };

}
