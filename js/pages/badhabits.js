// Break a bad habit: days strong (never reset to zero), urge log, inversion checklist, savings.
import * as store from '../store.js';
import * as D from '../dates.js';
import { icons } from '../icons.js';
import { esc, sparkle, toast, delegate, head, uid, openSheet } from '../ui.js';
import { URGE_TRIGGERS, INVERSION } from '../defaults.js';

const KEY = 'badhabits';
const all = () => store.get(KEY, []);
const saveOne = (id, fn) => store.update(KEY, l => l.map(h => (h.id === id ? (fn(h), h) : h)), []);

/** Stats that never punish: total days strong, current run, and savings */
export function stats(h, d = D.today()) {
  const log = h.log || {};
  const strong = Object.values(log).filter(v => v === 'resisted').length;
  let run = 0, x = log[d] === 'resisted' ? d : D.addDays(d, -1);
  while (log[x] === 'resisted' && run < 2000) { run++; x = D.addDays(x, -1); }
  const slipYesterday = log[D.addDays(d, -1)] === 'slip';
  const saved = h.saving?.amount ? strong * h.saving.amount : 0;
  return { strong, run, slipYesterday, slips: Object.values(log).filter(v => v === 'slip').length, saved };
}

export default function render(root, id) {
  const h = id && all().find(x => x.id === id);
  if (h) return detail(root, h);
  list(root);
}

function list(root) {
  const items = all();
  const active = items.filter(h => !h.archived);
  const beaten = items.filter(h => h.archived);
  const t = D.today();
  root.innerHTML = `<div class="page">
    ${head('let it go', 'Break a Bad Habit')}
    <section class="card wash">
      <p class="small">A slip never wipes out your progress. Every day you resist counts forever. If you slip, just don’t slip twice.</p>
      <button class="btn" data-act="new" style="margin-top:12px">${icons.plus} Add a habit to break</button>
    </section>
    ${active.map(h => {
      const s = stats(h, t);
      const today = h.log?.[t];
      return `<section class="card">
        <a href="#/badhabits/${h.id}" style="text-decoration:none;color:inherit"><div class="row between"><div><h2>${esc(h.name)}</h2><div class="small muted">${h.replacement ? `Instead: ${esc(h.replacement)}` : 'Tap to set up'}</div></div><div class="center"><div class="big-stat">${s.strong}</div><div class="tiny faint">days strong</div></div></div></a>
        ${s.slipYesterday && !today ? '<div class="nudge lav" style="margin-top:10px">Yesterday was a slip, and that’s okay. Never miss twice: today is a resist day ✦</div>' : ''}
        <div class="row wrap" style="margin-top:12px">
          <button class="btn small ${today === 'resisted' ? '' : 'soft'}" data-act="resist" data-id="${h.id}">${today === 'resisted' ? '✦ Resisted today' : 'Resisted today'}</button>
          <button class="btn small ghost" data-act="slip" data-id="${h.id}">${today === 'slip' ? 'Slip logged' : 'Log a slip'}</button>
          <button class="link-btn" data-act="urge" data-id="${h.id}">+ urge</button>
        </div>
      </section>`;
    }).join('')}
    ${beaten.length ? `<section class="card sage"><div class="card-head"><h2>Beaten ✦</h2><span class="small muted">in your wins jar</span></div>${beaten.map(h => `<a class="list-card" href="#/badhabits/${h.id}"><span class="ico" style="width:26px">${icons.sparkle}</span><div class="grow"><b>${esc(h.name)}</b><div class="small muted">beaten ${h.beatenOn ? D.shortDate(h.beatenOn) : ''} · ${stats(h).strong} days strong</div></div></a>`).join('')}</section>` : ''}
  </div>`;
  delegate(root, {
    new() {
      const h = { id: uid(), name: 'New habit to break', cue: '', replacement: '', start: D.today(), log: {}, urges: [], inversion: {}, saving: null };
      store.update(KEY, l => [h, ...l], []);
      location.hash = `#/badhabits/${h.id}`;
    },
    resist(el) { mark(el.dataset.id, 'resisted', root, () => list(root)); },
    slip(el) { mark(el.dataset.id, 'slip', root, () => list(root)); },
    urge(el) { urgeSheet(el.dataset.id, () => list(root)); },
  });
}

function mark(id, value, root, rerender) {
  const t = D.today();
  let now;
  saveOne(id, h => { h.log = h.log || {}; now = h.log[t] === value ? undefined : value; if (now) h.log[t] = now; else delete h.log[t]; });
  rerender();
  if (now === 'resisted') { sparkle(root.querySelector(`[data-act="resist"][data-id="${id}"]`), 12); toast('Another day strong ✦'); }
  if (now === 'slip') toast('Logged. One slip is just one day. Tomorrow, get straight back on track ✦', 4000);
}

function urgeSheet(id, done) {
  const h = all().find(x => x.id === id);
  openSheet(`<h2>Log an urge</h2>
    <form class="form">
      <div><span class="field-label">What triggered it?</span><div class="chips" id="trig">${URGE_TRIGGERS.map(t => `<button type="button" class="chip" data-t="${t}" aria-pressed="false">${t}</button>`).join('')}</div></div>
      <label class="f"><span>What did I do instead?</span><input type="text" name="instead" placeholder="${esc(h.replacement || 'e.g. went for a walk')}"></label>
      <label class="row small"><input type="checkbox" name="gave" style="width:auto"> I gave in this time (that’s okay, it still helps to log it)</label>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">Save</button></div>
    </form>`, (sheet, close) => {
    const picked = new Set();
    sheet.querySelector('#trig').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; picked.has(b.dataset.t) ? picked.delete(b.dataset.t) : picked.add(b.dataset.t); b.setAttribute('aria-pressed', picked.has(b.dataset.t)); };
    sheet.querySelector('form').onsubmit = e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const now = new Date();
      saveOne(id, x => { x.urges = [{ id: uid(), date: D.iso(now), time: D.hhmm(now), triggers: [...picked], instead: f.get('instead').trim(), gave: !!f.get('gave') }, ...(x.urges || [])]; });
      close(); done(); toast(f.get('gave') ? 'Logged. Noticing it is how you change it ✦' : 'Urge surfed ✦ that’s real strength');
    };
  });
}

function detail(root, h) {
  const s = stats(h);
  const t = D.today();
  const urges = h.urges || [];
  const counts = {};
  urges.forEach(u => u.triggers.forEach(x => (counts[x] = (counts[x] || 0) + 1)));
  const hours = {};
  urges.forEach(u => { const b = u.time.slice(0, 2); hours[b] = (hours[b] || 0) + 1; });
  const topTrig = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const topHour = Object.entries(hours).sort((a, b) => b[1] - a[1])[0];
  const unit = h.saving?.unit || 'R';
  const fmtSaved = v => unit === 'R' ? `R${Math.round(v).toLocaleString('en-ZA')}` : v >= 60 ? `${(v / 60).toFixed(1)} hours` : `${v} min`;
  const last14 = Array.from({ length: 14 }, (_, i) => D.addDays(t, i - 13));

  root.innerHTML = `<div class="page">
    <a href="#/badhabits" class="link-btn">← all habits</a>
    ${head('let it go', h.name)}
    <section class="card wash stardust">
      <div class="row" style="justify-content:space-around;text-align:center">
        <div><div class="big-stat">${s.strong}</div><div class="tiny faint">days strong</div></div>
        <div><div class="big-stat" style="font-size:34px">${s.run}</div><div class="tiny faint">current run</div></div>
        ${h.saving?.amount ? `<div><div class="big-stat" style="font-size:30px">${fmtSaved(s.saved)}</div><div class="tiny faint">saved</div></div>` : ''}
      </div>
      <div class="row" style="justify-content:center;gap:5px;margin-top:14px">${last14.map(x => `<span title="${x}" style="width:14px;height:14px;border-radius:50%;display:inline-block;${h.log?.[x] === 'resisted' ? 'background:var(--neon);box-shadow:0 0 6px var(--neon-glow)' : h.log?.[x] === 'slip' ? 'background:var(--rose)' : 'border:1px solid var(--hair-strong)'}"></span>`).join('')}</div>
      <p class="small muted center" style="margin-top:6px">last 14 days</p>
      ${!h.archived ? `<div class="row" style="justify-content:center;margin-top:10px">
        <button class="btn small ${h.log?.[t] === 'resisted' ? '' : 'soft'}" data-act="resist">${h.log?.[t] === 'resisted' ? '✦ Resisted today' : 'Resisted today'}</button>
        <button class="btn small ghost" data-act="slip">${h.log?.[t] === 'slip' ? 'Slip logged' : 'Log a slip'}</button></div>` : ''}
    </section>

    <section class="card">
      <div class="form">
        <label class="f"><span>The habit</span><input type="text" data-f="name" value="${esc(h.name)}"></label>
        <label class="f"><span>My trigger / cue</span><input type="text" data-f="cue" value="${esc(h.cue)}" placeholder="e.g. scrolling in bed at night"></label>
        <label class="f"><span>What I’ll do instead</span><input type="text" data-f="replacement" value="${esc(h.replacement)}" placeholder="e.g. read one page, phone charges in the kitchen"></label>
      </div>
    </section>

    <section class="card">
      <div class="card-head"><h2>Inversion checklist</h2><span class="small faint">Atomic Habits</span></div>
      ${INVERSION.map(inv => { const v = h.inversion?.[inv.id] || {}; return `<div class="entry">
        <div class="row"><button class="tick sm ${v.done ? 'on' : ''}" data-act="inv" data-id="${inv.id}" aria-label="${inv.law} done">${icons.check}</button><b style="font-weight:500">${inv.law}</b></div>
        <input type="text" data-inv="${inv.id}" value="${esc(v.text || '')}" placeholder="${inv.prompt}" style="margin-top:8px">
      </div>`; }).join('')}
    </section>

    <section class="card">
      <div class="card-head"><h2>Urge log</h2><button class="btn small" data-act="urge">${icons.plus} Urge</button></div>
      ${urges.length >= 3 ? `<div class="nudge lav" style="margin-bottom:10px"><b>Patterns:</b> ${topTrig.map(([k, n]) => `${esc(k)} (${n})`).join(', ') || 'no triggers tagged yet'}${topHour ? ` · most urges around ${topHour[0]}:00` : ''}</div>` : ''}
      ${urges.slice(0, 30).map(u => `<div class="entry"><div class="meta"><span>${D.shortDate(u.date)} · ${u.time}</span>${u.triggers.map(x => `<span class="pill">${esc(x)}</span>`).join('')}${u.gave ? '<span class="pill rose">gave in</span>' : '<span class="pill sage">resisted</span>'}</div>${u.instead ? `<div class="small" style="margin-top:4px">Instead: ${esc(u.instead)}</div>` : ''}</div>`).join('') || '<p class="small muted">Log urges as they come. After a few, you’ll see your patterns here.</p>'}
    </section>

    <section class="card stone">
      <div class="card-head"><h2>What I save</h2><span class="small faint">optional</span></div>
      <p class="small muted">E.g. a skipped takeaway is about R150 a day. This will feed into the budget tracker in Stage 4.</p>
      <div class="row" style="margin-top:10px">
        <input type="number" inputmode="decimal" min="0" data-save="amount" value="${h.saving?.amount ?? ''}" placeholder="0" style="width:110px">
        <select data-save="unit" style="width:auto"><option value="R" ${unit === 'R' ? 'selected' : ''}>Rand per day resisted</option><option value="min" ${unit === 'min' ? 'selected' : ''}>minutes per day resisted</option></select>
      </div>
    </section>

    <div class="row between">
      ${h.archived ? `<button class="btn ghost small" data-act="unarchive">Bring back to active</button>` : `<button class="btn soft" data-act="archive">✦ I’ve beaten this, add it to my wins jar</button>`}
      <button class="link-btn" data-act="delete" style="color:var(--ink-soft)">delete</button>
    </div>
  </div>`;

  const rerender = () => detail(root, all().find(x => x.id === h.id));
  delegate(root, {
    resist() { mark(h.id, 'resisted', root, rerender); },
    slip() { mark(h.id, 'slip', root, rerender); },
    urge() { urgeSheet(h.id, rerender); },
    inv(el) { let on; saveOne(h.id, x => { x.inversion = x.inversion || {}; const v = x.inversion[el.dataset.id] = x.inversion[el.dataset.id] || {}; on = v.done = !v.done; }); rerender(); if (on) sparkle(root.querySelector(`[data-act="inv"][data-id="${el.dataset.id}"]`)); },
    archive() {
      saveOne(h.id, x => { x.archived = true; x.beatenOn = D.today(); });
      store.update('wins', w => [{ id: uid(), date: D.today(), text: `Beat a bad habit: ${h.name}`, kind: 'badhabit' }, ...w], []);
      toast('Into the wins jar ✦ you beat it', 3500); location.hash = '#/badhabits';
    },
    unarchive() { saveOne(h.id, x => { x.archived = false; }); rerender(); },
    delete() { if (!confirm('Delete this habit and its whole history? This can’t be undone.')) return; store.set(KEY, all().filter(x => x.id !== h.id)); location.hash = '#/badhabits'; },
  });
  root.onchange = e => {
    const el = e.target;
    if (el.dataset.f) saveOne(h.id, x => { x[el.dataset.f] = el.value.trim() || (el.dataset.f === 'name' ? x.name : ''); });
    if (el.dataset.inv) saveOne(h.id, x => { x.inversion = x.inversion || {}; x.inversion[el.dataset.inv] = { ...x.inversion[el.dataset.inv], text: el.value.trim() }; });
    if (el.dataset.save) {
      saveOne(h.id, x => {
        x.saving = x.saving || { amount: 0, unit: 'R' };
        if (el.dataset.save === 'amount') x.saving.amount = el.value === '' ? 0 : +el.value; else x.saving.unit = el.value;
      });
      rerender();
    }
  };
}
