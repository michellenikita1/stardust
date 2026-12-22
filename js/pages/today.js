import * as store from '../store.js';
import * as D from '../dates.js';
import * as M from '../model.js';
import { icons, moonPhase, ring } from '../icons.js';
import { esc, tick, sparkle, toast, cheer, delegate, head, chime, uid } from '../ui.js';
import { MODES, MOODS, CYCLE, AFFIRMATIONS, TAROT, REVERSED_HINT, OUT_DOOR, FIT_TARGET } from '../defaults.js';
import * as T from '../tarot.js';
import { weekStats, logSheet } from './fitness.js';
import { aiThisWeek } from './trackers.js';
import * as F from '../food-model.js';
import { MEALS } from '../food-data.js';
import { getWeek, weekGoal, SLOTS } from './planner.js';
import { getManifest } from './manifest.js';
import { resetList, resetDone } from './heart.js';
import { getHard, addHard, toggleHard, hardDoneOn } from '../hard.js';
import { toolOfWeek, toolStatus, markTried, skipTool } from '../ai-tools.js';

// Meditation timer lives outside render so it keeps running when the page re-draws
const timer = { running: false, end: 0, left: 0, total: 0, handle: null };
let showAllCleaning = false;
let adjusting = false;
let showCycleForm = false;

export default function render(root) {
  const d = D.today();
  const day = M.getDay(d);
  const mode = M.getMode(d);
  const wins = M.winsToday(d);
  const boxes = boxesHtml(d, day, mode);

  root.innerHTML = `<div class="page two-col">
    ${head(D.DOW_LONG[D.dow(d)], D.niceDate(d))}
    <nav class="span day-links" aria-label="Daily rhythm">
      <a href="#/planner">${icons.timeline}Planner</a><a href="#/habits">${icons.habits}Habits</a><a href="#/home">${icons.broom}Cleaning</a><a href="#/tarot">${icons.world}Tarot journal</a><a href="#/settings/reminders">${icons.moon}Reminders</a><a href="#/settings">${icons.gear}Settings</a>
    </nav>
    ${boxes.bar}
    <section class="span stack">
      ${modeSwitch(mode)}
      <p class="small muted center">${MODES[mode].note}</p>
    </section>
    ${affirmation(d, day)}
    <div class="span wins"><span class="count">${wins}</span><div class="grow"><b>small win${wins === 1 ? '' : 's'} today</b><div class="small muted">${wins ? 'Every tick is a vote for who you’re becoming.' : 'Tap anything below to start the glow.'}</div></div><span class="script" style="font-size:30px;color:var(--violet)">✦</span></div>
    ${boxes.rest}
  </div>`;

  delegate(root, { ...handlers(root, d), ...weekendHandlers(root, d), ...boxHandlers(root) });
  root.onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'wk-new') { e.preventDefault(); root.querySelector('[data-act="wk-add"]').click(); } if (e.key === 'Enter' && e.target.id === 'hard-new') { e.preventDefault(); root.querySelector('[data-act="hard-add"]').click(); } };
  root.oninput = e => onInput(e, d);
  root.onchange = e => onChange(e, d, root);
  paintTimer(root);
}

// ---------------- my boxes: which cards show on Today, and in what order ----------------
// Most important first. Tap a button at the top to show or hide that box; "arrange" changes the order.
export const BOXES = [
  ['checkin', 'Check-in'], ['routine', 'Morning routine'], ['habits', 'Habits'], ['hard', 'Hard thing I did'], ['planner', 'Planner'],
  ['weekend', 'Weekend to-do'], ['reset', 'Sunday reset'], ['evening', 'Evening'],
  ['food', 'Food'], ['fitness', 'Fitness'], ['tarot', 'Tarot'], ['cleaning', 'Cleaning'], ['ai', 'AI tool of the week'],
];
const DEFAULT_HIDDEN = ['food', 'fitness', 'tarot', 'cleaning'];
let arranging = false;
export function boxLayout() {
  const saved = store.get('today:layout', null) || {};
  const ids = BOXES.map(b => b[0]);
  const order = (saved.order || []).filter(id => ids.includes(id));
  // a box added in an update goes in its usual place, not at the bottom
  ids.forEach((id, i) => { if (!order.includes(id)) { const prev = ids.slice(0, i).reverse().find(p => order.includes(p)); order.splice(prev ? order.indexOf(prev) + 1 : 0, 0, id); } });
  return { order, hidden: saved.hidden || DEFAULT_HIDDEN };
}
const saveLayout = L => store.set('today:layout', { order: L.order, hidden: L.hidden });
const boxName = id => BOXES.find(b => b[0] === id)[1];

function boxesHtml(d, day, mode) {
  const html = {
    checkin: () => checkin(d, day), routine: () => routine(d, day, mode), habits: () => habits(d, mode),
    hard: () => hardCard(d), planner: () => plannedToday(d), weekend: () => weekendCard(d), reset: () => sundayReset(d), evening: () => evening(day, mode),
    food: () => foodCard(d), fitness: () => fitness(d), tarot: () => tarot(day), cleaning: () => cleaningToday(d, mode), ai: () => aiNudge(d),
  };
  const L = boxLayout();
  // boxes with nothing to show today (planner empty, Sunday reset on a weekday) get no button
  const built = L.order.map(id => [id, html[id]()]).filter(([, h]) => h);
  const bar = `<section class="span box-bar" aria-label="Boxes on Today">
    <div class="row between" style="margin-bottom:6px"><span class="tiny faint">tap to show or hide</span><button class="link-btn" data-act="box-arrange">${arranging ? 'done' : 'arrange'}</button></div>
    <div class="box-chips">${built.map(([id]) => `<button class="box-chip" data-act="box" data-id="${id}" aria-pressed="${!L.hidden.includes(id)}">${esc(boxName(id))}</button>`).join('')}</div>
  </section>`;
  const editor = arranging ? `<section class="card span wash" id="box-arrange">
    <div class="card-head"><h2>Arrange my Today</h2><button class="link-btn" data-act="box-default">back to the original</button></div>
    <p class="small muted">Most important at the top. Switch a box off to tuck it away; its button stays at the top for when you need it.</p>
    ${L.order.map((id, i) => `<div class="editor-row">
      <label class="switch"><input type="checkbox" data-box-on="${id}" ${L.hidden.includes(id) ? '' : 'checked'} aria-label="Show ${esc(boxName(id))}"><span></span></label>
      <span class="grow">${esc(boxName(id))}</span>
      <button class="icon-btn" data-act="box-move" data-id="${id}" data-n="-1" ${i ? '' : 'disabled'} aria-label="Move ${esc(boxName(id))} up">${icons.up}</button>
      <button class="icon-btn" data-act="box-move" data-id="${id}" data-n="1" ${i < L.order.length - 1 ? '' : 'disabled'} aria-label="Move ${esc(boxName(id))} down">${icons.down}</button>
    </div>`).join('')}
    <button class="btn small" data-act="box-arrange" style="margin-top:10px">Done</button>
  </section>` : '';
  const cards = built.filter(([id]) => !L.hidden.includes(id)).map(([id, h]) => h.replace('<section ', `<section id="box-${id}" `)).join('');
  return { bar, rest: editor + cards };
}
function boxHandlers(root) {
  return {
    box(el) {
      const L = boxLayout(), id = el.dataset.id;
      const show = L.hidden.includes(id);
      L.hidden = show ? L.hidden.filter(x => x !== id) : [...L.hidden, id];
      saveLayout(L); render(root);
      if (show) root.querySelector(`#box-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    'box-arrange'() {
      arranging = !arranging; render(root);
      if (arranging) root.querySelector('#box-arrange')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    'box-move'(el) {
      const L = boxLayout(), i = L.order.indexOf(el.dataset.id), j = i + +el.dataset.n;
      if (j < 0 || j >= L.order.length) return;
      [L.order[i], L.order[j]] = [L.order[j], L.order[i]];
      saveLayout(L); render(root);
      root.querySelector(`[data-act="box-move"][data-id="${el.dataset.id}"][data-n="${el.dataset.n}"]`)?.focus();
    },
    'ai-tried'() { const t = toolOfWeek(); if (!t) return; markTried(t); render(root); toast('Logged in your AI learning log ✦'); },
    'ai-skip'() { const t = toolOfWeek(); if (!t) return; skipTool(t); render(root); },
    'box-default'() { store.set('today:layout', null); render(root); toast('Back to the original order'); },
  };
}

// ---------------- weekend to-do list ----------------
// One list per week: jot things down Monday to Friday, tick them off on the weekend. A new list starts each Monday.
export const weekendKey = d => `weekend:${D.weekStart(d)}`;
export const weekendList = d => store.get(weekendKey(d), []);
function hardCard(d) {
  const today = hardDoneOn(d);
  const next = getHard().filter(x => !x.done).slice(0, 3);
  return `<section class="card">
    <div class="card-head"><div class="card-title"><span class="ico">${icons.mountains}</span><div><h2>A hard thing I did</h2><div class="small muted">Brave counts, even small. Each one is a win.</div></div></div><a href="#/hard" class="link-btn">all</a></div>
    ${today.map(x => `<div class="item done">${tick(true, `data-act="hard-tog" data-id="${x.id}" aria-label="Undo: ${esc(x.text)}"`, 'sm')}<div class="grow"><b>${esc(x.text)}</b><small>today ✦</small></div></div>`).join('')}
    <div class="editor-row"><input type="text" id="hard-new" placeholder="e.g. Said no to something I didn’t want to do"><button class="btn small" data-act="hard-add">I did it</button></div>
    ${next.length ? `<span class="field-label" style="margin-top:10px">Planned</span>${next.map(x => `<div class="item">${tick(false, `data-act="hard-tog" data-id="${x.id}" aria-label="Done: ${esc(x.text)}"`, 'sm')}<div class="grow"><b>${esc(x.text)}</b></div></div>`).join('')}` : ''}
  </section>`;
}
function weekendCard(d) {
  const list = weekendList(d);
  const sat = D.addDays(D.weekStart(d), 5), sun = D.addDays(D.weekStart(d), 6);
  const last = store.get(weekendKey(D.addDays(d, -7)), []).filter(x => !x.done);
  const done = list.filter(x => x.done).length;
  const isWeekend = D.dow(d) >= 5;
  return `<section class="card ${isWeekend ? 'wash stardust' : 'rose'}">
    <div class="card-head"><div class="card-title"><span class="ico">${icons.sparkle}</span><div><h2>Weekend to-do</h2><div class="small muted">Sat ${D.parse(sat).getDate()} & Sun ${D.parse(sun).getDate()} ${D.MONTHS[D.parse(sun).getMonth()].slice(0, 3)}</div></div></div>${list.length ? `<span class="small muted">${done}/${list.length}</span>` : ''}</div>
    ${list.map(x => `<div class="item ${x.done ? 'done' : ''}">${tick(!!x.done, `data-act="wk-tick" data-id="${x.id}" aria-label="${esc(x.text)}"`, 'sm')}<div class="grow"><b style="${x.done ? 'text-decoration:line-through' : ''}">${esc(x.text)}</b></div><button class="icon-btn" data-act="wk-del" data-id="${x.id}" aria-label="Remove ${esc(x.text)}">${icons.trash}</button></div>`).join('')}
    <div class="editor-row"><input type="text" id="wk-new" placeholder="${isWeekend ? 'Add something for today…' : 'Pop it here for the weekend…'}"><button class="btn small" data-act="wk-add">${icons.plus}</button></div>
    ${!list.length && last.length ? `<button class="link-btn" data-act="wk-carry">Bring over ${last.length} unfinished from last weekend</button>` : ''}
    ${!list.length && !last.length ? `<p class="small muted">${isWeekend ? 'Nothing planned. That’s allowed ✦' : 'Brain dump anything for the weekend. It’ll be here on Saturday morning.'}</p>` : ''}
    ${list.length && done === list.length ? '<p class="small" style="color:var(--violet);margin-top:6px">All done ✦ enjoy the rest of your weekend</p>' : ''}
  </section>`;
}
function weekendHandlers(root, d) {
  const S = fn => store.update(weekendKey(d), fn, []);
  return {
    'hard-add'() {
      const inp = root.querySelector('#hard-new'); const v = inp.value.trim(); if (!v) { inp.focus(); return; }
      addHard(v, { done: true }); render(root); sparkle(root.querySelector('.wins .count'), 12); toast('That was brave ✦ +1 win');
    },
    'hard-tog'(el) { const on = toggleHard(el.dataset.id); render(root); if (on) toast('Done ✦ +1 win'); },
    'wk-add'() {
      const inp = root.querySelector('#wk-new'); const v = inp.value.trim(); if (!v) { inp.focus(); return; }
      S(l => [...l, { id: uid(), text: v, done: false, added: d }]);
      render(root); root.querySelector('#wk-new')?.focus();
    },
    'wk-tick'(el) {
      let on; S(l => l.map(x => (x.id === el.dataset.id ? { ...x, done: (on = !x.done) } : x)));
      render(root);
      if (on) { sparkle(root.querySelector(`[data-act="wk-tick"][data-id="${el.dataset.id}"]`)); toast(cheer()); }
    },
    'wk-del'(el) { S(l => l.filter(x => x.id !== el.dataset.id)); render(root); },
    'wk-carry'() {
      const last = store.get(weekendKey(D.addDays(d, -7)), []).filter(x => !x.done);
      S(l => [...l, ...last.map(x => ({ ...x, id: uid() }))]); render(root); toast('Brought over ✦');
    },
  };
}

// ---------------- sections ----------------
function plannedToday(d) {
  const W = getWeek(D.weekStart(d));
  const c = D.dow(d);
  const now = D.toMin(D.hhmm());
  const items = SLOTS.map(s => [s, W.cells[`${c}|${s}`]]).filter(([, v]) => v);
  if (!items.length) return '';
  // routine blocks already show below, so skip what's planned before you head out
  const later = items.filter(([s]) => D.toMin(s) >= D.toMin(M.getRoutineTimes().out) - 15);
  if (!later.length) return '';
  return `<section class="card">
    <div class="card-head"><div class="card-title"><span class="ico">${icons.timeline}</span><h2>On my planner</h2></div><a href="#/planner" class="link-btn">open</a></div>
    ${later.map(([s, v]) => `<div class="item" style="${D.toMin(s) + 30 <= now ? 'opacity:.55' : ''}"><span class="tl-time" style="min-width:52px">${s}</span><div class="grow"><b>${esc(v)}</b></div></div>`).join('')}
  </section>`;
}
function sundayReset(d) {
  if (D.dow(d) !== 6) return '';
  const ws = D.weekStart(d);
  const list = resetList(), done = resetDone(ws);
  const n = list.filter(x => done[x.id]).length;
  return `<section class="card wash">
    <div class="card-head"><div class="card-title"><span class="ico">${icons.broom}</span><h2>Sunday reset</h2></div><span class="small muted">${n}/${list.length}</span></div>
    <div class="bar"><i style="width:${list.length ? n / list.length * 100 : 0}%"></i></div>
    <p class="small muted" style="margin-top:8px">${n ? 'Lovely start ✦ every tick makes Monday kinder.' : 'Set yourself up for the week. Low energy? Pick three.'}</p>
    <div class="row wrap" style="margin-top:8px"><a class="btn small soft" href="#/heart/reset">Open my reset</a><a class="btn small ghost" href="#/heart/review">Weekly review</a></div>
  </section>`;
}
function modeSwitch(mode) {
  return `<div class="segmented" role="group" aria-label="Today's mode">${Object.entries(MODES).map(([k, m]) =>
    `<button data-act="mode" data-id="${k}" aria-pressed="${k === mode}"><b>${m.label}</b><span>${m.sub}</span></button>`).join('')}</div>`;
}

function affirmation(d, day) {
  const list = store.get('affirmations', AFFIRMATIONS);
  const seed = [...d].reduce((a, c) => a + c.charCodeAt(0), 0);
  const i = (day.affirmation ?? seed) % list.length;
  const weekly = getManifest(D.weekStart(d)).affirmation;
  const useWeekly = weekly && day.affirmation == null;
  const goal = weekGoal(d);
  return `<section class="card wash stardust affirmation span">
    <div class="tiny">${useWeekly ? 'my affirmation this week' : 'today’s affirmation'}</div>
    <blockquote>${esc(useWeekly ? weekly : list[i])}</blockquote>
    ${goal ? `<a href="#/planner" class="week-goal" style="display:block;margin-top:10px;color:inherit;text-decoration:none"><span class="tiny faint" style="display:block">this week’s goal</span>${esc(goal)}</a>` : ''}
    <div class="row" style="justify-content:center;margin-top:10px"><span class="spark">✦ ✦ ✦</span></div>
    <button class="link-btn" data-act="affirm" style="margin-top:4px">another one</button>
  </section>`;
}

function checkin(d, day) {
  const c = day.checkin || {};
  const water = c.water || 0;
  return `<section class="card">
    <div class="card-head"><div class="card-title"><span class="ico">${icons.heartbeat}</span><h2>Check-in</h2></div><span class="small faint">30 seconds</span></div>
    <div class="checkin-grid">
      <div><span class="field-label">Mood</span>
        <div class="moons">${MOODS.map(m => `<button class="moon-btn" data-act="mood" data-id="${m.id}" aria-pressed="${c.mood === m.id}">${moonPhase(m.f)}${m.label}</button>`).join('')}</div></div>
      <div><span class="field-label">Energy</span>
        <div class="stars">${[1, 2, 3, 4, 5].map(n => `<button class="star-btn ${c.energy >= n ? 'on' : ''}" data-act="energy" data-id="${n}" aria-label="Energy ${n} of 5">✦</button>`).join('')}</div></div>
      <div><span class="field-label">Cycle</span>${cycleBlock(d)}</div>
      <div><span class="field-label">Water · ${water} of 8 glasses</span>
        <div class="drops">${Array.from({ length: 8 }, (_, i) => `<button class="drop ${i < water ? 'on' : ''}" data-act="water" data-id="${i + 1}" aria-label="${i + 1} glasses">${i < water ? icons.dropOn : icons.drop}</button>`).join('')}</div></div>
    </div>
  </section>`;
}

function cycleBlock(d) {
  const info = M.cycleInfo(d);
  const form = `<div class="row wrap" style="margin-top:10px">
      <button class="btn small soft" data-act="period-today">Period started today</button>
      <span class="small muted">or on</span>
      <input type="date" data-field="period-date" max="${d}" style="width:auto;padding:6px 8px" aria-label="Period start date">
    </div>`;
  if (!info) return `<p class="small muted">Add the first day of your last period and I’ll work out your cycle day and phase each day.</p>${form}`;
  const p = CYCLE.find(x => x.id === info.phase);
  return `<div class="cycle-now">
      <div class="cycle-day"><span>day</span><b>${info.day}</b></div>
      <div class="grow"><b>${p.label} phase</b><div class="small muted">${info.late ? 'Your period may be due. Log it when it starts.' : `Next period around ${D.shortDate(info.next)} · ${info.len}-day cycle`}</div></div>
    </div>
    <div class="hint">${p.hint}${M.getMode(d) !== p.mode ? ` <button class="link-btn" data-act="mode" data-id="${p.mode}">Make today ${MODES[p.mode].label}?</button>` : ''}</div>
    ${showCycleForm || info.late || info.day >= info.len - 2 ? form : `<button class="link-btn" data-act="cycle-form">log a new period</button> <a class="link-btn" href="#/settings">cycle settings</a>`}`;
}

function routine(d, day, mode) {
  const done = day.routine || {};
  const R = M.getRoutine(d);
  const n = R.blocks.filter(b => done[b.id]).length + (done.out ? 1 : 0);
  const spare = D.toMin(R.target) - R.endMin;
  return `<section class="card">
    <div class="card-head"><div class="card-title"><span class="ico">${icons.timeline}</span><h2>Morning</h2></div><span class="small muted">${n}/${R.blocks.length + 1}</span></div>
    <div class="segmented" style="grid-template-columns:1fr 1fr;margin-bottom:12px" role="group" aria-label="Routine">
      <button data-act="rtype" data-id="nowash" aria-pressed="${R.type === 'nowash'}"><b style="font-size:16px">No hair wash</b><span>20-min shower</span></button>
      <button data-act="rtype" data-id="wash" aria-pressed="${R.type === 'wash'}"><b style="font-size:16px">Hair wash day</b><span>1 hour wash & dry</span></button>
    </div>
    <div class="timeline">${R.blocks.map((b, i) => {
      const on = !!done[b.id];
      let extra = '';
      if (b.kind === 'meditation' && !adjusting) {
        const mins = b.timer?.[mode] || 10;
        const streak = streakOf(d, 'meditation');
        extra = `<div class="tl-extra timer">
          <output data-timer>${fmt(timer.running || timer.left ? timer.left : mins * 60)}</output>
          ${timer.running ? `<button class="btn small ghost" data-act="timer-pause">${icons.pause} Pause</button>`
            : `<button class="btn small soft" data-act="timer-start" data-id="${mins}">${icons.play} ${timer.left ? 'Resume' : 'Start'}</button>`}
          ${timer.left && !timer.running ? `<button class="link-btn" data-act="timer-reset">reset</button>` : ''}
          ${streak ? `<span class="streak">✦ ${streak}-day chain</span>` : ''}
        </div>`;
      }
      if (b.kind === 'tarot' && day.tarot?.card && !adjusting) {
        extra = `<div class="small muted tl-extra">Pulled: ${esc(T.card(day.tarot.card)?.name)}${day.tarot.reversed ? ' (reversed)' : ''}</div>`;
      }
      if (adjusting) extra = `<div class="adj">
          <button class="icon-btn" data-act="adj-min" data-id="${b.id}" data-n="-5" aria-label="5 minutes less">−</button>
          <span class="mins">${b.minutes} min</span>
          <button class="icon-btn" data-act="adj-min" data-id="${b.id}" data-n="5" aria-label="5 minutes more">+</button>
          <button class="icon-btn" data-act="adj-move" data-id="${b.id}" data-n="-1" aria-label="Move earlier" ${i === 0 ? 'disabled' : ''}>${icons.up}</button>
          <button class="icon-btn" data-act="adj-move" data-id="${b.id}" data-n="1" aria-label="Move later" ${i === R.blocks.length - 1 ? 'disabled' : ''}>${icons.down}</button>
        </div>`;
      return `<div class="tl-item ${on ? 'done' : ''}">
        <div class="tl-time">${b.time}</div>
        <div class="tl-body"><b>${esc(b.name)}</b><small>${esc(b.versions?.[mode] || '')}${adjusting ? '' : ` · ${b.minutes} min`}</small>${extra}</div>
        ${adjusting ? '<span></span>' : tick(on, `data-act="routine" data-id="${b.id}" aria-label="${esc(b.name)} done"`, 'sm')}
      </div>`;
    }).join('')}
      <div class="tl-item ${done.out ? 'done' : ''}">
        <div class="tl-time">${R.end}</div>
        <div class="tl-body"><b>Out the door</b><small>${OUT_DOOR[mode]}</small></div>
        ${adjusting ? '<span></span>' : tick(!!done.out, 'data-act="routine" data-id="out" aria-label="Out the door"', 'sm')}
      </div>
    </div>
    <div class="end-row ${spare >= 0 ? 'ok' : 'over'}">${spare >= 0 ? `✦ Out by ${R.end}: ${spare} min to spare before ${R.target}` : `Out at ${R.end}: ${-spare} min past ${R.target}. Trim a block, or enjoy the slower start.`}</div>
    <div class="row wrap" style="margin-top:10px">
      <button class="btn small ${adjusting ? '' : 'ghost'}" data-act="adjust">${adjusting ? 'Done adjusting' : `${icons.edit} Adjust today`}</button>
      ${R.adjusted ? `<button class="link-btn" data-act="adj-save">save as my usual</button><button class="link-btn" data-act="adj-reset">reset today</button>` : ''}
    </div>
    ${adjusting ? '<p class="small muted" style="margin-top:6px">Changes apply to today only. Tap “save as my usual” to keep them for every ' + (R.type === 'wash' ? 'hair-wash day' : 'no-wash day') + '.</p>' : ''}
  </section>`;
}

function habits(d, mode) {
  const list = M.getHabits();
  return `<section class="card">
    <div class="card-head"><div class="card-title"><span class="ico">${icons.sparkle}</span><h2>Habit stack</h2></div><a class="link-btn" href="#/habits">week view</a></div>
    ${list.length ? list.map(h => {
      const on = M.habitDone(h.id, d);
      const st = M.habitState(h.id, d);
      const ch = M.chain(h.id, d);
      const note = st === 'comeback' ? '<small style="color:var(--violet)">Yesterday was a rest day. Today’s the comeback: never miss twice ✦</small>'
        : st === 'fresh' && !on ? '<small class="faint">Fresh start: the 2-minute version counts.</small>' : '';
      return `<div class="item ${on ? 'done' : ''}">
        ${tick(on, `data-act="habit" data-id="${h.id}" aria-label="${esc(h.name)} done"`)}
        <div class="grow"><b>${esc(h.name)}</b><small>${esc(h.versions?.[mode] || '')}</small>${h.anchor ? `<small class="faint">↳ ${esc(lower(h.anchor))}</small>` : ''}${note}
          ${h.minutes ? `<label class="row small" style="gap:6px;margin-top:6px"><input type="number" inputmode="numeric" min="0" step="5" data-field="hmin" data-id="${h.id}" value="${M.habitMinutes(h.id, d) || ''}" placeholder="0" style="width:74px;padding:5px 8px"><span class="muted">minutes${h.reading ? ' reading' : ''}</span></label>` : ''}</div>
        ${ch ? `<span class="streak">✦ ${ch}</span>` : ''}
      </div>`;
    }).join('') : `<div class="empty-state">No habits yet. <a href="#/habits">Add your first one</a>.</div>`}
  </section>`;
}

function tarot(day) {
  const t = day.tarot || {};
  const c = T.card(t.card);
  const groups = [...new Set(TAROT.map(x => x.arcana))];
  const todays = store.get('tarot:readings', []).filter(r => r.date === D.today()).length;
  return `<section class="card">
    <div class="card-head"><div class="card-title"><span class="ico">${icons.world}</span><h2>Daily tarot</h2></div><a class="link-btn" href="#/tarot">journal</a></div>
    <div class="tarot-wrap">
      ${c ? T.face(c, t.reversed) : `<div class="tarot-card empty"><div class="frame"><span style="width:44px">${icons.moon}</span></div></div>`}
      <div class="stack">
        <select data-field="tarot-card" aria-label="Card">
          <option value="">Choose your card…</option>
          ${groups.map(g => `<optgroup label="${g}">${TAROT.filter(x => x.arcana === g).map(x => `<option value="${x.id}" ${x.id === t.card ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}
        </select>
        <div class="row wrap">
          <button class="chip" data-act="tarot-rev" aria-pressed="${!!t.reversed}">Reversed</button>
          <button class="link-btn" data-act="tarot-draw">✦ draw one for me</button>
        </div>
      </div>
    </div>
    ${c ? `<div class="meaning"><b>${esc(c.name)}${t.reversed ? ' · reversed' : ''}</b>${esc(c.keywords)}${c.element ? `<div class="small muted">${esc(c.element)}</div>` : ''}${t.reversed ? `<div class="small muted" style="margin-top:4px">${REVERSED_HINT}</div>` : ''}</div>
    <label class="f" style="margin-top:12px"><span>What does this card mean for my day?</span><textarea data-field="tarot-note" placeholder="A few words is plenty…">${esc(t.note || '')}</textarea></label>` : ''}
    <div class="row between" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--hair)">
      <div class="small"><b>Have a question?</b><div class="muted">Pull a 3-card spread${todays ? ` · ${todays} today` : ''}</div></div>
      <button class="btn small soft" data-act="ask">✦ Ask the cards</button>
    </div>
  </section>`;
}

function fitness(d) {
  const s = weekStats(d);
  return `<section class="card stone">
    <div class="card-head"><div class="card-title"><span class="ico">${icons.dice}</span><h2>Fitness</h2></div><a class="link-btn" href="#/fitness">this week</a></div>
    <div class="row">
      ${ring(s.total / FIT_TARGET.total, `${s.total}/${FIT_TARGET.total}`)}
      <div class="grow small"><b>${s.total >= FIT_TARGET.total ? 'Week complete ✦' : `${FIT_TARGET.total - s.total} session${FIT_TARGET.total - s.total === 1 ? '' : 's'} to go`}</b>
        <div class="muted">Weekdays ${s.weekday}/${FIT_TARGET.weekday} · Weekend ${s.weekend}/${FIT_TARGET.weekend} · Core ${s.core}/${FIT_TARGET.core}</div>
        ${s.todayCount ? `<div style="color:var(--violet)">✦ Logged today</div>` : ''}</div>
      <button class="btn small" data-act="log-fit">${icons.plus} Log</button>
    </div>
  </section>`;
}

function foodCard(d) {
  const ws = D.weekStart(d);
  const n = F.plantScore(ws);
  const day = F.dayCode(d);
  const rw = F.rotationWeek(d);
  const eaten = F.mealsEaten(ws);
  const meals = day ? MEALS.map(([slot, label]) => ({ slot, label, name: F.slotLabel(rw, day, slot) })).filter(m => m.name) : [];
  return `<section class="card sage">
    <div class="card-head"><div class="card-title"><span class="ico">${icons.egg}</span><h2>Food today</h2></div><a class="link-btn" href="#/food/plan">meal plan</a></div>
    <a href="#/food/30" class="row" style="text-decoration:none;color:inherit;margin-bottom:6px">${ring(Math.min(1, n / 30), F.fmtScore(n))}<div class="grow small"><b>${F.fmtScore(n)} of 30 this week</b><div class="muted">${n >= 30 ? 'Thirty reached ✦' : 'different whole and fermented foods, resets Monday'}</div></div></a>
    ${meals.map(m => { const on = !!eaten[`${day}-${m.slot}`]; return `<div class="item ${on ? 'done' : ''}">${tick(on, `data-act="eat" data-slot="${m.slot}" aria-label="Ate ${m.label}"`, 'sm')}<div class="grow"><small class="tiny faint">${m.label}</small><b>${esc(m.name)}</b></div></div>`; }).join('')}
    ${!day ? '<p class="small muted">Weekend: no plan, just enjoy. Tick new foods on the 30 a week tab.</p>' : !meals.length ? '<p class="small muted">Nothing planned for today. <a href="#/food/plan">Plan it</a></p>' : ''}
  </section>`;
}

function cleaningToday(d, mode) {
  const lists = M.getCleaning();
  let daily = lists.daily;
  const lowTrim = mode === 'low' && !showAllCleaning && daily.some(t => t.essential);
  if (lowTrim) daily = daily.filter(t => t.essential);
  const weekly = lists.weekly.filter(t => t.day === D.dow(d));
  const openWeek = lists.weekly.filter(t => t.day !== D.dow(d) && !M.cleanDone('weekly', t.id, d)).length;
  const openMonth = lists.monthly.filter(t => !M.cleanDone('monthly', t.id, d)).length;
  const row = (freq, t) => {
    const on = M.cleanDone(freq, t.id, d);
    return `<div class="item ${on ? 'done' : ''}">${tick(on, `data-act="clean" data-freq="${freq}" data-id="${t.id}" aria-label="${esc(t.name)} done"`, 'sm')}<div class="grow"><b>${esc(t.name)}</b>${freq === 'weekly' ? '<small>this week’s task for today</small>' : ''}</div></div>`;
  };
  return `<section class="card sage">
    <div class="card-head"><div class="card-title"><span class="ico">${icons.broom}</span><h2>Home today</h2></div><a class="link-btn" href="#/home">full checklist</a></div>
    ${daily.map(t => row('daily', t)).join('')}
    ${weekly.map(t => row('weekly', t)).join('')}
    ${lowTrim ? `<button class="link-btn" data-act="clean-all">Low day: just the essentials. Show all ${lists.daily.length}?</button>` : ''}
    <p class="small muted" style="margin-top:8px">${openWeek ? `${openWeek} more weekly task${openWeek > 1 ? 's' : ''} open, whenever suits.` : 'Weekly tasks all done ✦'} ${openMonth ? `${openMonth} monthly task${openMonth > 1 ? 's' : ''} this month.` : ''}</p>
  </section>`;
}

function aiNudge(d) {
  const t = toolOfWeek(d);
  const status = t ? toolStatus(t.id) : '';
  const logged = aiThisWeek(d);
  return `<section class="card wash">
    <div class="card-head"><div class="card-title"><span class="ico">${icons.sparkle}</span><div><h2>AI tool of the week</h2><div class="small muted">marketing · 15 minutes</div></div></div>${status === 'tried' ? '<span class="pill sage">tried ✦</span>' : ''}</div>
    ${t ? `<p style="margin-top:2px"><b>${esc(t.name)}</b>: ${esc(t.what)}</p>
    <p class="small" style="margin-top:6px"><b>Try this:</b> ${esc(t.task)}</p>
    <div class="row wrap" style="margin-top:10px">
      <a class="btn small soft" href="${esc(t.url)}" target="_blank" rel="noopener" style="text-decoration:none">Open ${esc(t.name.split(' ')[0])}</a>
      ${status === 'tried' ? '' : `<button class="btn small" data-act="ai-tried">I tried it</button><button class="link-btn" data-act="ai-skip">show me another</button>`}
    </div>` : ''}
    ${logged ? '' : `<p class="note" style="margin-top:10px">Learned something else with AI this week? <a href="#/trackers/ai">Add it to your log</a>.</p>`}
  </section>`;
}

function evening(day, mode) {
  const mins = { low: 2, med: 5, high: 10 }[mode];
  return `<section class="card wash">
    <div class="card-head"><div class="card-title"><span class="ico">${icons.moon}</span><h2>Evening</h2></div></div>
    <div class="item ${day.evening ? 'done' : ''}">${tick(!!day.evening, 'data-act="evening" aria-label="Evening meditation done"')}
      <div class="grow"><b>Evening meditation</b><small>${mins} minutes to land softly</small></div></div>
  </section>`;
}

// ---------------- helpers ----------------
const lower = s => s ? s[0].toLowerCase() + s.slice(1) : s;
const fmt = sec => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
function streakOf(d, id) {
  let n = 0, x = M.getDay(d).routine?.[id] ? d : D.addDays(d, -1), miss = 0;
  for (let i = 0; i < 400; i++) {
    if (M.getDay(x).routine?.[id]) { n++; miss = 0; } else if (++miss >= 2) break;
    x = D.addDays(x, -1);
  }
  return n;
}
function paintTimer(root) {
  clearInterval(timer.handle);
  if (!timer.running) return;
  timer.handle = setInterval(() => {
    timer.left = Math.max(0, Math.round((timer.end - Date.now()) / 1000));
    const out = document.querySelector('[data-timer]');
    if (out) out.textContent = fmt(timer.left);
    if (timer.left <= 0) {
      clearInterval(timer.handle);
      timer.running = false; timer.left = 0;
      chime();
      M.updateDay(D.today(), day => { day.routine = day.routine || {}; day.routine.meditation = true; day.meditationMinutes = Math.round(timer.total / 60); });
      toast('Meditation complete ✦ beautifully done');
      if (location.hash.startsWith('#/today') || !location.hash) { render(root); sparkle(document.querySelector('[data-id="meditation"]'), 14); }
    }
  }, 500);
}

function rerenderSpark(root, selector) {
  render(root);
  const el = root.querySelector(selector);
  if (el) sparkle(el);
}

/** Save today's routine tweaks (order / minutes) for the current routine type */
function adjust(d, fn) {
  const R = M.getRoutine(d);
  M.updateDay(d, day => {
    day.routineAdj = day.routineAdj || {};
    const a = day.routineAdj[R.type] || {};
    a.order = a.order || R.blocks.map(b => b.id);
    a.minutes = a.minutes || {};
    fn(a, R);
    day.routineAdj[R.type] = a;
  });
}

function handlers(root, d) {
  return {
    mode(el) { M.updateDay(d, day => { day.mode = el.dataset.id; }); store.update('settings', s => { s.defaultMode = el.dataset.id; }, {}); render(root); },
    affirm() { const list = store.get('affirmations', AFFIRMATIONS); M.updateDay(d, day => { day.affirmation = Math.floor(Math.random() * list.length); }); render(root); },
    mood(el) { M.updateDay(d, day => { day.checkin = { ...day.checkin, mood: +el.dataset.id }; }); render(root); },
    energy(el) { M.updateDay(d, day => { day.checkin = { ...day.checkin, energy: +el.dataset.id }; }); render(root); },
    'period-today'() { addPeriod(d); showCycleForm = false; render(root); toast('Logged ✦ be extra gentle with yourself'); },
    'cycle-form'() { showCycleForm = true; render(root); },
    water(el) {
      const n = +el.dataset.id;
      let now;
      M.updateDay(d, day => { const cur = day.checkin?.water || 0; now = cur === n ? n - 1 : n; day.checkin = { ...day.checkin, water: now }; });
      render(root);
      if (now === 8) { sparkle(root.querySelector('.drops'), 14); toast('8 glasses ✦ hydrated and glowing'); }
    },
    rtype(el) {
      M.updateDay(d, day => { day.routineType = el.dataset.id; });
      store.update('settings', s => { s.routineType = el.dataset.id; }, {});
      render(root);
    },
    adjust() { adjusting = !adjusting; render(root); },
    'adj-min'(el) {
      adjust(d, (a, R) => { const b = R.blocks.find(x => x.id === el.dataset.id); a.minutes[b.id] = Math.max(5, Math.min(180, b.minutes + +el.dataset.n)); });
      render(root);
    },
    'adj-move'(el) {
      adjust(d, a => { const i = a.order.indexOf(el.dataset.id), j = i + +el.dataset.n; if (j >= 0 && j < a.order.length) [a.order[i], a.order[j]] = [a.order[j], a.order[i]]; });
      render(root);
    },
    'adj-save'() {
      const R = M.getRoutine(d);
      store.update('routines', r => { r[R.type] = R.blocks.map(({ time, ...b }) => b); }, M.getRoutines());
      M.updateDay(d, day => { if (day.routineAdj) delete day.routineAdj[R.type]; });
      adjusting = false; render(root); toast('Saved as your usual routine ✦');
    },
    'adj-reset'() { const R = M.getRoutine(d); M.updateDay(d, day => { if (day.routineAdj) delete day.routineAdj[R.type]; }); render(root); },
    routine(el) {
      const id = el.dataset.id; let on;
      M.updateDay(d, day => { day.routine = day.routine || {}; on = !day.routine[id]; if (on) day.routine[id] = true; else delete day.routine[id]; });
      if (on) { rerenderSpark(root, `[data-act="routine"][data-id="${id}"]`); allMorningDone(d); } else render(root);
    },
    habit(el) {
      const id = el.dataset.id;
      const on = M.toggleHabit(id, d);
      if (on) { rerenderSpark(root, `[data-act="habit"][data-id="${id}"]`); toast(cheer()); } else render(root);
    },
    clean(el) {
      const on = M.toggleClean(el.dataset.freq, el.dataset.id, d);
      if (on) rerenderSpark(root, `[data-act="clean"][data-id="${el.dataset.id}"]`); else render(root);
    },
    'clean-all'() { showAllCleaning = true; render(root); },
    evening() {
      let on; M.updateDay(d, day => { on = day.evening = !day.evening; });
      if (on) { rerenderSpark(root, '[data-act="evening"]'); toast('Sleep well, starlight ✦'); } else render(root);
    },
    'tarot-rev'() { M.updateDay(d, day => { day.tarot = { ...day.tarot, reversed: !day.tarot?.reversed }; }); render(root); },
    'tarot-draw'() {
      const [c] = T.draw(1);
      M.updateDay(d, day => { day.tarot = { ...day.tarot, card: c.id, reversed: c.rev }; day.routine = { ...day.routine, tarot: true }; });
      rerenderSpark(root, '.tarot-card');
    },
    ask() { T.askSheet(() => render(root)); },
    eat(el) {
      const on = F.toggleEaten(D.weekStart(d), F.dayCode(d), el.dataset.slot);
      if (on) { rerenderSpark(root, `[data-act="eat"][data-slot="${el.dataset.slot}"]`); toast(`Now ${F.plantScore(D.weekStart(d))} of your 30 ✦`); } else render(root);
    },
    'log-fit'() { logSheet(d, () => { render(root); sparkle(root.querySelector('[data-act="log-fit"]'), 12); }); },
    'timer-start'(el) {
      if (!timer.left) { timer.total = +el.dataset.id * 60; timer.left = timer.total; }
      timer.end = Date.now() + timer.left * 1000; timer.running = true;
      render(root);
    },
    'timer-pause'() { timer.running = false; clearInterval(timer.handle); render(root); },
    'timer-reset'() { timer.running = false; timer.left = 0; clearInterval(timer.handle); render(root); },
  };
}

function addPeriod(date) {
  store.update('cycle', c => { if (!c.starts.includes(date)) c.starts.push(date); c.starts.sort(); }, M.getCycle());
}

function allMorningDone(d) {
  const R = M.getRoutine(d); const done = M.getDay(d).routine || {};
  if (R.blocks.every(b => done[b.id]) && done.out) toast('Whole morning done ✦ you’re out the door like a star', 3500);
}

let typing;
function onInput(e, d) {
  if (e.target.dataset.field === 'tarot-note') {
    clearTimeout(typing);
    const v = e.target.value;
    typing = setTimeout(() => M.updateDay(d, day => { day.tarot = { ...day.tarot, note: v }; }), 500);
  }
}
function onChange(e, d, root) {
  if (e.target.dataset.boxOn) {
    const L = boxLayout(), id = e.target.dataset.boxOn;
    L.hidden = e.target.checked ? L.hidden.filter(x => x !== id) : [...L.hidden, id];
    saveLayout(L); render(root); return;
  }
  const f = e.target.dataset.field;
  if (f === 'hmin') {
    const id = e.target.dataset.id, n = Math.max(0, +e.target.value || 0);
    let ticked = false;
    M.updateDay(d, day => {
      day.habitMinutes = { ...day.habitMinutes, [id]: n };
      if (!n) delete day.habitMinutes[id];
      if (n && !day.habits?.[id]) { day.habits = { ...day.habits, [id]: true }; ticked = true; }
    });
    if (ticked) { render(root); sparkle(root.querySelector(`[data-act="habit"][data-id="${id}"]`)); }
    if (n) toast(`${M.fmtMins(n)} logged ✦`);
    return;
  }
  if (f === 'period-date' && e.target.value) {
    addPeriod(e.target.value); showCycleForm = false; render(root); toast('Period start logged ✦');
  }
  if (f === 'tarot-card') {
    M.updateDay(d, day => { day.tarot = { ...day.tarot, card: e.target.value || undefined }; if (e.target.value) day.routine = { ...day.routine, tarot: true }; });
    render(root);
    if (e.target.value) sparkle(root.querySelector('.tarot-card'));
  }
}
