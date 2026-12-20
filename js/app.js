// app.js: the journal (text panel), routes, the field chart, and the link to
// the land. Hash routes: #about, #dfw, #co-op, #heatwise, #contact.

import { createWorld } from './world.js';
import { createSound } from './sound.js';

// The intro follows the resume a visitor came from: ?from=ps (default), ?from=ux or ?from=pm.
const PROFILES = {
  ps: { role: 'Product strategist & UX designer', title: 'I turn what people need into products teams can build.' },
  ux: { role: 'UX strategist & designer', title: 'I design around people and what they need.' },
  pm: { role: 'Project manager & UX strategist', title: 'I keep cross-functional work moving.' },
};
const ALIASES = { product: 'ps', strategy: 'ps', design: 'ux', project: 'pm' };
let from = (new URLSearchParams(location.search).get('from') || '').toLowerCase().trim();
from = ALIASES[from] || from;
const profile = PROFILES[from] || PROFILES.ps;
document.querySelectorAll('[data-intro]').forEach((el) => { el.textContent = profile[el.dataset.intro]; });
document.title = `Ian Smith · ${profile.role}`;

const PLACES = [
  { id: 'about', scene: 'trailhead', name: 'The Trailhead', access: 'Where the road ends', roads: 'Roads in: 1. It stops here.', tone: 'dark' },
  { id: 'dfw', scene: 'tepui', name: 'The Tepui', access: 'By air only', roads: 'Roads in: 0', tone: 'light' },
  { id: 'co-op', scene: 'bayou', name: 'The Bayou', access: 'By water only', roads: 'Roads in: 0', tone: 'dark' },
  { id: 'heatwise', scene: 'canyon', name: 'The Canyon', access: 'On foot only', roads: 'Roads in: 0', tone: 'light' },
  { id: 'contact', scene: 'signal', name: 'The Lookout', access: 'By signal', roads: 'Roads in: 0. Line of sight.', tone: 'dark' },
];
const byId = Object.fromEntries(PLACES.map((p, i) => [p.id, { ...p, i }]));

const $ = (s) => document.querySelector(s);
const journal = $('#journal');
const pages = [...document.querySelectorAll('.page')];
const pins = [...document.querySelectorAll('.pin')];
const hud = $('#hud');
const mobileQ = matchMedia('(max-width: 860px)');

const sound = createSound();
const world = createWorld($('#world'), {
  panelRect: () => {
    const mobile = mobileQ.matches;
    return { mobile, width: mobile ? 0 : $('.journal').getBoundingClientRect().width, sceneH: Math.round(innerHeight * 0.52) };
  },
  onHud: (t) => { hud.textContent = t; hud.classList.toggle('on', !!t); },
  onNavigate: (id) => go(id),
  onDist: (km) => { $('#odo').textContent = `${km.toFixed(1)} km`; },
  onSound: (name) => sound.blip(name),
});
mobileQ.addEventListener('change', () => world.relayout());

// Route drawn on the field chart, in the order you travel.
const route = [];
function pinXY(id) {
  const el = pins.find((p) => p.dataset.go === id);
  return { x: parseFloat(el.style.getPropertyValue('--x')), y: parseFloat(el.style.getPropertyValue('--y')) };
}
function drawRoute() {
  let d = '';
  route.forEach((id, i) => {
    const p = pinXY(id);
    if (!i) { d += `M${p.x} ${p.y}`; return; }
    const q = pinXY(route[i - 1]);
    // Bend each leg a little: there are no straight roads here.
    const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
    const nx = -(p.y - q.y), ny = p.x - q.x;
    const bend = (i % 2 ? 0.22 : -0.18);
    d += ` Q${(mx + nx * bend).toFixed(1)} ${(my + ny * bend).toFixed(1)} ${p.x} ${p.y}`;
  });
  $('#route').setAttribute('d', d);
}

let current = null;
function go(id, { push = true, instant = false } = {}) {
  const place = byId[id] || byId.about;
  if (current === place.id) return;
  const prev = current ? byId[current] : null;
  current = place.id;
  pages.forEach((p) => { p.hidden = p.dataset.place !== place.id; });
  pins.forEach((p) => {
    p.classList.toggle('here', p.dataset.go === place.id);
    if (p.dataset.go === place.id) p.classList.add('been');
    if (p.dataset.go === place.id) p.setAttribute('aria-current', 'page'); else p.removeAttribute('aria-current');
  });
  if (route[route.length - 1] !== place.id) { route.push(place.id); if (route.length > 14) route.shift(); }
  drawRoute();
  document.body.dataset.place = place.id;
  document.body.dataset.tone = place.tone;
  $('#pt-name').textContent = place.name;
  $('#pt-access').textContent = place.access;
  $('#pt-roads').textContent = place.roads;
  document.querySelector('.scene-ui').classList.remove('arrive');
  void document.querySelector('.scene-ui').offsetWidth;
  document.querySelector('.scene-ui').classList.add('arrive');
  const dir = prev ? Math.sign(place.i - prev.i) || 1 : 1;
  world.travel(place.scene, dir);
  sound.scene(place.scene);
  if (push && location.hash.slice(1) !== place.id) history.pushState(null, '', `#${place.id}${location.search ? '' : ''}`);
  if (!instant) {
    const page = pages.find((p) => p.dataset.place === place.id);
    page.classList.remove('ink'); void page.offsetWidth; page.classList.add('ink');
    if (mobileQ.matches) {
      const top = $('.chart').getBoundingClientRect().top + scrollY - 8;
      if (scrollY > top) scrollTo({ top, behavior: 'smooth' });
    } else {
      const top = $('.chart').offsetTop - 12;
      if (journal.scrollTop > top) journal.scrollTo({ top, behavior: 'smooth' });
    }
  }
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-go]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  go(a.dataset.go);
});
addEventListener('popstate', () => go(location.hash.slice(1) || 'about', { push: false }));
addEventListener('hashchange', () => go(location.hash.slice(1) || 'about', { push: false }));

const step = (n) => go(PLACES[(byId[current].i + n + PLACES.length) % PLACES.length].id);
$('#next').addEventListener('click', () => step(1));
$('#prev').addEventListener('click', () => step(-1));
const soundBtn = $('#sound');
soundBtn.addEventListener('click', () => {
  const on = sound.toggle();
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.classList.toggle('on', on);
});
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea|select/i.test(e.target.tagName)) return;
  if (e.key === 'ArrowRight') { step(1); e.preventDefault(); }
  else if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
  else if (/^[1-5]$/.test(e.key)) go(PLACES[Number(e.key) - 1].id);
  else if (e.key === 's' || e.key === 'S') soundBtn.click();
});

go(location.hash.slice(1) || 'about', { push: false, instant: true });
