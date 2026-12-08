// Hilfen für die Mockups von WP4 (Block 0). Kein Produktcode.
// 1. Der Zustand einer Seite steht in der Adresse: plaene.html#leer setzt <html data-state="leer">.
// 2. <svg data-icon="name"> wird zu einem Symbol. 3. <svg data-spark="…"> wird zu einer Verlaufslinie
//    in der Muskelfarbe mit heller Fläche darunter (design.md, Abschnitt 6.1).
const state = location.hash.slice(1);
if (state) document.documentElement.dataset.state = state;
addEventListener('hashchange', () => location.reload());
const tokens = (v) => v.split(/\s+/).filter(Boolean);
for (const e of document.querySelectorAll('[data-show]')) {
  const t = tokens(e.dataset.show);
  e.hidden = !(state ? t.includes(state) : t.includes('start'));
}
for (const e of document.querySelectorAll('[data-hide]')) {
  const t = tokens(e.dataset.hide);
  if (state && (t.includes(state) || t.includes('andere'))) e.hidden = true;
}

const ICONS = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  play: '<path d="M8 5l11 7-11 7z" fill="currentColor" stroke-linejoin="round"/>',
  settings: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  plans: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
  copy: '<rect x="8" y="8" width="11" height="11" rx="3"/><path d="M5 15V7a2 2 0 0 1 2-2h8"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  lock: '<rect x="6" y="11" width="12" height="9" rx="2.5"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/>',
  pencil: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>',
  calendar: '<rect x="4" y="6" width="16" height="14" rx="3"/><path d="M4 10h16M9 4v4M15 4v4"/>',
  flame: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
  medal: '<circle cx="12" cy="15" r="5.2"/><circle cx="12" cy="15" r="1.4"/><path d="M8.6 3.5l1.7 6.4M15.4 3.5l-1.7 6.4"/>',
};
for (const el of document.querySelectorAll('svg[data-icon]')) {
  const size = el.dataset.size ?? 20;
  el.setAttribute('viewBox', '0 0 24 24');
  el.setAttribute('width', size);
  el.setAttribute('height', size);
  el.setAttribute('fill', 'none');
  el.setAttribute('stroke', 'currentColor');
  el.setAttribute('stroke-width', el.dataset.stroke ?? '1.9');
  el.setAttribute('stroke-linecap', 'round');
  el.setAttribute('stroke-linejoin', 'round');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = ICONS[el.dataset.icon] ?? '';
}
// Der Ziehgriff: sechs Punkte.
for (const el of document.querySelectorAll('svg[data-grip]')) {
  el.setAttribute('viewBox', '0 0 24 24');
  el.setAttribute('width', 16);
  el.setAttribute('height', 16);
  el.setAttribute('fill', 'currentColor');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = [5, 12, 19].map((y) => `<circle cx="8" cy="${y}" r="1.8"/><circle cx="16" cy="${y}" r="1.8"/>`).join('');
}
// Verlaufslinie: data-spark="0,1,1.5,3" sind Prozentwerte auf der gemeinsamen Skala ±8 %.
// Eine Seite, die Linien erst später einsetzt, ruft zeichneLinien() noch einmal.
window.zeichneLinien = () => {
for (const el of document.querySelectorAll('svg[data-spark]')) {
  const values = el.dataset.spark.split(',').map(Number);
  const w = Number(el.dataset.w ?? (window.innerWidth < 375 ? 64 : 84)), h = Number(el.dataset.h ?? 26), scale = Number(el.dataset.scale ?? 8);
  const color = getComputedStyle(el).getPropertyValue('--c').trim() || '#1c1c1e';
  const x = (i) => 1 + (i * (w - 2)) / (values.length - 1);
  const y = (v) => h / 2 - (Math.max(-scale, Math.min(scale, v)) / scale) * (h / 2 - 2);
  const points = values.map((v, i) => [x(i), y(v)]);
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length; i++) {
    const [px, py] = points[i - 1], [cx, cy] = points[i];
    const mx = (px + cx) / 2;
    d += ` C${mx} ${py} ${mx} ${cy} ${cx} ${cy}`;
  }
  el.setAttribute('viewBox', `0 0 ${w} ${h}`);
  el.setAttribute('width', w);
  el.setAttribute('height', h);
  el.setAttribute('aria-hidden', 'true');
  const area = el.dataset.area === 'no' ? '' : `<path d="${d} L${w - 1} ${h} L1 ${h} Z" fill="${color}" opacity="0.14"/>`;
  el.innerHTML = `${area}<path d="${d}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>`;
}
};
window.zeichneLinien();
