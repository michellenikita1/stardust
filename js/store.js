// ============================================================
//  Store: works offline first (saved on this device), then syncs
//  to your Supabase database when you're signed in.
//
//  Everything is saved as small "key → value" records, e.g.
//    day:2026-12-06   → today's check-in, ticks, tarot card
//    habits           → your list of habits
//  Each record carries the time it was last changed; when phone and
//  PC disagree, the most recent change wins.
// ============================================================
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

const LS = 'sd:';            // localStorage prefix for records
const META = 'sd-meta';      // sync bookkeeping
const CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const cache = new Map();     // key -> { value, updated_at }
const listeners = new Set();
let meta = { pending: [], lastPull: null, url: '', key: '' };
let sb = null;
let user = null;
let status = { state: 'local', message: 'Saved on this device' };
let pushTimer = null;
/** Records that never leave this device (therapy, body details): saved here and in your backup, never sent to Supabase */
export const isLocal = key => key.startsWith('private:');

// ---------- load from this device ----------
try { meta = { ...meta, ...JSON.parse(localStorage.getItem(META) || '{}') }; } catch {}
for (let i = 0; i < localStorage.length; i++) {
  const k = localStorage.key(i);
  if (k && k.startsWith(LS)) {
    try { cache.set(k.slice(LS.length), JSON.parse(localStorage.getItem(k))); } catch {}
  }
}
const pending = new Set(meta.pending);
function saveMeta() { meta.pending = [...pending]; localStorage.setItem(META, JSON.stringify(meta)); }

// ---------- reading & writing ----------
const clone = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

/** Read a record. `fallback` (value or function) is used until you first save it. */
export function get(key, fallback) {
  const r = cache.get(key);
  if (r) return r.value;
  return typeof fallback === 'function' ? fallback() : fallback;
}
/** Save a record (on this device immediately; to the cloud shortly after). */
export function set(key, value) {
  const rec = { value, updated_at: new Date().toISOString() };
  cache.set(key, rec);
  localStorage.setItem(LS + key, JSON.stringify(rec));
  if (isLocal(key)) return;
  pending.add(key);
  saveMeta();
  schedulePush();
}
/** Change a record with a function that edits a copy. */
export function update(key, fn, fallback) {
  const draft = clone(get(key, fallback));
  const out = fn(draft);
  set(key, out === undefined ? draft : out);
}
export function keys(prefix = '') { return [...cache.keys()].filter(k => k.startsWith(prefix)); }
export function all() { const o = {}; for (const [k, r] of cache) o[k] = r; return o; }

/** Listen for changes that arrive from your other device. */
export function onRemoteChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
const statusListeners = new Set();
export function onStatus(fn) { statusListeners.add(fn); fn(status); return () => statusListeners.delete(fn); }
function setStatus(state, message) { status = { state, message }; statusListeners.forEach(f => f(status)); }
export function getStatus() { return status; }
export function getUser() { return user; }
/** The Supabase client (null until connected), for the few things that aren't key → value records, like phone reminders */
export function client() { return sb; }

// ---------- connection settings ----------
export function connection() {
  return { url: (SUPABASE_URL || meta.url || '').trim(), key: (SUPABASE_KEY || meta.key || '').trim(), fromFile: !!(SUPABASE_URL && SUPABASE_KEY) };
}
export function saveConnection(url, key) { meta.url = url.trim(); meta.key = key.trim(); saveMeta(); }
export function isConfigured() { const c = connection(); return !!(c.url && c.key); }

// ---------- Supabase ----------
let listening = false;
export async function initSync() {
  if (sb) return;
  if (!isConfigured()) { setStatus('local', 'Saved on this device · cloud sync not set up yet'); return; }
  try {
    const { createClient } = await import(CDN);
    const c = connection();
    sb = createClient(c.url, c.key, { auth: { persistSession: true, autoRefreshToken: true } });
    const { data } = await sb.auth.getSession();
    user = data.session?.user || null;
    sb.auth.onAuthStateChange((_e, session) => {
      const was = user?.id;
      user = session?.user || null;
      if (user && user.id !== was) syncNow();
      if (!user) setStatus('local', 'Signed out · saving on this device');
    });
    if (user) await syncNow();
    else setStatus('local', 'Not signed in · saving on this device');
  } catch (e) {
    console.warn(e);
    setStatus('err', 'Could not reach Supabase (offline?) · saving on this device');
  }
  if (listening) return;
  listening = true;
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
  window.addEventListener('online', () => syncNow());
  setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, 60000);
}

export async function signIn(email, password) {
  if (!sb) await initSync();
  if (!sb) throw new Error('Supabase is not connected yet. Add your Project URL and key first.');
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
}
export async function signOut() { if (sb) await sb.auth.signOut(); }

let syncing = false;
export async function syncNow() {
  if (!sb || !user || syncing) return;
  if (!navigator.onLine) { setStatus('err', 'Offline · changes will sync when you reconnect'); return; }
  syncing = true;
  setStatus('busy', 'Syncing…');
  try {
    await pull();
    await push();
    setStatus('ok', `Synced · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
  } catch (e) {
    console.warn(e);
    setStatus('err', 'Sync problem: ' + (e.message || e));
  } finally { syncing = false; }
}

function schedulePush() {
  clearTimeout(pushTimer);
  pushTimer = setTimeout(async () => {
    if (!sb || !user || syncing) return;
    try { setStatus('busy', 'Syncing…'); await push(); setStatus('ok', 'Synced'); }
    catch (e) { setStatus('err', 'Will retry sync: ' + (e.message || e)); }
  }, 1200);
}

async function push() {
  if (!pending.size) return;
  const rows = [...pending].filter(k => cache.has(k) && !isLocal(k)).map(k => ({
    user_id: user.id, key: k, value: cache.get(k).value, updated_at: cache.get(k).updated_at,
  }));
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200);
    const { error } = await sb.from('kv').upsert(chunk, { onConflict: 'user_id,key' });
    if (error) throw error;
    chunk.forEach(r => { if (cache.get(r.key)?.updated_at === r.updated_at) pending.delete(r.key); });
    saveMeta();
  }
}

async function pull() {
  let from = 0, changed = false, maxSynced = meta.lastPull;
  // ask a few seconds back, so nothing slips through between devices
  const since = meta.lastPull ? new Date(new Date(meta.lastPull).getTime() - 5000).toISOString() : null;
  for (;;) {
    let q = sb.from('kv').select('key,value,updated_at,synced_at').order('synced_at').range(from, from + 999);
    if (since) q = q.gt('synced_at', since);
    const { data, error } = await q;
    if (error) throw error;
    for (const row of data) {
      if (isLocal(row.key)) continue;
      const local = cache.get(row.key);
      if (!local || new Date(row.updated_at) > new Date(local.updated_at)) {
        const rec = { value: row.value, updated_at: row.updated_at };
        cache.set(row.key, rec);
        localStorage.setItem(LS + row.key, JSON.stringify(rec));
        pending.delete(row.key);
        changed = true;
      }
      if (!maxSynced || row.synced_at > maxSynced) maxSynced = row.synced_at;
    }
    if (data.length < 1000) break;
    from += 1000;
  }
  meta.lastPull = maxSynced;
  saveMeta();
  if (changed) listeners.forEach(f => f());
}

// ---------- backup ----------
export function exportJSON() { return JSON.stringify({ app: 'stardust', exported: new Date().toISOString(), records: all() }, null, 1); }
export function importJSON(text) {
  const data = JSON.parse(text);
  if (!data.records) throw new Error('This does not look like a Stardust backup file.');
  for (const [k, r] of Object.entries(data.records)) set(k, r.value);
  listeners.forEach(f => f());
}
