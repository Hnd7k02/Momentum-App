import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useBackLayer } from '../../app/backLayer';
import { useDataVersion } from '../../app/useDataVersion';
import { useLoadable } from '../../app/useLoadable';
import { useToday } from '../../app/useToday';
import { LoadFailure } from '../../components';
import { ChevronLeftIcon } from '../../components/Icons';
import { MainButton } from '../../components/MainButton';
import { keepDraft, takeDraft } from '../../components/sheetDraft';
import { useToast, useToastLift } from '../../components/Toast';
import { adaptiveLab } from '../../core/food/adaptive';
import { CLOSE, energyOf, ageCovered, answered, fitted, gapOn, movedSince, STEPS, suggest, type Step } from '../../core/food/profile';
import type { BodyProfile } from '../../core/model/body';
import type { Goals } from '../../core/model/v5';
import { formatShortDate } from '../../i18n/format';
import { useT } from '../../i18n/I18nProvider';
import { useWords } from '../../i18n/v5';
import { loadOwnData, setGoals } from '../../storage/services/goalsService';
import { BodyweightSheet } from '../places/BodyweightSheet';
import { AdaptivePanel } from './Adaptive';
import { useFlow } from './context';
import { GoalQuestions } from './GoalFlow';
import { Compare, GoalNumbers, OwnCard, type Numbers } from './GoalNumbers';
import { ResultDetails, ResultNumbers } from './GoalResult';
import './goals.css';
import './goal-flow.css';

/**
 * The daily targets: four questions that lead to a suggestion, and the page
 * of the numbers themselves.
 *
 * It is one page of Food with steps of its own, and Back walks them one by
 * one. Nothing is written on the way: what was answered is kept in memory,
 * and stored together with the targets once they are taken over.
 */
type View = Step | 'result' | 'hand' | 'goals' | 'adaptive';

const DRAFT = 'own-data';
/** What was answered and not taken over yet. It is there for the next visit too, for as long as the app is open. */
function draft(): Partial<BodyProfile> {
  const kept = takeDraft<Partial<BodyProfile>>(DRAFT) ?? {};
  keepDraft(DRAFT, kept);
  return kept;
}
const isStep = (view: View): view is Step => (STEPS as readonly View[]).includes(view);

/** Back closes one step of the page. */
function BackStep({ back }: { back(): void }) {
  useBackLayer(true, back);
  return null;
}

export function GoalsPage() {
  const { page, data, write, home, back: leave } = useFlow();
  const { goal, day } = data;
  const { w, language } = useWords();
  const t = useT();
  const toast = useToast();
  const today = useToday();
  const year = Number(today.slice(0, 4));
  const { state, reload } = useLoadable(() => loadOwnData(goal && day), [goal && day], [useDataVersion()]);
  const own = state.status === 'ready' ? state.value : null;
  const kg = own?.weight?.kg ?? null;

  const [path, setPath] = useState<View[]>([
    page.adaptive && adaptiveLab ? 'adaptive' : goal && Object.keys(goal.targets).length ? 'goals' : 'aim',
  ]);
  const view = path[path.length - 1]!;
  const [answers, setAnswers] = useState(draft);
  useEffect(() => keepDraft(DRAFT, answers), [answers]);
  const [numbers, setNumbers] = useState<Numbers>(goal?.targets ?? {});
  const [byHand, setByHand] = useState<Numbers>({});
  const began = useRef<Numbers | null>(null);
  const [weighing, setWeighing] = useState(false);
  // The button was tapped while something was missing: now it is said.
  const [asked, setAsked] = useState(0);
  const ask = () => setAsked((times) => times + 1);
  // A number that is still being typed is not a wrong one.
  const [typing, setTyping] = useState(false);

  const merged = { ...own?.body, ...answers };
  const body = 'goalKg' in answers ? merged : fitted(merged, kg);
  // Consent belongs to this calculation only. A new day, a different weight
  // or an edited answer must never silently carry an earlier decision over.
  const [confirmed, setConfirmed] = useState<{ today: string; kg: number | null } | null>(null);
  const keepDate = confirmed?.today === today && confirmed.kg === kg;
  const suggestion = suggest(body, kg, year, today, keepDate);
  const walked = path.includes('result');
  const open = STEPS.find((step) => gapOn(step, body, kg, year, today, keepDate));
  const gap = isStep(view) ? gapOn(view, body, kg, year, today, keepDate) : null;

  const root = useRef<HTMLDivElement>(null);
  const places = useRef<number[]>([]);
  const depth = useRef(path.length);
  const port = () => root.current?.closest('.place__scroll');
  const go = (next: View) => {
    // An answer opened from the suggestion lies on top of it, so the way back is one step.
    const known = path.indexOf(next, Math.max(0, path.lastIndexOf('result')));
    if (known >= 0) places.current[known] = 0;
    else places.current[path.length - 1] = port()?.scrollTop ?? 0;
    setPath(known >= 0 ? path.slice(0, known + 1) : [...path, next]);
  };
  const back = () => (path.length > 1 ? setPath(path.slice(0, -1)) : leave());
  useLayoutEffect(() => {
    const el = port();
    if (el) el.scrollTop = path.length < depth.current ? (places.current[path.length - 1] ?? 0) : 0;
    depth.current = path.length;
    setAsked(0);
    root.current?.querySelector('h1')?.focus({ preventScroll: true });
  }, [view]);
  // What is missing is said under its control; every tap that asks for it brings it into sight.
  useEffect(() => {
    if (asked) root.current?.querySelector('[role=alert]')?.scrollIntoView?.({ block: 'nearest' });
  }, [asked]);
  // The keyboard takes half of the page: the field that is typed in stays in sight above the button.
  useEffect(() => {
    const show = () => {
      const field = document.activeElement;
      if (field instanceof HTMLInputElement && root.current?.contains(field)) field.scrollIntoView({ block: 'nearest' });
    };
    const screen = window.visualViewport;
    screen?.addEventListener('resize', show);
    return () => screen?.removeEventListener('resize', show);
  }, []);
  useToastLift('calc(var(--workout-bar-height) + var(--space-2))');

  const change = (answer: Partial<BodyProfile>) => {
    setConfirmed(null);
    setAsked(0);
    setAnswers((old) => ({ ...old, ...answer }));
  };
  const proceed = () => {
    if (gap) return ask();
    if (walked) return go(open ?? 'result');
    go(isStep(view) ? (STEPS[STEPS.indexOf(view) + 1] ?? 'result') : (open ?? 'result'));
  };

  const store = (targets: Goals['targets'], message: string, profile: Goals['profile'], mine?: BodyProfile) => {
    let undo = async () => {};
    write(
      async () => {
        undo = await setGoals({ id: day, targets, ...(profile && { profile }) }, mine);
      },
      () => {
        takeDraft(DRAFT);
        home();
        toast({
          message,
          action: {
            label: w('undo'),
            run: () => {
              keepDraft(DRAFT, answers);
              write(undo, undefined, true);
            },
          },
        });
      },
    );
  };
  // Vitamins are compared with the amounts for the sex named here, where the
  // user never chose and the amounts are for his age. A choice stays.
  const suggested = own && !own.body && body.birthYear && ageCovered(body.birthYear, year, 25) ? body.sex : undefined;
  const profile = goal?.profile ?? (walked ? suggested : undefined);
  const compare = (chosen: Goals['profile']) =>
    write(async () => {
      await setGoals({ id: day, targets: goal?.targets ?? {}, ...(chosen && { profile: chosen }) });
    });

  const typed = view === 'goals' ? numbers : byHand;
  const save = () => {
    const targets: Goals['targets'] = {};
    for (const name of ['kcal', 'protein', 'fat', 'carbs'] as const) {
      const value = typed[name];
      if (value === null || value === undefined) continue;
      if (!(value > 0 && value < 100000)) return ask();
      targets[name] = value;
    }
    if (targets.kcal) {
      const gap = energyOf(targets) - targets.kcal;
      if (gap > CLOSE || (targets.protein && targets.fat && targets.carbs && gap < -CLOSE)) {
        root.current?.querySelector('.goal-balance')?.scrollIntoView?.({ block: 'center' });
        return ask();
      }
    }
    if (!Object.keys(targets).length) return ask();
    if (view === 'goals' && sameTargets(targets, goal?.targets ?? {})) return home();
    store(targets, w('goalSaved'), profile, walked && !open ? answered(body) : undefined);
  };

  const from = day === today ? w('goalFromToday') : w('goalFrom').replace('{day}', formatShortDate(language, day, today));
  let head: ReactNode, content: ReactNode, foot: ReactNode;
  if (state.status === 'failed') {
    head = <Head title={w('daily')} back={back} />;
    content = <LoadFailure title={t('error.action')} onRetry={reload} />;
  } else if (view === 'adaptive') {
    head = <Head title={w('daily')} small={from} back={back} />;
    // Behind the build's own constant, or the lab's code ships with every build.
    content = adaptiveLab && <AdaptivePanel />;
  } else if (view === 'goals' || view === 'hand') {
    head = <Head title={w('daily')} small={from} back={back} />;
    content = (
      <>
        <GoalNumbers
          numbers={typed}
          change={(next) => {
            setAsked(0);
            (view === 'goals' ? setNumbers : setByHand)(next);
          }}
          need={(view === 'goals' ? suggest(own?.body ?? {}, kg, year, own?.body?.goalDate ? today : undefined) : suggestion)?.need ?? null}
          asked={asked > 0}
        />
        <Foot under>
          <MainButton onClick={save}>{w('saveGoals')}</MainButton>
        </Foot>
        {view === 'goals' && own && (
          <OwnCard body={own.body} kg={kg} moved={movedSince(own.then, kg)} start={() => go(own.body && !open ? 'result' : (open ?? 'aim'))} />
        )}
        {!walked && <Compare profile={goal?.profile} choose={compare} />}
        {view === 'goals' && adaptiveLab && day === today && (
          <Quiet onClick={() => go('adaptive')}>{language === 'de' ? 'Adaptiv' : 'Adaptive'}</Quiet>
        )}
        {view === 'goals' && (
          <Quiet onClick={() => store({}, w('goalRemoved'), goal?.profile)}>{w('goalRemove')}</Quiet>
        )}
      </>
    );
  } else if (view === 'result') {
    const need = suggestion?.kind === 'need' ? suggestion : null;
    head = (
      <header className="stage-header goal-stage goal-stage--result">
        <Bar back={back}>
          <h1 tabIndex={-1}>{w('resultTitle')}</h1>
        </Bar>
        <ResultNumbers suggestion={suggestion} />
      </header>
    );
    content = <ResultDetails body={body} kg={kg} suggestion={suggestion} compares={goal?.profile ? undefined : suggested} open={go} />;
    // What was typed stays for as long as the numbers it began with do.
    const hand = (start: Numbers) => {
      if (!began.current || !sameTargets(began.current, start)) setByHand(start);
      began.current = start;
      go('hand');
    };
    foot = (
      <Foot>
        <MainButton
          onClick={() =>
            suggestion?.kind === 'targets'
              ? store(suggestion.targets, w('goalSaved'), profile, answered(body))
              : need
                ? hand(goal?.targets ?? {})
                : proceed()
          }
        >
          {w(suggestion ? (need ? 'resultSelf' : 'resultTake') : 'next')}
        </MainButton>
        {suggestion?.kind === 'targets' && (
          <Quiet onClick={() => hand(suggestion.targets)}>{w('resultAdjust')}</Quiet>
        )}
      </Foot>
    );
  } else {
    const at = STEPS.indexOf(view);
    head = (
      <header className="stage-header goal-stage">
        <Bar back={back}>{!walked && <Progress at={at} />}</Bar>
        <h1 className="stage-header__title" tabIndex={-1}>
          {w(({ aim: 'aimTitle', about: 'aboutTitle', day: 'dayTitle', weight: 'weightTitle' } as const)[view])}
        </h1>
        {view === 'aim' && !walked && <p className="stage-header__subtitle">{w('goalWay')}</p>}
        {view === 'day' && <p className="stage-header__subtitle">{w('dayLead')}</p>}
      </header>
    );
    content = (
      <GoalQuestions
        step={view}
        body={body}
        weight={own?.weight ?? null}
        change={change}
        gap={gap && (asked || (gap.blocked && !typing)) ? gap : null}
        weigh={() => setWeighing(true)}
        keepDate={keepDate}
        toggleDate={() => {
          setAsked(0);
          setConfirmed(keepDate ? null : { today, kg });
        }}
      />
    );
    foot = (
      <Foot>
        <MainButton waits={!!gap} onClick={proceed}>
          {w(walked || at === STEPS.length - 1 ? 'goalOwnSee' : 'next')}
        </MainButton>
        {path.length === 1 && <Quiet onClick={() => go('hand')}>{w('goalByHand')}</Quiet>}
      </Foot>
    );
  }
  return (
    <div
      className="goal-page"
      data-view={view}
      ref={root}
      onFocus={(event) => setTyping(event.target.matches('input:not([type=radio])'))}
      onBlur={() => setTyping(false)}
    >
      {path.slice(1).map((_, i) => (
        <BackStep key={i} back={() => setPath((now) => now.slice(0, -1))} />
      ))}
      {head}
      <div key={view} className={view === 'adaptive' ? 'goal-body food-body' : 'goal-body'}>
        {content}
      </div>
      {foot}
      <BodyweightSheet open={weighing} silent onClose={() => setWeighing(false)} onSaved={() => setWeighing(false)} />
    </div>
  );
}

const sameTargets = (a: Numbers, b: Numbers) =>
  (['kcal', 'protein', 'fat', 'carbs'] as const).every((name) => a[name] === b[name]);

function Bar({ back, children }: { back(): void; children?: ReactNode }) {
  const { w } = useWords();
  return (
    <div className="goal-bar">
      <button type="button" className="stage-button" aria-label={w('prev')} onClick={back}>
        <ChevronLeftIcon size={22} />
      </button>
      {children}
    </div>
  );
}
function Head({ title, small, back }: { title: string; small?: string; back(): void }) {
  const { w } = useWords();
  return (
    <header className="food-head">
      <button type="button" className="stage-button" aria-label={w('prev')} onClick={back}>
        <ChevronLeftIcon size={22} />
      </button>
      <div>
        <h1 tabIndex={-1}>{title}</h1>
        {small && <small>{small}</small>}
      </div>
    </header>
  );
}
/** The page's one button, always in reach: at the foot, or on the keyboard while it is open. */
function Foot({ under = false, children }: { under?: boolean; children: ReactNode }) {
  return <footer className={under ? 'goal-foot goal-foot--under' : 'goal-foot'}>{children}</footer>;
}
function Quiet({ onClick, children }: { onClick(): void; children: ReactNode }) {
  return (
    <button type="button" className="button button--quiet button--block" onClick={onClick}>
      {children}
    </button>
  );
}
function Progress({ at }: { at: number }) {
  const { w } = useWords();
  return (
    <div className="goal-progress" role="img" aria-label={w('goalStep').replace('{n}', String(at + 1))}>
      {STEPS.map((step, i) => (
        <i key={step} data-done={i <= at ? '' : undefined} />
      ))}
    </div>
  );
}
