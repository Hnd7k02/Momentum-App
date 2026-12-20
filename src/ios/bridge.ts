import { isValidDateKey, type DateKey } from '../core/dates';
import type { WeightEntryRecord } from '../core/model';

// The native app serves bundled resources at this origin only. No URL, SQL,
// generic evaluation, or arbitrary storage method crosses this interface.
export const native = import.meta.env.MODE === 'ios';
export type Access = { weights: boolean; widgets: boolean };
export type Summary = {
  day: DateKey;
  days: number;
  target?: number;
  active: boolean;
  kcal: number | null;
  goal?: number;
};
type Request =
  | { action: 'status' | 'weights' | 'reset' | 'ready' }
  | { action: 'access'; key: keyof Access; enabled: boolean }
  | { action: 'snapshot'; value: Summary };

export async function send(request: Request): Promise<unknown> {
  if (!native || location.protocol !== 'momentum-local:' || location.host !== 'app' || window !== window.top)
    throw new Error('Local iOS app required');
  const host = window as Window & {
    webkit?: { messageHandlers: { momentum: { postMessage(message: Request): Promise<unknown> } } };
  };
  if (!host.webkit) throw new Error('No native host');
  return host.webkit.messageHandlers.momentum.postMessage(request);
}

export function access(value: unknown): Access {
  const flags = value as Partial<Access> | null;
  return { weights: flags?.weights === true, widgets: flags?.widgets === true };
}

// Only the temporary weekly series can use Health. Manual data always wins,
// even when the sample in Health has a later time or a different source.
export function weeklyWeights(manual: WeightEntryRecord[], samples: unknown, from: DateKey, to: DateKey) {
  const used = new Set(manual.map(row => row.date));
  const result = [...manual];
  if (!Array.isArray(samples)) return result;
  for (const sample of samples) {
    const { day, grams } = sample ?? {};
    if (!isValidDateKey(day) || day < from || day > to || used.has(day)) continue;
    if (!Number.isSafeInteger(grams) || grams <= 0) continue;
    used.add(day);
    result.push({ date: day, kg: grams / 1000, id: 'health-' + day, createdAt: day, updatedAt: day });
  }
  return result;
}
