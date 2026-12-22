// Private therapy data: kept on this device only (never synced), and encrypted with your PIN when you set one.
// Without a PIN it's saved as plain data on this device. With a PIN it's locked with AES-GCM, using a key made
// from your PIN (PBKDF2). The PIN itself is never saved. Forget the PIN and the only way back is a backup
// made before you set it, so the app says so when you set one.
import * as store from './store.js';

const DATA = 'private:data';
const VAULT = 'private:vault';
const ROUNDS = 200000;
let mem = null;      // the unlocked data, in memory only
let key = null;      // the key made from your PIN, in memory only
let writing = Promise.resolve();
let hiddenAt = 0;

const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const clone = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

async function makeKey(pin, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ROUNDS, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(data, salt) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(data)));
  return { v: 1, salt: b64(salt), iv: b64(iv), ct: b64(ct) };
}

// therapy notes from before this update were saved under 'therapy' (and synced): move them here once
(function migrate() {
  const old = store.get('therapy', null);
  if (Array.isArray(old) && old.length && !store.get(VAULT, null)) {
    const d = store.get(DATA, {}) || {};
    d.sessions = [...(d.sessions || []), ...old];
    store.set(DATA, d);
    store.set('therapy', []);
  }
})();

export const lockOn = () => !!store.get(VAULT, null);
export const isUnlocked = () => !lockOn() || mem !== null;
function data() { return lockOn() ? (mem || {}) : (store.get(DATA, {}) || {}); }

/** Read a private record */
export function getP(k, fallback) {
  const v = data()[k];
  return v === undefined ? (typeof fallback === 'function' ? fallback() : fallback) : v;
}
/** Change a private record with a function that edits a copy */
export function updateP(k, fn, fallback) {
  if (!isUnlocked()) throw new Error('Therapy is locked');
  const d = clone(data());
  const cur = d[k] === undefined ? clone(typeof fallback === 'function' ? fallback() : fallback) : d[k];
  const out = fn(cur);
  d[k] = out === undefined ? cur : out;
  if (!lockOn()) { store.set(DATA, d); return; }
  mem = d;
  const salt = unb64(store.get(VAULT).salt);
  writing = writing.then(() => seal(d, salt)).then(v => store.set(VAULT, v)).catch(e => console.warn('Could not save private data', e));
}

export async function unlock(pin) {
  const v = store.get(VAULT, null); if (!v) return true;
  const salt = unb64(v.salt);
  const k = await makeKey(pin, salt);
  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(v.iv) }, k, unb64(v.ct));
    key = k; mem = JSON.parse(dec.decode(plain));
    return true;
  } catch { return false; }
}
export function lock() { mem = null; key = null; }

export async function setPin(pin) {
  if (!isUnlocked()) throw new Error('Unlock first');
  const d = clone(data());
  const salt = crypto.getRandomValues(new Uint8Array(16));
  key = await makeKey(pin, salt);
  await writing;
  store.set(VAULT, await seal(d, salt));
  store.set(DATA, null);
  mem = d;
}
export async function removePin() {
  if (!isUnlocked()) throw new Error('Unlock first');
  await writing;
  const d = clone(data());
  store.set(DATA, d);
  store.set(VAULT, null);
  mem = null; key = null;
}

// lock again when the app has been in the background for 2 minutes
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') hiddenAt = Date.now();
  else if (lockOn() && mem && hiddenAt && Date.now() - hiddenAt > 120000) { lock(); window.dispatchEvent(new HashChangeEvent('hashchange')); }
});
