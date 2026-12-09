import { Card, Row, Section, Segmented } from '../../components';
import { ChevronRightIcon } from '../../components/Icons';
import { PlaceScreen } from '../../components/Stage';
import { WEIGHT_UNITS, weightUnitOf, type WeightUnit } from '../../core/gym/weight';
import { LANGUAGES } from '../../i18n';
import type { Language } from '../../i18n';
import { useI18n, useT } from '../../i18n/I18nProvider';
import type { AppConfiguration } from '../../storage/services/configurationService';
import type { SettingsActions } from '../../app/useMomentum';
import { TargetPicker } from '../gym/TargetPicker';
import { CreditsSection } from './CreditsSection';
import { BackupSection } from '../backup/BackupSection';
import { CheckData } from '../backup/CheckData';
import { MeasureSetting } from '../measure';
import { PauseSection } from '../pause/PauseSection';
import './places.css';

/**
 * «Einstellungen» (WP4 block 1a, contract §15): the symbol at the top right
 * of Home, and every setting one tap further, directly in its row.
 *
 * The pieces the old Bereiche held, moved without a change to what they
 * do: Gym's weekly target, the pause, the weight unit, the backup, the
 * language, the measuring display and the credits — and, in the preview
 * only, the introduction as a rehearsal (D191) and the check data (block
 * 2b). Their order follows the contract's groups: training, data, the app.
 *
 * Choosing a weekly target switches Gym on where it was off, as it did in
 * Bereiche (`setWeeklyTarget`).
 */
export function SettingsScreen({
  configuration,
  actions,
  onBack,
  onRehearseOnboarding,
  checkData = false,
}: {
  configuration: AppConfiguration;
  actions: SettingsActions;
  onBack(): void;
  /** Only in the preview: shows the onboarding as a rehearsal. */
  onRehearseOnboarding?: (() => void) | undefined;
  /** Only in the preview: offers to replace the device's data with the check profile. */
  checkData?: boolean;
}) {
  const t = useT();
  const { language } = useI18n();
  const target = configuration.settings.weeklyTarget;

  return (
    <PlaceScreen className="settings-place" title={t('common.settings')} onBack={onBack}>
      <Section label={t('settings.training')}>
        <Card>
          <div className="settings__targetBlock">
            <div className="settings__targetHeader">
              <span className="settings__targetLabel">{t('settings.weeklyTarget')}</span>
              <span className="settings__targetValue">
                {target === null ? '–' : t('settings.weeklyTarget.value', { count: target })}
              </span>
            </div>
            <TargetPicker value={target} onChange={(next) => actions.setWeeklyTarget(next)} />
          </div>
          {/* How weights are shown and typed (WP3, P4). Sets are stored in
              grams whatever this says. */}
          <span className="field-label">{t('settings.weightUnit')}</span>
          <Segmented<WeightUnit>
            label={t('settings.weightUnit')}
            value={weightUnitOf(configuration.settings.weightUnit)}
            onChange={actions.setWeightUnit}
            options={WEIGHT_UNITS.map((option) => ({ value: option, label: t(`unit.${option}`) }))}
          />
        </Card>
      </Section>

      {/* A stretch of time across everything the user tracks. */}
      <PauseSection />

      <BackupSection onRestored={actions.reload} />

      <Section label={t('settings.app')}>
        <Card>
          <span className="field-label">{t('common.language')}</span>
          <Segmented<Language>
            label={t('common.language')}
            value={language}
            onChange={actions.setLanguage}
            options={LANGUAGES.map((option) => ({
              value: option,
              label: option === 'de' ? 'Deutsch' : 'English',
            }))}
          />
          {/* The measuring display of the 3D body (D181): a tool its user
              switches on, kept outside the app's data. */}
          <MeasureSetting />
        </Card>
        {/* The preview's two extras: the onboarding again, as a rehearsal
            that writes nothing (D191), and the check data, which replaces
            everything after asking (block 2b). The live app has neither. */}
        {onRehearseOnboarding || checkData ? (
          <Card rows>
            {onRehearseOnboarding ? (
              <Row
                title={t('settings.rehearseOnboarding')}
                subtitle={t('settings.rehearseOnboarding.hint')}
                trailing={<ChevronRightIcon size={18} />}
                onClick={onRehearseOnboarding}
              />
            ) : null}
            {checkData ? <CheckData onLoaded={actions.reload} /> : null}
          </Card>
        ) : null}
      </Section>

      <CreditsSection />
    </PlaceScreen>
  );
}
