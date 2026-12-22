// Food logic: 30-a-week counting, 4-week rotation, meals eaten, shopping list.
import * as store from './store.js';
import * as D from './dates.js';
import { FOOD30, DEFAULT_RECIPES, DEFAULT_THEMES, DEFAULT_WEEK_THEMES, SHOP_CATS } from './food-data.js';
import { packFor, toPackUnits, tipFor, weeklyTarget } from './packs.js';
import * as PL from './plants.js';

export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri'];
const norm = s => String(s || '').trim().toLowerCase();

// ---------- 30 a week ----------
/** Foods you added, as {name, cat}. Older entries were plain names, which go to "Other". */
export const customFoods = () => store.get('food30:custom', []).map(x => (typeof x === 'string' ? { name: x, cat: 'Other' } : x));
export const customItems = () => customFoods().map(x => x.name);
export function addCustomFood(name, cat) {
  store.update('food30:custom', l => [...l, { name, cat: cat || 'Other' }], []);
}
export function removeCustomFood(name) {
  store.update('food30:custom', l => l.filter(x => (typeof x === 'string' ? x : x.name) !== name), []);
}
/** All countable items grouped by category: your added foods sit in the category you chose, the rest under "Other" */
export function food30Groups() {
  const g = Object.fromEntries(Object.entries(FOOD30).map(([k, v]) => [k, [...v]]));
  customFoods().forEach(({ name, cat }) => { const k = g[cat] ? cat : 'Other'; (g[k] = g[k] || []).push(name); });
  return g;
}
const allItems = () => Object.values(food30Groups()).flat();
/** Map any ingredient name to a 30-list item (or null) */
export function match30(name) {
  // the food log's list decides what counts (whole, mostly whole or fermented foods)
  const p = PL.findFood(name);
  if (p) return p.w > 0 ? p.name : null;
  const n = norm(name);
  return allItems().find(i => norm(i) === n) || null;
}
export const fmtScore = n => PL.fmtScore(n);
export const manualTicks = ws => store.get(`food30:${ws}`, {});
/** Items ticked automatically because you marked a planned meal as eaten */
export function autoTicks(ws) {
  const eaten = mealsEaten(ws);
  const rw = rotationWeek(ws);
  const out = new Set();
  for (const k of Object.keys(eaten)) {
    if (!eaten[k]) continue;
    const [day, slot] = k.split('-');
    ingredientsFor(slotRecipe(rw, day, slot), ws).forEach(i => { const m = match30(i.name); if (m) out.add(m); });
  }
  return out;
}
/** Foods counted toward 30 this week (your taps, meals you ate, and ticks from before the food log) */
export const weekItems = ws => new Set(PL.weekCount(ws).foods.map(f => f.name));
export const plantScore = ws => PL.plantScore(ws);
PL.setMealSource(ws => {
  const out = [];
  const eaten = mealsEaten(ws), rw = rotationWeek(ws);
  for (const k of Object.keys(eaten)) {
    if (!eaten[k]) continue;
    const [day, slot] = k.split('-');
    const r = slotRecipe(rw, day, slot);
    if (r) out.push({ names: ingredientsFor(r, ws).map(i => i.name), date: D.addDays(ws, DAYS.indexOf(day)), slot: k });
  }
  const man = manualTicks(ws), old = Object.keys(man).filter(k => man[k]);
  if (old.length) out.push({ names: old, date: ws, slot: 'ticked' });
  return out;
});
export function toggle30(ws, item) {
  let on;
  store.update(`food30:${ws}`, m => { on = !m[item]; if (on) m[item] = true; else delete m[item]; }, {});
  return on;
}

// ---------- themes & recipes ----------
export const getThemes = () => store.get('food:themes', DEFAULT_THEMES);
export const getRecipes = () => store.get('recipes', DEFAULT_RECIPES);
export const recipe = id => getRecipes().find(r => r.id === id);
export const saveRecipes = list => store.set('recipes', list);
/** Favourites and high ratings first, then the ones you cook most: how the app "learns" */
export function ranked(list) {
  const cooked = store.get('food:cooked', {});
  return [...list].sort((a, b) => (b.fav - a.fav) || ((b.rating || 0) - (a.rating || 0)) || ((cooked[b.id] || 0) - (cooked[a.id] || 0)) || a.name.localeCompare(b.name));
}

// ---------- rotation ----------
const REF = '2024-01-01'; // a Monday
export const foodSettings = () => store.get('food:settings', { offset: 0, weekThemes: DEFAULT_WEEK_THEMES });
/** Which rotation week (1–4) a date falls in */
export function rotationWeek(d) {
  const weeks = Math.floor(D.diffDays(REF, D.weekStart(d)) / 7);
  return (((weeks + (foodSettings().offset || 0)) % 4) + 4) % 4 + 1;
}
export function setThisWeekAs(n) {
  const cur = rotationWeek(D.today());
  store.update('food:settings', s => { s.offset = ((s.offset || 0) + (n - cur) + 8) % 4; }, foodSettings());
}
export const weekTheme = rw => foodSettings().weekThemes?.[rw] || null;

/** Build a week from a theme: theme dinners Mon–Fri (favourites first), leftovers for lunch, rotating breakfasts */
export function planFromTheme(themeId) {
  const recipes = getRecipes();
  const dinners = ranked(recipes.filter(r => r.theme === themeId && r.meal === 'dinner'));
  const breakfasts = ranked(recipes.filter(r => r.meal === 'breakfast'));
  const lunches = ranked(recipes.filter(r => r.meal === 'lunch'));
  const plan = {};
  DAYS.forEach((day, i) => {
    plan[day] = {
      breakfast: breakfasts.length ? { recipe: breakfasts[i % breakfasts.length].id } : null,
      lunch: i === 0 ? (lunches[0] ? { recipe: lunches[0].id } : null) : { leftovers: true },
      dinner: dinners.length ? { recipe: dinners[i % dinners.length].id } : null,
    };
  });
  return plan;
}
export const getPlan = rw => store.get(`mealplan:w${rw}`, () => planFromTheme(weekTheme(rw) || DEFAULT_WEEK_THEMES[rw]));
export const savePlan = (rw, plan) => store.set(`mealplan:w${rw}`, plan);

/** The recipe in a slot (leftovers resolve to the previous weekday's dinner) */
export function slotRecipe(rw, day, slot) {
  const plan = getPlan(rw);
  const v = plan[day]?.[slot];
  if (!v) return null;
  if (v.leftovers) { const i = DAYS.indexOf(day); return i > 0 ? slotRecipe(rw, DAYS[i - 1], 'dinner') : null; }
  return v.recipe ? recipe(v.recipe) : null;
}
export function slotLabel(rw, day, slot) {
  const v = getPlan(rw)[day]?.[slot];
  if (!v) return '';
  if (v.text) return v.text;
  const r = slotRecipe(rw, day, slot);
  return v.leftovers ? (r ? `Leftovers: ${r.name}` : 'Leftovers') : r?.name || '';
}
/** 30-list items the planned week would cover */
export function planCovers(rw) {
  const s = new Set();
  const ws = wsForRotation(rw);
  DAYS.forEach(day => ['breakfast', 'lunch', 'dinner'].forEach(slot => ingredientsFor(slotRecipe(rw, day, slot), ws).forEach(i => { const m = match30(i.name); if (m) s.add(m); })));
  return s;
}

// ---------- can't get it: leave out, swap, or replan ----------
/** The calendar week a rotation week is shopped/cooked in (this week or the next time it comes round) */
export function wsForRotation(rw) {
  const t = D.today();
  return D.addDays(D.weekStart(t), ((rw - rotationWeek(t) + 4) % 4) * 7);
}
export const unavailable = ws => store.get(`food:unavail:${ws}`, {});
/** A recipe's ingredients for a given week, with left-out items removed and swaps applied */
export function ingredientsFor(r, ws) {
  if (!r) return [];
  const un = unavailable(ws);
  return r.ingredients.flatMap(i => {
    const u = un[norm(i.name)];
    if (!u) return [i];
    return u.sub ? [{ ...i, name: u.sub, swappedFrom: i.name }] : [];
  });
}
export function markUnavailable(ws, name, sub = '') {
  store.update(`food:unavail:${ws}`, m => { m[norm(name)] = { name, sub: sub.trim() }; }, {});
}
export function clearUnavailable(ws, name) {
  store.update(`food:unavail:${ws}`, m => { delete m[norm(name)]; }, {});
}
/** Meals in a rotation week that use an ingredient */
export function mealsUsing(rw, name) {
  const out = [];
  const plan = getPlan(rw);
  DAYS.forEach(day => ['breakfast', 'lunch', 'dinner'].forEach(slot => {
    const v = plan[day]?.[slot];
    if (!v?.recipe) return;
    const r = recipe(v.recipe);
    if (r?.ingredients.some(i => norm(i.name) === norm(name))) out.push({ day, slot, recipe: r });
  }));
  return out;
}
/** Swap every meal that needs a left-out ingredient for a recipe that doesn't (same theme first, favourites first, no repeats) */
export function replanWithout(rw) {
  const ws = wsForRotation(rw);
  const un = unavailable(ws);
  const blocked = r => r.ingredients.some(i => un[norm(i.name)] && !un[norm(i.name)].sub);
  const plan = JSON.parse(JSON.stringify(getPlan(rw)));
  const used = new Set(DAYS.flatMap(day => ['breakfast', 'lunch', 'dinner'].map(s => plan[day]?.[s]?.recipe).filter(Boolean)));
  const theme = weekTheme(rw);
  let changed = 0;
  DAYS.forEach(day => ['breakfast', 'lunch', 'dinner'].forEach(slot => {
    const v = plan[day]?.[slot];
    const r = v?.recipe && recipe(v.recipe);
    if (!r || !blocked(r)) return;
    const pool = ranked(getRecipes().filter(x => x.meal === r.meal && !blocked(x) && x.id !== r.id));
    const pick = pool.find(x => x.theme === theme && !used.has(x.id)) || pool.find(x => !used.has(x.id)) || pool[0];
    if (pick) { plan[day][slot] = { recipe: pick.id }; used.add(pick.id); changed++; }
  }));
  savePlan(rw, plan);
  return changed;
}

// ---------- eaten ----------
export const mealsEaten = ws => store.get(`meals:${ws}`, {});
export function toggleEaten(ws, day, slot) {
  let on;
  store.update(`meals:${ws}`, m => { const k = `${day}-${slot}`; on = !m[k]; if (on) m[k] = true; else delete m[k]; }, {});
  const r = slotRecipe(rotationWeek(ws), day, slot);
  const v = getPlan(rotationWeek(ws))[day]?.[slot];
  if (r && !v?.leftovers) store.update('food:cooked', c => { c[r.id] = Math.max(0, (c[r.id] || 0) + (on ? 1 : -1)); }, {});
  return on;
}
export const dayCode = d => DAYS[D.dow(d)] || null; // null on weekends

// ---------- shopping ----------
const fmtQty = (q, u) => { const n = Math.round(q * 100) / 100; const s = n === 0.5 ? '½' : n === 0.25 ? '¼' : n === 0.75 ? '¾' : String(n); return u ? `${s} ${u}` : s; };
/** Aggregated list for a rotation week, grouped like the Smart Shopper page */
export function shoppingList(rw, plan = getPlan(rw)) {
  const index = new Map(getRecipes().map(r => [r.id, r]));
  const byId = id => index.get(id);
  const ws = wsForRotation(rw);
  const items = new Map();
  DAYS.forEach(day => ['breakfast', 'lunch', 'dinner'].forEach(slot => {
    const v = plan[day]?.[slot];
    if (!v || v.leftovers || !v.recipe) return;
    const r = byId(v.recipe); if (!r) return;
    ingredientsFor(r, ws).forEach(i => {
      const key = norm(i.name);
      const it = items.get(key) || { name: i.name, cat: i.cat || 'pantry', qty: {}, uses: new Set(), swappedFrom: i.swappedFrom };
      it.qty[i.unit || ''] = (it.qty[i.unit || ''] || 0) + (+i.qty || 0);
      it.uses.add(r.name);
      items.set(key, it);
    });
  }));
  store.get(`shop:extra:w${rw}`, []).forEach(x => items.set('x:' + x.id, { name: x.name, cat: x.cat, qty: {}, uses: new Set(), extraId: x.id }));
  const groups = Object.fromEntries(Object.keys(SHOP_CATS).map(k => [k, []]));
  for (const it of items.values()) {
    const amount = Object.entries(it.qty).filter(([, q]) => q).map(([u, q]) => fmtQty(q, u)).join(' + ');
    (groups[it.cat] || groups.pantry).push({ ...it, amount, uses: [...it.uses], is30: !!match30(it.name) });
  }
  Object.values(groups).forEach(g => g.sort((a, b) => a.name.localeCompare(b.name)));
  return groups;
}
/** Packs that last past a week (pantry, nuts, frozen, eggs, onions): what's left carries into the next week's shop */
const lasts = p => !!(p.staple || p.frozen || (p.keeps || 7) >= 14);
const packKey = name => norm(name);
/** What one week needs, in pack units: { key: { name, need, pack } } */
function weekNeeds(rw, plan) {
  const out = {};
  for (const list of Object.values(shoppingList(rw, plan))) for (const it of list) {
    const p = packFor(it.name); if (!p || !(+p.size > 0)) continue;
    let need = 0;
    for (const [u, q] of Object.entries(it.qty)) { const v = toPackUnits(q, u, p); need += v == null ? p.size * 0.25 : v; }
    out[packKey(it.name)] = { name: it.name, need, pack: p };
  }
  return out;
}
/** Shop one week from a cupboard: whole packs only. Returns packs bought and the cupboard after. */
function shopWeek(needs, cup) {
  const after = { ...cup }, bought = {};
  for (const [k, { need, pack }] of Object.entries(needs)) {
    const have = cup[k] || 0;
    const packs = Math.max(0, Math.ceil((need - have) / pack.size - 0.02));
    const left = Math.max(0, have + packs * pack.size - need);
    bought[k] = { have, packs, left };
    if (lasts(pack)) after[k] = left; else delete after[k];
  }
  return { bought, after };
}
/** What should still be in the cupboard when a rotation week starts (the 4 weeks repeat, so run round them twice) */
export function carryInto(rw) {
  let cup = {};
  for (let i = 1; i <= 7; i++) { const w = ((rw - 1 + i) % 4) + 1; cup = shopWeek(weekNeeds(w, getPlan(w)), cup).after; }
  return cup;
}
/**
 * The shopping list in whole packs, with cost and leftovers.
 * Each item gets: pack, need (pack units), have (left from an earlier shop), packs to buy, till (cost), left.
 */
export function shopPlan(rw, plan = getPlan(rw), quick = false, carry = null) {
  const groups = shoppingList(rw, plan);
  const cup = carry || carryInto(rw);
  const planned = new Set(DAYS.flatMap(day => ['breakfast', 'lunch', 'dinner'].map(s => plan[day]?.[s]?.recipe).filter(Boolean)));
  let noPrice = 0, till = 0;
  const leftovers = [];
  for (const list of Object.values(groups)) for (const it of list) {
    const p = packFor(it.name);
    it.pack = p;
    if (!p || !(+p.size > 0)) { it.pack = null; if (!it.extraId) noPrice++; continue; }
    let need = 0, approx = false;
    for (const [u, q] of Object.entries(it.qty)) { const v = toPackUnits(q, u, p); if (v == null) { approx = true; need += p.size * 0.25; } else need += v; }
    const have = cup[packKey(it.name)] || 0;
    it.need = need; it.approx = approx; it.have = Math.min(have, need); it.lasts = lasts(p);
    it.packs = Math.max(0, Math.ceil((need - have) / p.size - 0.02));
    it.till = p.price != null ? it.packs * p.price : 0;
    it.cost = it.till;
    it.left = Math.max(0, have + it.packs * p.size - need);
    till += it.till;
    if (p.price == null) noPrice++;
    if (!quick && !it.lasts && it.left >= Math.max(0.2 * p.size, ['each', 'slice', 'clove', 'fillet'].includes(p.base) ? 1 : 0)) {
      const others = getRecipes().filter(r => !planned.has(r.id) && r.ingredients.some(i => norm(i.name) === norm(it.name))).slice(0, 2);
      leftovers.push({ name: it.name, left: it.left, pack: p, tip: tipFor(it.name, it.cat), also: others.map(r => r.name), freeze: p.freeze || p.tin });
    }
  }
  const out = { groups, till, total: till, noPrice, leftovers, target: weeklyTarget() };
  if (!quick) {
    // the 4 weeks together: what you'd really spend over a month, whole packs and all
    const weeks = [1, 2, 3, 4].map(w => (w === rw ? till : shopPlan(w, getPlan(w), true).till));
    out.weeks = weeks; out.avg = weeks.reduce((a, b) => a + b, 0) / 4;
  }
  return out;
}
/**
 * Budget mode: build the cheapest week that still feels like real food.
 * Meals that share ingredients win, because you pay for whole packs (and use what's already in the cupboard). Favourites and the week's theme get a little head start,
 * and no dinner is cooked more than twice, no breakfast more than three times.
 */
export function budgetPlan(rw) {
  const ws = wsForRotation(rw);
  const un = unavailable(ws);
  const blocked = r => r.ingredients.some(i => un[norm(i.name)] && !un[norm(i.name)].sub);
  const theme = weekTheme(rw);
  const all = getRecipes().filter(r => !blocked(r));
  const pools = { breakfast: all.filter(r => r.meal === 'breakfast'), lunch: all.filter(r => r.meal === 'lunch'), dinner: all.filter(r => r.meal === 'dinner') };
  const MAX = { breakfast: 3, lunch: 1, dinner: 2 };
  // what the other three weeks already cook, so the month doesn't repeat itself
  const elsewhere = new Set([1, 2, 3, 4].filter(n => n !== rw).flatMap(n => { const p = getPlan(n); return DAYS.flatMap(d => ['breakfast', 'lunch', 'dinner'].map(s => p[d]?.[s]?.recipe)); }).filter(Boolean));
  const bonus = r => (r.fav ? 15 : 0) + (r.rating || 0) * 3 + (r.theme === theme ? 20 : 0) - (r.meal === 'dinner' && elsewhere.has(r.id) ? 40 : 0);
  const slots = [...DAYS.map(d => [d, 'dinner']), ...DAYS.map(d => [d, 'breakfast']), ['mon', 'lunch']];
  const plan = Object.fromEntries(DAYS.map((d, i) => [d, { breakfast: null, lunch: i === 0 ? null : { leftovers: true }, dinner: null }]));
  const carry = carryInto(rw);
  const cost = () => shopPlan(rw, plan, true, carry).total;
  const uses = id => slots.filter(([d, s]) => plan[d][s]?.recipe === id).length;
  const bestFor = (d, s) => {
    const keep = plan[d][s];
    let best = null, bestScore = Infinity;
    for (const r of pools[s]) {
      plan[d][s] = null;
      if (uses(r.id) >= MAX[s]) continue;
      plan[d][s] = { recipe: r.id };
      // the same dinner two nights running is dull: small nudge apart
      const i = DAYS.indexOf(d), prev = i > 0 && plan[DAYS[i - 1]][s]?.recipe === r.id, next = i < 4 && plan[DAYS[i + 1]]?.[s]?.recipe === r.id;
      const score = cost() - bonus(r) + (prev || next ? 25 : 0);
      if (score < bestScore) { bestScore = score; best = r; }
    }
    plan[d][s] = keep;
    return best;
  };
  for (const [d, s] of slots) { const r = bestFor(d, s); plan[d][s] = r ? { recipe: r.id } : null; }
  // second look: swap any meal for a cheaper one now the rest of the week is known
  for (let pass = 0; pass < 2; pass++) for (const [d, s] of slots) { const r = bestFor(d, s); if (r) plan[d][s] = { recipe: r.id }; }
  return plan;
}
/** Save a budget week, keeping the old plan so it can be undone */
export function applyBudgetPlan(rw) {
  const before = shopPlan(rw, getPlan(rw), true).total;
  store.set(`mealplan:w${rw}:undo`, getPlan(rw));
  const plan = budgetPlan(rw);
  savePlan(rw, plan);
  return { before, after: shopPlan(rw, plan, true).total };
}
export const canUndoBudget = rw => !!store.get(`mealplan:w${rw}:undo`, null);
export function undoBudgetPlan(rw) {
  const prev = store.get(`mealplan:w${rw}:undo`, null);
  if (prev) { savePlan(rw, prev); store.set(`mealplan:w${rw}:undo`, null); }
}

/** "≈3 left", "120 g left" */
export function leftLabel(left, pack) {
  const n = Math.round(left * 10) / 10;
  if (pack.base === 'g' || pack.base === 'ml') return `${Math.round(left)} ${pack.base} left`;
  if (pack.base === 'each') return n < 1 ? 'half left' : `≈${Math.floor(n)} left`;
  if (pack.base === 'tin') return `${n === 0.5 ? '½' : n} tin left`;
  if (pack.base === 'head' || pack.base === 'bunch') return `${n <= 0.5 ? 'half' : n < 1 ? 'most of it' : n} left`;
  return `≈${Math.floor(n)} ${pack.base}${Math.floor(n) === 1 ? '' : 's'} left`;
}

export const shopChecked = (rw, ws) => store.get(`shop:checked:${ws}:w${rw}`, {});
export function toggleShop(rw, ws, name) {
  store.update(`shop:checked:${ws}:w${rw}`, m => { m[name] = !m[name]; if (!m[name]) delete m[name]; }, {});
}
