// Bilder der Mockups von WP4 in drei Breiten. Aufruf aus dem Repo-Wurzelordner:
//   python3 -m http.server 8765      (in einem zweiten Fenster)
//   node docs/wp4/mockups/werkzeug/screenshots.mjs [Teil des Namens]
// Schreibt docs/wp4/mockups/bilder/<name>-<breite>.webp (doppelte Auflösung) und meldet je Bild, was der
// Vertrag verbietet: seitliches Überlaufen, Text unter 11 px, abgeschnittener Text, Tippflächen unter 44 px.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { alsWebp } from './webp.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASIS = 'http://127.0.0.1:8765/docs/wp4/mockups/';

// [Name des Bildes, Datei mit Zustand, ganze Seite statt Fenster]
export const SEITEN = [
  ['01-home', 'home.html'],
  ['01-home-leer', 'home.html#leer'],
  ['01-home-laeuft', 'home.html#laeuft'],
  ['02-planwahl', 'planwahl.html'],
  ['03-plaene', 'plaene.html'],
  ['03-plaene-leer', 'plaene.html#leer'],
  ['04-plan-editor', 'plan-editor.html'],
  ['04-plan-editor-geloescht', 'plan-editor.html#geloescht'],
  ['05-uebungssuche', 'uebungssuche.html'],
  ['05-uebungssuche-suche', 'uebungssuche.html#suche'],
  ['05-uebungssuche-eigene', 'uebungssuche.html#eigene'],
  ['06-erfolge', 'erfolge.html', true],
  ['06-erfolge-leer', 'erfolge.html#leer'],
  ['07-abschluss', 'abschluss.html'],
  ['07-abschluss-frei', 'abschluss.html#frei'],
  ['08-muskelgruppen', 'muskelgruppen.html', true],
  ['09-einstellungen', 'einstellungen.html', true],
  ['09-einstellungen-pause', 'einstellungen.html#pause'],
  ['10-onboarding-1', 'onboarding.html'],
  ['10-onboarding-2', 'onboarding.html#2'],
  ['10-onboarding-2-gewaehlt', 'onboarding.html#gewaehlt'],
  ['10-onboarding-3', 'onboarding.html#3'],
  ['10-onboarding-3-gewaehlt', 'onboarding.html#kg'],
  ['11-training-typen', 'training.html'],
  ['11-training-zeit', 'training.html#zeit'],
  ['11-training-frage', 'training.html#frage'],
  ['12-nachtragen', 'nachtragen.html'],
];
const nur = process.argv[2];
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
let befunde = 0;
for (const [breite, hoehe] of [[393, 852], [430, 932], [320, 693]]) {
  const ctx = await browser.newContext({ viewport: { width: breite, height: hoehe }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') console.error('Seite:', m.text()); });
  for (const [name, datei, ganz] of SEITEN) {
    if (nur && !name.includes(nur)) continue;
    await page.goto('about:blank');
    const antwort = await page.goto(BASIS + datei);
    if (!antwort || !antwort.ok()) { console.log(`${name}: fehlt`); continue; }
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => document.fonts.ready);
    const b = await page.evaluate(() => {
      const sichtbar = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
      const alle = [...document.querySelectorAll('body *')].filter(sichtbar);
      const text = alle.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
      return {
        zuBreit: document.documentElement.scrollWidth > window.innerWidth,
        klein: text.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 10.99).map((e) => e.textContent.trim().slice(0, 20)),
        abgeschnitten: text.filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible').map((e) => e.textContent.trim().slice(0, 24)),
        ausserhalb: text.filter((e) => !e.closest('.filters')).filter((e) => { const r = e.getBoundingClientRect(); return r.right > window.innerWidth + 0.5 || r.left < -0.5; }).map((e) => e.textContent.trim().slice(0, 24)),
        // Die Tippfläche ist die Fläche des Elements samt einem eingerückten ::before. Die eine Ausnahme:
        // eine Reihe aus sieben (Wochenziel, Tage) bricht nie um; unter 375 px ist ihre Zelle so breit wie ihr Anteil.
        knapp: [...document.querySelectorAll('button, a, [role=button]')].filter(sichtbar).filter((e) => {
          const r = e.getBoundingClientRect(); const v = getComputedStyle(e, '::before'); const n = (x) => (Number.isFinite(parseFloat(x)) ? parseFloat(x) : 0);
          const mit = v.content !== 'none' && v.position === 'absolute' && getComputedStyle(e).position !== 'static';
          const w = mit ? Math.max(r.width, r.width - n(v.left) - n(v.right)) : r.width;
          const h = mit ? Math.max(r.height, r.height - n(v.top) - n(v.bottom)) : r.height;
          const sieben = e.closest('[data-seven]') && window.innerWidth < 375;
          return (!sieben && w < 43.5) || h < 43.5;
        }).map((e) => (e.getAttribute('aria-label') || e.textContent.trim()).slice(0, 20)),
      };
    });
    writeFileSync(`docs/wp4/mockups/bilder/${name}-${breite}.webp`, await alsWebp(browser, await page.screenshot({ fullPage: !!ganz }), 0.9));
    const zeile = [b.zuBreit && 'ZU BREIT', b.klein.length && `unter 11 px: ${b.klein.join(' | ')}`, b.abgeschnitten.length && `abgeschnitten: ${b.abgeschnitten.join(' | ')}`, b.ausserhalb.length && `ausserhalb: ${b.ausserhalb.join(' | ')}`, b.knapp.length && `unter 44 px: ${b.knapp.join(' | ')}`].filter(Boolean);
    befunde += zeile.length;
    console.log(`${name}-${breite}: ${zeile.length ? zeile.join('; ') : 'ohne Befund'}`);
  }
  await ctx.close();
}
// Vergleichsbilder, die keine Screens sind: einmal, in ihrer eigenen Breite.
for (const [name, datei, breite] of [['o5-muskelfarben', 'o5-muskelfarben.html', 1136]]) {
  if (nur && !name.includes(nur)) continue;
  const ctx = await browser.newContext({ viewport: { width: breite, height: 800 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(BASIS + datei);
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  writeFileSync(`docs/wp4/mockups/bilder/${name}.webp`, await alsWebp(browser, await page.screenshot({ fullPage: true }), 0.92));
  console.log(`${name}: geschrieben`);
  await ctx.close();
}
await browser.close();
console.log(befunde ? `${befunde} Befunde` : 'alle ohne Befund');
