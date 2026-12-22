// DBT relationship pattern finder, built on the exercise template.
// Based on DBT Behaviour Chain Analysis (Marsha Linehan). Entries live in private storage (this device only).
import { esc, uid } from './ui.js';
import { getP } from './private.js';

export const MOMENTS = ['Didn’t reply', 'Cancelled a date', 'Lost interest when they showed interest', 'Chose someone unavailable', 'Ended it early', 'Pulled away when it got close', 'Didn’t go on the date', 'Picked a fight'];
export const VULN = ['Poor sleep', 'Skipped meals', 'Stressed', 'Ill or sore', 'Alcohol', 'A tough week', 'Lonely', 'Hormonal', 'Big day at work'];
export const PROMPTS = ['They showed interest', 'They asked to meet', 'Plans got serious', 'They went quiet', 'A compliment', 'A small criticism', 'Meeting friends or family', 'Saw their texts late'];
export const LINK_KINDS = [['thought', 'Thought'], ['feeling', 'Feeling'], ['body', 'Body sensation'], ['urge', 'Urge']];
export const LINK_TAGS = {
  thought: ['they’ll leave', 'I’m too much', 'not good enough', 'bored once it’s safe', 'they’ll see the real me', 'I’ll get hurt', 'they’re not really interested'],
  feeling: ['anxious', 'scared', 'ashamed', 'sad', 'angry', 'numb', 'bored', 'relieved', 'excited'],
  body: ['tight chest', 'knot in my stomach', 'racing heart', 'heavy', 'restless', 'shut down'],
  urge: ['urge to withdraw', 'urge to test them', 'urge to run', 'urge to shut down', 'urge to over-give', 'urge to check my phone'],
};
const LINK_HINT = { thought: 'e.g. “He’ll get to know me and leave”', feeling: 'e.g. anxious', body: 'e.g. tight chest', urge: 'e.g. urge to pull away' };
export const SKILLS = [
  ['facts', 'Check the Facts', 'Ask: does this feeling fit what actually happened, and how strongly?'],
  ['opposite', 'Opposite Action', 'When the feeling doesn’t fit the facts, do the opposite of the urge (lean in instead of pulling away).'],
  ['wise', 'Wise Mind', 'Pause and find the place where feeling and reason meet before you act.'],
  ['dearman', 'DEAR MAN', 'Ask for what you need: Describe, Express, Assert, Reinforce, stay Mindful, Appear confident, Negotiate.'],
  ['give', 'GIVE', 'Keep the connection: be Gentle, Interested, Validate, use an Easy manner.'],
  ['fast', 'FAST', 'Keep your self-respect: be Fair, no over-Apologising, Stick to your values, be Truthful.'],
  ['soothe', 'Self-soothe', 'Calm your body with your five senses: a warm drink, music, a blanket, a scent you love.'],
  ['tipp', 'TIPP', 'When it’s too much: cold water on your face, quick exercise, paced breathing, relax your muscles.'],
];
export const skillName = id => SKILLS.find(s => s[0] === id)?.[1] || id;

export const newEntry = () => ({ id: uid(), started: new Date().toISOString().slice(0, 10), step: 0, status: 'draft', moment: [], momentText: '', vuln: [], vulnText: '', prompt: [], promptText: '', chain: [], did: '', short: '', long: '', skills: {}, belief: '', for: '', against: '', next: '', hardId: null });

const chipRow = (group, list, picked, extraAttr = '') => `<div class="chips">${list.map(t => `<button type="button" class="chip" data-chip="${group}" data-v="${esc(t)}" aria-pressed="${picked.includes(t)}" ${extraAttr}>${esc(t)}</button>`).join('')}</div>`;
/** chips you can toggle, plus "add your own" */
export function tagStep(body, entry, save, key, list, hint) {
  const draw = () => {
    const all = [...new Set([...list, ...entry[key]])];
    body.querySelector('.tag-host').innerHTML = chipRow(key, all, entry[key]) +
      `<div class="editor-row" style="margin-top:8px"><input type="text" data-own="${key}" placeholder="Add your own"><button type="button" class="btn small ghost" data-own-add="${key}">Add</button></div>`;
  };
  body.insertAdjacentHTML('afterbegin', `<div class="tag-host"></div>`);
  draw();
  body.addEventListener('click', e => {
    const c = e.target.closest(`[data-chip="${key}"]`);
    if (c) { const v = c.dataset.v; entry[key] = entry[key].includes(v) ? entry[key].filter(x => x !== v) : [...entry[key], v]; save(); draw(); }
    if (e.target.closest(`[data-own-add="${key}"]`)) { const i = body.querySelector(`[data-own="${key}"]`); const v = i.value.trim(); if (v && !entry[key].includes(v)) { entry[key].push(v); save(); draw(); } }
  });
  if (hint) body.insertAdjacentHTML('beforeend', `<p class="note">${hint}</p>`);
}

function chainStep(body, entry, save) {
  const draw = () => {
    body.innerHTML = `${entry.chain.map((l, i) => `<div class="card" style="padding:12px;margin:0 0 8px;box-shadow:none;border:1px solid var(--hair)">
        <div class="row between"><span class="pill">${i + 1} · ${LINK_KINDS.find(k => k[0] === l.kind)[1]}</span>
          <span class="row" style="gap:4px">${i ? `<button type="button" class="icon-btn" data-mv="${i}" data-d="-1" aria-label="Move up">↑</button>` : ''}${i < entry.chain.length - 1 ? `<button type="button" class="icon-btn" data-mv="${i}" data-d="1" aria-label="Move down">↓</button>` : ''}<button type="button" class="link-btn" data-rm="${i}">remove</button></span></div>
        <input type="text" data-l="${i}" data-f="text" value="${esc(l.text)}" placeholder="${esc(LINK_HINT[l.kind])}" style="margin-top:8px">
        ${l.kind === 'feeling' ? `<label class="row small" style="margin-top:8px;gap:10px">How strong <input type="range" min="0" max="10" data-l="${i}" data-f="level" value="${l.level ?? 5}" style="flex:1"><b data-lv="${i}">${l.level ?? 5}/10</b></label>` : ''}
        <div style="margin-top:8px">${chipRow('tag-' + i, [...new Set([...LINK_TAGS[l.kind], ...l.tags])], l.tags, `data-link="${i}"`)}</div>
      </div>`).join('') || '<p class="small muted">No links yet. Start with the first thing that went through your head.</p>'}
      <span class="field-label" style="margin-top:6px">Add the next link</span>
      <div class="chips">${LINK_KINDS.map(([k, l]) => `<button type="button" class="chip" data-add="${k}">+ ${l}</button>`).join('')}</div>`;
  };
  draw();
  body.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-add]')) { entry.chain.push({ id: uid(), kind: t.closest('[data-add]').dataset.add, text: '', level: 5, tags: [] }); save(); draw(); body.querySelector(`[data-l="${entry.chain.length - 1}"]`)?.focus(); }
    else if (t.closest('[data-rm]')) { entry.chain.splice(+t.closest('[data-rm]').dataset.rm, 1); save(); draw(); }
    else if (t.closest('[data-mv]')) { const b = t.closest('[data-mv]'); const i = +b.dataset.mv, j = i + +b.dataset.d; [entry.chain[i], entry.chain[j]] = [entry.chain[j], entry.chain[i]]; save(); draw(); }
    else if (t.closest('[data-link]')) { const c = t.closest('[data-link]'); const l = entry.chain[+c.dataset.link]; const v = c.dataset.v; l.tags = l.tags.includes(v) ? l.tags.filter(x => x !== v) : [...l.tags, v]; save(); draw(); }
  });
  body.addEventListener('input', e => {
    const i = e.target.dataset.l; if (i == null) return;
    const f = e.target.dataset.f; entry.chain[+i][f] = f === 'level' ? +e.target.value : e.target.value; save();
    if (f === 'level') body.querySelector(`[data-lv="${i}"]`).textContent = `${e.target.value}/10`;
  });
}

function skillsStep(body, entry, save) {
  const draw = () => {
    body.innerHTML = entry.chain.length ? entry.chain.map((l, i) => {
      const pick = entry.skills[l.id];
      return `<div class="item" style="align-items:flex-start;flex-direction:column;gap:6px">
        <div><span class="pill">${i + 1}</span> <b style="font-weight:500">${esc(l.text || LINK_KINDS.find(k => k[0] === l.kind)[1])}</b>${l.kind === 'feeling' ? ` <span class="small muted">${l.level}/10</span>` : ''}</div>
        <select data-skill="${l.id}"><option value="">Step in here with…</option>${SKILLS.map(([id, n]) => `<option value="${id}" ${pick === id ? 'selected' : ''}>${n}</option>`).join('')}</select>
        ${pick ? `<small class="muted">${esc(SKILLS.find(s => s[0] === pick)[2])}</small>` : ''}
      </div>`;
    }).join('') : '<p class="small muted">Go back a step and add some links to your chain first.</p>';
    body.insertAdjacentHTML('beforeend', `<details class="more" style="margin-top:10px"><summary>What each skill means</summary>${SKILLS.map(([, n, d]) => `<p class="small" style="margin-top:6px"><b>${n}</b>: ${d}</p>`).join('')}</details>`);
  };
  draw();
  body.addEventListener('change', e => { const id = e.target.dataset.skill; if (!id) return; if (e.target.value) entry.skills[id] = e.target.value; else delete entry.skills[id]; save(); draw(); });
}

export const DBT = {
  id: 'dbt-relationships',
  title: 'Relationship pattern finder',
  credit: 'Based on DBT Behaviour Chain Analysis (Marsha Linehan)',
  intro: 'Walk through one moment, link by link, to see what usually happens for you when someone gets close. After two or more, the app shows the pattern that keeps coming back.',
  steps: [
    { title: 'Pick one moment', help: 'A specific time it went the way it usually does. Just one; there’s no wrong choice.', render: (b, e, s) => tagStep(b, e, s, 'moment', MOMENTS), fields: [{ k: 'momentText', label: 'What happened, in a sentence', hint: 'e.g. Didn’t answer his message about Saturday for three days', long: true }] },
    { title: 'What made me more fragile that day?', help: 'Vulnerability factors. Anything that left you running on less.', render: (b, e, s) => tagStep(b, e, s, 'vuln', VULN), fields: [{ k: 'vulnText', label: 'Anything else', hint: 'e.g. Slept 5 hours, long day of store visits' }] },
    { title: 'The prompting event', help: 'The exact moment it started. What did you see, hear or read?', render: (b, e, s) => tagStep(b, e, s, 'prompt', PROMPTS), fields: [{ k: 'promptText', label: 'The moment', hint: 'e.g. He said he’d like to see me again this weekend', long: true }] },
    { title: 'The chain, in order', help: 'Each link is a thought, a feeling (0–10), a body sensation or an urge. Add them in the order they happened. Tap the chips that fit.', render: chainStep },
    { title: 'What I did', fields: [{ k: 'did', label: 'What I did', hint: 'e.g. Left him on read and told myself I’d reply tomorrow', long: true }] },
    { title: 'What happened next', help: 'Consequences. Both are real, and both matter.', fields: [{ k: 'short', label: 'Straight away', hint: 'e.g. Relief, I could breathe again', long: true }, { k: 'long', label: 'Later on', hint: 'e.g. Lonely. Another “it just didn’t work out”', long: true }] },
    { title: 'Where could I step in?', help: 'Pick a link and choose a skill you could use there next time. One is enough.', render: skillsStep },
    { title: 'Check the facts', help: 'The belief underneath, and what actually supports it.', fields: [{ k: 'belief', label: 'The belief underneath', hint: 'e.g. If he really knew me, he’d leave' }, { k: 'for', label: 'Evidence for', hint: 'e.g. My last relationship ended', long: true }, { k: 'against', label: 'Evidence against', hint: 'e.g. My friends know me well and they stay. He’s asked to see me twice.', long: true }] },
    { title: 'One small next step', help: 'Something small and doable. It goes to your Do Hard Things list, where you can tick it off.', fields: [{ k: 'next', label: 'My small step', hint: 'e.g. Reply within a day instead of going quiet' }] },
  ],
};

/** The pattern across finished analyses */
export function patterns(entries) {
  const done = entries.filter(e => e.status === 'done');
  const count = list => { const m = new Map(); list.forEach(v => { const k = String(v).trim(); if (k) m.set(k, (m.get(k) || 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1]); };
  const links = kind => done.flatMap(e => e.chain.filter(l => l.kind === kind).flatMap(l => (l.tags.length ? l.tags : [l.text.toLowerCase()])));
  const out = {
    n: done.length,
    prompts: count(done.flatMap(e => e.prompt)),
    thoughts: count(links('thought')),
    feelings: count(links('feeling')),
    body: count(links('body')),
    urges: count(links('urge')),
    behaviours: count(done.flatMap(e => e.moment)),
    vuln: count(done.flatMap(e => e.vuln)),
    skills: count(done.flatMap(e => Object.values(e.skills))),
  };
  const top = l => l[0]?.[0];
  out.chain = [top(out.prompts), top(out.thoughts), top(out.urges), top(out.behaviours)];
  return out;
}
export const entries = () => getP('dbt', []);
