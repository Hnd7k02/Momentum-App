// WP4, Block 0, O9: die bestehende Trendregel neben einer wörtlichen Lesart der neuen, an den Prüfdaten
// des Repos. Kein Produktcode und kein Entscheid: Das Skript liest die reinen Funktionen der App aus
// `src/` für die bestehende Regel und rechnet die neue daneben aus, so wie K1, K3 und O2 sie beschreiben.
//
// Aufruf aus dem Wurzelordner, nach `npm ci`:
//   npx esbuild docs/wp4/werkzeug/o9-trendregel.ts --bundle --platform=node --format=esm --outfile=/tmp/o9.mjs
//   node /tmp/o9.mjs            (schreibt docs/wp4/bilder/o9-trendregel.json und gibt die Tabellen aus)
//
// Die Lesart der neuen Regel:
//   Übungswert eines Tages (K1)  Mittel der Satz-Scores Last × (30 + Wdh.) der Arbeitssätze, höchstens der drei besten
//   Trend einer Übung (K3, O2)   Mittel der letzten n Übungstage gegen das Mittel der n davor; n = 3 ab sechs
//                                Übungstagen, n = 2 ab vier, darunter kein Trend; kein Zeitfenster
//   Wert der Gruppe              Mittel der Übungstrends, gewichtet wie heute (70/30 nach Rolle): die festen
//                                Verteilungen von K2 gibt es noch nicht; die Schwelle von K2 gilt schon:
//                                Ein Anteil unter 20 zählt nicht für die Gruppe
//   Zustand                      über +2 % steigt, unter −2 % fällt, dazwischen hält (auf der ungerundeten Zahl);
//                                ohne Trend «neu»; seit über 21 Tagen ohne Training «nicht trainiert»
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { bodyweightOn, effectiveLoadGrams, type BodyweightPoint } from '../../../src/core/gym/load';
import { exerciseDays, gymPerformanceOverSpan, type ExerciseDayInput, type SetInput } from '../../../src/core/gym/performance';
import { muscleWeights } from '../../../src/core/gym/muscles';
import { roundShown, shownPerformance } from '../../../src/features/gym/muscleState';

const METRIC = { repsDivisor: 30, comparison: 'median' as const };
const MUSCLES = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'core', 'quadriceps', 'hamstringsGlutes', 'calves', 'forearms'] as const;
const NAMES: Record<string, string> = { chest: 'Brust', back: 'Rücken', shoulders: 'Schultern', biceps: 'Bizeps', triceps: 'Trizeps', core: 'Rumpf', quadriceps: 'Quadrizeps', hamstringsGlutes: 'Beinbeuger und Gesäss', calves: 'Waden', forearms: 'Unterarme' };

const addDays = (key: string, n: number): string => {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const h = s.length >> 1; return s.length % 2 ? s[h]! : (s[h - 1]! + s[h]!) / 2; };
const percent = (ratio: number) => (ratio - 1) * 100;
const komma = (n: number, digits = 1) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(digits).replace('.', ',')}`;

interface Backup { data: { gymSets: any[]; weightEntries?: any[] } }

function reader(file: string) {
  const backup = JSON.parse(readFileSync(file, 'utf8')) as Backup;
  const points: BodyweightPoint[] = (backup.data.weightEntries ?? [])
    .filter((e) => Number.isFinite(e.kg) && e.kg > 0)
    .map((e) => ({ date: e.date, grams: Math.round(e.kg * 1000) }));
  // Wie `bucketSets` und `toSetInput` im gymService: ein Eimer je Tag und Übung, die Last wirksam.
  const inputsOf = (from: string, to: string): ExerciseDayInput[] => {
    const sets = backup.data.gymSets
      .filter((s) => s.date >= from && s.date <= to)
      .sort((a, b) => cmp(a.date, b.date) || cmp(a.exerciseId, b.exerciseId) || a.order - b.order || cmp(a.createdAt, b.createdAt) || cmp(a.id, b.id));
    const buckets = new Map<string, ExerciseDayInput>();
    for (const set of sets) {
      const key = `${set.date}#${set.exerciseId}`;
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = { date: set.date, exerciseId: set.exerciseId, muscles: set.muscles, ...(set.primaryMuscles == null ? {} : { primaryMuscles: set.primaryMuscles }), sets: [] };
        buckets.set(key, bucket);
      }
      const load = effectiveLoadGrams({ ...(set.loadType === undefined ? {} : { loadType: set.loadType }), weightGrams: set.weightGrams, bodyweightGrams: bodyweightOn(points, set.date) });
      if (load === null) continue;
      (bucket.sets as SetInput[]).push({ id: set.id, reps: set.reps, weightGrams: load, order: set.order, ...(set.warmUp === true ? { warmUp: true as const } : {}) });
    }
    return [...buckets.values()];
  };
  const lastDate = backup.data.gymSets.map((s) => s.date).sort().pop() as string;
  return { inputsOf, lastDate };
}

/** Die bestehende Regel, mit den Funktionen der App: Zustand und gezeigte Zahl je Gruppe im Bereich. */
function bestehend(read: ReturnType<typeof reader>, to: string, range: number) {
  const days = exerciseDays(read.inputsOf(addDays(to, -(range - 1)), to), METRIC);
  const shown = shownPerformance(days, gymPerformanceOverSpan(days, METRIC));
  const out: Record<string, { state: string; shown: number | null }> = {};
  for (const m of shown.muscles) out[m.muscle] = { state: m.state, shown: roundShown(m.change) };
  return { muscles: out, overall: roundShown(shown.change) };
}

type DayValue = 'top3' | 'best';
interface NewMuscle { state: 'steigt' | 'haelt' | 'faellt' | 'neu' | 'nicht trainiert'; change: number | null; daysSince: number | null; fade: number }

/** Die neue Regel in der Lesart oben. `dayValue` trennt die Wirkung von K1 (Tageswert) von der von K3 (Vergleich). */
function neu(read: ReturnType<typeof reader>, to: string, dayValue: DayValue, mitte: (xs: number[]) => number = mean) {
  const inputs = read.inputsOf('0000-01-01', to);
  const byExercise = new Map<string, { date: string; value: number; roles: { muscles: any; primary?: any } }[]>();
  for (const day of inputs) {
    const scores = day.sets
      .filter((s) => s.warmUp !== true && s.reps > 0 && s.weightGrams > 0)
      .map((s) => s.weightGrams * (30 + s.reps))
      .sort((a, b) => b - a);
    if (scores.length === 0) continue;
    const value = dayValue === 'best' ? scores[0]! : mean(scores.slice(0, 3));
    const roles = day.primaryMuscles === undefined ? { muscles: day.muscles } : { muscles: day.muscles, primary: day.primaryMuscles };
    const list = byExercise.get(day.exerciseId) ?? [];
    list.push({ date: day.date, value, roles });
    byExercise.set(day.exerciseId, list);
  }
  const sums: Record<string, { w: number; wr: number; last: string | null }> = {};
  const exercises: Record<string, { days: number; n: number; change: number | null }> = {};
  for (const [id, list] of byExercise) {
    list.sort((a, b) => cmp(a.date, b.date));
    const n = list.length >= 6 ? 3 : list.length >= 4 ? 2 : 0;
    const ratio = n === 0 ? null : mitte(list.slice(-n).map((d) => d.value)) / mitte(list.slice(-2 * n, -n).map((d) => d.value));
    exercises[id] = { days: list.length, n, change: ratio === null ? null : percent(ratio) };
    const latest = list[list.length - 1]!;
    for (const { muscle, weight } of muscleWeights(latest.roles as never)) {
      if (weight < 0.2) continue; // K2: erst ab einem Anteil von 20
      const sum = (sums[muscle] ??= { w: 0, wr: 0, last: null });
      if (sum.last === null || latest.date > sum.last) sum.last = latest.date;
      if (ratio !== null) { sum.w += weight; sum.wr += weight * ratio; }
    }
  }
  const muscles: Record<string, NewMuscle> = {};
  const changes: number[] = [];
  for (const muscle of MUSCLES) {
    const sum = sums[muscle];
    const daysSince = sum?.last == null ? null : daysBetween(sum.last, to);
    // Verblassen (K3): ab Tag 10 gleichmässig bis Tag 21, danach «nicht trainiert».
    const fade = daysSince === null ? 0 : Math.max(0, Math.min(1, (daysSince - 10) / 11));
    if (daysSince === null || daysSince > 21) { muscles[muscle] = { state: 'nicht trainiert', change: null, daysSince, fade: 1 }; continue; }
    if (!sum || sum.w <= 0) { muscles[muscle] = { state: 'neu', change: null, daysSince, fade }; continue; }
    const change = percent(sum.wr / sum.w);
    changes.push(change);
    muscles[muscle] = { state: change > 2 ? 'steigt' : change < -2 ? 'faellt' : 'haelt', change, daysSince, fade };
  }
  return { muscles, overall: changes.length ? mean(changes) : null, exercises };
}

const WORD: Record<string, string> = { improved: 'steigt', unchanged: 'hält', declined: 'fällt', awaitingBaseline: 'zu wenig', noData: 'nicht trainiert', haelt: 'hält', faellt: 'fällt' };
const alt = (m: { state: string; shown: number | null }) => (m.shown === null ? WORD[m.state] ?? m.state : `${komma(m.shown, 0)} % ${WORD[m.state] ?? m.state}`);
const neuText = (m: NewMuscle) => (m.change === null ? WORD[m.state] ?? m.state : `${komma(m.change)} % ${WORD[m.state] ?? m.state}${m.fade > 0 ? `, verblasst ${Math.round(m.fade * 100)} %` : ''}`);

const TAGEBUCH = 'docs/wp3/aufraeumen/momentum-pruefdaten-aufraeumen-2026-11-21.json';
const ZUSTAENDE = 'docs/wp3/stage7c/momentum-pruefdaten-7c-2026-11-18.json';
const result: Record<string, unknown> = {};

// 1. Das Tagebuch am letzten Trainingstag: beide Regeln nebeneinander, K1 und K3 getrennt.
{
  const read = reader(TAGEBUCH);
  const to = read.lastDate;
  const a30 = bestehend(read, to, 30), a90 = bestehend(read, to, 90);
  const nBest = neu(read, to, 'best'), nTop3 = neu(read, to, 'top3');
  console.log(`\n## 1. Tagebuch (${TAGEBUCH.split('/').pop()}), Stand ${to}\n`);
  console.log('| Gruppe | bestehend, 30 Tage | bestehend, 90 Tage | neu: nur der Vergleich (K3) | neu: Vergleich und Tageswert (K1 + K3) |');
  console.log('|---|---|---|---|---|');
  for (const m of MUSCLES) console.log(`| ${NAMES[m]} | ${alt(a30.muscles[m]!)} | ${alt(a90.muscles[m]!)} | ${neuText(nBest.muscles[m]!)} | ${neuText(nTop3.muscles[m]!)} |`);
  console.log(`| **Leistungstrend** | ${komma(a30.overall ?? 0, 0)} % | ${komma(a90.overall ?? 0, 0)} % | ${komma(nBest.overall ?? 0)} % | ${komma(nTop3.overall ?? 0)} % |`);
  result.tagebuch = { to, a30, a90, nBest: nBest.muscles, nTop3: nTop3.muscles };

  // 2. Dasselbe Tagebuch Woche für Woche, über sein Ende hinaus: was die Zahl tut, wenn niemand mehr trainiert.
  console.log(`\n## 2. Dasselbe Tagebuch, jeden Sonntag (letztes Training ${to})\n`);
  const dates: string[] = [];
  for (let d = '2026-10-18'; d <= '2026-12-20'; d = addDays(d, 7)) dates.push(d);
  const series: Record<string, Record<string, unknown>[]> = {};
  for (const m of ['chest', 'quadriceps', 'biceps'] as const) {
    console.log(`\n**${NAMES[m]}**\n`);
    console.log('| Stand | bestehend, 30 Tage | bestehend, 90 Tage | neu (K1 + K3) | Tage seit dem letzten Training |');
    console.log('|---|---|---|---|---|');
    series[m] = [];
    for (const d of dates) {
      const o30 = bestehend(read, d, 30).muscles[m]!, o90 = bestehend(read, d, 90).muscles[m]!, n = neu(read, d, 'top3').muscles[m]!;
      console.log(`| ${d.slice(8)}.${d.slice(5, 7)}. | ${alt(o30)} | ${alt(o90)} | ${neuText(n)} | ${n.daysSince ?? '–'} |`);
      series[m]!.push({ date: d, o30: o30.shown, o30state: o30.state, o90: o90.shown, o90state: o90.state, neu: n.change, neuState: n.state, fade: n.fade, daysSince: n.daysSince });
    }
  }
  result.series = series;

  // 3. Die Übungen dahinter am letzten Tag: wo Mittel und Median, «die 3 davor» und «die ersten 3» auseinandergehen.
  console.log(`\n## 3. Die Übungen dahinter, Stand ${to}\n`);
  console.log('| Übung | Übungstage | neu: bester Satz, 3 gegen 3 davor | neu: beste drei Sätze, 3 gegen 3 davor |');
  console.log('|---|---|---|---|');
  for (const [id, e] of Object.entries(nTop3.exercises).sort(([a], [b]) => cmp(a, b))) {
    const b = nBest.exercises[id]!;
    console.log(`| ${id.replace('ex_', '')} | ${e.days} | ${b.change === null ? '–' : `${komma(b.change)} %`} | ${e.change === null ? '–' : `${komma(e.change)} %`} |`);
  }
}

// 4. Mittel oder Median der drei Einheiten (Frage 9b): was die Wahl an den Zahlen ändert und wie oft
//    ein neues Training die Zahl einer Übung überhaupt bewegt.
{
  const read = reader(TAGEBUCH);
  const to = read.lastDate;
  const mi = neu(read, to, 'top3', mean), me = neu(read, to, 'top3', median);
  console.log(`\n## 4. Mittel gegen Median der drei Einheiten, Stand ${to}\n`);
  console.log('| Gruppe | Mittel | Median |');
  console.log('|---|---|---|');
  for (const m of MUSCLES) console.log(`| ${NAMES[m]} | ${neuText(mi.muscles[m]!)} | ${neuText(me.muscles[m]!)} |`);
  console.log(`| **Leistungstrend** | ${komma(mi.overall ?? 0)} % | ${komma(me.overall ?? 0)} % |`);
  console.log('\n| Übung | Mittel | Median |');
  console.log('|---|---|---|');
  for (const [id, e] of Object.entries(mi.exercises).sort(([a], [b]) => cmp(a, b))) {
    const f = me.exercises[id]!;
    if (e.change !== null && f.change !== null && Math.abs(e.change - f.change) >= 1) console.log(`| ${id.replace('ex_', '')} | ${komma(e.change)} % | ${komma(f.change)} % |`);
  }
  // Wie oft bewegt ein neuer Übungstag die Zahl der Übung? Jeder Trainingstag des Tagebuchs, vorher gegen nachher.
  const days = [...new Set(read.inputsOf('0000-01-01', to).map((d) => d.date))].sort(cmp);
  const count = { mean: { moved: 0, all: 0 }, median: { moved: 0, all: 0 } };
  for (let i = 1; i < days.length; i++) {
    for (const [name, mitte] of [['mean', mean], ['median', median]] as const) {
      const before = neu(read, days[i - 1]!, 'top3', mitte).exercises, after = neu(read, days[i]!, 'top3', mitte).exercises;
      for (const [id, e] of Object.entries(after)) {
        const b = before[id];
        if (!b || b.days === e.days || b.change === null || e.change === null) continue;
        count[name].all += 1;
        if (Math.abs(e.change - b.change) >= 0.05) count[name].moved += 1;
      }
    }
  }
  console.log(`\nEin neuer Übungstag bewegt die Zahl der Übung (um mindestens 0,05 Punkte, mit einer Dezimale sichtbar): Mittel ${count.mean.moved} von ${count.mean.all}, Median ${count.median.moved} von ${count.median.all}.`);
  result.mitte = { mean: mi.muscles, median: me.muscles, moved: count };
}

// 5. Die Datei mit allen heutigen Zuständen.
{
  const read = reader(ZUSTAENDE);
  const to = '2026-11-18';
  const a30 = bestehend(read, to, 30), a90 = bestehend(read, to, 90), n = neu(read, to, 'top3');
  console.log(`\n## 5. Alle Zustände (${ZUSTAENDE.split('/').pop()}), Stand ${to}\n`);
  console.log('| Gruppe | bestehend, 30 Tage | bestehend, 90 Tage | neu (K1 + K3) | Tage seit dem letzten Training |');
  console.log('|---|---|---|---|---|');
  for (const m of MUSCLES) console.log(`| ${NAMES[m]} | ${alt(a30.muscles[m]!)} | ${alt(a90.muscles[m]!)} | ${neuText(n.muscles[m]!)} | ${n.muscles[m]!.daysSince ?? '–'} |`);
  result.zustaende = { to, a30, a90, neu: n.muscles };
}

mkdirSync('docs/wp4/bilder', { recursive: true });
writeFileSync('docs/wp4/bilder/o9-trendregel.json', `${JSON.stringify(result, null, 1)}\n`);
