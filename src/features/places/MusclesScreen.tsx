import { useMemo, useState } from 'react';
import { GYM_TREND } from '../../core/config/constants';
import { LoadFailure, LoadingBlocks, Segmented } from '../../components';
import { MUSCLE_LABEL_KEYS } from '../../components/BodyRenderer';
import { PlaceScreen } from '../../components/Stage';
import { useI18n, useT } from '../../i18n/I18nProvider';
import { useToday } from '../../app/useToday';
import { MuscleRows } from '../gym/MuscleRows';
import { muscleGap, muscleGapText } from '../gym/muscleGap';
import { useGymOverview } from '../gym/useGymHistory';
import { useMuscleLayers } from '../gym/useMuscleLayers';
import { useTrainingLauncher } from '../gym/useTrainingLauncher';
import { MUSCLE_ORDERS, orderMuscles, type MuscleOrder } from './muscleOrder';
import '../gym/muscles.css';
import './places.css';

/**
 * «Alle Muskelgruppen» (WP4 block 2b, contract §15, mockup 08): «Alle 10»
 * on Home's card, one tap.
 *
 * The ten groups as rows on one card — the dot, the name with when it was
 * last trained, the line, the figure — under a stage header that says what
 * a figure compares, with the order of the rows as its one control: by
 * trend, by name, or by when a group was last trained. Under the list the
 * legend, as a sentence (contract §7).
 *
 * **It shows what Home shows.** Every row is the row Home's card would
 * show for the group (`MuscleRows`, `toMuscleAnalytics`), by the one rule;
 * the order is the only thing this screen decides.
 *
 * **It has no body** (mockup 08). A row opens the group's detail, which
 * brings its own stage — the body in close-up — and lies over the list
 * (`useMuscleLayers`, `ownStage`); Back closes it and the list is as it
 * was.
 */
export function MusclesScreen({ onBack, onOpenPlans }: { onBack(): void; onOpenPlans(): void }) {
  const t = useT();
  const { language } = useI18n();
  const today = useToday();
  const [order, setOrder] = useState<MuscleOrder>('trend');
  const { overview, latestSession, loading, failed, reload } = useGymOverview();
  const launcher = useTrainingLauncher({ date: today, onClosed: () => undefined, onManagePlans: onOpenPlans });
  const { analytics, selected, open, layers } = useMuscleLayers({
    overview,
    onStartTraining: () => launcher.start(),
    ownStage: true,
  });

  const rows = useMemo(() => {
    if (!analytics) return null;
    const collator = new Intl.Collator(language);
    return orderMuscles(analytics, order, {
      of: (view) => t(MUSCLE_LABEL_KEYS[view.id]),
      compare: (a, b) => collator.compare(a, b),
    });
  }, [analytics, order, language, t]);

  // The workout is a screen of its own, on top of this one.
  if (launcher.open) return <>{launcher.overlay}</>;

  const gap = overview ? muscleGap(overview, latestSession, today) : null;
  const gapText = gap ? muscleGapText(gap, { t, language }) : null;

  return (
    <>
      <PlaceScreen
        className="muscles-place"
        title={t('gymHub.muscles.title')}
        // What every figure of the list compares (contract §7).
        subtitle={t('muscleSheet.caption', { count: GYM_TREND.SESSIONS })}
        onBack={onBack}
        trailing={
          <Segmented<MuscleOrder>
            label={t('muscles.sort.label')}
            value={order}
            onChange={setOrder}
            options={MUSCLE_ORDERS.map((value) => ({ value, label: t(`muscles.sort.${value}`) }))}
          />
        }
      >
        {/* What is missing, where nothing can be rated yet (contract §12). */}
        {gapText ? (
          <p className="muscles-place__gap" role="status">
            <span className="muscles-place__gapTitle">{gapText.title}</span> <span>{gapText.hint}</span>
          </p>
        ) : null}
        <section className="card muscles-place__card" aria-label={t('gymHub.muscles.title')} aria-busy={loading || undefined}>
          {rows ? (
            <MuscleRows views={rows} today={today} selected={selected} onSelect={open} detail />
          ) : failed ? (
            <LoadFailure title={t('error.muscles.title')} onRetry={reload} />
          ) : (
            <LoadingBlocks heights={[54, 54, 54, 54, 54, 54, 54, 54, 54, 54]} />
          )}
        </section>
        <p className="muscle-legend">{t('muscle.legend.sentence')}</p>
      </PlaceScreen>
      {layers}
      {launcher.overlay}
    </>
  );
}
