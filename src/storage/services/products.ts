import { product } from '../../core/food/off';
import { market, rankHits, type Hit } from '../../core/food/online';
import { validCode } from '../../core/food/gtin';
export type { Hit };
const active = new Map<string, Promise<Hit[]>>();
const recent = { search: [] as number[], code: [] as number[] };
let blocked = 0;
export function lookup(kind: 'code' | 'search', query: string, lang: string) {
  const key = [kind, lang, query].join(':');
  const existing = active.get(key);
  if (existing) return existing;
  const work = request(kind, query, lang).finally(() => active.delete(key));
  active.set(key, work);
  return work;
}
async function request(kind: 'code' | 'search', query: string, lang: string): Promise<Hit[]> {
  const scan = kind === 'code';
  if (!navigator.onLine || !query.trim() || (scan && !validCode(query))) throw Error('offline');
  const now = Date.now();
  const times = (recent[kind] = recent[kind].filter((t) => now - t < 60000));
  if (now < blocked || times.length >= (scan ? 100 : 10)) throw Error('limited');
  times.push(now);
  const url = scan
    ? 'https://world.openfoodfacts.org/api/v3/product/' + query + '.json?app_name=Momentum&app_version=5'
    : 'https://search.openfoodfacts.org/search?q=' + encodeURIComponent(query) + '&page_size=20';
  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
    });
    if (response.status === 429) {
      const retry = response.headers.get('Retry-After') || '60';
      blocked = Math.max(now + 60000, now + Number(retry) * 1000 || Date.parse(retry) || 0);
      throw Error('limited');
    }
    if (response.status === 404 && scan) return [];
    if (!response.ok) throw Error('offline');
    const data = await response.json();
    const list = scan ? [data.product] : data.hits;
    const hits: (Hit & { market: number })[] = [];
    for (const raw of list) {
      const food = product(raw, lang, scan ? query : undefined);
      if (!food) continue;
      const image = raw.image_front_small_url;
      hits.push({
        food,
        market: market(raw.countries_tags),
        image:
          typeof image === 'string' &&
          /^https:\/\/images\.openfoodfacts\.org\/images\/products\/[\w./-]+\.jpg$/.test(image)
            ? image
            : undefined,
      });
    }
    return scan ? hits : rankHits(hits, query, lang === 'en' ? 'en' : 'de');
  } finally {
    clearTimeout(timer);
  }
}
// In-memory thumbnails only. No URLs, API results or images in backups.
const images = new Map<string, Blob>();
export const clearImages = () => images.clear();
export async function thumbnail(url: string, signal: AbortSignal) {
  const cached = images.get(url);
  if (cached) return cached;
  const r = await fetch(url, { credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal });
  if (!r.ok || r.headers.get('content-type') !== 'image/jpeg') throw Error();
  const blob = await r.blob();
  if (blob.size > 200000 || signal.aborted) throw Error();
  if (images.size >= 32) images.delete(images.keys().next().value!);
  images.set(url, blob);
  return blob;
}
