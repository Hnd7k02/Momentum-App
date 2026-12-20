import { createRepository } from '../repositories/base';
import { correctionId, type Correction } from '../../core/gym/comparable';
import type { Review } from '../../core/model/reviews';

export const reviews = createRepository<Review>('reviews');

export function correctOrder(sessionId: string, exerciseId: string, choice?: Correction) {
  const id = correctionId(sessionId, exerciseId);
  return choice ? reviews.put({ id, kind: 'prior', sessionId, exerciseId, choice }) : reviews.remove(id);
}

export async function corrections() {
  const map = new Map<string, Correction>();
  for (const row of await reviews.getAll()) if (row.kind === 'prior') map.set(row.id, row.choice);
  return map;
}
