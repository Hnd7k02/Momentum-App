/** Print the first match for every query agreed before the ranking change. */
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  logLevel: 'silent',
});
try {
  const { find } = await server.ssrLoadModule('/src/core/food/catalogue.ts');
  const queries = readFileSync('docs/v10/suche.txt', 'utf8').trim().split(/\r?\n/);
  for (const line of queries) {
    const [query, ...expected] = line.split('|');
    const { rows } = find(query, 'de', []);
    const top = rows[0]?.food.name.trimEnd() || '-';
    console.log(new RegExp(expected.join('|'), 'i').test(top) ? 'OK' : 'MISS', query, top);
  }
} finally {
  await server.close();
}
