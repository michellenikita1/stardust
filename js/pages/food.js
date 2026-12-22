// Food: 30 a week · meal plan (4-week rotation) · recipes & themes · shopping list
import * as store from '../store.js';
import * as D from '../dates.js';
import * as F from '../food-model.js';
import { icons, ring } from '../icons.js';
import { esc, tick, sparkle, toast, delegate, head, uid, openSheet } from '../ui.js';
import { SHOP_CATS, MEALS, FOOD30 } from '../food-data.js';
import { packFor, savePack, resetPack, foodBudget, weeklyTarget } from '../packs.js';
import { rand, addSpend } from './budget.js';
import * as PL from '../plants.js';
import { CATS } from '../plants-data.js';
import { GUT_RECIPES, GUT_SAFETY } from '../gut-data.js';
import * as G from '../gut.js';

const TABS = [['30', '30 a week'], ['stats', 'Nutrients'], ['plan', 'Meal plan'], ['recipes', 'Recipes'], ['shop', 'Shopping'], ['gut', 'Gut reset']];
let viewWeek = null;     // rotation week shown in plan/shop
let wsOffset = 0;        // 30-a-week: weeks back from this week
let themeFilter = 'all';

export default function render(root, tab) {
  tab = TABS.some(t => t[0] === tab) ? tab : '30';
  root.innerHTML = `<div class="page">
    ${head('nourish', 'Food')}
    <div class="tabs" role="tablist">${TABS.map(([k, l]) => `<button role="tab" aria-selected="${k === tab}" data-act="tab" data-id="${k}">${l}</button>`).join('')}</div>
    <div id="tab-body" class="page"></div>
  </div>`;
  const body = root.querySelector('#tab-body');
  const h = { tab(el) { location.hash = `#/food/${el.dataset.id}`; } };
  const rerender = () => render(root, tab);
  ({ '30': thirty, stats, plan, recipes, shop, gut: gutTab })[tab](body, h, rerender);
  delegate(root, h);
}

// ================= 30 a week: tap to add =================
let editKg = false;
const undoStack = []; // this session's taps, newest last
const STATUS_PILL = { good: 'sage', mid: 'stone', low: 'rose' };
const fmtN = (v, unit) => (v >= 100 ? Math.round(v) : Math.round(v * 10) / 10) + (unit ? ' ' + unit : '');
const GROUP_CAT = { 'Fruits & vegetables': 'veg', Dairy: 'dairy', Probiotic: 'ferment', Meat: 'animal', 'Herbs & spices': 'herb', 'Nuts & seeds': 'nut', Fillers: 'grain' };
let tapTimer = null, tapId = null;
function weekNav(ws) {
  return `<div class="week-nav">
    <button class="icon-btn" data-act="wk" data-n="-1" aria-label="Previous week">${icons.left}</button>
    <div class="center"><b>${D.weekLabel(ws)}</b><div class="small muted">${wsOffset === 0 ? 'Monday to Sunday · resets every Monday' : '<button class="link-btn" data-act="wk0">back to this week</button>'}</div></div>
    <button class="icon-btn" data-act="wk" data-n="1" aria-label="Next week" ${wsOffset >= 0 ? 'disabled' : ''}>${icons.right}</button>
  </div>`;
}
function wireWeek(h, rerender) {
  h.wk = el => { wsOffset = Math.min(0, wsOffset + +el.dataset.n); rerender(); };
  h.wk0 = () => { wsOffset = 0; rerender(); };
}
/** The food behind a chip label (adds it to your own foods if it isn't on the list yet) */
function chipFood(label, group) {
  return PL.findFood(label) || PL.addCustom(label, GROUP_CAT[group] || 'veg');
}
function thirty(body, h, rerender) {
  const ws = D.addDays(D.weekStart(D.today()), wsOffset * 7);
  const C = PL.weekCount(ws);
  const n = C.score;
  const entries = PL.weekEntries(ws);
  const mine = new Map(), fromMeals = new Set();
  entries.forEach(e => { if (e.src === 'plan') fromMeals.add(e.food.id); else mine.set(e.food.id, (mine.get(e.food.id) || 0) + 1); });
  const groups = F.food30Groups();
  // foods you logged that aren't in your groups (from search, recipes or meals)
  const inGroups = new Set(Object.values(groups).flat().map(l => PL.findFood(l)?.id).filter(Boolean));
  const extra = [...new Map(entries.map(e => [e.food.id, e.food])).values()].filter(f => !inGroups.has(f.id));
  const chip = (label, f, group = '') => {
    const id = f?.id || '';
    const k = mine.get(id) || 0, auto = !k && fromMeals.has(id), on = k > 0 || auto;
    const nc = f && !PL.counts(f);
    return `<button class="chip food ${auto ? 'auto' : ''}" data-act="food" data-label="${esc(label)}" data-group="${esc(group)}" data-id="${id}" aria-pressed="${on}" style="touch-action:manipulation" ${nc ? 'title="Refined: has nutrients but doesn’t count toward 30"' : ''}>${on ? '✦ ' : ''}${esc(label)}${k > 1 ? ` <span style="opacity:.7">×${k}</span>` : ''}${nc ? ' <span class="faint">·0</span>' : ''}</button>`;
  };
  const groupCount = labels => labels.filter(l => { const f = PL.findFood(l); return f && PL.counts(f) && (mine.has(f.id) || fromMeals.has(f.id)); }).length;
  const last = undoStack[undoStack.length - 1];
  const isPast = wsOffset < 0;
  const sundayEvening = D.dow(D.today()) === 6 && new Date().getHours() >= 17 && wsOffset === 0;
  body.innerHTML = `<section class="card wash stardust">
      ${weekNav(ws)}
      <div class="row" style="justify-content:center;margin-top:10px;gap:16px">
        <div style="transform:scale(1.4);transform-origin:center;margin:8px 12px">${ring(Math.min(1, n / 30), String(n))}</div>
        <div><div class="big-stat">${n}<span style="font-size:22px">/30</span></div><div class="small muted">${n >= 30 ? 'Thirty! Your gut is throwing a party ✦' : `${30 - n} more to go`}</div></div>
      </div>
      <p class="note center" style="margin-top:8px">Tap to add · double-tap if you had it again · tap a dark one to take it off</p>
      ${last && last.ws === ws ? `<div class="center" style="margin-top:6px"><button class="btn small ghost" data-act="undo">↶ Undo: ${esc(last.label)}</button></div>` : ''}
      ${sundayEvening ? '<div class="center" style="margin-top:8px"><a class="btn small" href="#/food/stats">✦ Your week’s summary is ready</a></div>' : ''}
    </section>
    <section class="card" style="padding-bottom:10px">
      <input type="search" id="food-q" placeholder="Search foods…" autocomplete="off" enterkeyhint="search" aria-label="Search foods" style="width:100%">
      <div id="food-results" class="chips" style="margin-top:8px"></div>
    </section>
    ${Object.entries(groups).map(([g, labels]) => `<section class="card" data-group-card>
      <div class="card-head"><h2 style="font-size:20px">${esc(g)}</h2><span class="small muted">${groupCount(labels)}/${labels.length}</span></div>
      <div class="chips">${labels.map(l => chip(l, PL.findFood(l), g)).join('')}</div>
    </section>`).join('')}
    ${extra.length ? `<section class="card" data-group-card><div class="card-head"><h2 style="font-size:20px">Also this week</h2><span class="small muted">${extra.filter(PL.counts).length}</span></div>
      <div class="chips">${extra.map(f => chip(f.name, f)).join('')}</div></section>` : ''}
    <details class="card"><summary style="cursor:pointer"><b>Add my own food</b> <span class="small muted">· it joins your list</span></summary>
      <div class="editor-row" style="flex-wrap:wrap;margin-top:10px"><input type="text" id="own-name" placeholder="e.g. Purple sweet potato" style="flex:2;min-width:150px">
        <select id="own-cat" aria-label="Group">${Object.keys(FOOD30).map(g => `<option>${esc(g)}</option>`).join('')}</select>
        <button class="btn small" data-act="own-add">${icons.plus} Add</button></div>
      <p class="note" style="margin-top:4px">Every different whole, mostly whole or fermented food counts as 1, and varieties count separately (red and green apple). Dashed chips came from meals you ticked as eaten.</p>
      ${F.customFoods().length ? `<p class="small muted" style="margin-top:6px">Yours: ${F.customFoods().map(f => `${esc(f.name)} <button class="link-btn" data-act="own-del" data-id="${esc(f.name)}" aria-label="Remove ${esc(f.name)}">×</button>`).join(' · ')}</p>` : ''}
    </details>
    ${isPast ? '' : '<p class="note center" style="margin:4px 0 14px">Nutrients, activity and tips are on the <a href="#/food/stats">Nutrients</a> tab.</p>'}`;

  // search: filters your chips, and finds foods from the full list
  const q = body.querySelector('#food-q'), results = body.querySelector('#food-results');
  q.oninput = () => {
    const v = q.value.trim().toLowerCase();
    body.querySelectorAll('[data-group-card]').forEach(card => {
      let any = false;
      card.querySelectorAll('.chip.food').forEach(c => { const hit = !v || c.dataset.label.toLowerCase().includes(v); c.style.display = hit ? '' : 'none'; any = any || hit; });
      card.style.display = any ? '' : 'none';
    });
    if (!v) { results.innerHTML = ''; return; }
    const shown = new Set([...body.querySelectorAll('[data-group-card] .chip.food')].filter(c => c.style.display !== 'none').map(c => c.dataset.id));
    const found = PL.search(v, 10).filter(f => !shown.has(f.id));
    results.innerHTML = found.map(f => chip(f.name, f)).join('') + (PL.findFood(v) ? '' : `<button class="chip" data-act="own-quick">+ Add “${esc(q.value.trim())}” as my own</button>`);
  };
  q.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); q.blur(); } };

  const keepSearch = () => { const v = q.value; rerender(); const nq = document.querySelector('#food-q'); if (nq && v) { nq.value = v; nq.dispatchEvent(new Event('input')); } };
  const add = (f, label, times = 1) => {
    const wasNew = !C.foods.some(x => x.id === f.id);
    const when = ws === D.weekStart(D.today()) ? D.today() : D.addDays(ws, 6);
    const ids = Array.from({ length: times }, () => PL.logFood(f, when).id);
    undoStack.push({ ws, label: times > 1 ? `${label} ×${times}` : `${label} added`, undo: () => PL.removeEntries(ws, ids) });
    const after = PL.plantScore(ws);
    keepSearch();
    if (wasNew && PL.counts(f)) { sparkle(document.querySelector('.big-stat'), 10); if (after === 30) toast('30 this week ✦✦✦ your microbiome thanks you', 4000); }
  };
  const single = (f, label) => {
    const k = mine.get(f.id) || 0;
    if (k) { const gone = PL.unlogFood(ws, f.id); undoStack.push({ ws, label: `${label} removed`, undo: () => PL.restore(ws, gone) }); keepSearch(); return; }
    if (fromMeals.has(f.id)) { toast('Counted from a meal you ticked ✦ Double-tap if you had it again'); return; }
    add(f, label);
  };
  // one tap toggles; a second tap within ⅓ second means "had it again"
  h.food = el => {
    const label = el.dataset.label;
    const f = el.dataset.id ? PL.food(el.dataset.id) : chipFood(label, el.dataset.group);
    if (!f) return;
    if (tapTimer && tapId === f.id) {
      // double tap: one more portion (or two, if it wasn't on yet: you had it more than once)
      clearTimeout(tapTimer); tapTimer = null;
      const k = mine.get(f.id) || 0, times = k || fromMeals.has(f.id) ? 1 : 2;
      add(f, label, times); toast(`${label} ×${k + times + (fromMeals.has(f.id) && !k ? 1 : 0)} this week`); return;
    }
    clearTimeout(tapTimer); tapId = f.id;
    tapTimer = setTimeout(() => { tapTimer = null; single(f, label); }, 320);
  };
  h.undo = () => { const u = undoStack.pop(); if (u) { u.undo(); toast(`Undone: ${u.label}`); } keepSearch(); };
  wireWeek(h, rerender);
  const addOwn = (name, group) => {
    if (!name) return null;
    const exists = PL.findFood(name);
    if (!F.food30Groups()[group]?.some(l => l.toLowerCase() === name.toLowerCase())) F.addCustomFood(name.replace(/^./, c => c.toUpperCase()), group);
    return exists || PL.addCustom(name, GROUP_CAT[group] || 'veg');
  };
  h['own-add'] = () => { const v = body.querySelector('#own-name').value.trim(); if (!v) return; addOwn(v, body.querySelector('#own-cat').value); toast(`${v} added to your list ✦`); rerender(); };
  h['own-quick'] = () => {
    const v = q.value.trim();
    openSheet(`<h2>Add “${esc(v)}”</h2><p class="small muted">Which group does it belong to?</p>
      <div class="chips" style="margin-top:10px">${Object.keys(FOOD30).map(g => `<button class="chip" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div>
      <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn ghost" data-close>Cancel</button></div>`, (sheet, close) => {
      sheet.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const f = addOwn(v, b.dataset.g); close(); if (f) add(f, f.name); else rerender(); });
    });
  };
  h['own-del'] = el => { if (!confirm(`Remove ${el.dataset.id} from your list?`)) return; F.removeCustomFood(el.dataset.id); rerender(); };
}

// ================= Nutrients: weekly summary & tips =================
function stats(body, h, rerender) {
  const ws = D.addDays(D.weekStart(D.today()), wsOffset * 7);
  const isDone = wsOffset < 0 || (D.dow(D.today()) === 6 && new Date().getHours() >= 17);
  body.innerHTML = `<section class="card wash stardust">${weekNav(ws)}</section>
    <section class="card"><div class="card-head"><div><div class="tiny faint">${isDone ? 'weekly summary' : 'week so far'}</div><h2 style="font-size:20px">Nutrients & activity</h2></div><span class="pill">${PL.plantScore(ws)}/30</span></div>
    ${summaryHtml(ws)}</section>`;
  wireWeek(h, rerender);
  h['kg-edit'] = () => { editKg = true; rerender(); body.querySelector('#body-kg')?.focus(); };
  body.onchange = e => {
    if (e.target.id === 'body-kg') { const b = PL.body(); b.weight = +e.target.value || null; PL.saveBody(b); editKg = false; rerender(); }
  };
}

function tipsHtml(ws, S) {
  const tips = PL.habitTips(ws, S);
  return tips.length ? `<div style="margin-top:14px"><span class="field-label">Tips from your week</span>${tips.map(t => `<p class="small" style="margin-top:6px"><b>${esc(t.t)}:</b> ${esc(t.x)}</p>`).join('')}</div>` : '';
}
function summaryHtml(ws) {
  const S = PL.summary(ws, { exclude: store.get('gut:exclude', []) });
  const low = S.rows.filter(r => r.status === 'low');
  const act = S.act;
  const hikeFood = GUT_RECIPES.filter(r => r.tags.includes('hike')).slice(0, 3).map(r => r.name);
  const recovery = GUT_RECIPES.filter(r => r.tags.includes('recovery')).slice(0, 2).map(r => r.name);
  return `<div class="item" style="border-top:0"><span class="ico">${icons.dice}</span><div class="grow"><b>${esc(act.label)}</b><small>${act.level === 'active' ? 'An active week' : act.level === 'light' ? 'A lighter week' : 'A steady week'} · from your Fitness log${act.hikes.length && !act.km ? ' · add km to a hike for distance' : ''}</small></div></div>
    <p class="small" style="margin-top:6px">${S.kg ? `Protein target used: <b>${S.perKg} g per kg</b> × ${S.kg} kg = <b>${Math.round(S.proteinDay)} g a day</b> (${S.act.level} week: 0.8 light, 1.0 steady, 1.2 active).` : `This week calls for <b>${S.perKg} g protein per kg</b>. Add your weight below to turn that into grams; until then the general 46 g a day is used.`} <button class="link-btn" data-act="kg-edit">${S.kg ? 'change weight' : ''}</button></p>
    ${S.kg && !editKg ? '' : `<label class="f" style="max-width:220px;margin-top:6px"><span>My weight (kg) · this device only</span><input type="number" id="body-kg" min="30" max="200" step="0.5" inputmode="decimal" value="${S.kg || ''}"></label>`}
    ${act.longHike ? `<div class="nudge lav" style="margin-top:10px"><b>Fuel and recover ✦</b> Long hike this week. Before and during: carbs and fluids (oats, banana, dates, a sourdough sandwich; sip water often, more in the heat). After: protein within a couple of hours (eggs, yoghurt or kefir, chicken, lentils) plus carbs to refill.${hikeFood.length ? ` Packable: ${hikeFood.map(esc).join(', ')}.` : ''}${recovery.length ? ` Recovery dinners: ${recovery.map(esc).join(', ')}.` : ''}</div>` : ''}
    <p class="small muted" style="margin-top:10px">${S.days < 7 ? `Compared with what you need for the ${S.days} day${S.days > 1 ? 's' : ''} so far this week.` : 'Compared with what you need for the whole week.'}</p>
    <div style="margin-top:6px">${S.rows.map(r => `<div class="row small" style="gap:8px;padding:5px 0;border-top:1px solid var(--hair)"><span style="width:96px">${r.label}</span><div class="bar grow"><i style="width:${Math.min(100, r.ratio * 100)}%"></i></div><span class="muted" style="width:96px;text-align:right">${fmtN(r.total, r.unit)}<span class="faint"> / ${fmtN(r.target, '')}</span></span><span class="pill ${STATUS_PILL[r.status]}" style="width:86px;text-align:center">${PL.STATUS_LABEL[r.status]}</span></div>`).join('')}</div>
    ${low.length ? `<div style="margin-top:12px"><span class="field-label">To boost next week</span>${low.map(r => `<p class="small" style="margin-top:4px"><b>${r.label} low:</b> ${r.ideas.map(esc).join(', ')}${r.k === 'iron' ? ', with a vitamin C food at the same meal (citrus, peppers, tomato)' : ''}${r.k === 'calcium' ? ' (dairy or calcium-set tofu helps most)' : ''}.</p>`).join('')}</div>` : ''}
    <div class="two" style="margin-top:12px">
      <div><span class="field-label">Toward 30</span><b>${S.count.score}</b> <span class="small muted">different foods · ${S.portions} portions</span></div>
      <div><span class="field-label">Best · weakest</span><span class="small">${S.best?.label} · ${S.weakest?.label}</span></div>
    </div>
    ${tipsHtml(ws, S)}
    <p class="note" style="margin-top:12px">Estimates based on standard portions, not medical advice. It only counts what you log, so a quiet logging week looks low. Vitamin D and B12 are hard to get from plants alone: vitamin D mostly comes from sunlight, oily fish and eggs, and B12 from animal foods or fortified foods, so ask your doctor before supplementing. Nutrient values: USDA FoodData Central. Targets: ${esc(PL.DRI_SOURCE)}</p>`;
}

// ================= Gut Reset Week =================
const NOTICE = [
  ['Days 1–4', 'Possibly more gas or bloating as fibre and ferments go up. It usually settles.'],
  ['Week 1–2', 'Changes in how regular you are. Sometimes fewer sugar cravings, and feeling fuller for longer.'],
  ['Weeks 2–4', 'Some people notice steadier energy and less bloating.'],
  ['Longer term', 'Gut changes build over weeks to months, and fade if old habits come back. One week is a start, not a cure.'],
];
function gutTab(body, h, rerender) {
  const plan = G.getPlan();
  const ex = G.excluded();
  const thisWs = D.weekStart(D.today());
  if (!plan) {
    body.innerHTML = `<section class="card wash stardust">
        <h2>Gut Reset Week</h2>
        <p class="small" style="margin-top:6px">Seven days of real, full meals: breakfast, lunch, dinner and a snack, with 30+ different plants, lots of fibre, and a fermented food every day. Weekday meals take 30 minutes or less. Saturday has a packable hike lunch and a recovery dinner.</p>
        <p class="small" style="margin-top:6px">This isn’t a detox: no juices, fasting or cutting calories. Enough energy and protein for your training and hikes.</p>
        <div class="row wrap" style="margin-top:12px"><button class="btn small" data-act="gut-start" data-ws="${thisWs}">Start this week</button><button class="btn small soft" data-act="gut-start" data-ws="${D.addDays(thisWs, 7)}">Start next Monday</button></div>
      </section>${gutFermentsHtml(ex)}${gutExcludeHtml(ex)}`;
    wireGut(h, rerender, null);
    return;
  }
  const C = G.check(plan);
  const S = G.shopping(plan);
  const prep = G.prepPlan(plan);
  const today = D.today();
  const inWeek = today >= plan.start && today <= D.addDays(plan.start, 6);
  const dayN = d => G.DAYS7.indexOf(d) + 1;
  const fermentTip = d => dayN(d) <= 3 ? 'Ferment: start small, about 1 tbsp today' : dayN(d) <= 5 ? 'Ferment: build up to 2–3 tbsp (or a small glass of kefir)' : 'Ferment: a full portion if your tummy is happy';
  const cks = G.checkins();
  body.innerHTML = `<section class="card wash stardust">
      <div class="card-head"><div><div class="tiny faint">gut reset week</div><h2>${D.weekLabel(plan.start)}</h2></div>${inWeek ? `<span class="pill">day ${G.DAYS7.indexOf(G.DAYS7[D.dow(today)]) + 1} of 7</span>` : ''}</div>
      <div class="two" style="margin-top:8px">
        <div><div class="big-stat">${PL.fmtScore(C.plants)}</div><div class="small muted">different foods in the plan${C.plants >= 30 ? ' ✦' : ''}</div></div>
        <div><div class="big-stat">${7 - C.noFerment.length}<span style="font-size:22px">/7</span></div><div class="small muted">days with a ferment</div></div>
      </div>
      ${C.empty.length || C.noFerment.length || C.plants < 30 ? `<div class="nudge" style="margin-top:10px;background:rgba(224,184,182,.35)">${C.empty.length ? `<b>No recipe left for:</b> ${C.empty.join(', ')}. With the foods you don’t eat, there isn’t another option in the recipe bank, so I’ve left it empty instead of repeating a meal a third time. Plan your own meal there, or take something off your “don’t eat” list.<br>` : ''}${C.noFerment.length ? `<b>No ferment on:</b> ${C.noFerment.join(', ')}. Add a spoon of sauerkraut, a glass of kefir or plain amasi.<br>` : ''}${C.plants < 30 ? `<b>${C.plants} different foods</b>: a little under 30. Swap a meal or two for more variety.` : ''}</div>` : ''}
      <div class="row wrap" style="margin-top:12px"><button class="btn small ghost" data-act="gut-rebuild">Rebuild the week</button><button class="link-btn" data-act="gut-end">end this plan</button></div>
    </section>
    ${G.DAYS7.map((d, i) => {
      const date = G.dayDate(plan, d), isToday = date === today;
      const ck = cks[date] || {};
      return `<details class="card ${isToday ? 'stone' : ''}" ${isToday || (!inWeek && i === 0) ? 'open' : ''}>
        <summary style="cursor:pointer;list-style:none"><div class="row between"><h2 style="font-size:20px">${D.DOW_LONG[i]}${isToday ? ' <span class="pill">today</span>' : ''}</h2><span class="small muted">${D.niceDate(date)}</span></div></summary>
        <p class="note" style="margin-top:6px">${fermentTip(d)}${d === 'sat' ? ' · hike day: pack lunch, recovery dinner' : ''}${d === 'sun' ? ' · prep day for next week' : ''}</p>
        ${G.SLOTS.map(([s, label]) => {
          const r = G.recipe(plan.days[d][s]);
          return `<div class="item"><button class="grow" data-act="gut-view" data-day="${d}" data-slot="${s}" style="background:none;border:0;text-align:left;padding:0" ${r ? '' : 'disabled'}>
              <small class="tiny faint">${label}</small><b>${r ? esc(r.name) : '<span class="faint">no option left</span>'}</b>${r ? `<small>${r.mins} min · ${G.plantsOf(r).length} foods${r.ferment ? ` · <span style="color:var(--violet)">${esc(r.ferment)}</span>` : ''}${r.tags.includes('hike') && d === 'sat' ? ' · packable' : ''}${r.tags.includes('recovery') && d === 'sat' ? ' · recovery' : ''}</small>` : ''}</button>
            <button class="link-btn" data-act="gut-swap" data-day="${d}" data-slot="${s}" style="font-size:12.5px">swap</button></div>`;
        }).join('')}
        ${inWeek && date <= today ? `<div style="margin-top:10px"><span class="field-label">How did today feel? (1–5)</span>
          ${G.CHECK.map(([k, l, inv]) => `<div class="row small" style="gap:8px;margin-top:4px"><span style="width:84px">${l}</span><div class="chips" style="gap:4px">${[1, 2, 3, 4, 5].map(v => `<button class="chip" data-act="gut-ck" data-date="${date}" data-k="${k}" data-v="${v}" aria-pressed="${ck[k] === v}" style="padding:4px 10px">${v}</button>`).join('')}</div></div>`).join('')}
          <p class="note" style="margin-top:4px">1 = low, 5 = great. For bloating, 5 = none at all.</p></div>` : ''}
      </details>`;
    }).join('')}
    ${gutChartHtml(plan, cks)}
    <details class="card"><summary style="cursor:pointer"><b>Shopping list</b> <span class="small muted">· by aisle · ${rand(S.total)}</span></summary>
      <p class="small" style="margin-top:8px">About <b>${rand(S.total)}</b> at the till in whole packs. About ${rand(S.keeps)} of that is packs that keep (oats, seeds, spices, peanut butter, frozen fish), which you’ll still have for the weeks after.</p>
      ${Object.entries(SHOP_CATS).filter(([k]) => S.groups[k]?.length).map(([k, label]) => `<span class="field-label" style="margin-top:12px">${label}</span>
        ${S.groups[k].map(i => `<div class="item"><div class="grow"><b>${esc(i.name)} <span class="muted" style="font-weight:400">· ${i.pack ? `${i.packs} × ${esc(i.pack.label)}` : esc(i.amount)}</span></b><small>uses ${esc(i.amount)}${i.pack && i.left >= 0.15 * i.pack.size ? ` · <span style="color:var(--violet)">${esc(F.leftLabel(i.left, i.pack))}</span>` : ''} · ${i.uses.slice(0, 3).map(esc).join(', ')}${i.uses.length > 3 ? '…' : ''}</small></div>${i.cost ? `<span class="small">${rand(i.cost)}</span>` : ''}</div>`).join('')}`).join('')}
      <p class="note" style="margin-top:8px">Whole packs at your pack prices (tap a price on the Shopping tab to change it). Once the week has 30 different foods, the plan picks meals that use up packs you’re already buying. Easy to find at Woolworths, Pick n Pay or Checkers.</p>
      <button class="btn small ghost" data-act="gut-copy" style="margin-top:8px">Copy list</button>
    </details>
    <details class="card"><summary style="cursor:pointer"><b>Sunday prep plan</b> <span class="small muted">· ${prep.length} things</span></summary>
      <ol class="small" style="margin:10px 0 0 18px;line-height:1.6">
        ${G.jars().length ? '' : '<li><b>Start a ferment</b> (fermented carrots are the easiest first one). It’s ready in 5–10 days, so it’ll be ready for next week; until then, use shop-bought kefir, amasi, live yoghurt or fridge sauerkraut.</li>'}
        ${prep.map(p => `<li><b>${esc(p.name)}:</b> ${esc(p.prep)}</li>`).join('')}
        <li>Wash and chop salad veg and herbs; store in a box with a paper towel.</li>
      </ol>
    </details>
    ${gutFermentsHtml(ex)}
    <details class="card"><summary style="cursor:pointer"><b>What you might notice</b> <span class="small muted">· everyone is different</span></summary>
      ${NOTICE.map(([t, x]) => `<p class="small" style="margin-top:8px"><b>${t}:</b> ${x}</p>`).join('')}
      <div class="nudge" style="margin-top:10px;background:rgba(224,184,182,.35)"><b>See a doctor</b> for severe pain, diarrhoea that doesn’t stop, blood, or headaches, flushing or itching after eating ferments.</div>
    </details>
    ${gutExcludeHtml(ex)}
    <p class="note center" style="margin:6px 0 14px">Want brand-new recipes written around the foods you don’t eat? A paid option like the Claude API could do that. This app sticks to its free recipe bank.</p>`;
  wireGut(h, rerender, plan);
}
function gutChartHtml(plan, cks) {
  const dates = G.DAYS7.map(d => G.dayDate(plan, d));
  if (!dates.some(dt => cks[dt])) return '';
  const fit = store.get(`fit:${plan.start}`, []);
  const W = 300, H = 120, bw = W / 7;
  const colours = ['var(--violet)', 'var(--neon)', '#8FA889', '#D49AAB', '#C9B8E8'];
  const lines = G.CHECK.map(([k], j) => {
    const pts = dates.map((dt, i) => cks[dt]?.[k] ? `${i * bw + bw / 2},${H - 10 - (cks[dt][k] - 1) * ((H - 30) / 4)}` : null).filter(Boolean);
    return pts.length ? `<polyline points="${pts.join(' ')}" fill="none" stroke="${colours[j]}" stroke-width="2"/>${pts.map(p => `<circle cx="${p.split(',')[0]}" cy="${p.split(',')[1]}" r="2.5" fill="${colours[j]}"/>`).join('')}` : '';
  }).join('');
  return `<section class="card">
    <div class="card-head"><h2 style="font-size:20px">Your 7 days</h2></div>
    <svg viewBox="0 0 ${W} ${H + 30}" style="width:100%;height:auto" role="img" aria-label="Daily check-in scores">
      ${[1, 2, 3, 4, 5].map(v => `<line x1="0" x2="${W}" y1="${H - 10 - (v - 1) * ((H - 30) / 4)}" y2="${H - 10 - (v - 1) * ((H - 30) / 4)}" stroke="rgba(43,42,46,.08)"/>`).join('')}
      ${lines}
      ${dates.map((dt, i) => { const mins = fit.filter(s => s.date === dt).reduce((a, s) => a + (+s.duration || 0), 0); return `<text x="${i * bw + bw / 2}" y="${H + 8}" font-size="9" text-anchor="middle" fill="currentColor" opacity=".6">${D.DOW_SHORT[i]}</text>${mins ? `<text x="${i * bw + bw / 2}" y="${H + 22}" font-size="8.5" text-anchor="middle" fill="var(--violet)">${fit.some(s => s.date === dt && s.activity === 'Hike') ? 'hike' : mins + 'm'}</text>` : ''}`; }).join('')}
    </svg>
    <div class="row wrap small" style="gap:12px;margin-top:6px">${G.CHECK.map(([, l], j) => `<span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${colours[j]};margin-right:4px"></span>${l}</span>`).join('')}</div>
    <p class="note" style="margin-top:6px">Scores 1–5 (bloating: 5 = none). Under each day: your activity from the Fitness log.</p>
  </section>`;
}
function gutFermentsHtml(ex) {
  const jars = G.jars();
  return `<details class="card"><summary style="cursor:pointer"><b>Ferments to make at home</b> <span class="small muted">· ${jars.length ? `${jars.length} jar${jars.length > 1 ? 's' : ''} going` : 'start with carrots'}</span></summary>
    ${jars.map(j => { const ready = D.today() >= j.from; return `<div class="item"><div class="grow"><b>${esc(j.name)}</b><small>started ${D.niceDate(j.start)} · ready around ${D.niceDate(j.from)}${j.to !== j.from ? `–${D.niceDate(j.to)}` : ''}${ready ? ' · <span style="color:var(--violet)">taste it now</span>' : ''}</small></div><button class="link-btn" data-act="jar-del" data-id="${j.id}">done</button></div>`; }).join('')}
    ${G.ferments().map(f => {
      const blocked = G.usesExcluded({ ingredients: f.ingredients }, ex);
      return `<details class="entry" style="margin-top:6px"><summary style="cursor:pointer;list-style:none"><div class="row between"><b style="font-weight:500">${esc(f.name)}${f.first ? ' <span class="pill sage">best first ferment</span>' : ''}${f.optional ? ' <span class="pill">optional</span>' : ''}</b><span class="small faint">${f.ready[1] <= 1 ? 'overnight' : `${f.ready[0]}–${f.ready[1]} days`}</span></div>${blocked ? '<div class="small muted">has a food you don’t eat</div>' : ''}</summary>
        <div class="small" style="margin-top:8px">
          <p><b>Makes:</b> ${esc(f.makes)} · ${esc(f.time)}</p>
          <p style="margin-top:6px"><b>You need:</b> ${f.equipment.map(esc).join(', ')}</p>
          <p style="margin-top:6px"><b>Ingredients:</b> ${f.ingredients.map(([n, q, u]) => `${esc(n)} ${q}${u ? ' ' + esc(u) : ''}`).join(', ')}</p>
          <ol style="margin:6px 0 0 18px;line-height:1.55">${f.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
          <p style="margin-top:6px"><b>Ready when:</b> ${esc(f.readyHow)}</p>
          <p style="margin-top:6px"><b>Keeping it:</b> ${esc(f.store)}</p>
          <p style="margin-top:6px"><b>Or buy it:</b> ${esc(f.shopBought)}</p>
          <div class="nudge" style="margin-top:8px"><b>Safety</b><ul style="margin:4px 0 0 16px">${GUT_SAFETY.slice(0, 6).map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>
          ${blocked ? '' : `<button class="btn small soft" data-act="jar-start" data-id="${f.id}" style="margin-top:8px">I started a jar today</button>`}
        </div></details>`;
    }).join('')}
  </details>`;
}
function gutExcludeHtml(ex) {
  return `<details class="card"><summary style="cursor:pointer"><b>Foods I don’t eat</b> <span class="small muted">· ${ex.length || 'none yet'}</span></summary>
    <p class="small muted" style="margin-top:8px">Tap any ingredient on a recipe to add it here. Meals with it are swapped for another recipe in the same slot.</p>
    <div class="chips" style="margin-top:8px">${ex.map(x => `<button class="chip" data-act="gut-inc" data-id="${esc(x)}">${esc(x)} ×</button>`).join('') || ''}</div>
    <div class="editor-row" style="margin-top:8px"><input type="text" id="gut-ex" placeholder="e.g. Mushrooms"><button class="btn small" data-act="gut-ex-add">Add</button></div>
  </details>`;
}
function gutRecipeSheet(plan, d, s, rerender) {
  const r = G.recipe(plan.days[d][s]); if (!r) return;
  const date = G.dayDate(plan, d);
  openSheet(`<h2>${esc(r.name)}</h2>
    <p class="small muted">${r.mins} min${r.ferment ? ` · ferment: ${esc(r.ferment)}` : ''}${r.tags.includes('hike') ? ' · packs well for a hike' : ''}${r.tags.includes('recovery') ? ' · recovery meal' : ''}</p>
    <span class="field-label" style="margin-top:12px">Ingredients <span class="faint" style="text-transform:none;letter-spacing:0">· tap one you don’t eat</span></span>
    <div class="chips">${r.ingredients.map(i => `<button class="chip" data-ex="${esc(i.name)}">${esc(i.name)} <span class="faint">${i.qty ? Math.round(i.qty * 100) / 100 : ''}${i.unit ? ' ' + esc(i.unit) : ''}</span></button>`).join('')}</div>
    <span class="field-label" style="margin-top:12px">Steps</span>
    <ol class="small" style="margin:0 0 0 18px;line-height:1.6">${r.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
    ${r.prep ? `<p class="small" style="margin-top:8px"><b>Sunday prep:</b> ${esc(r.prep)}</p>` : ''}
    <p class="small" style="margin-top:8px"><b>Counts toward 30 (${G.plantsOf(r).length}):</b> ${G.plantsOf(r).map(f => esc(f.name)).join(', ')}</p>
    <div class="row wrap" style="margin-top:14px;justify-content:space-between"><button class="btn small ghost" data-swap>Swap this meal</button><div class="row"><button class="btn ghost small" data-close>Close</button><button class="btn small" data-log>Log this meal</button></div></div>`, (sheet, close) => {
    sheet.querySelector('[data-log]').onclick = () => {
      const when = date <= D.today() && date >= D.weekStart(D.today()) ? date : D.today();
      const n = PL.logMeal(r.ingredients.map(i => i.name), when, 'gut');
      close(); toast(`${n} foods logged to your 30 ✦`);
    };
    sheet.querySelector('[data-swap]').onclick = () => { const x = G.swap(d, s); close(); rerender(); toast(x ? `Swapped for ${x.name}` : 'No other recipe fits this slot'); };
    sheet.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => {
      const name = b.dataset.ex;
      if (!confirm(`Add ${name} to “foods I don’t eat”? Meals with it will be swapped.`)) return;
      const res = G.exclude(name); close(); rerender();
      toast(res ? `${name} excluded · ${res.swapped} meal${res.swapped === 1 ? '' : 's'} swapped${res.empty.length ? ` · ${res.empty.length} slot${res.empty.length > 1 ? 's' : ''} with no option` : ''}` : `${name} excluded`);
    });
  });
}
function wireGut(h, rerender, plan) {
  h['gut-start'] = el => { const res = G.build({ start: el.dataset.ws }); rerender(); toast(`Your week is ready ✦ ${PL.fmtScore(res.plants)} plants`); };
  h['gut-rebuild'] = () => { if (!confirm('Rebuild the whole week? Meals you swapped by hand will change.')) return; const res = G.build({ start: plan.start }); rerender(); toast(`Rebuilt ✦ ${PL.fmtScore(res.plants)} plants`); };
  h['gut-end'] = () => { if (!confirm('End this Gut Reset Week plan? Your check-ins, jars and “don’t eat” list stay.')) return; store.set('gut:plan', null); rerender(); };
  h['gut-view'] = el => gutRecipeSheet(plan, el.dataset.day, el.dataset.slot, rerender);
  h['gut-swap'] = el => { const x = G.swap(el.dataset.day, el.dataset.slot); rerender(); toast(x ? `Swapped for ${x.name}` : 'No other recipe fits this slot'); };
  h['gut-ck'] = el => { G.setCheck(el.dataset.date, el.dataset.k, +el.dataset.v); rerender(); };
  h['gut-inc'] = el => { G.include(el.dataset.id); if (G.getPlan()) G.build({ keep: true }); rerender(); toast(`${el.dataset.id} is back on the menu`); };
  h['gut-ex-add'] = () => { const i = document.querySelector('#gut-ex'); const v = i.value.trim(); if (!v) { i.focus(); return; } const res = G.exclude(v); rerender(); toast(res ? `${v} excluded · ${res.swapped} meal${res.swapped === 1 ? '' : 's'} swapped` : `${v} added`); };
  h['jar-start'] = el => { const j = G.startJar(el.dataset.id); rerender(); toast(`Jar started ✦ ready around ${D.niceDate(j.from)}. You’ll get a nudge to check it.`); };
  h['jar-del'] = el => { if (!confirm('Finished with this jar?')) return; G.removeJar(el.dataset.id); rerender(); };
  h['gut-copy'] = async () => {
    const S = G.shopping(plan);
    const text = Object.entries(SHOP_CATS).filter(([k]) => S.groups[k]?.length).map(([k, label]) => `${label}\n` + S.groups[k].map(i => `• ${i.name} (${i.pack ? `${i.packs} × ${i.pack.label}` : i.amount})`).join('\n')).join('\n\n');
    try { await navigator.clipboard.writeText('Gut Reset Week shopping\n\n' + text); toast('Copied ✦'); } catch { toast('Couldn’t copy on this device'); }
  };
}

// ================= Meal plan =================
function plan(body, h, rerender) {
  const t = D.today();
  const cur = F.rotationWeek(t);
  const rw = viewWeek || cur;
  const isCur = rw === cur;
  const ws = D.weekStart(t);
  const eaten = F.mealsEaten(ws);
  const themes = F.getThemes();
  const theme = F.weekTheme(rw);
  const covers = F.planCovers(rw);
  const todayCode = F.dayCode(t);
  const P = F.getPlan(rw);

  body.innerHTML = `<section class="card wash">
      <div class="segmented" style="grid-template-columns:repeat(4,1fr)" role="group" aria-label="Rotation week">
        ${[1, 2, 3, 4].map(n => `<button data-act="rw" data-n="${n}" aria-pressed="${n === rw}"><b>Week ${n}</b><span>${n === cur ? 'this week' : esc(themes.find(x => x.id === F.weekTheme(n))?.name || '')}</span></button>`).join('')}
      </div>
      <div class="row wrap" style="margin-top:12px">
        <label class="f grow"><span>Theme for week ${rw}</span><select data-f="theme">${['', ...themes.map(x => x.id)].map(id => `<option value="${id}" ${id === (theme || '') ? 'selected' : ''}>${id ? esc(themes.find(x => x.id === id).name) : 'No theme'}</option>`).join('')}</select></label>
        <button class="btn small soft" data-act="fill" style="align-self:flex-end">✦ Fill week from theme</button>
      </div>
      <p class="small muted" style="margin-top:10px">Can’t find something at the shops? Tap <b>can’t get</b> next to it on the Shopping tab to leave it out, swap it, or change the meals that need it.</p>
      <p class="small muted" style="margin-top:6px">This plan uses <b>${covers.size}</b> different foods from your 30 list${covers.size >= 30 ? ' ✦' : ''}. Dinners make two portions: tonight, plus tomorrow’s lunch.</p>
      ${(() => { const S = F.shopPlan(rw); return `<p class="small" style="margin-top:6px">This week’s shop: <b>${rand(S.till)}</b> in whole packs · 4-week average <b>${rand(S.avg)}</b> of your ${rand(S.target)} budget${S.avg > S.target ? ` <span style="color:var(--violet)">(${rand(S.avg - S.target)} over)</span>` : ' ✦'}${S.leftovers.length ? ` · ${S.leftovers.length} thing${S.leftovers.length > 1 ? 's' : ''} to use up` : ''}.</p>`; })()}
      ${budgetButtons(rw)}
      <details class="more"><summary>Rotation out of step?</summary><div class="row wrap" style="margin-top:6px"><span class="small">This week is really:</span>${[1, 2, 3, 4].map(n => `<button class="chip" data-act="setcur" data-n="${n}" aria-pressed="${n === cur}">Week ${n}</button>`).join('')}</div></details>
    </section>
    ${unavailableCard(rw, F.wsForRotation(rw))}
    ${F.DAYS.map((day, i) => {
      const isToday = isCur && day === todayCode;
      return `<section class="card ${isToday ? 'stone' : ''}">
        <div class="card-head"><h2 style="font-size:20px">${D.DOW_LONG[i]}${isToday ? ' <span class="pill">today</span>' : ''}</h2></div>
        ${MEALS.map(([slot, label]) => {
          const name = F.slotLabel(rw, day, slot);
          const on = isCur && !!eaten[`${day}-${slot}`];
          const r = F.slotRecipe(rw, day, slot);
          return `<div class="item ${on ? 'done' : ''}">
            ${isCur ? tick(on, `data-act="eat" data-day="${day}" data-slot="${slot}" aria-label="Ate ${label}" ${name ? '' : 'disabled style="opacity:.3"'}`, 'sm') : ''}
            <button class="grow" data-act="slot" data-day="${day}" data-slot="${slot}" style="background:none;border:0;text-align:left;padding:0">
              <small class="tiny faint">${label}</small><b>${name ? esc(name) : '<span class="faint">+ choose</span>'}</b>${r?.fav ? '<small style="color:var(--violet)">♥ favourite</small>' : ''}
            </button>
            ${r ? `<button class="icon-btn" data-act="view" data-id="${r.id}" aria-label="View recipe">${icons.book.replace('<svg', '<svg style="width:20px;height:20px"')}</button>` : ''}
          </div>`;
        }).join('')}
      </section>`;
    }).join('')}
    <p class="small muted center">Weekends are free ✦ tick your 30 as you go.</p>`;

  h.rw = el => { viewWeek = +el.dataset.n; rerender(); };
  wireBudget(h, rw, rerender);
  h.setcur =el => { F.setThisWeekAs(+el.dataset.n); viewWeek = +el.dataset.n; rerender(); toast(`This week is now Week ${el.dataset.n}`); };
  h.fill = () => {
    const th = F.weekTheme(rw);
    if (!th) { toast('Pick a theme first'); return; }
    if (!confirm(`Replace week ${rw}’s plan with ${themes.find(x => x.id === th).name} recipes? Your favourites go first.`)) return;
    F.savePlan(rw, F.planFromTheme(th)); rerender(); toast('Week filled ✦');
  };
  h.eat = el => {
    const on = F.toggleEaten(ws, el.dataset.day, el.dataset.slot);
    rerender();
    if (on) { sparkle(document.querySelector(`[data-act="eat"][data-day="${el.dataset.day}"][data-slot="${el.dataset.slot}"]`)); toast(`Now ${PL.fmtScore(F.plantScore(ws))} of your 30 ✦`); }
  };
  h.slot = el => slotSheet(rw, el.dataset.day, el.dataset.slot, rerender);
  h.view = el => recipeSheet(F.recipe(el.dataset.id), rerender);
  wireUnavailable(h, rw, F.wsForRotation(rw), rerender);
  body.onchange = e => {
    if (e.target.dataset.f === 'theme') {
      store.update('food:settings', s => { s.weekThemes = { ...s.weekThemes, [rw]: e.target.value || null }; }, F.foodSettings());
      rerender();
    }
  };
}

function slotSheet(rw, day, slot, done) {
  const label = MEALS.find(m => m[0] === slot)[1];
  const theme = F.weekTheme(rw);
  const list = F.ranked(F.getRecipes());
  const same = list.filter(r => r.meal === slot);
  const themed = same.filter(r => r.theme === theme);
  const others = list.filter(r => !themed.includes(r));
  const row = r => `<button class="item" data-pick="${r.id}" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left"><div class="grow"><b>${r.fav ? '♥ ' : ''}${esc(r.name)}</b><small>${esc(F.getThemes().find(t => t.id === r.theme)?.name || '')} · ${r.mins} min · ${r.ingredients.filter(i => F.match30(i.name)).length} of your 30</small></div></button>`;
  openSheet(`<h2>${D.DOW_LONG[F.DAYS.indexOf(day)]} ${label.toLowerCase()}</h2>
    <div class="row wrap" style="margin-bottom:10px">
      ${slot !== 'breakfast' && day !== 'mon' ? '<button class="chip" data-leftovers>Leftovers from last night</button>' : ''}
      <button class="chip" data-clear>Leave empty</button>
    </div>
    <div class="editor-row"><input type="text" id="free" placeholder="Or type anything, e.g. Eating out"><button class="btn small" data-free>Use</button></div>
    ${themed.length ? `<div class="tiny faint" style="margin:14px 0 4px">This week’s theme</div>${themed.map(row).join('')}` : ''}
    <div class="tiny faint" style="margin:14px 0 4px">${themed.length ? 'Everything else' : 'Recipes'}</div>${others.map(row).join('')}`, (sheet, close) => {
    const set = v => { const p = JSON.parse(JSON.stringify(F.getPlan(rw))); p[day] = p[day] || {}; p[day][slot] = v; F.savePlan(rw, p); close(); done(); };
    sheet.onclick = e => {
      const pick = e.target.closest('[data-pick]');
      if (pick) return set({ recipe: pick.dataset.pick });
      if (e.target.closest('[data-leftovers]')) return set({ leftovers: true });
      if (e.target.closest('[data-clear]')) return set(null);
      if (e.target.closest('[data-free]')) { const v = sheet.querySelector('#free').value.trim(); if (v) set({ text: v }); }
    };
  });
}

// ================= Recipes =================
function recipes(body, h, rerender) {
  const themes = F.getThemes();
  const all = F.ranked(F.getRecipes());
  const list = themeFilter === 'all' ? all : themeFilter === 'fav' ? all.filter(r => r.fav) : themeFilter === 'mine' ? all.filter(r => r.mine) : all.filter(r => r.theme === themeFilter);
  const cooked = store.get('food:cooked', {});
  const mineCount = all.filter(r => r.mine).length;
  body.innerHTML = `<section class="card wash stardust">
      <div class="card-head"><h2 style="font-size:20px">My own recipes</h2>${mineCount ? `<span class="small muted">${mineCount} added</span>` : ''}</div>
      <p class="small">Add the recipes you love or want to try. Paste the ingredient list straight from a website or WhatsApp. Your recipes can go on the meal plan, and their ingredients flow into the shopping list and the weekly cost.</p>
      <div class="row wrap" style="margin-top:12px"><button class="btn small" data-act="new-recipe">${icons.plus} Add my own recipe</button><button class="btn small ghost" data-act="new-theme">${icons.plus} New theme</button></div>
    </section>
    <p class="small muted">Recipes for one. Dinners make two portions, so tomorrow’s lunch is sorted. Recipes in a theme share ingredients, so nothing fresh goes to waste. ♥ your favourites: the app puts them first when it fills a week.</p>
    <div class="chips"><button class="chip" data-act="tf" data-id="all" aria-pressed="${themeFilter === 'all'}">All</button><button class="chip" data-act="tf" data-id="mine" aria-pressed="${themeFilter === 'mine'}">✦ Mine</button><button class="chip" data-act="tf" data-id="fav" aria-pressed="${themeFilter === 'fav'}">♥ Favourites</button>${themes.map(t => `<button class="chip" data-act="tf" data-id="${t.id}" aria-pressed="${themeFilter === t.id}">${esc(t.name)}</button>`).join('')}</div>
    <section class="card">${list.map(r => `<div class="item">
        <button class="icon-btn" data-act="fav" data-id="${r.id}" aria-label="Favourite" style="color:${r.fav ? 'var(--neon)' : 'var(--ink-faint)'};font-size:20px">${r.fav ? '♥' : '♡'}</button>
        <button class="grow" data-act="view" data-id="${r.id}" style="background:none;border:0;text-align:left;padding:0"><b>${esc(r.name)}${r.mine ? ' <span class="pill" style="font-size:11px;padding:1px 7px">mine</span>' : ''}</b><small>${esc(themes.find(t => t.id === r.theme)?.name || 'No theme')} · ${esc(r.meal)} · ${r.mins} min · ${r.ingredients.filter(i => F.match30(i.name)).length} of your 30${cooked[r.id] ? ` · cooked ${cooked[r.id]}×` : ''}</small>
        ${r.rating ? `<small style="color:var(--neon);letter-spacing:2px">${'✦'.repeat(r.rating)}</small>` : ''}</button>
      </div>`).join('') || '<p class="small muted">Nothing here yet.</p>'}</section>`;
  h.tf = el => { themeFilter = el.dataset.id; rerender(); };
  h.fav = el => { let on; F.saveRecipes(F.getRecipes().map(r => (r.id === el.dataset.id ? { ...r, fav: (on = !r.fav) } : r))); rerender(); if (on) { sparkle(document.querySelector(`[data-act="fav"][data-id="${el.dataset.id}"]`)); toast('Favourite ✦ noted for future weeks'); } };
  h.view = el => recipeSheet(F.recipe(el.dataset.id), rerender);
  h['new-recipe'] = () => editRecipe(null, rerender);
  h['new-theme'] = () => {
    const name = prompt('New theme name (e.g. Indian, Middle Eastern):'); if (!name?.trim()) return;
    const id = name.trim().toLowerCase().replace(/[^a-z]+/g, '-') + '-' + uid().slice(0, 3);
    store.set('food:themes', [...themes, { id, name: name.trim() }]); themeFilter = id; rerender(); toast(`${name.trim()} theme added ✦ now add recipes to it`);
  };
}

function recipeSheet(r, done) {
  if (!r) return;
  const theme = F.getThemes().find(t => t.id === r.theme);
  openSheet(`<h2>${esc(r.name)}</h2>
    <p class="small muted">${esc(theme?.name || '')} · ${esc(r.meal)} · ${r.mins} min · ${r.serves === 2 ? '2 portions (dinner + lunch)' : '1 portion'}</p>
    <div class="stars" style="margin:8px 0" id="rate">${[1, 2, 3, 4, 5].map(n => `<button class="star-btn ${r.rating >= n ? 'on' : ''}" data-n="${n}" aria-label="Rate ${n}">✦</button>`).join('')}</div>
    <h3 style="margin-top:10px">Ingredients</h3>
    ${r.ingredients.map(i => `<div class="small" style="padding:4px 0;border-top:1px solid var(--hair)">${F.match30(i.name) ? '<span style="color:var(--violet)">✦</span> ' : ''}${esc(i.name)} <span class="muted">${i.qty ? `· ${i.qty} ${esc(i.unit || '')}` : ''}</span></div>`).join('')}
    <p class="note" style="margin-top:6px">✦ counts towards your 30</p>
    <h3 style="margin-top:12px">Method</h3>
    <p class="small" style="white-space:pre-line">${esc(r.method || '')}</p>
    <div class="row between" style="margin-top:16px"><button class="btn ghost small" data-edit>${icons.edit} Edit</button><button class="btn" data-close>Close</button></div>`, (sheet, close) => {
    sheet.querySelector('#rate').onclick = e => {
      const b = e.target.closest('[data-n]'); if (!b) return;
      const n = +b.dataset.n === r.rating ? 0 : +b.dataset.n;
      F.saveRecipes(F.getRecipes().map(x => (x.id === r.id ? { ...x, rating: n } : x))); r.rating = n;
      sheet.querySelectorAll('#rate [data-n]').forEach(x => x.classList.toggle('on', +x.dataset.n <= n));
      done();
    };
    sheet.querySelector('[data-edit]').onclick = () => { close(); editRecipe(r.id, done); };
  });
}

function editRecipe(id, done) {
  const r = id ? JSON.parse(JSON.stringify(F.recipe(id))) : { id: uid(), name: '', theme: !['all', 'fav', 'mine'].includes(themeFilter) ? themeFilter : 'everyday', meal: 'dinner', mins: 30, serves: 2, ingredients: [], method: '', fav: false, rating: 0, mine: true };
  const themes = F.getThemes();
  const all30 = Object.values(F.food30Groups()).flat();
  const ingRow = (i = { name: '', qty: '', unit: '', cat: 'fv' }) => `<div class="editor-row ing" style="flex-wrap:wrap">
      <input type="text" list="dl30" value="${esc(i.name)}" placeholder="Ingredient" data-i="name" style="flex:2;min-width:120px">
      <input type="number" step="any" value="${i.qty ?? ''}" placeholder="Qty" data-i="qty" style="width:70px">
      <input type="text" value="${esc(i.unit || '')}" placeholder="unit" data-i="unit" style="width:70px">
      <select data-i="cat" style="width:auto">${Object.entries(SHOP_CATS).map(([k, v]) => `<option value="${k}" ${k === i.cat ? 'selected' : ''}>${v}</option>`).join('')}</select>
      <button type="button" class="icon-btn" data-rm aria-label="Remove">${icons.trash}</button></div>`;
  openSheet(`<h2>${id ? 'Edit recipe' : 'New recipe'}</h2>
    <form class="form" id="rf">
      <label class="f"><span>Name</span><input type="text" name="name" required value="${esc(r.name)}"></label>
      <div class="two">
        <label class="f"><span>Theme</span><select name="theme">${themes.map(t => `<option value="${t.id}" ${t.id === r.theme ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
        <label class="f"><span>Meal</span><select name="meal">${MEALS.map(([k, l]) => `<option value="${k}" ${k === r.meal ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      </div>
      <div class="two">
        <label class="f"><span>Minutes</span><input type="number" name="mins" min="0" value="${r.mins}"></label>
        <label class="f"><span>Portions</span><select name="serves"><option value="1" ${r.serves === 1 ? 'selected' : ''}>1</option><option value="2" ${r.serves === 2 ? 'selected' : ''}>2 (dinner + lunch)</option></select></label>
      </div>
      <details class="more"${r.ingredients.length ? '' : ' open'}><summary>Paste an ingredient list</summary>
        <textarea id="paste-ing" placeholder="One per line, e.g.&#10;500 g chicken breast&#10;2 tomatoes&#10;1 tbsp olive oil&#10;a handful of spinach" style="min-height:110px;margin-top:6px"></textarea>
        <button type="button" class="btn small soft" data-parse style="margin-top:6px">Fill in the ingredients</button>
      </details>
      <div><span class="field-label">Ingredients</span><div id="ings">${(r.ingredients.length ? r.ingredients : [undefined]).map(ingRow).join('')}</div>
        <button type="button" class="link-btn" data-add-ing>+ add ingredient</button>
        <p class="note">Pick names from the suggestions so they count towards your 30.</p></div>
      <label class="f"><span>Method</span><textarea name="method" style="min-height:110px">${esc(r.method)}</textarea></label>
      <datalist id="dl30">${all30.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
      <div class="row between" style="margin-top:16px">${id ? '<button type="button" class="btn ghost small" data-del>Delete</button>' : '<span></span>'}<div class="row"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">Save</button></div></div>
    </form>`, (sheet, close) => {
    const ings = sheet.querySelector('#ings');
    sheet.querySelector('[data-add-ing]').onclick = () => { ings.insertAdjacentHTML('beforeend', ingRow()); ings.lastElementChild.querySelector('input').focus(); };
    ings.onclick = e => { if (e.target.closest('[data-rm]')) e.target.closest('.ing').remove(); };
    sheet.querySelector('[data-parse]').onclick = () => {
      const parsed = parseIngredients(sheet.querySelector('#paste-ing').value);
      if (!parsed.length) { toast('Paste one ingredient per line first'); return; }
      // replace empty rows, keep ones already filled in
      ings.querySelectorAll('.ing').forEach(row => { if (!row.querySelector('[data-i="name"]').value.trim()) row.remove(); });
      ings.insertAdjacentHTML('beforeend', parsed.map(ingRow).join(''));
      sheet.querySelector('#paste-ing').value = '';
      sheet.querySelector('details.more').open = false;
      toast(`${parsed.length} ingredient${parsed.length > 1 ? 's' : ''} filled in. Check the amounts ✦`);
    };
    sheet.querySelector('form').onsubmit = e => {
      e.preventDefault(); const f = new FormData(e.target);
      const ingredients = [...ings.querySelectorAll('.ing')].map(row => {
        const v = k => row.querySelector(`[data-i="${k}"]`).value.trim();
        return { name: F.match30(v('name')) || v('name'), qty: v('qty') === '' ? 0 : +v('qty'), unit: v('unit'), cat: v('cat') };
      }).filter(i => i.name);
      const next = { ...r, name: f.get('name').trim(), theme: f.get('theme'), meal: f.get('meal'), mins: +f.get('mins') || 0, serves: +f.get('serves'), method: f.get('method').trim(), ingredients };
      const list = F.getRecipes();
      F.saveRecipes(list.some(x => x.id === r.id) ? list.map(x => (x.id === r.id ? next : x)) : [...list, next]);
      close(); done(); toast(id ? 'Recipe saved' : 'Recipe added ✦');
    };
    const del = sheet.querySelector('[data-del]');
    if (del) del.onclick = () => { if (!confirm('Delete this recipe?')) return; F.saveRecipes(F.getRecipes().filter(x => x.id !== r.id)); close(); done(); };
  });
}

// ================= Pasted ingredient lists =================
const FRAC = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
const WORDNUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, half: 0.5 };
const UNIT_RE = /^(kg|g|grams?|ml|l|litres?|liters?|tbsp|tablespoons?|tsp|teaspoons?|cups?|cloves?|tins?|cans?|slices?|bunch(?:es)?|heads?|pinch(?:es)?|handfuls?|fillets?|thumbs?)\b\.?\s*/i;
/** Guess the shop aisle from your 30 list and the pack list */
function guessCat(name) {
  const m = F.match30(name);
  const g = m && Object.entries(F.food30Groups()).find(([, l]) => l.includes(m))?.[0];
  if (/salmon|prawn|calamari|fish|hake|tuna|mussel/i.test(name)) return 'sea';
  if (g === 'Meat' || /chicken|beef|lamb|pork|mince|bacon|steak/i.test(name)) return /egg/i.test(name) ? 'dairy' : 'meat';
  if (g === 'Dairy' || g === 'Probiotic' && !/sourdough/i.test(name) || /cheese|cream|butter|milk|yoghurt|egg/i.test(name)) return 'dairy';
  if (/bread|wrap|tortilla|pita|roll|bagel|sourdough|oats/i.test(name)) return 'bread';
  if (g === 'Fruits & vegetables' || g === 'Herbs & spices' && /parsley|coriander|basil|mint|garlic|ginger|chilli/i.test(name)) return 'fv';
  return 'pantry';
}
export function parseIngredients(text) {
  return String(text || '').split(/\n|;/).map(l => l.replace(/^[\s•*\-–·]+/, '').trim()).filter(Boolean).map(line => {
    let s = line.replace(/\(.*?\)/g, '').trim(), qty = 0, unit = '';
    const lead = s.match(/^(\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?|[½¼¾⅓⅔]|\d+\s*[½¼¾])\s*/);
    if (lead) {
      const t = lead[1].replace(',', '.');
      qty = t.includes('/') ? (([a, b]) => +a / +b)(t.split('/').map(x => x.trim())) : /[½¼¾⅓⅔]/.test(t) ? (parseInt(t) || 0) + FRAC[t.slice(-1)] : +t;
      s = s.slice(lead[0].length);
    } else {
      const w = s.match(/^(a|an|one|two|three|four|five|six|half)\s+/i);
      if (w) { qty = WORDNUM[w[1].toLowerCase()]; s = s.slice(w[0].length); }
    }
    const u = s.match(UNIT_RE);
    if (u) {
      unit = u[1].toLowerCase(); s = s.slice(u[0].length);
      if (unit === 'kg') { qty *= 1000; unit = 'g'; } else if (/^(l|litres?|liters?)$/.test(unit)) { qty *= 1000; unit = 'ml'; }
      else if (/^grams?$/.test(unit)) unit = 'g'; else if (/^tablespoons?$/.test(unit)) unit = 'tbsp'; else if (/^teaspoons?$/.test(unit)) unit = 'tsp'; else if (/^cans?$/.test(unit)) unit = 'tin';
    }
    s = s.replace(/^of\s+/i, '').replace(/,.*$/, '').trim();
    // "chicken breast" → Chicken, "tomatoes" → Tomato, when it's on your lists
    const words = s.split(/\s+/);
    const single = w => w.replace(/oes$/i, 'o').replace(/ies$/i, 'y').replace(/s$/i, '');
    let name = F.match30(s) || F.match30(single(s)) || words.map(w => F.match30(w) || F.match30(single(w))).find(Boolean) || (packFor(single(s)) ? single(s) : '') || s;
    name = name.charAt(0).toUpperCase() + name.slice(1);
    return { name, qty: Math.round(qty * 100) / 100, unit, cat: unit === 'tin' ? 'pantry' : guessCat(name) };
  });
}

// ================= Can't get it =================
function unavailableCard(rw, ws) {
  const un = Object.values(F.unavailable(ws));
  if (!un.length) return '';
  return `<section class="card rose">
    <div class="card-head"><h2 style="font-size:20px">Can’t get this week</h2></div>
    ${un.map(u => `<div class="item"><div class="grow"><b>${esc(u.name)}</b><small>${u.sub ? `swapped for ${esc(u.sub)}` : 'left out of the meals'}</small></div><button class="btn small ghost" data-act="uncant" data-id="${esc(u.name)}">undo</button></div>`).join('')}
    ${un.some(u => !u.sub && F.mealsUsing(rw, u.name).length) ? '<button class="btn small soft" data-act="replan" style="margin-top:10px">✦ Swap the meals that need these</button>' : ''}
  </section>`;
}
function wireUnavailable(h, rw, ws, rerender) {
  h.cant = el => cantGetSheet(rw, ws, el.dataset.id, rerender);
  h.uncant = el => { F.clearUnavailable(ws, el.dataset.id); rerender(); toast(`${el.dataset.id} is back on the list`); };
  h.replan = () => { const n = F.replanWithout(rw); rerender(); toast(n ? `${n} meal${n > 1 ? 's' : ''} swapped ✦ check the Meal plan tab` : 'No other recipes fit, so the meals stay as they are'); };
}
function cantGetSheet(rw, ws, name, done) {
  const meals = F.mealsUsing(rw, name);
  openSheet(`<h2>Can’t get ${esc(name)}?</h2>
    <p class="small muted">${meals.length ? `It’s in ${meals.map(m => `${D.DOW_SHORT[F.DAYS.indexOf(m.day)]} ${m.slot}: ${esc(m.recipe.name)}`).join(' · ')}` : 'It isn’t in any planned meal.'}</p>
    <h3 style="margin-top:14px">Swap it for something else</h3>
    <div class="editor-row"><input type="text" id="sub" list="dl30s" placeholder="e.g. Baby spinach instead of kale"><button class="btn small" data-sub>Swap</button></div>
    <datalist id="dl30s">${Object.values(F.food30Groups()).flat().map(x => `<option value="${esc(x)}">`).join('')}</datalist>
    <div class="stack" style="display:grid;gap:8px;margin-top:16px">
      <button class="btn ghost" data-skip>Leave it out, keep the meals</button>
      ${meals.length ? '<button class="btn soft" data-replan>✦ Change the meals that need it</button>' : ''}
    </div>
    <p class="note" style="margin-top:10px">Only for ${D.weekLabel(ws)}. Next time this week comes round, your plan is back to normal.</p>`, (sheet, close) => {
    sheet.onclick = e => {
      if (e.target.closest('[data-sub]')) {
        const v = sheet.querySelector('#sub').value.trim(); if (!v) return;
        F.markUnavailable(ws, name, F.match30(v) || v); close(); done(); toast(`Swapped for ${v} ✦`);
      } else if (e.target.closest('[data-skip]')) {
        F.markUnavailable(ws, name); close(); done(); toast(`${name} left out this week`);
      } else if (e.target.closest('[data-replan]')) {
        F.markUnavailable(ws, name); const n = F.replanWithout(rw); close(); done();
        toast(n ? `${n} meal${n > 1 ? 's' : ''} swapped ✦ your shopping list is updated` : 'No other recipes fit, so it’s just left out');
      }
    };
  });
}

// ================= Budget mode =================
const budgetButtons = rw => `<div class="row wrap" style="margin-top:8px">
    <button class="btn small soft" data-act="budget-week">${icons.piggy} Budget week: make it cheaper</button>
    ${F.canUndoBudget(rw) ? '<button class="link-btn" data-act="budget-undo">undo, bring back my old plan</button>' : ''}
  </div>`;
function wireBudget(h, rw, rerender) {
  h['budget-week'] = el => {
    el.disabled = true; el.textContent = 'Working it out…';
    // let the button repaint before the sums run
    setTimeout(() => {
      const { before, after } = F.applyBudgetPlan(rw);
      rerender();
      const target = weeklyTarget();
      toast(after < before - 1
        ? `Week ${rw}: ${rand(before)} → ${rand(after)} ✦ ${after <= target ? 'within budget' : `still ${rand(after - target)} over`}`
        : 'This week is already about as cheap as your recipes go');
    }, 30);
  };
  h['budget-undo'] = () => { F.undoBudgetPlan(rw); rerender(); toast('Old plan is back'); };
}

// ================= Pack size & price =================
const BASES = [['each', 'items'], ['g', 'grams'], ['ml', 'ml'], ['slice', 'slices'], ['clove', 'cloves'], ['tin', 'tins'], ['head', 'heads'], ['bunch', 'bunches'], ['fillet', 'fillets'], ['thumb', 'thumb-sized pieces']];
function priceSheet(name, done) {
  const p = packFor(name) || { label: '', base: 'each', size: 1, price: null, keeps: 7 };
  openSheet(`<h2>${esc(name)}</h2>
    <p class="small muted">What you buy, and what it costs. ${p.mine ? 'You’ve changed this one.' : 'Starting estimate. Change it to match your shop.'}</p>
    <form class="form" id="pf" style="margin-top:10px">
      <label class="f"><span>Pack (as it says on the shelf)</span><input type="text" name="label" value="${esc(p.label || '')}" placeholder="e.g. 1 kg bag"></label>
      <div class="two">
        <label class="f"><span>One pack holds</span><input type="number" step="any" min="0" name="size" value="${p.size}"></label>
        <label class="f"><span>of</span><select name="base">${BASES.map(([k, l]) => `<option value="${k}" ${k === p.base ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      </div>
      <label class="f"><span>Price (R)</span><input type="number" step="0.01" min="0" name="price" value="${p.price ?? ''}" inputmode="decimal"></label>
      <label class="row small"><input type="checkbox" name="staple" ${p.staple ? 'checked' : ''} style="width:auto"> Lasts for weeks (what's left carries into next week's list)</label>
      <div class="row between" style="margin-top:12px">${p.mine ? '<button type="button" class="btn ghost small" data-reset>Back to the estimate</button>' : '<span></span>'}<div class="row"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" type="submit">Save</button></div></div>
    </form>
    <p class="note" style="margin-top:8px">Recipes count in ${esc(BASES.find(b => b[0] === p.base)?.[1] || p.base)}. If a recipe uses spoons, they’re turned into grams or ml for you.</p>`, (sheet, close) => {
    sheet.querySelector('form').onsubmit = e => {
      e.preventDefault(); const f = new FormData(e.target);
      savePack(name, { label: f.get('label').trim() || p.label, size: +f.get('size') || 1, base: f.get('base'), price: f.get('price') === '' ? null : +f.get('price'), staple: f.get('staple') === 'on', keeps: p.keeps || 7 });
      close(); done(); toast('Saved ✦ used every week from now on');
    };
    const r = sheet.querySelector('[data-reset]');
    if (r) r.onclick = () => { resetPack(name); close(); done(); };
  });
}

// ================= Shopping =================
function shop(body, h, rerender) {
  const t = D.today();
  const cur = F.rotationWeek(t);
  const rw = viewWeek || cur;
  // shopping for this week if viewing it, otherwise for that rotation week's next occurrence
  const ws = D.addDays(D.weekStart(t), ((rw - cur + 4) % 4) * 7);
  const S = F.shopPlan(rw);
  const groups = S.groups;
  const checked = F.shopChecked(rw, ws);
  const total = Object.values(groups).flat().length;
  const got = Object.values(groups).flat().filter(i => checked[i.name]).length;
  const fb = foodBudget();
  const over = S.avg - S.target;
  const buyLine = i => !i.pack ? (i.amount ? esc(i.amount) : '') : i.packs ? `${i.packs} × ${esc(i.pack.label)}` : 'already in your cupboard';
  const subLine = i => {
    if (!i.pack) return i.extraId ? '' : `<button class="link-btn" data-act="price" data-id="${esc(i.name)}">add a pack size & price</button>`;
    const have = i.have > 0.01 ? ` · ${i.packs ? 'plus ' : ''}left from an earlier shop` : '';
    return `uses ${esc(i.amount)}${have}${i.left >= 0.1 * i.pack.size && i.left > 0.01 ? ` · <span style="color:var(--violet)">${esc(F.leftLabel(i.left, i.pack))}${i.lasts ? ', keeps for next week' : ''}</span>` : ''}`;
  };
  body.innerHTML = `<section class="card stone">
      <div class="segmented" style="grid-template-columns:repeat(4,1fr)" role="group" aria-label="Rotation week">
        ${[1, 2, 3, 4].map(n => `<button data-act="rw" data-n="${n}" aria-pressed="${n === rw}"><b>Week ${n}</b><span>${n === cur ? 'this week' : `from ${D.shortDate(D.addDays(D.weekStart(t), ((n - cur + 4) % 4) * 7))}`}</span></button>`).join('')}
      </div>
      <div class="row" style="margin-top:12px">${ring(total ? got / total : 0, `${got}/${total}`)}<div class="grow small"><b>Shopping for ${D.weekLabel(ws)}</b><div class="muted">Built from week ${rw}’s meal plan · ✦ = counts towards your 30</div></div></div>
      <div class="row wrap" style="margin-top:10px"><button class="btn small ghost" data-act="clear-shop">Untick all</button><button class="btn small ghost" data-act="copy-shop">Copy list</button></div>
    </section>
    <section class="card ${over > 0 ? 'rose' : 'sage'}">
      <div class="card-head"><div class="card-title"><span class="ico">${icons.piggy}</span><div><h2 style="font-size:20px">${rand(S.till)} this week</h2><div class="small muted">at ${fb.shop === 'woolworths' ? 'Woolworths' : 'Checkers'} prices · budget ${rand(S.target)} a week</div></div></div></div>
      <div class="bar"><i style="width:${Math.min(100, S.target ? S.avg / S.target * 100 : 0)}%;${over > 0 ? 'background:var(--rose-deep, #C9849A)' : ''}"></i></div>
      <p class="small" style="margin-top:8px">Whole packs only: what you’d pay at the till. Things that keep (nuts, oil, spices, rice, eggs, onions, frozen bags) are bought once and used up over the next weeks, so some weeks cost more than others. The 4 weeks: ${S.weeks.map((w, n) => `<b>${rand(w)}</b>`).join(' · ')}, an average of <b>${rand(S.avg)}</b> a week. ${over > 0 ? `That’s <b>${rand(over)} a week over</b> your food budget. Tap <b>Budget week</b> and the app picks meals that share ingredients, so you use up whole packs instead of buying new ones.` : `<b>${rand(-over)} under</b> your weekly budget ✦`}</p>
      ${over > 0 || F.canUndoBudget(rw) ? budgetButtons(rw) : ''}
      ${S.noPrice ? `<p class="note" style="margin-top:6px">${S.noPrice} item${S.noPrice > 1 ? 's have' : ' has'} no price yet, so the real total is a bit higher.</p>` : ''}
      <details class="more" style="margin-top:8px"><summary>Prices & budget</summary>
        <div class="two" style="margin-top:8px">
          <label class="f"><span>Prices from</span><select data-fb="shop"><option value="checkers" ${fb.shop !== 'woolworths' ? 'selected' : ''}>Checkers</option><option value="woolworths" ${fb.shop === 'woolworths' ? 'selected' : ''}>Woolworths</option></select></label>
          <label class="f"><span>Food budget a month (R)</span><input type="number" min="0" step="50" data-fb="monthly" value="${fb.monthly}"></label>
        </div>
        <p class="note" style="margin-top:6px">Prices are estimates from late 2026 and change often. Tap any price to type what’s on your till slip; it sticks for next time.</p>
      </details>
      <button class="btn small soft" data-act="log-shop" style="margin-top:10px">Log this shop in my budget</button>
    </section>
    ${Object.entries(SHOP_CATS).map(([k, label]) => groups[k].length ? `<section class="card">
      <div class="card-head"><h2 style="font-size:20px">${label}</h2><span class="small muted">${groups[k].filter(i => checked[i.name]).length}/${groups[k].length}</span></div>
      ${groups[k].map(i => `<div class="item ${checked[i.name] ? 'done' : ''}">${tick(!!checked[i.name], `data-act="got" data-id="${esc(i.name)}" aria-label="Got ${esc(i.name)}"`, 'sm')}
        <div class="grow"><b>${i.is30 ? '<span style="color:var(--violet)">✦</span> ' : ''}${esc(i.name)}${buyLine(i) ? ` <span class="muted" style="font-weight:400">· ${buyLine(i)}</span>` : ''}</b>${i.swappedFrom ? `<small style="color:var(--violet)">instead of ${esc(i.swappedFrom)}</small>` : ''}<small>${subLine(i)}</small>${i.uses.length ? `<small class="faint">${i.uses.map(esc).join(', ')}</small>` : '<small>added by you</small>'}</div>
        <div class="stack" style="gap:4px;align-items:flex-end">
          ${i.pack ? `<button class="link-btn" data-act="price" data-id="${esc(i.name)}" style="font-weight:600;color:var(--ink)">${i.pack.price == null ? 'R ?' : i.packs ? rand(i.till) : 'R 0'}</button>` : ''}
          ${i.extraId ? `<button class="icon-btn" data-act="del-extra" data-id="${i.extraId}" aria-label="Remove">${icons.trash}</button>` : i.swappedFrom ? '' : `<button class="btn small ghost" data-act="cant" data-id="${esc(i.name)}" style="padding:4px 10px;font-size:12px">can’t get</button>`}
        </div></div>`).join('')}
    </section>` : '').join('')}
    ${S.leftovers.length ? `<section class="card wash">
      <div class="card-head"><div class="card-title"><span class="ico">${icons.leaf}</span><div><h2 style="font-size:20px">Use it up</h2><div class="small muted">what’s left in the packs after this week’s meals</div></div></div></div>
      ${S.leftovers.map(l => `<div class="item" style="align-items:flex-start"><div class="grow"><b>${esc(l.name)} <span class="muted" style="font-weight:400">· ${esc(F.leftLabel(l.left, l.pack))}</span></b><small>${esc(l.tip)}</small>${l.also.length ? `<small style="color:var(--violet)">also in: ${l.also.map(esc).join(', ')}</small>` : ''}</div></div>`).join('')}
      <p class="note" style="margin-top:8px">Weekends are free on the plan: a great time for an omelette, soup or smoothie with these.</p>
    </section>` : ''}
    ${unavailableCard(rw, ws)}
    <section class="card">
      <div class="card-head"><h2 style="font-size:20px">Add something</h2></div>
      <div class="editor-row" style="flex-wrap:wrap"><input type="text" id="extra-name" placeholder="e.g. Dishwashing liquid" style="flex:2;min-width:140px">
        <select id="extra-cat" style="width:auto">${Object.entries(SHOP_CATS).map(([k, v]) => `<option value="${k}" ${k === 'house' ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <button class="btn small" data-act="add-extra">${icons.plus}</button></div>
    </section>`;
  h.rw = el => { viewWeek = +el.dataset.n; rerender(); };
  h.got = el => { F.toggleShop(rw, ws, el.dataset.id); rerender(); };
  h['clear-shop'] = () => { store.set(`shop:checked:${ws}:w${rw}`, {}); rerender(); };
  h['add-extra'] = () => {
    const name = body.querySelector('#extra-name').value.trim(); if (!name) return;
    store.update(`shop:extra:w${rw}`, l => [...l, { id: uid(), name, cat: body.querySelector('#extra-cat').value }], []); rerender();
  };
  h['del-extra'] = el => { store.update(`shop:extra:w${rw}`, l => l.filter(x => x.id !== el.dataset.id), []); rerender(); };
  wireUnavailable(h, rw, ws, rerender);
  wireBudget(h, rw, rerender);
  h.price =el => priceSheet(el.dataset.id, rerender);
  h['log-shop'] = () => {
    const v = prompt('How much did the shop cost? (R)', String(Math.round(S.till)));
    const amt = +String(v || '').replace(/[^\d.]/g, '');
    if (!(amt > 0)) return;
    addSpend(D.today(), 'Groceries', 'living', amt, `Food shop · ${D.weekLabel(ws)}`);
    toast(`${rand(amt)} logged under Groceries ✦`);
  };
  body.onchange = e => {
    const k = e.target.dataset.fb; if (!k) return;
    store.update('food:budget', b => { b[k] = k === 'monthly' ? Math.max(0, +e.target.value || 0) : e.target.value; }, foodBudget());
    rerender();
  };
  h['copy-shop'] = async () => {
    const text = Object.entries(SHOP_CATS).filter(([k]) => groups[k].length).map(([k, label]) => `${label}\n` + groups[k].filter(i => !checked[i.name] && !(i.pack && !i.packs)).map(i => `• ${i.name}${i.pack ? ` (${i.packs} × ${i.pack.label})` : i.amount ? ` (${i.amount})` : ''}`).join('\n')).filter(s => s.includes('•')).join('\n\n')
      + (Object.values(groups).flat().some(i => i.pack && !i.packs) ? `\n\nShould still be in the cupboard\n` + Object.values(groups).flat().filter(i => i.pack && !i.packs).map(i => `• ${i.name}`).join('\n') : '');
    try { await navigator.clipboard.writeText(text); toast('List copied: paste it into WhatsApp or Notes'); } catch { toast('Could not copy on this device'); }
  };
  body.onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'extra-name') { e.preventDefault(); h['add-extra'](); } };
}
