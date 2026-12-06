// Motivation & reflection: dopamine menu, wins jar, weekly review, Sunday reset, brain dump.
import * as store from '../store.js';
import * as D from '../dates.js';
import * as M from '../model.js';
import * as F from '../food-model.js';
import { icons } from '../icons.js';
import { esc, tick, sparkle, toast, delegate, head, uid } from '../ui.js';
import { weekStats } from './fitness.js';
import { getMonth } from './budget.js';

export const TABS = [['dopamine', 'Dopamine menu'], ['wins', 'Wins jar'], ['review', 'Weekly review'], ['reset', 'Sunday reset'], ['dump', 'Brain dump']];

const DEFAULT_MENU = {
  starters: ['Put on one favourite song', 'Step outside for 2 minutes', 'Cold water on my face', 'Stretch for 5 minutes', 'Make a cup of tea', 'Light a candle'],
  mains: ['A walk or hike', 'Read in bed', 'Bake or cook something new', 'Creative project time', 'Call someone I love', 'A proper workout'],
  sides: ['Music or a podcast while I clean', 'Body doubling with a friend', 'Fidget or doodle', 'Work from a café', 'Lo-fi playlist'],
  desserts: ['One episode, timer set', '15 minutes of scrolling, then stop', 'A sweet treat', 'Online window-shopping (cart, not checkout)'],
};
const COURSES = [['starters', 'Starters', 'Quick hits, under 5 minutes'], ['mains', 'Mains', 'Bigger, deeply satisfying'], ['sides', 'Sides', 'Pair with a boring task'], ['desserts', 'Desserts', 'Lovely in small portions: set a timer']];
const DEFAULT_RESET = ['Laundry washed and packed away', 'Change the bed linen', 'Fridge clear-out', 'Plan meals and check the shopping list', 'Look at next week’s calendar', 'Set this week’s goal in the planner', 'Lay out Monday’s gym clothes', 'Tidy bag and car', 'Pay or check upcoming bills', 'Nails, face mask, hair treatment', 'Write my manifestation for the week', 'Early night'];

export const getWins = () => store.get('wins', []);
export const resetList = () => store.get('reset:list', DEFAULT_RESET.map((text, i) => ({ id: 'r' + i, text })));
export const resetDone = ws => store.get(`reset:${ws}`, {});

let reviewWeek = null;
let resetEditing = false;

export default function render(root, tab) {
  tab = TABS.some(t => t[0] === tab) ? tab : 'dopamine';
  root.innerHTML = `<div class="page">
    ${head('heart', 'Motivation')}
    <div class="tabs" role="tablist">${TABS.map(([k, l]) => `<button role="tab" aria-selected="${k === tab}" data-act="tab" data-id="${k}">${l}</button>`).join('')}</div>
    <div id="tab-body" class="page"></div>
  </div>`;
  const body = root.querySelector('#tab-body');
  const h = { tab(el) { location.hash = `#/heart/${el.dataset.id}`; } };
  const rerender = () => render(root, tab);
  ({ dopamine, wins, review, reset, dump })[tab](body, h, rerender);
  delegate(root, h);
}

// ---------------- Dopamine menu ----------------
function dopamine(body, h, rerender) {
  const menu = store.get('dopamine', DEFAULT_MENU);
  body.innerHTML = `<section class="card wash stardust">
      <p class="small">When your brain is craving a hit, pick from your own menu instead of reaching for your phone. Starters when you’re stuck, mains when you have time, sides to make boring things bearable, desserts in small portions.</p>
      <div class="row wrap" style="margin-top:12px;justify-content:center">
        ${COURSES.map(([k, l]) => `<button class="btn small soft" data-act="pick" data-id="${k}">✦ ${l.slice(0, -1)}</button>`).join('')}
      </div>
      <div id="picked" class="center" style="margin-top:12px;min-height:30px"></div>
    </section>
    ${COURSES.map(([k, l, sub]) => `<section class="card ${k === 'starters' ? 'sage' : k === 'mains' ? 'stone' : k === 'desserts' ? 'rose' : ''}">
      <div class="card-head"><div><h2 style="font-size:22px">${l}</h2><div class="small muted">${sub}</div></div></div>
      ${(menu[k] || []).map((x, i) => `<div class="editor-row"><span style="color:var(--violet)">✦</span><input type="text" value="${esc(x)}" data-c="${k}" data-i="${i}" aria-label="${l} item"><button class="icon-btn" data-act="rm" data-id="${k}" data-i="${i}" aria-label="Remove">${icons.trash}</button></div>`).join('')}
      <div class="editor-row"><input type="text" data-new="${k}" placeholder="Add to ${l.toLowerCase()}"><button class="btn small" data-act="add" data-id="${k}">${icons.plus}</button></div>
    </section>`).join('')}`;
  const S = fn => store.update('dopamine', fn, menu);
  Object.assign(h, {
    pick(el) {
      const list = menu[el.dataset.id] || [];
      if (!list.length) return;
      const x = list[Math.floor(Math.random() * list.length)];
      const out = body.querySelector('#picked');
      out.innerHTML = `<span style="font-family:var(--serif);font-size:22px">${esc(x)}</span>`;
      sparkle(out, 10);
    },
    add(el) { const k = el.dataset.id, inp = body.querySelector(`[data-new="${k}"]`), v = inp.value.trim(); if (!v) return; S(m => { (m[k] = m[k] || []).push(v); }); rerender(); body.ownerDocument.querySelector(`[data-new="${k}"]`)?.focus(); },
    rm(el) { S(m => { m[el.dataset.id].splice(+el.dataset.i, 1); }); rerender(); },
  });
  body.onchange = e => { const el = e.target; if (el.dataset.c) S(m => { m[el.dataset.c][+el.dataset.i] = el.value.trim() || m[el.dataset.c][+el.dataset.i]; }); };
  body.onkeydown = e => { if (e.key === 'Enter' && e.target.dataset.new) { e.preventDefault(); h.add({ dataset: { id: e.target.dataset.new } }); } };
}

// ---------------- Wins jar ----------------
function wins(body, h, rerender) {
  const list = [...getWins()].sort((a, b) => b.date.localeCompare(a.date));
  const byMonth = {};
  list.forEach(w => { (byMonth[w.date.slice(0, 7)] = byMonth[w.date.slice(0, 7)] || []).push(w); });
  const stars = Math.min(list.length, 60);
  body.innerHTML = `<section class="card wash stardust center">
      <div class="jar" aria-hidden="true">${Array.from({ length: stars }, (_, i) => `<span style="left:${12 + ((i * 37) % 76)}%;bottom:${6 + Math.floor(i / 6) * 9 % 84}%;font-size:${10 + (i * 7) % 9}px">✦</span>`).join('')}</div>
      <div class="big-stat">${list.length}</div><div class="small muted">wins in the jar</div>
      <div class="editor-row" style="margin-top:12px"><input type="text" id="win" placeholder="A win, big or tiny: “Said no to something”"><button class="btn small" data-act="add-win">${icons.plus} Add</button></div>
      ${list.length ? '<button class="link-btn" data-act="lucky">✦ pull a random win from the jar</button>' : ''}
      <div id="lucky" style="margin-top:6px"></div>
    </section>
    ${Object.entries(byMonth).map(([mm, ws]) => `<section class="card"><div class="card-head"><h2 style="font-size:20px">${D.MONTHS[+mm.slice(5) - 1]} ${mm.slice(0, 4)}</h2><span class="small muted">${ws.length}</span></div>
      ${ws.map(w => `<div class="item"><span style="color:var(--violet)">✦</span><div class="grow"><b>${esc(w.text)}</b><small>${D.shortDate(w.date)}${w.kind && w.kind !== 'win' ? ` · ${esc(w.kind)}` : ''}</small></div><button class="icon-btn" data-act="del-win" data-id="${w.id}" aria-label="Remove">${icons.trash}</button></div>`).join('')}</section>`).join('')
    || '<p class="small muted center">Every win counts. A finished challenge, a hard conversation, drinking your water. Drop it in.</p>'}`;
  Object.assign(h, {
    'add-win'() {
      const v = body.querySelector('#win').value.trim(); if (!v) return;
      store.update('wins', l => [...l, { id: uid(), date: D.today(), text: v, kind: 'win' }], []);
      rerender(); sparkle(document.querySelector('.jar'), 16); toast('Into the jar ✦');
    },
    'del-win'(el) { if (!confirm('Take this win out of the jar?')) return; store.update('wins', l => l.filter(w => w.id !== el.dataset.id), []); rerender(); },
    lucky() { const w = list[Math.floor(Math.random() * list.length)]; const out = body.querySelector('#lucky'); out.innerHTML = `<span style="font-family:var(--serif);font-size:20px">“${esc(w.text)}”</span><div class="tiny faint">${D.niceDate(w.date)}</div>`; sparkle(out, 8); },
  });
  body.onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'win') { e.preventDefault(); h['add-win'](); } };
}

// ---------------- Weekly review ----------------
export function weekNumbers(ws) {
  const days = D.weekDays(ws).filter(d => d <= D.today());
  const habits = M.getHabits();
  const ticks = habits.reduce((a, x) => a + days.filter(d => M.habitDone(x.id, d)).length, 0);
  const possible = habits.length * days.length;
  const fit = weekStats(ws);
  const nospend = D.weekDays(ws).filter(d => (getMonth(d.slice(0, 7)).nospend || {})[d]).length;
  const winsN = getWins().filter(w => w.date >= ws && w.date <= D.addDays(ws, 6)).length;
  return { ticks, possible, fit: fit.total, food: F.weekItems(ws).size, reading: M.readingMinutes(D.weekDays(ws)), nospend, wins: winsN, reset: Object.values(resetDone(ws)).filter(Boolean).length };
}
function review(body, h, rerender) {
  const t = D.today();
  // on Sunday the week under review is this one, Mon–Sat it defaults to last week
  reviewWeek = reviewWeek || (D.dow(t) === 6 ? D.weekStart(t) : D.addDays(D.weekStart(t), -7));
  const ws = reviewWeek;
  const r = store.get(`review:${ws}`, { rating: 0, wins: '', hard: '', learned: '', grateful: '', next: '' });
  const n = weekNumbers(ws);
  const q = (f, label, ph) => `<label class="f"><span>${label}</span><textarea data-f="${f}" rows="3" placeholder="${ph}">${esc(r[f])}</textarea></label>`;
  body.innerHTML = `<section class="card wash">
      <div class="week-nav">
        <button class="icon-btn" data-act="rw" data-n="-7" aria-label="Previous week">${icons.left}</button>
        <div class="center"><b>${D.weekLabel(ws)}</b><div class="small muted">weekly review</div></div>
        <button class="icon-btn" data-act="rw" data-n="7" aria-label="Next week" ${ws >= D.weekStart(t) ? 'disabled' : ''}>${icons.right}</button>
      </div>
      <div class="stats-grid" style="margin-top:12px">
        <div><b>${n.ticks}</b><span>habit ticks${n.possible ? ` (${Math.round(n.ticks / n.possible * 100)}%)` : ''}</span></div>
        <div><b>${n.fit}</b><span>workouts</span></div>
        <div><b>${n.food}</b><span>of your 30 foods</span></div>
        <div><b>${n.reading ? M.fmtMins(n.reading) : '0'}</b><span>reading</span></div>
        <div><b>${n.nospend}</b><span>no-spend days</span></div>
        <div><b>${n.wins}</b><span>wins added</span></div>
      </div>
    </section>
    <section class="card">
      <span class="field-label">How did the week feel?</span>
      <div class="stars" id="rate">${[1, 2, 3, 4, 5].map(i => `<button class="star-btn ${r.rating >= i ? 'on' : ''}" data-n="${i}" aria-label="${i} of 5">✦</button>`).join('')}</div>
      <div class="form" style="margin-top:12px">
        ${q('wins', 'What went well?', 'Big or small, it all counts')}
        ${q('hard', 'What was hard?', 'No judgement, just noticing')}
        ${q('learned', 'What did I learn?', '')}
        ${q('grateful', 'I’m grateful for…', '')}
        ${q('next', 'One focus for next week', 'Keep it to one thing')}
      </div>
      <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn small soft" data-act="to-planner">Set as next week’s goal</button></div>
    </section>`;
  const S = fn => store.update(`review:${ws}`, fn, r);
  h.rw = el => { reviewWeek = D.addDays(ws, +el.dataset.n); rerender(); };
  h['to-planner'] = () => {
    const v = body.querySelector('[data-f="next"]').value.trim(); if (!v) { toast('Write your focus first'); return; }
    S(x => { x.next = v; });
    const nws = D.addDays(ws, 7);
    store.update(`planner:${nws}`, w => { w.goal = v; }, { goal: '', cells: {} });
    toast(`Goal set for ${D.weekLabel(nws)} ✦`);
  };
  body.querySelector('#rate').onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; const v = +b.dataset.n === r.rating ? 0 : +b.dataset.n; S(x => { x.rating = v; }); rerender(); };
  body.onchange = e => { if (e.target.dataset.f) S(x => { x[e.target.dataset.f] = e.target.value.trim(); }); };
}

// ---------------- Sunday reset ----------------
function reset(body, h, rerender) {
  const t = D.today();
  const ws = D.weekStart(t);
  const list = resetList();
  const done = resetDone(ws);
  const n = list.filter(x => done[x.id]).length;
  const editing = resetEditing;
  body.innerHTML = `<section class="card wash stardust">
      <div class="row between"><div><h2>Sunday reset</h2><div class="small muted">${D.dow(t) === 6 ? 'It’s Sunday ✦ set yourself up for the week' : 'Ticks clear every Monday'}</div></div><div class="big-stat" style="font-size:34px">${n}<span style="font-size:18px">/${list.length}</span></div></div>
      <div class="bar" style="margin-top:10px"><i style="width:${list.length ? n / list.length * 100 : 0}%"></i></div>
      <p class="small muted" style="margin-top:8px">Low energy? Pick three. A partial reset still makes Monday kinder.</p>
    </section>
    <section class="card">
      ${list.map(x => `<div class="item ${done[x.id] ? 'done' : ''}">${tick(!!done[x.id], `data-act="tick" data-id="${x.id}" aria-label="${esc(x.text)}"`, 'sm')}<div class="grow"><b>${esc(x.text)}</b></div>${editing ? `<button class="icon-btn" data-act="rm" data-id="${x.id}" aria-label="Remove">${icons.trash}</button>` : ''}</div>`).join('')}
      ${editing ? `<div class="editor-row"><input type="text" id="new-reset" placeholder="Add a reset task"><button class="btn small" data-act="add">${icons.plus}</button></div>` : ''}
      <div class="row" style="justify-content:flex-end;margin-top:6px"><button class="link-btn" data-act="edit">${editing ? 'done' : 'edit list'}</button></div>
    </section>`;
  Object.assign(h, {
    tick(el) {
      let on; store.update(`reset:${ws}`, m => { on = !m[el.dataset.id]; if (on) m[el.dataset.id] = true; else delete m[el.dataset.id]; }, {});
      rerender();
      if (on) { sparkle(document.querySelector(`[data-act="tick"][data-id="${el.dataset.id}"]`)); if (resetList().every(x => resetDone(ws)[x.id])) toast('Full reset ✦✦ your week is ready', 3500); }
    },
    edit() { resetEditing = !editing; rerender(); },
    add() { const v = document.getElementById('new-reset').value.trim(); if (!v) return; store.set('reset:list', [...list, { id: uid(), text: v }]); rerender(); document.getElementById('new-reset')?.focus(); },
    rm(el) { store.set('reset:list', list.filter(x => x.id !== el.dataset.id)); rerender(); },
  });
  body.onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'new-reset') { e.preventDefault(); h.add(); } };
}

// ---------------- Brain dump ----------------
function dump(body, h, rerender) {
  const list = store.get('braindump', []);
  const open = list.filter(x => !x.done), done = list.filter(x => x.done);
  body.innerHTML = `<section class="card wash">
      <p class="small">Get it out of your head. One thought per line, no sorting needed. Sort later, or never.</p>
      <textarea id="dump" rows="4" placeholder="Book the dentist&#10;Idea: weekend in the Drakensberg&#10;Reply to that email…" style="margin-top:8px"></textarea>
      <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn small" data-act="dump">Empty my head ✦</button></div>
    </section>
    <section class="card">
      <div class="card-head"><h2 style="font-size:20px">On my mind</h2><span class="small muted">${open.length}</span></div>
      ${open.map(x => `<div class="item">${tick(false, `data-act="done" data-id="${x.id}" aria-label="Done"`, 'sm')}<div class="grow"><b>${esc(x.text)}</b><small>${D.shortDate(x.date)}</small></div>
        <button class="btn small ghost" data-act="to-week" data-id="${x.id}" style="padding:5px 10px" title="Add to this week’s to-do list">to-do</button>
        <button class="icon-btn" data-act="rm" data-id="${x.id}" aria-label="Delete">${icons.trash}</button></div>`).join('') || '<div class="empty-state">Clear head ✦</div>'}
    </section>
    ${done.length ? `<section class="card"><div class="card-head"><h2 style="font-size:20px">Done</h2><button class="link-btn" data-act="clear-done">clear</button></div>
      ${done.slice(-15).reverse().map(x => `<div class="item done">${tick(true, `data-act="done" data-id="${x.id}" aria-label="Undo"`, 'sm')}<div class="grow"><b>${esc(x.text)}</b></div></div>`).join('')}</section>` : ''}`;
  const S = fn => store.update('braindump', fn, []);
  Object.assign(h, {
    dump() {
      const lines = body.querySelector('#dump').value.split('\n').map(s => s.trim()).filter(Boolean);
      if (!lines.length) return;
      S(l => [...l, ...lines.map(text => ({ id: uid(), text, date: D.today(), done: false }))]);
      rerender(); toast(`${lines.length} thing${lines.length > 1 ? 's' : ''} out of your head ✦`);
    },
    done(el) { let on; S(l => l.map(x => (x.id === el.dataset.id ? { ...x, done: (on = !x.done) } : x))); rerender(); if (on) toast('Done ✦'); },
    rm(el) { S(l => l.filter(x => x.id !== el.dataset.id)); rerender(); },
    'clear-done'() { S(l => l.filter(x => !x.done)); rerender(); },
    'to-week'(el) {
      const item = list.find(x => x.id === el.dataset.id);
      const ws = D.weekStart(D.today());
      store.update(`manifest:${ws}`, m => { m.todos = m.todos || []; m.todos.push({ id: uid(), text: item.text, done: false }); }, { want: '', see: '', have: '', feel: '', beliefs: [], affirmation: '', todos: [], actions: [], prayer: '' });
      S(l => l.filter(x => x.id !== item.id));
      rerender(); toast('Added to this week’s to-do list (Manifestation page)');
    },
  });
}
