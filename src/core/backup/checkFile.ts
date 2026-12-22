import type { DateKey } from '../dates';
import type { BodyProfile } from '../model/body';
import { checkFood } from './checkFood';
import { checkProfileFile } from './checkProfile';
import { checkSingles } from './checkSingles';
import type { BackupFile } from './format';

/** What the person of the example answered for the daily target; the target itself was then set by hand. */
const ANSWERS: BodyProfile = {
  birthYear: 1996,
  heightCm: 183,
  sex: 'm',
  aim: 'lose',
  goalKg: 75,
  pace: 200,
  day: 0,
  sport: 1,
};

/**
 * The file «Prüfdaten laden» takes in: the profile of the Gym, and beside it
 * two weeks of meals, half a year of heavy singles and the answers behind the
 * daily target — so that no part of a preview is an empty page.
 */
export function checkFile(today: DateKey): BackupFile {
  const file = checkProfileFile(today);
  return {
    ...file,
    data: {
      ...file.data,
      settings: file.data.settings && { ...file.data.settings, body: ANSWERS },
      ...checkFood(today),
      ...checkSingles(today),
    },
  };
}
