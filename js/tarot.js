// Tarot: card faces, drawing, and the 3-card question spread.
import * as store from './store.js';
import * as D from './dates.js';
import { icons } from './icons.js';
import { esc, openSheet, sparkle, uid, toast } from './ui.js';
import { TAROT, SPREADS, REVERSED_HINT } from './defaults.js';

const s = b => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
const SUIT_ART = {
  Wands: s('<path d="M18 42L32 8"/><path d="M30 13c3-1 5 0 6 2M27 20c3-1 5 0 6 2M24 27c-3-1-5 0-6 2"/><path d="M34 5l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>'),
  Cups: s('<path d="M14 8h20c0 10-4 16-10 16S14 18 14 8z"/><path d="M24 24v12M17 40h14M19 36h10"/><path d="M18 12h12"/>'),
  Swords: s('<path d="M24 4v30M18 34h12M24 34v8"/><path d="M21 4l3-2 3 2"/><circle cx="24" cy="43" r="1.5"/>'),
  Pentacles: s('<circle cx="24" cy="24" r="15"/><path d="M24 11l7.6 23.4L11.6 20h24.8L16.4 34.4z"/>'),
};

export const card = id => TAROT.find(c => c.id === id);

export function face(c, rev, cls = '') {
  const art = c.id === 'M21' ? icons.world : c.id === 'M18' ? icons.moon : c.id === 'M17' || c.id === 'M19' ? icons.sparkle
    : c.suit ? SUIT_ART[c.suit] : icons.sparkle;
  return `<div class="tarot-card ${cls}"><div class="frame ${rev ? 'rev' : ''}"><span class="num">${c.num}</span><span class="art">${art}</span><span class="name">${esc(c.name)}</span></div></div>`;
}

/** n different random cards, each with a 25% chance of being reversed */
export function draw(n) {
  const pool = [...TAROT];
  const out = [];
  for (let i = 0; i < n; i++) {
    const c = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    out.push({ id: c.id, rev: Math.random() < 0.25 });
  }
  return out;
}

// gentle, keyword-based reading that helps you learn what each position means
const POS_LINES = {
  Past: 'What’s behind you and still shaping this:',
  Present: 'Where the energy is right now:',
  Future: 'Where this is heading if nothing changes:',
  Situation: 'The heart of the matter:',
  Action: 'What would help you most:',
  Outcome: 'The likely result:',
  Mind: 'Your thoughts:',
  Body: 'Your body and practical life:',
  Spirit: 'Your spirit and intuition:',
  You: 'Your side:',
  'The other': 'Their side:',
  'The connection': 'What lives between you:',
};
export function readingText(spread, cards) {
  const lines = cards.map((x, i) => {
    const c = card(x.id); const pos = spread.positions[i];
    return `<p><b>${pos}: ${esc(c.name)}${x.rev ? ' (reversed)' : ''}.</b> ${POS_LINES[pos] || ''} ${esc(c.keywords)}.${x.rev ? ' Reversed, so this energy may be blocked, delayed or asking to be worked on inside first.' : ''}</p>`;
  });
  const majors = cards.filter(x => x.id.startsWith('M')).length;
  const tail = majors >= 2 ? 'Two or more Major Arcana cards: this is a big-picture moment, so trust the bigger story unfolding.'
    : majors === 0 ? 'No Major Arcana cards: this is about everyday choices, and it’s very much in your hands.'
    : 'One Major Arcana card: that card carries the main lesson here.';
  return lines.join('') + `<p class="muted small" style="margin-top:6px">✦ ${tail}</p>`;
}

/** Open the "Ask the cards" sheet */
export function askSheet(onDone) {
  let spread = SPREADS[0];
  openSheet(`
    <h2>Ask the cards</h2>
    <form class="form" id="ask-form">
      <label class="f"><span>Your question</span><textarea name="q" required placeholder="e.g. What do I need to know about this new project?"></textarea></label>
      <div><span class="field-label">Spread</span><div class="chips" id="spreads">${SPREADS.map((sp, i) => `<button type="button" class="chip" data-sp="${sp.id}" aria-pressed="${i === 0}">${sp.name}</button>`).join('')}</div></div>
      <p class="small muted">Tip: open questions (“what”, “how”) work better than yes/no ones.</p>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">✦ Draw 3 cards</button></div>
    </form>
    <div id="ask-result"></div>`, (sheet, close) => {
    sheet.querySelector('#spreads').onclick = e => {
      const b = e.target.closest('[data-sp]'); if (!b) return;
      spread = SPREADS.find(x => x.id === b.dataset.sp);
      sheet.querySelectorAll('[data-sp]').forEach(x => x.setAttribute('aria-pressed', x === b));
    };
    sheet.querySelector('#ask-form').onsubmit = e => {
      e.preventDefault();
      const q = new FormData(e.target).get('q').trim();
      const cards = draw(3);
      const reading = { id: uid(), date: D.today(), question: q, spread: spread.id, cards, note: '' };
      store.update('tarot:readings', l => [reading, ...l], []);
      e.target.style.display = 'none';
      sheet.querySelector('#ask-result').innerHTML = readingView(reading, true);
      sparkle(sheet.querySelector('.spread'), 16);
      wireNote(sheet, reading.id);
      onDone?.();
    };
  });
}

export function readingView(r, editable = false) {
  const spread = SPREADS.find(x => x.id === r.spread) || SPREADS[0];
  return `<div class="reading">
    <p class="small muted">${D.shortDate(r.date)} · ${spread.name}</p>
    <p style="font-family:var(--serif);font-style:italic;font-size:20px;margin:4px 0 12px">“${esc(r.question)}”</p>
    <div class="spread">${r.cards.map((x, i) => `<div class="center"><div class="tiny" style="margin-bottom:6px;color:var(--violet)">${spread.positions[i]}</div>${face(card(x.id), x.rev)}</div>`).join('')}</div>
    <div class="meaning stack" style="margin-top:14px">${readingText(spread, r.cards)}</div>
    ${editable ? `<label class="f" style="margin-top:12px"><span>What is this telling me?</span><textarea data-note="${r.id}" placeholder="Your own reading…">${esc(r.note || '')}</textarea></label>
      <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" data-close>Done</button></div>`
      : r.note ? `<p class="small" style="margin-top:10px"><b>My reading:</b> ${esc(r.note)}</p>` : ''}
  </div>`;
}

export function wireNote(sheet, id) {
  const ta = sheet.querySelector(`[data-note="${id}"]`);
  const btn = sheet.querySelector('#ask-result [data-close], .reading [data-close]');
  const save = () => store.update('tarot:readings', l => l.map(r => (r.id === id ? { ...r, note: ta.value } : r)), []);
  if (btn) btn.onclick = () => { if (ta) save(); document.getElementById('sheet-root').innerHTML = ''; };
  if (!ta) return;
  let t;
  ta.oninput = () => { clearTimeout(t); t = setTimeout(save, 400); };
}

export { REVERSED_HINT, toast };
