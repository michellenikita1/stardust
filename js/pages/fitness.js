// Fitness: 5 sessions a week (4 weekday + 1 weekend), body-area coverage, six-pack tracker.
import * as store from '../store.js';
import * as D from '../dates.js';
import { icons, ring } from '../icons.js';
import { esc, sparkle, toast, delegate, head, uid, openSheet } from '../ui.js';
import { FIT_TYPES, WEEKEND_ACTIVITIES, FIT_DURATIONS, BODY_AREAS, FIT_TARGET } from '../defaults.js';
import { fmtMins } from '../model.js';

const wkey = d => `fit:${D.weekStart(d)}`;
export const sessions = d => store.get(wkey(d), []);
const isCore = s => s.areas.includes('Abs/Core');

export function weekStats(d) {
  const list = sessions(d);
  const weekend = list.filter(s => D.dow(s.date) >= 5).length;
  return {
    list, total: list.length, weekend, weekday: list.length - weekend,
    core: list.filter(isCore).length,
    todayCount: list.filter(s => s.date === D.today()).length,
  };
}

/** Weeks in a row hitting the core target (this week counts once it's hit) */
function coreStreak() {
  let wk = D.weekStart(D.today()), n = 0;
  if (weekStats(wk).core >= FIT_TARGET.core) n++;
  wk = D.addDays(wk, -7);
  for (let i = 0; i < 104 && weekStats(wk).core >= FIT_TARGET.core; i++) { n++; wk = D.addDays(wk, -7); }
  return n;
}

export function logSheet(date, done, existing) {
  const s = existing || { id: uid(), date, type: D.dow(date) >= 5 ? 'weekend' : 'gym', activity: '', duration: 60, areas: [] };
  const isCustom = !FIT_DURATIONS.some(x => x.id === s.duration);
  openSheet(`<h2>${existing ? 'Edit session' : 'Log a session'}</h2>
    <form class="form" id="fit-form">
      <label class="f"><span>Date</span><input type="date" name="date" value="${s.date}" max="${D.today()}"></label>
      <div><span class="field-label">Type</span><div class="chips" data-group="type">${FIT_TYPES.map(t => `<button type="button" class="chip" data-v="${t.id}" aria-pressed="${s.type === t.id}">${t.label}</button>`).join('')}</div></div>
      <div id="weekend-acts" style="${s.type === 'weekend' ? '' : 'display:none'}"><span class="field-label">Activity</span><div class="chips" data-group="activity">${WEEKEND_ACTIVITIES.map(a => `<button type="button" class="chip" data-v="${a}" aria-pressed="${s.activity === a}">${a}</button>`).join('')}</div>
        <label class="f" id="km-wrap" style="margin-top:8px;max-width:160px"><span>Distance (km, optional)</span><input type="number" name="km" min="0" max="100" step="0.5" inputmode="decimal" value="${s.km || ''}" placeholder="e.g. 10"></label></div>
      <div><span class="field-label">Duration</span><div class="chips" data-group="duration">${FIT_DURATIONS.map(x => `<button type="button" class="chip" data-v="${x.id}" aria-pressed="${s.duration === x.id}">${x.label}</button>`).join('')}<button type="button" class="chip" data-v="custom" aria-pressed="${isCustom}">Other length</button></div>
        <div class="row" id="custom-time" style="margin-top:8px;gap:8px;${isCustom ? '' : 'display:none'}">
          <label class="f" style="width:90px"><span>Hours</span><input type="number" name="hrs" min="0" max="12" value="${isCustom ? Math.floor(s.duration / 60) : 2}"></label>
          <label class="f" style="width:90px"><span>Minutes</span><input type="number" name="mins" min="0" max="59" step="5" value="${isCustom ? s.duration % 60 : 0}"></label>
        </div></div>
      <div><span class="field-label">Body areas</span><div class="chips" data-group="areas" data-multi>${BODY_AREAS.map(a => `<button type="button" class="chip" data-v="${a}" aria-pressed="${s.areas.includes(a)}">${a}</button>`).join('')}</div></div>
      <div class="row between" style="margin-top:16px">
        ${existing ? '<button type="button" class="btn ghost small" data-del>Delete</button>' : '<span></span>'}
        <div class="row"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">Save</button></div>
      </div>
    </form>`, (sheet, close) => {
    const val = { type: s.type, activity: s.activity, duration: isCustom ? 'custom' : s.duration, areas: new Set(s.areas) };
    const showCustom = on => {
      sheet.querySelector('#custom-time').style.display = on ? '' : 'none';
      sheet.querySelectorAll('[data-group="duration"] [data-v]').forEach(x => x.setAttribute('aria-pressed', on ? x.dataset.v === 'custom' : +x.dataset.v === val.duration));
    };
    sheet.querySelectorAll('[data-group]').forEach(g => {
      g.onclick = e => {
        const b = e.target.closest('[data-v]'); if (!b) return;
        const k = g.dataset.group;
        if (g.hasAttribute('data-multi')) { val.areas.has(b.dataset.v) ? val.areas.delete(b.dataset.v) : val.areas.add(b.dataset.v); b.setAttribute('aria-pressed', val.areas.has(b.dataset.v)); return; }
        val[k] = k === 'duration' && b.dataset.v !== 'custom' ? +b.dataset.v : b.dataset.v;
        g.querySelectorAll('[data-v]').forEach(x => x.setAttribute('aria-pressed', x === b));
        if (k === 'duration') showCustom(val.duration === 'custom');
        if (k === 'type') sheet.querySelector('#weekend-acts').style.display = val.type === 'weekend' ? '' : 'none';
        // a hike or "other" rarely fits 30 or 60 minutes, so open the custom time
        if (k === 'activity' && ['Hike', 'Other'].includes(val.activity)) { val.duration = 'custom'; showCustom(true); }
      };
    });
    sheet.querySelector('form').onsubmit = e => {
      e.preventDefault();
      const date = e.target.date.value || D.today();
      const duration = val.duration === 'custom' ? Math.max(5, (+e.target.hrs.value || 0) * 60 + (+e.target.mins.value || 0)) : val.duration;
      const km = val.type === 'weekend' && +e.target.km.value > 0 ? +e.target.km.value : null;
      const rec = { id: s.id, date, type: val.type, activity: val.type === 'weekend' ? val.activity : '', duration, areas: [...val.areas], ...(km ? { km } : {}) };
      if (existing) store.update(wkey(existing.date), l => l.filter(x => x.id !== s.id), []);
      store.update(wkey(date), l => [...l.filter(x => x.id !== s.id), rec].sort((a, b) => a.date.localeCompare(b.date)), []);
      close();
      const st = weekStats(date);
      toast(st.total === FIT_TARGET.total ? 'Five sessions ✦ week complete, you strong thing' : existing ? 'Session updated' : 'Session logged ✦');
      done?.();
    };
    const del = sheet.querySelector('[data-del]');
    if (del) del.onclick = () => { store.update(wkey(existing.date), l => l.filter(x => x.id !== s.id), []); close(); done?.(); };
  });
}

let weekOf = null;
export default function render(root) {
  const t = D.today();
  weekOf = weekOf || t;
  const st = weekStats(weekOf);
  const isThis = D.weekStart(weekOf) === D.weekStart(t);
  const cover = Object.fromEntries(BODY_AREAS.map(a => [a, st.list.filter(s => s.areas.includes(a)).length]));
  const missed = BODY_AREAS.filter(a => !cover[a] && !['Full body', 'Stretching/Mobility'].includes(a));
  const weeks = Array.from({ length: 8 }, (_, i) => D.addDays(D.weekStart(t), (i - 7) * 7));
  const streak = coreStreak();
  const typeLabel = s => s.type === 'weekend' ? (s.activity || 'Weekend activity') : FIT_TYPES.find(x => x.id === s.type)?.label;

  root.innerHTML = `<div class="page two-col">
    ${head('move', 'Fitness')}
    <section class="card stone span">
      <div class="week-nav">
        <button class="icon-btn" data-act="week" data-n="-7" aria-label="Previous week">${icons.left}</button>
        <div class="center"><b>${D.weekLabel(weekOf)}</b><div class="small muted">${isThis ? 'this week' : '<button class="link-btn" data-act="this-week">back to this week</button>'}</div></div>
        <button class="icon-btn" data-act="week" data-n="7" aria-label="Next week">${icons.right}</button>
      </div>
      <div class="row" style="margin-top:14px">
        ${ring(st.total / FIT_TARGET.total, `${st.total}/${FIT_TARGET.total}`)}
        <div class="grow">
          <div class="small">Weekdays <b>${st.weekday}/${FIT_TARGET.weekday}</b> · Weekend <b>${st.weekend}/${FIT_TARGET.weekend}</b></div>
          <div class="bar" style="margin-top:6px"><i style="width:${Math.min(1, st.total / FIT_TARGET.total) * 100}%"></i></div>
        </div>
        <button class="btn small" data-act="log">${icons.plus} Log</button>
      </div>
      ${st.list.length ? `<div style="margin-top:10px">${st.list.map(s => `<button class="item" data-act="edit" data-id="${s.id}" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left">
        <span class="tick sm on">${icons.check}</span>
        <div class="grow"><b>${D.DOW_SHORT[D.dow(s.date)]} · ${esc(typeLabel(s))} · ${fmtMins(s.duration || 0)}${s.km ? ` · ${s.km} km` : ''}</b><small>${s.areas.map(esc).join(', ') || 'no areas ticked'}</small></div>
        ${icons.edit.replace('<svg', '<svg style="width:16px;height:16px;color:var(--ink-faint)"')}</button>`).join('')}</div>`
        : '<p class="small muted" style="margin-top:10px">No sessions yet this week. Any movement counts: a 30-minute home workout is a full win.</p>'}
    </section>

    <section class="card">
      <div class="card-head"><h2>Body coverage</h2><span class="small faint">this week</span></div>
      <div class="coverage">${BODY_AREAS.map(a => `<div class="cov ${cover[a] ? 'hit' : 'miss'}"><b>${cover[a]}</b>${a}</div>`).join('')}</div>
      <p class="small muted" style="margin-top:10px">${missed.length ? `Not yet this week: ${missed.join(', ')}.` : 'Every area covered ✦ beautifully balanced.'}</p>
    </section>

    <section class="card sage">
      <div class="card-head"><div class="card-title"><span class="ico">${icons.dice}</span><h2>Six-pack goal</h2></div></div>
      <div class="row" style="justify-content:space-around;text-align:center">
        <div><div class="big-stat">${st.core}<span style="font-size:22px">/${FIT_TARGET.core}</span></div><div class="tiny faint">core sessions</div></div>
        <div><div class="big-stat">${streak}</div><div class="tiny faint">week streak</div></div>
      </div>
      <div class="row" style="align-items:flex-end;gap:6px;height:70px;margin-top:14px">${weeks.map(w => { const c = weekStats(w).core; return `<div class="grow center"><div style="height:${Math.max(4, Math.min(1, c / FIT_TARGET.core) * 46)}px;border-radius:6px;background:${c >= FIT_TARGET.core ? 'linear-gradient(var(--neon),var(--lavender))' : 'var(--lilac)'}"></div><div class="tiny faint" style="margin-top:4px;font-size:9.5px">${D.parse(w).getDate()}/${D.parse(w).getMonth() + 1}</div></div>`; }).join('')}</div>
      <p class="small muted" style="margin-top:8px">Tick “Abs/Core” when you log a session. Your streak counts weeks with ${FIT_TARGET.core} or more core sessions.</p>
    </section>
  </div>`;

  delegate(root, {
    week(el) { weekOf = D.addDays(weekOf, +el.dataset.n); render(root); },
    'this-week'() { weekOf = t; render(root); },
    log() { const day = isThis ? t : D.addDays(D.weekStart(weekOf), 0); logSheet(day, () => { render(root); sparkle(root.querySelector('.ring'), 14); }); },
    edit(el) { const s = st.list.find(x => x.id === el.dataset.id); logSheet(s.date, () => render(root), s); },
  });
}
