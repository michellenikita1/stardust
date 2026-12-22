// Do Hard Things: small brave steps. Plan one, or log one you already did. Done ones go in the wins jar.
import * as D from '../dates.js';
import { icons } from '../icons.js';
import { esc, tick, sparkle, toast, delegate, head } from '../ui.js';
import { getHard, addHard, toggleHard, deleteHard } from '../hard.js';

export default function render(root) {
  const list = getHard();
  const todo = list.filter(x => !x.done);
  const done = list.filter(x => x.done).sort((a, b) => b.done.localeCompare(a.done));
  const month = D.today().slice(0, 7);
  const thisMonth = done.filter(x => x.done.startsWith(month)).length;
  root.innerHTML = `<div class="page">
    ${head('heart & mind', 'Do Hard Things')}
    <section class="card wash stardust">
      <div class="row between"><div><div class="big-stat">${thisMonth}</div><div class="small muted">hard thing${thisMonth === 1 ? '' : 's'} done this month</div></div><span class="script" style="font-size:34px;color:var(--violet)">✦</span></div>
      <p class="small" style="margin-top:8px">Small and brave beats big and someday. Every one you do lands in your wins jar.</p>
      <form id="hard-form" class="stack" style="margin-top:12px">
        <input type="text" id="hard-text" placeholder="e.g. Replied to him the same day" autocomplete="off">
        <div class="row wrap"><button class="btn small" name="did">${icons.check || ''} I did it</button><button class="btn small ghost" name="plan" type="button" data-act="plan">Plan it for later</button></div>
      </form>
    </section>
    <section class="card">
      <h2 style="font-size:20px">Up next</h2>
      ${todo.map(x => `<div class="item">${tick(false, `data-act="tog" data-id="${x.id}" aria-label="Done: ${esc(x.text)}"`, 'sm')}<div class="grow"><b>${esc(x.text)}</b><small>${x.from === 'dbt' ? 'from your pattern finder · ' : x.from === 'love' ? 'from Old love, new love · ' : ''}added ${D.niceDate(x.added)}</small></div><button class="icon-btn" data-act="del" data-id="${x.id}" aria-label="Delete">${icons.trash}</button></div>`).join('') || '<p class="small muted">Nothing planned. Add one above, or finish a pattern finder in Therapy.</p>'}
    </section>
    ${done.length ? `<section class="card"><h2 style="font-size:20px">Done ✦</h2>
      ${done.slice(0, 30).map(x => `<div class="item done">${tick(true, `data-act="tog" data-id="${x.id}" aria-label="Undo: ${esc(x.text)}"`, 'sm')}<div class="grow"><b>${esc(x.text)}</b><small>${D.niceDate(x.done)}</small></div><button class="icon-btn" data-act="del" data-id="${x.id}" aria-label="Delete">${icons.trash}</button></div>`).join('')}</section>` : ''}
  </div>`;
  const input = root.querySelector('#hard-text');
  const add = didIt => {
    const v = input.value.trim(); if (!v) { input.focus(); return; }
    addHard(v, { done: didIt });
    render(root);
    if (didIt) { sparkle(root.querySelector('.big-stat'), 14); toast('That was brave ✦ added to your wins'); } else toast('On your list ✦');
  };
  root.querySelector('#hard-form').onsubmit = e => { e.preventDefault(); add(true); };
  delegate(root, {
    plan() { add(false); },
    tog(el) { const on = toggleHard(el.dataset.id); render(root); if (on) toast('Done ✦ added to your wins'); },
    del(el) { if (!confirm('Delete this one?')) return; deleteHard(el.dataset.id); render(root); },
  });
}
