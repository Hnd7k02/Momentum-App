import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../i18n/I18nProvider';
import { exerciseHistory } from '../../storage/services/gymService';
import { ExerciseDetail } from './ExerciseDetail';
import { overviewFrom, type Logged } from './fixtures/overview';
import { exerciseChanges } from './muscleSheet';

/**
 * The exercise detail draws a line (contract §6; D175), and says the same
 * sessions in words for a screen reader.
 *
 * Rendered with the real component: what is in the picture — a line, the
 * labels of the scale, the state of its end point — and that no bar is left
 * of the chart it replaced.
 *
 * An exercise has one change (D176): its trend, the last two sessions
 * against the four before, at the head of the detail with its state and
 * its name. No percentage stands at "Zuletzt" and "Rekord", and none at
 * the end of the line.
 *
 * The line is that one change session by session (D187) — at each session
 * the trend up to it — so it ends on the figure at the head; and an
 * exercise that has said nothing yet draws no chart but a sentence (D170).
 */
const NBSP = ' ';
const BENCH = 'ex_bench_press';

// The screen reads the running day, and a day of another year carries its
// year (D247): every test here is read on 20 November 2026, the day the
// fixture's overview is derived for — never on the day the suite runs.
beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-20T12:00:00'));
});
afterAll(() => {
  vi.useRealTimers();
});

/** One working set a day: `[date, reps, kg]`. */
const bench = (...sets: [string, number, number][]): Logged[] =>
  sets.map(([date, reps, kg]) => ({ date, exerciseId: BENCH, sets: [[reps, kg]] }));

/** Five reps at each weight, a week apart from 7 October 2026. */
const weeks = (...kilograms: number[]): Logged[] =>
  bench(...kilograms.map((kg, index): [string, number, number] => [`2026-10-${String(7 + 7 * index).padStart(2, '0')}`, 5, kg]));

function render(logs: Logged[], units: Record<string, 'kg' | 'lb'> = {}): string {
  const overview = overviewFrom(logs, { today: '2026-11-20' });
  return renderToStaticMarkup(
    <I18nProvider language="de" setLanguage={() => undefined}>
      <ExerciseDetail
        name="Bankdrücken"
        // Newest first, as the screen hands them over.
        days={exerciseHistory(overview, BENCH)}
        trend={overview.trends.find((trend) => trend.exerciseId === BENCH)}
        // The one figure of the exercise, as the screen hands it over.
        change={exerciseChanges(overview).get(BENCH) ?? null}
        record={overview.records.get(BENCH) ?? null}
        sets={overview.sets.filter((day) => day.exerciseId === BENCH)}
        // The unit a set was typed in, by the day it lies on.
        unitOf={(setId) => {
          const day = overview.sets.find((entry) => entry.sets.some((set) => set.id === setId));
          return day ? units[day.date] : undefined;
        }}
        onClose={() => undefined}
      />
    </I18nProvider>,
  );
}

const count = (html: string, needle: string): number => html.split(needle).length - 1;
/** The markup's words. Only plain spaces are folded: a no-break space is part of a figure. */
const text = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/[ \t\n]+/g, ' ');
const chartOf = (html: string) => /<div class="trend-chart trend-chart--ends".*?<\/svg>.*?trend-chart__ticks">.*?<\/div>/s.exec(html)![0];
const labelsOf = (html: string) => [...chartOf(html).matchAll(/<span style="top:[^>]*>([^<]+)</g)].map((match) => match[1]);
/** The points the line passes through: where it starts, and where each curve ends. */
const pointsOf = (html: string) =>
  [.../class="trend-chart__line" d="([^"]+)"/.exec(html)![1]!.matchAll(/([\d.]+) ([\d.]+)(?= C|$)/g)].map((match) => `${match[1]},${match[2]}`);

describe('the exercise detail draws its sessions as a line', () => {
  // The reps rise at 60 kg, then the weight goes up and the reps rise again.
  const progression = bench(
    ['2026-10-14', 8, 60],
    ['2026-10-21', 9, 60],
    ['2026-10-28', 10, 60],
    ['2026-11-04', 8, 62.5],
    ['2026-11-11', 9, 62.5],
    ['2026-11-18', 10, 62.5],
  );

  it('one line from the baseline through every session that states a trend, and no bar', () => {
    const html = render(progression);
    expect(count(html, 'class="trend-chart__line"')).toBe(1);
    const points = pointsOf(html);
    // The baseline of the first session, then a rise from the second on.
    expect(points).toHaveLength(6);
    // The baseline is the zero line of a series that only rises: the lower
    // edge of the plot, at the left.
    expect(points[0]).toBe('0.00,100.00');
    expect(html).not.toContain('gym-detail__bar');
    expect(html).not.toContain('gym-detail__axisMax');
  });

  it('names the scale on the left: eight percent at the least, and zero', () => {
    // The series ends at +5,3 %, inside eight.
    expect(labelsOf(render(progression))).toEqual([`+8${NBSP}%`, `0${NBSP}%`]);
  });

  it('carries one change at its head: its trend, with one decimal, its state and its name', () => {
    const html = render(progression);
    // The better of the last two, 62,5 kg × 40, against the second best of
    // the four before them, 62,5 kg × 38 — 40 ÷ 38, +5,3 %.
    expect(html).toMatch(new RegExp(`class="gym-detail__change gym-detail__change--rising">\\+5,3${NBSP}%<`));
    expect(html).toContain('class="state-chip state-chip--rising">steigt<');
    expect(html).toContain('class="gym-detail__caption">Letzte 2 Einheiten gegen die 4 davor<');
  });

  it('is one card: the change, its line, then "Zuletzt" beside "Rekord" — two sets with their days, no percentage', () => {
    const html = render(progression);
    const figures = [...html.matchAll(/class="gym-detail__label">([^<]+)</g)].map((match) => match[1]);
    expect(figures).toEqual(['Zuletzt', 'Rekord']);
    const words = text(html);
    expect(words).toMatch(/Zuletzt 62,5\skg\s×\s10 18\. November Rekord 62,5\skg\s×\s10 18\. November Wie wird verglichen\?/);
    expect(count(words.slice(words.indexOf('Zuletzt')), '%')).toBe(0);
    // The line stands right under the caption, and the two sets under it.
    expect(html.indexOf('gym-detail__caption')).toBeLessThan(html.indexOf('trend-chart'));
    expect(html.indexOf('trend-chart')).toBeLessThan(html.indexOf('gym-detail__figures'));
    // Nothing above the chart but the one change: the session before (+4,2 %) is not there.
    expect(count(text(html.slice(0, html.indexOf('trend-chart'))), '%')).toBe(1);
    // The table that reads the line out says what each figure compares.
    expect(count(words, 'Trend bis zu dieser Einheit')).toBe(1);
  });

  it('says how it compares only to whoever asks', () => {
    const html = render(progression);
    expect(html).toContain('class="order-toggle" aria-expanded="false"');
    expect(html).not.toContain('order-panel');
    expect(text(html)).not.toContain('Jeder Punkt ist');
    expect(text(html)).not.toContain('Der Wert einer Übung');
  });

  it('its end point carries the state of that one change, and no figure stands at the line', () => {
    const html = render(progression);
    expect(html).toContain('trend-chart__end trend-chart__end--rising');
    // The line ends on the figure at the head: +5,26 % on a plot from 0 to
    // +8 % — 34,2 % of the way down.
    const points = pointsOf(html);
    expect(points[points.length - 1]).toBe('100.00,34.21');
    // Beneath stand its first and its last day, and nothing else.
    expect(text(/trend-chart__ticks">.*?<\/div>/s.exec(html)![0])).toContain('14. Oktober 18. November');
    expect(labelsOf(html)).toHaveLength(2);
    expect(chartOf(html)).not.toContain('+5,3');
  });

  it('a series that goes both ways has the zero line in the middle, and ends on the figure', () => {
    // 100, 100, 90, 90, 104, 104 kg: −10 % after four sessions, +4 % after
    // five and after six — the best of the last two, each time.
    const html = render(weeks(100, 100, 90, 90, 104, 104));
    expect(html).toMatch(new RegExp(`class="gym-detail__change gym-detail__change--rising">\\+4,0${NBSP}%<`));
    expect(html).toContain('trend-chart__end trend-chart__end--rising');
    expect(labelsOf(html)).toEqual([`+12${NBSP}%`, `0${NBSP}%`, `−12${NBSP}%`]);
    // Above the zero line, where a rise's colour belongs — and each session
    // where its day is: three weeks to the fourth, then one to the next.
    expect(pointsOf(html)).toEqual(['0.00,50.00', '60.00,91.67', '80.00,33.33', '100.00,33.33']);
  });

  it('holds within the band: the figure is printed, the word says "hält", and the end point is neutral', () => {
    const html = render(weeks(100, 100, 100, 101, 101, 101));
    expect(html).toMatch(new RegExp(`class="gym-detail__change gym-detail__change--holding">\\+1,0${NBSP}%<`));
    expect(html).toContain('class="state-chip state-chip--holding">hält<');
    expect(html).toContain('trend-chart__end trend-chart__end--holding');
  });

  it('widens the scale where a series goes further, both ways when it does both', () => {
    // −8,3 % after four sessions and +25 % after six: the reach is 28 — the
    // next step of four — above and below the zero line.
    expect(labelsOf(render(weeks(60, 60, 55, 55, 75, 75)))).toEqual([`+28${NBSP}%`, `0${NBSP}%`, `−28${NBSP}%`]);
  });

  it('draws no chart while there is nothing to say, but how many sessions there are and when there will be', () => {
    const steady = bench(['2026-10-14', 10, 60], ['2026-10-21', 10, 60], ['2026-10-28', 10, 60]);
    const html = render(steady);
    expect(html).not.toContain('trend-chart');
    expect(text(html)).toContain('3 Einheiten. Sobald du stärker wirst, siehst du es hier.');
    // No figure at the head either: the chip says why.
    expect(html).not.toContain('gym-detail__change');
    expect(html).toContain('class="state-chip state-chip--new">neu<');
    // And no comparison is named where none was made (D241).
    expect(html).not.toContain('gym-detail__caption');
    // The earlier of the days that reached it holds the record.
    expect(text(html)).toMatch(/Zuletzt 60\skg\s×\s10 28\. Oktober Rekord 60\skg\s×\s10 14\. Oktober/);

    const one = render(steady.slice(0, 1));
    expect(text(one)).toContain('1 Einheit. Ab der zweiten Einheit siehst du hier, ob du stärker wirst.');
  });

  it('draws the first rise as the shortest line, and says that it compares with the first sessions', () => {
    const html = render(progression.slice(0, 2));
    const points = pointsOf(html);
    expect(points[0]).toBe('0.00,100.00');
    expect(points).toHaveLength(2);
    expect(html).toContain('class="gym-detail__caption">Gegen deine ersten Einheiten<');
    expect(html).toMatch(new RegExp(`gym-detail__change--rising">\\+2,6${NBSP}%<`));
    // From the fourth on it names the sessions it compares.
    expect(render(progression.slice(0, 4))).toContain('class="gym-detail__caption">Letzte 2 Einheiten gegen die 2 davor<');
  });

  it('names more weight where it decided the figure: a raise is no setback', () => {
    // 60 kg × 10, then 62,5 kg × 7: the value alone would say −3,6 %.
    const html = render(bench(['2026-10-14', 10, 60], ['2026-10-21', 10, 60], ['2026-10-28', 10, 60], ['2026-11-04', 10, 60], ['2026-11-11', 7, 62.5]));
    expect(html).toMatch(new RegExp(`gym-detail__change--rising">\\+3,0${NBSP}%<`));
    expect(html).toContain('class="gym-detail__caption">Letzte 2 Einheiten gegen die 3 davor · mehr Gewicht<');
  });

  it('is hidden from a screen reader, which gets the same sessions as a table', () => {
    const html = render(progression);
    expect(html).toMatch(/class="trend-chart trend-chart--ends" aria-hidden="true"/);
    const table = /<table>.*<\/table>/s.exec(html)![0];
    expect(text(table)).toContain('Tag Bester Arbeitssatz Trend bis zu dieser Einheit');
    const rows = [...table.matchAll(/<tr><th scope="row">([^<]+)<\/th><td>([^<]+)<\/td><td>([^<]+)<\/td><\/tr>/g)].map(
      (match) => [match[1], match[2], match[3]],
    );
    // What the line draws, session by session: a rise from the second on,
    // and the newest row is the figure at the head.
    expect(rows).toEqual([
      ['18. November', `62,5${NBSP}kg${NBSP}×${NBSP}10`, `+5,3${NBSP}%`],
      ['11. November', `62,5${NBSP}kg${NBSP}×${NBSP}9`, `+4,2${NBSP}%`],
      ['4. November', `62,5${NBSP}kg${NBSP}×${NBSP}8`, `+3,9${NBSP}%`],
      ['28. Oktober', `60${NBSP}kg${NBSP}×${NBSP}10`, `+5,3${NBSP}%`],
      ['21. Oktober', `60${NBSP}kg${NBSP}×${NBSP}9`, `+2,6${NBSP}%`],
      ['14. Oktober', `60${NBSP}kg${NBSP}×${NBSP}8`, 'Ausgangswert'],
    ]);
  });
});

describe('the exercise detail in its new form (block 3b)', () => {
  const logs = bench(['2026-10-14', 8, 60], ['2026-10-21', 9, 60], ['2026-10-28', 10, 62.5]);

  it('begins with a stage that names the exercise and its groups', () => {
    const html = render(logs);
    expect(html).toContain('class="stage-header__title">Bankdrücken<');
    expect(html).toContain('class="stage-header__subtitle">Brust · Trizeps<');
  });

  it('names the record — the best set of all time and the day it was set', () => {
    const html = render(logs);
    const record = /class="gym-detail__figure gym-detail__record">(.*?)<\/div>/.exec(html)![1]!;
    // A day of the running year, without it (D247).
    expect(text(record).trim()).toBe(`Rekord 62,5${NBSP}kg${NBSP}×${NBSP}10 28. Oktober`);
    // The day that holds it says so, in a word.
    expect(count(html, 'class="gym-detail__dayRecord"')).toBe(1);
  });

  it('gives the record\'s day its year when it is read in another year (D247)', () => {
    vi.setSystemTime(new Date('2027-01-05T12:00:00'));
    try {
      const html = render(logs);
      const record = /class="gym-detail__figure gym-detail__record">(.*?)<\/div>/.exec(html)![1]!;
      expect(text(record).trim()).toBe(`Rekord 62,5${NBSP}kg${NBSP}×${NBSP}10 28. Oktober 2026`);
    } finally {
      vi.setSystemTime(new Date('2026-11-20T12:00:00'));
    }
  });

  it('reports no record on the first session: it sets the mark (A7), and «Zuletzt» stands alone', () => {
    const html = render(bench(['2026-10-14', 8, 60]));
    expect(html).not.toContain('gym-detail__record');
    expect(html).not.toContain('gym-detail__dayRecord');
    expect(text(html)).toMatch(/Zuletzt 60\skg\s×\s8 14\. Oktober Wie wird verglichen\?/);
  });

  it('lists every working set of a session, each in the unit it was typed in (K7)', () => {
    const html = render(
      [
        { date: '2026-10-14', exerciseId: BENCH, sets: [[8, 60], [8, 60], [7, 60]] },
        // 135 lb, typed in pounds.
        { date: '2026-10-21', exerciseId: BENCH, sets: [[8, 61.235]] },
      ],
      { '2026-10-21': 'lb' },
    );
    const days = [...html.matchAll(/class="gym-detail__daySets">(.*?)<\/span><\/span>/g)].map((match) => text(match[1]!).trim().replace(/ +/g, ' '));
    expect(days).toEqual([`135${NBSP}lb${NBSP}×${NBSP}8`, `60${NBSP}kg${NBSP}×${NBSP}8 60${NBSP}kg${NBSP}×${NBSP}8 60${NBSP}kg${NBSP}×${NBSP}7`]);
    // «Zuletzt» is that set, in its own unit too.
    expect(text(html)).toContain(`Zuletzt 135${NBSP}lb${NBSP}×${NBSP}8`);
  });
});
