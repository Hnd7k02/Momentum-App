import { useRef, useState, type ReactNode } from 'react';
import { useWeights } from '../../app/useWeights';
import { useBackLayer } from '../../app/backLayer';
import { useToday } from '../../app/useToday';
import { useLoadable } from '../../app/useLoadable';
import { useDataVersion } from '../../app/useDataVersion';
import { useT } from '../../i18n/I18nProvider';
import { useWords } from '../../i18n/v5';
import { useToast, useToastLift } from '../../components/Toast';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, PlusIcon, SearchIcon } from '../../components/Icons';
import { LoadFailure } from '../../components';
import { createId } from '../../core/ids';
import { nowIso } from '../../core/clock';
import { catalogueEntry, exerciseDisplayName } from '../../core/gym/catalogue';
import type { Single, Series } from '../../core/gym/singles';
import { isValidDateKey, diffInDays } from '../../core/dates';
import { ensureExerciseCatalogue } from '../../storage/services/gymService';
import { attempts, loadSingles, pins, saveAttempt } from '../../storage/services/singles';
import { useTrainingLauncher } from '../gym/useTrainingLauncher';
import { ExerciseSearch } from './ExerciseSearch';
import './pr.css';

const dateText = (date: string) => date.split('-').reverse().join('.');
function Curve({ curve }: { curve: Single[] }) {
  const low = curve[0],
    high = curve[curve.length - 1];
  if (!low || !high) return null;
  const days = diffInDays(low.date, high.date);
  const points = curve.map((s, i) => ({
    x: curve.length === 1 ? 160 : 6 + 308 * (days ? diffInDays(low.date, s.date) / days : i / (curve.length - 1)),
    y:
      curve.length === 1
        ? 36
        : 61 - (50 * (s.weightGrams - low.weightGrams)) / (high.weightGrams - low.weightGrams),
  }));
  return (
    <svg className="pr-curve" viewBox="0 0 320 72" aria-hidden="true">
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        points={points.map((p) => p.x + ',' + p.y).join(' ')}
      />
      {points.map((p, i) => (
        <circle key={curve[i]!.id} cx={p.x} cy={p.y} r="4" />
      ))}
    </svg>
  );
}
function Figure({ value, change }: { value: string; change?: (v: string) => void }) {
  const { unit } = useWeights(),
    { w } = useWords();
  return (
    <div
      className="pr-figure"
      style={{ '--digits': Math.max(3, value.length - (/[.,]/.test(value) ? 0.55 : 0)) } as React.CSSProperties}
    >
      {change ? (
        <input
          aria-label={w('weight')}
          inputMode="decimal"
          maxLength={9}
          value={value}
          placeholder="–"
          onChange={(e) => change(e.target.value)}
        />
      ) : (
        <span>{value}</span>
      )}
      <small>{unit}</small>
    </div>
  );
}
type Mode = 'list' | 'history' | 'attempt' | 'won';
export default function Records({ onBack }: { onBack: () => void }) {
  const { w, language, n } = useWords(),
    t = useT(),
    today = useToday(),
    version = useDataVersion(),
    toast = useToast();
  const { format, parse, unit } = useWeights();
  useToastLift('90px');
  const { state, reload } = useLoadable(
    async () => {
      const exercises = await ensureExerciseCatalogue();
      return {
        ...(await loadSingles()),
        exercises: exercises.filter((e) => (e.loadType ?? 'external') === 'external'),
      };
    },
    [],
    [version],
  );
  const [id, select] = useState(''),
    [mode, go] = useState<Mode>('list'),
    [menu, show] = useState(false);
  const [edit, editing] = useState<Single>(),
    [source, setSource] = useState<Single>(),
    [history, view] = useState(''),
    [won, win] = useState<Single>();
  const [date, setDate] = useState(today),
    [raw, setRaw] = useState(''),
    [step, setStep] = useState(2500),
    [exact, setExact] = useState<number>();
  const [picking, setPicking] = useState(false);
  const [exercise, setExercise] = useState(''),
    busy = useRef(false);
  const launcher = useTrainingLauncher({
    date: source?.date ?? today,
    source,
    onClosed: () => {
      void reload();
    },
  });
  const down = useRef<{ x: number; y: number }>(),
    swiped = useRef(false);
  function close() {
    go('list');
    view('');
    show(false);
  }
  function back() {
    show(false);
    if (picking) {
      setPicking(false);
      return;
    }
    if (mode === 'attempt' && history) go('history');
    else if (mode === 'list') onBack();
    else close();
  }
  useBackLayer(!!history, close);
  useBackLayer(mode === 'attempt' || mode === 'won', back);
  useBackLayer(picking, () => setPicking(false));
  useBackLayer(menu, () => show(false));
  if (state.status === 'failed' || (state.status === 'ready' && state.refreshFailed))
    return <LoadFailure title={t('error.action')} onRetry={reload} />;
  if (state.status !== 'ready') return <div className="pr" aria-busy="true" />;
  const { exercises, rows, pin, latest, recent } = state.value;
  const bests = rows.filter((r): r is Series & { best: Single } => !!r.best);
  const total = bests.length;
  const shortcuts = !total
    ? (recent.length ? recent : ['ex_bench_press', 'ex_squat', 'ex_deadlift'])
        .filter((key) => !catalogueEntry(key)?.deprecated && exercises.some((e) => e.id === key))
        .slice(0, 3)
    : [];
  const searching = mode === 'attempt' && (picking || !exercise);
  const index = Math.max(
    0,
    bests.findIndex((r) => r.id === id),
  );
  const current = bests[index];
  const main = mode === 'list' ? current : rows.find((r) => r.id === (mode === 'history' ? history : exercise));
  const name = (key: string) =>
    exerciseDisplayName(key, exercises.find((e) => e.id === key)?.name ?? key, language);
  const label = main ? name(main.id) : '';
  const best = main?.best;
  const last = main && latest.get(main.id);
  const rule =
    last && last.reps > 1 && best && last.weightGrams > best.weightGrams ? (
      <p className="pr-rule">
        {w('lastWorkout')} · {format(last.weightGrams)} {unit} × {last.reps}
        <br />
        {w('oneRule')}
      </p>
    ) : (
      <p className="pr-rule">1RM · {w('one')}</p>
    );
  const grams = exact ?? (/^[0-9]+([.,][0-9]{1,3})?$/.test(raw) ? parse(raw) : null);
  const valid = grams !== null && grams > 0 && grams <= 1e7 && isValidDateKey(date) && date <= today && !!exercise;
  const previous =
    main?.timeline
      .filter(
        (s) =>
          s.id !== edit?.id &&
          s.success &&
          (s.date < date || (s.date === date && (!edit || s.createdAt < edit.createdAt))),
      )
      .reduce((m, s) => Math.max(m, s.weightGrams), 0) ?? 0;
  function move(d: number) {
    if (total > 1) select(bests[(index + d + total) % total]!.id);
  }
  function details(key: string) {
    select(key);
    view(key);
    go('history');
  }
  function weight(g: number) {
    setExact(g);
    setRaw(g ? format(g) : '');
  }
  function choose(key: string) {
    setExercise(key);
    const high = rows.find((r) => r.id === key)?.best;
    weight(high ? high.weightGrams + step : 0);
  }
  function attempt(row?: Single, key?: string) {
    setPicking(false);
    editing(row);
    setDate(row?.date ?? today);
    choose(key ?? row?.exerciseId ?? main?.id ?? '');
    if (row) weight(row.weightGrams);
    go('attempt');
    show(false);
  }
  async function commit(action: () => Promise<unknown>, after: () => void) {
    if (busy.current) return;
    busy.current = true;
    try {
      await action();
      await reload();
      after();
    } catch {
      toast({ message: t('error.action') });
    } finally {
      busy.current = false;
    }
  }
  function save(success: boolean) {
    if (!valid || !grams) return;
    if (
      success &&
      main?.timeline.some((a) => a.id !== edit?.id && a.success && a.date === date && a.weightGrams === grams) &&
      !window.confirm(w('duplicate'))
    )
      return;
    const a = {
      id: edit?.id ?? createId('single'),
      exerciseId: exercise,
      date,
      weightGrams: grams,
      success,
      createdAt: edit?.createdAt ?? nowIso(),
    };
    void commit(
      () => saveAttempt(a),
      () => {
        select(exercise);
        if (!edit && success && grams > (best?.weightGrams ?? 0)) {
          win({ ...a, record: true, previous: best?.weightGrams });
          go('won');
        } else {
          toast({ message: w('saved') });
          if (history) {
            view(exercise);
            go('history');
          } else close();
        }
      },
    );
  }
  function head(title: string, action?: ReactNode) {
    return (
      <header className="pr-head">
        <button aria-label={t('common.back')} onClick={back}>
          {mode === 'attempt' ? <CloseIcon /> : <ChevronLeftIcon />}
        </button>
        <h1>{title}</h1>
        {action}
      </header>
    );
  }
  const options =
    best && main ? (
      <button onClick={() => show(!menu)} aria-expanded={menu} aria-label={w('menu')}>
        •••
      </button>
    ) : null;
  const favor = menu && main && (
    <button
      className="pr-option"
      onClick={() =>
        void commit(
          () => (pin === main.id ? pins.remove('pin') : pins.put({ id: 'pin', exerciseId: main.id })),
          () => {
            select('');
            show(false);
          },
        )
      }
    >
      {w(pin === main.id ? 'unpin' : 'pin')}
    </button>
  );
  const start = (
    <footer className={mode === 'list' && current ? 'pr-actions' : ''}>
      {mode === 'list' && current && (
        <button className="pr-find" onClick={() => attempt(undefined, '')}>
          <SearchIcon />
          {w('exerciseSearch')}
        </button>
      )}
      <button className="pr-primary" onClick={() => attempt()}>
        <PlusIcon />
        {w(main ? 'attempt' : 'first')}
      </button>
    </footer>
  );
  function list(row: Series) {
    return (
      <button key={row.id} className="pr-row" onClick={() => details(row.id)}>
        <span>
          {name(row.id)}
          <small>{row.best ? dateText(row.best.date) : w('failure')}</small>
        </span>
        <span>{row.best ? format(row.best.weightGrams) + ' ' + unit : '–'}</span>
        <ChevronRightIcon />
      </button>
    );
  }
  const gain = (amount: number) =>
    amount > 0 ? '+' + format(amount) + ' ' + unit : amount < 0 ? '−' + format(-amount) + ' ' + unit : '–';
  const gap = won?.previous ? won.weightGrams - won.previous : 0;
  return (
    <div className="place pr achievements-place">
      <div
        data-scroll-port
        className={'pr-scroll pr-' + (searching ? 'picker' : mode === 'list' ? 'overview' : mode)}
        key={searching ? 'picker' : mode}
      >
        {mode === 'won' && won ? (
          <>
            <div className="pr-brand">
              <b>Momentum</b>
              {dateText(won.date)}
            </div>
            <h1>
              <i />
              {w('newPR')}
            </h1>
            <h2>{name(won.exerciseId)}</h2>
            <Figure value={format(won.weightGrams)} />
            <div className="pr-comparison">
              <div>
                {w('before')}
                <strong>{won.previous ? format(won.previous) + ' ' + unit : '–'}</strong>
              </div>
              <div>
                {w('gain')}
                <strong>{gain(gap)}</strong>
              </div>
            </div>
            <footer>
              {w('one')}
              <button className="pr-primary" onClick={close}>
                {w('done')}
              </button>
            </footer>
          </>
        ) : searching ? (
          <>
            {head(w('choose'))}
            <ExerciseSearch
              exercises={exercises}
              rows={rows}
              recent={recent}
              choose={(key) => {
                if (key !== exercise) choose(key);
                setPicking(false);
              }}
            />
          </>
        ) : mode === 'attempt' ? (
          <>
            <div className="pr-stage">
              {head(w('attempt'))}
              <button className="pr-choice" onClick={() => setPicking(true)}>
                <span>{name(exercise)}</span>
                <SearchIcon />
              </button>
              <p>
                {w('current')} {previous ? format(previous) + ' ' + unit : '–'}
              </p>
              <Figure
                value={raw}
                change={(v) => {
                  setRaw(v);
                  setExact(undefined);
                }}
              />
              <strong>{grams && previous ? gain(grams - previous) : '–'}</strong>
            </div>
            <div className="pr-controls">
              <button aria-label="−" onClick={() => weight(Math.max(0, (grams ?? 0) - step))}>
                −
              </button>
              <div role="group" aria-label={w('step')}>
                {[1250, 2500, 5000].map((v) => (
                  <button key={v} aria-pressed={step === v} onClick={() => setStep(v)}>
                    {n(v / 1000, 2)}
                  </button>
                ))}
              </div>
              <button aria-label="+" onClick={() => weight((grams ?? 0) + step)}>
                +
              </button>
            </div>
            <div className="pr-row">
              {w('reps')}
              <span>1</span>
            </div>
            <label className="pr-row">
              {w('date')}
              <input type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <p>
              {w('filter')} {unit === 'lb' && w('step')}
            </p>
            <footer>
              <button className="pr-primary" disabled={!valid} onClick={() => save(true)}>
                {w('success')}
              </button>
              <button disabled={!valid} onClick={() => save(false)}>
                {w('failure')}
              </button>
              {edit && (
                <button
                  onClick={() => {
                    if (window.confirm(w('remove') + '?'))
                      void commit(
                        () => attempts.remove(edit.id),
                        () => {
                          close();
                          toast({
                            message: w('removed'),
                            action: {
                              label: w('undo'),
                              run: () =>
                                void commit(
                                  () =>
                                    attempts.put({
                                      id: edit.id,
                                      exerciseId: edit.exerciseId,
                                      success: edit.success,
                                      date: edit.date,
                                      createdAt: edit.createdAt,
                                      weightGrams: edit.weightGrams,
                                    }),
                                  () => {},
                                ),
                            },
                          });
                        },
                      );
                  }}
                >
                  {w('remove')}
                </button>
              )}
            </footer>
          </>
        ) : mode === 'history' ? (
          <>
            <div className="pr-stage">
              {head(w('history'), options)}
              {favor}
              <h2>{name(history)}</h2>
              {rule}
              {best && main && (
                <>
                  <Figure value={format(best.weightGrams)} />
                  <Curve curve={main.curve} />
                </>
              )}
            </div>
            {main?.timeline
              .slice()
              .reverse()
              .map((s) => (
                <button
                  className="pr-row"
                  key={s.id}
                  onClick={() => {
                    if (s.sessionId) {
                      setSource(s);
                      launcher.start(s.sessionId);
                    } else attempt(s);
                  }}
                >
                  <span>
                    {dateText(s.date)}
                    <small>{w(s.sessionId ? 'sourceSet' : 'edit')}</small>
                  </span>
                  <span>
                    {format(s.weightGrams)} {unit}
                  </span>
                  {s.success ? (
                    <strong>{s.record && s.previous ? gain(s.weightGrams - s.previous) : '–'}</strong>
                  ) : (
                    <small>{w('failure')}</small>
                  )}
                </button>
              ))}
            {start}
          </>
        ) : (
          <>
            <div className="pr-stage">
              {head(w('hall'), options)}
              {favor}
              {current ? (
                <>
                  <button
                    className="pr-slide"
                    onPointerDown={(e) => {
                      swiped.current = false;
                      down.current =
                        total > 1 && e.isPrimary && e.clientX > 20 && e.clientX < window.innerWidth - 20
                          ? { x: e.clientX, y: e.clientY }
                          : undefined;
                      if (down.current) e.currentTarget.setPointerCapture(e.pointerId);
                    }}
                    onPointerCancel={() => {
                      down.current = undefined;
                      swiped.current = true;
                    }}
                    onPointerUp={(e) => {
                      const origin = down.current;
                      down.current = undefined;
                      if (!origin) return;
                      const dx = e.clientX - origin.x,
                        dy = e.clientY - origin.y;
                      swiped.current = Math.hypot(dx, dy) > 12;
                      if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                        e.preventDefault();
                        move(e.key === 'ArrowLeft' ? -1 : 1);
                      }
                    }}
                    onClick={(e) => {
                      if (!swiped.current || !e.detail) details(current.id);
                    }}
                  >
                    <div key={current.id} className="pr-display">
                      <div className="pr-headings">
                        <h2>
                          <i />
                          {label}
                        </h2>
                        {bests
                          .filter((r) => r.id !== current.id)
                          .map((r) => (
                            <h2 aria-hidden="true" key={r.id}>
                              <i />
                              {name(r.id)}
                            </h2>
                          ))}
                      </div>
                      <Figure value={format(current.best.weightGrams)} />
                      <p className="pr-caption">
                        {dateText(current.best.date)}
                        {current.best.previous && (
                          <strong>{gain(current.best.weightGrams - current.best.previous)}</strong>
                        )}
                      </p>
                      <Curve curve={current.curve} />
                    </div>
                  </button>
                  {total > 1 && (
                    <div className="pr-indicator">
                      <button aria-label={w('previousExercise')} onClick={() => move(-1)}>
                        <ChevronLeftIcon />
                      </button>
                      <span aria-live="polite">
                        {index + 1} {w('of')} {total}
                      </span>
                      <button aria-label={w('nextExercise')} onClick={() => move(1)}>
                        <ChevronRightIcon />
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="pr-empty">
                  <p>1RM · {w('one')}</p>
                  <h2>{w('firstMark')}</h2>
                  <p>{w('howToStart')}</p>
                </div>
              )}
            </div>
            {shortcuts.length > 0 && (
              <div className="pr-shortcuts">
                <h2>{recent.length ? t('gym.picker.recent') : w('choose')}</h2>
                {shortcuts.map((key) => (
                  <button key={key} className="pr-row" onClick={() => attempt(undefined, key)}>
                    <span>{name(key)}</span>
                    <PlusIcon />
                  </button>
                ))}
              </div>
            )}
            {current && (
              <div className="pr-collection">
                <b>
                  {w('collection')} · {total}
                </b>
                {rule}
              </div>
            )}
            <div className="pr-list">{bests.slice(1).map(list)}</div>
            {rows.some((r) => !r.best) && (
              <details>
                <summary>{w('failedList')}</summary>
                {rows.filter((r) => !r.best).map(list)}
              </details>
            )}
            {start}
          </>
        )}
      </div>
      {launcher.overlay}
    </div>
  );
}
