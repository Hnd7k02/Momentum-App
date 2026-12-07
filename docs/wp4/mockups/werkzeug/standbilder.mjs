// Erzeugt die Körper-Standbilder der Mockups von WP4. Aufruf aus dem Repo-Wurzelordner, nach `npm ci`:
//   python3 -m http.server 8765      (in einem zweiten Fenster; liefert node_modules, public und docs aus)
//   node docs/wp4/mockups/werkzeug/standbilder.mjs [Teil des Namens]
// Braucht das in der Cloud-Session vorinstallierte Playwright und Chromium; installiert nichts.
// Die Farben sind die Richtwerte aus design.md, Abschnitt 3 (Zustand auf der Bühne). Die Stärke
// eines Anstiegs ist hier von Hand gesetzt; in der App rechnet sie eine einzige Stelle (O11).
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { alsWebp } from './webp.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const KOERPER = '#e9e9ee';      // Körperfarbe: nicht trainiert, neutrale Zone
const RUHE = '#c4c4ce';         // abgedunkelt: der Rest, wenn eine Auswahl leuchtet
const STEIGT = '#3ddc8c', HAELT = '#bfefd6', FAELLT = '#f2b441';
const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const steigt = (staerke) => ({ color: mix(KOERPER, STEIGT, 0.35 + 0.65 * staerke), emissive: STEIGT, glow: 0.05 + 0.1 * staerke, schein: '#82dba6' });
const haelt = { color: mix(KOERPER, HAELT, 0.9) };
const faellt = { color: mix(KOERPER, FAELLT, 0.7), emissive: FAELLT, glow: 0.04, schein: '#e6c460' };
const neutral = { color: KOERPER }, ruhe = { color: RUHE };
const GRUPPEN = ['chest', 'shoulders', 'biceps', 'triceps', 'core', 'back', 'quadriceps', 'hamstringsGlutes', 'forearms', 'calves'];
const alle = (spec, mehr = {}) => ({ ...Object.fromEntries(GRUPPEN.map((k) => [k, spec])), none: spec, ...mehr });
const verblasst = (anteil) => ({ color: mix(steigt(0.75).color, KOERPER, anteil) });

// Kamera wie die Bilder unter docs/wp4/design/img/: die Figur füllt das Bild fast ganz.
const GANZ = { w: 800, h: 1440, dist: 3.74, ty: 0.93 };
const abschluss = alle(ruhe, { chest: steigt(0.75), triceps: haelt, shoulders: haelt });
const zustaende = alle(neutral, { chest: steigt(0.75), quadriceps: steigt(0.25), core: haelt, shoulders: haelt, biceps: faellt });
const hinten = alle(neutral, { back: steigt(0.45), hamstringsGlutes: haelt, triceps: haelt, shoulders: haelt });
const bilder = [
  // Leerer Zustand: nichts trainiert, der Körper in seiner Farbe.
  ['koerper-leer', { ...GANZ, regions: alle(neutral) }],
  // Abschluss eines Push-Trainings: Brust mit Rekord, Trizeps und Schultern halten; der Rest ruht.
  ['koerper-abschluss', { ...GANZ, regions: abschluss }],
  ['koerper-abschluss-schein', { ...GANZ, modus: 'schein', regions: abschluss }],
  // Gemischte Datenlage von hinten.
  ['koerper-hinten', { ...GANZ, yaw: 180, regions: hinten }],
  ['koerper-hinten-schein', { ...GANZ, yaw: 180, modus: 'schein', regions: hinten }],
  // Verblassen (K3): dieselbe Brust an Tag 10, 14, 18 und 21 ohne Training.
  ['koerper-verblassen-10', { ...GANZ, regions: alle(neutral, { chest: steigt(0.75) }) }],
  ['koerper-verblassen-14', { ...GANZ, regions: alle(neutral, { chest: verblasst(4 / 11) }) }],
  ['koerper-verblassen-18', { ...GANZ, regions: alle(neutral, { chest: verblasst(8 / 11) }) }],
  ['koerper-verblassen-21', { ...GANZ, regions: alle(neutral) }],
  // Rekord im Training: die Gruppe der Übung leuchtet, der Rest ruht (das kleine Bild oben rechts).
  ['koerper-ruecken', { ...GANZ, yaw: 180, regions: alle(ruhe, { back: steigt(0.75) }) }],
  ['koerper-ruecken-schein', { ...GANZ, yaw: 180, modus: 'schein', regions: alle(ruhe, { back: steigt(0.75) }) }],
  ['koerper-rumpf', { ...GANZ, regions: alle(ruhe, { core: steigt(0.75) }) }],
  ['koerper-rumpf-schein', { ...GANZ, modus: 'schein', regions: alle(ruhe, { core: steigt(0.75) }) }],
  // Die Zustände nebeneinander an einer Figur: für die Legende im Vertrag.
  ['koerper-zustaende', { ...GANZ, regions: zustaende }],
  ['koerper-zustaende-schein', { ...GANZ, modus: 'schein', regions: zustaende }],
];
const nur = process.argv[2];
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 800, height: 1440 } });
page.on('console', (m) => { if (m.type() === 'error') console.error('Seite:', m.text()); });
for (const [name, q] of bilder) {
  if (nur && !name.includes(nur)) continue;
  await page.goto('about:blank');
  await page.goto('http://127.0.0.1:8765/docs/wp4/mockups/werkzeug/koerper-standbild.html#' + encodeURIComponent(JSON.stringify(q)));
  await page.waitForFunction('window.__done === true', null, { timeout: 60000 });
  writeFileSync(`docs/wp4/mockups/img/${name}.webp`, await alsWebp(browser, await page.locator('canvas').screenshot({ omitBackground: true }), 0.86));
  console.log('geschrieben', name);
}
await browser.close();
