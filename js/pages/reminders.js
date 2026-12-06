// Settings → Reminders & weekly email
import * as store from '../store.js';
import * as D from '../dates.js';
import * as R from '../reminders.js';
import { buildEmail } from '../email.js';
import { icons } from '../icons.js';
import { esc, toast, delegate, head, openSheet, sparkle, uid } from '../ui.js';

let justMade = null;   // the private key and secret, shown once right after making them
let deviceOn = null;   // is this device subscribed? (checked after drawing)

export default function render(root) {
  const rem = R.getReminders();
  const custom = rem.list.filter(r => r.custom);
  const cfg = R.pushConfig();
  const conn = store.connection();
  const signedIn = !!store.getUser();
  const supported = R.pushSupported();
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const isIOS = /iphone|ipad/i.test(navigator.userAgent);
  const sql = cfg && conn.url ? cronSql(conn.url, cfg.cronSecret) : '';
  const dayChips = r => `<div class="chips" style="margin-top:6px">${D.DOW_SHORT.map((d, i) => `<button class="chip" data-act="day" data-id="${r.id}" data-n="${i}" aria-pressed="${r.days.includes(i)}" style="padding:4px 9px;font-size:12px">${d[0]}${d[1]}</button>`).join('')}</div>`;

  root.innerHTML = `<div class="page">
    ${head('nudges', 'Reminders & email')}

    <section class="card wash stardust">
      <div class="card-head"><div class="card-title"><span class="ico">${icons.moon}</span><h2>On this device</h2></div><span class="pill ${deviceOn ? 'sage' : 'stone'}" id="dev-pill">${deviceOn === null ? 'checking…' : deviceOn ? 'reminders on' : 'off'}</span></div>
      ${!supported ? `<p class="small">This browser can’t receive reminders.${isIOS ? ' On iPhone, add Stardust to your Home Screen first (iOS 16.4 or newer), then open it from there.' : ''}</p>`
        : isIOS && !standalone ? '<p class="small">On iPhone, reminders only work in the installed app. Add Stardust to your Home Screen, open it from there, and come back to this page.</p>'
        : `<p class="small muted">Turn this on once on each phone or computer you want nudges on.</p>
        <div class="row wrap" style="margin-top:10px">
          <button class="btn" data-act="enable" id="btn-enable">${deviceOn ? 'Refresh this device' : '✦ Turn on reminders here'}</button>
          ${deviceOn ? '<button class="btn ghost small" data-act="disable">Turn off here</button>' : ''}
          <button class="btn ghost small" data-act="preview">Show a preview</button>
          ${deviceOn ? '<button class="btn ghost small" data-act="test">Send a test from Supabase</button>' : ''}
        </div>`}
      ${!signedIn ? '<p class="small" style="margin-top:10px">First connect and sign in under <a href="#/settings">Settings → Sync</a>: reminders are sent from your Supabase project.</p>' : ''}
    </section>

    <section class="card">
      <div class="card-head"><h2>My reminders</h2></div>
      <p class="small muted">Gentle, never naggy. The habit check only comes when habits are still open, and stays quiet when you’ve already ticked them.</p>
      ${rem.list.filter(r => !r.custom).map(r => `<div class="item" style="flex-wrap:wrap;align-items:flex-start">
        <label class="switch" style="margin-top:4px"><input type="checkbox" data-r="on" data-id="${r.id}" ${r.on ? 'checked' : ''} aria-label="${esc(r.label)}"><span></span></label>
        <div class="grow" style="min-width:150px"><b>${esc(r.label)}</b>
          ${r.dom ? `<small>every month on the <input type="number" min="1" max="28" data-r="dom" data-id="${r.id}" value="${r.dom}" style="width:58px;padding:4px 6px;display:inline-block"></small>`
            : r.id === 'period' ? '<small>the day before your next period is due, from your cycle dates</small>' : dayChips(r)}
        </div>
        <input type="time" data-r="time" data-id="${r.id}" value="${r.time}" style="width:auto;padding:6px 8px" aria-label="Time for ${esc(r.label)}">
      </div>`).join('')}
      <p class="note" style="margin-top:8px">Times are in ${esc(rem.tz)}. Reminders can arrive up to 15 minutes after the time you set.</p>
    </section>

    <section class="card rose" id="my-own">
      <div class="card-head"><div class="card-title"><span class="ico">${icons.sparkle}</span><h2>My own reminders</h2></div><span class="small muted">${custom.length || ''}</span></div>
      <p class="small muted">Anything you like: “Take my vitamins”, “Call Gran”, “Book the car service”. Repeat it on certain days, or have it come once on a date.</p>
      ${custom.map(r => {
        const past = r.date && r.date < D.today();
        return `<div class="item" style="flex-wrap:wrap;align-items:flex-start;${past ? 'opacity:.55' : ''}">
        <label class="switch" style="margin-top:6px"><input type="checkbox" data-r="on" data-id="${r.id}" ${r.on ? 'checked' : ''} aria-label="${esc(r.label)}"><span></span></label>
        <div class="grow" style="min-width:170px">
          <input type="text" data-r="label" data-id="${r.id}" value="${esc(r.label)}" aria-label="Reminder words" style="font-weight:600;padding:6px 8px">
          <input type="text" data-r="note" data-id="${r.id}" value="${esc(r.note || '')}" placeholder="extra words (optional)" aria-label="Extra words" style="margin-top:4px;padding:5px 8px;font-size:13px">
          ${r.date ? `<small style="display:block;margin-top:6px">once, on <input type="date" data-r="date" data-id="${r.id}" value="${r.date}" style="width:auto;padding:4px 6px;display:inline-block">${past ? ' · done' : ''}</small>` : dayChips(r)}
        </div>
        <div class="stack" style="gap:6px;align-items:flex-end">
          <input type="time" data-r="time" data-id="${r.id}" value="${r.time}" style="width:auto;padding:6px 8px" aria-label="Time for ${esc(r.label)}">
          <button class="icon-btn" data-act="my-del" data-id="${r.id}" aria-label="Delete ${esc(r.label)}">${icons.trash}</button>
        </div>
      </div>`; }).join('')}
      <div class="form" style="margin-top:12px">
        <label class="f"><span>Remind me to…</span><input type="text" id="my-label" placeholder="e.g. Take my vitamins" maxlength="80"></label>
        <div class="two">
          <label class="f"><span>Time</span><input type="time" id="my-time" value="09:00"></label>
          <label class="f"><span>How often</span><select id="my-repeat"><option value="daily">Every day</option><option value="weekdays">Weekdays</option><option value="weekend">Weekends</option><option value="once">Once, on a date</option></select></label>
        </div>
        <label class="f" id="my-date-wrap" style="display:none"><span>Date</span><input type="date" id="my-date" value="${D.addDays(D.today(), 1)}"></label>
        <button class="btn small" data-act="my-add">${icons.plus} Add reminder</button>
      </div>
      <p class="note" style="margin-top:8px">Repeating ones: tap the day letters to fine-tune the days after adding.</p>
    </section>

    <section class="card rose">
      <div class="card-head"><div class="card-title"><span class="ico">${icons.sparkle}</span><h2>Weekly email</h2></div><label class="switch"><input type="checkbox" data-e="on" ${rem.email.on ? 'checked' : ''} aria-label="Weekly email on"><span></span></label></div>
      <div class="form">
        <label class="f"><span>Send it to</span><input type="email" data-e="to" value="${esc(rem.email.to)}" placeholder="your email address" autocomplete="email"></label>
        <div class="two">
          <label class="f"><span>Day</span><select data-e="day">${D.DOW_LONG.map((d, i) => `<option value="${i}" ${i === rem.email.day ? 'selected' : ''}>${d}</option>`).join('')}</select></label>
          <label class="f"><span>Time</span><input type="time" data-e="time" value="${rem.email.time}"></label>
        </div>
        <div><span class="field-label">What it covers</span>
          <div style="display:grid;gap:6px">${R.EMAIL_FOCUS.map(([k, l]) => `<label class="row small"><input type="checkbox" data-focus="${k}" ${rem.email.focus.includes(k) ? 'checked' : ''} style="width:auto"> ${l}</label>`).join('')}</div></div>
      </div>
      <div class="row wrap" style="margin-top:12px"><button class="btn small soft" data-act="email-preview">Preview this week’s email</button></div>
      <p class="note" style="margin-top:8px">Weekly only. The email uses what the app knew the last time you opened it, so a quick look on the day keeps it fresh.</p>
    </section>

    <section class="card stone" id="setup">
      <div class="card-head"><h2>One-time setup</h2><span class="small muted">${cfg ? `keys made ${D.shortDate(cfg.made)}` : 'not done yet'}</span></div>
      <p class="small">Follow <b>guides/04-reminders-and-email.md</b> (also in the PDF guide). This page makes the values the guide asks for.</p>
      <h3 style="margin-top:14px;font-size:17px">Step 1 · Notification keys</h3>
      ${justMade ? `<div class="nudge lav" style="margin-top:6px"><b>Copy these two now.</b> The first one is shown only this once and isn’t saved anywhere. You’ll paste both into Supabase as secrets (guide step 3).</div>
          ${secretBox('VAPID_KEYS_JSON', justMade.vapidJson)}${secretBox('CRON_SECRET', justMade.cronSecret)}`
        : cfg ? `<p class="small muted">Done ✦ Lost the first value? <button class="link-btn" data-act="make-keys">make new keys</button> (then paste them into Supabase again, and turn reminders on again on each device).</p>${secretBox('CRON_SECRET', cfg.cronSecret)}`
        : `<button class="btn small" data-act="make-keys" style="margin-top:6px">Make my keys</button>`}
      <h3 style="margin-top:16px;font-size:17px">Step 5 · The every-15-minutes timer</h3>
      ${sql ? `<p class="small muted">Paste this into Supabase → SQL Editor and click Run. It already has your project address and secret in it.</p>${secretBox('SQL', sql, true)}` : '<p class="small muted">Appears here once your keys are made and Supabase is connected.</p>'}
    </section>
    <p class="divider">✦ ✦ ✦</p>
  </div>`;

  // is this device subscribed?
  R.currentSubscription().then(sub => {
    const on = !!sub;
    if (on !== deviceOn) { deviceOn = on; render(root); }
  }).catch(() => {});

  const busy = async (el, label, fn) => { const t = el.textContent; el.disabled = true; el.textContent = label; try { await fn(); } catch (e) { toast(e.message || String(e), 5000); } finally { el.disabled = false; el.textContent = t; } };
  delegate(root, {
    enable(el) { busy(el, 'Turning on…', async () => { const dev = await R.enableOnThisDevice(); deviceOn = true; render(root); sparkle(root.querySelector('#dev-pill'), 12); toast(`Reminders on for this ${dev.toLowerCase()} ✦`); }); },
    disable(el) { busy(el, 'Turning off…', async () => { await R.disableOnThisDevice(); deviceOn = false; render(root); toast('Reminders off on this device'); }); },
    preview(el) { busy(el, '…', () => R.preview()); },
    test(el) { busy(el, 'Sending…', async () => { const r = await R.sendTest(); toast(r?.sent ? `Sent to ${r.sent} device${r.sent > 1 ? 's' : ''} ✦ it should pop up any second` : (r?.message || 'No devices found yet'), 5000); }); },
    'make-keys'(el) {
      if (R.pushConfig() && !confirm('Make new keys? You’ll need to paste them into Supabase again and turn reminders on again on each device.')) return;
      busy(el, 'Making…', async () => { justMade = await R.makeKeys(); render(root); root.querySelector('#setup').scrollIntoView({ behavior: 'smooth' }); });
    },
    'my-add'() {
      const inp = root.querySelector('#my-label'), label = inp.value.trim();
      if (!label) { inp.focus(); toast('Type what to remind you about'); return; }
      const time = root.querySelector('#my-time').value || '09:00', rep = root.querySelector('#my-repeat').value;
      const r = { id: 'my-' + uid(), custom: true, label, note: '', time, on: true };
      if (rep === 'once') {
        const date = root.querySelector('#my-date').value;
        if (!date || date < D.today()) { toast('Pick today or a date in the future'); return; }
        r.date = date;
      } else r.days = rep === 'weekdays' ? [0, 1, 2, 3, 4] : rep === 'weekend' ? [5, 6] : [0, 1, 2, 3, 4, 5, 6];
      R.saveReminders(x => { x.list.push(r); });
      render(root); toast('Added ✦'); sparkle(root.querySelector(`[data-id="${r.id}"]`), 10);
    },
    'my-del'(el) {
      const r = R.getReminders().list.find(y => y.id === el.dataset.id);
      if (!confirm(`Delete “${r?.label}”?`)) return;
      R.saveReminders(x => { x.list = x.list.filter(y => y.id !== el.dataset.id); }); render(root);
    },
    day(el) { R.saveReminders(x => { const r = x.list.find(y => y.id === el.dataset.id); const n = +el.dataset.n; r.days = r.days.includes(n) ? r.days.filter(d => d !== n) : [...r.days, n].sort(); }); render(root); },
    copy(el) {
      const v = root.querySelector(`[data-secret="${el.dataset.id}"]`).value;
      navigator.clipboard.writeText(v).then(() => toast('Copied ✦ now paste it into Supabase'), () => { root.querySelector(`[data-secret="${el.dataset.id}"]`).select(); toast('Select all and copy it by hand'); });
    },
    'email-preview'() {
      R.writeSnapshot();
      const rem2 = R.getReminders();
      const { subject, html } = buildEmail(store.get('snapshot:week', {}), rem2.email.focus, location.href.split('#')[0]);
      openSheet(`<h2 style="font-size:20px">${esc(subject)}</h2><p class="small muted">To: ${esc(rem2.email.to || 'add your email above')} · ${D.DOW_LONG[rem2.email.day]} ${rem2.email.time}</p>
        <iframe title="Email preview" style="width:100%;height:65vh;border:1px solid var(--hair);border-radius:14px;margin-top:10px;background:#F4F2EE" srcdoc="${esc(html)}"></iframe>
        <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" data-close>Close</button></div>`);
    },
  });
  root.onchange = e => {
    const el = e.target;
    if (el.id === 'my-repeat') { root.querySelector('#my-date-wrap').style.display = el.value === 'once' ? '' : 'none'; return; }
    if (el.dataset.r) {
      const k = el.dataset.r;
      if (k === 'label' && !el.value.trim()) { toast('A reminder needs some words'); render(root); return; }
      R.saveReminders(x => {
        const r = x.list.find(y => y.id === el.dataset.id);
        if (k === 'on') r.on = el.checked;
        else if (k === 'dom') r.dom = Math.min(28, Math.max(1, +el.value || 25));
        else if (k === 'label' || k === 'note') r[k] = el.value.trim();
        else if (el.value) r[k] = el.value; // time or date
      });
      if (k === 'on' && el.checked) toast('On ✦');
      else if (k !== 'on') toast('Saved');
      if (k === 'date') render(root);
    }
    if (el.dataset.e) {
      R.saveReminders(x => { x.email[el.dataset.e] = el.dataset.e === 'on' ? el.checked : el.dataset.e === 'day' ? +el.value : el.value.trim(); });
      if (el.dataset.e === 'to' && el.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(el.value)) toast('That email address doesn’t look quite right');
      else toast('Saved');
    }
    if (el.dataset.focus) R.saveReminders(x => { const k = el.dataset.focus; x.email.focus = el.checked ? [...new Set([...x.email.focus, k])] : x.email.focus.filter(y => y !== k); });
  };
}

function secretBox(id, value, big = false) {
  return `<div style="margin-top:8px"><div class="row between"><code class="small">${id}</code><button class="btn small ghost" data-act="copy" data-id="${id}" style="padding:4px 10px">Copy</button></div>
    <textarea readonly data-secret="${id}" rows="${big ? 7 : 2}" style="font-family:ui-monospace,Consolas,monospace;font-size:11.5px;margin-top:4px">${esc(value)}</textarea></div>`;
}

/** The SQL that sets up the timer, with your project address and secret filled in */
export function cronSql(url, secret) {
  return `-- Stardust reminders: check every 15 minutes (safe to run again)
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
select cron.unschedule('stardust-nudges') where exists (select 1 from cron.job where jobname = 'stardust-nudges');
select cron.schedule('stardust-nudges', '*/15 * * * *', $$
  select net.http_post(
    url := '${url.replace(/\/$/, '')}/functions/v1/stardust-nudges',
    headers := '{"Content-Type": "application/json", "x-cron-secret": "${secret}"}'::jsonb,
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
$$);`;
}
