// WP4, Block 0, O9: zeichnet aus docs/wp4/bilder/o9-trendregel.json das Bild o9-trendregel.svg.
// Drei kleine Diagramme mit derselben Achse: je Gruppe die gezeigte Zahl jeden Sonntag unter der
// bestehenden Regel (30 und 90 Tage) und unter der neuen. Aufruf nach o9-trendregel.ts:
//   node docs/wp4/werkzeug/o9-bild.mjs
// Die drei Farben sind mit einem Prüfskript für Farbreihen geprüft, das nicht im Repo liegt (Abstand auch bei Farbfehlsichtigkeit,
// Kontrast zur Fläche); die Zahlen stehen als Tabelle in offene-punkte.md, das Bild ist nie ihr einziger Träger.
import { readFileSync, writeFileSync } from 'node:fs';

const data = JSON.parse(readFileSync('docs/wp4/bilder/o9-trendregel.json', 'utf8'));
const SERIES = [
  { key: 'o30', name: 'bestehend, 30 Tage', color: '#2a78d6' },
  { key: 'o90', name: 'bestehend, 90 Tage', color: '#e0730f' },
  { key: 'neu', name: 'neu (K1 + K3)', color: '#8f4bd1' },
];
const PANELS = [['chest', 'Brust'], ['quadriceps', 'Quadrizeps'], ['biceps', 'Bizeps']];
const INK = '#17181c', INK2 = '#5e5f6b', GRID = '#e3e2dd', SURFACE = '#ffffff';
const W = 1080, PW = 270, PH = 230, TOP = 96, LEFT = 52, GAP = 72;
const Y_MIN = -6, Y_MAX = 22;
const day = (key) => Date.parse(`${key}T12:00:00Z`) / 86400000;
const dates = data.series.chest.map((p) => p.date);
const x0 = day(dates[0]), x1 = day(dates[dates.length - 1]);
const lastTraining = data.tagebuch.to;
const komma = (n, d) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(d).replace('.', ',')}`;
const kurz = (key) => `${key.slice(8)}.${key.slice(5, 7)}.`;

let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 420" width="${W}" height="420" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" role="img" aria-label="Dieselben Trainings, drei Lesarten: die gezeigte Zahl von Brust, Quadrizeps und Bizeps jeden Sonntag, unter der bestehenden Regel über 30 und über 90 Tage und unter der neuen Regel. Die Werte stehen in der Tabelle daneben.">`;
svg += `<rect width="${W}" height="420" fill="${SURFACE}"/>`;
svg += `<text x="${LEFT}" y="34" font-size="20" font-weight="600" fill="${INK}">Dieselben Trainings, drei Lesarten</text>`;
svg += `<text x="${LEFT}" y="56" font-size="13" fill="${INK2}">Gezeigte Veränderung in Prozent, jeden Sonntag. Das letzte Training des Tagebuchs war am ${kurz(lastTraining)}; danach trainiert niemand mehr.</text>`;
// Legende: immer da, in Textfarbe, die Farbe trägt nur die Marke.
let lx = LEFT;
for (const s of SERIES) {
  svg += `<line x1="${lx}" y1="78" x2="${lx + 22}" y2="78" stroke="${s.color}" stroke-width="2.5" stroke-linecap="round"/><text x="${lx + 28}" y="82" font-size="13" fill="${INK}">${s.name}</text>`;
  lx += 44 + s.name.length * 7.1;
}
svg += `<line x1="${lx}" y1="78" x2="${lx + 22}" y2="78" stroke="${SERIES[2].color}" stroke-width="2.5" stroke-dasharray="2 5" stroke-linecap="round"/><text x="${lx + 28}" y="82" font-size="13" fill="${INK}">verblasst (Tag 10 bis 21)</text>`;

PANELS.forEach(([key, title], i) => {
  const px = LEFT + i * (PW + GAP), py = TOP + 34;
  const X = (d) => px + ((day(d) - x0) / (x1 - x0)) * PW;
  const Y = (v) => py + ((Y_MAX - v) / (Y_MAX - Y_MIN)) * PH;
  svg += `<text x="${px}" y="${TOP + 18}" font-size="15" font-weight="600" fill="${INK}">${title}</text>`;
  for (const v of [0, 10, 20]) {
    svg += `<line x1="${px}" y1="${Y(v)}" x2="${px + PW}" y2="${Y(v)}" stroke="${v === 0 ? '#b9b8b2' : GRID}" stroke-width="1"/>`;
    if (i === 0) svg += `<text x="${px - 8}" y="${Y(v) + 4}" font-size="11" fill="${INK2}" text-anchor="end">${v === 0 ? '0' : `+${v}`} %</text>`;
  }
  // Das letzte Training: eine feine senkrechte Marke.
  svg += `<line x1="${X(lastTraining)}" y1="${py}" x2="${X(lastTraining)}" y2="${py + PH}" stroke="#b9b8b2" stroke-width="1" stroke-dasharray="3 4"/>`;
  if (i === 0) svg += `<text x="${X(lastTraining) - 6}" y="${py + PH - 6}" font-size="11" fill="${INK2}" text-anchor="end">letztes Training des Tagebuchs</text>`;
  for (const d of [dates[0], dates[5], dates[dates.length - 1]]) svg += `<text x="${X(d)}" y="${py + PH + 18}" font-size="11" fill="${INK2}" text-anchor="middle">${kurz(d)}</text>`;

  const points = data.series[key];
  const ends = [];
  for (const s of SERIES) {
    const pts = points.filter((p) => p[s.key] !== null && p[s.key] !== undefined && (s.key !== 'neu' || p.neuState !== 'nicht trainiert'));
    if (pts.length === 0) continue;
    // Die neue Regel verblasst zwischen Tag 10 und 21: derselbe Wert, gestrichelt.
    const solid = s.key === 'neu' ? pts.filter((p) => p.fade === 0) : pts;
    const faded = s.key === 'neu' ? [solid[solid.length - 1], ...pts.filter((p) => p.fade > 0)] : [];
    const path = (list) => list.map((p, k) => `${k ? 'L' : 'M'}${X(p.date).toFixed(1)} ${Y(p[s.key]).toFixed(1)}`).join(' ');
    svg += `<path d="${path(solid)}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (faded.length > 1) svg += `<path d="${path(faded)}" fill="none" stroke="${s.color}" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"/>`;
    const last = pts[pts.length - 1];
    // Ein voller Punkt: die Regel zeigt die Zahl bis zum Schluss. Ein offener: hier endet sie.
    const ended = last.date !== dates[dates.length - 1];
    svg += `<circle cx="${X(last.date)}" cy="${Y(last[s.key])}" r="${ended ? 4 : 4.5}" fill="${ended ? SURFACE : s.color}" stroke="${ended ? s.color : SURFACE}" stroke-width="2"/>`;
    ends.push({ y: Y(last[s.key]), color: s.color, text: `${komma(last[s.key], s.key === 'neu' ? 1 : 0)} %` });
  }
  // Endwerte rechts neben dem Diagramm, in Textfarbe, mit der Marke ihrer Linie; auseinandergeschoben, wo zwei aufeinanderlägen.
  ends.sort((a, b) => a.y - b.y);
  for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 17) ends[k].y = ends[k - 1].y + 17;
  for (const e of ends) {
    svg += `<circle cx="${px + PW + 14}" cy="${e.y}" r="3.5" fill="${e.color}"/>`;
    svg += `<text x="${px + PW + 23}" y="${e.y + 4}" font-size="12" font-weight="600" fill="${INK}">${e.text}</text>`;
  }
});
svg += `<text x="${LEFT}" y="396" font-size="11" fill="${INK2}">Ein offener Punkt: Dort endet die Zahl («zu wenig» oder «nicht trainiert»). Die Werte stehen als Tabelle in offene-punkte.md.</text>`;
svg += `<text x="${LEFT}" y="411" font-size="11" fill="${INK2}">Quelle: docs/wp3/aufraeumen/momentum-pruefdaten-aufraeumen-2026-11-21.json, gerechnet mit docs/wp4/werkzeug/o9-trendregel.ts.</text>`;
svg += '</svg>\n';
writeFileSync('docs/wp4/bilder/o9-trendregel.svg', svg);
console.log('geschrieben docs/wp4/bilder/o9-trendregel.svg');
