import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * The work volume is shown and never scored (D152).
 *
 * It enters no state and no colour. That is not a property a number can be
 * tested for, so it is held where it can be: in the sources. Nothing that
 * turns a number into a state, a streak or a tint may import
 * `core/gym/volume` or name what it exports.
 */

const SRC = fileURLToPath(new URL('../../', import.meta.url));

/** Every source file that ships: no tests, no test fixtures. */
function shippedSources(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      if (entry !== 'fixtures' && entry !== 'test') shippedSources(path, out);
    } else if (/\.tsx?$/.test(entry) && !/\.test\.tsx?$/.test(entry)) {
      out.push(path);
    }
  }
  return out;
}

/** An import of the module, or a use of one of its names. */
const READS_VOLUME = /core\/gym\/volume|\.\/volume'|workVolumeByWeek|exerciseDayVolume|WeekVolume/;

/**
 * What makes a number a state, a streak or a colour — the folders that
 * remain of the list this test began with (WP4 block 1b: the rating, the
 * ranks and the Boss are gone, and with them their lines here).
 * `core/gym/` itself is listed file by file below: the volume lives there.
 */
const SCORING = [
  /^core\/config\//,
  /^core\/streaks\//,
  /^core\/pause\//,
  // How the screens read the one rule, and everything that tints the body.
  /^features\/gym\/muscleState\.ts$/,
  /^features\/gym\/muscleAnalytics\.ts$/,
  /^features\/body\//,
  /^components\/BodyRenderer\//,
];

/**
 * The files of `core/gym/` that form the metric, the trend, the state and
 * the record (K1 to K3): everything there but the volume itself and what
 * only names exercises.
 */
const GYM_SCORING = /^core\/gym\/(performance|metric|load|distribution|trend|comparable|state|records)\.ts$/;

describe('the work volume is never scored (D152)', () => {
  const sources = shippedSources(SRC).map((path) => ({ path: path.slice(SRC.length), text: readFileSync(path, 'utf8') }));

  it('is read by nothing that makes a state, a streak or a colour', () => {
    const readers = sources
      .filter(({ path }) => SCORING.some((pattern) => pattern.test(path)) || GYM_SCORING.test(path))
      .filter(({ text }) => READS_VOLUME.test(text))
      .map(({ path }) => path);
    expect(readers).toEqual([]);
  });

  it('looked at the files it names', () => {
    // A pattern that matches no file would hold nothing.
    for (const pattern of [...SCORING, GYM_SCORING]) {
      expect(sources.some(({ path }) => pattern.test(path)), String(pattern)).toBe(true);
    }
    // Each of the eight files of the metric, the trend and the state.
    expect(sources.filter(({ path }) => GYM_SCORING.test(path))).toHaveLength(8);
    expect(sources.length).toBeGreaterThan(100);
  });

  it('exists, and is read by something that only shows it', () => {
    expect(sources.some(({ path }) => path === 'core/gym/volume.ts')).toBe(true);
  });
});
