// Food: 30 a week · meal plan (4-week rotation) · recipes & themes · shopping list
import * as store from '../store.js';
import * as D from '../dates.js';
import * as F from '../food-model.js';
import { icons, ring } from '../icons.js';
import { esc, tick, sparkle, toast, delegate, head, uid, openSheet } from '../ui.js';
import { SHOP_CATS, MEALS, FOOD30 } from '../food-data.js';
import { packFor, savePack, resetPack, foodBudget, weeklyTarget } from '../packs.js';
import { rand, addSpend } from './budget.js';

const TABS = [['30', '30 a week'], ['plan', 'Meal plan'], ['recipes', 'Recipes'], ['shop', 'Shopping']];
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
  ({ '30': thirty, plan, recipes, shop })[tab](body, h, rerender);
  delegate(root, h);
}

// ================= 30 a week =================
function thirty(body, h, rerender) {
  const ws = D.addDays(D.weekStart(D.today()), wsOffset * 7);
  const items = F.weekItems(ws);
  const auto = F.autoTicks(ws);
  const man = F.manualTicks(ws);
  const n = items.size;
  const planned = [...F.planCovers(F.rotationWeek(ws))].filter(i => !items.has(i));
  const groups = F.food30Groups();
  body.innerHTML = `<section class="card wash stardust">
      <div class="week-nav">
        <button class="icon-btn" data-act="wk" data-n="-1" aria-label="Previous week">${icons.left}</button>
        <div class="center"><b>${D.weekLabel(ws)}</b><div class="small muted">${wsOffset === 0 ? 'resets every Monday' : '<button class="link-btn" data-act="wk0">back to this week</button>'}</div></div>
        <button class="icon-btn" data-act="wk" data-n="1" aria-label="Next week" ${wsOffset >= 0 ? 'disabled' : ''}>${icons.right}</button>
      </div>
      <div class="row" style="justify-content:center;margin-top:12px;gap:16px">
        <div style="transform:scale(1.5);transform-origin:center;margin:10px 14px">${ring(n / 30, `${n}`)}</div>
        <div><div class="big-stat">${n}<span style="font-size:22px">/30</span></div><div class="small muted">${n >= 30 ? 'Thirty! Your gut is throwing a party ✦' : `${30 - n} more different foods to go`}</div></div>
      </div>
    </section>
    ${planned.length && wsOffset === 0 ? `<div class="nudge lav"><b>On your meal plan this week:</b> ${planned.slice(0, 12).map(esc).join(', ')}${planned.length > 12 ? '…' : ''}. Mark meals as eaten on the Meal plan tab and they tick here automatically.</div>` : ''}
    ${Object.entries(groups).map(([g, list]) => {
      const c = list.filter(i => items.has(i)).length;
      return `<section class="card ${g === 'Fruits & vegetables' ? 'sage' : g === 'Meat' ? 'rose' : g === 'Nuts & seeds' || g === 'Fillers' ? 'stone' : ''}">
        <div class="card-head"><h2 style="font-size:20px">${esc(g)}</h2><span class="small muted">${c}/${list.length}</span></div>
        <div class="chips">${list.map(i => {
          const isAuto = auto.has(i) && !man[i];
          return `<button class="chip food ${isAuto ? 'auto' : ''}" data-act="f30" data-id="${esc(i)}" aria-pressed="${items.has(i)}" ${isAuto ? 'title="Ticked from your meal plan"' : ''}>${items.has(i) ? '✦ ' : ''}${esc(i)}</button>`;
        }).join('')}</div>
        ${g === 'Other' || (g === 'Fillers' && !groups.Other) ? '' : ''}
      </section>`;
    }).join('')}
    <section class="card">
      <div class="card-head"><h2 style="font-size:20px">Add a food to my list</h2></div>
      <div class="editor-row" style="flex-wrap:wrap"><input type="text" id="new-30" placeholder="e.g. Mushrooms, Kale, Lentils…" style="flex:2;min-width:150px">
        <select id="new-30-cat" aria-label="Category">${[...Object.keys(FOOD30), 'Other'].map(k => `<option value="${esc(k)}" ${k === 'Other' ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>
        <button class="btn small" data-act="add30">${icons.plus} Add</button></div>
      <p class="note" style="margin-top:4px">It stays on your list for good, in the category you pick, and counts every week.</p>
      ${F.customFoods().length ? `<p class="small muted" style="margin-top:6px">Foods you added: ${F.customFoods().map(i => `${esc(i.name)} <span class="faint">(${esc(i.cat)})</span> <button class="link-btn" data-act="del30" data-id="${esc(i.name)}" aria-label="Remove ${esc(i.name)}">×</button>`).join(' · ')}</p>` : ''}
    </section>`;
  h.wk = el => { wsOffset = Math.min(0, wsOffset + +el.dataset.n); rerender(); };
  h.wk0 = () => { wsOffset = 0; rerender(); };
  h.f30 = el => {
    const item = el.dataset.id;
    if (auto.has(item) && !man[item]) { toast('Ticked by a meal you ate. Untick the meal on the Meal plan tab to remove it.'); return; }
    const on = F.toggle30(ws, item);
    rerender();
    if (on) {
      sparkle(document.querySelector(`[data-act="f30"][data-id="${CSS.escape(item)}"]`), 8);
      const total = F.weekItems(ws).size;
      if (total === 30) toast('30 different foods this week ✦✦✦ your microbiome thanks you', 4000);
      else if (total % 10 === 0) toast(`${total} different foods ✦`);
    }
  };
  h.add30 = () => {
    const v = body.querySelector('#new-30').value.trim(); if (!v) return;
    if (F.match30(v)) { toast(`${v} is already on your list`); return; }
    const cat = body.querySelector('#new-30-cat').value;
    F.addCustomFood(v, cat); rerender(); toast(`${v} added to ${cat} ✦`);
  };
  h.del30 = el => { if (!confirm(`Remove ${el.dataset.id} from your list?`)) return; F.removeCustomFood(el.dataset.id); rerender(); };
  body.onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'new-30') { e.preventDefault(); h.add30(); } };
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
      ${(() => { const S = F.shopPlan(rw); return `<p class="small" style="margin-top:6px">Estimated shop for this week: <b>${rand(S.total)}</b> of your ${rand(S.target)} budget${S.total > S.target ? ` <span style="color:var(--violet)">(${rand(S.total - S.target)} over)</span>` : ' ✦'}${S.leftovers.length ? ` · ${S.leftovers.length} thing${S.leftovers.length > 1 ? 's' : ''} to use up` : ''}.</p>`; })()}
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
    if (on) { sparkle(document.querySelector(`[data-act="eat"][data-day="${el.dataset.day}"][data-slot="${el.dataset.slot}"]`)); toast(`Now ${F.weekItems(ws).size} of your 30 ✦`); }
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
      <label class="row small"><input type="checkbox" name="staple" ${p.staple ? 'checked' : ''} style="width:auto"> Pantry staple (lasts for weeks; only count what I use)</label>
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
  const over = S.total - S.target;
  const buyLine = i => !i.pack ? (i.amount ? esc(i.amount) : '') : i.staple ? `pantry · ${esc(i.pack.label)}` : `${i.packs} × ${esc(i.pack.label)}`;
  const subLine = i => {
    if (!i.pack) return i.extraId ? '' : `<button class="link-btn" data-act="price" data-id="${esc(i.name)}">add a pack size & price</button>`;
    if (i.staple) return `check you have it · uses ${esc(i.amount)} ≈ ${rand(i.cost)}`;
    return `uses ${esc(i.amount)}${i.left >= 0.1 * i.pack.size && i.left > 0.01 ?` · <span style="color:var(--violet)">${esc(F.leftLabel(i.left, i.pack))}</span>` : ''}`;
  };
  body.innerHTML = `<section class="card stone">
      <div class="segmented" style="grid-template-columns:repeat(4,1fr)" role="group" aria-label="Rotation week">
        ${[1, 2, 3, 4].map(n => `<button data-act="rw" data-n="${n}" aria-pressed="${n === rw}"><b>Week ${n}</b><span>${n === cur ? 'this week' : `from ${D.shortDate(D.addDays(D.weekStart(t), ((n - cur + 4) % 4) * 7))}`}</span></button>`).join('')}
      </div>
      <div class="row" style="margin-top:12px">${ring(total ? got / total : 0, `${got}/${total}`)}<div class="grow small"><b>Shopping for ${D.weekLabel(ws)}</b><div class="muted">Built from week ${rw}’s meal plan · ✦ = counts towards your 30</div></div></div>
      <div class="row wrap" style="margin-top:10px"><button class="btn small ghost" data-act="clear-shop">Untick all</button><button class="btn small ghost" data-act="copy-shop">Copy list</button></div>
    </section>
    <section class="card ${over > 0 ? 'rose' : 'sage'}">
      <div class="card-head"><div class="card-title"><span class="ico">${icons.piggy}</span><div><h2 style="font-size:20px">About ${rand(S.total)} a week</h2><div class="small muted">at ${fb.shop === 'woolworths' ? 'Woolworths' : 'Checkers'} prices · budget ${rand(S.target)} a week</div></div></div></div>
      <div class="bar"><i style="width:${Math.min(100, S.target ? S.total / S.target * 100 : 0)}%;${over > 0 ? 'background:var(--rose-deep, #C9849A)' : ''}"></i></div>
      <p class="small" style="margin-top:8px">This list costs about <b>${rand(S.till)}</b> at the till. Eggs, onions, garlic and frozen bags last longer than a week, and so do pantry staples (about ${rand(S.stapleUsed)} used), so an average week works out to ${rand(S.total)}. ${over > 0 ? `That’s <b>${rand(over)} over</b> your weekly food budget. Tap <b>Budget week</b> and the app picks meals that share ingredients, so you use up whole packs instead of buying new ones.` : `<b>${rand(-over)} under</b> your weekly budget ✦`}</p>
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
          ${i.pack && !i.staple ? `<button class="link-btn" data-act="price" data-id="${esc(i.name)}" style="font-weight:600;color:var(--ink)">${i.pack.price != null ? rand(i.till) : 'R ?'}</button>` : i.pack && i.staple ? `<button class="link-btn small" data-act="price" data-id="${esc(i.name)}">${i.pack.price != null ? rand(i.pack.price) : 'R ?'}</button>` : ''}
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
    const text = Object.entries(SHOP_CATS).filter(([k]) => groups[k].length).map(([k, label]) => `${label}\n` + groups[k].filter(i => !checked[i.name] && !i.staple).map(i => `• ${i.name}${i.pack ? ` (${i.packs} × ${i.pack.label})` : i.amount ? ` (${i.amount})` : ''}`).join('\n')).filter(s => s.includes('•')).join('\n\n')
      + (Object.values(groups).flat().some(i => i.staple) ? `\n\nCheck the pantry\n` + Object.values(groups).flat().filter(i => i.staple).map(i => `• ${i.name}`).join('\n') : '');
    try { await navigator.clipboard.writeText(text); toast('List copied: paste it into WhatsApp or Notes'); } catch { toast('Could not copy on this device'); }
  };
  body.onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'extra-name') { e.preventDefault(); h['add-extra'](); } };
}
