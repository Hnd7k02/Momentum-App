import { catalogueEntry } from '../../core/gym/catalogue';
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
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from '../../components/Icons';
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
import { useWakeLock } from '../../app/useWakeLock';
import { useWeights } from '../../app/useWeights';
import { holdChanges } from '../../storage/changes';
import {
  addSessionExercise,
  confirmRow,
  bodyweightEntryFor,
  createExercise,
  ensureExerciseCatalogue,
  finishSession,
  loadDraftView,
  loadGymOverview,
  loadSession,
  newSession,
  orderSessionExercises,
  removeExerciseFromSession,
  removeSet,
  restoreExercise,
  restoreSet,
  sessionHasSetsOf,
  toggleWarmUp,
  updateSet,
  workoutWritable,
  type GymOverview,
  type NewExerciseInput,
  type RemovedExercise,
  type RemovedSet,
  type SessionDraft,
  type SessionExercise,
} from '../../storage/services/gymService';
import { getTrainingPlan } from '../../storage/services/trainingPlanService';
import { EditWindowError } from '../../storage/services/writeRule';
import { ExercisePicker } from '../gym/ExercisePicker';
import { useExerciseNamer } from '../gym/exerciseNames';
import { ExerciseList, type ListedExercise } from './ExerciseList';
import { BodyWindow } from './BodyWindow';
import { BodyweightSheet } from '../places/BodyweightSheet';
import { DoubtSheet, type Asked } from './DoubtSheet';
import { ExerciseHistory } from './ExerciseHistory';
import { barStep, insertedAfter, outlineOf, reordered, standingOf } from './exerciseState';
import { kindOf, lastSetsText, setsText } from './lastTime';
import {
  NOTHING_TYPED,
  anythingTyped,
  loadIsTapped,
  readRow,
  rowStandsOpen,
  rowStart,
  typeInto,
  typedGrams,
  workingSets,
  type RowPlaceholder,
  type RowProblem,
  type RowTyped,
  type RowValues,
} from './nextSet';
import { LOAD_STEP, REPS_STEP, SECONDS_STEP, fillRow, pillsFor, type Pill } from './pills';
import { DoneSetRow, OpenSetRow } from './SetRows';
import { WorkoutDone } from './WorkoutDone';
import '../../components/stage.css';
import './workout.css';

/**
 * The workout (WP4 block 3a, contract §10, `final-training`).
 *
 * ```
 *   the stage: back, «Push A · 2 von 6 erledigt», «Beenden» — the exercise's
 *              name, its distribution over the muscle groups, the body's window
 *   the card:  «Zuletzt: …», kg | lb, the sets, the row to confirm, its pills
 *   the lists: «Als Nächstes», «Erledigt» — a tap makes an exercise the one
 *              on the stage
 *   the bar:   what comes next: «Weiter: Latzug», «Training beenden», or
 *              «Übung hinzufügen»
 * ```
 *
 * **One exercise at a time.** Everything about it is on the stage and in
 * one card; the others stand in two lists by what is left to do. The lists,
 * the count at the head and the button at the foot read one answer
 * (`exerciseState.ts`).
 *
 * **A row starts empty, and last time stands grey in it** (D251). The row
 * a set is confirmed in shows what was done last time as its fields'
 * placeholders (`nextSet.ts`). Only the explicit check accepts a visible
 * suggestion (D281). Typed values and pills take precedence. Leaving the
 * field can store a fully typed set, never an untouched suggestion.
 * The unit stays local until the set is stored (K7).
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

/** What an exercise takes along when it leaves the workout, for its undo. */
interface TakenOut extends RemovedExercise {
  /** Its place on a free workout's page. */
  kept: { item: { exerciseId: string; name: string }; at: number } | null;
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

/** How long after a row was stored by leaving it a tap on its check still means that row. */
const CHECK_AFTER_LEAVING_MS = 1500;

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
  /** The exercise another one is chosen for: the search stands as a swap. */
  const [swapping, setSwapping] = useState<{ id: string; name: string; group: MuscleGroup | null } | null>(null);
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
  /** The row that was just stored by leaving it, and when: a check tapped right after means that row. */
  const storedByLeaving = useRef<{ row: string; at: number } | null>(null);
  /** What a tapped row is still missing, or waits for. */
  const [problem, setProblem] = useState<{ row: string; problem: RowProblem } | null>(null);
  /** The sentence is no use out of sight: a tap far down the page may have raised it. */
  const problemRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (problem !== null) problemRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [problem]);
  /**
   * The rows, by exercise and the number of its sets, that held a tap — for
   * what is missing (D251), or for their check — with nothing put into them
   * since: the next tap goes through.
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
  // Between two sets the display stays on.
  useWakeLock(doneSession === null);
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
    const standing = sessionRef.current;
    // An emptied workout may stand again: an undo in another window (D137).
    const id = standing ?? goneRef.current?.id;
    if (id) {
      const view = await loadSession(id);
      if (view) {
        if (!standing) [sessionRef.current, goneRef.current] = [id, null];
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
  /** What scrolls: the page of the exercise on the stage. */
  const port = useRef<HTMLDivElement>(null);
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
  // Back from the closing the page is new, and takes the focus as it did when it opened.
  const wasDone = useRef(false);
  useEffect(() => {
    if (doneSession === null && wasDone.current) root.current?.focus({ preventScroll: true });
    wasDone.current = doneSession !== null;
  }, [doneSession]);

  /*
   * Closing waits for the write in flight. Tapping «Beenden» with the
   * cursor still in a set's field saves that set on blur, a moment before
   * the tap lands; closing at once would let the host reload before the
   * set — and, for a draft, the session — was stored. Where that write
   * failed the workout stays open with what was typed; Back has kept it.
   */
  const failures = useRef(0);
  const close = async (byBack = false) => {
    if (closed.current) return;
    closed.current = true;
    const before = failures.current;
    await pending.current;
    if (!byBack && failures.current !== before) {
      closed.current = false;
      return;
    }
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
    leaveCorrection.current(null);
    void close(true);
  });
  /**
   * A corrected set is stored when its field is left. Back takes no focus
   * out of it, nor does a tap of a screen reader (D241): both leave it here.
   */
  const leaveCorrection = useRef((target: EventTarget | null): void => {
    const field = document.activeElement;
    const row = field instanceof HTMLInputElement ? field.closest('.workout-set--done') : null;
    if (row !== null && !(target instanceof Node && row.contains(target))) (field as HTMLInputElement).blur();
  });
  useEffect(() => {
    const onClick = (event: MouseEvent) => leaveCorrection.current(event.target);
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
  /** The history behind «Zuletzt», read when it is opened: a layer over this one. */
  const [history, setHistory] = useState<GymOverview | null>(null);
  useBackLayer(history !== null, () => setHistory(null));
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
   * Resolves `true` once stored, `false` when a rule refused it — or the
   * browser gave the write up, and that is said: the rows show what is
   * stored again. Whatever Back kept meanwhile follows what the write left,
   * stored or refused.
   */
  const failed = useRef((): void => undefined);
  failed.current = () => {
    failures.current += 1;
    toast({ message: t('error.action') });
    setRowVersion((version) => version + 1);
  };
  const run = useCallback(
    (operation: () => Promise<unknown>): Promise<boolean> => {
      const task = queue.current
        .then(operation)
        .then(storeFreeOrder)
        .then(
          () => true,
          (error: unknown) => {
            if (!(error instanceof EditWindowError)) failed.current();
            return false;
          },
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
   * Hands `write` the session a set goes to: the existing one, or the one
   * the draft becomes with this very set — then as `begins`, for the two are
   * stored together (`newSession`). Where none was stored the draft stays a
   * draft.
   */
  const intoSession = async (
    write: (session: { sessionId: string; begins?: GymSessionRecord }) => Promise<GymSetRecord | null>,
  ): Promise<void> => {
    if (sessionRef.current) {
      await write({ sessionId: sessionRef.current });
      return;
    }
    const gone = goneRef.current;
    const lines = draftRef.current.map((entry, order) => ({ ...entry, order }));
    // An emptied session comes back as itself, with the lines the draft has
    // now (D137); otherwise a free workout becomes a bare session, exactly as
    // one always was, and a planned one carries its draft as its snapshot.
    const begins = gone
      ? { ...gone, ...(gone.exercises === undefined ? {} : { exercises: lines }) }
      : await newSession(draftDate, undefined, free ? null : { planId: draft?.planId ?? null, exercises: lines });
    let set: GymSetRecord | null = null;
    // Named before it is stored, for whoever is told of its first set …
    sessionRef.current = begins.id;
    try {
      set = await write({ sessionId: begins.id, begins });
    } finally {
      // … and again after it: a reload meanwhile did not find it yet.
      sessionRef.current = set === null ? null : begins.id;
    }
    if (set === null) return;
    goneRef.current = null;
    setActiveSessionId(begins.id);
    // A screen that has already gone must not reopen the workout it left;
    // what Back kept of it goes with the session it has become once this
    // write is through (`run`).
    if (!closed.current) onSessionCreated?.(begins.id);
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
    const before = failures.current;
    await run(async () => {
      const id = sessionRef.current;
      if (!id || failures.current !== before) return;
      await finishSession(id);
      finished = id;
    });
    // Where that set, or the end itself, could not be stored, the workout stays.
    if (failures.current !== before) {
      finishing.current = false;
      return;
    }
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
    return (
      <WorkoutDone
        sessionId={doneSession}
        name={workoutName}
        free={freeMode}
        onBack={() => setDoneSession(null)}
        onClose={() => void close()}
      />
    );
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
  const current = exercises.find((entry) => entry.exercise.id === currentId) ?? null;
  const nameOf = (entry: SessionExercise): string => namer.name(entry.exercise.id, entry.exercise.name);

  /** The row a set is confirmed in: its key, what stands in it, and whether it stands at all. */
  const rowKey = current ? `${current.exercise.id}#${current.sets.length}` : '';
  const rowTyped = typed[rowKey] ?? NOTHING_TYPED;
  const open = current !== null && editable && rowStandsOpen(current.sets, current.lastRecorded, asked.includes(rowKey));

  /** The unit of the row: chosen here, else the exercise's, else the setting's (K7). */
  const rowUnit = units[current?.exercise.id ?? ''] ?? current?.unit ?? weights.unit;
  /** Every field stands typed, and no write is on its way: the workout was opened again after Back. */
  const typedAndWaiting = (): boolean => {
    if (current === null || tapping.current.has(`row:${rowKey}`)) return false;
    const loadType = current.exercise.loadType ?? 'external';
    return (
      anythingTyped(loadType, rowTyped) &&
      readRow(loadType, rowTyped, rowUnit, rowStart(current.sets, current.lastRecorded).grams).ok
    );
  };
  /**
   * A row that a pill filled waits for its check: leaving it stores nothing
   * (`leave`). So does one that Back kept. So that a set is not forgotten,
   * the first tap that would lead away from it is held and the row says why;
   * the next one goes through, and what stands in the row stays.
   */
  const heldForCheck = (): boolean => {
    if (!open || heldOnce.current.has(rowKey) || !(rowTyped.filled?.length || typedAndWaiting())) return false;
    heldOnce.current.add(rowKey);
    setProblem({ row: rowKey, problem: 'unconfirmed' });
    return true;
  };

  const end = () => {
    if (!heldForCheck()) void finish();
  };
  const add = () => {
    if (!heldForCheck()) setPicking(true);
  };
  /** Behind «Zuletzt», with the set that tap may just have saved. */
  const openHistory = () => {
    void queue.current.then(() => loadGymOverview(now)).then(setHistory, () => toast({ message: t('error.action') }));
  };

  const weighed = () => {
    setWeighing(false);
    void run(async () => setBodyweight(await bodyweightEntryFor(day)));
  };

  const toHead = () => {
    if (port.current) port.current.scrollTop = 0;
  };
  /** Puts an exercise on the stage, and the page at its head. */
  const putOnStage = (exerciseId: string) => {
    setProblem(null);
    setChosen(exerciseId);
    toHead();
  };
  const choose = (exerciseId: string) => {
    if (!heldForCheck()) putOnStage(exerciseId);
  };

  /**
   * One more exercise in the workout, directly after another one. Decided in
   * the queue: the first set may be making the draft a session right now,
   * and a line added to the draft after the session copied it would be lost.
   */
  const insertExercise = async (exercise: ExerciseRecord, after: string | null): Promise<void> => {
    const isAfter = (item: { exerciseId: string }) => item.exerciseId === after;
    const isIt = (item: { exerciseId: string }) => item.exerciseId === exercise.id;
    const id = sessionRef.current;
    if (freeNow.current) {
      // A free workout keeps it on the page with its open row; nothing is
      // stored until a set is (P6). Picking it twice changes nothing.
      if (!keptRef.current.some(isIt)) {
        keptRef.current = insertedAfter(keptRef.current, { exerciseId: exercise.id, name: exercise.name }, isAfter);
      }
    } else if (id) {
      // A plan session names its exercises itself; an added one is an
      // extra. The plan is never touched.
      await addSessionExercise(id, exercise.id, undefined, after);
    } else if (!draftRef.current.some(isIt)) {
      // A planned draft grows, and the session it becomes will carry this
      // line as an extra.
      const line = { exerciseId: exercise.id, name: exercise.name, order: 0, source: 'extra' as const };
      draftRef.current = insertedAfter(draftRef.current, line, isAfter).map((entry, order) => ({ ...entry, order }));
    }
  };

  /**
   * One or several (question 30): directly after the exercise on the stage,
   * in the order they were marked — added in the middle of a workout, an
   * exercise is what comes now. The first of them is the one to log.
   */
  const addExercises = (picked: readonly ExerciseRecord[]) => {
    setPicking(false);
    const first = picked[0];
    if (!first) return;
    void run(async () => {
      let after = currentId;
      for (const exercise of picked) {
        await insertExercise(exercise, after);
        after = exercise.id;
      }
    }).then((stored) => {
      if (stored) putOnStage(first.id);
    });
  };

  /** An exercise of the user's own is made, and then put where a picked one would be. */
  const createAnd = (input: NewExerciseInput, use: (exercise: ExerciseRecord) => void) => {
    void createExercise(input)
      .then(async (exercise) => {
        setCatalogue(await ensureExerciseCatalogue());
        use(exercise);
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
   * Taking an exercise out of the workout and putting it back (P5): one half
   * each of removing it, of swapping it and of their undo. What is decided
   * here is decided in the queue, after every write before it: the tap that
   * removes an exercise first takes the focus from a field, and that blur
   * may just have saved a set — or made the draft a session. So what is
   * stored is deleted and what is only on the page goes from the page, as
   * things stand when the removal's turn comes; and the undo puts back
   * exactly what went, read from what was removed, never from the render
   * (D131).
   */
  const forget = (exerciseId: string) => {
    keptRef.current = keptRef.current.filter((item) => item.exerciseId !== exerciseId);
  };
  const takeOut = async (exerciseId: string): Promise<TakenOut> => {
    const at = keptRef.current.findIndex((item) => item.exerciseId === exerciseId);
    const item = keptRef.current[at];
    const id = sessionRef.current;
    let removed: RemovedExercise;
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
    forget(exerciseId);
    return { ...removed, kept: item ? { item, at } : null };
  };
  const putBack = async (exerciseId: string, out: TakenOut): Promise<void> => {
    if (out.kept && !keptRef.current.some((item) => item.exerciseId === exerciseId)) {
      const next = [...keptRef.current];
      next.splice(Math.min(out.kept.at, next.length), 0, out.kept.item);
      keptRef.current = next;
    }
    // The session as it is now: a draft may have become one since, and a
    // session the removal emptied comes back as itself (D137).
    const id = sessionRef.current ?? out.session?.id ?? null;
    if (id) {
      try {
        await restoreExercise(id, out.sets, out.line, undefined, out.session);
      } catch (refused) {
        // Refused, the exercise stays off the page — decided in the
        // write's own turn, before what Back kept follows it.
        forget(exerciseId);
        throw refused;
      }
      sessionBack(out.session);
    } else if (out.line && !draftRef.current.some((entry) => entry.exerciseId === exerciseId)) {
      const next = [...draftRef.current];
      next.splice(Math.min(out.line.order, next.length), 0, out.line);
      draftRef.current = next.map((entry, order) => ({ ...entry, order }));
    }
  };

  const removeExercise = (exerciseId: string, name: string) => {
    let removed: TakenOut | null = null;
    // Taken from «Als Nächstes» (block 4): the exercise on the stage stays
    // the one it is, and the undo puts the row back where it stood — only
    // an exercise removed from the stage returns to it.
    const onStage = currentId === exerciseId;
    if (!onStage && currentId !== null) setChosen(currentId);
    void tap(`exercise:${exerciseId}`, async () => {
      removed = await takeOut(exerciseId);
    }).then((ok) => {
      const what = removed;
      if (!ok || !what) return;
      setChosen((now) => (now === exerciseId ? null : now));
      if (onStage) toHead();
      offerUndo(t('gym.removed.exercise', { exercise: name }), () => {
        void run(() => putBack(exerciseId, what)).then((stored) => {
          if (stored && onStage) putOnStage(exerciseId);
          undone(stored);
        });
      });
    });
  };

  /*
   * Another exercise in the place of one — the machine is taken. In this
   * workout only: a plan is never touched. Sets that were done stay with
   * the exercise they were done at, which then stays in the workout, and
   * the new one stands directly after it. One step in the queue, and one
   * undo for all of it.
   */
  const swapExercise = (before: { id: string; name: string }, exercise: ExerciseRecord) => {
    setSwapping(null);
    // Swapped in the list, the exercise on the stage stays the one it is.
    const onStage = currentId === before.id;
    if (!onStage && currentId !== null) setChosen(currentId);
    const hasSets = async (exerciseId: string): Promise<boolean> =>
      sessionRef.current !== null && (await sessionHasSetsOf(sessionRef.current, exerciseId));
    let out: TakenOut | null = null;
    void tap(`exercise:${before.id}`, async () => {
      await insertExercise(exercise, before.id);
      if (!(await hasSets(before.id))) out = await takeOut(before.id);
    }).then((ok) => {
      if (!ok) return;
      if (onStage) putOnStage(exercise.id);
      offerUndo(t('gym.swapped', { exercise: namer.name(exercise.id, exercise.name), before: before.name }), () => {
        const what = out;
        void run(async () => {
          if (what) await putBack(before.id, what);
          // A set done at the new one meanwhile keeps it in the workout.
          if (!(await hasSets(exercise.id))) await takeOut(exercise.id);
        }).then((stored) => {
          if (stored && onStage) putOnStage(before.id);
          undone(stored);
        });
      });
    });
  };
  const startSwap = (entry: SessionExercise) =>
    setSwapping({ id: entry.exercise.id, name: nameOf(entry), group: mainGroup(entry) });

  /** Removing a set (P5): the undo puts back the set as it was stored when it went. */
  const removeOneSet = (setId: string, number: number, name: string) => {
    // The exercise on the stage stays the one it is, whatever set is the latest now.
    if (currentId !== null) setChosen(currentId);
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

  /** What each exercise's state makes of the page: the two lists, the count, the button at the foot. */
  const outline = outlineOf(exercises, currentId);
  const step = editable ? barStep(outline, current, freeMode) : 'add';
  const words = { t, weights };
  /** The other exercises of the workout as their rows say them. */
  const listed = (entries: SessionExercise[]): ListedExercise[] =>
    entries.map((entry) => {
      const standing = standingOf(entry, false);
      return {
        id: entry.exercise.id,
        name: nameOf(entry),
        groups: groupsOf(entry.shares),
        meta: standing === 'done' ? setsText(workingSets(entry.sets), t) : '',
      };
    });

  let card = null;
  let stageMain = null;
  if (current) {
    const entry = current;
    const exerciseId = entry.exercise.id;
    const name = nameOf(entry);
    const loadType = entry.exercise.loadType ?? 'external';
    const timed = loadType === 'timed';
    const unit = rowUnit;
    const start = rowStart(entry.sets, entry.lastRecorded);
    const last = entry.lastRecorded?.sets ?? [];
    const lastSets = last.length === 0 ? null : lastSetsText(loadType, last, unit, words);
    const main = mainGroup(entry);
    /** A set of today went beyond last time: the muscle is lit in the window, for a record as for a repetition more. */
    const marked = entry.sets.map((set) => entry.marks[set.id]?.kind);
    const holdsRecord = marked.includes('record');
    const improved = holdsRecord || marked.includes('better');

    /** What the row shows grey where nobody typed: its start, in the row's unit — accepted only with the check (D281). */
    const placeholder: RowPlaceholder = {
      load: start.grams === null ? '' : weights.format(start.grams, unit),
      reps: start.reps === null ? '' : String(start.reps),
      seconds: start.seconds === null ? '' : String(start.seconds),
    };
    const place = entry.sets.length;

    const pills = pillsFor(loadType, start);
    const pillText = (pill: Pill): string => {
      if (pill === 'load') return t('workout.step.load', { load: weights.format(LOAD_STEP[unit], unit), unit: weights.label(unit) });
      if (pill === 'reps') return t('workout.step.repsOne', { count: REPS_STEP });
      if (pill === 'seconds') return t('workout.step.seconds', { count: SECONDS_STEP });
      return start.from === 'last' ? t('workout.pill.last') : t('workout.pill.previous', { number: place });
    };
    /** Puts something into the row, by the keypad or by a pill: what was missing is said again, and the next tap away is held again. */
    const put = (change: (typed: RowTyped) => RowTyped) => {
      setProblem(null);
      heldOnce.current.delete(rowKey);
      setTyped((all) => ({ ...all, [rowKey]: change(all[rowKey] ?? NOTHING_TYPED) }));
    };
    const waiting = problem?.row === rowKey ? problem.problem : null;
    const problemText =
      waiting === null
        ? null
        : waiting === 'empty'
          ? t('workout.missing.empty', { pill: pillText('same') })
          : waiting === 'unconfirmed'
            ? t('workout.missing.unconfirmed', { number: place + 1 })
            : t(`workout.missing.${waiting}`);

    const store = (values: RowValues) =>
      // The session as it is when the turn comes: where none is stored the
      // first set makes it, and a row confirmed twice — left, and its check
      // tapped — is one set (D131).
      void tap(`row:${rowKey}`, () =>
        intoSession((session) => confirmRow({ ...session, exerciseId, ...values, weightUnit: unit, place })),
      ).then((stored) => {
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
     * Confirms typed values, plus untouched suggestions on explicit confirmation (D281). Anything but `null` where
     * the tap that led here must go no further: something is missing, and the
     * row says what — or the question was raised (K6), which is answered first.
     */
    const confirm = (explicit = true): RowProblem | 'asked' | null => {
      // A set that waits for its answer is not asked about twice: the sheet
      // takes the focus out of the row, and that is no second confirmation.
      if (doubted !== null) return null;
      // Only the check accepts untouched suggestions. Never restore a cleared
      // field or overwrite a manually entered value (including a stepped pill).
      const confirmed = explicit && pills.length ? {
        load: rowTyped.load ?? placeholder.load,
        reps: rowTyped.reps ?? placeholder.reps,
        seconds: rowTyped.seconds ?? placeholder.seconds,
      } : rowTyped;
      const reading = readRow(loadType, confirmed, unit, start.grams);
      if (!reading.ok) {
        // Untouched, a row that a pill can fill says so instead.
        const untouched = pills.length > 0 && !anythingTyped(loadType, rowTyped);
        const missing = untouched ? 'empty' : reading.problem;
        setProblem({ row: rowKey, problem: missing });
        return missing;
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
        return 'asked';
      }
      store(reading.values);
      return null;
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
     * nothing. **A row whose last change was a tap on a pill is not stored
     * by leaving it**: a tap fills it before the set is done as easily as
     * after. It waits for its check (`heldForCheck`).
     */
    const leave = (): boolean => {
      if (!anythingTyped(loadType, rowTyped) || rowTyped.filled?.length) return false;
      if (doubted === null && !readRow(loadType, rowTyped, unit, start.grams).ok) {
        if (heldOnce.current.has(rowKey)) return false;
        heldOnce.current.add(rowKey);
      }
      const held = confirm(false) !== null;
      if (!held) storedByLeaving.current = { row: rowKey, at: performance.now() };
      return held;
    };

    stageMain = (
      <div className="workout-stage__main">
        <div className="workout-stage__text">
          <h1 className="workout-stage__name">{name}</h1>
          {entry.shares.length > 0 ? (
            <>
              {/* The distribution a set is logged under (K2): every share, in
                  the order of the names beneath and paler with each. A
                  muscle's own colour does not read on the violet. */}
              <div className="workout-shares" aria-hidden="true">
                {entry.shares.map((share) => (
                  <i key={share.muscle} style={{ '--share': share.share } as CSSProperties} />
                ))}
              </div>
              <ul className="workout-legend" aria-label={t('workout.distribution')}>
                {entry.shares.map((share) => (
                  <li key={share.muscle}>{t('workout.share', { muscle: t(MUSCLE_LABEL_KEYS[share.muscle]), share: share.share })}</li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
        {main ? (
          <BodyWindow
            key={exerciseId}
            muscle={main}
            label={t(holdsRecord ? 'workout.body.record' : improved ? 'workout.body.better' : 'workout.body', {
              muscle: t(MUSCLE_LABEL_KEYS[main]),
            })}
            lit={improved}
            flash={holdsRecord && entry.sets.some((set) => freshRecords.includes(set.id)) ? flash : 0}
          />
        ) : null}
      </div>
    );

    card = (
      <section className="card workout-card" aria-label={name} data-exercise={exerciseId}>
        {/* What was done last time, and the unit of the sets: a hold that is
            new has neither, and then no head. */}
        <div className="workout-card__head" hidden={timed && lastSets === null}>
          {lastSets === null ? (
            <span className="workout-card__last" />
          ) : (
            // The way to how the exercise has gone so far.
            <button
              type="button"
              className="workout-card__last"
              aria-label={`${t('workout.last', { sets: lastSets })}. ${t('workout.last.open', { exercise: name })}`}
              onClick={openHistory}
            >
              {t('workout.last', { sets: '' })}
              <span className="workout-card__sets">
                {lastSets}
                {'\u00a0'}
                <ChevronRightIcon size={14} />
              </span>
            </button>
          )}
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
                    // A typed number keeps its number; what a pill put there is a load, and is said in the other unit.
                    const grams = loadIsTapped(rowTyped) ? typedGrams(rowTyped.load ?? '', unit, start.grams) : null;
                    if (grams === null) return;
                    // To pounds and back is the plate it was: what two decimals lost is less than five grams.
                    const load = weights.format(grams === start.grams ? grams : Math.round(grams / 5) * 5, option);
                    setTyped((all) => ({ ...all, [rowKey]: { ...rowTyped, load } }));
                  }}
                >
                  <span className="workout-unit__word">{weights.label(option)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        {!timed && catalogueEntry(exerciseId)?.equipment === 'dumbbell' && (
          <small className="workout-hand">{weights.label(unit)} {t('workout.perHand')}</small>
        )}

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
            onRemove={() => {
              const left = storedByLeaving.current;
              storedByLeaving.current = null;
              // «Fertig», then the check: both confirm the row, and it is one set (D237).
              if (left?.row === `${exerciseId}#${at}` && performance.now() - left.at < CHECK_AFTER_LEAVING_MS) return;
              removeOneSet(set.id, at + 1, name);
            }}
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
            onType={(field, text) => put((all) => typeInto(all, field, text))}
            onConfirm={confirm}
            onLeave={leave}
          />
        ) : null}

        {/* The grey numbers made the row's own, by one tap (`pills.ts`). They
            belong to the row, and stay where they are whatever it says. */}
        {open && pills.length > 0 ? (
          <div className="workout-pills" role="group" aria-label={t('workout.pills')} data-of-row="">
            {pills.map((pill) => (
              <button
                key={pill}
                type="button"
                className="workout-pill"
                onClick={() =>
                  put((all) => fillRow(pill, all, { loadType, start, placeholder, unit, format: weights.format }))
                }
              >
                <span className="workout-pill__word">{pillText(pill)}</span>
              </button>
            ))}
          </div>
        ) : null}

        {/* What is still missing in the row that was tapped, or what it waits for. */}
        <p className="workout-card__missing" role="status" ref={problemRef}>
          {problemText}
        </p>

        {open ? (
          pills.length > 0 ? null : (
            <p className="workout-card__hint">{t('workout.first')}</p>
          )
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

  const currentName = current ? nameOf(current) : '';
  const addWord = t('gym.addExercise');
  const { next } = outline;
  /**
   * The bar's button is the page's main one only once the row is closed —
   * until then its check is — and the workout's end only once nothing is
   * left under «Als Nächstes».
   */
  const weight = !open && (step === 'next' || outline.open.length === 0) ? 'main' : 'tint';

  return (
    <div className="workout" ref={root} role="dialog" aria-modal="true" aria-label={workoutName} tabIndex={-1}>
      {notice&&<div className="single-notice" role="status">
        <b>{w('newPR')} · {namer.name(notice.set.exerciseId,exercises.find(x=>x.exercise.id===notice.set.exerciseId)?.exercise.name??'')}</b>
        <span>{weights.format(notice.set.weightGrams,notice.set.weightUnit)} {notice.set.weightUnit}
        {notice.previous>0&&<em> +{weights.format(notice.set.weightGrams-notice.previous,notice.set.weightUnit)} {notice.set.weightUnit}</em>}</span>
      </div>}

      <div className="place__scroll workout__scroll" data-scroll-port ref={port}>
        {/* The ground the content stands on; the port's own shows only beyond it (D252). */}
        <div className="place__ground">
        <header className="workout-stage">
          <div className="workout-stage__bar">
            <button
              type="button"
              className="stage-button"
              onClick={() => {
                if (!heldForCheck()) void close();
              }}
              aria-label={t('common.back')}
            >
              <ChevronLeftIcon size={22} />
            </button>
            <div className="workout-stage__where">
              {/* A workout of another day says which (K11): it is reached
                  from «Letzte 7 Tage», and nothing else on it names its day. */}
              {day !== now ? (
                <p className="workout-stage__day" data-day={day}>
                  {/* In two lines the day's number stays with its month. */}
                  {formatWeekdayDate(language, day).replace(/(\d\.?) /, '$1\u00a0')}
                </p>
              ) : null}
              {/* Without an exercise the workout's name is the stage's title. */}
              {current ? (
                <p className="workout-stage__progress">
                  <span className="workout-stage__plan">{workoutName}</span>{' '}
                  <span className="workout-stage__dot" aria-hidden="true">
                    ·
                  </span>{' '}
                  <span className="workout-stage__count">{t('workout.progress', { done: outline.doneCount, count: exercises.length })}</span>
                </p>
              ) : null}
              {/* One mark per exercise: white where it is done, half as
                  bright for the one on the stage. In words, it is the line
                  above. */}
              {exercises.length > 1 ? (
                <span className="workout-stage__marks" aria-hidden="true">
                  {exercises.map((entry, at) => (
                    <i
                      key={entry.exercise.id}
                      data-on={outline.standings[at] === 'done' ? '' : undefined}
                      data-now={entry === current ? '' : undefined}
                    />
                  ))}
                </span>
              ) : null}
            </div>
            <button type="button" className="workout-end" aria-label={t('workout.end.label')} onClick={end}>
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
                  className="workout-link"
                  aria-label={t('gym.swapExercise', { exercise: currentName })}
                  disabled={!editable}
                  onClick={() => startSwap(current)}
                >
                  {t('workout.swapExercise')}
                </button>
              </div>
              <ExerciseList
                label={t('workout.next')}
                heading={editable && outline.open.length > 1 ? t('workout.nextDrag') : undefined}
                rows={listed(outline.open)}
                stamp={view}
                onChoose={choose}
                onOrder={
                  editable
                    ? (ids) => orderExercises(reordered(exercises.map((entry) => entry.exercise.id), ids))
                    : undefined
                }
                onSwap={
                  editable
                    ? (id) => {
                        const entry = exercises.find((item) => item.exercise.id === id);
                        if (entry) startSwap(entry);
                      }
                    : undefined
                }
                onRemove={editable ? removeExercise : undefined}
              />
              <ExerciseList label={t('workout.done')} rows={listed(outline.done)} stamp={view} done onChoose={choose} />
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

      {/* What comes next, in reach of the thumb. */}
      <div className="workout__bar">
        {step === 'next' && next ? (
          <button type="button" className="workout-step" data-weight={weight} onClick={() => choose(next.exercise.id)}>
            {t('workout.nextExercise', { exercise: nameOf(next) })}
          </button>
        ) : null}
        {step === 'end' ? (
          <button type="button" className="workout-step" data-weight={weight} onClick={end}>
            {t('workout.end.label')}
          </button>
        ) : null}
        {step === 'next' || step === 'end' ? (
          <button type="button" className="workout-add-exercise workout-add-exercise--round" aria-label={addWord} onClick={add}>
            <PlusIcon size={22} />
          </button>
        ) : (
          <button
            type="button"
            className="workout-add-exercise"
            data-weight={step === 'add' ? undefined : weight}
            disabled={!editable}
            onClick={add}
          >
            <PlusIcon size={18} />
            {addWord}
          </button>
        )}
        {step === 'addOrEnd' ? (
          <button
            type="button"
            className="workout-step workout-step--beside"
            data-weight={weight === 'main' ? 'tint' : undefined}
            aria-label={t('workout.end.label')}
            onClick={end}
          >
            {t('workout.end')}
          </button>
        ) : null}
      </div>

      {/* The one place a weight is entered — for the day of this workout.
          Stored, it closes; and however it closes the sets are read again
          with the weight that counts for them now: one may have been taken
          away in it. */}
      <BodyweightSheet open={weighing} day={day} onClose={weighed} onSaved={weighed} />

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
        onCreate={(input, picked) => {
          setPicking(false);
          createAnd(input, (exercise) => addExercises([exercise, ...picked]));
        }}
      />
      {swapping ? (
        <ExercisePicker
          open
          exercises={catalogue}
          taken={exercises.map((entry) => entry.exercise.id)}
          swap={swapping}
          onClose={() => setSwapping(null)}
          onRemove={editable ? () => {
            setSwapping(null);
            removeExercise(swapping.id, swapping.name);
          } : undefined}
          onAdd={([exercise]) => {
            if (exercise) swapExercise(swapping, exercise);
          }}
          onCreate={(input) => {
            setSwapping(null);
            createAnd(input, (exercise) => swapExercise(swapping, exercise));
          }}
        />
      ) : null}

      {history && current ? (
        <ExerciseHistory
          overview={history}
          exerciseId={current.exercise.id}
          name={currentName}
          muscle={mainGroup(current)}
          // Read again, unless Back closed it meanwhile.
          onCorrected={() =>
            void loadGymOverview(now).then(
              (fresh) => setHistory((shown) => shown && fresh),
              () => toast({ message: t('error.action') }),
            )
          }
          onClose={() => setHistory(null)}
        />
      ) : null}
    </div>
  );
}
