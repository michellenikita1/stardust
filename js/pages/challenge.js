// 30-day habit challenge (like the Goals & Habit Tracker page)
import * as store from '../store.js';
import * as D from '../dates.js';
import { icons, ring } from '../icons.js';
import { esc, tick, sparkle, toast, cheer, delegate, head, uid } from '../ui.js';

const KEY = 'challenges';
const all = () => store.get(KEY, []);
const saveOne = (id, fn) => store.update(KEY, l => l.map(c => (c.id === id ? (fn(c), c) : c)), []);

export default function render(root, id) {
  const c = id && all().find(x => x.id === id);
  if (c) return detail(root, c);
  list(root);
}

function list(root) {
  const items = all();
  const t = D.today();
  root.innerHTML = `<div class="page">
    ${head('30 days', 'Habit Challenge')}
    <section class="card wash">
      <p class="small">Pick one new habit and give it 30 days. Small every day beats big once in a while.</p>
      <button class="btn" data-act="new" style="margin-top:12px">${icons.plus} Start a new challenge</button>
    </section>
    ${items.length ? `<section class="card">${items.map(c => {
      const n = Object.values(c.ticks || {}).filter(Boolean).length;
      const day = Math.min(30, Math.max(0, D.diffDays(c.start, t) + 1));
      return `<a class="list-card" href="#/challenge/${c.id}">${ring(n / 30, `${n}`)}<div class="grow"><b>${esc(c.name || 'Untitled challenge')}</b><div class="small muted">${D.shortDate(c.start)} – ${D.shortDate(c.end)} · ${day >= 30 || t > c.end ? 'finished' : `day ${day}`}</div></div>${icons.right.replace('<svg', '<svg style="width:18px;height:18px"')}</a>`;
    }).join('')}</section>` : ''}
  </div>`;
  delegate(root, {
    new() {
      const start = D.today();
      const c = { id: uid(), name: '', start, end: D.addDays(start, 29), ticks: {}, motivation: '', learned: '', effort: 0, actions: [], review: '', growth: 0, notes: '' };
      store.update(KEY, l => [c, ...l], []);
      location.hash = `#/challenge/${c.id}`;
    },
  });
}

function detail(root, c) {
  const t = D.today();
  const n = Object.values(c.ticks || {}).filter(Boolean).length;
  const area = (label, f, ph) => `<label class="f"><span>${label}</span><textarea data-f="${f}" placeholder="${ph}">${esc(c[f] || '')}</textarea></label>`;

  root.innerHTML = `<div class="page">
    <a href="#/challenge" class="link-btn">← all challenges</a>
    ${head('30 days', c.name || 'New challenge')}
    <section class="card wash">
      <div class="form">
        <label class="f"><span>New habit</span><input type="text" data-f="name" value="${esc(c.name)}" placeholder="e.g. 10 minutes of stretching"></label>
        <div class="two">
          <label class="f"><span>Start date</span><input type="date" data-f="start" value="${c.start}"></label>
          <label class="f"><span>End date</span><input type="date" data-f="end" value="${c.end}"></label>
        </div>
      </div>
    </section>

    <section class="card">
      <div class="card-head"><h2>30 days</h2><span class="streak">${n}/30 ✦</span></div>
      <div class="days30">${Array.from({ length: 30 }, (_, i) => {
        const date = D.addDays(c.start, i);
        const on = !!c.ticks?.[i + 1];
        return `<div class="d">${tick(on, `data-act="day" data-n="${i + 1}" aria-label="Day ${i + 1}" ${date > t ? 'disabled style="opacity:.35"' : ''}`, 'sm')}<span>${i + 1}</span></div>`;
      }).join('')}</div>
      <div class="bar" style="margin-top:14px"><i style="width:${n / 30 * 100}%"></i></div>
    </section>

    <section class="card">${area('My motivation', 'motivation', 'Why does this habit matter to me?')}</section>

    <section class="card">
      <div class="card-head"><h2>Action plan</h2></div>
      ${(c.actions || []).map(a => `<div class="item ${a.done ? 'done' : ''}">${tick(!!a.done, `data-act="action" data-id="${a.id}" aria-label="Done"`, 'sm')}
        <div class="grow"><b>${esc(a.text)}</b>${a.due ? `<small>due ${D.shortDate(a.due)}${!a.done && a.due < t ? ' · whenever you can' : ''}</small>` : ''}</div>
        <button class="icon-btn" data-act="del-action" data-id="${a.id}" aria-label="Delete">${icons.trash}</button></div>`).join('')}
      <div class="editor-row"><input type="text" id="act-text" placeholder="Next step…" class="grow"><input type="date" id="act-due" style="width:auto" aria-label="Due date"><button class="btn small" data-act="add-action">${icons.plus}</button></div>
    </section>

    <section class="card">
      ${area('What I learned', 'learned', 'What surprised me? What worked?')}
      <div style="margin-top:14px"><span class="field-label">Rate my effort</span>
        <div class="dots">${[1, 2, 3, 4, 5].map(i => `<button class="dot-btn ${c.effort >= i ? 'on' : ''}" data-act="effort" data-n="${i}" aria-label="Effort ${i}">${i}</button>`).join('')}</div></div>
    </section>

    <section class="card rose">
      ${area('Review', 'review', 'Looking back on the 30 days…')}
      <div style="margin-top:14px"><span class="field-label">Rate my growth</span>
        <div class="stars">${[1, 2, 3, 4, 5].map(i => `<button class="star-btn ${c.growth >= i ? 'on' : ''}" data-act="growth" data-n="${i}" aria-label="Growth ${i} of 5">✦</button>`).join('')}</div></div>
      <div style="margin-top:14px">${area('Notes', 'notes', 'Anything else…')}</div>
    </section>

    <div class="row" style="justify-content:space-between"><button class="link-btn" data-act="delete" style="color:var(--ink-soft)">delete this challenge</button></div>
  </div>`;

  const rerender = () => detail(root, all().find(x => x.id === c.id));
  delegate(root, {
    day(el) {
      let on; saveOne(c.id, x => { x.ticks = x.ticks || {}; on = x.ticks[el.dataset.n] = !x.ticks[el.dataset.n]; });
      rerender();
      if (on) {
        sparkle(root.querySelector(`[data-act="day"][data-n="${el.dataset.n}"]`));
        const total = Object.values(all().find(x => x.id === c.id).ticks).filter(Boolean).length;
        toast(total === 30 ? '30 out of 30 ✦ this habit is yours now' : total % 10 === 0 ? `${total} days ✦ look at you go` : cheer());
      }
    },
    effort(el) { saveOne(c.id, x => { x.effort = x.effort === +el.dataset.n ? 0 : +el.dataset.n; }); rerender(); },
    growth(el) { saveOne(c.id, x => { x.growth = x.growth === +el.dataset.n ? 0 : +el.dataset.n; }); rerender(); },
    'add-action'() {
      const text = root.querySelector('#act-text').value.trim(); if (!text) return;
      const due = root.querySelector('#act-due').value;
      saveOne(c.id, x => { x.actions = [...(x.actions || []), { id: uid(), text, due, done: false }]; });
      rerender();
    },
    action(el) {
      let on; saveOne(c.id, x => { const a = x.actions.find(y => y.id === el.dataset.id); on = a.done = !a.done; });
      rerender(); if (on) sparkle(root.querySelector(`[data-act="action"][data-id="${el.dataset.id}"]`));
    },
    'del-action'(el) { saveOne(c.id, x => { x.actions = x.actions.filter(y => y.id !== el.dataset.id); }); rerender(); },
    delete() {
      if (!confirm('Delete this challenge and all its notes? This can’t be undone.')) return;
      store.set(KEY, all().filter(x => x.id !== c.id)); location.hash = '#/challenge';
    },
  });
  let typing;
  root.oninput = e => {
    const f = e.target.dataset.f; if (!f || e.target.type === 'date') return;
    clearTimeout(typing);
    const v = e.target.value;
    typing = setTimeout(() => saveOne(c.id, x => { x[f] = v; }), 400);
  };
  root.onchange = e => {
    const f = e.target.dataset.f;
    if (f === 'start' && e.target.value) { saveOne(c.id, x => { x.start = e.target.value; x.end = D.addDays(x.start, 29); }); rerender(); }
    if (f === 'end' && e.target.value) saveOne(c.id, x => { x.end = e.target.value; });
    if (f === 'name') saveOne(c.id, x => { x.name = e.target.value.trim(); });
  };
}
