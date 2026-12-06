// Weekly planner: this week's goal, then a time-blocked grid (Mon–Sun + Extra), 04:45–21:30 in 30-minute slots.
import * as store from '../store.js';
import * as D from '../dates.js';
import * as M from '../model.js';
import { icons } from '../icons.js';
import { esc, toast, delegate, head } from '../ui.js';

export const SLOTS = ['04:45', ...Array.from({ length: 34 }, (_, i) => D.fromMin(5 * 60 + i * 30))]; // 04:45, 05:00 … 21:30
const COLS = [...D.DOW_SHORT, 'Extra'];
const key = ws => `planner:${ws}`;
export const getWeek = ws => store.get(key(ws), { goal: '', cells: {} });
export const weekGoal = d => getWeek(D.weekStart(d)).goal || '';
const slotFor = hhmm => { const m = D.toMin(hhmm); let s = SLOTS[0]; for (const x of SLOTS) if (D.toMin(x) <= m) s = x; return s; };

let weekOf = null;
let col = null; // phone: which day is shown

export default function render(root) {
  const t = D.today();
  weekOf = weekOf || t;
  const ws = D.weekStart(weekOf);
  const isThis = ws === D.weekStart(t);
  const W = getWeek(ws);
  const todayCol = isThis ? D.dow(t) : -1;
  if (col === null) col = todayCol >= 0 ? todayCol : 0;
  const wide = matchMedia('(min-width: 900px)').matches;
  const nowSlot = isThis ? slotFor(D.hhmm(new Date())) : null;
  const filled = Object.values(W.cells).filter(Boolean).length;

  const cell = (c, s) => `<textarea rows="1" placeholder=" " class="pcell" data-c="${c}" data-s="${s}" aria-label="${COLS[c]} ${s}">${esc(W.cells[`${c}|${s}`] || '')}</textarea>`;

  root.innerHTML = `<div class="page">
    ${head('weekly', 'Planner')}
    <section class="card wash stardust">
      <div class="week-nav">
        <button class="icon-btn" data-act="week" data-n="-7" aria-label="Previous week">${icons.left}</button>
        <div class="center"><b>${D.weekLabel(ws)}</b><div class="small muted">${isThis ? 'this week' : '<button class="link-btn" data-act="this-week">back to this week</button>'}</div></div>
        <button class="icon-btn" data-act="week" data-n="7" aria-label="Next week">${icons.right}</button>
      </div>
      <label class="f" style="margin-top:12px"><span>This week’s goal</span><input type="text" data-f="goal" value="${esc(W.goal)}" placeholder="One thing that would make this week a win"></label>
      <div class="row wrap" style="margin-top:10px">
        <button class="btn small soft" data-act="routine">✦ Add my morning routines</button>
        <button class="btn small ghost" data-act="copy">Copy last week</button>
        ${filled ? '<button class="btn small ghost" data-act="clear">Clear week</button>' : ''}
      </div>
    </section>

    ${wide ? `<section class="card" style="padding:10px">
      <div style="overflow:auto;max-height:76vh">
        <table class="pgrid">
          <thead><tr><th></th>${COLS.map((c, i) => `<th class="${i === todayCol ? 'today' : ''}">${c}${i < 7 ? `<br><span class="faint">${D.parse(D.addDays(ws, i)).getDate()}</span>` : ''}</th>`).join('')}</tr></thead>
          <tbody>${SLOTS.map(s => `<tr class="${s === nowSlot ? 'now' : ''}"><th>${s}</th>${COLS.map((_, c) => `<td class="${c === todayCol ? 'today-col' : ''}">${cell(c, s)}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>
      </div>
    </section>` : `<div class="tabs" role="tablist">${COLS.map((c, i) => `<button role="tab" aria-selected="${i === col}" data-act="col" data-n="${i}">${c}${i === todayCol ? ' ✦' : ''}</button>`).join('')}</div>
    <section class="card">
      <div class="card-head"><h2 style="font-size:20px">${col < 7 ? `${D.DOW_LONG[col]} ${D.parse(D.addDays(ws, col)).getDate()} ${D.MONTHS[D.parse(D.addDays(ws, col)).getMonth()].slice(0, 3)}` : 'Extra'}</h2><span class="small muted">${col < 7 ? 'tap a time to plan it' : 'anything that doesn’t have a day yet'}</span></div>
      <div class="plist">${SLOTS.map(s => `<div class="prow ${s === nowSlot && col === todayCol ? 'now' : ''}"><span class="tl-time">${s}</span>${cell(col, s)}</div>`).join('')}</div>
    </section>`}
    <p class="small muted center">Plan the big rocks first, then leave white space. An empty slot is rest, not failure ✦</p>
  </div>`;

  // auto-grow the little text boxes
  const grow = el => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; };
  root.querySelectorAll('.pcell').forEach(grow);

  const rerender = () => render(root);
  delegate(root, {
    week(el) { weekOf = D.addDays(weekOf, +el.dataset.n); col = null; rerender(); },
    'this-week'() { weekOf = t; col = null; rerender(); },
    col(el) { col = +el.dataset.n; rerender(); },
    copy() {
      const prev = getWeek(D.addDays(ws, -7));
      if (!Object.keys(prev.cells).length) { toast('Nothing planned last week to copy'); return; }
      if (filled && !confirm('Copy last week into this one? Slots you already filled stay as they are.')) return;
      store.update(key(ws), w => { for (const [k, v] of Object.entries(prev.cells)) if (v && !w.cells[k]) w.cells[k] = v; }, getWeek(ws));
      rerender(); toast('Last week copied ✦');
    },
    routine() {
      let n = 0;
      store.update(key(ws), w => {
        for (let c = 0; c < 5; c++) {
          const r = M.getRoutine(D.addDays(ws, c));
          const bySlot = {};
          r.blocks.forEach(b => { const s = slotFor(b.time); (bySlot[s] = bySlot[s] || []).push(b.name); });
          for (const [s, names] of Object.entries(bySlot)) { const k = `${c}|${s}`; if (!w.cells[k]) { w.cells[k] = names.join(' · '); n++; } }
        }
      }, getWeek(ws));
      rerender(); toast(n ? 'Morning routines added Mon–Fri ✦' : 'Those slots are already planned');
    },
    clear() { if (!confirm('Clear every slot this week? Your goal stays.')) return; store.update(key(ws), w => { w.cells = {}; }, getWeek(ws)); rerender(); },
  });
  root.oninput = e => { if (e.target.classList.contains('pcell')) grow(e.target); };
  root.onchange = e => {
    const el = e.target;
    if (el.dataset.f === 'goal') { store.update(key(ws), w => { w.goal = el.value.trim(); }, getWeek(ws)); toast('Goal set ✦ it shows on Today'); }
    if (el.classList.contains('pcell')) {
      const k = `${el.dataset.c}|${el.dataset.s}`, v = el.value.trim();
      store.update(key(ws), w => { if (v) w.cells[k] = v; else delete w.cells[k]; }, getWeek(ws));
    }
  };
}
