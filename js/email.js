// The Sunday summary email. Used by the app (to preview it) and copied into the Supabase function (to send it).
// Plain JavaScript with no imports, so it runs in both places.

export function buildEmail(snap, focus, appUrl) {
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
