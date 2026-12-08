import { PlaceScreen } from '../../components/Stage';
import { useT } from '../../i18n/I18nProvider';
import { TrainingPlansSection } from '../gym/TrainingPlansSection';
import '../areas/areas.css';

/**
 * «Pläne» (WP4 block 1a, contract §15): one tap from Home's dock.
 *
 * The training plans as the Gym hub showed them, moved without a change to
 * what they do: the list, «Neuer Plan», and the editor, which opens over
 * the place as it opened over the hub. Their new shape comes with block 4.
 */
export function PlansScreen({ onBack }: { onBack(): void }) {
  const t = useT();
  return (
    <PlaceScreen className="plans-place" title={t('home.plans')} subtitle={t('plans.lead')} onBack={onBack}>
      <TrainingPlansSection />
    </PlaceScreen>
  );
}
