// Budget in rand: monthly planned vs actual by category, income, no-spend days, impulse-spend log.
import * as store from '../store.js';
import * as D from '../dates.js';
import { icons, ring } from '../icons.js';
import { esc, tick, sparkle, toast, delegate, head, uid, openSheet } from '../ui.js';
import { stats as habitStats } from './badhabits.js';
import { EARN, DED, CO, hasPayslip, payslipTotals, pdfLines, parsePayslip } from '../payslip.js';

export const rand = n => (n < 0 ? '−' : '') + 'R ' + Math.round(Math.abs(n || 0)).toLocaleString('en-ZA').replace(/[, ]/g, ' ');

const DEFAULT_CATS = [
  ['Bond', 'home'], ['Rates & levies', 'home'], ['Electricity & water', 'home'], ['Groceries', 'living'], ['Fuel & transport', 'living'],
  ['Insurance', 'fixed'], ['Medical aid', 'fixed'], ['Phone & internet', 'fixed'], ['Subscriptions', 'fixed'],
  ['Eating out', 'fun'], ['Personal care', 'living'], ['Fitness', 'living'], ['Clothing', 'fun'], ['Gifts', 'fun'], ['Entertainment', 'fun'],
  ['Savings account', 'future'], ['Retirement annuity (RA)', 'future'], ['Adventure Jar', 'future'], ['Extra on the bond', 'future'], ['Other', 'living'],
].map(([name, group], i) => ({ id: 'c' + i, name, group, planned: 0 }));
// 50/30/20: needs, wants, savings & extra debt payments
export const RULE = [['needs', 'Needs', 50, '#8FA889', ['home', 'fixed', 'living']], ['wants', 'Wants', 30, '#D49AAB', ['fun']], ['save', 'Savings', 20, '#9B6CE0', ['future']]];
export const budgetSettings = () => store.get('budget:settings', { countPension: true, view: 'plan' });
export const IMPULSE_TRIGGERS = ['Bored', 'Stressed', 'Sad', 'Tired', 'Treat myself', 'Saw an ad', 'Sale / deal', 'Social media', 'With friends', 'Payday'];

const key = m => `budget:${m}`;
const prevMonth = m => { const d = D.parse(m + '-01'); d.setMonth(d.getMonth() - 1); return D.iso(d).slice(0, 7); };
const nextMonth = m => { const d = D.parse(m + '-01'); d.setMonth(d.getMonth() + 1); return D.iso(d).slice(0, 7); };
const monthName = m => { const d = D.parse(m + '-01'); return `${D.MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
/** A month you haven't touched starts with last month's categories, planned amounts and income (spending starts empty) */
export function getMonth(m) {
  return store.get(key(m), () => {
    for (let p = prevMonth(m), i = 0; i < 12; i++, p = prevMonth(p)) {
      const prev = store.get(key(p), null);
      // the payslip carries over too, except commission, which changes every month
      if (prev) return { income: prev.income.map(x => ({ ...x })), cats: prev.cats.map(c => ({ ...c })), spends: [], nospend: {}, payslip: prev.payslip ? { ...prev.payslip, commission: 0, net: 0, carried: true } : null };
    }
    return { income: [], cats: DEFAULT_CATS, spends: [], nospend: {}, payslip: null };
  });
}
const save = (m, fn) => store.update(key(m), fn, getMonth(m));
/** Log a spend from elsewhere in the app (e.g. this week's grocery shop). Makes the category if it's missing. */
export function addSpend(date, catName, group, amount, note) {
  const m = date.slice(0, 7);
  save(m, b => {
    let cat = b.cats.find(c => c.name.toLowerCase() === catName.toLowerCase());
    if (!cat) { cat = { id: uid(), name: catName, group, planned: 0 }; b.cats.push(cat); }
    b.spends.push({ id: uid(), date, cat: cat.id, amount, note });
  });
}
export function monthStats(m) {
  const b = getMonth(m);
  const pay = hasPayslip(b.payslip) ? payslipTotals(b.payslip) : null;
  const other = b.income.reduce((s, x) => s + (+x.amount || 0), 0);
  const income = (pay ? pay.net : 0) + other;
  const planned = b.cats.reduce((s, c) => s + (+c.planned || 0), 0);
  const spent = b.spends.reduce((s, x) => s + (+x.amount || 0), 0);
  const byCat = {}; b.spends.forEach(x => { byCat[x.cat] = (byCat[x.cat] || 0) + (+x.amount || 0); });
  const impulse = b.spends.filter(x => x.impulse);
  return { b, pay, other, income, planned, spent, byCat, impulse, impulseTotal: impulse.reduce((s, x) => s + (+x.amount || 0), 0), noSpend: Object.keys(b.nospend || {}).filter(k => b.nospend[k]).length };
}
/** Where the money goes against 50/30/20, by plan or by actual spending */
export function ruleSplit(s, view = budgetSettings().view, countPension = budgetSettings().countPension) {
  const pension = countPension && s.pay ? (+s.b.payslip.pensionMe || 0) : 0;
  const base = s.income + pension;
  const val = c => (view === 'actual' ? s.byCat[c.id] || 0 : +c.planned || 0);
  const parts = RULE.map(([id, label, target, color, groups]) => {
    const cats = s.b.cats.filter(c => groups.includes(c.group || 'living'));
    const amount = cats.reduce((a, c) => a + val(c), 0) + (id === 'save' ? pension : 0);
    const top = [...cats].sort((a, b) => val(b) - val(a)).filter(c => val(c) > 0).slice(0, 2).map(c => c.name);
    return { id, label, target, color, amount, pct: base ? amount / base * 100 : 0, top };
  });
  const used = parts.reduce((a, p) => a + p.amount, 0);
  return { base, pension, parts, free: Math.max(0, base - used), freePct: base ? Math.max(0, base - used) / base * 100 : 0, over: used > base ? used - base : 0 };
}

const TABS = [['month', 'This month'], ['payslip', 'Payslip & benefits'], ['jar', 'Adventure Jar'], ['spend', 'Spending'], ['nospend', 'No-spend days'], ['impulse', 'Impulse log']];
let month = null;

export default function render(root, tab) {
  tab = TABS.some(t => t[0] === tab) ? tab : 'month';
  month = month || D.today().slice(0, 7);
  const isThis = month === D.today().slice(0, 7);
  root.innerHTML = `<div class="page">
    ${head('money', 'Budget')}
    <section class="card stone">
      <div class="week-nav">
        <button class="icon-btn" data-act="mon" data-n="-1" aria-label="Previous month">${icons.left}</button>
        <div class="center"><b>${monthName(month)}</b><div class="small muted">${isThis ? 'this month' : '<button class="link-btn" data-act="mon0">back to this month</button>'}</div></div>
        <button class="icon-btn" data-act="mon" data-n="1" aria-label="Next month">${icons.right}</button>
      </div>
    </section>
    <div class="tabs" role="tablist">${TABS.map(([k, l]) => `<button role="tab" aria-selected="${k === tab}" data-act="tab" data-id="${k}">${l}</button>`).join('')}</div>
    <div id="tab-body" class="page"></div>
  </div>`;
  const body = root.querySelector('#tab-body');
  const rerender = () => render(root, tab);
  const h = {
    tab(el) { location.hash = `#/budget/${el.dataset.id}`; },
    mon(el) { const d = D.parse(month + '-01'); d.setMonth(d.getMonth() + +el.dataset.n); month = D.iso(d).slice(0, 7); rerender(); },
    mon0() { month = D.today().slice(0, 7); rerender(); },
    add() { spendSheet(month, null, rerender); },
    'add-impulse'() { spendSheet(month, null, rerender, true); },
    'edit-spend'(el) { spendSheet(month, el.dataset.id, rerender); },
  };
  ({ month: overview, payslip, jar, spend, nospend, impulse })[tab](body, h, rerender);
  delegate(root, h);
}

// ---------------- This month ----------------
function overview(body, h, rerender) {
  const s = monthStats(month);
  const left = s.income - s.spent;
  const savedHabits = store.get('badhabits', []).filter(x => (x.saving?.unit || 'R') === 'R').reduce((a, x) => a + habitStats(x).saved, 0);
  const groups = [['home', 'Home · needs'], ['fixed', 'Fixed costs · needs'], ['living', 'Living · needs'], ['fun', 'Fun · wants'], ['future', 'Future me · savings']];
  const row = c => {
    const act = s.byCat[c.id] || 0, pl = +c.planned || 0;
    const over = pl && act > pl;
    return `<div class="item" style="flex-wrap:wrap">
      <div class="grow" style="min-width:130px"><b>${esc(c.name)}</b><small>${act ? `${rand(act)} spent` : 'nothing yet'}${pl ? ` · ${over ? `<span style="color:var(--rose-ink,#9a4b5c)">${rand(act - pl)} over</span>` : `${rand(pl - act)} left`}` : ''}</small>
        ${pl ? `<div class="bar" style="margin-top:5px"><i style="width:${Math.min(100, act / pl * 100)}%;${over ? 'background:linear-gradient(90deg,#d9a7b3,#b46a7d)' : ''}"></i></div>` : ''}</div>
      <label class="small muted row" style="gap:4px">R<input type="number" inputmode="decimal" min="0" step="any" data-f="planned" data-id="${c.id}" value="${pl || ''}" placeholder="plan" style="width:96px;padding:7px 8px" aria-label="Planned for ${esc(c.name)}"></label>
      ${pl && !act ? `<button class="btn small ghost" data-act="paid" data-id="${c.id}" title="Log the planned amount as paid" style="padding:5px 10px">paid</button>` : ''}
    </div>`;
  };
  body.innerHTML = `<section class="card wash stardust">
      <div class="row" style="justify-content:space-around;text-align:center;flex-wrap:wrap;gap:14px">
        <div><div class="tiny faint">income</div><div class="big-stat" style="font-size:28px">${s.income ? rand(s.income) : '—'}</div></div>
        <div><div class="tiny faint">planned</div><div class="big-stat" style="font-size:28px">${rand(s.planned)}</div></div>
        <div><div class="tiny faint">spent</div><div class="big-stat" style="font-size:28px">${rand(s.spent)}</div></div>
        <div><div class="tiny faint">${s.income ? 'left' : 'left of plan'}</div><div class="big-stat" style="font-size:28px">${rand(s.income ? left : s.planned - s.spent)}</div></div>
      </div>
      ${s.income && s.planned > s.income ? `<div class="nudge" style="margin-top:12px">Your plan is ${rand(s.planned - s.income)} more than your income. Trim a category or two so every rand has a home.</div>` : ''}
      ${s.income && s.planned < s.income ? `<p class="small muted center" style="margin-top:10px">${rand(s.income - s.planned)} not given a job yet. Savings or the bond would love it ✦</p>` : ''}
      <div class="row wrap" style="margin-top:12px;justify-content:center"><button class="btn small" data-act="add">${icons.plus} Log spending</button><button class="btn small ghost" data-act="add-impulse">Log an impulse buy</button></div>
    </section>

    ${ruleCard(s)}

    <section class="card">
      <div class="card-head"><h2>Income</h2>${s.pay ? `<a class="link-btn" href="#/budget/payslip">payslip</a>` : ''}</div>
      ${s.pay ? `<div class="item"><div class="grow"><b>Take-home pay</b><small>from your payslip${s.b.payslip.carried && !+s.b.payslip.commission ? ' · <span style="color:var(--violet)">add this month’s commission</span>' : ''}</small></div><b>${rand(s.pay.net)}</b></div>`
        : `<div class="nudge lav" style="margin-bottom:8px">Add your payslip under <a href="#/budget/payslip"><b>Payslip &amp; benefits</b></a>, so your take-home pay, commission, pension and medical aid are counted properly.</div>`}
      ${s.b.income.map(x => `<div class="editor-row"><input type="text" value="${esc(x.name)}" data-f="inc-name" data-id="${x.id}" aria-label="Income name" style="flex:2"><span class="small muted">R</span><input type="number" inputmode="decimal" min="0" step="any" value="${x.amount || ''}" data-f="inc-amt" data-id="${x.id}" aria-label="Amount" style="width:110px"><button class="icon-btn" data-act="inc-del" data-id="${x.id}" aria-label="Remove">${icons.trash}</button></div>`).join('') || `<p class="small muted">${s.pay ? 'Any money that isn’t on your payslip, like a side income or rent you receive.' : 'Or type your income here. It carries over to next month, so you only do this once.'}</p>`}
      <button class="link-btn" data-act="inc-add">+ add ${s.pay ? 'other ' : ''}income</button>
    </section>

    ${groups.map(([g, label]) => { const cs = s.b.cats.filter(c => (c.group || 'living') === g); return cs.length ? `<section class="card ${g === 'home' ? 'stone' : g === 'future' ? 'sage' : g === 'fun' ? 'rose' : ''}"><div class="card-head"><h2 style="font-size:20px">${label}</h2><span class="small muted">${rand(cs.reduce((a, c) => a + (s.byCat[c.id] || 0), 0))} / ${rand(cs.reduce((a, c) => a + (+c.planned || 0), 0))}</span></div>${cs.map(row).join('')}</section>` : ''; }).join('')}

    <section class="card">
      <div class="card-head"><h2 style="font-size:20px">Categories</h2></div>
      <div class="editor-row" style="flex-wrap:wrap"><input type="text" id="new-cat" placeholder="New category" style="flex:2;min-width:140px"><select id="new-cat-g">${groups.map(([g, l]) => `<option value="${g}">${l}</option>`).join('')}</select><button class="btn small" data-act="cat-add">${icons.plus}</button></div>
      <details class="more"><summary>Rename or remove categories</summary>${s.b.cats.map(c => `<div class="editor-row"><input type="text" value="${esc(c.name)}" data-f="cat-name" data-id="${c.id}" aria-label="Category name"><button class="icon-btn" data-act="cat-del" data-id="${c.id}" aria-label="Remove ${esc(c.name)}">${icons.trash}</button></div>`).join('')}</details>
      <p class="note" style="margin-top:8px">Planned amounts and categories carry into next month automatically.</p>
    </section>
    ${savedHabits ? `<div class="nudge lav"><b>${rand(savedHabits)} saved</b> so far by breaking bad habits ✦ imagine that going to the bond.</div>` : ''}`;

  Object.assign(h, {
    paid(el) { const c = s.b.cats.find(x => x.id === el.dataset.id); save(month, b => { b.spends.push({ id: uid(), date: payDate(), cat: c.id, amount: +c.planned, note: 'paid' }); }); rerender(); toast(`${c.name} marked as paid ✦`); },
    'inc-add'() { save(month, b => { b.income.push({ id: uid(), name: b.income.length || hasPayslip(b.payslip) ? 'Other income' : 'Salary', amount: 0 }); }); rerender(); },
    'rule-view'(el) { store.update('budget:settings', x => { x.view = el.dataset.id; }, budgetSettings()); rerender(); },
    'rule-pension'() { store.update('budget:settings', x => { x.countPension = !x.countPension; }, budgetSettings()); rerender(); },
    'inc-del'(el) { save(month, b => { b.income = b.income.filter(x => x.id !== el.dataset.id); }); rerender(); },
    'cat-add'() {
      const name = body.querySelector('#new-cat').value.trim(); if (!name) return;
      save(month, b => { b.cats.push({ id: uid(), name, group: body.querySelector('#new-cat-g').value, planned: 0 }); }); rerender();
    },
    'cat-del'(el) {
      const c = s.b.cats.find(x => x.id === el.dataset.id);
      if (s.byCat[c.id] && !confirm(`${c.name} has spending logged this month. Remove it anyway? The spending moves to Other.`)) return;
      save(month, b => { const other = b.cats.find(x => x.name === 'Other' && x.id !== c.id); b.spends.forEach(x => { if (x.cat === c.id) x.cat = other?.id || ''; }); b.cats = b.cats.filter(x => x.id !== c.id); }); rerender();
    },
  });
  body.onchange = e => {
    const el = e.target, f = el.dataset.f; if (!f) return;
    save(month, b => {
      if (f === 'planned') b.cats.find(c => c.id === el.dataset.id).planned = +el.value || 0;
      if (f === 'cat-name') b.cats.find(c => c.id === el.dataset.id).name = el.value.trim() || 'Category';
      if (f === 'inc-name') b.income.find(x => x.id === el.dataset.id).name = el.value.trim();
      if (f === 'inc-amt') b.income.find(x => x.id === el.dataset.id).amount = +el.value || 0;
    });
    rerender();
  };
}
const payDate = () => (month === D.today().slice(0, 7) ? D.today() : month + '-01');

// ---------------- 50/30/20 ----------------
function donut(parts, free) {
  const R = 54, C = 2 * Math.PI * R;
  let off = 0;
  const seg = (pct, color) => { const len = Math.max(0, Math.min(100, pct)) / 100 * C; const s = `<circle r="${R}" cx="70" cy="70" fill="none" stroke="${color}" stroke-width="22" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`; off += len; return s; };
  const total = parts.reduce((a, p) => a + p.pct, 0) + free;
  const k = total > 100 ? 100 / total : 1; // scale down when overspent so the circle still closes
  // thin outer ring: the 50 / 30 / 20 targets
  let t = 0; const tr = 66, TC = 2 * Math.PI * tr;
  const target = parts.map(p => { const len = p.target / 100 * TC; const s = `<circle r="${tr}" cx="70" cy="70" fill="none" stroke="${p.color}" stroke-opacity=".45" stroke-width="3" stroke-dasharray="${len - 2} ${TC - len + 2}" stroke-dashoffset="${-t}" transform="rotate(-90 70 70)"/>`; t += len; return s; }).join('');
  return `<svg viewBox="0 0 140 140" width="170" height="170" role="img" aria-label="Budget split">
    <circle r="${R}" cx="70" cy="70" fill="none" stroke="rgba(43,42,46,.07)" stroke-width="22"/>
    ${parts.map(p => seg(p.pct * k, p.color)).join('')}${free ? seg(free * k, 'rgba(43,42,46,.12)') : ''}
    ${target}
  </svg>`;
}
function ruleCard(s) {
  const st = budgetSettings();
  const r = ruleSplit(s, st.view, st.countPension);
  if (!r.base) return `<section class="card"><div class="card-head"><h2>50 / 30 / 20</h2></div><p class="small muted">Add your payslip or income and plan a few categories, and I’ll show how your money splits into needs, wants and savings, and tell you when you drift.</p></section>`;
  const [needs, wants, sav] = r.parts;
  const calls = [];
  if (needs.pct > 53) calls.push(`<b>Needs are at ${Math.round(needs.pct)}%</b>, ${rand(needs.amount - r.base * .5)} over the 50% line.${needs.top.length ? ` Biggest: ${needs.top.map(esc).join(' and ')}.` : ''} Fixed costs like the bond take time to shift, so look at groceries, fuel and subscriptions first.`);
  if (wants.pct > 33) calls.push(`<b>Wants are at ${Math.round(wants.pct)}%</b>, ${rand(wants.amount - r.base * .3)} over your 30%.${wants.top.length ? ` Mostly ${wants.top.map(esc).join(' and ')}.` : ''} Pick one to trim this month.`);
  if (sav.pct < 17) calls.push(`<b>Savings are at ${Math.round(sav.pct)}%.</b> Another ${rand(r.base * .2 - sav.amount)} a month gets you to 20%. Even part of it counts: the RA, Adventure Jar or extra on the bond all count.`);
  if (r.over) calls.push(`<b>You’ve ${st.view === 'actual' ? 'spent' : 'planned'} ${rand(r.over)} more than you earn.</b>`);
  return `<section class="card">
    <div class="card-head"><h2>50 / 30 / 20</h2>
      <div class="segmented" style="grid-template-columns:1fr 1fr;width:170px" role="group" aria-label="Show"><button data-act="rule-view" data-id="plan" aria-pressed="${st.view !== 'actual'}"><b>Plan</b></button><button data-act="rule-view" data-id="actual" aria-pressed="${st.view === 'actual'}"><b>Actual</b></button></div></div>
    <div class="row" style="gap:14px;flex-wrap:wrap;justify-content:center">
      ${donut(r.parts, r.freePct)}
      <div class="grow" style="min-width:170px">
        ${r.parts.map(p => { const off = p.id === 'save' ? p.pct < p.target - 3 : p.pct > p.target + 3; return `<div class="row between" style="padding:6px 0;border-top:1px solid var(--hair)"><span class="row" style="gap:8px"><i style="width:12px;height:12px;border-radius:4px;background:${p.color};display:inline-block"></i><b style="font-weight:500">${p.label}</b></span><span class="small"><b style="${off ? 'color:#a24f66' : 'color:var(--violet)'}">${Math.round(p.pct)}%</b> <span class="muted">of ${p.target}% · ${rand(p.amount)}</span></span></div>`; }).join('')}
        ${r.free ? `<div class="row between small muted" style="padding:6px 0;border-top:1px solid var(--hair)"><span>Not given a job yet</span><span>${Math.round(r.freePct)}% · ${rand(r.free)}</span></div>` : ''}
      </div>
    </div>
    ${calls.length ? `<div class="nudge" style="margin-top:12px;background:rgba(217,167,179,.28)"><div class="tiny" style="margin-bottom:4px">calling you out ✦ with love</div>${calls.map(c => `<p class="small" style="margin:4px 0">${c}</p>`).join('')}</div>`
      : `<div class="nudge lav" style="margin-top:12px">You’re following 50/30/20 ✦ beautifully balanced.</div>`}
    <p class="note" style="margin-top:8px">Based on ${rand(r.base)}: your take-home pay${r.pension ? ` plus ${rand(r.pension)} pension taken from your salary, counted as savings` : ''}. The thin outer ring shows the 50/30/20 target.
      ${s.pay && +s.b.payslip.pensionMe ? `<button class="link-btn" data-act="rule-pension" style="font-size:12px">${st.countPension ? 'don’t count payslip pension' : 'count payslip pension as savings'}</button>` : ''}</p>
  </section>`;
}

// ---------------- Payslip & company benefits ----------------
function payslip(body, h, rerender) {
  const b = getMonth(month);
  const p = b.payslip || {};
  const T = payslipTotals(p);
  const field = ([k, label]) => `<label class="f"><span>${label}</span><input type="number" inputmode="decimal" min="0" step="any" data-p="${k}" value="${+p[k] || ''}" placeholder="0" ${k === 'commission' && p.carried && !+p.commission ? 'style="border-color:var(--violet);box-shadow:0 0 0 3px rgba(155,108,224,.15)"' : ''}></label>`;
  body.innerHTML = `<section class="card wash stardust">
      <div class="row" style="justify-content:space-around;text-align:center;flex-wrap:wrap;gap:12px">
        <div><div class="tiny faint">gross</div><div class="big-stat" style="font-size:26px">${rand(T.gross)}</div></div>
        <div><div class="tiny faint">deductions</div><div class="big-stat" style="font-size:26px">${rand(T.deductions)}</div></div>
        <div><div class="tiny faint">take-home</div><div class="big-stat" style="font-size:26px">${rand(T.net)}</div></div>
      </div>
      ${T.company ? `<p class="small center" style="margin-top:10px">Your company also pays <b>${rand(T.company)}</b> for you ✦ ${(+p.pensionCo || 0) + (+p.pensionMe || 0) > 0 ? `${rand((+p.pensionCo || 0) + (+p.pensionMe || 0))} goes into your pension this month.` : ''}</p>` : ''}
      ${T.mismatch ? `<div class="nudge" style="margin-top:10px">Your payslip says ${rand(+p.net)} take-home; the lines above add up to ${rand(T.calcNet)}. That’s normal when there are lines I haven’t asked about. I use the payslip figure.</div>` : ''}
      <div class="row wrap" style="margin-top:12px;justify-content:center">
        <label class="btn small soft" style="cursor:pointer">✦ Read my payslip (PDF)<input type="file" accept="application/pdf" id="pdf" hidden></label>
        ${hasPayslip(p) ? '<button class="btn small ghost" data-act="ps-clear">Clear</button>' : ''}
      </div>
      <p class="tiny faint center" style="margin-top:6px">The PDF is read on this device only. It isn’t uploaded or saved, just the numbers you keep. Always check them.</p>
      <div id="pdf-msg"></div>
    </section>
    ${p.carried ? `<div class="nudge lav">Copied from last month. <b>Add this month’s commission</b>, then check the take-home figure against your payslip.</div>` : ''}
    <section class="card"><div class="card-head"><h2>Earnings</h2></div><div class="form">${EARN.map(field).join('')}</div></section>
    <section class="card stone"><div class="card-head"><h2>Comes off before it reaches you</h2></div><div class="form">${DED.map(field).join('')}</div>
      <p class="note" style="margin-top:6px">Because these come off your salary, leave Medical aid at R0 in your budget categories, so it isn’t counted twice.</p></section>
    <section class="card"><div class="card-head"><h2>Take-home on payslip</h2></div><div class="form">${field(['net', 'Net pay (the amount paid into your bank)'])}</div>
      <p class="note" style="margin-top:6px">Optional but best: copy this straight from your payslip. If it’s empty, I work it out from the lines above.</p></section>
    <section class="card sage"><div class="card-head"><h2>Paid by my company</h2></div><div class="form">${CO.map(field).join('')}</div>
      <p class="note" style="margin-top:6px">Benefits on top of your salary. They don’t count as income in your budget, but they do count towards your future ✦</p></section>
    <section class="card rose"><div class="card-head"><h2>Debit orders for your future</h2></div>
      <p class="small">Your RA and savings account debit orders live in your budget under <b>Future me · savings</b>, as “Retirement annuity (RA)” and “Savings account”. Put the monthly amount in as the plan, then tap <b>paid</b> when it goes off.</p>
      <a class="btn small ghost" href="#/budget/month" style="margin-top:8px">Go to my budget</a></section>`;
  const S = fn => save(month, bb => { bb.payslip = bb.payslip || {}; fn(bb.payslip); delete bb.payslip.carried; });
  body.onchange = async e => {
    const el = e.target;
    if (el.dataset.p) { S(x => { x[el.dataset.p] = +el.value || 0; }); rerender(); return; }
    if (el.id === 'pdf' && el.files[0]) {
      const msg = body.querySelector('#pdf-msg');
      msg.innerHTML = '<p class="small muted center" style="margin-top:8px">Reading your payslip…</p>';
      try {
        const lines = await pdfLines(el.files[0], retry => prompt(retry ? 'That password didn’t work. Try again:' : 'This payslip is password protected (often your ID number). Password:'));
        const found = parsePayslip(lines);
        const keys = Object.keys(found);
        if (!keys.length) { msg.innerHTML = '<div class="nudge" style="margin-top:8px">I couldn’t find the numbers on this payslip. Please type them in below. It only takes a minute, and next month most of it is copied over.</div>'; return; }
        S(x => Object.assign(x, found));
        rerender();
        const names = Object.fromEntries([...EARN, ...DED, ...CO, ['net', 'Net pay']]);
        toast(`Found ${keys.length} amounts ✦ check them below`, 4000);
        document.getElementById('pdf-msg').innerHTML = `<div class="nudge lav" style="margin-top:8px">I filled in: ${keys.map(k => `${esc((names[k] || k).replace(/ \(.*\)/, ''))} ${rand(found[k])}`).join(' · ')}. Please check each one against your payslip. Payslips all look different, so I may have missed or mixed up a line.</div>`;
      } catch (err) {
        msg.innerHTML = `<div class="nudge" style="margin-top:8px">${/password/i.test(err?.message || '') ? 'The payslip stayed locked.' : 'I couldn’t open that PDF on this device.'} Please type the numbers in below.</div>`;
      }
    }
  };
  h['ps-clear'] = () => { if (!confirm('Clear this month’s payslip numbers?')) return; save(month, bb => { bb.payslip = null; }); rerender(); };
}

// ---------------- Adventure Jar ----------------
const jarKey = y => `adventurejar:${y}`;
export const getJar = y => store.get(jarKey(y), { goal: 0, deposits: [] });
function jarSvg(j, total) {
  const deps = j.deposits.filter(d => d.amount > 0);
  const fill = j.goal ? Math.min(1, total / j.goal) : 0;
  const top = 70, bottom = 270, h = (bottom - top) * fill;
  // a star for every deposit, scattered inside the jar, newest on top of the pile
  const stars = deps.map((d, i) => {
    const row = Math.floor(i / 5), col = i % 5;
    const x = 66 + col * 26 + (row % 2 ? 10 : 0) + ((i * 7) % 9) - 4;
    const y = bottom - 14 - row * 24 - ((i * 13) % 7);
    const s = 18 + (d.amount >= 1000 ? 8 : d.amount >= 500 ? 4 : 0);
    return `<text x="${x}" y="${Math.max(top + 14, y)}" font-size="${s}" text-anchor="middle" fill="#B14CFF" style="filter:drop-shadow(0 0 4px rgba(177,76,255,.7))">✦</text>`;
  }).join('');
  return `<svg viewBox="0 0 240 290" width="200" height="242" role="img" aria-label="Adventure Jar, ${Math.round(fill * 100)}% full">
    <defs><clipPath id="jarclip"><path d="M60 62 h120 q14 0 14 14 v178 q0 26 -26 26 h-96 q-26 0 -26 -26 v-178 q0 -14 14 -14z"/></clipPath>
      <linearGradient id="jarfill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#E6DAF5"/><stop offset="1" stop-color="#C9B8E8"/></linearGradient></defs>
    <g clip-path="url(#jarclip)"><rect x="40" y="${bottom + 10 - h}" width="160" height="${h + 10}" fill="url(#jarfill)" opacity=".75"/>${stars}</g>
    <path d="M60 62 h120 q14 0 14 14 v178 q0 26 -26 26 h-96 q-26 0 -26 -26 v-178 q0 -14 14 -14z" fill="rgba(255,255,255,.25)" stroke="rgba(43,42,46,.4)" stroke-width="1.6"/>
    <rect x="72" y="40" width="96" height="22" rx="7" fill="#F4F2EE" stroke="rgba(43,42,46,.4)" stroke-width="1.6"/>
    <path d="M84 40 q36 -16 72 0" fill="none" stroke="rgba(43,42,46,.3)" stroke-width="1.4"/>
    <path d="M74 90 q-4 70 2 150" fill="none" stroke="rgba(255,255,255,.8)" stroke-width="4" stroke-linecap="round"/>
  </svg>`;
}
function jar(body, h, rerender) {
  const y = month.slice(0, 4);
  const j = getJar(y);
  const total = j.deposits.reduce((a, d) => a + d.amount, 0);
  const saved = j.deposits.filter(d => d.amount > 0).reduce((a, d) => a + d.amount, 0);
  const pct = j.goal ? Math.round(saved / j.goal * 100) : 0;
  const monthsLeft = 12 - new Date().getMonth();
  body.innerHTML = `<section class="card wash stardust center">
      <span class="script" style="font-size:34px">Adventure Jar</span>
      <div class="small muted">${y} · every rand you save adds a purple star ✦</div>
      <div style="margin:8px auto 0">${jarSvg(j, saved)}</div>
      <div class="big-stat">${rand(total)}</div>
      <div class="small muted">${j.goal ? `${pct}% of ${rand(j.goal)}${saved < j.goal && y === D.today().slice(0, 4) ? ` · about ${rand((j.goal - saved) / monthsLeft)} a month to get there` : saved >= j.goal ? ' · goal reached ✦✦✦' : ''}` : 'Set a yearly goal below'}</div>
      <div class="editor-row" style="margin-top:12px;justify-content:center;border:0">
        <span class="small muted">R</span><input type="number" inputmode="decimal" min="0" step="any" id="jar-amt" placeholder="Amount" style="width:120px">
        <input type="text" id="jar-note" placeholder="Note (optional)" style="flex:1;min-width:100px">
      </div>
      <label class="row small" style="justify-content:center"><input type="checkbox" id="jar-budget" checked style="width:auto"> Also log it in this month’s budget</label>
      <div class="row wrap" style="justify-content:center;margin-top:8px"><button class="btn" data-act="jar-add">✦ Add to my jar</button><button class="btn ghost small" data-act="jar-spend">I spent some on an adventure</button></div>
    </section>
    <section class="card">
      <div class="card-head"><h2 style="font-size:20px">Yearly goal</h2></div>
      <div class="editor-row" style="border:0"><span class="small muted">R</span><input type="number" inputmode="decimal" min="0" step="any" id="jar-goal" value="${j.goal || ''}" placeholder="e.g. 24000 for a big trip"><button class="btn small" data-act="jar-goal">Save</button></div>
    </section>
    <section class="card">
      <div class="card-head"><h2 style="font-size:20px">History</h2><span class="small muted">${j.deposits.length}</span></div>
      ${[...j.deposits].reverse().map(d => `<div class="item"><span style="color:${d.amount > 0 ? '#B14CFF' : 'var(--ink-faint)'}">${d.amount > 0 ? '✦' : '↗'}</span><div class="grow"><b>${d.amount > 0 ? '' : '−'}${rand(Math.abs(d.amount))}</b><small>${D.shortDate(d.date)}${d.note ? ` · ${esc(d.note)}` : ''}</small></div><button class="icon-btn" data-act="jar-del" data-id="${d.id}" aria-label="Remove">${icons.trash}</button></div>`).join('') || '<div class="empty-state">Your first star is one deposit away.</div>'}
    </section>`;
  const S = fn => store.update(jarKey(y), fn, getJar(y));
  Object.assign(h, {
    'jar-goal'() { const v = +body.querySelector('#jar-goal').value || 0; S(x => { x.goal = v; }); rerender(); toast(v ? `Goal set: ${rand(v)} ✦ adventure awaits` : 'Goal cleared'); },
    'jar-add'() {
      const amt = +body.querySelector('#jar-amt').value; if (!(amt > 0)) { body.querySelector('#jar-amt').focus(); return; }
      const note = body.querySelector('#jar-note').value.trim();
      const dep = { id: uid(), date: payDate(), amount: amt, note };
      if (body.querySelector('#jar-budget').checked) {
        const b = getMonth(month);
        let cat = b.cats.find(c => /adventure/i.test(c.name));
        const spendId = uid();
        save(month, bb => {
          if (!cat) { cat = { id: uid(), name: 'Adventure Jar', group: 'future', planned: 0 }; bb.cats.push(cat); }
          bb.spends.push({ id: spendId, date: dep.date, cat: cat.id, amount: amt, note: 'Adventure Jar' + (note ? ` · ${note}` : '') });
        });
        dep.spendId = spendId; dep.month = month;
      }
      const before = j.goal ? saved / j.goal : 0;
      S(x => { x.deposits.push(dep); });
      rerender();
      sparkle(document.querySelector('.card.wash svg'), 18);
      const after = j.goal ? (saved + amt) / j.goal : 0;
      const hit = [0.25, 0.5, 0.75, 1].find(m => before < m && after >= m);
      toast(hit === 1 ? 'Jar full ✦✦✦ go book that adventure!' : hit ? `${hit * 100}% full ✦ the adventure is getting closer` : 'Another star in the jar ✦', 3500);
    },
    'jar-spend'() {
      const amt = +body.querySelector('#jar-amt').value; if (!(amt > 0)) { toast('Type the amount you spent first'); body.querySelector('#jar-amt').focus(); return; }
      S(x => { x.deposits.push({ id: uid(), date: payDate(), amount: -amt, note: body.querySelector('#jar-note').value.trim() || 'Adventure' }); });
      rerender(); toast('Enjoy every minute ✦ that’s what the jar is for');
    },
    'jar-del'(el) {
      const d = j.deposits.find(x => x.id === el.dataset.id);
      if (!confirm('Remove this entry from the jar?')) return;
      if (d.spendId) save(d.month, bb => { bb.spends = bb.spends.filter(s => s.id !== d.spendId); });
      S(x => { x.deposits = x.deposits.filter(z => z.id !== d.id); }); rerender();
    },
  });
}

// ---------------- Spending list ----------------
function spend(body, h) {
  const s = monthStats(month);
  const cat = id => s.b.cats.find(c => c.id === id)?.name || 'Other';
  const byDay = {};
  [...s.b.spends].sort((a, b) => b.date.localeCompare(a.date)).forEach(x => { (byDay[x.date] = byDay[x.date] || []).push(x); });
  body.innerHTML = `<section class="card">
      <div class="card-head"><h2>Spending</h2><button class="btn small" data-act="add">${icons.plus} Log</button></div>
      <p class="small muted">${s.b.spends.length} entries · ${rand(s.spent)} this month</p>
      ${Object.entries(byDay).map(([d, list]) => `<div class="tiny faint" style="margin:14px 0 2px">${D.DOW_SHORT[D.dow(d)]} ${D.shortDate(d)} · ${rand(list.reduce((a, x) => a + x.amount, 0))}</div>
        ${list.map(x => `<button class="item" data-act="edit-spend" data-id="${x.id}" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left">
          <div class="grow"><b>${rand(x.amount)} · ${esc(cat(x.cat))}</b><small>${esc(x.note || '')}${x.impulse ? ` <span class="pill rose">impulse${x.trigger ? ` · ${esc(x.trigger)}` : ''}</span>` : ''}</small></div></button>`).join('')}`).join('') || '<div class="empty-state">Nothing logged yet. Small amounts count too: that’s where the money hides.</div>'}
    </section>`;
}

function spendSheet(m, id, done, impulse = false) {
  const b = getMonth(m);
  const x = b.spends.find(y => y.id === id) || { id: uid(), date: m === D.today().slice(0, 7) ? D.today() : m + '-01', cat: '', amount: '', note: '', impulse, trigger: '', worth: null };
  openSheet(`<h2>${id ? 'Edit' : x.impulse ? 'Impulse buy' : 'Log spending'}</h2>
    <form class="form">
      <div class="two">
        <label class="f"><span>Amount (R)</span><input type="number" name="amount" inputmode="decimal" min="0" step="any" required value="${x.amount}"></label>
        <label class="f"><span>Date</span><input type="date" name="date" value="${x.date}" min="${m}-01" max="${m}-31"></label>
      </div>
      <label class="f"><span>Category</span><select name="cat">${b.cats.map(c => `<option value="${c.id}" ${c.id === x.cat || (!x.cat && c.name === (x.impulse ? 'Other' : 'Groceries')) ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="f"><span>${x.impulse ? 'What did you buy?' : 'Note (optional)'}</span><input type="text" name="note" value="${esc(x.note)}" ${x.impulse ? 'required' : ''}></label>
      <label class="row small"><input type="checkbox" name="impulse" ${x.impulse ? 'checked' : ''} style="width:auto"> This was an impulse buy</label>
      <div id="imp" style="${x.impulse ? '' : 'display:none'}">
        <span class="field-label" style="margin-top:8px">What set it off?</span>
        <div class="chips" data-g="trigger">${IMPULSE_TRIGGERS.map(t => `<button type="button" class="chip" data-v="${t}" aria-pressed="${x.trigger === t}">${t}</button>`).join('')}</div>
        <span class="field-label" style="margin-top:12px">Looking back, worth it?</span>
        <div class="chips" data-g="worth"><button type="button" class="chip" data-v="yes" aria-pressed="${x.worth === 'yes'}">Yes, glad I did</button><button type="button" class="chip" data-v="meh" aria-pressed="${x.worth === 'meh'}">Meh</button><button type="button" class="chip" data-v="no" aria-pressed="${x.worth === 'no'}">No, I’d skip it</button></div>
      </div>
      <div class="row between" style="margin-top:16px">${id ? '<button type="button" class="btn ghost small" data-del>Delete</button>' : '<span></span>'}<div class="row"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">Save</button></div></div>
    </form>`, (sheet, close) => {
    const f = sheet.querySelector('form');
    const v = { trigger: x.trigger, worth: x.worth };
    f.impulse.onchange = () => { sheet.querySelector('#imp').style.display = f.impulse.checked ? '' : 'none'; };
    sheet.querySelectorAll('[data-g]').forEach(g => { g.onclick = e => { const btn = e.target.closest('[data-v]'); if (!btn) return; v[g.dataset.g] = v[g.dataset.g] === btn.dataset.v ? '' : btn.dataset.v; g.querySelectorAll('[data-v]').forEach(y => y.setAttribute('aria-pressed', y.dataset.v === v[g.dataset.g])); }; });
    f.onsubmit = e => {
      e.preventDefault();
      const date = f.date.value || x.date, mm = date.slice(0, 7);
      const rec = { id: x.id, date, cat: f.cat.value, amount: +f.amount.value || 0, note: f.note.value.trim(), impulse: f.impulse.checked, trigger: f.impulse.checked ? v.trigger : '', worth: f.impulse.checked ? v.worth : null };
      if (id) save(m, bb => { bb.spends = bb.spends.filter(y => y.id !== x.id); });
      if (mm !== m) {
        // a date in another month: carry the category over by name
        const name = b.cats.find(c => c.id === rec.cat)?.name;
        const target = getMonth(mm); rec.cat = target.cats.find(c => c.name === name)?.id || rec.cat;
      }
      save(mm, bb => { bb.spends.push(rec); if (bb.nospend?.[date]) delete bb.nospend[date]; });
      close(); done(); toast(rec.impulse ? 'Logged. Noticing is the first step ✦' : 'Logged ✦');
    };
    const del = sheet.querySelector('[data-del]');
    if (del) del.onclick = () => { save(m, bb => { bb.spends = bb.spends.filter(y => y.id !== x.id); }); close(); done(); };
  });
}

// ---------------- No-spend days ----------------
function nospend(body, h, rerender) {
  const s = monthStats(month);
  const first = D.parse(month + '-01');
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const lead = D.dow(month + '-01');
  const t = D.today();
  const spentOn = new Set(s.b.spends.filter(x => x.cat !== s.b.cats.find(c => c.name === 'Bond')?.id).map(x => x.date));
  // days in a row, counting back from today (or yesterday, if today isn't ticked yet)
  const ns = d => !!(getMonth(d.slice(0, 7)).nospend || {})[d];
  let run = 0; for (let d = ns(t) ? t : D.addDays(t, -1); ns(d) && run < 400; d = D.addDays(d, -1)) run++;
  body.innerHTML = `<section class="card sage">
      <div class="row" style="justify-content:space-around;text-align:center">
        <div><div class="big-stat">${s.noSpend}</div><div class="tiny faint">no-spend days</div></div>
        <div><div class="big-stat">${run}</div><div class="tiny faint">in a row</div></div>
      </div>
      <p class="small muted center" style="margin-top:8px">Tick a day when you spent nothing (bills and debit orders don’t count). Aim for a few a week, not perfection.</p>
    </section>
    <section class="card">
      <div class="nscal">${D.DOW_SHORT.map(d => `<div class="tiny faint center">${d[0]}</div>`).join('')}${'<div></div>'.repeat(lead)}${Array.from({ length: days }, (_, i) => {
        const d = `${month}-${String(i + 1).padStart(2, '0')}`;
        const on = !!s.b.nospend?.[d];
        return `<div class="center">${d > t ? `<span class="faint small">${i + 1}</span>` : tick(on, `data-act="ns" data-id="${d}" aria-label="No spend on ${d}" ${spentOn.has(d) && !on ? 'title="You logged spending this day"' : ''}`, 'sm')}<div class="tiny faint" style="font-size:9.5px">${d > t ? '' : i + 1}</div></div>`;
      }).join('')}</div>
    </section>`;
  h.ns = el => {
    const d = el.dataset.id;
    if (!s.b.nospend?.[d] && spentOn.has(d) && !confirm('You logged spending on this day. Mark it as a no-spend day anyway?')) return;
    let on;
    save(month, b => { b.nospend = b.nospend || {}; on = !b.nospend[d]; if (on) b.nospend[d] = true; else delete b.nospend[d]; });
    rerender();
    if (on) { sparkle(document.querySelector(`[data-act="ns"][data-id="${d}"]`)); toast('No-spend day ✦ future you says thanks'); }
  };
}

// ---------------- Impulse log ----------------
function impulse(body) {
  const s = monthStats(month);
  const trig = {}; s.impulse.forEach(x => { if (x.trigger) trig[x.trigger] = (trig[x.trigger] || 0) + x.amount; });
  const top = Object.entries(trig).sort((a, b) => b[1] - a[1]);
  const regret = s.impulse.filter(x => x.worth === 'no').reduce((a, x) => a + x.amount, 0);
  body.innerHTML = `<section class="card rose">
      <div class="row" style="justify-content:space-around;text-align:center">
        <div><div class="big-stat" style="font-size:30px">${s.impulse.length}</div><div class="tiny faint">impulse buys</div></div>
        <div><div class="big-stat" style="font-size:30px">${rand(s.impulseTotal)}</div><div class="tiny faint">total</div></div>
        <div><div class="big-stat" style="font-size:30px">${rand(regret)}</div><div class="tiny faint">would skip</div></div>
      </div>
      <div class="row" style="justify-content:center;margin-top:12px"><button class="btn small" data-act="add-impulse">${icons.plus} Log an impulse buy</button></div>
    </section>
    ${top.length ? `<section class="card"><div class="card-head"><h2 style="font-size:20px">What sets it off</h2></div>${top.map(([t, a]) => `<div class="item"><div class="grow"><b>${esc(t)}</b><div class="bar" style="margin-top:5px"><i style="width:${a / top[0][1] * 100}%"></i></div></div><span class="small muted">${rand(a)}</span></div>`).join('')}
      <p class="small muted" style="margin-top:8px">Next time you feel “${esc(top[0][0].toLowerCase())}”, try the 24-hour rule: add it to a wish list and come back tomorrow.</p></section>` : ''}
    <section class="card">${s.impulse.map(x => `<button class="item" data-act="edit-spend" data-id="${x.id}" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left"><div class="grow"><b>${esc(x.note || 'Something')} · ${rand(x.amount)}</b><small>${D.shortDate(x.date)}${x.trigger ? ` · ${esc(x.trigger)}` : ''}${x.worth ? ` · ${x.worth === 'yes' ? 'worth it' : x.worth === 'no' ? 'would skip' : 'meh'}` : ''}</small></div></button>`).join('') || '<div class="empty-state">No impulse buys logged this month ✦</div>'}</section>`;
}
