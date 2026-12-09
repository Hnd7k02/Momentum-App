import type { Language, Translator } from '../../i18n';
import { shownChangeText, shownTrendOfChange, type ShownTrend } from './muscleState';

/**
 * A change as the one line a list, a tile or a card has room for: "+9,4 %",
 * "−4,1 %", and the word for everything inside the band.
 *
 * Rounding and band are the core's (`core/gym/state.ts`) — this only
 * chooses the words. Where a figure stands alone on a line, a change inside
 * the band is the word and not "+1,2 %": a bare "+1,2 %" in the text colour
 * would read as a rise, and the word is the statement the band makes. The muscle rows and the figure
 * above them have room for both and print both.
 */
export interface ChangeWords {
  text: string;
  trend: ShownTrend;
}

export function changeWords(change: number | null, t: Translator, language: Language): ChangeWords | null {
  const text = shownChangeText(change, language);
  const trend = shownTrendOfChange(change);
  if (text === null || trend === null) return null;
  return { text: trend === 'unchanged' ? t('gym.change.unchanged') : text, trend };
}
