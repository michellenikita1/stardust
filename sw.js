// Service worker: lets the app open with no signal, and makes it installable.
// Bump VERSION whenever you upload a new stage, so phones fetch the new files.
const VERSION = 'stardust-v13';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/store.js', 'js/config.js', 'js/dates.js', 'js/ui.js', 'js/icons.js', 'js/model.js', 'js/defaults.js', 'js/tarot.js', 'js/food-data.js', 'js/food-model.js', 'js/packs.js', 'js/ai-tools.js', 'js/private.js', 'js/exercise.js', 'js/dbt.js', 'js/lovemap.js', 'js/hard.js', 'js/pages/hard.js', 'js/plants-data.js', 'js/plants.js', 'js/gut-data.js', 'js/gut.js','js/payslip.js', 'js/sections.js', 'js/reminders.js', 'js/email.js', 'js/pages/food.js',
  'js/pages/today.js', 'js/pages/habits.js', 'js/pages/cleaning.js', 'js/pages/more.js', 'js/pages/settings.js',
  'js/pages/goals.js', 'js/pages/challenge.js', 'js/pages/badhabits.js', 'js/pages/fitness.js', 'js/pages/trackers.js', 'js/pages/tarotjournal.js',
  'js/pages/planner.js', 'js/pages/budget.js', 'js/pages/manifest.js', 'js/pages/heart.js', 'js/pages/reminders.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('supabase.co')) return; // never cache your data requests

  // Your own files: try the network first (so updates show up), fall back to the saved copy offline.
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(req).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return res; })
        .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
    );
    return;
  }
  // Fonts and the Supabase library: saved copy first, they rarely change.
  if (/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/.test(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return res;
    })));
  }
});

// ---------- Stage 5: reminders ----------
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Stardust ✦', {
    body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png',
    tag: d.tag || 'stardust', data: { url: d.url || './#/today' },
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || './#/today', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => c.url.startsWith(self.registration.scope));
    if (open) { open.navigate(url); return open.focus(); }
    return self.clients.openWindow(url);
  }));
});