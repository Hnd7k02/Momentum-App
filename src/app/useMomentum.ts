import { useCallback, useEffect, useState } from 'react';
import type { Language } from '../core/model';
import { StorageError, type StorageFailure } from '../storage/db';
import { settingsRepository } from '../storage/repositories';
import {
  applyOnboarding,
  loadConfiguration,
  setWeeklyTarget,
  type AppConfiguration,
  type OnboardingSelection,
} from '../storage/services/configurationService';
import { createStarterPlans } from '../storage/services/starterPlans';
import type { WeightUnit } from '../core/gym/weight';

/** What «Einstellungen» can change. */
export interface SettingsActions {
  setFirstName?(firstName: string): void;
  setWeeklyTarget(target: number): void;
  setLanguage(language: Language): void;
  setWeightUnit(unit: WeightUnit): void;
  /** After a restore: read everything again. */
  reload(): void;
}

export type MomentumState =
  | { status: 'loading' }
  | { status: 'error'; error: Error; reason: StorageFailure }
  | { status: 'ready'; configuration: AppConfiguration };

/**
 * The application's single connection to storage.
 *
 * Screens receive plain data and callbacks; none of them knows a repository
 * exists. Every mutation goes through the configuration service — which is
 * what appends a configuration revision — and then reloads, so what is on
 * screen is always what is on disk.
 */
export function useMomentum() {
  const [state, setState] = useState<MomentumState>({ status: 'loading' });

  /*
   * A write that was refused, rather than a screen that failed to load.
   *
   * Every mutation used to be fired with no rejection handler at all: a
   * failed write left the interface showing something that was never stored,
   * and a failed `applyOnboarding` stranded a new user on the last
   * onboarding step forever, with no message and nothing to try again.
   */
  const [actionFailed, setActionFailed] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const configuration = await loadConfiguration();
      setState({ status: 'ready', configuration });
    } catch (error: unknown) {
      setState({
        status: 'error',
        error: error instanceof Error ? error : new Error(String(error)),
        // Why it failed decides what the user can do about it.
        reason: error instanceof StorageError ? error.reason : 'failed',
      });
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const run = useCallback(
    (operation: () => Promise<unknown>) => {
      setActionFailed(false);
      operation()
        .then(refresh)
        .catch(() => {
          // Say so, and put the screen back on what is actually stored — the
          // user must never be left looking at a change that did not happen.
          setActionFailed(true);
          void refresh();
        });
    },
    [refresh],
  );

  const setLanguage = useCallback(
    (language: Language) => {
      // Language is not scoring-relevant, so it writes no revision. The
      // screen updates immediately rather than waiting for the round trip.
      setState((previous) =>
        previous.status === 'ready'
          ? {
              status: 'ready',
              configuration: {
                ...previous.configuration,
                settings: { ...previous.configuration.settings, language },
              },
            }
          : previous,
      );
      // A failed write puts the screen back on what is stored.
      void settingsRepository.setLanguage(language).catch(() => {
        setActionFailed(true);
        void refresh();
      });
    },
    [refresh],
  );

  const setWeightUnit = useCallback((weightUnit: WeightUnit) => {
    // A display preference (WP3, P4), like the language: no revision, and
    // the screen follows at once.
    setState((previous) =>
      previous.status === 'ready'
        ? {
            status: 'ready',
            configuration: {
              ...previous.configuration,
              settings: { ...previous.configuration.settings, weightUnit },
            },
          }
        : previous,
    );
    void settingsRepository.setWeightUnit(weightUnit).catch(() => {
      setActionFailed(true);
      void refresh();
    });
  }, [refresh]);

  const finishOnboarding = useCallback(
    (selection: OnboardingSelection) => {
      run(async () => {
        await createStarterPlans();
        return applyOnboarding(selection);
      });
    },
    [run],
  );

  const settingsActions: SettingsActions = {
    setFirstName: (firstName) => run(() => settingsRepository.update({ firstName })),
    setWeeklyTarget: (target: number) => run(() => setWeeklyTarget(target)),
    reload: () => void refresh(),
    setLanguage,
    setWeightUnit,
  };

  return {
    state,
    settingsActions,
    finishOnboarding,
    setLanguage,
    refresh,
    actionFailed,
    dismissActionFailure: () => setActionFailed(false),
  };
}
