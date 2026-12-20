import { useEffect, useState } from 'react';
import { useToday } from '../app/useToday';
import { useDataVersion } from '../app/useDataVersion';
import { Card, Section, Switch } from '../components';
import { useI18n } from '../i18n/I18nProvider';
import { access, send, type Access } from './bridge';
import { sum } from '../core/food/nutrition';
import { loadRunningWorkout } from '../storage/services/gymService';
import { loadWeekStreak } from '../storage/services/trainingWeekService';
import { loadDiary } from '../storage/services/foodService';

export function PublishWeek() {
  const day = useToday();
  const version = useDataVersion();
  useEffect(() => {
    let generation = 0;
    const publish = async () => {
      const ticket = ++generation;
      if (!access(await send({ action: 'status' })).widgets) return;
      const [{ thisWeek }, workout, diary] = await Promise.all([
        loadWeekStreak(day), loadRunningWorkout(day), loadDiary(day),
      ]);
      if (ticket !== generation) return;
      const calories = sum(diary.rows, 'kcal');
      const goal = diary.goal?.targets.kcal;
      // Omit absent fields. WKScriptMessage only accepts property-list values.
      await send({ action: 'snapshot', value: {
        day, days: thisWeek?.trainings ?? 0, active: !!workout,
        ...(thisWeek ? { target: thisWeek.target } : {}),
        kcal: calories.partial ? null : Math.round(calories.value),
        ...(goal && goal > 0 ? { goal } : {}),
      } });
    };
    const refresh = () => { void publish().catch(() => undefined); };
    refresh();
    window.addEventListener('momentum:access', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      generation++;
      window.removeEventListener('momentum:access', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [day, version]);
  return null;
}

export function AppleSettings() {
  const { language } = useI18n();
  const de = language === 'de';
  const [flags, set] = useState<Access>();
  const [busy, wait] = useState(false);
  const [error, fail] = useState(false);
  useEffect(() => {
    void send({ action: 'status' }).then(value => set(access(value))).catch(() => fail(true));
  }, []);
  async function toggle(key: keyof Access, enabled: boolean) {
    if (busy) return;
    wait(true);
    fail(false);
    try {
      set(access(await send({ action: 'access', key, enabled })));
      window.dispatchEvent(new Event('momentum:access'));
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  const row = (key: keyof Access, label: string, note: string) => (
    <div className="setting-row" aria-busy={busy}>
      <span className="setting-row__text">
        <span className="setting-row__name">{label}</span>
        <span className="setting-row__hint">{note}</span>
      </span>
      {flags && <Switch label={label} checked={flags[key]} onChange={next => void toggle(key, next)} />}
    </div>
  );
  return <Section label="iPhone">
    <Card rows className="settings-card">
      {row('weights', de ? 'Gewicht aus Apple Health' : 'Weight from Apple Health', de
        ? 'Nur lesen, für den Wochenverlauf in Food. Eigene Angaben haben Vorrang. Ausschalten entfernt die Health-Werte aus der Ansicht.'
        : 'Read only for weekly history in Food. Manual entries take priority. Switch off to remove Health data from the view.')}
      {row('widgets', de ? 'Zahlen in Widgets' : 'Show widget totals', de
        ? 'Trainingstage, laufendes Training und Tageskalorien anzeigen. Ausgeschaltet bleiben nur die Einstiege sichtbar.'
        : 'Show training days, active workout and daily calories. Turn off to show shortcuts only.')}
      {error && <p role="status">{de ? 'Verbindung nicht verfügbar.' : 'Connection unavailable.'}</p>}
    </Card>
  </Section>;
}
