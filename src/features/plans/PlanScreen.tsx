import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { catalogueEntry } from '../../core/gym/catalogue';
import { groupsOf } from '../../core/gym/distribution';
import type { ExerciseRecord, TrainingPlanRecord } from '../../core/model';
import { LoadFailure, LoadingBlocks } from '../../components';
import { MUSCLE_LABEL_KEYS } from '../../components/BodyRenderer';
import { GripIcon, PencilIcon, PlayIcon, PlusIcon } from '../../components/Icons';
import { PlaceScreen } from '../../components/Stage';
import { useToast } from '../../components/Toast';
import { moved, useRowDrag, useRowSwipe } from '../../components/rowGestures';
import { dropDraft, keepDraft, takeDraft } from '../../components/sheetDraft';
import { NEW_PLAN } from '../../app/route';
import { useDataVersion } from '../../app/useDataVersion';
import { useToday } from '../../app/useToday';
import { useT } from '../../i18n/I18nProvider';
import { createExercise, ensureExerciseCatalogue, type NewExerciseInput } from '../../storage/services/gymService';
import {
  createTrainingPlan,
  deleteTrainingPlan,
  duplicateTrainingPlan,
  getTrainingPlan,
  restoreTrainingPlan,
  updateTrainingPlan,
} from '../../storage/services/trainingPlanService';
import { ExercisePicker } from '../gym/ExercisePicker';
import { MuscleDot } from '../gym/MuscleRows';
import { useExerciseNamer } from '../gym/exerciseNames';
import { useTrainingLauncher } from '../gym/useTrainingLauncher';
import { RowMenuSheet } from './RowMenuSheet';
import { planCountText, sharesOf, suggestPlanName } from './planSummary';
import './plans.css';

/**
 * One plan (WP4 block 4, contract §15, mockup 04): a name and an ordered
 * list of exercises, at an address of its own under «Pläne».
 *
 * **Every change is stored at once.** There is no «Sichern»: the name is
 * stored when its field is left, a line when it is added, moved or taken
 * away. So nothing is lost by Back, and nothing is asked on the way out.
 *
 * - **The name is the field** — on the stage, with a pencil beside it. A
 *   plan that exists keeps its name: a field left empty goes back to it.
 * - **A line is dragged by its handle** to another place and **swiped to
 *   the left** to take it away, with «Rückgängig». Whoever does not drag
 *   taps the handle: «Nach oben», «Nach unten» and «Entfernen» stand there
 *   as buttons, and the arrow keys move a line (contract §13).
 * - **«Starten»** starts the plan as the card on «Pläne» does.
 * - «Plan löschen» deletes at once and offers «Rückgängig», like the swipe
 *   on its card — the same record comes back (D131).
 *
 * **A plan in the making is not stored** until it has a name and a first
 * exercise (`#/plans/new`); the stage says which of the two is missing.
 * From that moment it is a plan like any other and takes its own address.
 * **It begins with its exercises**: the search stands by itself, once, and
 * a plan nobody has named by then is named after what it trains
 * (`suggestPlanName`) — so choosing the exercises is all it takes. A name
 * that was typed stands, and any name can be changed on the stage.
 * What was typed into one that was left unfinished stands again the next
 * time «Neuer Plan» is tapped (`sheetDraft`: in memory, never stored).
 */
interface Line {
  exerciseId: string;
  /** The stored name, for the snapshot. Display goes through the catalogue. */
  name: string;
}

const DRAFT_KEY = 'plan:new';

const linesOf = (plan: TrainingPlanRecord): Line[] =>
  [...plan.exercises].sort((a, b) => a.order - b.order).map((line) => ({ exerciseId: line.exerciseId, name: line.name }));

/** Whether a plan says just that: its name, and the same exercises in the same order. */
const sameLines = (a: readonly Line[], b: readonly Line[]): boolean =>
  a.length === b.length && a.every((line, at) => line.exerciseId === b[at]!.exerciseId);

export function PlanScreen({
  planId,
  onBack,
  onStored,
  onGone,
}: {
  /** A plan's id, or `NEW_PLAN` for one in the making. */
  planId: string;
  onBack(): void;
  /** A plan in the making was stored: it takes the address of its id. */
  onStored(id: string): void;
  /** The address names a plan that does not exist. */
  onGone(): void;
}) {
  const t = useT();
  const toast = useToast();
  const today = useToday();
  const namer = useExerciseNamer();
  const launcher = useTrainingLauncher({ date: today, onClosed: () => undefined });

  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [stored, setStored] = useState<TrainingPlanRecord | null>(null);
  const [name, setName] = useState('');
  const [lines, setLines] = useState<Line[]>([]);
  const [exercises, setExercises] = useState<ExerciseRecord[]>([]);
  const [picking, setPicking] = useState(false);
  const [menu, setMenu] = useState<number | null>(null);
  const field = useRef<HTMLInputElement>(null);
  /** The search stands because a new plan begins with it, not because it was asked for. */
  const beganWithSearch = useRef(false);
  /** A name is being looked for: for that moment none is missing. */
  const [naming, setNaming] = useState(false);

  // What the queue reads when its turn comes: never the render a tap was made on.
  const storedRef = useRef<TrainingPlanRecord | null>(null);
  const nameRef = useRef('');
  const linesRef = useRef<Line[]>([]);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const alive = useRef(true);
  /** The plan was deleted from here: the screen that goes stores nothing and keeps nothing. */
  const goneRef = useRef(false);

  const show = (nextName: string, nextLines: Line[]) => {
    nameRef.current = nextName;
    linesRef.current = nextLines;
    setName(nextName);
    setLines(nextLines);
  };

  const load = useCallback(() => {
    setStatus('loading');
    if (planId === NEW_PLAN) {
      // Before anything is waited for: a letter typed into the name while the
      // catalogue is read must not be overwritten by what is shown afterwards.
      const draft = takeDraft<{ name: string; lines: Line[] }>(DRAFT_KEY);
      storedRef.current = null;
      setStored(null);
      show(draft?.name ?? '', draft?.lines ?? []);
    }
    void (async () => {
      const catalogue = await ensureExerciseCatalogue();
      if (!alive.current) return;
      setExercises(catalogue);
      if (planId === NEW_PLAN) {
        setStatus('ready');
        if (linesRef.current.length === 0) {
          beganWithSearch.current = true;
          setPicking(true);
        }
        return;
      }
      const plan = await getTrainingPlan(planId);
      if (!alive.current) return;
      if (!plan) {
        onGone();
        return;
      }
      storedRef.current = plan;
      setStored(plan);
      show(plan.name, linesOf(plan));
      setStatus('ready');
    })().catch(() => {
      if (alive.current) setStatus('failed');
    });
    // `onGone` is the host's and changes with its render; the plan is what is loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planId]);

  useEffect(() => {
    alive.current = true;
    // A plan in the making that has just been stored takes its own address:
    // it is the plan on screen already, and nothing is read again.
    if (storedRef.current !== null && storedRef.current.id === planId) return undefined;
    load();
    return undefined;
  }, [planId, load]);

  /** The plan as it is stored by now: it stands here too, but for what was changed on this screen since. */
  const follow = (before: TrainingPlanRecord, now: TrainingPlanRecord) => {
    storedRef.current = now;
    if (!alive.current) return;
    setStored(now);
    show(
      nameRef.current === before.name ? now.name : nameRef.current,
      sameLines(linesRef.current, linesOf(before)) ? linesOf(now) : linesRef.current,
    );
  };

  // What a toast put back after this screen was left and opened again stands here too.
  const version = useDataVersion();
  useEffect(() => {
    const known = storedRef.current;
    if (!known) return;
    queue.current = queue.current
      .then(() => getTrainingPlan(known.id))
      .then((plan) => {
        if (!plan || !alive.current || storedRef.current !== known) return;
        if (plan.name !== known.name || !sameLines(linesOf(plan), linesOf(known))) follow(known, plan);
      })
      .catch(() => undefined);
    // `follow` reads refs and nothing of a render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);

  // Closed without a choice, the search leaves the name as what comes next.
  // Only now: under the sheet the field was out of reach, and took no focus.
  useEffect(() => {
    if (picking || !beganWithSearch.current) return;
    beganWithSearch.current = false;
    if (linesRef.current.length === 0 && nameRef.current === '') field.current?.focus({ preventScroll: true });
  }, [picking]);

  /** Stores the plan as it stands when the write's turn comes. */
  const persist = () => {
    queue.current = queue.current
      .then(async () => {
        const plan = storedRef.current;
        const typed = nameRef.current.trim();
        const exercisesNow = linesRef.current;
        if (plan) {
          const change = {
            ...(typed !== '' && typed !== plan.name && { name: typed }),
            ...(!sameLines(linesOf(plan), exercisesNow) && { exercises: exercisesNow }),
          };
          // Nothing to store: a field that was only visited, a screen that is only left.
          if (Object.keys(change).length > 0) follow(plan, await updateTrainingPlan(plan.id, change));
          return;
        }
        // A plan is made with a name and a first exercise, and not before.
        if (typed === '' || exercisesNow.length === 0) return;
        const made = await createTrainingPlan({ name: typed, exercises: exercisesNow });
        storedRef.current = made;
        if (alive.current) {
          setStored(made);
          onStored(made.id);
        }
      })
      .catch(() => undefined);
    return queue.current;
  };

  /*
   * The screen goes (D241). Back takes no focus away — a popstate unmounts
   * the field without a blur — so a name typed and not left is stored here
   * like any other change: the screen stores every change at once (D239).
   *
   * And whether a plan in the making is still a draft is known only once
   * every write has had its turn: the one a blur asked for a moment ago may
   * still be on its way. So what was typed is kept at once, for the next new
   * plan, and dropped again if it turns out to be a plan — otherwise «Neuer
   * Plan» would open with the name and lines of a plan that exists, and the
   * next change would store it a second time.
   */
  useEffect(
    () => () => {
      alive.current = false;
      if (goneRef.current) return;
      const draft =
        storedRef.current === null && (nameRef.current.trim() !== '' || linesRef.current.length > 0)
          ? { name: nameRef.current, lines: linesRef.current }
          : null;
      if (draft) keepDraft(DRAFT_KEY, draft);
      void persist().then(() => {
        if (draft && storedRef.current !== null) dropDraft(DRAFT_KEY, draft);
      });
    },
    // `persist` reads refs and nothing of a render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const change = (nextLines: Line[]) => {
    show(nameRef.current, nextLines);
    void persist();
  };

  const leaveName = () => {
    // A plan that exists keeps its name: an emptied field goes back to it.
    if (storedRef.current && nameRef.current.trim() === '') show(storedRef.current.name, linesRef.current);
    else if (nameRef.current !== nameRef.current.trim()) show(nameRef.current.trim(), linesRef.current);
    void persist();
  };

  const move = (from: number, to: number) => change(moved(linesRef.current, from, to));

  /** The same line, in the place it stood in (D131) — unless it is there again. */
  const withLine = (all: readonly Line[], line: Line, index: number): Line[] | null => {
    if (all.some((entry) => entry.exerciseId === line.exerciseId)) return null;
    const next = [...all];
    next.splice(Math.min(index, next.length), 0, line);
    return next;
  };
  const putBack = (line: Line, index: number) => {
    if (alive.current) {
      const next = withLine(linesRef.current, line, index);
      if (next) change(next);
      return;
    }
    // The toast outlived its screen: the plan as it is stored by now takes the line back.
    queue.current = queue.current
      .then(async () => {
        if (!storedRef.current) return;
        await updateTrainingPlan(storedRef.current.id, (plan) => {
          const next = withLine(linesOf(plan), line, index);
          return next ? { exercises: next } : {};
        });
      })
      .catch(() => undefined);
  };

  const remove = (index: number) => {
    const line = linesRef.current[index];
    if (!line) return;
    change(linesRef.current.filter((_, position) => position !== index));
    toast({
      message: t('gym.removed.exercise', { exercise: namer.name(line.exerciseId, line.name) }),
      action: { label: t('toast.undo'), run: () => putBack(line, index) },
    });
  };

  const add = (picked: readonly ExerciseRecord[]) => {
    setPicking(false);
    const fresh = picked.filter((exercise) => !linesRef.current.some((line) => line.exerciseId === exercise.id));
    if (fresh.length === 0) return;
    show(nameRef.current, [...linesRef.current, ...fresh.map((exercise) => ({ exerciseId: exercise.id, name: exercise.name }))]);
    if (storedRef.current === null && nameRef.current.trim() === '') setNaming(true);
    // Asked when its turn comes, like the write after it: a name typed by then stands.
    queue.current = queue.current
      .then(async () => {
        if (storedRef.current !== null || nameRef.current.trim() !== '') return;
        const suggested = await suggestPlanName(linesRef.current, t);
        if (nameRef.current.trim() === '') show(suggested, linesRef.current);
      })
      .catch(() => undefined)
      .then(() => setNaming(false));
    void persist();
  };

  const createAndAdd = (input: NewExerciseInput, picked: readonly ExerciseRecord[]) => {
    // A choice was made; its exercise is in the plan a moment later.
    beganWithSearch.current = false;
    setPicking(false);
    void createExercise(input)
      .then(async (exercise) => {
        const catalogue = await ensureExerciseCatalogue();
        if (alive.current) setExercises(catalogue);
        add([...picked, exercise]);
      })
      // The sheet has gone with what was typed: a write that failed says so.
      .catch(() => toast({ message: t('error.action') }));
  };

  const duplicate = () => {
    const plan = storedRef.current;
    if (!plan) return;
    void queue.current
      .then(() => duplicateTrainingPlan(plan.id, t('plans.editor.duplicateName', { name: storedRef.current?.name ?? plan.name })))
      .then((copy) => toast({ message: t('plans.duplicated', { name: copy.name }) }))
      .catch(() => undefined);
  };

  const erase = () => {
    void queue.current.then(async () => {
      const plan = storedRef.current;
      if (!plan) return;
      await deleteTrainingPlan(plan.id);
      goneRef.current = true;
      onBack();
      toast({
        message: t('plans.deleted', { name: plan.name }),
        action: { label: t('toast.undo'), run: () => void restoreTrainingPlan(plan) },
      });
    });
  };

  const drag = useRowDrag({ count: lines.length, onMove: move, onMenu: setMenu });
  const swipe = useRowSwipe({ onRemove: remove });

  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  const making = stored === null;
  // The exercise first: with one, the plan has a name a moment later.
  const missing = !making || naming ? null : lines.length === 0 ? t('plans.editor.missingExercise') : name.trim() === '' ? t('plans.editor.missingName') : null;
  const title = name.trim() !== '' ? name.trim() : t('plans.editor.new');
  const menuLine = menu === null ? null : (lines[menu] ?? null);

  /** The equipment under a line's name, as its catalogue entry says; an own exercise says that it is one. */
  const equipmentOf = (exerciseId: string): string => {
    const entry = catalogueEntry(exerciseId);
    if (!entry) return t('plans.editor.ownExercise');
    if (entry.equipment) return t(`gym.equipment.${entry.equipment}` as const);
    return (entry.loadType ?? 'external') === 'external' ? '' : t('gym.equipment.bodyweight');
  };

  return (
    <>
      <PlaceScreen
        className="plan-place"
        title={title}
        heading={
          <>
            <h1 className="visually-hidden">{title}</h1>
            <label className="plan-name">
              <span className="visually-hidden">{t('plans.editor.name')}</span>
              <input
                ref={field}
                className="plan-name__field"
                value={name}
                placeholder={naming ? '' : t('plans.editor.name')}
                onChange={(event) => {
                  nameRef.current = event.target.value;
                  setName(event.target.value);
                }}
                onBlur={leaveName}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') event.currentTarget.blur();
                }}
                autoComplete="off"
                enterKeyHint="done"
                maxLength={60}
              />
              <PencilIcon size={18} className="plan-name__pencil" />
            </label>
          </>
        }
        subtitle={status === 'ready' ? (missing ?? planCountText(lines.length, t)) : undefined}
        onBack={onBack}
        trailing={
          stored && lines.length > 0 ? (
            <button type="button" className="stage-text-button" onClick={() => void queue.current.then(() => storedRef.current && launcher.startPlan(storedRef.current))}>
              <PlayIcon size={16} />
              {t('plans.editor.start')}
            </button>
          ) : null
        }
      >
        {status === 'failed' ? (
          <LoadFailure title={t('error.plans.title')} onRetry={load} />
        ) : status === 'loading' ? (
          <LoadingBlocks heights={[54, 54, 54]} />
        ) : (
          <>
            {lines.length > 0 ? (
              <>
                <h2 className="place__label">{t('plans.editor.exercisesDrag')}</h2>
                <ol
                  className="sort-rows plan-lines"
                  ref={(element) => {
                    drag.listRef.current = element;
                  }}
                  data-dragging={drag.dragging === null ? undefined : ''}
                >
                  {lines.map((line, index) => {
                    const label = namer.name(line.exerciseId, line.name);
                    const equipment = equipmentOf(line.exerciseId);
                    const groups = groupsOf(sharesOf(byId.get(line.exerciseId), line.exerciseId));
                    const offset = swipe.offset(index);
                    const style: CSSProperties | undefined =
                      offset !== 0 ? { transform: `translateX(${offset}px)` } : drag.rowStyle(index);
                    return (
                      <li
                        key={line.exerciseId}
                        className="sort-row plan-line"
                        data-row
                        data-exercise={line.exerciseId}
                        data-lifted={drag.dragging === index ? '' : undefined}
                        data-swiping={swipe.swiping === index ? '' : undefined}
                        style={style}
                        {...swipe.row(index)}
                      >
                        <button
                          type="button"
                          className="sort-row__grip plan-line__grip"
                          data-handle
                          aria-label={t('plans.editor.move', { exercise: label })}
                          {...drag.handle(index)}
                        >
                          <GripIcon size={16} />
                        </button>
                        <span className="plan-line__text">
                          <span className="plan-line__name">{label}</span>
                          {equipment ? <span className="plan-line__sub">{equipment}</span> : null}
                        </span>
                        <span className="plan-line__dots" aria-hidden="true">
                          {groups.map((group) => (
                            <MuscleDot key={group} id={group} small />
                          ))}
                        </span>
                        {/* The groups in words, for whoever does not see their dots. */}
                        <span className="visually-hidden">{groups.map((group) => t(MUSCLE_LABEL_KEYS[group])).join(', ')}</span>
                      </li>
                    );
                  })}
                </ol>
              </>
            ) : (
              <p className="plan-place__empty" role="status">
                {t('plans.editor.noExercises')}
              </p>
            )}
            <button type="button" className="plan-place__add" onClick={() => setPicking(true)}>
              <PlusIcon size={16} />
              {t('plans.editor.add')}
            </button>
            {lines.length > 1 ? <p className="plans-place__hint">{t('plans.editor.gestureHint')}</p> : null}
            {stored ? (
              <div className="plan-place__foot">
                <button type="button" className="text-button" onClick={duplicate}>
                  {t('plans.editor.duplicate')}
                </button>
                <button type="button" className="text-button text-button--quiet" onClick={erase}>
                  {t('plans.editor.delete')}
                </button>
              </div>
            ) : null}
          </>
        )}
      </PlaceScreen>

      <ExercisePicker
        open={picking}
        exercises={exercises}
        taken={lines.map((line) => line.exerciseId)}
        onClose={() => setPicking(false)}
        onAdd={add}
        onCreate={createAndAdd}
      />
      <RowMenuSheet
        open={menuLine !== null}
        title={menuLine ? namer.name(menuLine.exerciseId, menuLine.name) : ''}
        first={menu === 0}
        last={menu === lines.length - 1}
        onClose={() => setMenu(null)}
        onUp={() => {
          if (menu !== null) move(menu, menu - 1);
          setMenu(null);
        }}
        onDown={() => {
          if (menu !== null) move(menu, menu + 1);
          setMenu(null);
        }}
        onRemove={() => {
          const index = menu;
          setMenu(null);
          if (index !== null) remove(index);
        }}
      />
      {launcher.overlay}
    </>
  );
}
