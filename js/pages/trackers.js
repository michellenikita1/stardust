// Other goal trackers, one tab each.
import * as store from '../store.js';
import * as D from '../dates.js';
import { icons, ring } from '../icons.js';
import { esc, tick, sparkle, toast, delegate, head, uid, openSheet } from '../ui.js';
import { AI_TAGS } from '../defaults.js';
import { AI_TOOLS, toolOfWeek, toolStatus, markTried, skipTool, addMyTool } from '../ai-tools.js';
import * as M from '../model.js';
import * as P from '../private.js';
import * as DBTX from '../dbt.js';
import { DBT } from '../dbt.js';
import * as LM from '../lovemap.js';
import { drawStep } from '../exercise.js';
import { addHard, getHard } from '../hard.js';

const TABS = [
  ['reading', 'Reading', 'book'],
  ['adventures', 'Adventures', 'mountains'],
  ['creativity', 'Creativity', 'flower'],
  ['therapy', 'Therapy', 'leaf'],
  ['income', 'Second income', 'piggy'],
  ['love', 'Love', 'hands'],
  ['ai', 'AI log', 'sparkle'],
];

/** Has an AI-learning entry been added this week? (used by the Today nudge) */
export function aiThisWeek(d = D.today()) {
  const ws = D.weekStart(d);
  return store.get('ailog', []).some(e => D.weekStart(e.date) === ws);
}

export default function render(root, tab) {
  tab = TABS.some(t => t[0] === tab) ? tab : 'reading';
  root.innerHTML = `<div class="page">
    ${head('my goals', 'Trackers')}
    <div class="tabs" role="tablist">${TABS.map(([k, label]) => `<button role="tab" aria-selected="${k === tab}" data-act="tab" data-id="${k}">${label}</button>`).join('')}</div>
    <div id="tab-body" class="page"></div>
  </div>`;
  const body = root.querySelector('#tab-body');
  const rerender = () => render(root, tab);
  const handlers = { tab(el) { location.hash = `#/trackers/${el.dataset.id}`; } };
  PAGES[tab](body, handlers, rerender, root);
  delegate(root, handlers);
}

// ---------- Reading: 12-book shelf ----------
function reading(body, h, rerender) {
  const y = D.today().slice(0, 4);
  const key = `reading:${y}`;
  const books = store.get(key, []);
  const finished = books.filter(b => b && b.progress >= 100).length;
  const t = D.today();
  const weeks = Array.from({ length: 6 }, (_, i) => D.addDays(D.weekStart(t), (i - 5) * 7));
  const wkMins = weeks.map(w => M.readingMinutes(D.weekDays(w)));
  const yearMins = M.readingMinutes(store.keys('day:').map(k => k.slice(4)).filter(d => d.startsWith(y)));
  const maxM = Math.max(60, ...wkMins);
  body.innerHTML = `<section class="card wash">
      <div class="row">${ring(finished / 12, `${finished}/12`)}<div><h2>${y} bookshelf</h2><div class="small muted">12 books this year · ${finished} finished</div></div></div>
    </section>
    <section class="card">
      <div class="card-head"><h2>Reading time</h2><span class="small muted">${M.fmtMins(yearMins)} this year</span></div>
      <div class="row" style="align-items:flex-end;gap:6px;height:76px">${weeks.map((w, i) => `<div class="grow center"><div class="tiny faint" style="font-size:9.5px;text-transform:none;letter-spacing:0">${wkMins[i] ? M.fmtMins(wkMins[i]) : ''}</div><div style="height:${Math.max(4, wkMins[i] / maxM * 44)}px;border-radius:6px;background:${i === 5 ? 'linear-gradient(var(--neon),var(--lavender))' : 'var(--lilac)'}"></div><div class="tiny faint" style="font-size:9.5px;margin-top:3px">${D.parse(w).getDate()}/${D.parse(w).getMonth() + 1}</div></div>`).join('')}</div>
      <p class="small muted" style="margin-top:8px">This week: <b>${M.fmtMins(wkMins[5])}</b>. Log minutes next to your reading habits on Today.</p>
    </section>
    <div class="shelf">${Array.from({ length: 12 }, (_, i) => {
      const b = books[i];
      if (!b) return `<button class="book empty" data-act="book" data-i="${i}">${icons.plus.replace('<svg', '<svg style="width:20px"')}<span>Book ${i + 1}</span></button>`;
      return `<button class="book" data-act="book" data-i="${i}">
        <b>${esc(b.title)}</b><span class="small muted">${b.audio ? 'audiobook · ' : ''}${esc(b.author || '')}</span>
        <span style="color:var(--neon);letter-spacing:2px;font-size:13px">${'✦'.repeat(b.rating || 0)}<span style="color:var(--hair-strong)">${'✦'.repeat(5 - (b.rating || 0))}</span></span>
        <div class="bar"><i style="width:${b.progress || 0}%"></i></div><span class="tiny faint">${b.progress >= 100 ? 'finished ✦' : `${b.progress || 0}%`}</span>
      </button>`;
    }).join('')}</div>
    ${toReadCard()}`;
  wireToRead(h, key, rerender);
  h.book = el => {
    const i = +el.dataset.i;
    const b = books[i] || { title: '', author: '', rating: 0, progress: 0 };
    openSheet(`<h2>${books[i] ? 'Edit book' : `Book ${i + 1}`}</h2>
      <form class="form">
        <label class="f"><span>Title</span><input type="text" name="title" required value="${esc(b.title)}"></label>
        <label class="f"><span>Author</span><input type="text" name="author" value="${esc(b.author)}"></label>
        <label class="f"><span>Progress: <output id="pv">${b.progress || 0}</output>%</span><input type="range" name="progress" min="0" max="100" step="5" value="${b.progress || 0}" oninput="pv.value=this.value"></label>
        <div><span class="field-label">Rating</span><div class="stars" id="rate">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="star-btn ${b.rating >= n ? 'on' : ''}" data-n="${n}">✦</button>`).join('')}</div></div>
        <label class="f"><span>Favourite idea or quote</span><textarea name="note">${esc(b.note || '')}</textarea></label>
        <div class="row between">${books[i] ? '<button type="button" class="btn ghost small" data-del>Remove</button>' : '<span></span>'}<div class="row"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn">Save</button></div></div>
      </form>`, (sheet, close) => {
      let rating = b.rating || 0;
      sheet.querySelector('#rate').onclick = e => { const s = e.target.closest('[data-n]'); if (!s) return; rating = +s.dataset.n === rating ? 0 : +s.dataset.n; sheet.querySelectorAll('#rate [data-n]').forEach(x => x.classList.toggle('on', +x.dataset.n <= rating)); };
      sheet.querySelector('form').onsubmit = e => {
        e.preventDefault(); const f = new FormData(e.target);
        const rec = { ...(books[i] || {}), title: f.get('title').trim(), author: f.get('author').trim(), progress: +f.get('progress'), rating, note: f.get('note').trim() };
        const wasDone = (books[i]?.progress || 0) >= 100;
        store.update(key, l => { l[i] = rec; return Array.from({ length: 12 }, (_, k) => l[k] || null); }, []);
        close(); rerender();
        if (rec.progress >= 100 && !wasDone) { sparkle(document.querySelector(`[data-act="book"][data-i="${i}"]`), 16); toast('Book finished ✦ onto the shelf it goes'); }
      };
      const del = sheet.querySelector('[data-del]');
      if (del) del.onclick = () => { store.update(key, l => { l[i] = null; return l; }, []); close(); rerender(); };
    });
  };
}

// ---------- Books to read next: books and audiobooks ----------
const toRead = () => store.get('toread', []);
function toReadCard() {
  const list = toRead();
  const group = (kind, title, sub) => {
    const items = list.filter(x => (x.kind || 'book') === kind);
    return `<div style="margin-top:12px"><div class="row between"><h3 style="font-size:18px">${title}</h3><span class="small muted">${items.length}</span></div>
      ${items.map(x => `<div class="item"><div class="grow"><b>${esc(x.title)}</b>${x.author || x.note ? `<small>${esc([x.author, x.note].filter(Boolean).join(' · '))}</small>` : ''}</div>
        <button class="btn small ghost" data-act="tr-start" data-id="${x.id}" style="padding:5px 10px">start</button>
        <button class="icon-btn" data-act="tr-del" data-id="${x.id}" aria-label="Remove ${esc(x.title)}">${icons.trash}</button></div>`).join('') || `<p class="small faint">${sub}</p>`}</div>`;
  };
  return `<section class="card stone">
    <div class="card-head"><h2>Read next</h2><span class="small muted">${list.length} waiting</span></div>
    <p class="small muted">Every title you hear about goes here, so you never run out of ideas. Tap <b>start</b> to put it on this year’s shelf.</p>
    <div class="editor-row" style="flex-wrap:wrap;margin-top:8px">
      <input type="text" id="tr-title" placeholder="Title" style="flex:2;min-width:140px">
      <input type="text" id="tr-author" placeholder="Author (optional)" style="flex:1;min-width:110px">
      <select id="tr-kind" aria-label="Book or audiobook"><option value="book">Book</option><option value="audio">Audiobook</option></select>
      <button class="btn small" data-act="tr-add">${icons.plus} Add</button>
    </div>
    ${group('book', 'Books', 'No books on the list yet.')}
    ${group('audio', 'Audiobooks', 'No audiobooks on the list yet. Lovely for walks and the drive to work.')}
  </section>`;
}
function wireToRead(h, shelfKey, rerender) {
  h['tr-add'] = () => {
    const t = document.getElementById('tr-title');
    const title = t.value.trim(); if (!title) { t.focus(); return; }
    const kind = document.getElementById('tr-kind').value;
    store.update('toread', l => [...l, { id: uid(), title, author: document.getElementById('tr-author').value.trim(), kind, added: D.today() }], []);
    rerender(); toast(`Added to your ${kind === 'audio' ? 'audiobook' : 'book'} list ✦`);
    document.getElementById('tr-kind').value = kind; document.getElementById('tr-title').focus();
  };
  h['tr-del'] = el => { store.update('toread', l => l.filter(x => x.id !== el.dataset.id), []); rerender(); };
  h['tr-start'] = el => {
    const x = toRead().find(y => y.id === el.dataset.id);
    const shelf = store.get(shelfKey, []);
    const slot = Array.from({ length: 12 }, (_, k) => k).find(k => !shelf[k]);
    if (slot === undefined) { toast('Your 12-book shelf is full ✦ what a year. Remove one to make space.'); return; }
    store.update(shelfKey, l => { l[slot] = { title: x.title, author: x.author || '', progress: 0, rating: 0, note: '', audio: x.kind === 'audio' }; return Array.from({ length: 12 }, (_, k) => l[k] || null); }, []);
    store.update('toread', l => l.filter(y => y.id !== x.id), []);
    rerender(); sparkle(document.querySelector(`[data-act="book"][data-i="${slot}"]`), 12); toast(`${x.title} is on your shelf ✦ happy reading`);
  };
}

// ---------- Adventures: bucket list + monthly check ----------
function adventures(body, h, rerender) {
  const a = store.get('adventures', () => ({ bucket: [{ id: 'whale', text: 'Swim with whale sharks', done: false }], months: {} }));
  const y = D.today().slice(0, 4);
  const cur = D.monthKey(D.today());
  body.innerHTML = `<section class="card sage">
      <div class="card-head"><div class="card-title"><span class="ico">${icons.mountains}</span><h2>Adventure a month</h2></div><span class="small muted">${y}</span></div>
      <div class="months">${D.MONTHS.map((m, i) => { const k = `${y}-${String(i + 1).padStart(2, '0')}`; const on = !!a.months[k]?.done; return `<div class="month">${tick(on, `data-act="month" data-k="${k}" aria-label="${m} adventure" ${k > cur ? 'disabled style="opacity:.35"' : ''}`, 'sm')}<span>${m.slice(0, 3)}</span></div>`; }).join('')}</div>
      ${a.months[cur]?.done ? `<label class="f" style="margin-top:12px"><span>What did I do this month?</span><input type="text" data-month-note="${cur}" value="${esc(a.months[cur]?.what || '')}" placeholder="e.g. Lion’s Head sunrise hike"></label>` : ''}
    </section>
    <section class="card">
      <div class="card-head"><div class="card-title"><span class="ico">${icons.whaleshark}</span><h2>Bucket list</h2></div><span class="small muted">${a.bucket.filter(b => b.done).length}/${a.bucket.length}</span></div>
      ${a.bucket.map(b => `<div class="item ${b.done ? 'done' : ''}">${tick(b.done, `data-act="bucket" data-id="${b.id}" aria-label="${esc(b.text)}"`, 'sm')}<div class="grow"><b>${esc(b.text)}</b>${b.done && b.date ? `<small>done ${D.shortDate(b.date)} ✦</small>` : ''}</div><button class="icon-btn" data-act="del-bucket" data-id="${b.id}" aria-label="Delete">${icons.trash}</button></div>`).join('')}
      <div class="editor-row"><input type="text" id="new-bucket" placeholder="Add a dream…"><button class="btn small" data-act="add-bucket">${icons.plus}</button></div>
    </section>`;
  const save = fn => store.update('adventures', fn, a);
  h.month = el => { let on; save(x => { x.months[el.dataset.k] = { ...x.months[el.dataset.k], done: (on = !x.months[el.dataset.k]?.done) }; }); rerender(); if (on) { sparkle(document.querySelector(`[data-k="${el.dataset.k}"]`), 14); toast('Adventure logged ✦'); } };
  h.bucket = el => { let on; save(x => { const b = x.bucket.find(y => y.id === el.dataset.id); on = b.done = !b.done; b.date = on ? D.today() : null; }); rerender(); if (on) { sparkle(document.querySelector(`[data-act="bucket"][data-id="${el.dataset.id}"]`), 18); toast('Bucket list dream done ✦✦✦'); } };
  h['del-bucket'] = el => { save(x => { x.bucket = x.bucket.filter(y => y.id !== el.dataset.id); }); rerender(); };
  h['add-bucket'] = () => { const v = document.querySelector('#new-bucket').value.trim(); if (!v) return; save(x => { x.bucket.push({ id: uid(), text: v, done: false }); }); rerender(); };
  body.onchange = e => { const k = e.target.dataset.monthNote; if (k) save(x => { x.months[k] = { ...x.months[k], what: e.target.value.trim() }; }); };
}

// ---------- Creativity: weekly time/session log ----------
function creativity(body, h, rerender) {
  const t = D.today();
  const key = `creativity:${D.weekStart(t)}`;
  const list = store.get(key, []);
  const mins = list.reduce((s, x) => s + (x.minutes || 0), 0);
  const goal = store.get('settings', {}).creativeGoal || 120;
  const weeks = Array.from({ length: 6 }, (_, i) => D.addDays(D.weekStart(t), (i - 5) * 7));
  body.innerHTML = `<section class="card rose">
      <div class="row">${ring(mins / goal, `${Math.round(mins / 60 * 10) / 10}h`)}<div class="grow"><h2>This week</h2><div class="small muted">${list.length} session${list.length === 1 ? '' : 's'} · ${mins} of ${goal} minutes</div></div>
      <button class="btn small" data-act="add-create">${icons.plus} Log</button></div>
      <div class="row" style="align-items:flex-end;gap:6px;height:60px;margin-top:14px">${weeks.map(w => { const m = store.get(`creativity:${w}`, []).reduce((s, x) => s + (x.minutes || 0), 0); return `<div class="grow center"><div style="height:${Math.max(4, Math.min(1, m / goal) * 44)}px;border-radius:6px;background:${m >= goal ? 'linear-gradient(var(--neon),var(--lavender))' : 'var(--lilac)'}"></div><div class="tiny faint" style="font-size:9.5px;margin-top:3px">${D.parse(w).getDate()}/${D.parse(w).getMonth() + 1}</div></div>`; }).join('')}</div>
    </section>
    <section class="card">${list.map(x => `<div class="entry"><div class="meta"><span>${D.DOW_SHORT[D.dow(x.date)]} ${D.shortDate(x.date)}</span><span class="pill rose">${x.minutes} min</span><button class="icon-btn" data-act="del-create" data-id="${x.id}" aria-label="Delete" style="margin-left:auto">${icons.trash}</button></div><div class="small" style="margin-top:3px">${esc(x.what)}</div></div>`).join('') || '<p class="small muted">Painting, writing, crafting, dancing, styling, cooking something new… it all counts.</p>'}
      <label class="f" style="margin-top:12px"><span>Weekly goal (minutes)</span><input type="number" min="0" step="15" data-goal value="${goal}" style="width:120px"></label></section>`;
  h['add-create'] = () => openSheet(`<h2>Creative session</h2><form class="form">
      <label class="f"><span>What did I make or do?</span><input type="text" name="what" required></label>
      <div class="two"><label class="f"><span>Minutes</span><input type="number" name="minutes" min="5" step="5" value="30" required></label><label class="f"><span>Date</span><input type="date" name="date" value="${t}" max="${t}"></label></div>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn">Save</button></div></form>`, (sheet, close) => {
    sheet.querySelector('form').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); const date = f.get('date') || t;
      store.update(`creativity:${D.weekStart(date)}`, l => [...l, { id: uid(), date, minutes: +f.get('minutes'), what: f.get('what').trim() }], []); close(); rerender(); toast('Creativity logged ✦'); };
  });
  h['del-create'] = el => { store.update(key, l => l.filter(x => x.id !== el.dataset.id), []); rerender(); };
  body.onchange = e => { if (e.target.hasAttribute('data-goal')) { store.update('settings', s => { s.creativeGoal = +e.target.value || 120; }, {}); rerender(); } };
}

/** The PIN form shown when private entries are locked */
function lockedCard(host, rerender, title) {
  host.innerHTML = `<section class="card wash" style="text-align:center">
      <h2>${title}</h2><p class="small muted">Type your PIN to open it.</p>
      <form id="pin-form" class="row" style="justify-content:center;margin-top:12px;gap:8px"><input type="password" inputmode="numeric" autocomplete="off" id="pin" placeholder="PIN" style="max-width:140px;text-align:center"><button class="btn small">Open</button></form>
      <p class="note" style="margin-top:10px">Forgot it? Restore a backup made before the PIN was set (Settings → Backup).</p>
    </section>`;
  const f = host.querySelector('#pin-form');
  f.onsubmit = async e => { e.preventDefault(); if (await P.unlock(host.querySelector('#pin').value)) rerender(); else { toast('That PIN didn’t match'); host.querySelector('#pin').select(); } };
}

// ---------- Therapy: exercises, sessions and private notes (this device only, PIN optional) ----------
let run = null; // the exercise in progress: { entry, step }
function therapy(body, h, rerender) {
  if (!P.isUnlocked()) {
    lockedCard(body, rerender, 'Therapy is locked');
    return;
  }
  const save = () => P.updateP('dbt', l => { const i = l.findIndex(x => x.id === run.entry.id); if (i < 0) l.unshift(run.entry); else l[i] = run.entry; }, []);
  if (run) {
    run.entry.step = run.step;
    drawStep(body, DBT, run.entry, {
      step: run.step, save,
      go: n => { run.step = n; rerender(); },
      quit: () => { run = null; rerender(); toast('Saved. Pick it up whenever you’re ready'); },
      done: () => {
        const e = run.entry; e.status = 'done'; e.finished = D.today();
        if (e.next?.trim() && !e.hardId) e.hardId = addHard(e.next.trim(), { from: 'dbt' }).id;
        save(); run = null; rerender(); toast('Done ✦ that took courage');
      },
    });
    return;
  }
  const list = DBTX.entries();
  const done = list.filter(e => e.status === 'done');
  const drafts = list.filter(e => e.status !== 'done');
  const pat = DBTX.patterns(list);
  const hard = getHard();
  const steps = done.filter(e => e.hardId).map(e => hard.find(x => x.id === e.hardId)).filter(Boolean);
  const sessions = P.getP('sessions', []);
  const ranked = (title, l) => l.length ? `<div style="margin-top:10px"><span class="field-label">${title}</span>${l.slice(0, 4).map(([k, n]) => `<div class="row between small" style="padding:3px 0"><span>${esc(k)}</span><span class="muted">${n}×</span></div>`).join('')}</div>` : '';
  body.innerHTML = `<section class="card wash">
      <div class="row between"><div><h2>Therapy</h2><div class="small muted">On this device only · never synced${P.lockOn() ? ' · locked with your PIN' : ''}</div></div>${P.lockOn() ? `<button class="btn small ghost" data-act="ther-lock">${icons.lock || ''} Lock</button>` : ''}</div>
    </section>
    <section class="card">
      <div class="card-head"><div><div class="tiny faint">exercise</div><h2>${esc(DBT.title)}</h2></div></div>
      <p class="small">${esc(DBT.intro)}</p>
      <p class="note" style="margin-top:6px">${esc(DBT.credit)}. This works best alongside a therapist. If it brings up a lot, pause and come back later.</p>
      ${drafts.map(d => `<div class="item"><div class="grow"><b>Unfinished · ${D.niceDate(d.started)}</b><small>${esc(d.momentText || d.moment.join(', ') || 'just started')} · step ${d.step + 1} of ${DBT.steps.length}</small></div><button class="btn small soft" data-act="dbt-continue" data-id="${d.id}">Continue</button><button class="icon-btn" data-act="dbt-del" data-id="${d.id}" aria-label="Delete">${icons.trash}</button></div>`).join('')}
      <button class="btn small" data-act="dbt-new" style="margin-top:10px">${icons.plus} Start a new one</button>
    </section>
    ${done.length ? `<section class="card stardust">
      <div class="card-head"><div><div class="tiny faint">your pattern · ${done.length} analys${done.length === 1 ? 'is' : 'es'}</div><h2>What keeps coming back</h2></div></div>
      ${done.length < 2 ? '<p class="small muted">One more chain analysis and your pattern shows up here.</p>' : `
        ${pat.chain.some(Boolean) ? `<p style="margin-top:4px">Your most common chain: <b>${pat.chain.map(x => esc(x || '…')).join(' → ')}</b></p>` : ''}
        ${ranked('What sets it off', pat.prompts)}${ranked('Thoughts', pat.thoughts)}${ranked('Feelings', pat.feelings)}${ranked('In my body', pat.body)}${ranked('Urges', pat.urges)}${ranked('What I did', pat.behaviours)}${ranked('What made me fragile', pat.vuln)}
        ${ranked('Skills I picked most', pat.skills.map(([k, n]) => [DBTX.skillName(k), n]))}`}
      ${steps.length ? `<p class="small" style="margin-top:10px">Small steps done: <b>${steps.filter(s => s.done).length} of ${steps.length}</b> · <a href="#/hard">Do Hard Things</a></p>` : ''}
      <p class="note" style="margin-top:8px">Noticing a pattern isn’t a diagnosis. It’s a map, so you can choose a different turn next time.</p>
    </section>` : ''}
    ${done.length ? `<section class="card"><h2 style="font-size:20px">Past chain analyses</h2>
      ${done.map(e => `<details class="entry"><summary style="cursor:pointer;list-style:none"><div class="row between"><b style="font-weight:500">${D.niceDate(e.finished || e.started)}</b><span class="small faint">open</span></div><div class="small muted">${esc(e.momentText || e.moment.join(', '))}</div></summary>
        <div class="small" style="margin-top:8px">
          ${e.promptText ? `<p><b>It started when:</b> ${esc(e.promptText)}</p>` : ''}
          ${e.chain.length ? `<p style="margin-top:4px"><b>Chain:</b> ${e.chain.map(l => esc(l.text || l.tags.join(', ')) + (l.kind === 'feeling' ? ` (${l.level}/10)` : '')).join(' → ')}</p>` : ''}
          ${e.did ? `<p style="margin-top:4px"><b>I:</b> ${esc(e.did)}</p>` : ''}
          ${e.belief ? `<p style="margin-top:4px"><b>Belief:</b> ${esc(e.belief)}</p>` : ''}
          ${Object.keys(e.skills).length ? `<p style="margin-top:4px"><b>Skills:</b> ${Object.values(e.skills).map(DBTX.skillName).join(', ')}</p>` : ''}
          ${e.next ? `<p style="margin-top:4px"><b>Next step:</b> ${esc(e.next)}</p>` : ''}
          <div class="row" style="margin-top:8px"><button class="link-btn" data-act="dbt-edit" data-id="${e.id}">edit</button><button class="link-btn" data-act="dbt-del" data-id="${e.id}" style="color:var(--ink-soft)">delete</button></div>
        </div></details>`).join('')}</section>` : ''}
    <section class="card">
      <div class="row between"><div><h2 style="font-size:20px">Sessions</h2><div class="small muted">${sessions.length} logged</div></div><button class="btn small" data-act="add-ther">${icons.plus} Session</button></div>
      ${sessions.map(x => `<details class="entry"><summary style="cursor:pointer;list-style:none"><div class="row between"><b style="font-weight:500">${D.niceDate(x.date)} ${x.date.slice(0, 4)}</b><span class="small faint">open</span></div>${x.takeaway ? `<div class="small muted">✦ ${esc(x.takeaway)}</div>` : ''}</summary>
        <div class="form" style="margin-top:10px">
          <label class="f"><span>Date</span><input type="date" data-ther="${x.id}" data-k="date" value="${x.date}"></label>
          <label class="f"><span>Key takeaway</span><input type="text" data-ther="${x.id}" data-k="takeaway" value="${esc(x.takeaway || '')}"></label>
          <label class="f"><span>Private notes</span><textarea data-ther="${x.id}" data-k="notes" style="min-height:120px">${esc(x.notes || '')}</textarea></label>
          <label class="f"><span>Something to practise before next time</span><input type="text" data-ther="${x.id}" data-k="practice" value="${esc(x.practice || '')}"></label>
          <button class="link-btn" data-act="del-ther" data-id="${x.id}" style="color:var(--ink-soft)">delete this session</button>
        </div></details>`).join('') || '<p class="small muted" style="margin-top:8px">Log each session’s date, then jot what you want to remember.</p>'}
    </section>
    <details class="card"><summary style="cursor:pointer"><b>Privacy & PIN</b></summary>
      <p class="small" style="margin-top:8px">Everything on this page stays on this device. It isn’t sent to your sync database, and it’s never in the app’s code on GitHub. It is included in Settings → Download backup, so you don’t lose it if you change phones.</p>
      ${P.lockOn() ? `<div class="row wrap" style="margin-top:10px"><button class="btn small ghost" data-act="pin-change">Change PIN</button><button class="btn small ghost" data-act="pin-off">Remove PIN</button></div>`
        : `<form id="pin-set" class="row wrap" style="margin-top:10px;gap:8px"><input type="password" inputmode="numeric" autocomplete="new-password" id="pin1" placeholder="New PIN (4+ digits)" style="max-width:170px"><input type="password" inputmode="numeric" autocomplete="new-password" id="pin2" placeholder="Again" style="max-width:120px"><button class="btn small">Set PIN</button></form>
          <p class="note" style="margin-top:6px">With a PIN, your therapy notes are encrypted on this device. If you forget the PIN, they can’t be opened, so download a backup first.</p>`}
    </details>`;
  const start = entry => { run = { entry, step: entry.step || 0 }; rerender(); };
  h['dbt-new'] = () => start(DBTX.newEntry());
  h['dbt-continue'] = el => start(JSON.parse(JSON.stringify(list.find(x => x.id === el.dataset.id))));
  h['dbt-edit'] = el => { const e = JSON.parse(JSON.stringify(list.find(x => x.id === el.dataset.id))); e.step = 0; start(e); };
  h['dbt-del'] = el => { if (!confirm('Delete this chain analysis? This can’t be undone.')) return; P.updateP('dbt', l => l.filter(x => x.id !== el.dataset.id), []); rerender(); };
  h['ther-lock'] = () => { P.lock(); rerender(); };
  h['add-ther'] = () => { P.updateP('sessions', l => [{ id: uid(), date: D.today(), takeaway: '', notes: '', practice: '' }, ...l], []); rerender(); body.querySelectorAll('details.entry')[done.length]?.setAttribute('open', ''); };
  h['del-ther'] = el => { if (!confirm('Delete this session’s notes? This can’t be undone.')) return; P.updateP('sessions', l => l.filter(x => x.id !== el.dataset.id), []); rerender(); };
  h['pin-off'] = async () => { if (!confirm('Remove the PIN? Your notes stay on this device, but unencrypted.')) return; await P.removePin(); rerender(); toast('PIN removed'); };
  h['pin-change'] = async () => {
    const a = prompt('New PIN (4 or more digits)'); if (!a) return;
    if (!/^\d{4,}$/.test(a)) { toast('Use 4 or more digits'); return; }
    if (prompt('Type it again') !== a) { toast('The PINs didn’t match'); return; }
    await P.setPin(a); rerender(); toast('PIN changed ✦');
  };
  const setForm = body.querySelector('#pin-set');
  if (setForm) setForm.onsubmit = async e => {
    e.preventDefault(); const a = body.querySelector('#pin1').value, b = body.querySelector('#pin2').value;
    if (!/^\d{4,}$/.test(a)) { toast('Use 4 or more digits'); return; }
    if (a !== b) { toast('The PINs didn’t match'); return; }
    await P.setPin(a); rerender(); toast('PIN set ✦ Therapy is now encrypted on this device');
  };
  body.onchange = e => { const id = e.target.dataset.ther; if (id) P.updateP('sessions', l => l.map(x => (x.id === id ? { ...x, [e.target.dataset.k]: e.target.value } : x)), []); };
}

// ---------- Second income ----------
function income(body, h, rerender) {
  const inc = store.get('income', () => ({ ideas: [], steps: [], entries: [] }));
  const chosen = inc.ideas.find(i => i.chosen);
  const y = D.today().slice(0, 4);
  const total = inc.entries.filter(e => e.date.startsWith(y)).reduce((s, e) => s + e.amount, 0);
  const month = inc.entries.filter(e => e.date.startsWith(D.monthKey(D.today()))).reduce((s, e) => s + e.amount, 0);
  const R = n => `R${Math.round(n).toLocaleString('en-ZA')}`;
  body.innerHTML = `<section class="card stone">
      <div class="row" style="justify-content:space-around;text-align:center">
        <div><div class="big-stat" style="font-size:34px">${R(month)}</div><div class="tiny faint">this month</div></div>
        <div><div class="big-stat" style="font-size:34px">${R(total)}</div><div class="tiny faint">${y} so far</div></div>
      </div>
    </section>
    <section class="card">
      <div class="card-head"><h2>Idea board</h2></div>
      ${inc.ideas.map(i => `<div class="item"><button class="chip" data-act="choose" data-id="${i.id}" aria-pressed="${!!i.chosen}">${i.chosen ? '✦ chosen' : 'choose'}</button><div class="grow"><b>${esc(i.text)}</b></div><button class="icon-btn" data-act="del-idea" data-id="${i.id}" aria-label="Delete">${icons.trash}</button></div>`).join('') || '<p class="small muted">Jot every side-income idea here, no judging. Then choose one to focus on.</p>'}
      <div class="editor-row"><input type="text" id="new-idea" placeholder="An idea…"><button class="btn small" data-act="add-idea">${icons.plus}</button></div>
    </section>
    <section class="card wash">
      <div class="card-head"><h2>Next small steps</h2></div>
      ${chosen ? `<p class="small muted" style="margin-bottom:6px">For: <b>${esc(chosen.text)}</b></p>` : '<p class="small muted">Choose an idea above first.</p>'}
      ${chosen ? inc.steps.filter(s => s.idea === chosen.id).map(s => `<div class="item ${s.done ? 'done' : ''}">${tick(s.done, `data-act="step" data-id="${s.id}" aria-label="${esc(s.text)}"`, 'sm')}<div class="grow"><b>${esc(s.text)}</b></div><button class="icon-btn" data-act="del-step" data-id="${s.id}" aria-label="Delete">${icons.trash}</button></div>`).join('') + `<div class="editor-row"><input type="text" id="new-step" placeholder="Something doable in 30 minutes…"><button class="btn small" data-act="add-step">${icons.plus}</button></div>` : ''}
    </section>
    <section class="card">
      <div class="card-head"><h2>Side income</h2><button class="btn small" data-act="add-inc">${icons.plus} Income</button></div>
      ${inc.entries.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20).map(e => `<div class="entry"><div class="meta"><span>${D.shortDate(e.date)}</span><span class="pill stone">${R(e.amount)}</span><button class="icon-btn" data-act="del-inc" data-id="${e.id}" aria-label="Delete" style="margin-left:auto">${icons.trash}</button></div>${e.note ? `<div class="small">${esc(e.note)}</div>` : ''}</div>`).join('') || '<p class="small muted">Your first Rand will feel amazing ✦</p>'}
    </section>`;
  const save = fn => store.update('income', fn, inc);
  const val = id => document.querySelector(id).value.trim();
  h['add-idea'] = () => { const v = val('#new-idea'); if (!v) return; save(x => { x.ideas.push({ id: uid(), text: v, chosen: !x.ideas.length }); }); rerender(); };
  h['del-idea'] = el => { save(x => { x.ideas = x.ideas.filter(i => i.id !== el.dataset.id); }); rerender(); };
  h.choose = el => { save(x => { x.ideas.forEach(i => (i.chosen = i.id === el.dataset.id)); }); rerender(); };
  h['add-step'] = () => { const v = val('#new-step'); if (!v) return; save(x => { x.steps.push({ id: uid(), idea: chosen.id, text: v, done: false }); }); rerender(); };
  h.step = el => { let on; save(x => { const s = x.steps.find(y => y.id === el.dataset.id); on = s.done = !s.done; }); rerender(); if (on) sparkle(document.querySelector(`[data-act="step"][data-id="${el.dataset.id}"]`)); };
  h['del-step'] = el => { save(x => { x.steps = x.steps.filter(s => s.id !== el.dataset.id); }); rerender(); };
  h['del-inc'] = el => { save(x => { x.entries = x.entries.filter(s => s.id !== el.dataset.id); }); rerender(); };
  h['add-inc'] = () => openSheet(`<h2>Side income</h2><form class="form">
      <div class="two"><label class="f"><span>Amount (R)</span><input type="number" name="amount" min="0" step="1" inputmode="decimal" required></label><label class="f"><span>Date</span><input type="date" name="date" value="${D.today()}"></label></div>
      <label class="f"><span>From</span><input type="text" name="note" placeholder="e.g. first paid client"></label>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn">Save</button></div></form>`, (sheet, close) => {
    sheet.querySelector('form').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target);
      save(x => { x.entries.push({ id: uid(), date: f.get('date') || D.today(), amount: +f.get('amount'), note: f.get('note').trim() }); }); close(); rerender(); toast('Money in ✦ well done'); };
  });
}

// ---------- Finding love: your intention, plus "Old love, new love" (exercise answers stay on this device) ----------
let loveRun = null; // the exercise in progress: { entry, step }
function love(body, h, rerender) {
  if (loveRun && P.isUnlocked()) {
    loveRun.entry.step = loveRun.step;
    const save = () => LM.saveEntry(loveRun.entry);
    drawStep(body, LM.LOVE, loveRun.entry, {
      step: loveRun.step, save,
      go: n => { loveRun.step = n; rerender(); },
      quit: () => { loveRun = null; rerender(); toast('Saved. Pick it up whenever you’re ready'); },
      done: () => {
        const e = loveRun.entry; e.status = 'done'; e.finished = e.finished || D.today();
        if (e.next.trim() && !e.hardId) e.hardId = addHard(e.next.trim(), { from: 'love' }).id;
        save(); loveRun = null; rerender(); toast('Done ✦ that took courage');
      },
    });
    return;
  }
  const l = store.get('love', { intention: '' });
  body.innerHTML = `<section class="card rose stardust" style="text-align:center;padding:30px 22px">
      <span style="display:inline-block;width:56px;color:var(--ink)">${icons.hands}</span>
      <p class="tiny" style="color:var(--violet);margin-top:8px">my intention</p>
      <textarea data-love style="margin-top:12px;font-family:var(--serif);font-style:italic;font-size:21px;text-align:center;background:transparent;border-color:transparent;min-height:140px" placeholder="I am open to a love that feels easy, kind and joyful…">${esc(l.intention)}</textarea>
      <p class="small muted">No pressure. Just a reminder of what you’re open to.</p>
    </section>
    <div id="love-map" class="page"></div>`;
  let t;
  body.oninput = e => { if (!e.target.hasAttribute('data-love')) return; clearTimeout(t); const v = e.target.value; t = setTimeout(() => store.set('love', { intention: v }), 500); };
  const host = body.querySelector('#love-map');
  if (!P.isUnlocked()) { lockedCard(host, rerender, 'Old love, new love is locked'); return; }
  loveMap(host, h, rerender);
}

function loveMap(host, h, rerender) {
  const X = LM.LOVE;
  const list = LM.entries();
  const done = list.filter(e => e.status === 'done');
  const drafts = list.filter(e => e.status !== 'done');
  const oldP = e => e.repeatsText || e.repeats.join(', ') || e.instead || 'Not filled in yet';
  const newP = e => (e.will ? `${e.when ? `When ${esc(e.when)}, ` : ''}I will ${esc(e.will)}${e.instead ? ` instead of ${esc(e.instead)}` : ''}` : 'Not filled in yet. Tap edit to add it.');
  const line = (label, ...v) => { const s = v.flat().filter(x => x && x.trim()).join(' · '); return s ? `<p style="margin-top:4px"><b>${label}:</b> ${esc(s)}</p>` : ''; };
  const n = (e, k) => e.log.filter(x => x.kind === k).length;
  host.innerHTML = `${done.map(e => `<section class="card stardust">
      <div class="tiny faint">my pattern · ${D.niceDate(e.finished)}</div>
      <p class="small muted" style="margin-top:8px">Old</p><p>${esc(oldP(e))}</p>
      <p class="small muted" style="margin-top:10px">New</p><p style="font-family:var(--serif);font-size:20px;line-height:1.35">${newP(e)}</p>
      ${e.dontNeed ? `<p class="small" style="margin-top:10px">✦ To be loved, I don’t need to ${esc(e.dontNeed)}</p>` : ''}
      ${e.boundary ? `<p class="small" style="margin-top:6px"><b>My boundary:</b> ${esc(e.boundary)}</p>` : ''}
      <label class="f" style="margin-top:14px"><span>What happened? (optional)</span><input type="text" data-love-note="${e.id}" placeholder="e.g. Said what I needed, my heart was racing"></label>
      <div class="row wrap" style="margin-top:8px;gap:8px"><button class="btn small soft" data-act="love-saw" data-id="${e.id}">I noticed the old one</button><button class="btn small" data-act="love-new" data-id="${e.id}">I did the new one ✦</button></div>
      <p class="small muted" style="margin-top:8px">Noticed ${n(e, 'saw')}× · did the new one ${n(e, 'new')}×${e.log.length ? ` · <button class="link-btn" data-act="love-undo" data-id="${e.id}">undo last</button>` : ' · noticing counts too'}</p>
      ${e.log.length ? `<details class="more"><summary>My practice</summary>${e.log.slice(0, 20).map(x => `<p class="small" style="margin-top:4px">${D.niceDate(x.date)} · ${x.kind === 'new' ? 'did the new one ✦' : 'noticed the old one'}${x.note ? `: ${esc(x.note)}` : ''}</p>`).join('')}</details>` : ''}
      <details class="more"><summary>All my answers</summary><div class="small">
        ${line('What came with love', e.learned, e.learnedText)}${line('What repeats', e.repeats)}${line('I pick it', e.pick)}${line('I bring it out', e.invite)}${line('I look for proof', e.prove)}${line('When it gets hard', e.hard, e.hardText)}${line('Underneath', e.under, e.underText)}${line('What I need', e.needs)}${[e.want, e.behind, e.deeper].some(Boolean) ? `<p style="margin-top:4px"><b>Want → need:</b> ${[e.want, e.behind, e.deeper].filter(Boolean).map(esc).join(' → ')}</p>` : ''}${line('To the younger me', e.young)}${line('My experiment', e.next)}
      </div></details>
      <div class="row" style="margin-top:8px"><button class="link-btn" data-act="love-edit" data-id="${e.id}">edit</button><button class="link-btn" data-act="love-del" data-id="${e.id}" style="color:var(--ink-soft)">delete</button></div>
    </section>`).join('')}
    <section class="card">
      <div class="tiny faint">exercise · about 15 minutes</div><h2>${esc(X.title)}</h2>
      <p class="small" style="margin-top:6px">${esc(X.intro)}</p>
      ${drafts.map(d => `<div class="item"><div class="grow"><b>Unfinished · ${D.niceDate(d.started)}</b><small>step ${d.step + 1} of ${X.steps.length}</small></div><button class="btn small soft" data-act="love-edit" data-id="${d.id}">Continue</button><button class="icon-btn" data-act="love-del" data-id="${d.id}" aria-label="Delete">${icons.trash}</button></div>`).join('')}
      <button class="btn small" data-act="love-start" style="margin-top:10px">${icons.plus} ${list.length ? 'Map another pattern' : 'Start'}</button>
      <p class="note" style="margin-top:10px">Your answers stay on this device only${P.lockOn() ? ', locked with your Therapy PIN' : '. To lock them, set a PIN under <a href="#/trackers/therapy">Therapy</a>'}.</p>
      <details class="more"><summary>Where this comes from, and when to get help</summary>
        <p class="small">${esc(X.credit)}, in our own words. It isn’t his official exercise. Listen: ${LM.SOURCES.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(t)}</a>`).join(', ')}.</p>
        <p class="small" style="margin-top:6px">It’s for reflection, not a diagnosis or a replacement for therapy. If someone hurts, threatens or controls you, that isn’t your pattern to fix. The free, 24-hour GBV Command Centre is on <a href="tel:0800428428">0800 428 428</a>.</p></details>
    </section>`;
  const start = entry => { loveRun = { entry, step: entry.status === 'done' ? 0 : entry.step || 0 }; rerender(); };
  const log = (kind, msg) => el => {
    const id = el.dataset.id;
    LM.logPractice(id, kind, host.querySelector(`[data-love-note="${id}"]`).value.trim());
    rerender(); toast(msg);
    if (kind === 'new') sparkle(document.querySelector(`[data-act="love-new"][data-id="${id}"]`), 18);
  };
  h['love-start'] = () => start(LM.newEntry());
  h['love-edit'] = el => start(JSON.parse(JSON.stringify(list.find(x => x.id === el.dataset.id))));
  h['love-del'] = el => { if (!confirm('Delete this and its practice log? This can’t be undone.')) return; LM.deleteEntry(el.dataset.id); rerender(); };
  h['love-saw'] = log('saw', 'Noticed ✦ that’s where change starts');
  h['love-new'] = log('new', 'You did the new one ✦');
  h['love-undo'] = el => { const e = list.find(x => x.id === el.dataset.id); LM.undoPractice(e.id, e.log[0].id); rerender(); };
}

// ---------- AI learning log ----------
function ai(body, h, rerender) {
  const list = store.get('ailog', []);
  const done = aiThisWeek();
  const tool = toolOfWeek();
  const mine = store.get('aitools:mine', []);
  body.innerHTML = `${tool ? `<section class="card wash stardust">
      <div class="card-head"><div><div class="tiny faint">AI tool of the week · marketing</div><h2>${esc(tool.name)}</h2></div>${toolStatus(tool.id) === 'tried' ? '<span class="pill sage">tried ✦</span>' : ''}</div>
      <p class="small">${esc(tool.what)}</p>
      <p class="small" style="margin-top:6px"><b>Try this (15 min):</b> ${esc(tool.task)}</p>
      <div class="row wrap" style="margin-top:10px"><a class="btn small soft" href="${esc(tool.url)}" target="_blank" rel="noopener" style="text-decoration:none">Open it</a>
        ${toolStatus(tool.id) === 'tried' ? '' : '<button class="btn small" data-act="ai-tried">I tried it</button><button class="link-btn" data-act="ai-skip">show me another</button>'}</div>
    </section>` : ''}
    <details class="card"><summary style="cursor:pointer"><b>All tools</b> <span class="small muted">· ${AI_TOOLS.length + mine.length} on the list · add your own</span></summary>
      ${[...AI_TOOLS, ...mine].map(t => `<div class="item"><div class="grow"><b>${esc(t.name)}</b><small>${esc(t.what || '')}</small></div><span class="small muted">${toolStatus(t.id) === 'tried' ? 'tried ✦' : toolStatus(t.id) === 'skipped' ? 'skipped' : ''}</span></div>`).join('')}
      <div class="editor-row" style="flex-wrap:wrap;margin-top:10px"><input type="text" id="tool-name" placeholder="Tool name" style="flex:1;min-width:120px"><input type="url" id="tool-url" placeholder="https://…" style="flex:1;min-width:120px"><button class="btn small" data-act="add-tool">${icons.plus}</button></div>
      <p class="note">Tools change fast. Heard about a new one? Add it and it joins the weekly suggestions.</p>
    </details>
    <section class="card wash">
      <h2>What new thing did I learn with AI?</h2>
      <p class="small muted" style="margin-top:4px">${done ? 'This week’s entry is in ✦' : 'One entry a week. What did you try, and how could it help your OLAPLEX brand work?'}</p>
      <form class="form" id="ai-form" style="margin-top:12px">
        <label class="f"><span>What I learned</span><textarea name="learned" required placeholder="e.g. Using Claude to turn sell-in data into a one-page story"></textarea></label>
        <label class="f"><span>How I can use it</span><textarea name="use" placeholder="e.g. Monthly brand reports in half the time"></textarea></label>
        <div><span class="field-label">Tag</span><div class="chips" id="ai-tag">${AI_TAGS.map((t, i) => `<button type="button" class="chip" data-t="${t}" aria-pressed="${i === 0}">${t}</button>`).join('')}</div></div>
        <button class="btn">Save entry</button>
      </form>
    </section>
    <section class="card">${list.map(e => `<div class="entry"><div class="meta"><span>${D.shortDate(e.date)}</span><span class="pill ${e.tag === 'work' ? 'stone' : e.tag === 'personal' ? 'rose' : 'sage'}">${esc(e.tag)}</span><button class="icon-btn" data-act="del-ai" data-id="${e.id}" aria-label="Delete" style="margin-left:auto">${icons.trash}</button></div><div style="margin-top:4px">${esc(e.learned)}</div>${e.use ? `<div class="small muted">→ ${esc(e.use)}</div>` : ''}</div>`).join('') || '<p class="small muted">Your AI learning log will grow here.</p>'}</section>`;
  let tag = AI_TAGS[0];
  body.querySelector('#ai-tag').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; tag = b.dataset.t; body.querySelectorAll('#ai-tag [data-t]').forEach(x => x.setAttribute('aria-pressed', x === b)); };
  body.querySelector('#ai-form').onsubmit = e => {
    e.preventDefault(); const f = new FormData(e.target);
    store.update('ailog', l => [{ id: uid(), date: D.today(), learned: f.get('learned').trim(), use: f.get('use').trim(), tag }, ...l], []);
    rerender(); toast('Learning logged ✦ your brain is compounding');
  };
  h['ai-tried'] = () => { markTried(tool); rerender(); toast('Logged below ✦'); };
  h['ai-skip'] = () => { skipTool(tool); rerender(); };
  h['add-tool'] = () => {
    const name = body.querySelector('#tool-name').value.trim(); if (!name) { toast('Type the tool’s name'); return; }
    let url = body.querySelector('#tool-url').value.trim(); if (url && !/^https?:\/\//.test(url)) url = 'https://' + url;
    addMyTool(name, url || `https://www.google.com/search?q=${encodeURIComponent(name + ' AI')}`, ''); rerender(); toast(`${name} added ✦`);
  };
  h['del-ai'] = el => { store.update('ailog', l => l.filter(x => x.id !== el.dataset.id), []); rerender(); };
}

const PAGES = { reading, adventures, creativity, therapy, income, love, ai };
