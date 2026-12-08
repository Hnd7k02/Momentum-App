import { useState } from 'react';
import { MUSCLE_TREND_RANGES } from '../../core/config/constants';
import { Segmented, Sheet } from '../../components';
import { MUSCLE_STATE_KEYS } from '../../components/BodyRenderer';
import { InfoIcon } from '../../components/Icons';
import { PlaceScreen } from '../../components/Stage';
import { useT } from '../../i18n/I18nProvider';
import { useToday } from '../../app/useToday';
import { GymProgress } from '../gym/GymProgress';
import { LEGEND_STATES } from '../gym/MuscleModule';
import { useGymHistoryState } from '../gym/useGymHistory';
import { useTrainingLauncher } from '../gym/useTrainingLauncher';
import { bodyMeasure, isMeasuring } from '../measure';
import '../progress/progress.css';
import '../gym/gymHub.css';

/**
 * «Alle Muskelgruppen» (WP4 block 1a, contract §15): «Alle 10» on Home's
 * card, one tap.
 *
 * Muskelgruppen as WP3 left it (blocks 7B, 7C), under the stage's header
 * instead of its own: the range, the strip, the body, the five states, the
 * ten rows and a group's sheet — moved without a change to what they do.
 * The way to the Gym hub at its foot is gone with the hub; «Pläne
 * verwalten» in the plan chooser leads to «Pläne». Its new shape, the list
 * of all ten without a body, comes with block 2b.
 *
 * Behind ⓘ is the legend: what the colour measures, and the five states
 * with their rule in words.
 */
export function MusclesScreen({ onBack, onOpenPlans }: { onBack(): void; onOpenPlans(): void }) {
  const t = useT();
  // The measuring display counts from here (D181): the screen is open.
  useState(() => {
    if (isMeasuring()) bodyMeasure.opened(performance.now());
    return null;
  });
  const [range, setRange] = useState<number>(MUSCLE_TREND_RANGES[0]);
  const [legendOpen, setLegendOpen] = useState(false);
  const { history: gym, sets, lastTrained, latestSession, loading, failed, reload } = useGymHistoryState(range, {
    lastTrained: true,
  });
  const date = useToday();
  const launcher = useTrainingLauncher({ date, onClosed: () => undefined, onManagePlans: onOpenPlans });

  // The workout is a screen of its own, on top of this one.
  if (launcher.open) return <>{launcher.overlay}</>;

  return (
    <>
      <PlaceScreen
        className="muscles-place"
        title={t('gymHub.muscles.title')}
        onBack={onBack}
        trailing={
          <button
            type="button"
            className="stage-button"
            onClick={() => setLegendOpen(true)}
            aria-label={t('muscle.legend.open')}
            aria-haspopup="dialog"
          >
            <InfoIcon size={22} />
          </button>
        }
      >
        <div className="progress__ranges gym-muscles__ranges" aria-busy={loading || undefined}>
          <Segmented<string>
            label={t('gym.progress.title')}
            value={String(range)}
            onChange={(next) => setRange(Number(next))}
            options={MUSCLE_TREND_RANGES.map((days) => ({
              value: String(days),
              label: t('progress.rangeDays', { count: days }),
            }))}
          />
        </div>
        {/* The strip, the body and the rows. The stage is there from the
            first render; the strip and the rows hold their places while the
            history loads, and a load that failed says so in the rows' place
            and can be tried again. */}
        <GymProgress
          history={gym}
          sets={sets}
          lastTrained={lastTrained}
          rangeDays={range}
          onRange={setRange}
          latestSession={latestSession}
          loading={loading}
          failed={failed}
          onRetry={reload}
          onStartTraining={() => launcher.start()}
        />
      </PlaceScreen>
      {launcher.overlay}

      {/* The legend (contract §7): the sentence word for word, then the five
          states, each with its mark, its name and its rule in words. */}
      <Sheet open={legendOpen} title={t('muscle.legend.title')} onClose={() => setLegendOpen(false)}>
        <div className="muscle-legend-sheet">
          <p className="muscle-legend-sheet__lead">{t('muscle.legend.lead')}</p>
          <dl className="muscle-legend-sheet__states">
            {LEGEND_STATES.map((state) => (
              <div key={state} className="muscle-legend-sheet__state">
                <dt>
                  <i className={`muscle-legend__mark muscle-legend__mark--${state}`} aria-hidden="true" />
                  {t(MUSCLE_STATE_KEYS[state])}
                </dt>
                <dd>{t(`muscle.legend.${state}`)}</dd>
              </div>
            ))}
          </dl>
          <p className="muscle-legend-sheet__note">{t('muscle.legend.exerciseDay')}</p>
        </div>
      </Sheet>
    </>
  );
}
