import { SlidersIcon } from '../../components/Icons';
import { useT } from '../../i18n/I18nProvider';
export function AreaHeader({
  food = false,
  change,
  settings,
}: {
  food?: boolean;
  change: () => void;
  settings: () => void;
}) {
  const t = useT();
  return (
    <div className="home-stage__top">
      <h1 className="home-stage__name">{t('app.name')}</h1>
      <div className="areas" role="group" aria-label="Momentum">
        {['Gym', 'Food'].map((name, i) => (
          <button key={name} aria-pressed={food === !!i} onClick={food === !!i ? undefined : change}>
            {name}
          </button>
        ))}
      </div>
      <button className="stage-button" aria-label={t('common.settings')} onClick={settings}>
        <SlidersIcon size={20} />
      </button>
    </div>
  );
}
