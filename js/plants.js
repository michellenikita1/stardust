// Food log and the weekly summary: one tap = one standard portion. Every tap is kept.
// Toward 30: each food counts once a week (herbs & spices ¼), unprocessed, mostly unprocessed or fermented.
// Nutrients: summed per portion and compared with daily reference intakes × 7.
import * as store from './store.js';
import * as D from './dates.js';
import { uid } from './ui.js';
import { FOODS, CATS, NUTRIENTS } from './plants-data.js';

const norm = s => String(s || '').trim().toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ');
const single = s => s.replace(/ies$/, 'y').replace(/(oes|ches|shes)$/, m => m.slice(0, -2)).replace(/s$/, '');

// Each different food counts as 1 toward 30 (refined foods like white rice count 0)
const plantKey = f => f.id;
export const counts = f => f.w > 0;

// ---------- the list ----------
export const customFoods = () => store.get('plants:custom', []);
export function allFoods() {
  return [...FOODS, ...customFoods().map(c => ({ ...c, n: c.n || {}, custom: true, aliases: [] }))];
}
let index = null, indexOf = null;
function idx() {
  const list = allFoods();
  if (indexOf === list.length && index) return index;
  index = new Map();
  for (const f of list) for (const k of [f.name, ...(f.aliases || [])]) { const n = norm(k); if (!index.has(n)) index.set(n, f); if (!index.has(single(n))) index.set(single(n), f); }
  indexOf = list.length;
  return index;
}
export const food = id => allFoods().find(f => f.id === id);
/** Find a food by any name or alias ("Apples", "apple" and "Red apple" all find the same one) */
// recipe names that mean a food already on the list
const SAME_AS = { 'chopped tomatoes': 'tomato', 'tinned tomatoes': 'tomato', 'smoked salmon': 'salmon', 'fermented carrots': 'carrot', 'wholewheat pita': 'wholewheat bread', 'wholewheat tortillas': 'wholewheat bread', 'mange tout': 'sugar snap peas', mangetout: 'sugar snap peas', 'dark chocolate': 'cacao powder' };
export function findFood(name) {
  let n = norm(name); n = SAME_AS[n] || n;
  const m = idx();
  return m.get(n) || m.get(single(n)) || null;
}
/** Search box: names and aliases that start with or contain what you typed */
export function search(q, limit = 12) {
  const n = norm(q); if (!n) return [];
  const starts = [], has = [];
  for (const f of allFoods()) {
    const keys = [f.name, ...(f.aliases || [])].map(norm);
    if (keys.some(k => k.startsWith(n) || k.split(' ').some(w => w.startsWith(n)))) starts.push(f);
    else if (keys.some(k => k.includes(n))) has.push(f);
  }
  return [...starts, ...has].slice(0, limit);
}
export function addCustom(name, cat) {
  const existing = findFood(name); if (existing) return existing;
  const f = { id: 'c-' + uid(), name: name.trim().replace(/^./, c => c.toUpperCase()), cat, w: cat === 'herb' ? 0.25 : 1, portion: '1 portion' };
  store.update('plants:custom', l => [...l, f], []);
  index = null;
  return f;
}
export function removeCustom(id) { store.update('plants:custom', l => l.filter(f => f.id !== id), []); index = null; }

// ---------- the log ----------
const key = ws => `plants:log:${ws}`;
export const logged = ws => store.get(key(ws), []);
export function logFood(f, date = D.today(), src = '') {
  const e = { id: uid(), f: f.id, d: date, ...(src ? { src } : {}) };
  store.update(key(D.weekStart(date)), l => [...l, e], []);
  return e;
}
export function unlog(ws, entryId) { store.update(key(ws), l => l.filter(e => e.id !== entryId), []); }
/** Take a food off this week (your taps only). Returns what was removed, so it can be undone. */
export function unlogFood(ws, foodId) { const gone = logged(ws).filter(e => e.f === foodId); store.update(key(ws), l => l.filter(e => e.f !== foodId), []); return gone; }
export function restore(ws, entries) { store.update(key(ws), l => [...l, ...entries], []); }
export function removeEntries(ws, ids) { const s = new Set(ids); store.update(key(ws), l => l.filter(e => !s.has(e.id)), []); }
/** Log every food in a list of ingredient names (e.g. "Log this meal") */
export function logMeal(names, date = D.today(), src = 'meal') {
  const seen = new Set(); let n = 0;
  for (const name of names) { const f = findFood(name); if (f && !seen.has(f.id)) { seen.add(f.id); logFood(f, date, src); n++; } }
  return n;
}

/** Meals ticked as eaten on the meal plan, as log entries (worked out, not stored, so unticking removes them) */
let mealSource = () => [];
export function setMealSource(fn) { mealSource = fn; }

/** Everything eaten in a week: your taps + eaten meals. [{ f (food), d, id, src }] */
export function weekEntries(ws) {
  const mine = logged(ws).map(e => ({ ...e, food: food(e.f) })).filter(e => e.food);
  const meals = mealSource(ws).flatMap(({ names, date, slot }) => names.map(nm => findFood(nm)).filter(Boolean).map(f => ({ id: `meal-${slot}-${f.id}`, f: f.id, d: date, src: 'plan', food: f })));
  return [...mine, ...meals];
}

/** The 30 count: each food once, weighted; plus per-category counts */
export function weekCount(ws) {
  const seen = new Map();
  for (const e of weekEntries(ws)) if (e.food.w > 0) { const k = plantKey(e.food); if (!seen.has(k)) seen.set(k, e.food); }
  const byCat = Object.fromEntries(CATS.map(c => [c.id, 0]));
  let score = 0;
  for (const f of seen.values()) { byCat[f.cat] = (byCat[f.cat] || 0) + 1; score += 1; }
  return { score: Math.round(score * 100) / 100, byCat, foods: [...seen.values()] };
}
export const plantScore = ws => weekCount(ws).score;
export const fmtScore = n => { const w = Math.floor(n), r = n - w; return (w || !r ? String(w) : '') + (r ? ({ 0.25: '¼', 0.5: '½', 0.75: '¾' })[Math.round(r * 4) / 4] || '' : ''); };

// ---------- nutrients ----------
// Daily reference intakes for women aged 31–50 (RDA, or AI where no RDA exists).
// Source: US National Academies Dietary Reference Intakes, as summarised by the NIH Office of Dietary Supplements.
export const DRI = { fibre: 25, iron: 18, calcium: 1000, magnesium: 320, potassium: 2600, zinc: 8, folate: 400, vitA: 700, vitC: 75, vitD: 15, vitE: 15, vitK: 90, b12: 2.4, omega3: 1.1 };
export const DRI_SOURCE = 'Daily reference intakes for women aged 31–50, from the US National Academies (via the NIH Office of Dietary Supplements), × the days counted.';
export const body = () => store.get('private:body', {});
export const saveBody = b => store.set('private:body', b);

/** This week's activity, read from your fitness log */
export function activity(ws) {
  const list = store.get(`fit:${ws}`, []); // the fitness log, by week
  const hikes = list.filter(s => s.activity === 'Hike');
  const workouts = list.filter(s => s.activity !== 'Hike');
  const mins = list.reduce((a, s) => a + (+s.duration || 0), 0);
  const km = hikes.reduce((a, s) => a + (+s.km || 0), 0);
  const longHike = hikes.some(s => (+s.km || 0) >= 8 || (+s.duration || 0) >= 150);
  const level = list.length >= 4 || mins >= 180 || longHike ? 'active' : list.length <= 1 && mins < 90 ? 'light' : 'moderate';
  const parts = [];
  if (workouts.length) parts.push(`${workouts.length} workout${workouts.length > 1 ? 's' : ''}`);
  if (hikes.length) parts.push(`${hikes.length} hike${hikes.length > 1 ? 's' : ''}${km ? `, ${Math.round(km * 10) / 10} km` : ''}`);
  return { list, hikes, workouts, mins, km, longHike, level, label: parts.join(' + ') || 'No activity logged' };
}
export const PROTEIN_PER_KG = { light: 0.8, moderate: 1.0, active: 1.2 };

const statusOf = r => (r >= 0.9 ? 'good' : r >= 0.6 ? 'mid' : 'low');
export const STATUS_LABEL = { good: 'well covered', mid: 'borderline', low: 'low' };

/** The weekly summary */
export function summary(ws, { exclude = [] } = {}) {
  const entries = weekEntries(ws);
  // midweek, compare with the days so far; a finished week uses all 7
  const days = ws === D.weekStart(D.today()) ? D.dow(D.today()) + 1 : 7;
  const total = Object.fromEntries(NUTRIENTS.map(([k]) => [k, 0]));
  for (const e of entries) for (const [k] of NUTRIENTS) total[k] += +(e.food.n?.[k] || 0);
  const act = activity(ws);
  const kg = +body().weight || 0;
  const perKg = PROTEIN_PER_KG[act.level];
  const targets = { ...DRI, protein: kg ? perKg * kg : 46 };
  const rows = NUTRIENTS.map(([k, label, unit]) => {
    const target = targets[k] * days;
    const r = target ? total[k] / target : 0;
    return { k, label, unit, total: total[k], target, ratio: r, status: statusOf(r) };
  });
  const ex = new Set(exclude.map(norm));
  const ok = f => !ex.has(norm(f.name)) && !(f.aliases || []).some(a => ex.has(norm(a)));
  rows.filter(r => r.status === 'low').forEach(r => {
    // richest sources first, from different kinds of food where possible (fish still shows up for vitamin D)
    const plantFirst = !['b12', 'vitD'].includes(r.k);
    const isPlant = f => !['animal', 'dairy'].includes(f.cat);
    const pool = FOODS.filter(f => ok(f) && f.w > 0 && (f.n[r.k] || 0) > 0).sort((a, b) => (plantFirst ? isPlant(b) - isPlant(a) : 0) || b.n[r.k] - a.n[r.k]);
    const picks = [];
    for (const f of pool) if (picks.length < 3 && !picks.some(p => p.cat === f.cat)) picks.push(f);
    for (const f of pool) if (picks.length < 3 && !picks.includes(f)) picks.push(f);
    r.ideas = picks.map(f => f.name);
  });
  const count = weekCount(ws);
  const plantCats = CATS.filter(c => ['veg', 'fruit', 'grain', 'legume', 'nut', 'herb'].includes(c.id));
  const sorted = [...plantCats].sort((a, b) => count.byCat[b.id] - count.byCat[a.id]);
  return { days, entries, rows, act, kg, perKg, proteinDay: targets.protein, count, best: sorted[0], weakest: sorted[sorted.length - 1], portions: entries.length };
}

// ---------- tips from what you actually ate ----------
const IRON_PLANT = f => !['animal', 'dairy'].includes(f.cat) && (f.n?.iron || 0) >= 1.5;
const VIT_C = f => (f.n?.vitC || 0) >= 15;
const CALCIUM = f => (f.n?.calcium || 0) >= 150;
const OMEGA = f => (f.n?.omega3 || 0) >= 1;
const FAT_SOLUBLE = f => (f.n?.vitA || 0) >= 300 || (f.n?.vitK || 0) >= 60;
const FAT = f => ['avocado', 'olive-oil'].includes(f.id) || f.cat === 'nut';
const list = fs => [...new Set(fs.map(f => f.name))].slice(0, 3).join(', ');
/** Up to 5 tips, most useful first, based on this week's log */
export function habitTips(ws, S) {
  const byDay = {};
  for (const e of S.entries) (byDay[e.d] = byDay[e.d] || []).push(e.food);
  const days = Object.entries(byDay);
  const tips = [];
  const ironDays = days.filter(([, fs]) => fs.some(IRON_PLANT));
  if (ironDays.length) {
    const noC = ironDays.filter(([, fs]) => !fs.some(VIT_C));
    if (noC.length) tips.push({ t: 'Pair iron with vitamin C', x: `On ${noC.map(([d]) => D.DOW_LONG[D.dow(d)]).slice(0, 3).join(', ')} you had iron-rich plants (${list(noC.flatMap(([, fs]) => fs.filter(IRON_PLANT)))}) but no vitamin C food. Plant iron is absorbed much better with vitamin C at the same meal: peppers, tomato, citrus, kiwi, strawberries or broccoli.` });
    else tips.push({ t: 'Iron + vitamin C ✦', x: 'Every day you had iron-rich plants, you also had a vitamin C food. Keep pairing them in the same meal.' });
    const mixed = ironDays.filter(([, fs]) => fs.some(CALCIUM));
    if (mixed.length) tips.push({ t: 'Keep calcium and iron apart', x: `Calcium gets in the way of iron. You had calcium-rich foods (${list(mixed.flatMap(([, fs]) => fs.filter(CALCIUM)))}) on the same day as iron-rich ones (${list(mixed.flatMap(([, fs]) => fs.filter(IRON_PLANT)))}). If they were in the same meal, keep them about 2 hours apart next time: kefir or yoghurt as a snack, not with the lentils.` });
    tips.push({ t: 'Tea and coffee between meals', x: 'Tea and coffee also reduce iron absorption. Have them an hour or so away from iron-rich meals.' });
  }
  const fatSol = S.entries.map(e => e.food).filter(FAT_SOLUBLE);
  if (fatSol.length && !S.entries.some(e => FAT(e.food))) tips.push({ t: 'Add a little healthy fat', x: `Vitamins A, E and K need fat to be absorbed. With ${list(fatSol)}, add a drizzle of olive oil, some avo, nuts or seeds.` });
  const cat = c => S.entries.filter(e => e.food.cat === c).length;
  if (!cat('ferment')) tips.push({ t: 'A ferment a day', x: 'No fermented foods logged yet. A spoon of sauerkraut or kimchi, or a glass of kefir or amasi, feeds your gut bacteria.' });
  if (cat('legume') < 3) tips.push({ t: 'More beans and lentils', x: 'Aim for beans, lentils or chickpeas 3+ times a week: fibre, protein, iron and folate in one.' });
  else if (cat('legume') >= 5) tips.push({ t: 'Lots of legumes ✦', x: 'Soaking dried beans and rinsing tinned ones helps you absorb more iron and zinc, and eases bloating.' });
  if (!S.entries.some(e => OMEGA(e.food))) tips.push({ t: 'Omega-3', x: 'Nothing rich in omega-3 yet: a few walnuts, a spoon of chia or flax seeds, or salmon or sardines twice a week.' });
  const vc = S.rows.find(r => r.k === 'vitC');
  if (vc && vc.status !== 'good') tips.push({ t: 'Some vitamin C raw', x: 'Cooking and storing break down vitamin C, so eat some fruit and veg raw: pepper strips, citrus, kiwi, strawberries.' });
  const last = weekEntries(D.addDays(ws, -7)).reduce((a, e) => a + (+e.food.n?.fibre || 0), 0);
  const now = S.rows.find(r => r.k === 'fibre')?.total || 0;
  if (last > 0 && now > last * 1.4) tips.push({ t: 'More fibre: more water', x: 'Your fibre is well up on last week. Drink more water as fibre goes up, or it can cause bloating.' });
  return tips.slice(0, 6);
}
