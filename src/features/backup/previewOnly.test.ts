import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PREVIEW_BUILD, isPreviewBuild } from '../../app/preview';
import { de } from '../../i18n/de';
import { en } from '../../i18n/en';
import { PreviewCheckData, PreviewStart } from './previewOnly';

/**
 * The check data is packed into a preview build and into no other (WP4
 * block 6, D248).
 *
 * What a build holds is read from its files (`scripts/verify/release.mjs`).
 * What can be said here is what keeps it so: one place names the row, as a
 * file of its own; nothing that ships imports the profile beside the row;
 * and the catalogues, which every build packs, say no word of it.
 */
const SRC = join(__dirname, '..', '..');

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.(ts|tsx)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

/** The files of `src/` that ship and import a module whose path ends in `name`. */
function importersOf(name: string): string[] {
  const pattern = new RegExp(`(?:from\\s+|import\\s*\\(\\s*)['"][^'"]*/${name}['"]`);
  return sources(SRC)
    .filter((path) => pattern.test(readFileSync(path, 'utf8')))
    .map((path) => relative(SRC, path))
    .sort();
}

describe('the check data, in a preview build only', () => {
  it('this build is not the preview, by the constant as by the call', () => {
    expect(PREVIEW_BUILD).toBe(false);
    expect(PREVIEW_BUILD).toBe(isPreviewBuild());
  });

  it('so it has no row to offer, and its introduction no second way on', () => {
    expect(PreviewCheckData).toBeNull();
    expect(PreviewStart).toBeNull();
  });

  it('one place names the row, and asks for it as a file of its own', () => {
    expect(importersOf('CheckData')).toEqual(['features/backup/previewOnly.ts']);
    const source = readFileSync(join(SRC, 'features/backup/previewOnly.ts'), 'utf8');
    expect(source).toMatch(/PREVIEW_BUILD\s*\?\s*lazy\(\(\) =>\s*import\('\.\/CheckData'\)/);
    // A file that does not arrive leaves the row out and never throws into the render.
    expect(source).toMatch(/import\('\.\/CheckData'\)\.then\([\s\S]*default: module\.CheckData[\s\S]*default: NoRow/);
    expect(source).not.toMatch(/^import .*CheckData/m);
  });

  it('nothing that ships imports the profile, its food or its singles but the file the row loads', () => {
    expect(importersOf('checkFile')).toEqual(['features/backup/CheckData.tsx']);
    for (const part of ['checkProfile', 'checkFood', 'checkSingles']) {
      expect(importersOf(part)).toEqual(['core/backup/checkFile.ts']);
    }
  });

  it('the catalogues, which every build packs, say no word of it', () => {
    for (const catalogue of [de, en]) {
      for (const [key, text] of Object.entries(catalogue)) {
        expect(key.startsWith('checkData.'), key).toBe(false);
        expect(/Prüfdaten|check data/i.test(text), `${key}: ${text}`).toBe(false);
      }
    }
  });

  it('the build writes its statement into the source, whether it is made or not', () => {
    const config = readFileSync(join(SRC, '..', 'vite.config.ts'), 'utf8');
    expect(config).toContain("'import.meta.env.VITE_MOMENTUM_PREVIEW': JSON.stringify(process.env.VITE_MOMENTUM_PREVIEW ?? '')");
  });
});
