import * as store from './store.js';
import * as M from './model.js';
import { icons } from './icons.js';
import today from './pages/today.js';
import habits from './pages/habits.js';
import cleaning from './pages/cleaning.js';
import more, { hub } from './pages/more.js';
import { SECTIONS, sectionOf } from './sections.js';
import { writeSnapshot } from './reminders.js';
import settings from './pages/settings.js';
import goals from './pages/goals.js';
import challenge from './pages/challenge.js';
import badhabits from './pages/badhabits.js';
import fitness from './pages/fitness.js';
import trackers from './pages/trackers.js';
import tarot from './pages/tarotjournal.js';
import food from './pages/food.js';
import planner from './pages/planner.js';
import budget from './pages/budget.js';
import manifest from './pages/manifest.js';
import heart from './pages/heart.js';
import hard from './pages/hard.js';

// Every page. Which tab or sidebar group it sits under comes from js/sections.js.
const routes = {
  today: { page: today }, habits: { page: habits }, home: { page: cleaning }, tarot: { page: tarot }, settings: { page: settings },
  goals: { page: goals }, challenge: { page: challenge }, badhabits: { page: badhabits }, fitness: { page: fitness }, trackers: { page: trackers },
  food: { page: food }, planner: { page: planner }, budget: { page: budget }, manifest: { page: manifest }, heart: { page: heart }, hard: { page: hard },
  hub: { page: hub }, more: { page: more },
};

const main = document.getElementById('main');
const nav = document.getElementById('nav');

function current() {
  const [name, param] = (location.hash.replace(/^#\/?/, '').split('?')[0] || 'today').split('/');
  return routes[name] ? [name, param] : ['today'];
}

function renderNav(name, param) {
  const sec = sectionOf(name, param);
  const here = name + (param ? '/' + param : '');
  // phone: one tab per section · PC: every section with its own links
  const tabs = SECTIONS.map(s => `<a href="#/${s.home}" class="tab-only ${sec?.id === s.id ? 'active' : ''}" ${sec?.id === s.id ? 'aria-current="page"' : ''}>${icons[s.icon]}<span>${s.tab}</span></a>`).join('');
  const side = SECTIONS.map(s => `<div class="side-only side-label tiny faint">${s.home.startsWith('hub/') ? `<a href="#/${s.home}">${s.label}</a>` : s.label}</div>` +
    s.side.map(([href, label, icon]) => { const on = here === href || (href === name && !s.side.some(x => x[0] === here)); return `<a href="#/${href}" class="side-only ${on ? 'active' : ''}" ${on ? 'aria-current="page"' : ''}>${icons[icon]}<span>${label}</span></a>`; }).join('')).join('') +
    `<div class="side-only side-label tiny faint">app</div><a href="#/settings" class="side-only ${name === 'settings' ? 'active' : ''}">${icons.gear}<span>Settings & reminders</span></a>`;
  nav.innerHTML = `<div class="brand"><span class="script">Stardust</span><div class="tiny faint">my goals · my rhythm</div></div>` + tabs + side;
}

let lastRoute = null;
export function render() {
  const [name, param] = current();
  const routeId = name + '/' + (param || '');
  renderNav(name, param);
  const same = routeId === lastRoute;
  const y = same ? window.scrollY : 0;
  main.onclick = main.oninput = main.onchange = main.onsubmit = main.onkeydown = null;
  routes[name].page(main, param);
  addBackLink(name, param);
  if (!same) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
  else window.scrollTo(0, y);
  lastRoute = routeId;
  attachSyncDots();
}
window.addEventListener('hashchange', render);

// pages redraw themselves after every tap, so put the back link back each time they do
new MutationObserver(() => { const [n, p] = current(); addBackLink(n, p); }).observe(main, { childList: true });

/** "‹ Goals" (or Money, Heart, Today) above the page title, back to the section's menu. Phone only. */
function addBackLink(name, param) {
  const s = sectionOf(name, param);
  if (!s || name === 'hub' || s.id === 'food' || name === 'today') return;
  if (['challenge', 'badhabits'].includes(name) && param) return; // these have their own back link
  const headEl = main.querySelector('.page-head');
  if (!headEl || headEl.querySelector('.back-link')) return;
  headEl.firstElementChild.insertAdjacentHTML('afterbegin', `<a href="#/${s.home}" class="back-link">${icons.left}<span>${s.tab}</span></a>`);
}
// Re-draw when data arrives from your other device (but not while typing).
store.onRemoteChange(() => {
  const a = document.activeElement;
  if (a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && a.type !== 'checkbox'))) return;
  render();
});

// Little sync indicator in each page header
let lastStatus = store.getStatus();
function attachSyncDots() {
  document.querySelectorAll('[data-sync]').forEach(el => paintDot(el, lastStatus));
}
function paintDot(el, s) {
  el.className = 'sync-dot ' + ({ ok: 'ok', busy: 'busy', err: 'err' }[s.state] || '');
  el.title = s.message;
  el.innerHTML = `<i></i>${s.state === 'ok' ? 'synced' : s.state === 'busy' ? 'syncing' : s.state === 'err' ? 'offline' : 'on device'}`;
}
store.onStatus(s => { lastStatus = s; attachSyncDots(); });

// Re-draw Today after midnight so the date rolls over
let dayStamp = new Date().toDateString();
setInterval(() => { if (new Date().toDateString() !== dayStamp) { dayStamp = new Date().toDateString(); render(); } }, 60000);

M.migrate();
render();
store.initSync().then(() => { M.migrate(); setTimeout(writeSnapshot, 2000); });
// keep the "week so far" summary fresh for the Sunday email
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') writeSnapshot(); });

// Offline support + "install as app"
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(e => console.warn('SW', e));
}
