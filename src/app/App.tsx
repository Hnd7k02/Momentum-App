import { adaptiveLab } from '../core/food/adaptive';
import { native, send } from '../ios/bridge';
import { PublishWeek } from '../ios/Integration';
import { lazy, Suspense, useLayoutEffect, useRef, useEffect, useState } from 'react';
import { HomeScreen } from '../features/home/HomeScreen';
import Records from '../features/pr/Records';
import { MusclesScreen } from '../features/places/MusclesScreen';
import { PlansScreen } from '../features/places/PlansScreen';
import { PlanScreen } from '../features/plans/PlanScreen';
import { SettingsScreen } from '../features/places/SettingsScreen';
import { OnboardingFlow } from '../features/onboarding/OnboardingFlow';
import { PreviewStart } from '../features/backup/previewOnly';
import { I18nProvider, useT } from '../i18n/I18nProvider';
import { Button } from '../components';
import { ToastOutlet, ToastProvider } from '../components/Toast';
import type { StorageFailure } from '../storage/db';
import { registerServiceWorker, type UpdateHandle } from './serviceWorker';
import { layerDepth, useBackLayer } from './backLayer';
import { useDoubleTap } from './useDoubleTap';
import { isPreviewBuild } from './preview';
import { NEW_PLAN, useRoute } from './route';
import { useMomentum, type SettingsActions } from './useMomentum';
import { FirstName } from './firstName';
import { WeightUnitProvider } from './useWeights';
import { weightUnitOf } from '../core/gym/weight';
import type { AppConfiguration } from '../storage/services/configurationService';
import './appShell.css';
const FoodScreen = lazy(() => import('../features/food/FoodScreen'));

/**
 * The app once it is set up (WP4 block 1a, contract §15): Home, and the
 * places one tap from it — «Pläne» and «Hall of Fame» in the dock, the
 * settings at the top right, «Alle Muskelgruppen» from the card under the body.
 * There is no tab bar. Each place leaves the way it was entered (`leave`),
 * and the browser's Back walks the places visited.
 */
function MainApp({
  configuration,
  actions,
  update,
  actionFailed,
  onDismissFailure,
  onRehearseOnboarding,
}: {
  configuration: AppConfiguration;
  actions: SettingsActions;
  update: UpdateHandle | null;
  actionFailed: boolean;
  onDismissFailure(): void;
  /** Only in the preview: shows the onboarding as a rehearsal. */
  onRehearseOnboarding?: (() => void) | undefined;
}) {
  // A link carries only a destination. The local database decides whether
  // anything can be resumed, and reloading must not restart the camera.
  const [launch, setLaunch] = useState(() => new URLSearchParams(window.location.search).get('open'));
  const { place, plan, navigate, openPlan, leave } = useRoute(adaptiveLab || launch === 'scan' ? 'food' : 'home');
  useEffect(() => {
    if (launch && place !== (launch === 'scan' || launch === 'goals' ? 'food' : 'home')) setLaunch(null);
  }, [place, launch]);
  const [day, setDay] = useState<string | null>(null);
  const [entry, setEntry] = useState(0);
  useEffect(() => {
    if (!native) return;
    // A widget must not dismiss a draft, scanner, modal, or open workout.
    // Re-read the active workout from storage on each fresh Gym entry.
    const open = (event: Event) => {
      const target = (event as CustomEvent).detail;
      if (target !== 'gym' && target !== 'scan') return;
      if (place !== 'home' && place !== 'food') return;
      if (layerDepth(history.state) || document.querySelector('[aria-modal=true], .food-layer[hidden], .workout')) return;
      if (document.activeElement?.matches('input, select, textarea, [contenteditable=true]')) return;
      setDay(null);
      setLaunch(target);
      setEntry(id => id + 1);
      navigate(target === 'gym' ? 'home' : 'food', { replace: true });
    };
    window.addEventListener('momentum:open', open);
    void send({ action: 'ready' }).catch(() => undefined);
    return () => window.removeEventListener('momentum:open', open);
  }, [place, navigate]);
  const scroll = useRef({ home: 0, food: 0 });
  const main = useRef<HTMLElement>(null);
  /** The port of the place itself. What lies over it, a workout, has one too. */
  const ownPort = () => main.current?.querySelector<HTMLElement>('[data-scroll-port]');
  useLayoutEffect(() => {
    if (place !== 'home' && place !== 'food') return;
    const port = ownPort();
    if (port) port.scrollTop = scroll.current[place];
  }, [place]);
  const doubleTap = useDoubleTap();

  return (
    <div className="app" {...doubleTap}>
      {/* The outlet sits in the shell's flow above the banners, so the toast
          clears whichever of them is showing; Home lifts it above its dock. */}
      <ToastProvider>
        {native && <PublishWeek />}
        <main
          ref={main}
          className="app__content"
          onScrollCapture={({ target }) => {
            if ((place === 'home' || place === 'food') && target instanceof HTMLElement && target === ownPort())
              scroll.current[place] = target.scrollTop;
          }}
        >
          {place === 'food' && (
            <Suspense fallback={<div aria-busy="true" />}>
              <FoodScreen key={entry}
                openScanner={launch === 'scan'}
                openGoals={launch === 'goals'}
                position={scroll.current.food}
                day={day}
                setDay={setDay}
                gym={leave}
                settings={() => navigate('settings')}
              />
            </Suspense>
          )}
          {place === 'home' ? (
            <HomeScreen key={entry}
              resume={launch === 'gym'}
              onFood={() => navigate('food')}
              onOpenSettings={() => navigate('settings')}
              onOpenPlans={() => navigate('plans')}
              onOpenAchievements={() => navigate('achievements')}
              onOpenMuscles={() => navigate('muscles')}
            />
          ) : null}
          {place === 'plans' && plan === null ? (
            <PlansScreen onBack={leave} onOpenPlan={openPlan} onNewPlan={() => openPlan(NEW_PLAN)} />
          ) : null}
          {/* A plan has an address of its own under «Pläne» (contract §15). */}
          {place === 'plans' && plan !== null ? (
            <PlanScreen
              planId={plan}
              onBack={leave}
              onStored={(id) => openPlan(id, { replace: true })}
              onGone={() => navigate('plans', { replace: true })}
            />
          ) : null}
          {place === 'achievements' ? <Records onBack={leave} /> : null}
          {place === 'muscles' ? <MusclesScreen onBack={leave} /> : null}
          {place === 'settings' ? (
            <SettingsScreen
              configuration={configuration}
              actions={actions}
              onBack={leave}
              // Food opens on the page of the goals, as a widget opens it on the scanner.
              onOpenGoals={() => {
                setLaunch('goals');
                navigate('food', { layer: true });
              }}
              onRehearseOnboarding={onRehearseOnboarding}
            />
          ) : null}
        </main>
        <ToastOutlet />
        {actionFailed ? <ActionFailureBanner onDismiss={onDismissFailure} /> : null}
        {update ? <UpdateBanner onApply={update.apply} /> : null}
      </ToastProvider>
    </div>
  );
}

/**
 * Storage failed. Which failure it was decides what the user can do, so the
 * screen offers the action that actually helps rather than a dead end.
 */
function StorageProblem({ reason, onRetry }: { reason: StorageFailure; onRetry(): void }) {
  const t = useT();
  const body =
    reason === 'unavailable'
      ? t('error.storage.unavailable')
      : reason === 'newerData'
        ? t('error.storage.newer')
        : reason === 'blocked'
          ? t('error.storage.blocked')
          : t('error.storage.body');

  return (
    <div className="stage-placeholder">
      <p className="stage-placeholder__title">{t('error.storage.title')}</p>
      <p className="stage-placeholder__body">{body}</p>
      <div className="stage-placeholder__action">
        {reason === 'newerData' ? (
          <Button variant="primary" onClick={() => window.location.reload()}>
            {t('error.storage.reload')}
          </Button>
        ) : (
          <Button variant="secondary" onClick={onRetry}>
            {t('error.storage.retry')}
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * A change that did not get stored.
 *
 * The screen has already been put back on what is actually saved, so this
 * only has to say that the change did not take. It is an `alert` because it
 * contradicts what the user just did.
 */
function ActionFailureBanner({ onDismiss }: { onDismiss(): void }) {
  const t = useT();
  return (
    <div className="update-banner" role="alert">
      <span>{t('error.action')}</span>
      <button type="button" className="update-banner__action" onClick={onDismiss}>
        {t('error.actionDismiss')}
      </button>
    </div>
  );
}

/** Unobtrusive, and it never reloads on its own. */
function UpdateBanner({ onApply }: { onApply(): void }) {
  const t = useT();
  return (
    <div className="update-banner" role="status">
      <span>{t('update.available')}</span>
      <button type="button" className="update-banner__action" onClick={onApply}>
        {t('update.action')}
      </button>
    </div>
  );
}

export function App() {
  const { state, settingsActions, finishOnboarding, setLanguage, refresh, actionFailed, dismissActionFailure } =
    useMomentum();
  const [update, setUpdate] = useState<UpdateHandle | null>(null);
  // The onboarding as a rehearsal (preview only, D191): it stands in for
  // the app until it is walked to its end or Back is used, and hands
  // nothing to storage.
  const [rehearsing, setRehearsing] = useState(false);
  useBackLayer(rehearsing, () => setRehearsing(false));

  useEffect(() => {
    if (!native) registerServiceWorker(setUpdate);
  }, []);

  if (state.status === 'loading') {
    return <div className="app" aria-busy="true" />;
  }

  const language = state.status === 'ready' ? state.configuration.settings.language : 'de';

  return (
    <I18nProvider language={language} setLanguage={setLanguage}>
      {state.status === 'error' ? (
        <StorageProblem reason={state.reason} onRetry={() => void refresh()} />
      ) : state.configuration.settings.onboardingCompletedAt === null ? (
        <OnboardingFlow
          onFinish={finishOnboarding}
          failed={actionFailed}
          aside={PreviewStart ? <Suspense fallback={null}><PreviewStart onLoaded={() => void refresh()} /></Suspense> : null}
        />
      ) : rehearsing ? (
        <OnboardingFlow onFinish={() => setRehearsing(false)} />
      ) : (
        <FirstName.Provider value={state.configuration.settings.firstName}>
          <WeightUnitProvider unit={weightUnitOf(state.configuration.settings.weightUnit)}>
            <MainApp
              configuration={state.configuration}
              actions={settingsActions}
              update={update}
              actionFailed={actionFailed}
              onDismissFailure={dismissActionFailure}
              onRehearseOnboarding={isPreviewBuild() ? () => setRehearsing(true) : undefined}
            />
          </WeightUnitProvider>
        </FirstName.Provider>
      )}
    </I18nProvider>
  );
}
