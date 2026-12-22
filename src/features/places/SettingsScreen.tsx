import { native } from '../../ios/bridge';
import { AppleSettings } from '../../ios/Integration';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Button, Card, Row, Section, Segmented, Sheet } from '../../components';
import { ChevronRightIcon } from '../../components/Icons';
import { PlaceScreen } from '../../components/Stage';
import { forgetDrafts } from '../../components/sheetDraft';
import { WEIGHT_UNITS, weightUnitOf, type WeightUnit } from '../../core/gym/weight';
import { LANGUAGES } from '../../i18n';
import type { Language } from '../../i18n';
import { useI18n, useT } from '../../i18n/I18nProvider';
import { useWords } from '../../i18n/v5';
import type { AppConfiguration } from '../../storage/services/configurationService';
import { deleteAllData } from '../../storage/services/backupService';
import { targetsOn } from '../../storage/services/goalsService';
import { bodyweightFor } from '../../storage/services/gymService';
import type { SettingsActions } from '../../app/useMomentum';
import { useDataVersion } from '../../app/useDataVersion';
import { useLoadable } from '../../app/useLoadable';
import { useToday } from '../../app/useToday';
import { useWeights } from '../../app/useWeights';
import { TargetPicker } from '../gym/TargetPicker';
import { BackupSection, saveBackupFile } from '../backup/BackupSection';
import { backupContents } from '../backup/backupWords';
import { PreviewCheckData } from '../backup/previewOnly';
import { PRIVATE_PAGE } from '../../app/preview';
import { MeasureSetting } from '../measure';
import { PauseSetting } from '../pause/PauseSetting';
import { BodyweightSheet } from './BodyweightSheet';
import { CreditsRow } from './CreditsSection';
import { LastDaysSheet } from './LastDaysSheet';
import './places.css';

/**
 * «Einstellungen» (WP4 block 5, mockup 09, contract §15): the symbol at
 * the top right of Home, and every setting one tap further.
 *
 * Four groups. **Du**: the first name, the bodyweight with its history
 * behind the row (addendum §4) — the one place a weight is entered — and
 * the way to what Food asks about the user, which is entered there.
 * **Training**: the weekly target with its seven marks, the pause as a
 * switch (K10), the unit, and «Letzte 7 Tage» — the way to a day that is
 * not today (K11, question 18). **Daten**: the backup out and in, and the
 * data of the app before WP4 where a device still holds it. **App**: the
 * language, the credits and, last, the measuring display, which is a tool —
 * and, in the preview only, the introduction as a rehearsal (D191) and the
 * check data (D229).
 *
 * Under them, quiet: «Daten dieser App löschen». Its first tap asks, and
 * offers the backup first; only the confirmation is a destructive button.
 * It empties this app's stores in one transaction and nothing else — the
 * app then stands before its introduction again.
 */
export function SettingsScreen({
  configuration,
  actions,
  onBack,
  onOpenGoals,
  onRehearseOnboarding,
}: {
  configuration: AppConfiguration;
  actions: SettingsActions;
  onBack(): void;
  /** Opens the page in Food that holds the daily goals and what they are worked out from. */
  onOpenGoals(): void;
  /** Only in the preview: shows the onboarding as a rehearsal. */
  onRehearseOnboarding?: (() => void) | undefined;
}) {
  const t = useT();
  const { language } = useI18n();
  const weights = useWeights();
  const today = useToday();
  const target = configuration.settings.weeklyTarget;
  const [sheet, setSheet] = useState<'bodyweight' | 'lastDays' | 'delete' | null>(null);

  // The weight in force today, for its row; read again after every write.
  const version = useDataVersion();
  const loadWeight = useCallback(() => bodyweightFor(today), [today]);
  const weight = useLoadable(loadWeight, [today], [version]);
  const bodyweight = weight.state.status === 'ready' ? weight.state.value : null;
  // The same for the goal in force today.
  const { n } = useWords();
  const loadTargets = useCallback(() => targetsOn(today), [today]);
  const targets = useLoadable(loadTargets, [today], [version]);
  const goal = targets.state.status === 'ready' ? targets.state.value : null;

  return (
    <>
      <PlaceScreen className="settings-place" title={t('common.settings')} onBack={onBack}>
        <Section label={t('settings.you')}>
          <Card rows className="settings-card">
            {actions.setFirstName ? (
              <FirstNameRow value={configuration.settings.firstName ?? ''} onSave={actions.setFirstName} />
            ) : null}
            <Row
              title={t('settings.bodyweight')}
              // What it is for stands until there is one; then the number does.
              subtitle={weight.state.status === 'ready' && bodyweight === null ? t('settings.bodyweight.hint') : undefined}
              trailing={
                <>
                  {bodyweight !== null ? (
                    <span className="setting-row__value" data-bodyweight>
                      {t('settings.bodyweight.value', {
                        weight: weights.formatBodyweight(bodyweight),
                        unit: weights.unitLabel,
                      })}
                    </span>
                  ) : null}
                  <ChevronRightIcon size={18} />
                </>
              }
              onClick={() => setSheet('bodyweight')}
            />
            <Row
              title={t('settings.goals')}
              subtitle={goal === undefined ? t('settings.goals.hint') : undefined}
              trailing={
                <>
                  {goal?.kcal ? <span className="setting-row__value" data-goal>{n(goal.kcal, 0)} kcal</span> : null}
                  <ChevronRightIcon size={18} />
                </>
              }
              onClick={onOpenGoals}
            />
          </Card>
        </Section>

        <Section label={t('settings.training')}>
          <Card rows className="settings-card">
            <div className="setting-block" data-setting="target">
              <span className="setting-row__text">
                <span className="setting-row__name">{t('settings.weeklyTarget')}</span>
                <span className="setting-row__hint">{t('settings.weeklyTarget.hint')}</span>
              </span>
              <TargetPicker value={target} onChange={(next) => actions.setWeeklyTarget(next)} />
            </div>
            {/* A switch, not a planner (K10): on, off, and on the day it was
                switched on where it begins. */}
            <PauseSetting />
            {/* How a weight is typed and shown where no set says it (K7). Sets
                are stored in grams whatever this says. */}
            <div className="setting-row" data-setting="unit">
              <span className="setting-row__text">
                <span className="setting-row__name">{t('settings.unit')}</span>
                <span className="setting-row__hint">{t('settings.unit.hint')}</span>
              </span>
              <Segmented<WeightUnit>
                label={t('settings.weightUnit')}
                value={weightUnitOf(configuration.settings.weightUnit)}
                onChange={actions.setWeightUnit}
                options={WEIGHT_UNITS.map((option) => ({ value: option, label: t(`unit.${option}`) }))}
              />
            </div>
            <Row
              title={t('settings.lastDays')}
              subtitle={t('settings.lastDays.hint')}
              trailing={<ChevronRightIcon size={18} />}
              onClick={() => setSheet('lastDays')}
            />
          </Card>
        </Section>

        {native && <AppleSettings />}
        <BackupSection lastBackupAt={configuration.settings.lastBackupAt} onSaved={actions.reload} onRestored={actions.reload} />

        <Section label={t('settings.app')}>
          <Card rows className="settings-card">
            <div className="setting-row" data-setting="language">
              <span className="setting-row__text">
                <span className="setting-row__name">{t('common.language')}</span>
              </span>
              <Segmented<Language>
                label={t('common.language')}
                value={language}
                onChange={actions.setLanguage}
                options={LANGUAGES.map((option) => ({
                  value: option,
                  label: option === 'de' ? 'Deutsch' : 'English',
                }))}
              />
            </div>
            <CreditsRow />
            {/* The measuring display of the 3D body (D181): a tool its user
                switches on, kept outside the app's data. */}
            <MeasureSetting />
          </Card>
          {/* The preview's two extras: the onboarding again, as a rehearsal
              that writes nothing (D191), and the check data, which replaces
              everything after asking (D229). The live app has neither, and
              its build does not hold the check data at all (D248). */}
          {onRehearseOnboarding || PreviewCheckData ? (
            <Card rows className="settings-card settings-card--extra">
              {onRehearseOnboarding ? (
                <Row
                  title={t('settings.rehearseOnboarding')}
                  subtitle={t('settings.rehearseOnboarding.hint')}
                  trailing={<ChevronRightIcon size={18} />}
                  onClick={onRehearseOnboarding}
                />
              ) : null}
              {PreviewCheckData ? (
                // Its file arrives a moment after the screen; the row stands
                // once it has, and nothing stands in for it meanwhile.
                <Suspense fallback={null}>
                  <PreviewCheckData onLoaded={actions.reload} />
                </Suspense>
              ) : null}
            </Card>
          ) : null}
        </Section>

        <div className="settings-end">
          <Button variant="quiet" onClick={() => setSheet('delete')}>
            {t('settings.deleteData')}
          </Button>
          <p className="settings-end__note">{t('settings.localOnly')}</p>
        </div>
      </PlaceScreen>

      <BodyweightSheet open={sheet === 'bodyweight'} onClose={() => setSheet(null)} />
      <LastDaysSheet open={sheet === 'lastDays'} onClose={() => setSheet(null)} />
      <DeleteDataSheet open={sheet === 'delete'} onClose={() => setSheet(null)} onSaved={actions.reload} onDeleted={actions.reload} />
    </>
  );
}

/**
 * The first name: one row, its field at the right.
 *
 * It is stored when the field is left, and when the screen goes with the
 * cursor still in it — Back takes a field away without leaving it.
 */
function FirstNameRow({ value, onSave }: { value: string; onSave(name: string): void }) {
  const t = useT();
  const [typed, setTyped] = useState(value);
  // A backup restored on this screen brings a name of its own.
  useEffect(() => setTyped(value), [value]);

  const save = () => {
    const name = typed.trim();
    if (name !== typed) setTyped(name);
    if (name !== value) onSave(name);
  };
  const leaving = useRef(save);
  leaving.current = save;
  useEffect(() => () => leaving.current(), []);

  return (
    <label className="setting-row setting-row--field" data-setting="name">
      <span className="setting-row__name">{t('settings.name')}</span>
      <input
        type="text"
        className="setting-row__field"
        autoComplete="given-name"
        autoCapitalize="words"
        enterKeyHint="done"
        maxLength={32}
        placeholder={t('common.add')}
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.currentTarget.blur();
        }}
        onBlur={save}
      />
    </label>
  );
}

/**
 * The question before everything is deleted (contract §15: a destructive
 * act takes two steps, and only its confirmation is red).
 *
 * It offers the backup first, as a file like any backup. Deleting is one
 * transaction: on a failure nothing has changed, and the sheet says so.
 */
function DeleteDataSheet({
  open,
  onClose,
  onSaved,
  onDeleted,
}: {
  open: boolean;
  onClose(): void;
  /** The backup offered first was written: the settings say so now. */
  onSaved(): void;
  onDeleted(): void;
}) {
  const t = useT();
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  const close = () => {
    setStatus(null);
    onClose();
  };
  const exportFirst = async () => {
    try {
      const file = await saveBackupFile();
      onSaved();
      setStatus({
        tone: 'ok',
        text: t('backup.exported', { contents: backupContents(t, file.summary).join(', ') }),
      });
    } catch {
      setStatus({ tone: 'error', text: t('backup.failedRead') });
    }
  };
  const remove = async () => {
    try {
      await deleteAllData();
      // Nothing typed before survives it: a draft is in memory, and the app is not loaded again.
      forgetDrafts();
      close();
      onDeleted();
    } catch {
      setStatus({ tone: 'error', text: t('settings.deleteData.failed') });
    }
  };

  return (
    <Sheet
      open={open}
      title={t('settings.deleteData.title')}
      onClose={close}
      footer={
        <>
          {PRIVATE_PAGE ? null : (
            <Button variant="secondary" block onClick={() => void exportFirst()}>
              {t('settings.deleteData.backup')}
            </Button>
          )}
          <Button variant="destructive" block onClick={() => void remove()}>
            {t('settings.deleteData.confirm')}
          </Button>
          <Button variant="quiet" block onClick={close}>
            {t('common.cancel')}
          </Button>
        </>
      }
    >
      <p className="backup__confirmBody">{t('settings.deleteData.body')}</p>
      {status ? (
        <p className={`backup__status backup__status--${status.tone}`} role="status">
          {status.text}
        </p>
      ) : null}
    </Sheet>
  );
}
