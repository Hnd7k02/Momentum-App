import { PlaceScreen } from '../../components/Stage';
import { PlayIcon } from '../../components/Icons';
import { useT } from '../../i18n/I18nProvider';
import { useToday } from '../../app/useToday';
import { useTrainingLauncher } from '../gym/useTrainingLauncher';

/**
 * «Erfolge» (WP4 block 1a, contract §12, §15): one tap from Home's dock.
 *
 * Until block 5 builds the streak, the milestones and the records it is an
 * empty state — a sentence that says what will stand here and from when,
 * and the one action that brings it closer: the same start of a workout as
 * Home's dock.
 */
export function AchievementsScreen({ onBack, onOpenPlans }: { onBack(): void; onOpenPlans(): void }) {
  const t = useT();
  const today = useToday();
  const launcher = useTrainingLauncher({ date: today, onClosed: () => undefined, onManagePlans: onOpenPlans });

  // The workout is a screen of its own, on top of this one.
  if (launcher.open) return <>{launcher.overlay}</>;

  return (
    <>
      <PlaceScreen className="achievements-place" title={t('home.achievements')} onBack={onBack}>
        <div className="place-empty" role="status">
          <p className="place-empty__title">{t('achievements.empty.title')}</p>
          <p className="place-empty__body">{t('achievements.empty.body')}</p>
        </div>
        <button type="button" className="start-button start-button--block place-empty__action" onClick={() => launcher.start()}>
          <PlayIcon size={14} />
          {t('home.start')}
        </button>
      </PlaceScreen>
      {launcher.overlay}
    </>
  );
}
