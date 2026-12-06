import * as store from '../store.js';
import { icons } from '../icons.js';
import { esc, toast, delegate, head, download } from '../ui.js';
import { AFFIRMATIONS } from '../defaults.js';
import * as M from '../model.js';
import * as D from '../dates.js';
import reminders from './reminders.js';

export default function render(root, param) {
  if (param === 'reminders') return reminders(root);
  const conn = store.connection();
  const user = store.getUser();
  const st = store.getStatus();
  const affirmations = store.get('affirmations', AFFIRMATIONS);
  const cycle = M.getCycle();
  const standalone =matchMedia('(display-mode: standalone)').matches || navigator.standalone;

  root.innerHTML = `<div class="page">
    ${head('settings', 'Settings & sync')}

    <section class="card wash">
      <div class="card-head"><div class="card-title"><span class="ico">${icons.moon}</span><h2>Sync</h2></div></div>
      <p class="small"><b>Status:</b> ${esc(st.message)}</p>
      ${!store.isConfigured() ? `
        <p class="small muted" style="margin-top:8px">Cloud sync isn’t connected yet. The app still works and saves on this device. Follow <b>guides/02-supabase.md</b> to connect it; you can paste the two values here to test straight away.</p>
        <form class="form" data-form="conn" style="margin-top:12px">
          <label class="f"><span>Project URL</span><input type="url" name="url" placeholder="https://xxxx.supabase.co" required value="${esc(conn.url)}"></label>
          <label class="f"><span>Publishable (or anon public) key</span><input type="text" name="key" placeholder="sb_publishable_…" required value="${esc(conn.key)}" autocomplete="off"></label>
          <button class="btn" type="submit">Connect</button>
        </form>` : user ? `
        <p class="small" style="margin-top:6px">Signed in as <b>${esc(user.email)}</b></p>
        <div class="row wrap" style="margin-top:12px">
          <button class="btn soft" data-act="sync">Sync now</button>
          <button class="btn ghost" data-act="signout">Sign out</button>
        </div>` : `
        <p class="small muted" style="margin-top:8px">Sign in with the user you created in Supabase (guide step 6). Do this once on each device.</p>
        <form class="form" data-form="signin" style="margin-top:12px">
          <label class="f"><span>Email</span><input type="email" name="email" autocomplete="username" required></label>
          <label class="f"><span>Password</span><input type="password" name="password" autocomplete="current-password" required></label>
          <button class="btn" type="submit">Sign in</button>
        </form>`}
      ${store.isConfigured() && !conn.fromFile ? `<p class="small muted" style="margin-top:12px">Connected using values saved on this device only. To connect every device automatically, paste them into <code>js/config.js</code> on GitHub. <button class="link-btn" data-act="forget">Forget these values</button></p>` : ''}
    </section>

    <a href="#/settings/reminders" class="card rose" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit">
      <span class="ico">${icons.moon}</span><div class="grow"><h2 style="font-size:20px">Reminders & weekly email</h2><div class="small muted">Phone nudges, your Sunday summary, and what it covers</div></div>${icons.right}
    </a>

    <section class="card">
      <div class="card-head"><h2>Install on your phone</h2></div>
      ${standalone ? '<p class="small">You’re using the installed app ✦</p>' : `<p class="small"><b>iPhone:</b> open this page in Safari → Share button → <i>Add to Home Screen</i>.<br><b>Android:</b> open in Chrome → ⋮ menu → <i>Install app</i> (or <i>Add to Home screen</i>).</p><p class="small muted" style="margin-top:6px">Full steps in guides/03-install-on-phone.md.</p>`}
    </section>

    <section class="card rose">
      <div class="card-head"><h2>Cycle</h2></div>
      <p class="small muted">Phases are estimated from your logged period start dates. Once you’ve logged two or more, the cycle length becomes your real average.</p>
      <div class="two" style="margin-top:10px">
        <label class="f"><span>Usual cycle length (days)</span><input type="number" min="20" max="45" data-cycle="length" value="${cycle.length || 28}"></label>
        <label class="f"><span>Period length (days)</span><input type="number" min="2" max="10" data-cycle="period" value="${cycle.period || 5}"></label>
      </div>
      <p class="small" style="margin-top:10px"><b>Average from your dates:</b> ${M.cycleLength()} days</p>
      <div style="margin-top:8px">${[...cycle.starts].sort().reverse().map(s => `<div class="editor-row"><span class="grow small">${D.niceDate(s)} ${s.slice(0, 4)}</span><button class="icon-btn" data-act="del-start" data-id="${s}" aria-label="Remove">${icons.trash}</button></div>`).join('') || '<p class="small muted">No dates yet. Add one from the check-in on Today.</p>'}</div>
    </section>

    <section class="card">
      <div class="card-head"><h2>Routine times</h2></div>
      <div class="two">
        <label class="f"><span>Wake up</span><input type="time" data-rt="wake" value="${M.getRoutineTimes().wake}"></label>
        <label class="f"><span>Out the door by</span><input type="time" data-rt="out" value="${M.getRoutineTimes().out}"></label>
      </div>
      <p class="small muted" style="margin-top:8px">Block lengths and order: use “Adjust today”, then “save as my usual”, on Today.</p>
    </section>

    <section class="card">
      <div class="card-head"><h2>My affirmations</h2></div>
      <p class="small muted">One per line. Today shows a different one each day.</p>
      <textarea data-field="affirmations" style="min-height:180px;margin-top:8px">${esc(affirmations.join('\n'))}</textarea>
      <div class="row" style="margin-top:8px"><button class="btn small" data-act="save-aff">Save affirmations</button><button class="link-btn" data-act="reset-aff">restore the originals</button></div>
    </section>

    <section class="card stone">
      <div class="card-head"><h2>Backup</h2></div>
      <p class="small muted">Download everything as one file, any time. Handy before big changes.</p>
      <div class="row wrap" style="margin-top:10px">
        <button class="btn ghost" data-act="export">Download backup</button>
        <label class="btn ghost" style="cursor:pointer">Restore from file<input type="file" accept=".json,application/json" data-field="import" class="sr-only"></label>
      </div>
    </section>
    <p class="divider">✦ ✦ ✦</p>
  </div>`;

  root.onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    if (e.target.dataset.form === 'conn') {
      const url = f.get('url').trim();
      if (!/^https:\/\/.+\.supabase\.co\/?$/.test(url)) { toast('That URL should look like https://xxxx.supabase.co'); return; }
      if (/^sb_secret_|service_role/.test(f.get('key'))) { toast('That’s a secret key. Use the publishable / anon key instead.', 4000); return; }
      store.saveConnection(url.replace(/\/$/, ''), f.get('key'));
      await store.initSync();
      toast('Connected ✦ now sign in'); render(root);
    }
    if (e.target.dataset.form === 'signin') {
      const btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'Signing in…';
      try { await store.signIn(f.get('email').trim(), f.get('password')); toast('Signed in ✦ syncing your stardust'); setTimeout(() => render(root), 600); }
      catch (err) { toast(err.message || 'Could not sign in', 4000); btn.disabled = false; btn.textContent = 'Sign in'; }
    }
  };
  delegate(root, {
    async sync() { await store.syncNow(); render(root); toast(store.getStatus().message); },
    async signout() { await store.signOut(); render(root); toast('Signed out. Your data stays on this device too.'); },
    forget() { store.saveConnection('', ''); toast('Forgotten. Reload the app to finish.'); render(root); },
    'save-aff'() {
      const lines = root.querySelector('[data-field="affirmations"]').value.split('\n').map(s => s.trim()).filter(Boolean);
      if (!lines.length) { toast('Keep at least one affirmation'); return; }
      store.set('affirmations', lines); toast('Affirmations saved ✦');
    },
    'reset-aff'() { store.set('affirmations', AFFIRMATIONS); render(root); toast('Original affirmations restored'); },
    'del-start'(el) { store.update('cycle', c => { c.starts = c.starts.filter(s => s !== el.dataset.id); }, M.getCycle()); render(root); },
    export() { download(`stardust-backup-${new Date().toISOString().slice(0, 10)}.json`, store.exportJSON()); },
  });
  root.onchange = async e => {
    const el = e.target;
    if (el.dataset.cycle) { store.update('cycle', c => { c[el.dataset.cycle] = +el.value || c[el.dataset.cycle]; }, M.getCycle()); render(root); return; }
    if (el.dataset.rt && el.value) { store.update('settings', s => { s.routineTimes = { ...s.routineTimes, [el.dataset.rt]: el.value }; }, {}); toast('Routine times saved'); return; }
    if (e.target.dataset.field !== 'import') return;
    const file = e.target.files[0]; if (!file) return;
    try { store.importJSON(await file.text()); toast('Backup restored ✦'); render(root); }
    catch (err) { toast(err.message, 4000); }
  };
}
