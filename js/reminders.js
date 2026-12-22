// Stage 5: phone reminders and the weekly email.
// Your choices live in the "reminders" record. A small Supabase function checks them every 15 minutes and sends
// what's due. This file also keeps a short "week so far" summary up to date for the Sunday email.
import * as store from './store.js';
import * as D from './dates.js';
import * as M from './model.js';
import * as F from './food-model.js';
import { weekNumbers, getWins } from './pages/heart.js';
import { monthStats, ruleSplit, getJar } from './pages/budget.js';
import { getManifest } from './pages/manifest.js';
import { getWeek } from './pages/planner.js';

const ALL = [0, 1, 2, 3, 4, 5, 6];
export const DEFAULT_REMINDERS = () => ({
  tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Johannesburg',
  list: [
    { id: 'morning', label: 'Good morning + this week’s affirmation', time: M.getRoutineTimes().wake || '04:45', days: ALL, on: true },
    { id: 'water', label: 'Water check', time: '10:30', days: [0, 1, 2, 3, 4], on: false },
    { id: 'evening', label: 'Gentle habit check (only if habits are still open)', time: '19:00', days: ALL, on: true },
    { id: 'spend', label: 'Log today’s spending', time: '19:45', days: ALL, on: false },
    { id: 'read', label: 'Read instead of a series', time: '20:30', days: ALL, on: true },
    { id: 'weekend', label: 'Your weekend to-do list', time: '08:00', days: [5], on: true },
    { id: 'reset', label: 'Sunday reset', time: '09:00', days: [6], on: true },
    { id: 'review', label: 'Weekly review', time: '17:00', days: [6], on: true },
    { id: 'commission', label: 'Payday: add this month’s commission', time: '09:00', dom: 25, on: true },
    { id: 'period', label: 'Period may start tomorrow', time: '07:30', on: true },
  ],
  email: { on: true, to: '', day: 6, time: '18:00', focus: ['wins', 'habits', 'fitness', 'food', 'reading', 'money', 'manifest', 'next'] },
});
export const EMAIL_FOCUS = [
  ['wins', 'Wins of the week'], ['habits', 'Habits'], ['fitness', 'Fitness'], ['food', '30 a week'], ['reading', 'Reading'],
  ['money', 'Money (50/30/20, no-spend days, bond, Adventure Jar)'], ['manifest', 'Manifestation and weekly review'], ['next', 'Next week (goal and weekend list)'],
];
export const getReminders = () => {
  const d = DEFAULT_REMINDERS(), saved = store.get('reminders', null);
  if (!saved) return d;
  // keep reminders added in later updates
  const list = [...saved.list, ...d.list.filter(x => !saved.list.some(y => y.id === x.id))];
  return { ...d, ...saved, list, email: { ...d.email, ...saved.email } };
};
export const saveReminders = fn => store.update('reminders', fn, getReminders());
export const pushConfig = () => store.get('push:config', null);

// ---------- keys (made once, on your device) ----------
const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
/** Makes the notification keys. The private half is shown once to paste into Supabase, and is never saved here. */
export async function makeKeys() {
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const publicKey = await crypto.subtle.exportKey('jwk', kp.publicKey);
  const privateKey = await crypto.subtle.exportKey('jwk', kp.privateKey);
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
  const cronSecret = b64url(crypto.getRandomValues(new Uint8Array(24)));
  store.set('push:config', { publicKey: b64url(raw), cronSecret, made: D.today() });
  return { vapidJson: JSON.stringify({ publicKey, privateKey }), cronSecret };
}

// ---------- this device ----------
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export async function currentSubscription() {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}
/** Ask permission, subscribe this device and save it in Supabase so the reminder function can reach it */
export async function enableOnThisDevice() {
  const cfg = pushConfig();
  if (!cfg?.publicKey) throw new Error('Make your notification keys first (step 1).');
  const sb = store.client(), user = store.getUser();
  if (!sb || !user) throw new Error('Sign in to sync first (Settings → Sync). Reminders are sent from Supabase.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Notifications are blocked for this app. Allow them in your phone’s settings for this app, then try again.');
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  // keys changed since this device subscribed? start fresh
  if (sub && b64url(new Uint8Array(sub.options.applicationServerKey || [])) !== cfg.publicKey) { await sub.unsubscribe(); sub = null; }
  sub = sub || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromB64url(cfg.publicKey) });
  const j = sub.toJSON();
  const device = /android/i.test(navigator.userAgent) ? 'Android' : /iphone|ipad/i.test(navigator.userAgent) ? 'iPhone' : 'Computer';
  const { error } = await sb.from('push_subs').upsert({ user_id: user.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, device }, { onConflict: 'endpoint' });
  if (error) {
    if (/does not exist|schema cache/i.test(error.message)) throw new Error('The reminders table isn’t in Supabase yet. Run supabase/stage5.sql first (guide step 2).');
    if (/permission denied/i.test(error.message)) throw new Error('Supabase said “permission denied”. Run supabase/stage5.sql again (it’s safe to repeat), then try again.');
    throw new Error(error.message);
  }
  return device;
}
export async function disableOnThisDevice() {
  const sub = await currentSubscription();
  if (!sub) return;
  const sb = store.client();
  if (sb) await sb.from('push_subs').delete().eq('endpoint', sub.endpoint);
  await sub.unsubscribe();
}
/** Asks the Supabase function to send a test notification to all your devices */
export async function sendTest() {
  const sb = store.client();
  if (!sb || !store.getUser()) throw new Error('Sign in to sync first.');
  const { data, error } = await sb.functions.invoke('stardust-nudges', { body: { test: true } });
  if (error) throw new Error('The reminder function didn’t answer. Check guide step 3 (is it deployed, with JWT verification off?).');
  return data;
}
/** What a notification looks like, shown on this device only (no server needed) */
export async function preview() {
  const reg = await navigator.serviceWorker.ready;
  if (Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') throw new Error('Notifications are blocked for this app.');
  await reg.showNotification('Stardust ✦', { body: 'This is how your reminders will look. Small steps, big glow.', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'preview' });
}

// ---------- the week so far, for the Sunday email ----------
let lastSnap = '';
export function writeSnapshot() {
  try {
    const t = D.today(), ws = D.weekStart(t), month = t.slice(0, 7);
    const n = weekNumbers(ws);
    const s = monthStats(month), r = ruleSplit(s);
    const goals = store.get(`goals:${t.slice(0, 4)}`, {});
    const money = Object.values(goals).flat().filter(g => g?.money).map(g => {
      const m = g.money, now = m.entries?.length ? m.entries[m.entries.length - 1].balance : m.start;
      return { text: g.text, kind: m.kind, start: m.start, target: m.target, now, progress: g.progress };
    });
    const jar = getJar(t.slice(0, 4));
    const man = getManifest(ws);
    const review = store.get(`review:${ws}`, null);
    const habits = M.getHabits().map(h => ({ name: h.name, days: D.weekDays(ws).filter(d => d <= t && M.habitDone(h.id, d)).length, chain: M.chain(h.id) }));
    const snap = {
      ws, at: new Date().toISOString(),
      numbers: n, habits,
      food: F.plantScore(ws),
      wins: getWins().filter(w => w.date >= ws).map(w => w.text).slice(-8),
      budget: { income: s.income, spent: s.spent, planned: s.planned, noSpend: s.noSpend, impulse: s.impulseTotal, split: r.base ? r.parts.map(p => ({ label: p.label, pct: Math.round(p.pct), target: p.target })) : [] },
      money, jar: { goal: jar.goal, saved: jar.deposits.reduce((a, d) => a + d.amount, 0) },
      manifest: { want: man.want, affirmation: man.affirmation, actionsDone: man.actions.filter(a => a.done).length, actions: man.actions.length },
      review: review ? { rating: review.rating, wins: review.wins, next: review.next } : null,
      nextGoal: getWeek(D.addDays(ws, 7)).goal || '',
      weekendNext: store.get(`weekend:${D.addDays(ws, 7)}`, []).filter(x => !x.done).map(x => x.text),
    };
    const sig = JSON.stringify({ ...snap, at: 0 });
    if (sig === lastSnap) return;
    const prev = store.get('snapshot:week', null);
    lastSnap = sig;
    if (prev && JSON.stringify({ ...prev, at: 0 }) === sig) return; // nothing changed: don't sync a new copy
    store.set('snapshot:week', snap);
  } catch (e) { console.warn('snapshot', e); }
}
