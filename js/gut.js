// Gut Reset Week: a 7-day plan (breakfast, lunch, dinner, snack) with 30+ plants and a ferment every day.
// Excluding a food swaps every meal that has it for another recipe in the same slot that keeps the week on track.
import * as store from './store.js';
import * as D from './dates.js';
import { uid } from './ui.js';
import { GUT_RECIPES, GUT_FERMENTS } from './gut-data.js';
import * as PL from './plants.js';
import { packFor, toPackUnits } from './packs.js';
import { saveReminders } from './reminders.js';

export const DAYS7 = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const SLOTS = [['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snack', 'Snack']];
const MAX_USES = 3; // repeats are fine: you're finishing the packs you bought
const maxUses = id => (['breakfast', 'snack'].includes(recipe(id)?.slot) ? 4 : MAX_USES); // the same breakfast most days is normal
const TARGET = 30; // 30 different foods: enough variety, and still affordable
const norm = s => String(s || '').trim().toLowerCase();

export const recipe = id => GUT_RECIPES.find(r => r.id === id);
export const excluded = () => store.get('gut:exclude', []);
export const getPlan = () => store.get('gut:plan', null);
const savePlan = p => store.set('gut:plan', p);

/** Does a recipe (or ferment) use a food you don't eat? Matches names and the food list's aliases. */
function blocker(ex) {
  const ids = new Set(ex.map(n => PL.findFood(n)?.id).filter(Boolean));
  const names = new Set(ex.map(norm));
  return name => names.has(norm(name)) || ids.has(PL.findFood(name)?.id);
}
export const usesExcluded = (r, ex = excluded()) => { const b = blocker(ex); return (r.ingredients || []).some(i => b(Array.isArray(i) ? i[0] : i.name)); };

/** The plants in a recipe, as food-list entries (weighted, once each) */
export function plantsOf(r) {
  const seen = new Map();
  for (const i of r.ingredients) { const f = PL.findFood(i.name); if (f && f.w > 0 && !seen.has(f.id)) seen.set(f.id, f); }
  return [...seen.values()];
}
const weight = foods => foods.length; // every different food counts as 1
export function weekPlants(plan) {
  const seen = new Map();
  forEachMeal(plan, r => plantsOf(r).forEach(f => seen.set(f.id, f)));
  return { foods: [...seen.values()], score: weight([...seen.values()]) };
}
function forEachMeal(plan, fn) { DAYS7.forEach(d => SLOTS.forEach(([s]) => { const id = plan?.days?.[d]?.[s]; const r = id && recipe(id); if (r) fn(r, d, s); })); }

/** What a slot needs: weekdays ≤30 min, a packable lunch on Saturday, a recovery dinner on Saturday */
const fits = (r, d, s) => {
  if (r.slot !== s) return false;
  if (['mon', 'tue', 'wed', 'thu', 'fri'].includes(d)) return r.tags.includes('weekday') || r.mins <= 30;
  if (d === 'sat' && s === 'lunch') return r.tags.includes('hike');
  if (d === 'sat' && s === 'dinner') return r.tags.includes('recovery');
  return true;
};

// ---------- whole packs: what a meal adds to the shop ----------
const UNKNOWN_PACK = 15; // rand estimate for an item with no pack price yet
function ingUnits(i) {
  const p = packFor(i.name);
  if (!p || !(+p.size > 0)) return { p: null, u: 1 };
  const v = toPackUnits(i.qty, i.unit, p);
  return { p, u: v == null ? p.size * 0.25 : v };
}
function planNeeds(plan, skip) {
  const need = {};
  forEachMeal(plan, (r, d, s) => { if (skip && d === skip[0] && s === skip[1]) return; r.ingredients.forEach(i => { const k = norm(i.name); need[k] = (need[k] || 0) + ingUnits(i).u; }); });
  return need;
}
/** Extra rand a recipe adds to the shop: a pack you've already bought for another meal costs nothing until it runs out */
function extraCost(r, need) {
  let cost = 0; const add = {};
  r.ingredients.forEach(i => { const k = norm(i.name); add[k] = (add[k] || 0) + ingUnits(i).u; });
  for (const [k, u] of Object.entries(add)) {
    const p = ingUnits({ name: k, qty: 1, unit: '' }).p;
    const before = need[k] || 0;
    if (!p) { if (!before) cost += UNKNOWN_PACK; continue; }
    const packs = n => Math.ceil(n / p.size - 0.02);
    cost += (packs(before + u) - packs(before)) * (+p.price || UNKNOWN_PACK);
  }
  return cost;
}

/** Pick the best recipe for one slot, given everything else in the plan */
function pick(plan, d, s, { avoid = null, ok }) {
  const uses = id => DAYS7.reduce((n, dd) => n + SLOTS.filter(([ss]) => plan.days[dd][ss] === id && !(dd === d && ss === s)).length, 0);
  const others = new Set();
  forEachMeal(plan, (r, dd, ss) => { if (!(dd === d && ss === s)) plantsOf(r).forEach(f => others.add(f.id)); });
  const enough = others.size >= TARGET; // 30 reached: now finish the packs already bought
  const need = planNeeds(plan, [d, s]);
  const dayHasFerment = SLOTS.some(([ss]) => ss !== s && recipe(plan.days[d][ss])?.ferment);
  let best = null, bestScore = -Infinity;
  for (const r of GUT_RECIPES) {
    if (!fits(r, d, s) || !ok(r) || r.id === avoid || uses(r.id) >= maxUses(r.id)) continue;
    const fresh = plantsOf(r).filter(f => !others.has(f.id));
    // until 30: new foods matter most. After 30: the cheapest meal wins (it uses packs you already have)
    let score = (enough ? -fresh.length * 1.5 : Math.min(fresh.length, TARGET - others.size) * 3) - extraCost(r, need) / 6 - uses(r.id) * 2;
    if (r.ferment && !dayHasFerment) score += 6;
    // the same recipe on the next or previous day feels samey: a small nudge apart (repeats are still fine)
    const i = DAYS7.indexOf(d);
    if ([DAYS7[i - 1], DAYS7[i + 1]].some(dd => dd && plan.days[dd][s] === r.id)) score -= 7;
    // a stable, varied order rather than always the same favourite
    score += ((r.id.length * 7 + i * 3) % 5) * 0.1;
    if (score > bestScore) { bestScore = score; best = r; }
  }
  return best;
}

// ---------- the whole week: cheap, 30 foods, a ferment a day, not samey ----------
let prepCache = null;
function prepped() {
  if (prepCache) return prepCache;
  prepCache = new Map(GUT_RECIPES.map(r => {
    const ings = r.ingredients.map(i => { const { p, u } = ingUnits(i); return { k: norm(i.name), u, size: p ? +p.size : 0, price: p ? (+p.price || UNKNOWN_PACK) : UNKNOWN_PACK }; });
    return [r.id, { ings, plants: plantsOf(r).map(f => f.id), ferment: !!r.ferment }];
  }));
  return prepCache;
}
/** Lower is better. Rand of the shop, plus penalties for what makes a week worse. */
function weekScore(plan) {
  const P = prepped();
  const need = {}, meta = {}, plants = new Set(), uses = {};
  let penalty = 0;
  for (const d of DAYS7) {
    let ferment = false;
    for (const [s] of SLOTS) {
      const id = plan.days[d][s]; const x = id && P.get(id);
      if (!x) { penalty += 500; continue; }
      uses[id] = (uses[id] || 0) + 1;
      if (x.ferment) ferment = true;
      x.plants.forEach(p => plants.add(p));
      x.ings.forEach(i => { need[i.k] = (need[i.k] || 0) + i.u; meta[i.k] = i; });
    }
    if (!ferment) penalty += 120;
  }
  let cost = 0;
  for (const [k, n] of Object.entries(need)) { const m = meta[k]; cost += m.size ? Math.ceil(n / m.size - 0.02) * m.price : m.price; }
  if (plants.size < TARGET) penalty += (TARGET - plants.size) * 150;
  else penalty += (plants.size - TARGET) * 6; // 30 is the goal: much more means more to buy
  for (const [id, n] of Object.entries(uses)) { const max = maxUses(id); if (n > max) penalty += 400 * (n - max); }
  // the same meal two days running is fine (cook once, eat twice); three in a row is too much
  for (const [s] of SLOTS) for (let i = 2; i < 7; i++) {
    const a = plan.days[DAYS7[i]][s];
    if (a && a === plan.days[DAYS7[i - 1]][s] && a === plan.days[DAYS7[i - 2]][s]) penalty += 80;
  }
  return cost + penalty;
}
/** Keep swapping single meals while the week gets better */
function improve(plan, ok, free) {
  for (let pass = 0; pass < 4; pass++) {
    let better = false;
    for (const d of DAYS7) for (const [s] of SLOTS) {
      if (free && !free.has(`${d}-${s}`)) continue;
      const cur = plan.days[d][s];
      let best = cur, bestScore = weekScore(plan);
      for (const r of GUT_RECIPES) {
        if (r.id === cur || !fits(r, d, s) || !ok(r)) continue;
        plan.days[d][s] = r.id;
        const sc = weekScore(plan);
        if (sc < bestScore - 0.5) { bestScore = sc; best = r.id; }
      }
      plan.days[d][s] = best;
      if (best !== cur) better = true;
    }
    if (!better) break;
  }
}

/** Make sure each day has a ferment, swapping one slot if needed */
function fixFerments(plan, ok) {
  for (const d of DAYS7) {
    if (SLOTS.some(([s]) => recipe(plan.days[d][s])?.ferment)) continue;
    for (const [s] of [['snack'], ['breakfast'], ['lunch'], ['dinner']]) {
      const alt = GUT_RECIPES.find(r => r.ferment && fits(r, d, s) && ok(r) && DAYS7.reduce((n, dd) => n + SLOTS.filter(([ss]) => plan.days[dd][ss] === r.id).length, 0) < MAX_USES);
      if (alt) { plan.days[d][s] = alt.id; break; }
    }
  }
}

/** Build or rebuild the week. keep=true keeps every meal that's still allowed and only fills the gaps. */
export function build({ start = getPlan()?.start || D.weekStart(D.today()), keep = false } = {}) {
  const ex = excluded();
  const ok = r => !usesExcluded(r, ex);
  const old = getPlan();
  const plan = { start, days: Object.fromEntries(DAYS7.map(d => [d, Object.fromEntries(SLOTS.map(([s]) => [s, keep && old?.days?.[d]?.[s] && ok(recipe(old.days[d][s]) || { ingredients: [] }) ? old.days[d][s] : null]))])) };
  let swapped = 0; const free = new Set();
  for (const d of DAYS7) for (const [s] of SLOTS) {
    if (plan.days[d][s]) continue;
    free.add(`${d}-${s}`);
    const r = pick(plan, d, s, { ok });
    plan.days[d][s] = r ? r.id : null;
    if (keep && old?.days?.[d]?.[s]) swapped++;
  }
  prepCache = null; // prices may have changed
  improve(plan, ok, keep ? free : null);
  fixFerments(plan, ok);
  savePlan(plan);
  return { plan, swapped, ...check(plan) };
}
/** Swap one meal for the next best in the same slot */
export function swap(d, s) {
  const plan = getPlan(); const ex = excluded();
  // the best other recipe for this slot, judged on the whole week
  const ok = x => !usesExcluded(x, ex), cur = plan.days[d][s];
  let r = null, best = Infinity;
  for (const x of GUT_RECIPES) {
    if (x.id === cur || !fits(x, d, s) || !ok(x)) continue;
    plan.days[d][s] = x.id; const sc = weekScore(plan);
    if (sc < best) { best = sc; r = x; }
  }
  plan.days[d][s] = cur;
  if (!r) return false;
  plan.days[d][s] = r.id;
  fixFerments(plan, x => !usesExcluded(x, ex));
  savePlan(plan);
  return r;
}
/** Is the week on track? */
export function check(plan = getPlan()) {
  const empty = []; const noFerment = [];
  DAYS7.forEach(d => { SLOTS.forEach(([s, l]) => { if (!plan.days[d][s]) empty.push(`${D.DOW_LONG[DAYS7.indexOf(d)]} ${l.toLowerCase()}`); }); if (!SLOTS.some(([s]) => recipe(plan.days[d][s])?.ferment)) noFerment.push(D.DOW_LONG[DAYS7.indexOf(d)]); });
  const wp = weekPlants(plan);
  return { empty, noFerment, plants: wp.score, plantFoods: wp.foods };
}

export function exclude(name) {
  const n = name.trim(); if (!n) return null;
  store.update('gut:exclude', l => (l.some(x => norm(x) === norm(n)) ? l : [...l, n]), []);
  return getPlan() ? build({ keep: true }) : null;
}
export function include(name) {
  store.update('gut:exclude', l => l.filter(x => norm(x) !== norm(name)), []);
}

// ---------- shopping list & Sunday prep ----------
export function shopping(plan = getPlan()) {
  const items = new Map();
  forEachMeal(plan, r => r.ingredients.forEach(i => {
    const k = norm(i.name);
    const it = items.get(k) || { name: i.name, cat: i.cat || 'pantry', qty: {}, uses: new Set() };
    it.qty[i.unit || ''] = (it.qty[i.unit || ''] || 0) + (+i.qty || 0);
    it.uses.add(r.name); items.set(k, it);
  }));
  const groups = {};
  let total = 0, keeps = 0;
  for (const it of items.values()) {
    const p = packFor(it.name);
    it.amount = Object.entries(it.qty).filter(([, q]) => q).map(([u, q]) => `${Math.round(q * 100) / 100}${u ? ' ' + u : ''}`).join(' + ');
    if (p && +p.size > 0) {
      let need = 0; for (const [u, q] of Object.entries(it.qty)) { const v = toPackUnits(q, u, p); need += v == null ? p.size * 0.25 : v; }
      it.pack = p;
      it.packs = Math.max(1, Math.ceil(need / p.size - 0.02));
      it.left = it.packs * p.size - need;
      it.cost = +p.price > 0 ? it.packs * p.price : 0;
      it.lasts = !!(p.staple || p.frozen || (p.keeps || 7) >= 14);
      if (it.lasts && it.cost) keeps += it.cost * Math.max(0, it.left) / (it.packs * p.size);
      if (!Number.isFinite(it.cost)) it.cost = 0;
      total += it.cost;
    }
    (groups[it.cat] = groups[it.cat] || []).push({ ...it, uses: [...it.uses] });
  }
  Object.values(groups).forEach(g => g.sort((a, b) => a.name.localeCompare(b.name)));
  return { groups, total, keeps };
}
export function prepPlan(plan = getPlan()) {
  const seen = new Map();
  forEachMeal(plan, r => { if (r.prep && !seen.has(r.id)) seen.set(r.id, { name: r.name, prep: r.prep }); });
  return [...seen.values()];
}

// ---------- ferments & jars ----------
export const ferments = () => GUT_FERMENTS;
export const jars = () => store.get('gut:jars', []);
export function startJar(fermentId, start = D.today()) {
  const f = GUT_FERMENTS.find(x => x.id === fermentId);
  const from = D.addDays(start, Math.max(0, Math.floor(f.ready[0]))), to = D.addDays(start, Math.ceil(f.ready[1]));
  const remId = 'my-jar-' + uid();
  const jar = { id: uid(), ferment: f.id, name: f.name, start, from, to, remId };
  store.update('gut:jars', l => [jar, ...l], []);
  // a phone nudge to check it (if phone reminders are on)
  const checkDay = f.ready[1] <= 1 ? D.addDays(start, 1) : D.addDays(start, Math.max(1, Math.floor(f.ready[0])));
  saveReminders(x => { x.list.push({ id: remId, custom: true, label: `Check your ${f.name.split(' (')[0].toLowerCase()} jar`, note: `Started ${D.niceDate(start)}. Taste it, check it’s under the brine, and look for anything fuzzy.`, time: '18:00', on: true, date: checkDay }); });
  return jar;
}
export function removeJar(id) {
  const j = jars().find(x => x.id === id);
  store.update('gut:jars', l => l.filter(x => x.id !== id), []);
  if (j?.remId) saveReminders(x => { x.list = x.list.filter(r => r.id !== j.remId); });
}

// ---------- daily check-in ----------
export const CHECK = [['energy', 'Energy'], ['bloating', 'Bloating', true], ['digestion', 'Digestion'], ['mood', 'Mood'], ['sleep', 'Sleep']];
export const checkins = () => store.get('gut:checkins', {});
export function setCheck(date, k, v) { store.update('gut:checkins', m => { m[date] = { ...(m[date] || {}), [k]: v }; }, {}); }
export const dayDate = (plan, d) => D.addDays(plan.start, DAYS7.indexOf(d));
