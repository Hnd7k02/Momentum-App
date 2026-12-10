import { describe, expect, it } from 'vitest';
import { DEFAULT_DB_NAME, databaseName } from '../storage/db';
import { LEGACY_DB_NAME, LEGACY_PREVIEW_DB_NAME, legacyDatabaseName } from '../storage/legacyData';
import { isPreviewBuild } from './preview';

/**
 * The preview is a statement of the build (WP4 block 1b, D214), not a name
 * of the database: the live app has a database of its own name too, and
 * would otherwise take itself for the preview.
 */
describe('the preview build', () => {
  it('is the one that says so', () => {
    expect(isPreviewBuild('1')).toBe(true);
    expect(isPreviewBuild('true')).toBe(true);
    expect(isPreviewBuild(undefined)).toBe(false);
    expect(isPreviewBuild('')).toBe(false);
    expect(isPreviewBuild('0')).toBe(false);
  });

  it('is not this build: the tests run as the live app', () => {
    expect(isPreviewBuild()).toBe(false);
  });

  it('looks for the preview before WP4, and the live app for its own', () => {
    expect(legacyDatabaseName(true)).toBe(LEGACY_PREVIEW_DB_NAME);
    expect(legacyDatabaseName(false)).toBe(LEGACY_DB_NAME);
  });
});

describe('the database a build opens', () => {
  it('is momentum-gym, or a name of that family the build gives', () => {
    expect(databaseName(undefined)).toBe('momentum-gym');
    expect(databaseName('momentum-gym')).toBe('momentum-gym');
    expect(databaseName('momentum-gym-preview-1b')).toBe('momentum-gym-preview-1b');
    // The preview of D250 opens a database of its own: a day with two workouts is new data.
    expect(databaseName('momentum-gym-preview-rc2')).toBe('momentum-gym-preview-rc2');
  });

  it('is never the database of the app before WP4', () => {
    // Opening it with this build's version would upgrade the old data.
    expect(databaseName(LEGACY_DB_NAME)).toBe(DEFAULT_DB_NAME);
    expect(databaseName(LEGACY_PREVIEW_DB_NAME)).toBe(DEFAULT_DB_NAME);
    expect(databaseName('other')).toBe(DEFAULT_DB_NAME);
    expect(databaseName('momentum-gymnastics')).toBe(DEFAULT_DB_NAME);
    expect(databaseName('')).toBe(DEFAULT_DB_NAME);
  });
});
