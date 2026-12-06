// Small date helpers. All dates are local "YYYY-MM-DD" strings.
const pad = n => String(n).padStart(2, '0');

export function iso(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function parse(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function today() { return iso(new Date()); }
export function addDays(s, n) { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); }
/** Monday of the week containing s */
export function weekStart(s) {
  const d = parse(s);
  const dow = (d.getDay() + 6) % 7; // Mon=0 … Sun=6
  d.setDate(d.getDate() - dow);
  return iso(d);
}
export function weekDays(s) { const m = weekStart(s); return [0, 1, 2, 3, 4, 5, 6].map(i => addDays(m, i)); }
/** 0 = Monday … 6 = Sunday */
export function dow(s) { return (parse(s).getDay() + 6) % 7; }
export const DOW_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DOW_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function niceDate(s) { const d = parse(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; }
export function shortDate(s) { const d = parse(s); return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`; }
export function weekLabel(s) {
  const days = weekDays(s);
  const a = parse(days[0]), b = parse(days[6]);
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()}–${b.getDate()} ${MONTHS[b.getMonth()].slice(0, 3)}`
    : `${shortDate(days[0])} – ${shortDate(days[6])}`;
}
/** ISO-8601 week key like "2026-W49" (weeks start Monday) */
export function weekKey(s) {
  const d = parse(s);
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const wk = Math.ceil(((t - y0) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${pad(wk)}`;
}
/** whole days from a to b (b later = positive) */
export function diffDays(a, b) { return Math.round((parse(b) - parse(a)) / 86400000); }
export function toMin(t) { const [h, m] = t.split(':').map(Number); return h * 60 + m; }
export function fromMin(n) { n = ((n % 1440) + 1440) % 1440; return `${pad(Math.floor(n / 60))}:${pad(n % 60)}`; }
export function monthKey(s) { return s.slice(0, 7); }
export function yearKey(s) { return s.slice(0, 4); }
export function hhmm(d = new Date()) { return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }
