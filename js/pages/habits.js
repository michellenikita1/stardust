import * as D from '../dates.js';
import * as M from '../model.js';
import { icons } from '../icons.js';
import { esc, tick, sparkle, toast, cheer, delegate, head, openSheet, uid } from '../ui.js';
import { AREAS, MODES } from '../defaults.js';

let weekOf = null; // any date inside the week being viewed

export default function render(root) {
  const t = D.today();
  weekOf = weekOf || t;
  const days = D.weekDays(weekOf);
  const list = M.getHabits();
  const isThisWeek = days.includes(t);
  const total = list.length * days.filter(x => x <= t).length;
  const ticked = list.reduce((a, h) => a + days.filter(x => M.habitDone(h.id, x)).length, 0);

  root.innerHTML = `<div class="page">
    ${head('weekly', 'Habit Tracker')}
    <section class="card">
      <div class="week-nav">
        <button class="icon-btn" data-act="week" data-id="-7" aria-label="Previous week">${icons.left}</button>
        <div class="center"><b>${D.weekLabel(weekOf)}</b><div class="small muted">${isThisWeek ? 'this week' : `<button class="link-btn" data-act="this-week">back to this week</button>`}</div></div>
        <button class="icon-btn" data-act="week" data-id="7" aria-label="Next week">${icons.right}</button>
      </div>
      <div style="overflow-x:auto;margin-top:10px">
      <table class="hgrid">
        <thead><tr><th>Habit</th>${days.map((x, i) => `<th class="${x === t ? 'today' : ''}">${D.DOW_SHORT[i][0]}<br><span class="faint">${D.parse(x).getDate()}</span></th>`).join('')}</tr></thead>
        <tbody>${list.map(h => `<tr>
          <td class="name"><b>${esc(h.name)}</b>${M.chain(h.id) ? `<span class="streak">✦ ${M.chain(h.id)}-day chain</span>` : `<small>${esc(areaName(h.area))}</small>`}${h.minutes ? (() => { const m = days.reduce((s, x) => s + M.habitMinutes(h.id, x), 0); return m ? `<span class="tiny" style="display:block;color:var(--ink-soft);text-transform:none;letter-spacing:0">${M.fmtMins(m)} this week</span>` : ''; })() : ''}</td>
          ${days.map(x => `<td class="${x === t ? 'today-col' : ''}">${x > t ? `<span class="faint">·</span>` : tick(M.habitDone(h.id, x), `data-act="tick" data-id="${h.id}" data-date="${x}" aria-label="${esc(h.name)} ${x}"`, 'sm')}</td>`).join('')}
        </tr>`).join('')}</tbody>
      </table>
      </div>
      ${list.length ? `<div style="margin-top:14px"><div class="row between small"><span class="muted">${ticked} small wins this week</span><span class="muted">${total ? Math.round(ticked / total * 100) : 0}%</span></div><div class="bar" style="margin-top:6px"><i style="width:${total ? ticked / total * 100 : 0}%"></i></div></div>` : ''}
    </section>

    <div class="nudge lav"><b>Never miss twice.</b> A missed day is just a rest day. Your chain (✦) only pauses after two misses in a row, so one off day never wipes out your progress.</div>

    <section class="card">
      <div class="card-head"><h2>My habits</h2><button class="btn small" data-act="add">${icons.plus} Add habit</button></div>
      ${list.map(h => `<div class="item">
        <div class="grow"><b>${esc(h.name)}</b><small>${h.anchor ? `${esc(h.anchor)} → ` : ''}Low: ${esc(h.versions.low)} · Medium: ${esc(h.versions.med)} · High: ${esc(h.versions.high)}</small></div>
        <button class="icon-btn" data-act="edit" data-id="${h.id}" aria-label="Edit ${esc(h.name)}">${icons.edit}</button>
      </div>`).join('') || '<div class="empty-state">No habits yet.</div>'}
      <p class="small muted" style="margin-top:10px">Tip: anchor each habit to something you already do (“After I pour my coffee…”). That’s habit stacking.</p>
    </section>
  </div>`;

  delegate(root, {
    week(el) { weekOf = D.addDays(weekOf, +el.dataset.id); render(root); },
    'this-week'() { weekOf = t; render(root); },
    tick(el) {
      const on = M.toggleHabit(el.dataset.id, el.dataset.date);
      render(root);
      if (on) { sparkle(root.querySelector(`[data-act="tick"][data-id="${el.dataset.id}"][data-date="${el.dataset.date}"]`)); toast(cheer()); }
    },
    add() { editHabit(null, () => render(root)); },
    edit(el) { editHabit(el.dataset.id, () => render(root)); },
  });
}

const areaName = id => AREAS.find(a => a.id === id)?.name || '';

function editHabit(id, done) {
  const all = M.getAllHabits();
  const h = all.find(x => x.id === id) || { id: uid(), name: '', area: 'growth', anchor: '', versions: { low: '', med: '', high: '' } };
  openSheet(`
    <h2>${id ? 'Edit habit' : 'New habit'}</h2>
    <form class="form" id="habit-form">
      <label class="f"><span>Habit name</span><input type="text" name="name" required value="${esc(h.name)}" placeholder="e.g. Stretch"></label>
      <label class="f"><span>Goal area</span><select name="area">${AREAS.map(a => `<option value="${a.id}" ${a.id === h.area ? 'selected' : ''}>${a.name}</option>`).join('')}</select></label>
      <label class="f"><span>Habit stack: after / when I…</span><input type="text" name="anchor" value="${esc(h.anchor)}" placeholder="After I pour my morning water"></label>
      ${Object.entries(MODES).map(([k, m]) => `<label class="f"><span>${m.label} day version${k === 'low' ? ' (2 minutes or less)' : ''}</span><input type="text" name="${k}" required value="${esc(h.versions[k])}"></label>`).join('')}
      <label class="row small"><input type="checkbox" name="minutes" ${h.minutes ? 'checked' : ''} style="width:auto"> Log how many minutes I spend on it</label>
      <label class="row small"><input type="checkbox" name="reading" ${h.reading ? 'checked' : ''} style="width:auto"> Count those minutes as reading time (shown on my bookshelf)</label>
      <div class="row between" style="margin-top:18px">
        ${id ? `<button type="button" class="btn ghost small" data-archive>Archive</button>` : '<span></span>'}
        <div class="row"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">Save</button></div>
      </div>
    </form>`, (sheet, close) => {
    const form = sheet.querySelector('form');
    form.onsubmit = e => {
      e.preventDefault();
      const f = new FormData(form);
      const next = { ...h, name: f.get('name').trim(), area: f.get('area'), anchor: f.get('anchor').trim(), versions: { low: f.get('low').trim(), med: f.get('med').trim(), high: f.get('high').trim() }, minutes: !!f.get('minutes') || !!f.get('reading'), reading: !!f.get('reading') };
      const list = all.some(x => x.id === h.id) ? all.map(x => (x.id === h.id ? next : x)) : [...all, next];
      M.saveHabits(list);
      close(); done(); toast(id ? 'Habit saved' : 'New habit added ✦');
    };
    const arch = sheet.querySelector('[data-archive]');
    if (arch) arch.onclick = () => {
      M.saveHabits(all.map(x => (x.id === h.id ? { ...x, archived: true } : x)));
      close(); done(); toast('Habit archived. Its history is kept.');
    };
  });
}
