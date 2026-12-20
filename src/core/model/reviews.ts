import { isValidDateKey, type DateKey } from '../dates';
import { correctionId, type Correction } from '../gym/comparable';

export type Review =
  | { id: string; kind: 'prior'; sessionId: string; exerciseId: string; choice: Correction }
  | { id: string; kind: 'complete'; day: DateKey; items: string[] }
  | { id: 'weekly'; kind: 'weekly' };

function text(x: unknown): x is string {
  return typeof x === 'string' && x.length > 0 && x.length <= 256;
}

export function validReview(row: Record<string, unknown>) {
  if (row.kind === 'weekly') return row.id === 'weekly' && Object.keys(row).length === 2;
  if (row.kind === 'prior')
    return (
      Object.keys(row).length === 5 &&
      text(row.sessionId) &&
      text(row.exerciseId) &&
      row.id === correctionId(row.sessionId, row.exerciseId) &&
      (row.choice === 'yes' || row.choice === 'no')
    );
  return (
    row.kind === 'complete' &&
    Object.keys(row).length === 4 &&
    isValidDateKey(row.day) &&
    row.id === row.day &&
    Array.isArray(row.items) &&
    row.items.length > 0 &&
    row.items.every((x) => typeof x === 'string' && x.length > 0 && x.length < 2048)
  );
}
