import { icons } from './icons.js';

/** Escape text before putting it into HTML */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
/** Page header: script word above a serif title, sync dot on the right */
export function head(scriptWord, title, right = '') {
  return `<header class="page-head span"><div><span class="script">${esc(scriptWord)}</span><h1>${esc(title)}</h1></div>
    <div class="row">${right}<a href="#/settings" class="sync-dot" data-sync aria-label="Sync status"></a></div></header>`;
}

export const uid =() => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);

/** A round tick button. Extra attributes go in `attrs`. */
export function tick(on, attrs = '', cls = '') {
  return `<button class="tick ${cls} ${on ? 'on' : ''}" aria-pressed="${on}" ${attrs}>${icons.check}</button>`;
}

let toastTimer;
export function toast(msg, ms = 2600) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

/** The reward: a little burst of glowing four-point stars from an element */
export function sparkle(el, n = 10) {
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = el.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('span');
    p.className = 'spark-p';
    p.textContent = '✦';
    const a = (Math.PI * 2 * i) / n + Math.random() * .5;
    const d = 26 + Math.random() * 30;
    p.style.left = x + 'px';
    p.style.top = y + 'px';
    p.style.fontSize = 9 + Math.random() * 10 + 'px';
    p.style.setProperty('--dx', Math.cos(a) * d + 'px');
    p.style.setProperty('--dy', Math.sin(a) * d + 'px');
    p.style.setProperty('--s', (.6 + Math.random() * .7).toFixed(2));
    p.style.setProperty('--rot', (Math.random() * 120 - 60).toFixed(0) + 'deg');
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 900);
  }
  el.classList.remove('glow-pop'); void el.offsetWidth; el.classList.add('glow-pop');
  if (navigator.vibrate) try { navigator.vibrate(12); } catch {}
}

const CHEERS = ['Small win ✦', 'Lovely ✦', 'That counts ✦', 'Stardust earned ✦', 'You showed up ✦', 'One more vote for future you ✦'];
export const cheer = () => CHEERS[Math.floor(Math.random() * CHEERS.length)];

/** Bottom sheet (a pop-up panel). Returns a close() function. */
export function openSheet(html, onMount) {
  const root = document.getElementById('sheet-root');
  root.innerHTML = `<div class="sheet-backdrop"></div><div class="sheet" role="dialog" aria-modal="true"><div class="grabber"></div>${html}</div>`;
  const close = () => { root.innerHTML = ''; document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  root.querySelector('.sheet-backdrop').onclick = close;
  const sheet = root.querySelector('.sheet');
  sheet.querySelectorAll('[data-close]').forEach(b => (b.onclick = close));
  onMount?.(sheet, close);
  const first = sheet.querySelector('input, textarea, select');
  if (first && matchMedia('(min-width: 700px)').matches) first.focus();
  return close;
}

/** Soft chime for the meditation timer */
export function chime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [528, 792].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * .25);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + i * .25 + .05);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * .25 + 2.5);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * .25); o.stop(ctx.currentTime + i * .25 + 2.6);
    });
  } catch {}
}

/** Delegate clicks: <button data-act="name" data-id="..."> → handlers.name(el, event) */
export function delegate(root, handlers) {
  root.onclick = e => {
    const el = e.target.closest('[data-act]');
    if (!el || !root.contains(el)) return;
    const fn = handlers[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el, e); }
  };
}

export function download(filename, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
