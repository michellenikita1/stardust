// Tarot journal: daily pulls, question spreads, and how many of the 78 cards you've met.
import * as store from '../store.js';
import * as D from '../dates.js';
import { icons, ring } from '../icons.js';
import { esc, delegate, head, openSheet } from '../ui.js';
import { TAROT } from '../defaults.js';
import * as T from '../tarot.js';

export default function render(root) {
  const pulls = store.keys('day:').map(k => ({ date: k.slice(4), ...store.get(k, {}).tarot })).filter(p => p.card).sort((a, b) => b.date.localeCompare(a.date));
  const readings = store.get('tarot:readings', []);
  const met = new Set([...pulls.map(p => p.card), ...readings.flatMap(r => r.cards.map(c => c.id))]);

  root.innerHTML = `<div class="page">
    ${head('learn', 'Tarot Journal')}
    <section class="card wash stardust">
      <div class="row">${ring(met.size / 78, `${met.size}`)}<div class="grow"><h2>Cards I’ve met</h2><div class="small muted">${met.size} of 78 · ${78 - met.size} still to meet</div></div>
      <button class="btn small soft" data-act="ask">✦ Ask</button></div>
    </section>
    <section class="card">
      <div class="card-head"><h2>Question spreads</h2></div>
      ${readings.map(r => `<button class="list-card" data-act="open" data-id="${r.id}" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left;cursor:pointer">
        <div class="grow"><b style="font-family:var(--serif);font-style:italic;font-size:17px;font-weight:500">“${esc(r.question)}”</b><div class="small muted">${D.shortDate(r.date)} · ${r.cards.map(c => esc(T.card(c.id).name)).join(' · ')}</div></div></button>`).join('') || '<p class="small muted">Ask the cards a question from Today or with the Ask button.</p>'}
    </section>
    <section class="card">
      <div class="card-head"><h2>Daily pulls</h2></div>
      ${pulls.slice(0, 60).map(p => { const c = T.card(p.card); return `<div class="entry"><div class="meta"><span>${D.shortDate(p.date)}</span>${p.reversed ? '<span class="pill rose">reversed</span>' : ''}</div><b style="font-family:var(--serif);font-size:18px;font-weight:600">${esc(c.name)}</b><div class="small muted">${esc(c.keywords)}</div>${p.note ? `<div class="small" style="margin-top:4px">${esc(p.note)}</div>` : ''}</div>`; }).join('') || '<p class="small muted">Your daily cards will collect here.</p>'}
    </section>
    <section class="card">
      <details class="more"><summary>All 78 cards and their keywords</summary>
        ${[...new Set(TAROT.map(c => c.arcana))].map(g => `<h3 style="margin:14px 0 6px">${g}</h3>${TAROT.filter(c => c.arcana === g).map(c => `<div class="small" style="padding:4px 0;${met.has(c.id) ? '' : 'color:var(--ink-soft)'}">${met.has(c.id) ? '✦ ' : ''}<b>${esc(c.name)}</b>: ${esc(c.keywords)}</div>`).join('')}`).join('')}
      </details>
    </section>
  </div>`;
  delegate(root, {
    ask() { T.askSheet(() => render(root)); },
    open(el) { const r = readings.find(x => x.id === el.dataset.id); openSheet(T.readingView(r, true), sheet => T.wireNote(sheet, r.id)); },
  });
}
