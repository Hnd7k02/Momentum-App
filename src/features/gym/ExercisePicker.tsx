import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  MUSCLE_GROUPS,
  type ExerciseLoadType,
  type ExerciseRecord,
  type MuscleGroup,
} from '../../core/model';
import { Button, SHEET_INITIAL_FOCUS, Sheet } from '../../components';
import { MUSCLE_LABEL_KEYS } from '../../components/BodyRenderer';
import { CheckIcon, CloseIcon, PlusIcon, SearchIcon } from '../../components/Icons';
import { OnKeyboard } from '../../components/OnKeyboard';
import { catalogueEntry, type Equipment } from '../../core/gym/catalogue';
import { CUSTOM_GROUPS_MAX, customDistribution } from '../../core/gym/distribution';
import { findExercises, markedIn, otherName, searchableExercise, type SearchableExercise } from '../../core/gym/search';
import { useI18n, useT } from '../../i18n/I18nProvider';
import { recentExerciseIds, type NewExerciseInput } from '../../storage/services/gymService';
import { MuscleDot, ShareBar } from './MuscleRows';
import { useExerciseNamer } from './exerciseNames';
import './gym.css';

/**
 * Adding exercises (WP4 block 4, mockup 05, question 30).
 *
 * One field, two rows of filters and a list. The search finds an exercise
 * by its name, its muscle group, its equipment and its movement
 * (`core/gym/search.ts`, D171); the filters narrow what it found — to a
 * group an exercise trains primarily, and to a piece of equipment.
 *
 * - **Without a query the exercises logged most recently stand first**
 *   («Zuletzt genutzt», read from the sets), then all of them by name.
 * - **Several are added at once**: a tap marks a row, a second tap unmarks
 *   it, and the button at the foot says how many it adds. An exercise the
 *   plan or the workout holds already is shown as taken and is not offered
 *   a second time.
 * - **Why a row was found is in sight**: its second line names its
 *   equipment — «Zeit» too, for one that is held — and its groups.
 * - **Nothing found says what was searched for**, and makes the one action
 *   there is the main one: an exercise of the user's own, whose form
 *   starts with what was typed as its name.
 *
 * **An exercise of the user's own names one primary group and at most two
 * more** (O4, `customDistribution`), in the order they were chosen, and how
 * it is loaded; the card under the choice shows the distribution that
 * follows — 100, 70/30 or 60/20/20. Nobody types a percentage, and nothing
 * is inferred from the name: a wrong guess would quietly send a user's
 * work to the wrong part of the body.
 *
 * The sheet has a fixed height (contract §9), so the field does not jump
 * while the results change with every letter. Back keeps what was typed
 * and chosen (D187); every other way out empties it.
 *
 * **To swap an exercise of a workout** (`swap`) it is the same list with
 * less to do: the group of the exercise is chosen already — a name typed
 * looks through all of them — one tap takes a row, nothing is ticked, and
 * no keyboard rises over the list. What the workout holds already is left
 * out until it is searched for.
 */

/** How many of the exercises logged most recently stand first. */
const RECENT_SHOWN = 5;

/** The filters for equipment, in the order they stand; one without an exercise is left out. */
const EQUIPMENT_FILTERS: readonly Equipment[] = ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'ezBar', 'kettlebell', 'smith'];

const LOAD_TYPES: readonly {
  id: ExerciseLoadType;
  label: 'gym.load.external' | 'gym.load.bodyweight' | 'gym.load.assisted' | 'gym.load.timed';
}[] = [
  { id: 'external', label: 'gym.load.external' },
  { id: 'bodyweight', label: 'gym.load.bodyweight' },
  { id: 'assisted', label: 'gym.load.assisted' },
  // An exercise that is held (K8): its sets are seconds.
  { id: 'timed', label: 'gym.load.timed' },
];

/**
 * The group chosen for a swap may stand far to the right in its row: it is
 * brought into sight, once. Only the row is moved — `scrollIntoView` would
 * also move what holds the sheet, which is still on its way up.
 */
const inSight = (chip: HTMLElement | null): void => {
  const row = chip?.parentElement;
  if (!chip || !row) return;
  const own = chip.getBoundingClientRect();
  const around = row.getBoundingClientRect();
  row.scrollLeft += own.left + own.width / 2 - (around.left + around.width / 2);
};

interface Offered extends SearchableExercise {
  exercise: ExerciseRecord;
  timed: boolean;
}

export function ExercisePicker({
  open,
  exercises,
  taken = [],
  swap,
  onRemove,
  onClose,
  onAdd,
  onCreate,
}: {
  open: boolean;
  exercises: ExerciseRecord[];
  /** The exercise another one takes the place of, and the group it is chosen for. */
  swap?: { name: string; group: MuscleGroup | null };
  /** Only when editing the workout. The last exercise can still be removed here. */
  onRemove?: (() => void) | undefined;
  /** What the plan or the workout holds already: shown as taken, never added twice. */
  taken?: readonly string[];
  onClose(): void;
  /** The marked exercises, in the order they were marked — in a swap the one that was tapped. */
  onAdd(exercises: ExerciseRecord[]): void;
  /** A new exercise of the user's own — and what was marked before it was made. */
  onCreate(input: NewExerciseInput, picked: ExerciseRecord[]): void;
}) {
  const t = useT();
  const { language } = useI18n();
  const namer = useExerciseNamer();
  const [query, setQuery] = useState('');
  /** The group chosen by hand; `undefined` until one was. */
  const [chosenGroup, setGroup] = useState<MuscleGroup | null>();
  const [equipment, setEquipment] = useState<Equipment | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [primary, setPrimary] = useState<MuscleGroup | null>(null);
  const [others, setOthers] = useState<MuscleGroup[]>([]);
  const [loadType, setLoadType] = useState<ExerciseLoadType>('external');
  const nameRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  /** Back is closing the picker: its fields are kept. */
  const byBack = useRef(false);

  // What was logged most recently, read each time the search opens.
  useEffect(() => {
    if (!open) return undefined;
    let current = true;
    void recentExerciseIds(Number.POSITIVE_INFINITY)
      .then((ids) => {
        if (current) setRecent(ids);
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [open]);

  // Switching to the form inside the open sheet is the picker's own change
  // of view, so the picker moves the focus to the name itself (WP3, B1).
  useEffect(() => {
    if (creating) nameRef.current?.focus();
  }, [creating]);

  /**
   * Every exercise the user may pick, under the name they see it by. A
   * deprecated catalogue entry is not offered — it stays resolvable for
   * what already names it, and that is all (WP2 A2).
   */
  const offered = useMemo<Offered[]>(
    () =>
      exercises
        .filter((exercise) => !catalogueEntry(exercise.id)?.deprecated)
        .map((exercise) => ({
          ...searchableExercise(exercise, namer.name(exercise.id, exercise.name), language),
          exercise,
          timed: (exercise.loadType ?? 'external') === 'timed',
        })),
    [exercises, namer, language],
  );
  const byId = useMemo(() => new Map(offered.map((entry) => [entry.id, entry])), [offered]);

  const equipmentIs = (entry: Offered, wanted: Equipment): boolean =>
    wanted === 'bodyweight' ? entry.bodyweight || entry.equipment === 'bodyweight' : entry.equipment === wanted;
  const searching = query.trim().length > 0;
  // A swap begins with the exercise's own group — until a name is typed:
  // whoever looks for one exercise by its name looks everywhere.
  const group = chosenGroup === undefined ? (searching ? null : (swap?.group ?? null)) : chosenGroup;
  const passes = (entry: Offered): boolean =>
    (group === null || entry.primary.includes(group)) &&
    (equipment === null || equipmentIs(entry, equipment)) &&
    // In a swap what the workout holds already is in the way — until it is searched for.
    (!swap || searching || !taken.includes(entry.id));

  /** What answers the query, and whether it is only close to it (D271). */
  const found = useMemo(() => findExercises(offered, query, language, recent), [offered, query, language, recent]);
  const matches = useMemo(
    () => found.hits.filter(passes),
    // `passes` reads the two filters, and in a swap what is taken.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [found, group, equipment, swap ? taken : null],
  );
  const collator = useMemo(() => new Intl.Collator(language), [language]);
  /** Without a query: all of them by name. */
  const alphabetical = useMemo(
    () => (searching ? [] : [...matches].sort((a, b) => collator.compare(a.name, b.name))),
    [matches, searching, collator],
  );
  const recentEntries = searching
    ? []
    : recent
        .map((id) => byId.get(id))
        .filter((entry): entry is Offered => entry !== undefined && passes(entry))
        .slice(0, RECENT_SHOWN);
  const equipmentOffered = EQUIPMENT_FILTERS.filter((kind) => offered.some((entry) => equipmentIs(entry, kind)));

  /** «Kabel · Trizeps»: the equipment, «Zeit» for a hold, and the groups — after the other name it was found by. */
  const subOf = (entry: Offered): string => {
    const kind = entry.equipment
      ? t(`gym.equipment.${entry.equipment}` as const)
      : entry.bodyweight
        ? t('gym.equipment.bodyweight')
        : catalogueEntry(entry.id)
          ? null
          : t('plans.editor.ownExercise');
    const groups = (entry.primary.length > 0 ? entry.primary : entry.exercise.muscles).map((muscle) => t(MUSCLE_LABEL_KEYS[muscle]));
    return [otherName(entry, found.read, language), kind, entry.timed ? t('gym.load.timed') : null, groups.join(', ')].filter((part) => part).join(' · ');
  };

  /** The name with what was typed marked in it, where the name holds it. */
  const marked = (shown: string): ReactNode => {
    const ranges = markedIn(shown, found.read);
    return ranges.length === 0
      ? shown
      : ranges.map(([from, to], index) => (
          <Fragment key={from}>
            {shown.slice(index === 0 ? 0 : ranges[index - 1]![1], from)}
            <mark>{shown.slice(from, to)}</mark>
            {index === ranges.length - 1 ? shown.slice(to) : null}
          </Fragment>
        ));
  };

  const toggle = (id: string) =>
    setPicked((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));

  const row = (entry: Offered) => {
    const has = taken.includes(entry.id);
    const on = picked.includes(entry.id);
    return (
      <button
        key={entry.id}
        type="button"
        className="gym-picker__row"
        data-exercise={entry.id}
        aria-pressed={has || swap ? undefined : on}
        aria-disabled={has || undefined}
        onClick={() => {
          if (has) return;
          if (swap) onAdd([entry.exercise]);
          else toggle(entry.id);
        }}
      >
        <span className="gym-picker__text">
          <span className="gym-picker__name">{marked(entry.name)}</span>
          <span className="gym-picker__meta">{has ? t('gym.picker.taken', { detail: subOf(entry) }) : subOf(entry)}</span>
        </span>
        {swap ? null : (
          <span className="gym-picker__mark" data-on={on || has ? '' : undefined} aria-hidden="true">
            {on || has ? <CheckIcon size={16} /> : <PlusIcon size={16} />}
          </span>
        )}
      </button>
    );
  };

  const nothing = matches.length === 0 && (searching || group !== null || equipment !== null);
  /** What was searched is not here as it was typed: it is the name of an exercise of one's own. */
  const nameOwn = () => {
    if (searching && (nothing || found.similar) && name.trim() === '') setName(query.trim());
    setCreating(true);
  };

  const reset = () => {
    setQuery('');
    setGroup(undefined);
    setEquipment(null);
    setPicked([]);
    setCreating(false);
    setName('');
    setPrimary(null);
    setOthers([]);
    setLoadType('external');
  };

  const pickedExercises = (): ExerciseRecord[] =>
    picked.map((id) => byId.get(id)?.exercise).filter((exercise): exercise is ExerciseRecord => exercise !== undefined);

  /** One primary group; choosing it takes it out of the others. */
  const choosePrimary = (muscle: MuscleGroup) => {
    setPrimary(muscle);
    setOthers((current) => current.filter((entry) => entry !== muscle));
  };
  /** At most two more, in the order they were chosen (O4). */
  const full = others.length >= CUSTOM_GROUPS_MAX - 1;
  const toggleOther = (muscle: MuscleGroup) =>
    setOthers((current) =>
      current.includes(muscle) ? current.filter((entry) => entry !== muscle) : current.length >= CUSTOM_GROUPS_MAX - 1 ? current : [...current, muscle],
    );
  const distribution = primary === null ? null : customDistribution(primary, others);
  const complete = name.trim().length > 0 && primary !== null && distribution !== null;

  /** A finger on a filter looks through the list now: a phone's keyboard makes room for it. */
  const lookAround = () => {
    if (window.matchMedia?.('(pointer: coarse)').matches) searchRef.current?.blur();
  };
  /** While a name is typed and neither filter is set, a phone gives their room to what is found. */
  const idle = searching && group === null && equipment === null ? '' : undefined;
  const groupFilter = (value: MuscleGroup | null, label: string) => (
    <button
      key={value ?? 'all'}
      ref={swap && value !== null && value === swap.group ? inSight : undefined}
      type="button"
      className="filter-chip"
      aria-pressed={group === value}
      onClick={() => {
        setGroup(value);
        lookAround();
      }}
    >
      {value ? <MuscleDot id={value} small /> : null}
      {label}
    </button>
  );
  const equipmentFilter = (value: Equipment | null, label: string) => (
    <button
      key={value ?? 'all'}
      type="button"
      className="filter-chip"
      aria-pressed={equipment === value}
      onClick={() => {
        setEquipment(value);
        lookAround();
      }}
    >
      {label}
    </button>
  );

  return (
    <Sheet
      open={open}
      tall
      title={creating ? t('gym.picker.custom') : swap ? t('gym.picker.swapTitle', { exercise: swap.name }) : t('gym.picker.title')}
      onClose={() => {
        // Back keeps what was typed and marked (D187): it stands again when
        // the picker opens next — for as long as the workout or the plan it
        // was opened in. Every other way out empties it, as before.
        if (!byBack.current) reset();
        byBack.current = false;
        onClose();
      }}
      onBack={() => {
        byBack.current = true;
      }}
      footer={
        creating ? (
          <>
            <Button
              variant="primary"
              block
              disabled={!complete}
              onClick={() => {
                if (primary === null) return;
                onCreate({ name: name.trim(), muscles: [primary, ...others], primaryMuscles: [primary], loadType }, pickedExercises());
                reset();
              }}
            >
              {t(swap ? 'gym.picker.customSwap' : 'gym.picker.customSave')}
            </Button>
            {/* The way back to the list (D241): the form was a dead end, and
                its only way out — the cross — took the marked rows with it.
                What was typed in the form stays for the next look at it. */}
            <button type="button" className="text-button gym-picker__own" onClick={() => setCreating(false)}>
              {t('gym.picker.customBack')}
            </button>
          </>
        ) : (
          <>
            {swap || (nothing && picked.length === 0) ? null : (
              <Button
                variant="primary"
                block
                disabled={picked.length === 0}
                onClick={() => {
                  onAdd(pickedExercises());
                  reset();
                }}
              >
                {picked.length === 0 ? t('common.add') : t('gym.picker.addCount', { count: picked.length })}
              </Button>
            )}
            {nothing && picked.length === 0 ? (
              // Where nothing was found, this is the one thing to do.
              <Button
                variant="primary"
                block
                onClick={nameOwn}
              >
                {t('gym.picker.custom')}
              </Button>
            ) : swap && onRemove ? (
              <div className="gym-picker__own gym-picker__actions">
                <button type="button" className="text-button" onClick={nameOwn}>
                  {t('gym.picker.custom')}
                </button>
                <button type="button" className="text-button" onClick={onRemove}
                  aria-label={t('gym.removeExercise', { exercise: swap.name })}>
                  {t('rowMenu.remove')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="text-button gym-picker__own"
                onClick={nameOwn}
              >
                {t('gym.picker.customLink')}
              </button>
            )}
          </>
        )
      }
    >
      <OnKeyboard />
      {creating ? (
        <div className="gym-own">
          <input
            ref={nameRef}
            className="field"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t('gym.picker.customName')}
            aria-label={t('gym.picker.customName')}
            autoComplete="off"
            maxLength={60}
          />

          <div>
            <span className="gym-own__label" id="gym-own-load">
              {t('gym.load.title')}
            </span>
            <div className="filter-wrap" role="group" aria-labelledby="gym-own-load">
              {LOAD_TYPES.map((entry) => (
                <button key={entry.id} type="button" className="filter-chip" aria-pressed={loadType === entry.id} onClick={() => setLoadType(entry.id)}>
                  {t(entry.label)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="gym-own__label" id="gym-own-primary">
              {t('gym.picker.primary')}
            </span>
            <div className="filter-wrap" role="group" aria-labelledby="gym-own-primary">
              {MUSCLE_GROUPS.map((muscle) => (
                <button key={muscle} type="button" className="filter-chip" aria-pressed={primary === muscle} onClick={() => choosePrimary(muscle)}>
                  <MuscleDot id={muscle} small />
                  {t(MUSCLE_LABEL_KEYS[muscle])}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="gym-own__label" id="gym-own-others">
              {t('gym.picker.others')}
            </span>
            <div className="filter-wrap" role="group" aria-labelledby="gym-own-others">
              {MUSCLE_GROUPS.filter((muscle) => muscle !== primary).map((muscle) => (
                <button
                  key={muscle}
                  type="button"
                  className="filter-chip"
                  aria-pressed={others.includes(muscle)}
                  // A third is not taken: the label says «höchstens zwei».
                  aria-disabled={!others.includes(muscle) && full ? true : undefined}
                  onClick={() => toggleOther(muscle)}
                >
                  <MuscleDot id={muscle} small />
                  {t(MUSCLE_LABEL_KEYS[muscle])}
                </button>
              ))}
            </div>
          </div>

          {distribution ? (
            <div className="card gym-own__counts">
              <span className="gym-own__label">{t('gym.picker.counts')}</span>
              <ShareBar shares={distribution} />
              <ul className="gym-own__legend" aria-label={t('gym.picker.counts')}>
                {distribution.map((share) => (
                  <li key={share.muscle}>
                    <MuscleDot id={share.muscle} small />
                    {t('workout.share', { muscle: t(MUSCLE_LABEL_KEYS[share.muscle]), share: share.share })}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="gym-picker__empty">{t('gym.picker.primaryHint')}</p>
          )}
        </div>
      ) : (
        <>
          <div className="gym-search__head">
            <label className="gym-search__field">
              <SearchIcon size={18} />
              <input
                {...(swap ? {} : SHEET_INITIAL_FOCUS)}
                ref={searchRef}
                id="exercise-search"
                className="gym-search__input"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('gym.picker.placeholder')}
                aria-label={t('gym.picker.search')}
                autoComplete="off"
                enterKeyHint="search"
                onKeyDown={(event) => {
                  // «Suchen» on a phone's keyboard: the list is the answer
                  // already, so the key puts the keyboard away and shows it
                  // (D241). A keyboard with keys of its own goes on typing.
                  if (event.key === 'Enter' && window.matchMedia?.('(pointer: coarse)').matches) event.currentTarget.blur();
                }}
              />
              {query === '' ? null : (
                <button
                  type="button"
                  className="gym-search__clear"
                  aria-label={t('gym.picker.clear')}
                  // The field keeps the focus, and a phone its keyboard.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setQuery('');
                    searchRef.current?.focus();
                  }}
                >
                  <CloseIcon size={16} />
                </button>
              )}
            </label>
            <div className="filter-row" data-idle={idle} role="group" aria-label={t('gym.picker.filterGroup')}>
              {groupFilter(null, t('gym.picker.allGroups'))}
              {MUSCLE_GROUPS.map((muscle) => groupFilter(muscle, t(MUSCLE_LABEL_KEYS[muscle])))}
            </div>
            <div className="filter-row" data-idle={idle} role="group" aria-label={t('gym.picker.filterEquipment')}>
              {equipmentFilter(null, t('gym.picker.allEquipment'))}
              {equipmentOffered.map((kind) => equipmentFilter(kind, t(`gym.equipment.${kind}` as const)))}
            </div>
          </div>

          {nothing ? (
            <div className="gym-picker__empty" role="status">
              <p>{searching ? t('gym.picker.empty', { query: query.trim() }) : t('gym.picker.emptyFilter')}</p>
              <p>{t('gym.picker.emptyHint')}</p>
            </div>
          ) : searching ? (
            <section className="gym-picker__section" aria-label={t('gym.picker.results')}>
              <h3 className="gym-picker__group" role="status">
                {found.similar ? t('gym.picker.similar') : matches.length === 1 ? t('gym.picker.hitsOne') : t('gym.picker.hits', { count: matches.length })}
              </h3>
              <div className="card gym-picker__card">{matches.map(row)}</div>
            </section>
          ) : (
            <>
              {recentEntries.length > 0 ? (
                <section className="gym-picker__section" aria-labelledby="gym-picker-recent">
                  <h3 id="gym-picker-recent" className="gym-picker__group">
                    {t('gym.picker.recent')}
                  </h3>
                  <div className="card gym-picker__card">{recentEntries.map(row)}</div>
                </section>
              ) : null}
              <section className="gym-picker__section" aria-labelledby="gym-picker-all">
                <h3 id="gym-picker-all" className="gym-picker__group">
                  <span>{t('gym.picker.all')}</span>
                  <span aria-hidden="true">{t('gym.picker.byName')}</span>
                </h3>
                <div className="card gym-picker__card">{alphabetical.map(row)}</div>
              </section>
            </>
          )}
        </>
      )}
    </Sheet>
  );
}
