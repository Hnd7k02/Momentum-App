import { useToday } from '../../app/useToday';
import { addDays } from '../../core/dates';
import { formatWeekday, formatWeekdayDate } from '../../i18n/format';
import { useWords } from '../../i18n/v5';

/** «Heute», «Gestern», otherwise the weekday with its date. */
export function useDayName() {
  const today = useToday(),
    { w, language } = useWords();
  return (day: string) =>
    day === today ? w('today') : day === addDays(today, -1) ? w('yesterday') : formatWeekdayDate(language, day, today);
}

/** The same day inside a sentence: «wie gestern», «wie Freitag». */
export function useDayWord() {
  const today = useToday(),
    { w, language } = useWords();
  return (day: string) =>
    day === today ? w('onToday') : day === addDays(today, -1) ? w('onYesterday') : formatWeekday(language, day);
}
