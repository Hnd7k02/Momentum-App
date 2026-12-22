import {subscribeSingles} from '../../storage/services/singles'
import {useWords} from '../../i18n/v5'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { type DateKey } from '../../core/dates';
import type {
  ExerciseLoadType,
  ExerciseRecord,
  GymSessionExerciseSnapshot,
  GymSessionRecord,
  GymSetRecord,
  MuscleGroup,
} from '../../core/model';
import { groupsOf } from '../../core/gym/distribution';
import { doubtAbout } from '../../core/gym/plausibility';
import type { WeightUnit } from '../../core/gym/weight';
import { EmptyState, LoadFailure, LoadingBlocks } from '../../components';
import { ChevronLeftIcon, PlusIcon } from '../../components/Icons';
import { MUSCLE_LABEL_KEYS } from '../../components/BodyRenderer';
import { StageBand } from '../../components/Stage';
import { keepDraft, moveDraft, takeDraft } from '../../components/sheetDraft';
import { useDismissToast, useToast, useToastLift } from '../../components/Toast';
import { formatWeekdayDate } from '../../i18n/format';
import { useI18n, useT } from '../../i18n/I18nProvider';
import { useBackLayer } from '../../app/backLayer';
import { standOver } from '../../app/beneath';
import { stillness } from '../../app/stillness';
import { useLoadable } from '../../app/useLoadable';
import { useToday } from '../../app/useToday';
import { useWeights } from '../../app/useWeights';
import { holdChanges } from '../../storage/changes';
import {
  addSessionExercise,
  confirmRow,
  bodyweightEntryFor,
  createExercise,
  createSession,
  ensureExerciseCatalogue,
  finishSession,
  loadDraftView,
  loadSession,
  reinstateSession,
  orderSessionExercises,
  removeExerciseFromSession,
  removeSet,
  restoreExercise,
  restoreSet,
  startSessionFromDraft,
  toggleWarmUp,
  updateSet,
  workoutWritable,
  type LastSet,
  type NewExerciseInput,
  type RemovedSet,
  type SessionDraft,
  type SessionExercise,
} from '../../storage/services/gymService';
import { getTrainingPlan } from '../../storage/services/trainingPlanService';
import { identityToken } from '../body/tokens';
import { ExercisePicker } from '../gym/ExercisePicker';
import { useExerciseNamer } from '../gym/exerciseNames';
import { MuscleDot } from '../gym/MuscleRows';
import { ExerciseList, type ListedExercise } from './ExerciseList';
import { enteredSetText } from '../gym/setText';
import { BodyWindow } from './BodyWindow';
import { BodyweightSheet } from '../places/BodyweightSheet';
import { DoubtSheet, type Asked } from './DoubtSheet';
import {
  NOTHING_TYPED,
  anythingTyped,
  readRow,
  rowStandsOpen,
  rowStart,
  type RowPlaceholder,
  type RowProblem,
  type RowTyped,
  type RowValues,
} from './nextSet';
import { DoneSetRow, OpenSetRow } from './SetRows';
import { WorkoutDone } from './WorkoutDone';
import '../../components/stage.css';
import './workout.css';

/**
 * The workout (WP4 block 3a, contract §10, `final-training`).
 *
 * ```
 *   the stage: back, «Push A · 2 von 6», «Beenden» — the exercise's name,
 *              its distribution over the muscle groups, the body's window
 *   the card:  «Zuletzt: …», kg | lb, the sets, the row to confirm
 *   the lists: «Davor», «Als Nächstes» — a tap makes an exercise the one
 *              on the stage
 *   the bar:   «Übung hinzufügen»
 * ```
 *
 * **One exercise at a time.** Everything about it is on the stage and in
 * one card; the others stand in two lists by their place in the workout.
 *
 * **A row starts empty, and last time stands grey in it** (D251). The row
 * a set is confirmed in shows what was done last time as its fields'
 * placeholders (`nextSet.ts`); only what is typed is read, and its button
 * writes the set as it was typed — or says what is missing. A row that is
 * never confirmed writes nothing (D128): it is the screen's, and so is the
 * choice of kg or lb until a set says it (K7).
 *
 * **It lies over the screen it was started from** (D185): that screen is
 * not taken down, its body stays held beneath (`stillness`), and Back —
 * the button here and the browser's — closes the workout like any layer
 * and leaves it running. What Back closes loses nothing typed: the open
 * rows stand again when the workout is opened next (`sheetDraft`).
 *
 * **Underneath it is the workout it always was** (WP2-1, WP3): a draft
 * until its first saved set, writes one after another in a queue, a tapped
 * action decided from what is stored when its turn comes (D131), an undo
 * that puts back what went, a session that goes with its last set and
 * comes back as itself (D137).
 */

/** What a layer closed by Back leaves for the next opening of that workout (D250). */
interface WorkoutDraft {
  planId: string | null;
  current: string | null;
  typed: Record<string, RowTyped>;
  units: Record<string, WeightUnit>;
  asked: string[];
  /** A free workout's picked exercises. */
  kept: { exerciseId: string; name: string }[];
  /** A planned draft's lines, where nothing was stored yet. */
  lines: GymSessionExerciseSnapshot[] | null;
  /**
   * The session this workout was until the user emptied it (D137): the
   * next set at the next opening brings it back as itself, with its id,
   * as it would have in this one. In memory, like every draft.
   */
  gone: GymSessionRecord | null;
}

interface ScreenView {
  /** `null` while the workout is still a draft. */
  session: GymSessionRecord | null;
  exercises: SessionExercise[];
  editable: boolean;
  /** The hint on the warm-up mark still stands (D175). A draft has no set to mark yet. */
  warmUpHint?: boolean;
}

/** The group an exercise trains most: what the body's window shows. */
function mainGroup(entry: SessionExercise): MuscleGroup | null {
  let best: { muscle: MuscleGroup; share: number } | null = null;
  for (const share of entry.shares) if (!best || share.share > best.share) best = share;
  return best?.muscle ?? entry.exercise.muscles[0] ?? null;
}

/**
 * How a set is written: by what it carries. A set with seconds is a hold;
 * one without on an exercise that is held for time today was logged before
 * it became one, and stays what it was — the body with its repetitions.
 */
function kindOf(loadType: ExerciseLoadType, set: { seconds?: number }): ExerciseLoadType {
  if (set.seconds !== undefined) return 'timed';
  return loadType === 'timed' ? 'bodyweight' : loadType;
}

/** The exercise the workout stands on when none was chosen: where the last set went, else the first. */
function standingExercise(exercises: readonly SessionExercise[]): string | null {
  let latest: { id: string; at: string } | null = null;
  for (const entry of exercises) {
    for (const set of entry.sets) {
      if (!latest || set.createdAt > latest.at) latest = { id: entry.exercise.id, at: set.createdAt };
    }
  }
  return latest?.id ?? exercises[0]?.exercise.id ?? null;
}

/**
 * The weight that counts with a bodyweight exercise, said where it counts.
 * It is entered in one place, the bodyweight's own sheet (D235, answer 6;
 * D241): the card says the value and opens it.
 */
function BodyweightLine({
  loadType,
  current,
  editable,
  onOpen,
}: {
  loadType: ExerciseLoadType;
  current: number | null;
  editable: boolean;
  onOpen(): void;
}) {
  const t = useT();
  const weights = useWeights();
  return (
    <div className="workout-weight">
      <p className="workout-weight__text">
        {current === null
          ? t('workout.bodyweight.missing')
          : t(loadType === 'assisted' ? 'workout.bodyweight.assisted' : 'workout.bodyweight.counts', {
              weight: weights.formatBodyweight(current),
              unit: weights.unitLabel,
            })}
      </p>
      {editable ? (
        <button type="button" className="workout-link" onClick={onOpen}>
          {t(current === null ? 'workout.bodyweight.enter' : 'workout.bodyweight.change')}
        </button>
      ) : null}
    </div>
  );
}

export function WorkoutScreen({
  source,
  sessionId,
  draft = null,
  planName = null,
  date,
  free = false,
  onSessionCreated,
  onClose,
}: {
  source?:{exerciseId:string;id:string};
  /** An existing session, or `null` to start from `draft`. */
  sessionId: string | null;
  /** A planned workout that has not been persisted yet. */
  draft?: SessionDraft | null;
  /** A free workout that has not been persisted yet: no plan, nothing picked. */
  free?: boolean;
  /** The plan's name, where the caller knows it; a session's is read from its plan. */
  planName?: string | null;
  /**
   * The day a draft or a new session belongs to. An existing session is
   * shown on its own day, whatever this says.
   */
  date: DateKey;
  /** Told the id the moment the draft becomes a session. */
  onSessionCreated?(id: string): void;
  onClose(): void;
}) {
  const t = useT();
  const { language } = useI18n();
  const weights = useWeights();
  const namer = useExerciseNamer();
  const toast = useToast();
  const [picking, setPicking] = useState(false);
  const [catalogue, setCatalogue] = useState<ExerciseRecord[]>([]);
  /** The weight entry in force on the session's day, and the day it was entered. */
  const [bodyweight, setBodyweight] = useState<{ date: DateKey; kg: number } | null>(null);

  /** The exercise on the stage, once one was chosen. */
  const [chosen, setChosen] = useState<string | null>(source?.exerciseId??null);
  /** What was typed into an open row, by exercise and the number of its sets. */
  const [typed, setTyped] = useState<Record<string, RowTyped>>({});
  /** kg or lb as chosen here for an exercise, until a set says it (K7). */
  const [units, setUnits] = useState<Record<string, WeightUnit>>({});
  /** Rows asked for with «+ Satz», by exercise and the number of its sets. */
  const [asked, setAsked] = useState<string[]>([]);
  /** What a tapped row is still missing. */
  const [problem, setProblem] = useState<{ row: string; problem: RowProblem } | null>(null);
  /**
   * The rows, by exercise and the number of its sets, whose leave held its
   * tap for what is missing, with nothing typed into them since (D251): the
   * next leave of one goes through.
   */
  const heldOnce = useRef(new Set<string>());
  const [storedPlanName, setStoredPlanName] = useState<string | null>(null);
  /** A set that is asked about before it is stored (K6, O3). */
  const [doubted, setDoubted] = useState<Asked | null>(null);
  /*
   * While a set is asked about, the answer comes first (D241). The question
   * is raised by the blur a press brings — and the click of that very press
   * may still be on its way to what the finger was on: a phone sends it to
   * the element that was touched, sheet or no sheet. «Beenden» would close
   * the workout over a question nobody saw. So for as long as the question
   * stands, a click outside a sheet goes no further. Set up before the
   * browser goes on: a layout effect, not a passive one.
   */
  const asking = doubted !== null;
  useLayoutEffect(() => {
    if (!asking) return undefined;
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest('.sheet-scrim') !== null) return;
      event.preventDefault();
      event.stopPropagation();
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [asking]);
  /** The bodyweight's sheet stands, opened from an exercise's card. */
  const [weighing, setWeighing] = useState(false);
  /** The records that fell while the screen was open: each pulses once. */
  const [freshRecords, setFreshRecords] = useState<string[]>([]);
  /** Counts them, for the window: each lights the muscle up once. */
  const [flash, setFlash] = useState(0);
  /** The records the screen has shown; `null` until its first picture, which shows none as new. */
  const knownRecords = useRef<Set<string> | null>(null);
  /** «Beenden» was tapped with something stored: the closing screen stands (contract §10). */
  const [doneSession, setDoneSession] = useState<string | null>(null);
  /** Done rows put back as they are stored — after «Korrigieren» on a corrected set. */
  const [rowVersion, setRowVersion] = useState(0);

  /** The writes, one after another; nothing typed is ever turned away. */
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  /** The tapped actions in flight, each by what it acts on: a second tap on the same thing meanwhile is the same tap. */
  const tapping = useRef(new Set<string>());
  /**
   * A free workout's exercises as the page shows them, in the order they
   * were picked or first shown. A stored set is not needed to be here, so a
   * picked exercise — and one whose last set was removed — stays on the
   * page until the workout is left (P6).
   */
  const keptRef = useRef<{ exerciseId: string; name: string }[]>([]);

  /*
   * The session id lives in a ref as well as in state: the loader reads the
   * ref, so a reload issued right after the draft became a session reads
   * the session, whether or not React has re-rendered in between.
   */
  const sessionRef = useRef<string | null>(sessionId);
  const {w}=useWords()
  const [notice,showNotice]=useState<{set:GymSetRecord;previous:number}|null>(null)
  useEffect(()=>subscribeSingles(event=>{if(event.set.sessionId===sessionRef.current)showNotice(event)}),[])
  useEffect(()=>{
    if(!notice)return
    const timer=setTimeout(()=>showNotice(null),3200)
    return ()=>clearTimeout(timer)
  },[notice])
  const sourceReached=useRef(false)
  useEffect(()=>{
    if(!source||sourceReached.current)return
    const row=Array.from(root.current?.querySelectorAll<HTMLElement>('[data-set-id]')??[]).find(el=>el.dataset.setId===source.id)
    if(row){row.scrollIntoView?.({block:'center'});row.dataset.source='';sourceReached.current=true}
  })

  const [, setActiveSessionId] = useState<string | null>(sessionId);
  /**
   * The session this screen showed until the user emptied it (D137). It is
   * deleted — a session without sets does not exist — and the page carries
   * on as its draft, on its own day: the next set, or the undo, brings it
   * back with the same id, so one workout is never counted twice.
   */
  const goneRef = useRef<GymSessionRecord | null>(null);
  /** The draft's exercises, held here until the first set makes them a snapshot. */
  const draftRef = useRef<GymSessionExerciseSnapshot[]>(draft?.exercises ?? []);
  const [draftVersion, setDraftVersion] = useState(0);

  /*
   * A draft keeps the day it was opened for, exactly as a workout does.
   * Once that day can no longer be written, the page says so and refuses
   * its first set; it never moves to another day. The day turning is read
   * so the page reloads into that state.
   */
  const now = useToday();
  const draftDate = date;
  /**
   * A free workout's entries: the stored ones, plus every kept exercise
   * without a set, each where it was kept. An exercise shown once is kept.
   * A kept one reads "last time" for this workout (`of`, D250): its session
   * where it has one, or the one it was before it was emptied.
   */
  const withKept = useCallback(async (stored: SessionExercise[], day: DateKey, of: GymSessionRecord | null): Promise<SessionExercise[]> => {
    for (const entry of stored) {
      if (!keptRef.current.some((kept) => kept.exerciseId === entry.exercise.id)) {
        keptRef.current = [...keptRef.current, { exerciseId: entry.exercise.id, name: entry.exercise.name }];
      }
    }
    const missing = keptRef.current.filter((kept) => !stored.some((entry) => entry.exercise.id === kept.exerciseId));
    const waiting =
      missing.length === 0
        ? []
        : (
            await loadDraftView(
              {
                planId: null,
                exercises: missing.map((kept, order) => ({ ...kept, order, source: 'extra' as const })),
              },
              day,
              undefined,
              of,
            )
          ).exercises.map((entry) => ({ ...entry, source: null }));
    const byId = new Map([...stored, ...waiting].map((entry) => [entry.exercise.id, entry]));
    return keptRef.current.flatMap((kept) => byId.get(kept.exerciseId) ?? []);
  }, []);

  const load = useCallback(async (): Promise<ScreenView> => {
    const id = sessionRef.current;
    if (id) {
      const view = await loadSession(id);
      if (view) {
        // A session that owns its structure lists it; a bare one lists its
        // sets and whatever the user picked here and has not logged yet.
        if (view.session.exercises !== undefined) return view;
        return { ...view, exercises: await withKept(view.exercises, view.session.date, view.session) };
      }
      // Gone underneath the screen: carry on as its draft.
      sessionRef.current = null;
    }
    const gone = goneRef.current;
    const day = gone?.date ?? draftDate;
    if (gone ? gone.exercises === undefined : free) {
      return { session: null, editable: await workoutWritable(day), exercises: await withKept([], day, gone) };
    }
    const view = await loadDraftView(
      { planId: gone?.planId ?? draft?.planId ?? null, exercises: draftRef.current },
      day,
      undefined,
      gone,
    );
    return { session: null, ...view };
  }, [draft?.planId, draftDate, free, withKept]);
  const { state, reload } = useLoadable(load, [draft?.planId, draftDate, free, now]);
  const view = state.status === 'ready' ? state.value : null;
  /** The day this workout is on: the session's own once there is one. */
  const day = view?.session ? view.session.date : (goneRef.current?.date ?? draftDate);

  /*
   * A record that was not there when the screen last looked fell just now
   * (contract §10, §11): its row pulses once and the muscle lights up in
   * the window. What stood when the workout was opened is nothing new.
   */
  useEffect(() => {
    if (!view) return;
    const records: string[] = [];
    for (const entry of view.exercises) {
      for (const set of entry.sets) if (entry.marks[set.id]?.kind === 'record') records.push(set.id);
    }
    const known = knownRecords.current;
    if (known === null) {
      knownRecords.current = new Set(records);
      return;
    }
    const fresh = records.filter((id) => !known.has(id));
    if (fresh.length === 0) return;
    for (const id of fresh) known.add(id);
    setFreshRecords((all) => [...all, ...fresh]);
    setFlash((count) => count + 1);
  }, [view]);

  /*
   * Nothing behind a full-screen workout is on show, so the store's change
   * signal is held while it is open (WP3, B2), and whatever can draw by
   * itself beneath is asked to hold still (D182): the screen underneath
   * stays mounted, and its body draws nothing under the workout. Closing
   * releases the signal before the host re-renders, so the screen
   * underneath loads once, against everything the workout wrote.
   */
  const releaseChanges = useRef<(() => void) | null>(null);
  /** Set once the screen is closing or gone; nothing is reported after it. */
  const closed = useRef(false);
  /** The write in flight, if any — the one a tap's blur may just have started. */
  const pending = useRef<Promise<unknown> | null>(null);
  /** Whether this screen has offered an undo, which must not outlive it. */
  const showedToast = useRef(false);
  const dismissToast = useDismissToast();
  // The undo toast rises above the bar at the foot of the screen (P5).
  useToastLift('var(--workout-bar-height)');
  useEffect(() => {
    // Mounted (again, under StrictMode's double effect in development).
    closed.current = false;
    // Opening the workout is a new task, as opening a sheet is: an undo
    // left floating over its bottom bar could be hit instead of it.
    dismissToast();
    const release = holdChanges();
    releaseChanges.current = release;
    const still = stillness.ask();
    return () => {
      closed.current = true;
      still();
      release();
      // Gone without «Zurück» — the host moved on: its undo goes with it.
      if (showedToast.current) dismissToast();
    };
  }, [dismissToast]);

  // A screen of its own, on top of the one it was started from: focus comes
  // here when it opens and returns to where it was.
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    // The host beneath takes no input while the workout stands (D244).
    const leave = standOver(() => root.current);
    root.current?.focus({ preventScroll: true });
    return () => {
      leave();
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  /*
   * Closing waits for the write in flight. Tapping «Beenden» with the
   * cursor still in a set's field saves that set on blur, a moment before
   * the tap lands; closing at once would let the host reload before the
   * set — and, for a draft, the session — was stored.
   */
  const close = async () => {
    if (closed.current) return;
    closed.current = true;
    await pending.current;
    // An undo belongs to the workout it came from; it does not follow the
    // user back to Home.
    dismissToast();
    releaseChanges.current?.();
    onClose();
  };

  /*
   * Back closes the workout like any layer (D185) and leaves it running.
   * What stood in its open rows is kept for the next opening of this
   * workout — Back is made by accident as easily as on purpose (D187). The
   * screen's own back button is a decision and keeps nothing.
   *
   * **Kept per workout** (D250): a day can hold more than one, and what was
   * typed for one never stands in another. By its session once it has one
   * — the key follows the session with the write of the first set that
   * creates it — and before that by its day and the choice it was opened with: a plan,
   * or the free workout. An emptied session is a draft again (D137), of
   * its own day and its own kind, and what Back keeps of it names it: the
   * next set at the next opening brings it back as itself.
   */
  const draftKey = (): string => {
    const id = sessionRef.current;
    if (id !== null) return `workout:session:${id}`;
    const gone = goneRef.current;
    if (gone !== null) {
      return gone.exercises === undefined ? `workout:${gone.date}:free` : `workout:${gone.date}:plan:${gone.planId ?? ''}`;
    }
    return free ? `workout:${draftDate}:free` : `workout:${draftDate}:plan:${draft?.planId ?? ''}`;
  };
  const standing = useRef<Pick<WorkoutDraft, 'current' | 'typed' | 'units' | 'asked'>>({ current: null, typed: {}, units: {}, asked: [] });
  standing.current = { current: chosen, typed, units, asked };
  /** What the workout is, as Back keeps it: its plan, its exercises, its lines and the session it was until emptied. */
  const keptIdentity = (): Pick<WorkoutDraft, 'planId' | 'kept' | 'lines' | 'gone'> => {
    const gone = sessionRef.current === null ? goneRef.current : null;
    return {
      planId: gone?.planId ?? draft?.planId ?? null,
      kept: keptRef.current,
      lines: sessionRef.current === null && !freeNow.current ? draftRef.current : null,
      gone,
    };
  };
  /** What Back kept of this opening, and under which key — until it is handed back or another takes its place. */
  const keptByBack = useRef<{ key: string; draft: WorkoutDraft } | null>(null);
  /*
   * What Back keeps is kept the moment Back lands, and the writes in the
   * queue go on (D250, D137): the first set may still be making the draft a
   * session, a removal emptying the session or taking an exercise off the
   * page, an undo bringing it back. After each of them — once the write
   * has done all it does, never halfway through — what Back kept is filed
   * again as the workout stands by then: under the session its first set
   * made, or under its day and kind once it was emptied, naming the session
   * it was, and with the exercises and lines the page has now — so that the
   * next opening of this workout finds it as it was left, and no other
   * workout of the day ever does. `change` is what a write did to the rows:
   * a row that is a set now is no draft any more (D241).
   */
  const refile = (change?: (draft: WorkoutDraft) => WorkoutDraft): void => {
    const kept = keptByBack.current;
    if (kept === null) return;
    const key = draftKey();
    const next = { ...(change ? change(kept.draft) : kept.draft), ...keptIdentity() };
    keptByBack.current = moveDraft(kept.key, kept.draft, key, next) ? { key, draft: next } : null;
  };
  /** The queue files what Back kept after every write; it reads the screen's refs, never a render's. */
  const refileAfterWrite = useRef(refile);
  refileAfterWrite.current = refile;
  useBackLayer(true, () => {
    const key = draftKey();
    const kept: WorkoutDraft = { ...standing.current, ...keptIdentity() };
    keepDraft<WorkoutDraft>(key, kept);
    keptByBack.current = { key, draft: kept };
    void close();
  });
  useEffect(() => {
    const kept = takeDraft<WorkoutDraft>(draftKey());
    if (!kept) {
      // A new free workout begins with an exercise: its search stands by
      // itself, once, with its list in it. Closed without a choice, the
      // page is there and empty.
      if (free && sessionRef.current === null) {
        void ensureExerciseCatalogue().then((all) => {
          setCatalogue(all);
          setPicking(true);
        });
      }
      return;
    }
    setTyped(kept.typed);
    setUnits(kept.units);
    setAsked(kept.asked);
    setChosen(source?.exerciseId??kept.current);
    for (const item of kept.kept) {
      if (!keptRef.current.some((own) => own.exerciseId === item.exerciseId)) keptRef.current = [...keptRef.current, item];
    }
    // The session this workout was until it was emptied (D137): its next
    // set brings it back as itself, as it would have before Back.
    if (kept.gone && sessionRef.current === null) goneRef.current = kept.gone;
    // The lines of the very plan that was left, where it is a draft again.
    if (kept.lines && sessionRef.current === null && !free && kept.planId === (draft?.planId ?? null)) {
      draftRef.current = kept.lines;
    }
    setDraftVersion((version) => version + 1);
    // Once, when the workout opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A draft edited on the page — an exercise added or removed before any
  // set exists — is reloaded like a write would be.
  useEffect(() => {
    if (draftVersion > 0) void reload();
  }, [draftVersion, reload]);

  useEffect(() => {
    void ensureExerciseCatalogue().then(setCatalogue);
  }, []);

  // The weight in force on the session's own day, not today's: a session
  // opened inside the edit window still reads the body that performed it.
  useEffect(() => {
    void bodyweightEntryFor(day).then(setBodyweight);
  }, [day]);

  // A session knows its plan by its id; the name is the plan's of today.
  const planId = view?.session?.planId ?? goneRef.current?.planId ?? draft?.planId ?? null;
  useEffect(() => {
    if (planName !== null || planId === null) return;
    let live = true;
    void getTrainingPlan(planId).then((plan) => {
      if (live) setStoredPlanName(plan?.name ?? null);
    });
    return () => {
      live = false;
    };
  }, [planId, planName]);

  /**
   * A free workout's order is the page's, and is stored with it (question
   * 16, D245): after every write that went through, the session is told in
   * which order its exercises stand — it keeps those that have a set, and
   * writes only where that is another order than the one it holds. A
   * planned workout carries its order in its own lines.
   */
  const freeNow = useRef(free);
  const storeFreeOrder = useCallback(async (): Promise<void> => {
    const id = sessionRef.current;
    if (!id || !freeNow.current) return;
    // The order is no part of what was asked: a day that can no longer be
    // written keeps the order it has.
    await orderSessionExercises(id, keptRef.current.map((kept) => kept.exerciseId)).catch(() => undefined);
  }, []);

  /**
   * Writes run one after another, each followed by its reload, so two never
   * interleave — and none is turned away: a weight typed while the reps are
   * still saving waits its turn instead of being dropped (WP3, Stage 2).
   * Resolves `true` once stored, `false` when a rule refused it. Whatever
   * Back kept meanwhile follows what the write left, stored or refused.
   */
  const run = useCallback(
    (operation: () => Promise<unknown>): Promise<boolean> => {
      const task = queue.current
        .then(operation)
        .then(storeFreeOrder)
        .then(
          () => true,
          () => false,
        )
        .then(async (stored) => {
          refileAfterWrite.current();
          await reload();
          return stored;
        });
      queue.current = task;
      pending.current = task;
      return task;
    },
    [reload, storeFreeOrder],
  );

  /**
   * A tapped action — confirm a set, remove one: a double tap is one tap.
   * Two different actions are two: a set confirmed and its exercise removed
   * a moment later both take their turn, in the order they were tapped.
   */
  const tap = useCallback(
    (what: string, operation: () => Promise<unknown>): Promise<boolean> => {
      if (tapping.current.has(what)) return Promise.resolve(false);
      tapping.current.add(what);
      return run(operation).finally(() => {
        tapping.current.delete(what);
      });
    },
    [run],
  );

  /**
   * The session the next write goes to — the existing one, or the one the
   * draft becomes right now. This is the one place a workout is persisted,
   * and it is reached only with a set to save.
   */
  const ensureSession = async (): Promise<string> => {
    const existing = sessionRef.current;
    if (existing) return existing;
    const gone = goneRef.current;
    // An emptied session comes back as itself, with the lines the draft has
    // now (D137); otherwise a free workout becomes a bare session, exactly as
    // one always was, and a planned one carries its draft as its snapshot.
    const session = gone
      ? await reinstateSession(
          gone.exercises === undefined
            ? gone
            : { ...gone, exercises: draftRef.current.map((entry, order) => ({ ...entry, order })) },
        )
      : free
        ? await createSession(draftDate)
        : await startSessionFromDraft({ planId: draft?.planId ?? null, exercises: draftRef.current }, draftDate);
    goneRef.current = null;
    sessionRef.current = session.id;
    setActiveSessionId(session.id);
    // A screen that has already gone must not reopen the workout it left;
    // what Back kept of it goes with the session it has become once this
    // write is through (`run`).
    if (!closed.current) onSessionCreated?.(session.id);
    return session.id;
  };

  /** What «… stimmt» does for the set that is asked about: set by the exercise on the stage. */
  const keepAsked = useRef<() => void>(() => undefined);

  /** «Beenden»: the workout is finished (P7), once the write in flight is stored. */
  const finishing = useRef(false);
  const finish = async () => {
    if (finishing.current || closed.current) return;
    finishing.current = true;
    // Read when its turn comes: a set saved on the tap's blur, queued first,
    // may be what creates the session.
    let finished: string | null = null;
    await run(async () => {
      const id = sessionRef.current;
      if (!id) return;
      await finishSession(id);
      finished = id;
    });
    // With something stored the workout says what was done (contract §10);
    // one that wrote nothing has nothing to say and closes.
    if (finished === null || closed.current) {
      await close();
      return;
    }
    dismissToast();
    finishing.current = false;
    setDoneSession(finished);
  };


  /** A free workout: the free draft, a session that renders from its sets, or one emptied. */
  const freeMode = view?.session
    ? view.session.exercises === undefined
    : goneRef.current
      ? goneRef.current.exercises === undefined
      : free;
  freeNow.current = freeMode;
  const workoutName = planName ?? storedPlanName ?? (freeMode ? t('workout.free') : t('workout.title'));

  if (doneSession !== null) {
    return <WorkoutDone sessionId={doneSession} name={workoutName} free={freeMode} onClose={() => void close()} />;
  }

  if (!view) {
    return (
      <div className="workout" ref={root} role="dialog" aria-modal="true" aria-label={workoutName} tabIndex={-1}>
        <div className="place__scroll workout__scroll" data-scroll-port aria-busy={state.status === 'loading'}>
          {/* The ground the content stands on; the port's own shows only beyond it (D252). */}
          <div className="place__ground">
          <header className="workout-stage">
            <div className="workout-stage__bar">
              <button type="button" className="stage-button" onClick={() => void close()} aria-label={t('common.back')}>
                <ChevronLeftIcon size={22} />
              </button>
            </div>
            <h1 className="workout-stage__name">{workoutName}</h1>
          </header>
          <div className="workout__body">
            {state.status === 'failed' ? (
              <LoadFailure title={t('error.workout.title')} onRetry={reload} />
            ) : (
              // The exercise's card holds its place while the workout loads.
              <LoadingBlocks heights={[260]} />
            )}
          </div>
          </div>
        </div>
        <StageBand />
      </div>
    );
  }

  const editable = view.editable;
  const exercises = view.exercises;
  const currentId = exercises.some((entry) => entry.exercise.id === chosen) ? chosen : standingExercise(exercises);
  const index = exercises.findIndex((entry) => entry.exercise.id === currentId);
  const current = index === -1 ? null : exercises[index]!;

  const addExercise = (exercise: ExerciseRecord) => {
    setPicking(false);
    // The picked exercise is the one to log now.
    setChosen(exercise.id);
    if (freeMode) {
      // A free workout keeps it on the page with its open row; nothing is
      // stored until a set is (P6). Picking it twice changes nothing.
      if (!keptRef.current.some((kept) => kept.exerciseId === exercise.id)) {
        keptRef.current = [...keptRef.current, { exerciseId: exercise.id, name: exercise.name }];
      }
      setDraftVersion((version) => version + 1);
      return;
    }
    // Decided in the queue: the first set may be making the draft a session
    // right now, and a line added to the draft after the session copied it
    // would be lost.
    void run(async () => {
      const id = sessionRef.current;
      if (id) {
        // A plan session names its exercises itself; an added one is an
        // extra. The plan is never touched.
        await addSessionExercise(id, exercise.id);
        return;
      }
      // A planned draft grows, and the session it becomes will carry this
      // line as an extra.
      if (!draftRef.current.some((entry) => entry.exerciseId === exercise.id)) {
        draftRef.current = [
          ...draftRef.current,
          { exerciseId: exercise.id, name: exercise.name, order: draftRef.current.length, source: 'extra' },
        ];
      }
    });
  };

  /**
   * Several at once (question 30): each is added as one would be, in the
   * order they were marked, and the first of them is the one to log now.
   */
  const addExercises = (picked: readonly ExerciseRecord[]) => {
    setPicking(false);
    const first = picked[0];
    for (const exercise of picked) addExercise(exercise);
    if (first) setChosen(first.id);
  };

  const createAndAdd = (input: NewExerciseInput, picked: readonly ExerciseRecord[]) => {
    setPicking(false);
    void createExercise(input)
      .then(async (exercise) => {
        setCatalogue(await ensureExerciseCatalogue());
        // The exercise just made is the one to log now.
        addExercises([exercise, ...picked]);
      })
      // The sheet has gone with what was typed: a write that failed says so.
      .catch(() => toast({ message: t('error.action') }));
  };

  /** An undo that a closed day refused says so (P5, D133). */
  const undone = (stored: boolean) => {
    if (!stored) toast({ message: t('gym.undoRefused') });
  };
  /** An undo for what this screen just removed — unless the screen has gone. */
  const offerUndo = (message: string, undo: () => void) => {
    if (closed.current) return;
    showedToast.current = true;
    toast({ message, action: { label: t('toast.undo'), run: undo } });
  };

  /** The session went with its last set (D137): the page carries on as its draft. */
  const sessionWent = (session: GymSessionRecord | null) => {
    if (!session) return;
    goneRef.current = session;
    sessionRef.current = null;
    setActiveSessionId(null);
    if (session.exercises !== undefined) draftRef.current = session.exercises;
  };
  /** An undo put the session back: the page is that session again. */
  const sessionBack = (session: GymSessionRecord | null) => {
    if (!session) return;
    goneRef.current = null;
    sessionRef.current = session.id;
    setActiveSessionId(session.id);
  };

  /*
   * Removing an exercise (P5). What is decided here is decided in the queue,
   * after every write before it: the tap that removes an exercise first takes
   * the focus from a field, and that blur may just have saved a set — or
   * made the draft a session. So what is stored is deleted and what is only
   * on the page goes from the page, as things stand when the removal's turn
   * comes; and the undo puts back exactly what went, read from what was
   * removed, never from the render (D131).
   */
  const removeExercise = (exerciseId: string, name: string) => {
    let removed: {
      sets: GymSetRecord[];
      line: GymSessionExerciseSnapshot | null;
      session: GymSessionRecord | null;
    } | null = null;
    let keptAt = -1;
    let kept: { exerciseId: string; name: string } | undefined;
    // Taken from «Als Nächstes» (block 4): the exercise on the stage stays
    // the one it is, and the undo puts the row back where it stood — only
    // an exercise removed from the stage returns to it.
    const onStage = currentId === exerciseId;
    if (!onStage && currentId !== null) setChosen(currentId);
    const forget = () => {
      keptRef.current = keptRef.current.filter((item) => item.exerciseId !== exerciseId);
    };
    const keepAgain = () => {
      if (!kept || keptRef.current.some((item) => item.exerciseId === exerciseId)) return;
      const next = [...keptRef.current];
      next.splice(Math.min(keptAt, next.length), 0, kept);
      keptRef.current = next;
    };

    void tap(`exercise:${exerciseId}`, async () => {
      keptAt = keptRef.current.findIndex((item) => item.exerciseId === exerciseId);
      kept = keptRef.current[keptAt];
      const id = sessionRef.current;
      if (id) {
        removed = await removeExerciseFromSession(id, exerciseId);
        sessionWent(removed.session);
      } else {
        // Nothing stored yet: the line leaves the draft.
        const line = draftRef.current.find((entry) => entry.exerciseId === exerciseId) ?? null;
        draftRef.current = draftRef.current
          .filter((entry) => entry.exerciseId !== exerciseId)
          .map((entry, order) => ({ ...entry, order }));
        removed = { sets: [], line, session: null };
      }
      forget();
    }).then((ok) => {
      const what = removed;
      if (!ok || !what) return;
      setChosen((now) => (now === exerciseId ? null : now));
      offerUndo(t('gym.removed.exercise', { exercise: name }), () => {
        void run(async () => {
          keepAgain();
          // The session as it is now: a draft may have become one since, and
          // a session the removal emptied comes back as itself (D137).
          const id = sessionRef.current ?? what.session?.id ?? null;
          if (id) {
            try {
              await restoreExercise(id, what.sets, what.line, undefined, what.session);
            } catch (refused) {
              // Refused, the exercise stays off the page — decided in the
              // write's own turn, before what Back kept follows it.
              forget();
              throw refused;
            }
            sessionBack(what.session);
          } else if (what.line && !draftRef.current.some((entry) => entry.exerciseId === exerciseId)) {
            const next = [...draftRef.current];
            next.splice(Math.min(what.line.order, next.length), 0, what.line);
            draftRef.current = next.map((entry, order) => ({ ...entry, order }));
          }
        }).then((stored) => {
          if (stored && onStage) setChosen(exerciseId);
          undone(stored);
        });
      });
    });
  };

  /** Removing a set (P5): the undo puts back the set as it was stored when it went. */
  const removeOneSet = (setId: string, number: number, name: string) => {
    let removed: RemovedSet | undefined;
    void tap(`set:${setId}`, async () => {
      removed = await removeSet(setId);
      sessionWent(removed?.session ?? null);
    }).then((ok) => {
      const what = removed;
      if (!ok || !what) return;
      offerUndo(t('gym.removed.set', { number, exercise: name }), () => {
        void run(async () => {
          await restoreSet(what.set, undefined, what.session);
          sessionBack(what.session);
        }).then(undone);
      });
    });
  };

  /*
   * Sorting the workout (K9, contract §10): the order the user dragged
   * «Als Nächstes» into, decided in the queue like every change. A planned
   * workout stores it in its own snapshot — the plan is never touched — and
   * a draft in its lines; a free workout's order is the page's, and the
   * session is told of it with every write (D245).
   */
  const orderExercises = (order: string[]) => {
    // The exercise on the stage stays the one it is.
    if (currentId !== null) setChosen(currentId);
    const sorted = <T,>(list: readonly T[], idOf: (item: T) => string): T[] =>
      list
        .map((item, at) => ({ item, at: order.indexOf(idOf(item)) === -1 ? order.length + at : order.indexOf(idOf(item)) }))
        .sort((a, b) => a.at - b.at)
        .map(({ item }) => item);
    void run(async () => {
      const id = sessionRef.current;
      // A planned workout's lines; a free one's order follows from the
      // page's when this write has gone through (`storeFreeOrder`).
      if (id && !freeNow.current) await orderSessionExercises(id, order);
      keptRef.current = sorted(keptRef.current, (item) => item.exerciseId);
      draftRef.current = sorted(draftRef.current, (entry) => entry.exerciseId).map((entry, at) => ({ ...entry, order: at }));
    });
  };

  /** The other exercises of the workout as their rows say them. */
  const listed = (entries: SessionExercise[]): ListedExercise[] =>
    entries.map((entry) => {
      const timed = (entry.exercise.loadType ?? 'external') === 'timed';
      const unitWord = timed ? t('workout.unit.seconds') : weights.label(entry.unit ?? weights.unit);
      const count = entry.lastRecorded?.sets.length ?? 0;
      return {
        id: entry.exercise.id,
        name: namer.name(entry.exercise.id, entry.exercise.name),
        groups: groupsOf(entry.shares),
        meta:
          entry.sets.length > 0
            ? t(entry.sets.length === 1 ? 'workout.sets.one' : 'workout.sets.many', { count: entry.sets.length })
            : count > 0
              ? t('workout.planned', { count, unit: unitWord })
              : unitWord,
      };
    });
  const choose = (exerciseId: string) => {
    setProblem(null);
    setChosen(exerciseId);
  };
  const upNext = exercises.slice(index + 1);
  const before = exercises.slice(0, index);

  let card = null;
  let stageMain = null;
  if (current) {
    const entry = current;
    const exerciseId = entry.exercise.id;
    const name = namer.name(exerciseId, entry.exercise.name);
    const loadType = entry.exercise.loadType ?? 'external';
    const timed = loadType === 'timed';
    /** The unit of the row: chosen here, else the exercise's, else the setting's (K7). */
    const unit = units[exerciseId] ?? entry.unit ?? weights.unit;
    const rowKey = `${exerciseId}#${entry.sets.length}`;
    const start = rowStart(entry.sets, entry.lastRecorded);
    const open = editable && rowStandsOpen(entry.sets, entry.lastRecorded, asked.includes(rowKey));
    const rowTyped = typed[rowKey] ?? NOTHING_TYPED;
    const words = { t, weights };
    const lastText = (set: LastSet): string => {
      const kind = kindOf(loadType, set);
      const setUnit = set.weightUnit ?? unit;
      // The unit stands on the switch beside the line; a set typed in the
      // other one says its own.
      return enteredSetText({ loadType: kind, ...set, unit: setUnit }, words, kind !== 'timed' && setUnit !== unit);
    };
    const main = mainGroup(entry);
    const missing = problem?.row === rowKey ? problem.problem : null;
    /** The exercise set a record today: its muscle is lit in the window. */
    const holdsRecord = entry.sets.some((set) => entry.marks[set.id]?.kind === 'record');

    /** What the row shows grey where nobody typed: its start, in the row's unit — never read (D251). */
    const placeholder: RowPlaceholder = {
      load: start.grams === null ? '' : weights.format(start.grams, unit),
      reps: start.reps === null ? '' : String(start.reps),
      seconds: start.seconds === null ? '' : String(start.seconds),
    };
    const place = entry.sets.length;

    const store = (values: RowValues) =>
      void tap(`row:${rowKey}`, async () => {
        // The session as it is when the turn comes: where none is stored
        // the first set makes it, and a row confirmed twice — left, and its
        // check tapped — is one set (D131).
        const id = await ensureSession();
        await confirmRow({ sessionId: id, exerciseId, ...values, weightUnit: unit, place });
      }).then((stored) => {
        // The row is a set now, and what was typed for it is no draft: a
        // row that comes to stand at its place again — the set taken away —
        // starts like any other, and waits for its check (D241). Nor in
        // what Back kept, where Back landed while it was being stored.
        if (!stored) return;
        const without = (all: Record<string, RowTyped>) =>
          rowKey in all ? Object.fromEntries(Object.entries(all).filter(([key]) => key !== rowKey)) : all;
        setTyped(without);
        refile((kept) => ({ ...kept, typed: without(kept.typed) }));
      });
    /**
     * Confirms the row with what was typed (D251). `true` where the tap that
     * led here must go no further: something is missing, and the row says
     * what — or the question was raised (K6), which is answered first.
     */
    const confirm = (): boolean => {
      // A set that waits for its answer is not asked about twice: the sheet
      // takes the focus out of the row, and that is no second confirmation.
      if (doubted !== null) return false;
      // Only what was typed: what stands grey in a field is never read — but
      // a load typed as its grey number says is the grams of the set it came
      // from, never its rounded pounds read again (D130).
      const reading = readRow(loadType, rowTyped, unit, start.grams);
      if (!reading.ok) {
        setProblem({ row: rowKey, problem: reading.problem });
        return true;
      }
      setProblem(null);
      // Far above anything the exercise has seen: asked first, stored after
      // the answer (K6, O3).
      const doubt = doubtAbout(
        { loadType, ...reading.values, bodyweightGrams: bodyweight === null ? null : Math.round(bodyweight.kg * 1000) },
        entry.seen,
      );
      if (doubt !== null) {
        setDoubted({ row: rowKey, exerciseId, loadType, unit, values: reading.values, doubt });
        return true;
      }
      store(reading.values);
      return false;
    };
    keepAsked.current = () => {
      if (doubted === null) return;
      if (doubted.setId !== undefined) {
        const { setId, values } = doubted;
        const patch = loadType === 'timed' ? { seconds: values.seconds ?? 0 } : { weightGrams: values.weightGrams };
        void run(() => updateSet(setId, patch));
      } else if (doubted.row === rowKey) store(doubted.values);
    };
    /**
     * A done set corrected to a load far above the rest is asked about like
     * a new one; «Korrigieren» puts its row back as it is stored.
     */
    const change = (set: GymSetRecord, patch: { reps?: number; weightGrams?: number; seconds?: number }) => {
      const kind = kindOf(loadType, set);
      const next = { reps: set.reps, weightGrams: set.weightGrams, ...(set.seconds === undefined ? {} : { seconds: set.seconds }), ...patch };
      const doubt =
        patch.weightGrams === undefined && patch.seconds === undefined
          ? null
          : doubtAbout(
              { loadType: kind, ...next, bodyweightGrams: bodyweight === null ? null : Math.round(bodyweight.kg * 1000) },
              entry.seen,
            );
      if (doubt !== null) {
        setDoubted({ row: rowKey, exerciseId, loadType: kind, unit: set.weightUnit ?? unit, values: next, doubt, setId: set.id });
        return;
      }
      void run(() => updateSet(set.id, patch));
    };
    /**
     * The row was left (D237, D251). With every field it needs typed it
     * confirms itself, as if its check had been tapped. Half-typed, it says
     * what is missing, stores nothing, and the tap that left it goes no
     * further: a «Beenden» or another exercise would otherwise take what
     * was typed away unseen.
     *
     * **Once** (`heldOnce`): the next time the row is left with nothing
     * typed into it since, the tap goes through — nothing is stored,
     * nothing is said again, and what was typed stays in the row. Where a
     * tap takes no focus — an iPhone, a screen reader — the focus stays in
     * the field, and every tap after the first would leave the row again:
     * nothing could be reached, not «Zurück», not «Beenden». Typing into
     * the row holds the next leave again. The row's check is no leave, and
     * says what is missing every time.
     *
     * With nothing typed — or typed and emptied again — it waits and says
     * nothing.
     */
    const leave = (): boolean => {
      if (!anythingTyped(loadType, rowTyped)) return false;
      if (doubted === null && !readRow(loadType, rowTyped, unit, start.grams).ok) {
        if (heldOnce.current.has(rowKey)) return false;
        heldOnce.current.add(rowKey);
      }
      return confirm();
    };

    stageMain = (
      <div className="workout-stage__main">
        <div className="workout-stage__text">
          <h1 className="workout-stage__name">{name}</h1>
          {entry.shares.length > 0 ? (
            <>
              {/* The distribution a set is logged under (K2): every share,
                  each in its muscle's colour and by its name. */}
              <div className="workout-shares" aria-hidden="true">
                {entry.shares.map((share) => (
                  <i
                    key={share.muscle}
                    style={{ '--share': share.share, background: `var(${identityToken(share.muscle)})` } as CSSProperties}
                  />
                ))}
              </div>
              <ul className="workout-legend" aria-label={t('workout.distribution')}>
                {entry.shares.map((share) => (
                  <li key={share.muscle}>
                    <MuscleDot id={share.muscle} small />
                    {t('workout.share', { muscle: t(MUSCLE_LABEL_KEYS[share.muscle]), share: share.share })}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
        {main ? (
          <BodyWindow
            muscle={main}
            label={t(holdsRecord ? 'workout.body.record' : 'workout.body', { muscle: t(MUSCLE_LABEL_KEYS[main]) })}
            lit={holdsRecord}
            flash={holdsRecord && entry.sets.some((set) => freshRecords.includes(set.id)) ? flash : 0}
          />
        ) : null}
      </div>
    );

    card = (
      <section className="card workout-card" aria-label={name} data-exercise={exerciseId}>
        {/* What was done last time, and the unit of the sets: a hold that is
            new has neither, and then no head. */}
        <div className="workout-card__head" hidden={timed && !entry.lastRecorded?.sets.length}>
          <p className="workout-card__last">
            {entry.lastRecorded && entry.lastRecorded.sets.length > 0
              ? t('workout.last', { sets: entry.lastRecorded.sets.map(lastText).join(' · ') })
              : null}
          </p>
          {timed ? null : (
            <div className="workout-unit" role="group" aria-label={t('workout.unit')} data-of-row="">
              {(['kg', 'lb'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  className="workout-unit__option"
                  aria-pressed={unit === option}
                  aria-label={t(`unit.${option}.name`)}
                  disabled={!editable}
                  onClick={() => {
                    setProblem(null);
                    setUnits((all) => ({ ...all, [exerciseId]: option }));
                  }}
                >
                  <span className="workout-unit__word">{weights.label(option)}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {!editable ? (
          <p className="workout-card__closed" role="status">
            {t('gym.closed')}
          </p>
        ) : null}

        {entry.sets.map((set, at) => (
          <DoneSetRow
            key={`${set.id}:${rowVersion}`}
            set={set}
            number={at + 1}
            exerciseName={name}
            loadType={kindOf(loadType, set)}
            unit={set.weightUnit ?? unit}
            editable={editable}
            mark={entry.marks[set.id]}
            fresh={freshRecords.includes(set.id)}
            onPulsed={() => setFreshRecords((all) => all.filter((id) => id !== set.id))}
            onChange={(patch) => change(set, patch)}
            // Decided from the set as stored when the tap's turn comes,
            // like every action of this screen (D131).
            onToggleWarmUp={() => void tap(`mark:${set.id}`, () => toggleWarmUp(set.id))}
            onRemove={() => removeOneSet(set.id, at + 1, name)}
          />
        ))}

        {open ? (
          <OpenSetRow
            key={rowKey}
            number={entry.sets.length + 1}
            exerciseName={name}
            loadType={loadType}
            unit={unit}
            // A field holds what was typed and nothing else; what the row
            // started from stands grey in it, in the row's unit (D251). A
            // typed number keeps its number whatever the unit.
            load={rowTyped.load ?? ''}
            reps={rowTyped.reps ?? ''}
            seconds={rowTyped.seconds ?? ''}
            placeholder={placeholder}
            onType={(field, text) => {
              setProblem(null);
              // Typed into again: the next leave of a half-typed row is held again.
              heldOnce.current.delete(rowKey);
              setTyped((all) => ({ ...all, [rowKey]: { ...(all[rowKey] ?? NOTHING_TYPED), [field]: text } }));
            }}
            onConfirm={confirm}
            onLeave={leave}
          />
        ) : null}

        {/* What is still missing in the row that was tapped. */}
        <p className="workout-card__missing" role="status">
          {missing ? t(`workout.missing.${missing}`) : null}
        </p>

        {open ? (
          <p className="workout-card__hint">
            {/* What the grey numbers are (D251), or how a row is filled. */}
            {t(start.from === 'last' ? 'workout.hint.last' : start.from === 'previous' ? 'workout.hint.previous' : 'workout.first')}
          </p>
        ) : editable ? (
          <button
            type="button"
            className="workout-add"
            aria-label={t('gym.addSetFor', { exercise: name })}
            onClick={() => setAsked((all) => (all.includes(rowKey) ? all : [...all, rowKey]))}
          >
            <PlusIcon size={16} />
            {t('workout.set')}
          </button>
        ) : null}

        {/* Where the warm-up mark is, said until a set has been marked once (D175). */}
        {view.warmUpHint === true && editable && entry.sets.length > 0 ? (
          <p className="workout-card__hint">{t('gym.warmUp.hint')}</p>
        ) : null}

        {loadType === 'bodyweight' || loadType === 'assisted' ? (
          <BodyweightLine
            loadType={loadType}
            current={bodyweight?.kg ?? null}
            editable={editable}
            onOpen={() => setWeighing(true)}
          />
        ) : null}
      </section>
    );
  }

  const currentName = current ? namer.name(current.exercise.id, current.exercise.name) : null;

  return (
    <div className="workout" ref={root} role="dialog" aria-modal="true" aria-label={workoutName} tabIndex={-1}>
      {notice&&<div className="single-notice" role="status">
        <b>{w('newPR')} · {namer.name(notice.set.exerciseId,exercises.find(x=>x.exercise.id===notice.set.exerciseId)?.exercise.name??'')}</b>
        <span>{weights.format(notice.set.weightGrams,notice.set.weightUnit)} {notice.set.weightUnit}
        {notice.previous>0&&<em> +{weights.format(notice.set.weightGrams-notice.previous,notice.set.weightUnit)} {notice.set.weightUnit}</em>}</span>
      </div>}

      <div className="place__scroll workout__scroll" data-scroll-port>
        {/* The ground the content stands on; the port's own shows only beyond it (D252). */}
        <div className="place__ground">
        <header className="workout-stage">
          <div className="workout-stage__bar">
            <button type="button" className="stage-button" onClick={() => void close()} aria-label={t('common.back')}>
              <ChevronLeftIcon size={22} />
            </button>
            <div className="workout-stage__where">
              {/* A workout of another day says which (K11): it is reached
                  from «Letzte 7 Tage», and nothing else on it names its day. */}
              {day !== now ? (
                <p className="workout-stage__day" data-day={day}>
                  {formatWeekdayDate(language, day)}
                </p>
              ) : null}
              {/* Without an exercise the workout's name is the stage's title. */}
              {current ? (
                <p className="workout-stage__progress">
                  {t('workout.progress', { name: workoutName, current: index + 1, count: exercises.length })}
                </p>
              ) : null}
              {/* One mark per exercise: white where a set is saved, and for
                  the one on the stage. In words, it is the line above. */}
              {exercises.length > 1 ? (
                <span className="workout-stage__marks" aria-hidden="true">
                  {exercises.map((entry, at) => (
                    <i key={entry.exercise.id} data-on={entry.sets.length > 0 || at === index ? '' : undefined} />
                  ))}
                </span>
              ) : null}
            </div>
            <button type="button" className="workout-end" aria-label={t('workout.end.label')} onClick={() => void finish()}>
              {t('workout.end')}
            </button>
          </div>
          {stageMain ?? <h1 className="workout-stage__name workout-stage__name--alone">{workoutName}</h1>}
        </header>

        <div className="workout__body">
          {current ? (
            <>
              {card}
              <div className="workout__under">
                <button
                  type="button"
                  className="workout-link workout-link--quiet"
                  aria-label={t('gym.removeExercise', { exercise: currentName ?? '' })}
                  disabled={!editable}
                  onClick={() => removeExercise(current.exercise.id, currentName ?? '')}
                >
                  {t('workout.removeExercise')}
                </button>
              </div>
              <ExerciseList
                label={t('workout.next')}
                heading={editable && upNext.length > 1 ? t('workout.nextDrag') : undefined}
                rows={listed(upNext)}
                stamp={view}
                onChoose={choose}
                onOrder={
                  editable
                    ? (ids) => orderExercises([...exercises.slice(0, index + 1).map((entry) => entry.exercise.id), ...ids])
                    : undefined
                }
                onRemove={editable ? removeExercise : undefined}
              />
              <ExerciseList label={t('workout.before')} rows={listed(before)} stamp={view} onChoose={choose} />
            </>
          ) : (
            <section className="card">
              {!editable ? (
                <p className="workout-card__closed" role="status">
                  {t('gym.closed')}
                </p>
              ) : null}
              {/* «Übung hinzufügen» is the bar below, always in reach. */}
              <EmptyState title={t('gym.emptyTitle')} body={t('gym.emptyBody')} />
            </section>
          )}
        </div>
        </div>
      </div>

      <StageBand />

      <div className="workout__bar">
        <button type="button" className="workout-add-exercise" disabled={!editable} onClick={() => setPicking(true)}>
          <PlusIcon size={18} />
          {t('gym.addExercise')}
        </button>
      </div>

      {/* The one place a weight is entered — for the day of this workout.
          Stored, it closes; the sets are read again with the weight that
          counts for them now. */}
      <BodyweightSheet
        open={weighing}
        day={day}
        onClose={() => setWeighing(false)}
        onSaved={() => {
          setWeighing(false);
          void run(async () => setBodyweight(await bodyweightEntryFor(day)));
        }}
      />

      <DoubtSheet
        asked={doubted}
        onCorrect={() => {
          // Nothing is stored. A corrected set's row shows what is stored
          // again; a new set's row still holds what was typed, to correct.
          if (doubted?.setId !== undefined) setRowVersion((version) => version + 1);
          setDoubted(null);
        }}
        onKeep={() => {
          keepAsked.current();
          setDoubted(null);
        }}
      />

      <ExercisePicker
        open={picking}
        exercises={catalogue}
        taken={exercises.map((entry) => entry.exercise.id)}
        onClose={() => setPicking(false)}
        onAdd={addExercises}
        onCreate={createAndAdd}
      />
    </div>
  );
}
