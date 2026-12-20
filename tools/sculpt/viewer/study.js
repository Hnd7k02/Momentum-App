import {
  WebGLRenderer,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  Raycaster,
  Vector2,
  MathUtils,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { vertexShader, fragmentShader } from './light.js';

const el = (s) => document.querySelector(s);
const canvas = el('canvas'),
  state = el('#state'),
  hint = el('#hint');
const views = [...document.querySelectorAll('[data-view]')];
const names = [
  'Brust',
  'Schultern',
  'Bizeps',
  'Trizeps',
  'Unterarme',
  'Bauch',
  'Rücken',
  'Quadrizeps',
  'Beinbeuger',
  'Waden',
];
const tip = hint.textContent;
const scene = new Scene(),
  camera = new PerspectiveCamera(13, 1, 0.1, 15);
const ray = new Raycaster();
const uniforms = { selected: { value: -1 }, painted: { value: true } };
const result = new ShaderMaterial({ uniforms, vertexShader, fragmentShader });
let angle = 0,
  zoom = 1,
  focusY = 0,
  renderer,
  model,
  frame = 0;
const { clamp, degToRad } = MathUtils;
const detailScale = 1.34;
const pointers = new Map();
let tap = null;
function frameHeight(scale) {
  const host = canvas.parentElement;
  const aspect = host.clientWidth / host.clientHeight;
  const fit = Math.max(1.815, 0.89 / aspect);
  // Leave both hands inside the detail crop, including on tall phones.
  const detail = Math.max(fit, 1.14 / aspect);
  return MathUtils.lerp(fit, detail, clamp((scale - 1) / (detailScale - 1), 0, 1)) / scale;
}
function draw() {
  frame = 0;
  if (!model || !renderer) return;
  const w = canvas.parentElement.clientWidth,
    h = canvas.parentElement.clientHeight;
  // Extend a close-up into the glass margins. Keep the same projection
  // in the interactive area while the edges fade out behind the controls.
  const bleed =
    zoom > 1.01 && !matchMedia('(orientation: landscape) and (max-height:550px)').matches ? 29 : 0;
  const buffer = h + bleed * 2;
  if (!w || !h) return;
  if (
    Math.floor(w * renderer.getPixelRatio()) !== canvas.width ||
    Math.floor(buffer * renderer.getPixelRatio()) !== canvas.height
  )
    renderer.setSize(w, buffer, false);
  camera.aspect = w / h;
  const fit = frameHeight(1);
  const height = frameHeight(zoom);
  const center = clamp(focusY, -0.5, 0.5) * (fit - height);
  // Look up slightly in the portrait. Lead the three-quarter view by
  // the same amount on either side, keeping the axial views centred.
  const portrait = MathUtils.smoothstep(zoom, 1, detailScale) * MathUtils.smoothstep(focusY, 0, 0.48);
  const yaw = degToRad(angle);
  const pitch = degToRad(5.85) * portrait;
  const distance = height / (2 * Math.tan(degToRad(camera.fov / 2)));
  const lead = 0.013 * Math.sin(2 * yaw) * portrait;
  camera.position.set(lead, center - distance * Math.sin(pitch), distance * Math.cos(pitch));
  camera.rotation.x = pitch;
  camera.setViewOffset(w, h, 0, -bleed, w, buffer);
  model.rotation.y = yaw;
  renderer.render(scene, camera);
}
function redraw() {
  if (!frame) frame = requestAnimationFrame(draw);
}
function controls() {
  const pressed = (b, x) => b.setAttribute('aria-pressed', String(x));
  views.forEach((b) => pressed(b, Math.abs(((angle - Number(b.dataset.view) + 900) % 360) - 180) < 1));
  el('main').classList.toggle('zoom', zoom > 1.01);
  pressed(el('#paint'), uniforms.painted.value);
  pressed(el('#detail'), zoom > 1.3);
  el('#detail span').textContent = zoom > 1.3 ? 'Ganzkörper' : 'Detail';
  hint.textContent = names[uniforms.selected.value] ?? tip;
  redraw();
}
// Preserve the vertical point under the fingers or cursor, so that a
// pinch on the shorts stays there instead of travelling to the head.
function magnify(scale, clientY) {
  const rect = canvas.parentElement.getBoundingClientRect();
  const cursor = 0.5 - (clientY - rect.top) / rect.height;
  const next = clamp(scale, 1, 2.8);
  const fit = frameHeight(1);
  const before = frameHeight(zoom);
  const after = frameHeight(next);
  const target = focusY * (fit - before) + cursor * (before - after);
  focusY = next === 1 ? 0 : clamp(target / (fit - after), -0.5, 0.5);
  setPose(angle, next);
}
function setPose(yaw, scale) {
  angle = yaw % 360;
  zoom = clamp(scale, 1, 2.8);
  if (zoom === 1) focusY = 0;
  controls();
}
function pick(x, y) {
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(new Vector2(((x - r.left) / r.width) * 2 - 1, 1 - (2 * (y - r.top)) / r.height), camera);
  const hit = ray.intersectObject(model)[0];
  let selected = -1,
    best = 0.3;
  if (hit) {
    for (const index of [hit.face.a, hit.face.b, hit.face.c]) {
      const attrs = model.geometry.attributes;
      if (attrs._surface.getZ(index) > 0.5) continue;
      for (let i = 0; i < names.length; i++) {
        const group = [attrs._groups_a, attrs._groups_b, attrs._surface][Math.floor(i / 4)];
        const value = group.getComponent(index, i % 4);
        if (value > best) {
          best = value;
          selected = i;
        }
      }
    }
  }
  if (selected >= 0) uniforms.painted.value = true;
  uniforms.selected.value = uniforms.selected.value === selected ? -1 : selected;
  controls();
}
function span() {
  const [a, b] = pointers.values();
  return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
}
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  const p = { x: e.clientX, y: e.clientY };
  pointers.set(e.pointerId, p);
  tap = pointers.size === 1 ? p : null;
});
canvas.addEventListener('pointermove', (e) => {
  const old = pointers.get(e.pointerId);
  if (!old) return;
  const d = span(),
    x = e.clientX,
    y = e.clientY;
  pointers.set(e.pointerId, { x, y });
  if (d > 2) {
    const [a, b] = pointers.values();
    magnify((zoom * span()) / d, (a.y + b.y) / 2);
    return;
  }
  if (tap && Math.hypot(x - tap.x, y - tap.y) < 5) return;
  tap = null;
  setPose(angle + ((x - old.x) * 235) / Math.min(canvas.clientWidth, 540), zoom);
});
canvas.addEventListener('pointerup', (e) => {
  if (tap && model) pick(e.clientX, e.clientY);
  tap = null;
  pointers.delete(e.pointerId);
});
canvas.addEventListener('pointercancel', (e) => {
  pointers.delete(e.pointerId);
  tap = null;
});
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    magnify(zoom * Math.exp(-0.001 * e.deltaY), e.clientY);
  },
  { passive: false },
);
canvas.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') setPose(angle - 15, zoom);
  if (e.key === 'ArrowRight') setPose(angle + 15, zoom);
  if (e.key === '+') setPose(angle, zoom + 0.2);
  if (e.key === '-') setPose(angle, zoom - 0.2);
});
views.forEach((b) => (b.onclick = () => setPose(Number(b.dataset.view), zoom)));
el('#detail').onclick = () => {
  focusY = 0.484;
  zoom > 1.3 ? setPose(0, 1) : setPose(-41, detailScale);
};
el('#paint').onclick = () => {
  uniforms.painted.value = !uniforms.painted.value;
  uniforms.selected.value = -1;
  controls();
};
el('#reset').onclick = () => {
  uniforms.selected.value = -1;
  uniforms.painted.value = true;
  setPose(0, 1);
};
async function start() {
  renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const asset = el('#geometry');
  const loader = new GLTFLoader();
  const gltf = asset
    ? await loader.parseAsync(Uint8Array.from(atob(asset.textContent), (c) => c.charCodeAt(0)).buffer, '')
    : await loader.loadAsync('./forma.glb');
  model = gltf.scene.children[0];
  model.material.dispose();
  model.material = result;
  scene.add(model);
  new ResizeObserver(redraw).observe(canvas.parentElement);
  canvas.addEventListener('webglcontextrestored', redraw);
  draw();
  state.hidden = true;
}
start().catch((error) => {
  console.error(error);
  state.textContent = '3D konnte nicht geladen werden. Bitte lade die Seite neu.';
});
