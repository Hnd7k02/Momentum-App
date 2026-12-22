import { useCallback } from 'react';
import { useDataVersion } from '../../app/useDataVersion';
import { useLoadable } from '../../app/useLoadable';
import { useToday } from '../../app/useToday';
import { Segmented, Switch } from '../../components';
import type { PauseBegin } from '../../core/pause';
import { formatWeekdayDate } from '../../i18n/format';
import { useI18n, useT } from '../../i18n/I18nProvider';
import { loadPauseSwitch, setPauseBegin, switchPauseOff, switchPauseOn } from '../../storage/services/pauseService';

/**
 * The pause, in the settings: a switch (K10, O10, D240; mockup 09).
 *
 * Off, the row says what a pause is for. On, it says since when it runs —
 * and, on the day it was switched on, lets the beginning be moved to the
 * Monday of last week and back. On a later day that choice is gone: the
 * days the pause has covered since are lived.
 *
 * It says what a pause does and nothing it does not: no muscle becomes
 * overdue, and the streak stays. It changes no figure and no trend, and a workout is
 * logged during one like on any other day.
 */
export function PauseSetting() {
  const t = useT();
  const { language } = useI18n();
  const today = useToday();
  const version = useDataVersion();
  const load = useCallback(() => loadPauseSwitch(today), [today]);
  const { state, reload } = useLoadable(load, [today], [version]);
  const pause = state.status === 'ready' ? state.value : null;
  const running = pause?.running ?? null;

  const run = (write: () => Promise<unknown>) => {
    void write()
      .catch(() => undefined)
      .then(() => reload());
  };

  return (
    <div className="pause-setting" data-pause={running ? 'on' : 'off'}>
      <div className="setting-row">
        <span className="setting-row__text">
          <span className="setting-row__name">{t('settings.pause')}</span>
          <span className="setting-row__hint" role="status">
            {running
              ? t('settings.pause.on', { date: formatWeekdayDate(language, running.from, today) })
              : t('settings.pause.off')}
          </span>
        </span>
        <Switch
          checked={running !== null}
          label={t('settings.pause')}
          onChange={(next) => run(() => (next ? switchPauseOn('today', today) : switchPauseOff(today)))}
        />
      </div>
      {running && pause?.begin ? (
        <div className="setting-row setting-row--sub">
          <span className="setting-row__label">{t('settings.pause.begin')}</span>
          <Segmented<PauseBegin>
            label={t('settings.pause.begin')}
            value={pause.begin}
            onChange={(next) => run(() => setPauseBegin(next, today))}
            options={[
              { value: 'today', label: t('settings.pause.begin.today') },
              { value: 'lastWeek', label: t('settings.pause.begin.lastWeek') },
            ]}
          />
        </div>
      ) : null}
    </div>
  );
}
