import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { MUSCLE_GROUPS } from '../core/model';
import { identityToken } from '../features/body/tokens';
import { cssKeyword, cssNumber, cssToken, cssVector } from './statusPalette';

/**
 * One definition of the colours that mean something (D123, D208).
 *
 * `tokens.css` is the source; this module is the bridge TypeScript reads it
 * through. The first suite checks the bridge against the file it claims to
 * read, the second walks the source tree so a second literal of a state's
 * or a muscle's colour cannot appear in anything that ships without failing
 * here.
 */

const TOKENS_CSS = readFileSync(fileURLToPath(new URL('./tokens.css', import.meta.url)), 'utf8');
const SRC = fileURLToPath(new URL('..', import.meta.url));

function declared(name: string): string {
  const match = TOKENS_CSS.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6});`, 'i'));
  if (!match) throw new Error(`${name} is not a plain hex in tokens.css`);
  return match[1]!.toLowerCase();
}

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) sourceFiles(path, out);
    else if (/\.(ts|tsx|css|js|mjs|html)$/.test(entry)) out.push(path);
  }
  return out;
}

/** The state of the data, on light and on the stage, and the danger that is no state (contract §2.3). */
const STATE_TOKENS = [
  '--state-up',
  '--state-up-ink',
  '--state-up-tint',
  '--state-up-surface',
  '--state-down',
  '--state-down-ink',
  '--state-down-tint',
  '--stage-up',
  '--stage-hold',
  '--stage-down',
  '--stage-down-strong',
  '--stage-figure-up',
  '--danger-ink',
  '--danger-tint',
] as const;

describe('the bridge to tokens.css', () => {
  it('reads exactly the colours tokens.css declares', () => {
    for (const name of STATE_TOKENS) expect(cssToken(name)).toBe(declared(name));
    for (const muscle of MUSCLE_GROUPS) expect(cssToken(identityToken(muscle))).toBe(declared(identityToken(muscle)));
  });

  it('follows an alias to the colour it names', () => {
    // `--stage-accent` is white under its own name; `--body-held`… are plain. An alias resolves.
    expect(cssToken('--onboarding-text')).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('refuses a token that is not there, rather than returning nothing', () => {
    expect(() => cssToken('--state-nonexistent')).toThrow(/does not define/);
    expect(() => cssToken('--duration-fast')).toThrow(/not a plain hex/);
    expect(() => cssNumber('--state-up')).toThrow(/not a plain number/);
    expect(() => cssVector('--line-fill')).toThrow(/not three plain numbers/);
    expect(() => cssKeyword('--body-tone-mapping', ['aces'])).toThrow(/is none of/);
  });

  it('reads a number, three numbers and a word as what they are', () => {
    expect(cssNumber('--line-fill')).toBe(0.14);
    expect(cssVector('--body-light-key-position')).toHaveLength(3);
    expect(cssKeyword('--body-tone-mapping', ['none', 'aces'])).toBe('none');
  });

  it('the four-step palette of WP2 and WP3 is gone from the token file (contract §2.6)', () => {
    for (const name of ['--status-weak', '--status-mixed', '--status-good', '--status-strong', '--status-empty', '--data-ink']) {
      expect(() => cssToken(name)).toThrow(/does not define/);
    }
  });
});

describe('a colour that means something is written once', () => {
  const colours = [...new Set([...STATE_TOKENS.map(declared), ...MUSCLE_GROUPS.map((muscle) => declared(identityToken(muscle)))])];

  // A test may hold the token file to the contract's own value — that is
  // what `features/body/tokens.test.ts` is for. Nothing that ships may.
  const shipped = sourceFiles(SRC).filter((path) => !/\.test\.tsx?$/.test(path));

  it.each(colours)('%s appears in tokens.css and in nothing else that ships', (colour) => {
    const pattern = new RegExp(colour, 'i');
    const carriers = shipped
      .filter((path) => pattern.test(readFileSync(path, 'utf8')))
      .map((path) => path.slice(SRC.length));
    expect(carriers).toEqual(['styles/tokens.css']);
  });
});
