// Only compiled in the isolated review build. Seed once, transactionally,
// and never replace a database that already contains anything.
import { useState } from 'react';
import { buildConfigSnapshot } from '../core/config/snapshot';
import { dayOneSettings } from '../storage/repositories/settings';
import { today } from '../core/clock';
import { addDays, startOfWeek } from '../core/dates';
import { adaptiveLab } from '../core/food/adaptive';
import { confirmation } from '../core/food/weekly';
import { ALL_STORES, DB_NAME, runTransaction, toPromise } from '../storage/db';
import { App } from './App';
import './adaptiveLab.css';

async function prepareExample() {
  if (!adaptiveLab || DB_NAME !== 'momentum-gym-v8-lab') throw Error('Isolated test build required');
  const day = today(),
    monday = startOfWeek(day);
  const firstUseDate = addDays(monday, -28);
  const stamp = firstUseDate + 'T08:00:00Z';
  const targets = { kcal: 2400, protein: 180, fat: 72, carbs: 258 };
  await runTransaction(ALL_STORES, 'readwrite', async (tx) => {
    const counts = await Promise.all(ALL_STORES.map((name) => toPromise(tx.objectStore(name).count())));
    if (counts.some(Boolean)) return;
    tx.objectStore('settings').add(
      dayOneSettings({
        firstUseDate,
        weeklyTarget: 4,
        weightUnit: 'kg',
        createdAt: stamp,
        updatedAt: stamp,
        onboardingCompletedAt: stamp,
      }),
    );
    tx.objectStore('configSnapshots').add({
      id: 'lab-config',
      effectiveFrom: firstUseDate,
      createdAt: stamp,
      config: buildConfigSnapshot(4),
    });
    tx.objectStore('foodGoals').add({ id: firstUseDate, targets });
    tx.objectStore('reviews').add({ id: 'weekly', kind: 'weekly' });
    for (let n = 0; n < 28; n++) {
      const date = addDays(monday, n - 28);
      const createdAt = date + 'T12:00:00Z';
      const row = {
        id: 'lab-' + date,
        slot: 'lunch' as const,
        date,
        createdAt,
        amount: 1,
        food: {
          id: 'lab',
          source: 'own' as const,
          unit: 'portion' as const,
          name: 'Testtag',
          base: 1,
          version: '1',
          values: targets,
        },
      };
      tx.objectStore('foodEntries').add(row);
      tx.objectStore('reviews').add(confirmation(date, [row])!);
      if (n % 7 < 3)
        tx.objectStore('weightEntries').add({
          id: 'lab-' + date,
          date,
          createdAt,
          updatedAt: createdAt,
          kg: 80 + Math.floor(n / 7) * 0.2,
        });
    }
  });
}

export default function AdaptiveLab() {
  const [state, set] = useState<'intro' | 'busy' | 'error' | 'app'>('intro');
  if (state === 'app') return <App />;
  return (
    <main className="lab-intro">
      <section>
        <img width="76" height="76" src={import.meta.env.BASE_URL + 'apple-touch-icon.png'} alt="" />
        <p>Momentum · Testprofil</p>
        <h1>Adaptive Ziele</h1>
        <p>
          Vier Beispielwochen mit 28 bestätigten Tagen und 12 Gewichtsmessungen. Öffne in Food «Ziele» und dann
          «Adaptiv».
        </p>
        <p>
          Die Rechenregeln sind noch nicht fachlich geprüft. Bitte nur mit Beispieldaten testen. Deine normale
          Vorschau bleibt getrennt.
        </p>
        <button
          className="primary"
          disabled={state === 'busy'}
          onClick={() => {
            set('busy');
            void prepareExample()
              .then(() => set('app'))
              .catch(() => set('error'));
          }}
        >
          Testprofil öffnen
        </button>
        {state === 'error' && <p role="alert">Das Testprofil konnte nicht geöffnet werden.</p>}
      </section>
    </main>
  );
}
