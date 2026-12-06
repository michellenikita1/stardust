import * as D from '../dates.js';
import * as M from '../model.js';
import { icons, ring } from '../icons.js';
import { esc, tick, sparkle, toast, delegate, head, uid } from '../ui.js';

const FREQS = [
  ['daily', 'Daily', 'resets every morning'],
  ['weekly', 'Weekly', 'resets every Monday'],
  ['monthly', 'Monthly', 'resets on the 1st'],
  ['yearly', 'Yearly', 'resets on 1 January'],
];
let tab = 'daily';
let editing = false;

export default function render(root) {
  const d = D.today();
  const lists = M.getCleaning();
  const items = lists[tab] || [];
  const doneN = items.filter(t => M.cleanDone(tab, t.id, d)).length;
  const sub = FREQS.find(f => f[0] === tab)[2];

  root.innerHTML = `<div class="page">
    ${head('home', 'Cleaning Checklist')}
    <div class="tabs" role="tablist">${FREQS.map(([k, label]) => {
      const l = lists[k] || []; const n = l.filter(t => M.cleanDone(k, t.id, d)).length;
      return `<button role="tab" aria-selected="${k === tab}" data-act="tab" data-id="${k}">${label} <span class="faint">${n}/${l.length}</span></button>`;
    }).join('')}</div>
    <section class="card sage">
      <div class="card-head">
        <div class="card-title">${ring(items.length ? doneN / items.length : 0, `${doneN}/${items.length}`)}<div><h2>${FREQS.find(f => f[0] === tab)[1]}</h2><div class="small muted">${sub}</div></div></div>
        <button class="btn small ${editing ? '' : 'ghost'}" data-act="edit">${editing ? 'Done' : `${icons.edit} Edit`}</button>
      </div>
      ${editing ? editor(items) : items.map(t => {
        const on = M.cleanDone(tab, t.id, d);
        const last = M.lastCleaned(t.id);
        const info = tab === 'weekly' && t.day != null ? `suggested: ${D.DOW_LONG[t.day]}` : '';
        const lastTxt = last && !on && tab !== 'daily' ? `last done ${D.shortDate(last.slice(0, 10))}` : '';
        return `<div class="item ${on ? 'done' : ''}">${tick(on, `data-act="tick" data-id="${t.id}" aria-label="${esc(t.name)}"`)}
          <div class="grow"><b>${esc(t.name)}</b>${info || lastTxt ? `<small>${[info, lastTxt].filter(Boolean).join(' · ')}</small>` : ''}</div>
          ${t.essential && tab === 'daily' ? '<span class="pill sage">essential</span>' : ''}</div>`;
      }).join('') || '<div class="empty-state">Nothing here yet. Tap Edit to add tasks.</div>'}
    </section>
    <p class="small muted center">Ticks clear themselves on schedule, so every new day, week, month or year starts fresh. ${tab === 'daily' ? 'On Low days, Today only shows the essentials.' : ''}</p>
  </div>`;

  delegate(root, {
    tab(el) { tab = el.dataset.id; editing = false; render(root); },
    edit() { editing = !editing; render(root); },
    tick(el) {
      const on = M.toggleClean(tab, el.dataset.id, d);
      render(root);
      if (on) {
        sparkle(root.querySelector(`[data-act="tick"][data-id="${el.dataset.id}"]`));
        const l = M.getCleaning()[tab];
        if (l.every(t => M.cleanDone(tab, t.id, d))) toast(`All ${tab} tasks done ✦ your home thanks you`, 3200);
      }
    },
    del(el) { save(l => l.filter(t => t.id !== el.dataset.id)); render(root); },
    move(el) {
      const [id, dir] = [el.dataset.id, +el.dataset.dir];
      save(l => { const i = l.findIndex(t => t.id === id), j = i + dir; if (j >= 0 && j < l.length) [l[i], l[j]] = [l[j], l[i]]; return l; });
      render(root);
    },
    ess(el) { save(l => l.map(t => (t.id === el.dataset.id ? { ...t, essential: !t.essential } : t))); render(root); },
    add() {
      const input = root.querySelector('#new-task');
      const name = input.value.trim();
      if (!name) { input.focus(); return; }
      save(l => [...l, { id: uid(), name, ...(tab === 'weekly' ? { day: 5 } : {}) }]);
      render(root);
      root.querySelector('#new-task')?.focus();
    },
  });
  root.onchange = e => {
    const id = e.target.dataset.id;
    if (e.target.dataset.field === 'name') save(l => l.map(t => (t.id === id ? { ...t, name: e.target.value.trim() || t.name } : t)));
    if (e.target.dataset.field === 'day') save(l => l.map(t => (t.id === id ? { ...t, day: e.target.value === '' ? null : +e.target.value } : t)));
  };
  root.oninput = null;
  const nt = root.querySelector('#new-task');
  if (nt) nt.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); root.querySelector('[data-act="add"]').click(); } };
}

function save(fn) {
  const lists = JSON.parse(JSON.stringify(M.getCleaning()));
  lists[tab] = fn(lists[tab] || []);
  M.saveCleaning(lists);
}

function editor(items) {
  return `${items.map((t, i) => `<div class="editor-row">
      <input type="text" value="${esc(t.name)}" data-field="name" data-id="${t.id}" aria-label="Task name">
      ${tab === 'weekly' ? `<select data-field="day" data-id="${t.id}" aria-label="Suggested day"><option value="">any day</option>${D.DOW_SHORT.map((n, k) => `<option value="${k}" ${t.day === k ? 'selected' : ''}>${n}</option>`).join('')}</select>` : ''}
      ${tab === 'daily' ? `<button class="chip" data-act="ess" data-id="${t.id}" aria-pressed="${!!t.essential}" title="Shown on Low days">ess.</button>` : ''}
      <button class="icon-btn" data-act="move" data-id="${t.id}" data-dir="-1" aria-label="Move up" ${i === 0 ? 'disabled' : ''}>${icons.up}</button>
      <button class="icon-btn" data-act="del" data-id="${t.id}" aria-label="Delete">${icons.trash}</button>
    </div>`).join('')}
    <div class="editor-row"><input type="text" id="new-task" placeholder="Add a task…"><button class="btn small" data-act="add">${icons.plus} Add</button></div>
    ${tab === 'daily' ? '<p class="small muted" style="margin-top:8px">“ess.” = essential: the short list shown on Low days.</p>' : ''}`;
}
