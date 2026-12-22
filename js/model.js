// Shared data helpers used by several pages.
import * as store from './store.js';
import * as D from './dates.js';
import { DEFAULT_HABITS, DEFAULT_ROUTINES, ROUTINE_TIMES, DEFAULT_CLEANING, NIGHT_READ } from './defaults.js';

// ---------- days ----------
export const dayKey = d => `day:${d}`;
export const getDay = d => store.get(dayKey(d), {});
export function updateDay(d, fn) { store.update(dayKey(d), day => { fn(day); }, {}); }
export function getMode(d) {
  const m = getDay(d).mode;
  if (m) return m;
  return store.get('settings', {}).defaultMode || 'med';
}

// ---------- habits ----------
export const getHabits = () => store.get('habits', DEFAULT_HABITS).filter(h => !h.archived);
export const getAllHabits = () => store.get('habits', DEFAULT_HABITS);
export const saveHabits = list => store.set('habits', list);
export const habitDone = (id, d) => !!getDay(d).habits?.[id];
export const habitMinutes = (id, d) => getDay(d).habitMinutes?.[id] || 0;
/** Total reading minutes (all habits marked "counts as reading") over a list of dates */
export function readingMinutes(dates) {
  const ids = getAllHabits().filter(h => h.reading).map(h => h.id);
  return dates.reduce((s, d) => s + ids.reduce((a, id) => a + habitMinutes(id, d), 0), 0);
}
export const fmtMins = m => m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m} min`;

/** One-time update: Journaling becomes "Read at night" (journaling no longer tracked) */
export function migrate() {
  const saved = store.get('habits', null);
  if (saved && saved.some(h => h.id === 'journal')) {
    let list = saved.filter(h => h.id !== 'journal');
    if (!list.some(h => h.id === 'nightread')) list.push(NIGHT_READ);
    list = list.map(h => (h.id === 'reading' ? { ...h, minutes: true, reading: true } : h));
    store.set('habits', list);
  }
}
export function toggleHabit(id, d) {
  let now;
  updateDay(d, day => { day.habits = day.habits || {}; now = !day.habits[id]; if (now) day.habits[id] = true; else delete day.habits[id]; });
  return now;
}

/** "Never miss twice" chain: done days counted until two misses in a row. */
export function chain(id, from = D.today()) {
  let d = from, count = 0, missRun = 0;
  if (!habitDone(id, d)) d = D.addDays(d, -1); // today isn't over yet
  for (let i = 0; i < 400; i++) {
    if (habitDone(id, d)) { count++; missRun = 0; }
    else if (++missRun >= 2) break;
    d = D.addDays(d, -1);
  }
  return count;
}
/** What gentle message fits this habit today? */
export function habitState(id, d = D.today()) {
  if (habitDone(id, d)) return 'done';
  const y1 = habitDone(id, D.addDays(d, -1)), y2 = habitDone(id, D.addDays(d, -2));
  if (!y1 && y2) return 'comeback';   // missed once: never miss twice
  if (!y1 && !y2) {                   // fresh start, but only if there's some recent history
    for (let i = 3; i <= 21; i++) if (habitDone(id, D.addDays(d, -i))) return 'fresh';
  }
  return 'open';
}

// ---------- routines (hair-wash day / no-wash day) ----------
export const getRoutines = () => store.get('routines', DEFAULT_ROUTINES);
export const getRoutineTimes = () => ({ ...ROUTINE_TIMES, ...store.get('settings', {}).routineTimes });
/** Which routine today: day choice, else the last one chosen */
export function routineType(d) { return getDay(d).routineType || store.get('settings', {}).routineType || 'nowash'; }
/** Today's blocks with today's tweaks (order and minutes) applied, plus worked-out times */
export function getRoutine(d) {
  const type = routineType(d);
  const base = getRoutines()[type] || [];
  const adj = getDay(d).routineAdj?.[type] || {};
  let blocks = base.map(b => ({ ...b, minutes: adj.minutes?.[b.id] ?? b.minutes }));
  if (adj.order) blocks.sort((a, b) => idx(adj.order, a.id) - idx(adj.order, b.id));
  let t = D.toMin(getRoutineTimes().wake);
  blocks = blocks.map(b => { const out = { ...b, time: D.fromMin(t) }; t += b.minutes; return out; });
  return { type, blocks, end: D.fromMin(t), endMin: t, target: getRoutineTimes().out, adjusted: !!(adj.order || adj.minutes) };
}
const idx = (arr, id) => { const i = arr.indexOf(id); return i < 0 ? 999 : i; };

// ---------- cycle ----------
export const getCycle = () => store.get('cycle', { starts: [], length: 28, period: 5 });
/** Average cycle length from logged start dates (falls back to the setting) */
export function cycleLength() {
  const c = getCycle();
  const s = [...c.starts].sort();
  const gaps = [];
  for (let i = 1; i < s.length; i++) { const g = D.diffDays(s[i - 1], s[i]); if (g >= 20 && g <= 45) gaps.push(g); }
  const recent = gaps.slice(-6);
  return recent.length ? Math.round(recent.reduce((a, b) => a + b, 0) / recent.length) : (c.length || 28);
}
/** Cycle day, phase and next period for a date, or null if no start date logged */
export function cycleInfo(d = D.today()) {
  const c = getCycle();
  const past = c.starts.filter(s => s <= d).sort();
  if (!past.length) return null;
  const last = past[past.length - 1];
  const len = cycleLength();
  const day = D.diffDays(last, d) + 1;
  const ov = len - 14; // ovulation is roughly 14 days before the next period
  const period = c.period || 5;
  let phase = day <= period ? 'menstrual' : day < ov - 1 ? 'follicular' : day <= ov + 1 ? 'ovulatory' : 'luteal';
  return { day, phase, len, last, next: D.addDays(last, len), late: day > len };
}

// ---------- cleaning ----------
export const getCleaning = () => store.get('cleaning:lists', DEFAULT_CLEANING);
export const saveCleaning = lists => store.set('cleaning:lists', lists);
const periodOf = {
  daily: d => d,
  weekly: d => D.weekStart(d),
  monthly: d => D.monthKey(d),
  yearly: d => D.yearKey(d),
};
/** Done for the current day/week/month/year? (This is how tasks auto-reset.) */
export function cleanDone(freq, taskId, d = D.today()) {
  const last = store.get('cleaning:done', {})[taskId];
  if (!last) return false;
  return periodOf[freq](last) === periodOf[freq](d) && last <= d;
}
export function toggleClean(freq, taskId, d = D.today()) {
  const was = cleanDone(freq, taskId, d);
  store.update('cleaning:done', m => {
    if (was) { if (m[taskId + ':prev']) { m[taskId] = m[taskId + ':prev']; } else delete m[taskId]; delete m[taskId + ':prev']; }
    else { if (m[taskId]) m[taskId + ':prev'] = m[taskId]; m[taskId] = d; }
  }, {});
  return !was;
}
export function lastCleaned(taskId) { return store.get('cleaning:done', {})[taskId] || null; }

/** Small wins today: everything ticked */
export function winsToday(d = D.today()) {
  const day = getDay(d);
  const n = o => Object.values(o || {}).filter(Boolean).length;
  const cleaning = getCleaningAll().filter(([f, t]) => store.get('cleaning:done', {})[t.id] === d).length;
  const hard = store.get('hard', []).filter(x => x.done === d).length;
  return n(day.habits) + n(day.routine) + (day.evening ? 1 : 0) + (day.checkin && Object.keys(day.checkin).length ? 1 : 0) + cleaning + hard;
}
function getCleaningAll() { const l = getCleaning(); return Object.entries(l).flatMap(([f, arr]) => arr.map(t => [f, t])); }
