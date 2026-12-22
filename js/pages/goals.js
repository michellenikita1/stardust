import * as store from '../store.js';
import * as D from '../dates.js';
import { icons, ring } from '../icons.js';
import { esc, sparkle, toast, delegate, head, uid, openSheet } from '../ui.js';
import { AREAS, DEFAULT_GOALS } from '../defaults.js';

let year = null;
let editingArea = null;

const key = y => `goals:${y}`;
const getGoals = y => store.get(key(y), () => (y === D.today().slice(0, 4) ? DEFAULT_GOALS : {}));
const getFocus = y => store.get(`goals-focus:${y}`, () => ({ career: 'Becoming a better brand manager for OLAPLEX' }));

export default function render(root) {
  year = year || D.today().slice(0, 4);
  const goals = getGoals(year);
  const focus = getFocus(year);
  const all = AREAS.flatMap(a => goals[a.id] || []);
  const avg = all.length ? all.reduce((s, g) => s + (g.progress || 0), 0) / all.length / 100 : 0;

  root.innerHTML = `<div class="page two-col">
    ${head('yearly', 'Goal Tracker')}
    <section class="card wash stardust span">
      <div class="row between">
        <button class="icon-btn" data-act="year" data-n="-1" aria-label="Previous year">${icons.left}</button>
        <div class="row">${ring(avg, Math.round(avg * 100) + '%')}<div><h2 style="font-size:30px">${year}</h2><div class="small muted">${all.filter(g => g.progress >= 100).length} of ${all.length} goals complete</div></div></div>
        <button class="icon-btn" data-act="year" data-n="1" aria-label="Next year">${icons.right}</button>
      </div>
    </section>
    ${AREAS.map(a => areaCard(a, goals[a.id] || [], focus[a.id])).join('')}
  </div>`;

  delegate(root, {
    year(el) { year = String(+year + +el.dataset.n); editingArea = null; render(root); },
    edit(el) { editingArea = editingArea === el.dataset.area ? null : el.dataset.area; render(root); },
    add(el) {
      const input = root.querySelector(`[data-new="${el.dataset.area}"]`);
      const text = input.value.trim(); if (!text) { input.focus(); return; }
      save(g => { (g[el.dataset.area] = g[el.dataset.area] || []).push({ id: uid(), text, progress: 0 }); });
      render(root); root.querySelector(`[data-new="${el.dataset.area}"]`)?.focus();
    },
    money(el) { moneySheet(el.dataset.area, el.dataset.id, () => render(root)); },
    'money-new'(el) { moneySheet(el.dataset.area, null, () => render(root)); },
    'money-bal'(el) { balanceSheet(el.dataset.area, el.dataset.id, () => { render(root); sparkle(root.querySelector(`[data-goal="${el.dataset.id}"]`), 10); }); },
    del(el) { save(g => { g[el.dataset.area] = g[el.dataset.area].filter(x => x.id !== el.dataset.id); }); render(root); },
    step(el) {
      let now;
      save(g => { const x = g[el.dataset.area].find(y => y.id === el.dataset.id); x.progress = Math.max(0, Math.min(100, (x.progress || 0) + +el.dataset.n)); now = x.progress; });
      render(root);
      if (now >= 100) { sparkle(root.querySelector(`[data-goal="${el.dataset.id}"]`), 16); toast('Goal complete ✦ you did that'); }
    },
  });
  root.onchange = e => {
    const t = e.target;
    if (t.dataset.f === 'progress') {
      save(g => { g[t.dataset.area].find(x => x.id === t.dataset.id).progress = +t.value; });
      render(root);
      if (+t.value >= 100) { sparkle(root.querySelector(`[data-goal="${t.dataset.id}"]`), 16); toast('Goal complete ✦ you did that'); }
    }
    if (t.dataset.f === 'text') save(g => { const x = g[t.dataset.area].find(y => y.id === t.dataset.id); x.text = t.value.trim() || x.text; });
    if (t.dataset.f === 'focus') store.update(`goals-focus:${year}`, f => { f[t.dataset.area] = t.value.trim(); }, getFocus(year));
  };
  root.onkeydown = e => { if (e.key === 'Enter' && e.target.dataset.new) { e.preventDefault(); root.querySelector(`[data-act="add"][data-area="${e.target.dataset.new}"]`).click(); } };
}

function save(fn) { store.update(key(year), fn, getGoals(year)); }

// ---------- money goals: a bond, a loan, or a savings pot ----------
export const rand = n => 'R ' + Math.round(n || 0).toLocaleString('en-ZA').replace(/,/g, ' ');
const latest = m => (m.entries.length ? m.entries[m.entries.length - 1].balance : m.start || 0);
function moneyProgress(m) {
  const now = latest(m);
  if (m.kind === 'debt') return m.start > 0 ? Math.max(0, Math.min(100, Math.round((1 - now / m.start) * 100))) : 0;
  return m.target > 0 ? Math.max(0, Math.min(100, Math.round(now / m.target * 100))) : 0;
}
/** When will it be done? A bond uses the interest rate + monthly payment; otherwise the trend of your balance updates. */
function projection(m) {
  const now = latest(m);
  if (m.kind === 'debt') {
    if (now <= 0) return 'Paid off ✦';
    const r = (m.rate || 0) / 100 / 12;
    let months = null;
    if (m.monthly > 0) {
      if (r > 0) { if (m.monthly <= now * r) return 'Your payment only covers the interest. Pay a little more to start shrinking it.'; months = Math.ceil(-Math.log(1 - r * now / m.monthly) / Math.log(1 + r)); }
      else months = Math.ceil(now / m.monthly);
    } else if (m.entries.length >= 2) {
      const a = m.entries[0], b = m.entries[m.entries.length - 1];
      const perMonth = (a.balance - b.balance) / Math.max(1, D.diffDays(a.date, b.date) / 30.4);
      if (perMonth > 0) months = Math.ceil(now / perMonth);
    }
    if (!months) return 'Add your interest rate and monthly payment to see your payoff date.';
    const d = new Date(); d.setMonth(d.getMonth() + months);
    const extra = m.monthly > 0 && r > 0 ? (() => { const p = m.monthly + 1000; const n2 = Math.ceil(-Math.log(1 - r * now / p) / Math.log(1 + r)); return months - n2; })() : 0;
    return `Paid off around <b>${D.MONTHS[d.getMonth()]} ${d.getFullYear()}</b> (${Math.floor(months / 12)}y ${months % 12}m).${extra > 0 ? ` An extra R1 000 a month would finish it about ${Math.floor(extra / 12) ? `${Math.floor(extra / 12)}y ` : ''}${extra % 12}m sooner.` : ''}`;
  }
  const left = (m.target || 0) - now;
  if (left <= 0) return 'Target reached ✦';
  return m.monthly > 0 ? `About ${Math.ceil(left / m.monthly)} months to go at ${rand(m.monthly)} a month.` : `${rand(left)} to go.`;
}
function moneyView(a, g) {
  const m = g.money, now = latest(m);
  if (!m.start && !m.entries.length && !m.target) return `<div class="small muted" style="margin:6px 0">Add your numbers to start tracking.</div><button class="btn small soft" data-act="money" data-area="${a.id}" data-id="${g.id}">✦ Set up</button>`;
  const done = m.kind === 'debt' ? m.start - now : now;
  const of = m.kind === 'debt' ? m.start : m.target;
  return `<div class="small" style="margin:4px 0">${rand(done)} ${m.kind === 'debt' ? 'paid off' : 'saved'} of ${rand(of)} · <span class="muted">${m.kind === 'debt' ? 'still owe' : 'balance'} ${rand(now)}</span></div>
    <div class="bar"><i style="width:${moneyProgress(m)}%"></i></div>
    <p class="small muted" style="margin-top:6px">${projection(m)}</p>
    <div class="row wrap" style="margin-top:6px"><button class="btn small" data-act="money-bal" data-area="${a.id}" data-id="${g.id}">Update balance</button><button class="btn small ghost" data-act="money" data-area="${a.id}" data-id="${g.id}">${icons.edit} Details</button></div>`;
}
function moneySheet(area, id, done) {
  const g = getGoals(year)[area]?.find(x => x.id === id) || { id: uid(), text: area === 'wealth' && !(getGoals(year).wealth || []).some(x => x.money) ? 'Pay off my bond' : '', progress: 0, money: { kind: 'debt', start: 0, entries: [], rate: 0, monthly: 0 } };
  const m = g.money;
  openSheet(`<h2>${g.text ? esc(g.text) : 'New money goal'}</h2>
    <form class="form">
      <label class="f"><span>Name</span><input type="text" name="text" required value="${esc(g.text)}" placeholder="e.g. Pay off my bond"></label>
      <label class="f"><span>Kind</span><select name="kind"><option value="debt" ${m.kind === 'debt' ? 'selected' : ''}>Pay something off (bond, car, loan)</option><option value="save" ${m.kind === 'save' ? 'selected' : ''}>Save towards a target</option></select></label>
      <div class="two">
        <label class="f"><span data-l="start">${m.kind === 'save' ? 'Target amount (R)' : 'Amount when I started (R)'}</span><input type="number" name="start" min="0" step="any" value="${(m.kind === 'save' ? m.target : m.start) || ''}" placeholder="${m.kind === 'save' ? '50000' : 'Original bond or balance'}"></label>
        <label class="f"><span>${m.kind === 'save' ? 'Saved so far (R)' : 'Balance owed today (R)'}</span><input type="number" name="now" min="0" step="any" value="${m.entries.length ? latest(m) : ''}"></label>
      </div>
      <div class="two">
        <label class="f"><span>Monthly payment (R)</span><input type="number" name="monthly" min="0" step="any" value="${m.monthly || ''}"></label>
        <label class="f"><span>Interest rate % (bond)</span><input type="number" name="rate" min="0" step="0.05" value="${m.rate || ''}" placeholder="e.g. 11.25"></label>
      </div>
      <p class="note">Find these on your bond statement or banking app. The payoff date is an estimate.</p>
      <div class="row between" style="margin-top:16px">${getGoals(year)[area]?.some(x => x.id === id) ? '<button type="button" class="btn ghost small" data-del>Delete</button>' : '<span></span>'}<div class="row"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">Save</button></div></div>
    </form>`, (sheet, close) => {
    const f = sheet.querySelector('form');
    f.kind.onchange = () => { sheet.querySelector('[data-l="start"]').textContent = f.kind.value === 'save' ? 'Target amount (R)' : 'Amount when I started (R)'; };
    f.onsubmit = e => {
      e.preventDefault();
      const kind = f.kind.value, big = +f.start.value || 0, now = f.now.value === '' ? null : +f.now.value;
      const entries = [...m.entries];
      if (now !== null && now !== (entries.length ? latest(m) : null)) { const t = D.today(); const i = entries.findIndex(x => x.date === t); if (i >= 0) entries[i] = { date: t, balance: now }; else entries.push({ date: t, balance: now }); }
      const money = { kind, start: kind === 'debt' ? big : 0, target: kind === 'save' ? big : 0, entries, monthly: +f.monthly.value || 0, rate: +f.rate.value || 0 };
      const next = { ...g, text: f.text.value.trim(), money, progress: moneyProgress(money) };
      save(G => { G[area] = G[area] || []; const i = G[area].findIndex(x => x.id === g.id); if (i >= 0) G[area][i] = next; else G[area].push(next); });
      close(); done(); toast('Money goal saved ✦');
    };
    const del = sheet.querySelector('[data-del]');
    if (del) del.onclick = () => { if (!confirm('Delete this goal and its balance history?')) return; save(G => { G[area] = G[area].filter(x => x.id !== g.id); }); close(); done(); };
  });
}
function balanceSheet(area, id, done) {
  const g = getGoals(year)[area].find(x => x.id === id), m = g.money;
  openSheet(`<h2>${esc(g.text)}</h2>
    <form class="form">
      <label class="f"><span>${m.kind === 'debt' ? 'What do you owe now?' : 'How much is saved now?'} (R)</span><input type="number" name="bal" min="0" step="any" required value="${latest(m) || ''}" inputmode="decimal"></label>
      <label class="f"><span>Date</span><input type="date" name="date" value="${D.today()}" max="${D.today()}"></label>
      ${m.entries.length ? `<div class="tiny faint" style="margin-top:6px">History</div>${m.entries.slice(-6).reverse().map(x => `<div class="small" style="padding:4px 0;border-top:1px solid var(--hair)">${D.shortDate(x.date)} · ${rand(x.balance)}</div>`).join('')}` : ''}
      <div class="row" style="justify-content:flex-end;margin-top:16px"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">Save</button></div>
    </form>`, (sheet, close) => {
    sheet.querySelector('form').onsubmit = e => {
      e.preventDefault();
      const bal = +e.target.bal.value, date = e.target.date.value || D.today();
      const before = moneyProgress(m);
      let after = 0;
      save(G => { const x = G[area].find(y => y.id === id); const en = x.money.entries.filter(y => y.date !== date); en.push({ date, balance: bal }); en.sort((p, q) => p.date.localeCompare(q.date)); x.money.entries = en; x.progress = after = moneyProgress(x.money); });
      close(); done();
      toast(after >= 100 ? 'Done ✦✦✦ what a milestone' : after > before ? `${after}% there ✦ every rand counts` : 'Balance updated');
    };
  });
}

function areaCard(a, list, focus) {
  const editing = editingArea === a.id;
  const avg = list.length ? list.reduce((s, g) => s + (g.progress || 0), 0) / list.length / 100 : 0;
  const tone = a.tone === 'lav' ? 'wash' : a.tone;
  return `<section class="card ${tone}">
    <div class="card-head">
      <div class="card-title"><span class="ico" style="width:${a.icon === 'ola' ? 48 : 34}px;height:34px">${icons[a.icon]}</span><div><h2>${a.name}</h2>${focus && !editing ? `<div class="small muted" style="font-style:italic">Focus: ${esc(focus)}</div>` : ''}</div></div>
      ${ring(avg, Math.round(avg * 100) + '%')}
    </div>
    ${editing ? `<label class="f" style="margin-bottom:10px"><span>Focus for the year (optional)</span><input type="text" data-f="focus" data-area="${a.id}" value="${esc(focus || '')}" placeholder="One line that guides this area"></label>` : ''}
    ${list.map(g => editing ? `<div class="editor-row"><input type="text" value="${esc(g.text)}" data-f="text" data-area="${a.id}" data-id="${g.id}" aria-label="Goal"><button class="icon-btn" data-act="del" data-area="${a.id}" data-id="${g.id}" aria-label="Delete">${icons.trash}</button></div>`
      : `<div class="goal" data-goal="${g.id}" style="padding:10px 0;border-top:1px solid var(--hair)">
          <div class="row between"><b style="font-weight:500;${g.progress >= 100 ? 'color:var(--violet)' : ''}">${g.progress >= 100 ? '✦ ' : ''}${esc(g.text)}</b><span class="small muted">${g.progress || 0}%</span></div>
          ${g.money ? moneyView(a, g) : `<div class="row" style="margin-top:6px">
            <button class="icon-btn" data-act="step" data-area="${a.id}" data-id="${g.id}" data-n="-10" aria-label="Less">−</button>
            <input type="range" min="0" max="100" step="5" value="${g.progress || 0}" data-f="progress" data-area="${a.id}" data-id="${g.id}" class="grow" aria-label="Progress for ${esc(g.text)}">
            <button class="icon-btn" data-act="step" data-area="${a.id}" data-id="${g.id}" data-n="10" aria-label="More">+</button>
          </div>`}
        </div>`).join('')}
    ${!list.length && !editing ? '<p class="small muted">No goals here yet. Tap edit to add one.</p>' : ''}
    ${a.id === 'wealth' && !editing && !list.some(g => g.money) ? `<button class="btn small soft" data-act="money-new" data-area="wealth" style="margin-top:10px">✦ Track paying off my bond</button>` : ''}
    ${a.id === 'love' && !editing ? '<a class="btn small soft" href="#/trackers/love" style="margin-top:10px;text-decoration:none">✦ Spot an old pattern, practise a new one</a>' : ''}
    ${editing ? `<div class="editor-row"><input type="text" data-new="${a.id}" placeholder="Add a goal…"><button class="btn small" data-act="add" data-area="${a.id}">${icons.plus} Add</button></div>
      <button class="link-btn" data-act="money-new" data-area="${a.id}" style="margin-top:4px">+ money goal (bond, loan or savings, tracked in rand)</button>` : ''}
    <div class="row" style="justify-content:flex-end;margin-top:6px"><button class="link-btn" data-act="edit" data-area="${a.id}">${editing ? 'done' : 'edit goals'}</button></div>
  </section>`;
}
