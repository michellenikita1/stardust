// @ts-nocheck
// ============================================================
//  Stardust · Stage 5 · the "stardust-nudges" Supabase Edge Function
//  Every 15 minutes it checks your reminder choices and sends what's due
//  to your phone, and on your chosen day it sends the weekly email.
//  Paste this whole file into Supabase → Edge Functions → stardust-nudges.
//  Secrets it needs (Edge Functions → Secrets): VAPID_KEYS_JSON, CRON_SECRET, RESEND_API_KEY
//  Optional: APP_URL (your app's address, for the email button), EMAIL_FROM, CONTACT_EMAIL
// ============================================================
import { createClient } from 'jsr:@supabase/supabase-js@2';
import * as webpush from 'jsr:@negrel/webpush@0.5.0';

// ---------------------------------------------------------------------------
//  The weekly email (same code as js/email.js in the app)
// ---------------------------------------------------------------------------// The Sunday summary email. Used by the app (to preview it) and copied into the Supabase function (to send it).
// Plain JavaScript with no imports, so it runs in both places.

function buildEmail(snap, focus, appUrl) {
  const f = new Set(focus || []);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rand = n => 'R ' + Math.round(Math.abs(n || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const mins = m => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m || 0} min`);
  const V = '#7F5DBF', INK = '#2B2A2E', SOFT = '#6E6B73', HAIR = 'rgba(43,42,46,.12)';
  const serif = "'Cormorant Garamond', Georgia, 'Times New Roman', serif";
  const sans = "'DM Sans', Helvetica, Arial, sans-serif";
  const card = (title, inner, bg = '#FBFAF7') => `<tr><td style="padding:0 0 14px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${bg};border:1px solid ${HAIR};border-radius:18px"><tr><td style="padding:18px 20px">
      <div style="font-family:${serif};font-size:22px;font-weight:600;color:${INK};margin:0 0 8px">${title}</div>${inner}</td></tr></table></td></tr>`;
  const stat = (big, label) => `<td align="center" style="padding:6px 4px"><div style="font-family:${serif};font-size:30px;font-weight:600;color:${V};line-height:1">${big}</div><div style="font-family:${sans};font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:${SOFT};margin-top:4px">${label}</div></td>`;
  const p = (t, extra = '') => `<p style="font-family:${sans};font-size:14px;line-height:1.5;color:${INK};margin:6px 0;${extra}">${t}</p>`;
  const bar = pct => `<div style="height:6px;border-radius:6px;background:rgba(43,42,46,.08);margin:6px 0"><div style="height:6px;border-radius:6px;width:${Math.max(0, Math.min(100, pct))}%;background:${V}"></div></div>`;

  const n = snap?.numbers || {};
  const ws = snap?.ws || '';
  const d = ws ? new Date(ws + 'T00:00:00') : new Date();
  const end = new Date(d); end.setDate(d.getDate() + 6);
  const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const range = `${d.getDate()} ${M[d.getMonth()]} – ${end.getDate()} ${M[end.getMonth()]}`;
  const rows = [];

  // headline numbers
  const pctHabits = n.possible ? Math.round(n.ticks / n.possible * 100) : 0;
  rows.push(`<tr><td style="padding:0 0 14px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#EFE8F8;border-radius:18px"><tr><td style="padding:18px 12px">
    <table role="presentation" width="100%"><tr>
      ${f.has('habits') ? stat(`${pctHabits}%`, 'habits') : ''}${f.has('fitness') ? stat(n.fit ?? 0, 'workouts') : ''}${f.has('food') ? stat(snap?.food ?? 0, 'of 30 foods') : ''}${f.has('reading') ? stat(mins(n.reading), 'reading') : ''}
    </tr></table></td></tr></table></td></tr>`);

  if (f.has('wins')) {
    const w = snap?.wins || [];
    rows.push(card('✦ Wins this week', w.length ? w.map(x => p(`<span style="color:${V}">✦</span> ${esc(x)}`)).join('') : p('Your jar is waiting for this week’s wins. Even “I showed up” counts.', `color:${SOFT}`)));
  }
  if (f.has('habits') && snap?.habits?.length) {
    rows.push(card('Habits', snap.habits.map(h => `<table role="presentation" width="100%" style="border-top:1px solid ${HAIR}"><tr><td style="font-family:${sans};font-size:14px;color:${INK};padding:7px 0">${esc(h.name)}${h.chain ? ` <span style="color:${V};font-size:12px">✦ ${h.chain}-day chain</span>` : ''}</td><td align="right" style="font-family:${sans};font-size:14px;color:${SOFT}">${'●'.repeat(h.days)}<span style="color:#ddd">${'●'.repeat(Math.max(0, 7 - h.days))}</span></td></tr></table>`).join('')
      + p('Never miss twice: one off day is just a rest day.', `color:${SOFT};font-size:13px`)));
  }
  if (f.has('money') && snap?.budget) {
    const b = snap.budget;
    const split = (b.split || []).map(s => { const off = s.label === 'Savings' ? s.pct < s.target - 3 : s.pct > s.target + 3; return `<td align="center" style="padding:4px"><div style="font-family:${serif};font-size:24px;font-weight:600;color:${off ? '#a24f66' : V}">${s.pct}%</div><div style="font-family:${sans};font-size:11px;color:${SOFT}">${s.label} · aim ${s.target}%</div></td>`; }).join('');
    const goals = (snap.money || []).map(g => `${p(`<b>${esc(g.text)}</b>: ${g.kind === 'debt' ? `${rand(g.now)} still owed` : `${rand(g.now)} saved`} · ${g.progress || 0}%`)}${bar(g.progress || 0)}`).join('');
    const jar = snap.jar?.goal ? `${p(`<b>Adventure Jar</b>: ${rand(snap.jar.saved)} of ${rand(snap.jar.goal)} ✦`)}${bar(snap.jar.saved / snap.jar.goal * 100)}` : '';
    rows.push(card('Money', `${split ? `<table role="presentation" width="100%"><tr>${split}</tr></table>` : ''}
      ${p(`Spent so far this month: <b>${rand(b.spent)}</b>${b.planned ? ` of ${rand(b.planned)} planned` : ''} · <b>${b.noSpend}</b> no-spend day${b.noSpend === 1 ? '' : 's'}${b.impulse ? ` · impulse buys ${rand(b.impulse)}` : ''}`)}${goals}${jar}`, '#F3F0EA'));
  }
  if (f.has('manifest') && (snap?.manifest?.want || snap?.review)) {
    const m = snap.manifest || {}, r = snap.review;
    rows.push(card('Heart & mind', `${m.want ? p(`<i style="font-family:${serif};font-size:18px">“${esc(m.want)}”</i>`) : ''}${m.affirmation ? p(`Affirmation: ${esc(m.affirmation)}`) : ''}${m.actions ? p(`Aligned actions done: <b>${m.actionsDone}/${m.actions}</b>`) : ''}${r?.rating ? p(`You rated the week ${'✦'.repeat(r.rating)}`) : ''}${r?.wins ? p(`What went well: ${esc(r.wins)}`) : ''}`, '#F6EEF0'));
  }
  if (f.has('next')) {
    const wk = snap?.weekendNext || [];
    rows.push(card('Next week', `${snap?.nextGoal ? p(`<b>Goal:</b> ${esc(snap.nextGoal)}`) : p('No goal set for next week yet. One small thing is enough.', `color:${SOFT}`)}${wk.length ? p(`<b>Weekend list so far:</b> ${wk.map(esc).join(' · ')}`) : ''}`, '#EEF2EA'));
  }

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=DM+Sans:wght@400;500&family=Pinyon+Script&display=swap" rel="stylesheet"></head>
  <body style="margin:0;background:#F4F2EE"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F4F2EE"><tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px">
    <tr><td align="center" style="padding:6px 0 18px">
      <div style="font-family:'Pinyon Script', cursive;font-size:38px;color:${V};line-height:1">Stardust</div>
      <div style="font-family:${serif};font-size:26px;font-weight:600;color:${INK};margin-top:6px">Your week, ${range}</div>
      <div style="font-family:${sans};font-size:13px;color:${SOFT};margin-top:4px">Progress, not perfection ✦</div>
    </td></tr>
    ${rows.join('')}
    <tr><td align="center" style="padding:10px 0 4px">${appUrl ? `<a href="${esc(appUrl)}" style="display:inline-block;background:${INK};color:#fff;font-family:${sans};font-size:14px;padding:11px 22px;border-radius:999px;text-decoration:none">Open Stardust</a>` : ''}
      <p style="font-family:${sans};font-size:12px;color:${SOFT};margin:14px 0 0">Change what this email covers in Stardust → Settings → Reminders & weekly email.</p></td></tr>
  </table></td></tr></table></body></html>`;
  return { subject: `✦ Your week in stardust · ${range}`, html };
}

// ---------------------------------------------------------------------------
//  Sending reminders and the weekly email
// ---------------------------------------------------------------------------
const env = (k) => Deno.env.get(k) || '';
const SERVICE_KEY = env('SUPABASE_SERVICE_ROLE_KEY') || (() => { try { return Object.values(JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}'))[0] || ''; } catch { return ''; } })();
const db = createClient(env('SUPABASE_URL'), SERVICE_KEY, { auth: { persistSession: false } });
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

let appServer = null;
async function pushServer() {
  if (appServer) return appServer;
  const vapidKeys = await webpush.importVapidKeys(JSON.parse(env('VAPID_KEYS_JSON')), { extractable: false });
  appServer = await webpush.ApplicationServer.new({ contactInformation: 'mailto:' + (env('CONTACT_EMAIL') || 'stardust@example.com'), vapidKeys });
  return appServer;
}

/** Send one notification to every device of a user. Devices that no longer exist are forgotten. */
async function sendToUser(userId, msg) {
  const { data: subs } = await db.from('push_subs').select('id,endpoint,p256dh,auth').eq('user_id', userId);
  if (!subs?.length) return 0;
  const server = await pushServer();
  let sent = 0;
  for (const s of subs) {
    try {
      await server.subscribe({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } })
        .pushTextMessage(JSON.stringify(msg), { ttl: 3600, urgency: webpush.Urgency.Normal });
      sent++;
    } catch (e) {
      const status = e?.response?.status;
      if (status === 404 || status === 410) await db.from('push_subs').delete().eq('id', s.id);
      else console.error('push failed', status, e?.message);
    }
  }
  return sent;
}

/** Record that something was sent today. Returns false if it already was (so it never arrives twice). */
async function claim(userId, tag, day) {
  const { error } = await db.from('push_log').insert({ user_id: userId, tag, day });
  return !error;
}

async function kv(userId, keys) {
  const { data } = await db.from('kv').select('key,value').eq('user_id', userId).in('key', keys);
  return Object.fromEntries((data || []).map(r => [r.key, r.value]));
}

// ----- time, in your own time zone -----
const pad = n => String(n).padStart(2, '0');
function localNow(tz) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' })
    .formatToParts(new Date()).map(p => [p.type, p.value]));
  const date = `${parts.year}-${parts.month}-${parts.day}`;
  const dow = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday);
  return { date, dow, min: (+parts.hour % 24) * 60 + +parts.minute, dom: +parts.day };
}
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const toMin = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
const due = (now, time) => { const t = toMin(time); return now.min >= t && now.min < t + 20; };

const AFFIRM = ['I don’t need a perfect day. I need a kind one.', 'Small steps still move me forward.', 'I am allowed to rest and still be enough.', 'I choose progress over perfection.', 'My future self is cheering me on.'];
const pick = a => a[Math.floor(Math.random() * a.length)];

/** The words for each reminder. Returning null means "stay quiet today". */
async function message(userId, r, now) {
  const ws = addDays(now.date, -now.dow);
  switch (r.id) {
    case 'morning': {
      const d = await kv(userId, [`manifest:${ws}`, 'affirmations']);
      const a = d[`manifest:${ws}`]?.affirmation || pick(d.affirmations?.length ? d.affirmations : AFFIRM);
      return { title: 'Good morning ✦', body: `${a} Choose today’s mode: Low, Medium or High.`, url: './#/today' };
    }
    case 'water': return { title: 'Water check ✦', body: 'A glass of water now. Your body says thank you.', url: './#/today' };
    case 'evening': {
      const d = await kv(userId, ['habits', `day:${now.date}`]);
      const habits = (d.habits || []).filter(h => !h.archived);
      const ticks = d[`day:${now.date}`]?.habits || {};
      const total = habits.length || 5;
      const done = habits.length ? habits.filter(h => ticks[h.id]).length : Object.values(ticks).filter(Boolean).length;
      if (done >= total) return null;
      const open = habits.filter(h => !ticks[h.id]).map(h => h.name).slice(0, 3);
      return { title: done ? `${done} of ${total} habits today ✦` : 'Gentle habit check ✦', body: `${open.length ? `Still open: ${open.join(', ')}. ` : ''}The 2-minute version still counts.`, url: './#/today' };
    }
    case 'spend': return { title: 'Spent anything today?', body: 'Log it in 10 seconds. Small amounts are where the money hides ✦', url: './#/budget/spend' };
    case 'read': return { title: 'Book instead of a series? ✦', body: pick(['Even one page counts.', 'Your book misses you.', 'Screens off, story on.']), url: './#/today' };
    case 'weekend': {
      const d = await kv(userId, [`weekend:${ws}`]);
      const open = (d[`weekend:${ws}`] || []).filter(x => !x.done).map(x => x.text);
      return { title: 'Happy weekend ✦', body: open.length ? `${open.length} on your list: ${open.slice(0, 3).join(', ')}${open.length > 3 ? '…' : ''}` : 'Nothing on your weekend list. That’s allowed ✦', url: './#/today' };
    }
    case 'reset': return { title: 'Sunday reset ✦', body: 'Pick three things that make Monday kinder.', url: './#/heart/reset' };
    case 'review': return { title: 'Weekly review ✦', body: 'Five minutes to look back. What went well this week?', url: './#/heart/review' };
    case 'commission': return { title: 'Payday ✦', body: 'Add this month’s commission to your payslip in Budget, so your 50/30/20 is right.', url: './#/budget/payslip' };
    case 'period': {
      const c = (await kv(userId, ['cycle'])).cycle;
      const starts = [...(c?.starts || [])].sort();
      if (!starts.length) return null;
      const gaps = starts.slice(1).map((s, i) => (new Date(s) - new Date(starts[i])) / 864e5).filter(g => g >= 20 && g <= 45).slice(-6);
      const len = gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) : (c.length || 28);
      if (addDays(starts[starts.length - 1], len - 1) !== now.date) return null;
      return { title: 'Heads up, gently ✦', body: 'Your period may start tomorrow. Pack what you need and plan a softer day.', url: './#/today' };
    }
    // your own reminders: your words as the title
    default: return r.label ? { title: `${r.label} ✦`, body: r.note || 'A little nudge you set for yourself.', url: './#/today' } : null;
  }
}

async function sendEmail(userId, settings) {
  const key = env('RESEND_API_KEY');
  if (!key) { console.error('RESEND_API_KEY is not set'); return false; }
  const snap = (await kv(userId, ['snapshot:week']))['snapshot:week'] || {};
  const { subject, html } = buildEmail(snap, settings.email.focus, env('APP_URL'));
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env('EMAIL_FROM') || 'Stardust <onboarding@resend.dev>', to: [settings.email.to], subject, html }),
  });
  if (!res.ok) console.error('email failed', res.status, await res.text());
  return res.ok;
}

async function tick() {
  const { data: rows } = await db.from('kv').select('user_id,value').eq('key', 'reminders');
  let sent = 0, emails = 0;
  for (const { user_id, value: s } of rows || []) {
    const now = localNow(s?.tz || 'Africa/Johannesburg');
    for (const r of s?.list || []) {
      if (!r.on || !due(now, r.time)) continue;
      if (r.date ? now.date !== r.date : r.dom ? now.dom !== r.dom : r.days && !r.days.includes(now.dow)) continue;
      const msg = await message(user_id, r, now);
      if (!msg) continue;
      if (!(await claim(user_id, r.id, now.date))) continue;
      sent += await sendToUser(user_id, { ...msg, tag: r.id });
    }
    const e = s?.email;
    if (e?.on && e.to && now.dow === +e.day && due(now, e.time) && await claim(user_id, 'weekly-email', now.date)) {
      if (await sendEmail(user_id, s)) emails++;
    }
  }
  return { sent, emails };
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  let body = {};
  try { body = await req.json(); } catch { /* empty body is fine */ }

  // "Send a test" from the app: only for the signed-in person
  if (body.test) {
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data } = await db.auth.getUser(token);
    if (!data?.user) return json({ message: 'Please sign in again.' }, 401);
    const sent = await sendToUser(data.user.id, { title: 'It works ✦', body: 'Your Stardust reminders are set up. See you tomorrow morning.', url: './#/today', tag: 'test' });
    return json({ sent, message: sent ? 'sent' : 'No devices have reminders turned on yet.' });
  }

  // the every-15-minutes timer
  if (!env('CRON_SECRET') || req.headers.get('x-cron-secret') !== env('CRON_SECRET')) return json({ error: 'not allowed' }, 401);
  try { return json(await tick()); }
  catch (e) { console.error(e); return json({ error: String(e?.message || e) }, 500); }
});
