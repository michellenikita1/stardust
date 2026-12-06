// Manifestation planner, saved per week, with a look-back at past weeks.
import * as store from '../store.js';
import * as D from '../dates.js';
import { icons } from '../icons.js';
import { esc, tick, sparkle, toast, delegate, head, uid } from '../ui.js';

const key = ws => `manifest:${ws}`;
const blank = () => ({ want: '', see: '', have: '', feel: '', beliefs: [], affirmation: '', todos: [], actions: [], prayer: '' });
export const getManifest = ws => store.get(key(ws), blank);
const hasContent = m => m && (m.want || m.see || m.have || m.feel || m.affirmation || m.prayer || m.beliefs?.length || m.todos?.length || m.actions?.length);

let weekOf = null;

export default function render(root, param) {
  const t = D.today();
  if (param && /^\d{4}-\d{2}-\d{2}$/.test(param)) weekOf = param;
  weekOf = weekOf || t;
  const ws = D.weekStart(weekOf);
  const isThis = ws === D.weekStart(t);
  const m = getManifest(ws);
  const past = store.keys('manifest:').map(k => k.slice(9)).filter(w => w !== ws && hasContent(store.get(key(w), null))).sort().reverse();
  const area = (f, label, ph, rows = 3) => `<label class="f"><span>${label}</span><textarea data-f="${f}" rows="${rows}" placeholder="${ph}">${esc(m[f])}</textarea></label>`;
  const list = (f, items, ph, withTick) => `${items.map(x => `<div class="editor-row">
      ${withTick ? tick(!!x.done, `data-act="tick" data-l="${f}" data-id="${x.id}" aria-label="Done"`, 'sm') : ''}
      <input type="text" value="${esc(x.text)}" data-l="${f}" data-id="${x.id}" aria-label="Item" style="${x.done || x.released ? 'text-decoration:line-through;color:var(--ink-soft)' : ''}">
      ${f === 'beliefs' ? `<button class="btn small ghost" data-act="release" data-id="${x.id}" style="padding:5px 10px">${x.released ? 'released ✦' : 'let go'}</button>` : ''}
      <button class="icon-btn" data-act="rm" data-l="${f}" data-id="${x.id}" aria-label="Remove">${icons.trash}</button></div>`).join('')}
    <div class="editor-row"><input type="text" data-new="${f}" placeholder="${ph}"><button class="btn small" data-act="add" data-l="${f}">${icons.plus}</button></div>`;

  root.innerHTML = `<div class="page two-col">
    ${head('manifest', 'Manifestation')}
    <section class="card wash stardust span">
      <div class="week-nav">
        <button class="icon-btn" data-act="week" data-n="-7" aria-label="Previous week">${icons.left}</button>
        <div class="center"><b>${D.weekLabel(ws)}</b><div class="small muted">${isThis ? 'this week' : '<button class="link-btn" data-act="this-week">back to this week</button>'}</div></div>
        <button class="icon-btn" data-act="week" data-n="7" aria-label="Next week">${icons.right}</button>
      </div>
      <div class="center" style="margin-top:12px"><span class="script" style="font-size:30px">I want to manifest</span></div>
      <textarea data-f="want" rows="2" placeholder="Write it as if it’s already on its way…" style="margin-top:6px;font-family:var(--serif);font-size:19px;text-align:center">${esc(m.want)}</textarea>
      ${!isThis || hasContent(m) ? '' : past.length ? '<div class="row" style="justify-content:center;margin-top:8px"><button class="btn small ghost" data-act="carry">Carry over last week’s wish and affirmation</button></div>' : ''}
    </section>

    <section class="card">
      <div class="card-head"><h2>Visualisation</h2></div>
      ${area('see', 'I see…', 'Close your eyes. What does it look like?')}
      ${area('have', 'I have…', 'What do you have now that it’s here?')}
      ${area('feel', 'I feel…', 'How does your body feel?')}
    </section>

    <section class="card rose">
      <div class="card-head"><h2>Limiting beliefs to let go of</h2></div>
      ${list('beliefs', m.beliefs, 'e.g. I’m not good with money')}
      <p class="note" style="margin-top:6px">Name it, then tap “let go”. You don’t have to believe the opposite yet, just loosen the grip.</p>
    </section>

    <section class="card sage">
      <div class="card-head"><h2>Daily affirmation</h2></div>
      <textarea data-f="affirmation" rows="2" placeholder="I am… / I allow… / I welcome…" style="font-family:var(--serif);font-size:18px">${esc(m.affirmation)}</textarea>
      <p class="note" style="margin-top:6px">This shows on your Today page all week.</p>
    </section>

    <section class="card">
      <div class="card-head"><h2>To-do list</h2><span class="small muted">${m.todos.filter(x => x.done).length}/${m.todos.length}</span></div>
      ${list('todos', m.todos, 'Something to get done this week', true)}
    </section>

    <section class="card stone">
      <div class="card-head"><h2>Action plan</h2><span class="small muted">${m.actions.filter(x => x.done).length}/${m.actions.length}</span></div>
      ${list('actions', m.actions, 'A step that moves you towards it', true)}
      <p class="note" style="margin-top:6px">Manifesting + action = momentum. Small steps count.</p>
    </section>

    <section class="card wash span">
      <div class="card-head"><h2>Prayer to the universe</h2></div>
      <textarea data-f="prayer" rows="5" placeholder="Dear universe, thank you for…" style="font-family:var(--serif);font-size:18px;line-height:1.5">${esc(m.prayer)}</textarea>
    </section>

    ${past.length ? `<section class="card span">
      <div class="card-head"><h2>Look back</h2><span class="small faint">${past.length} week${past.length > 1 ? 's' : ''}</span></div>
      ${past.slice(0, 12).map(w => { const p = store.get(key(w), blank()); const done = [...(p.actions || []), ...(p.todos || [])].filter(x => x.done).length; return `<button class="item" data-act="go" data-id="${w}" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left"><div class="grow"><b>${D.weekLabel(w)}</b><small>${esc(p.want || p.affirmation || 'No wish written')}${done ? ` · ${done} done` : ''}${(p.beliefs || []).some(b => b.released) ? ` · ${(p.beliefs || []).filter(b => b.released).length} released` : ''}</small></div>${icons.right}</button>`; }).join('')}
    </section>` : ''}
  </div>`;

  const S = fn => store.update(key(ws), fn, getManifest(ws));
  const rerender = () => render(root);
  delegate(root, {
    week(el) { weekOf = D.addDays(weekOf, +el.dataset.n); rerender(); },
    'this-week'() { weekOf = t; rerender(); },
    go(el) { weekOf = el.dataset.id; rerender(); },
    carry() { const p = store.get(key(past[0]), blank()); S(x => { x.want = x.want || p.want; x.affirmation = x.affirmation || p.affirmation; x.beliefs = x.beliefs.length ? x.beliefs : (p.beliefs || []).filter(b => !b.released).map(b => ({ ...b, id: uid() })); }); rerender(); toast('Carried over ✦'); },
    add(el) {
      const f = el.dataset.l, input = root.querySelector(`[data-new="${f}"]`), text = input.value.trim();
      if (!text) { input.focus(); return; }
      S(x => { x[f].push({ id: uid(), text, done: false }); }); rerender(); root.querySelector(`[data-new="${f}"]`)?.focus();
    },
    rm(el) { S(x => { x[el.dataset.l] = x[el.dataset.l].filter(y => y.id !== el.dataset.id); }); rerender(); },
    tick(el) {
      let on; S(x => { const y = x[el.dataset.l].find(z => z.id === el.dataset.id); on = y.done = !y.done; }); rerender();
      if (on) { sparkle(root.querySelector(`[data-act="tick"][data-id="${el.dataset.id}"]`)); toast('Done ✦ aligned action'); }
    },
    release(el) {
      let on; S(x => { const y = x.beliefs.find(z => z.id === el.dataset.id); on = y.released = !y.released; }); rerender();
      if (on) { sparkle(root.querySelector(`[data-act="release"][data-id="${el.dataset.id}"]`), 14); toast('Released ✦ breathe out'); }
    },
  });
  root.onchange = e => {
    const el = e.target;
    if (el.dataset.f) S(x => { x[el.dataset.f] = el.value.trim(); });
    else if (el.dataset.l && el.dataset.id) S(x => { const y = x[el.dataset.l].find(z => z.id === el.dataset.id); if (y) y.text = el.value.trim() || y.text; });
  };
  root.onkeydown = e => { if (e.key === 'Enter' && e.target.dataset.new) { e.preventDefault(); root.querySelector(`[data-act="add"][data-l="${e.target.dataset.new}"]`).click(); } };
}
