// Payslip: what you earn, what comes off before it reaches you, and what your company pays on top.
// "Read my payslip" opens a PDF on this device only (it is never uploaded or saved) and pre-fills the numbers for you to check.

export const EARN = [['basic', 'Basic salary'], ['commission', 'Commission (changes monthly)'], ['otherEarn', 'Other earnings (allowances, bonus)']];
export const DED = [['paye', 'PAYE (tax)'], ['uif', 'UIF'], ['pensionMe', 'Pension / provident (my part)'], ['medicalMe', 'Medical aid (my part)'], ['otherDed', 'Other deductions']];
export const CO = [['pensionCo', 'Pension (company pays)'], ['medicalCo', 'Medical aid (company pays)'], ['otherCo', 'Other benefits (group life, disability…)']];

export const hasPayslip = p => !!p && (+p.basic > 0 || +p.net > 0);
const sum = (p, list) => list.reduce((s, [k]) => s + (+p[k] || 0), 0);
export function payslipTotals(p = {}) {
  const gross = sum(p, EARN), deductions = sum(p, DED), company = sum(p, CO);
  const calcNet = gross - deductions;
  const net = +p.net > 0 ? +p.net : calcNet;
  return { gross, deductions, company, calcNet, net, mismatch: +p.net > 0 && gross > 0 && Math.abs(+p.net - calcNet) > 5 };
}

// ---------- reading a PDF payslip ----------
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs';
const WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';

/** Text of a PDF as lines (items on the same row joined left to right) */
export async function pdfLines(file, askPassword) {
  const pdfjs = await import(PDFJS);
  pdfjs.GlobalWorkerOptions.workerSrc = WORKER;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  task.onPassword = (update, reason) => { const pw = askPassword(reason === 2); if (pw == null) task.destroy(); else update(pw); };
  const doc = await task.promise;
  const lines = [];
  for (let n = 1; n <= Math.min(doc.numPages, 3); n++) {
    const page = await doc.getPage(n);
    const { items } = await page.getTextContent();
    const rows = [];
    items.filter(i => i.str.trim()).forEach(i => {
      const y = i.transform[5], x = i.transform[4];
      let r = rows.find(r => Math.abs(r.y - y) < 3);
      if (!r) rows.push(r = { y, parts: [] });
      r.parts.push({ x, s: i.str });
    });
    rows.sort((a, b) => b.y - a.y).forEach(r => lines.push(r.parts.sort((a, b) => a.x - b.x).map(p => p.s).join('  ')));
  }
  return lines;
}

const AMOUNT = /-?R?\s?\d{1,3}(?:[ , ]\d{3})*(?:[.,]\d{2})|-?R?\s?\d+[.,]\d{2}/g;
const toNum = s => +s.replace(/[R\s ]/g, '').replace(/,(?=\d{3}\b)/g, '').replace(',', '.');
const RULES = [
  ['net', /\bnett?\s*(pay|salary|amount|income)?\b|take.?home|amount paid/i],
  ['basic', /basic|salary/i],
  ['commission', /commission|incentive/i],
  ['paye', /\bpaye\b|income tax|\btax\b/i],
  ['uif', /\buif\b|unemployment/i],
  ['pension', /pension|provident|retirement|\bra\b/i],
  ['medical', /medical|med\.? aid|discovery|bonitas|momentum|fedhealth/i],
];
/** Best guess at payslip numbers from its text. Lines under a "company contributions" heading go to the company side. */
export function parsePayslip(lines) {
  const out = {};
  let company = false;
  for (const line of lines) {
    if (/compan(y|ies)\s*contrib|employer\s*contrib|company\s*paid|employer\s*paid/i.test(line)) { company = true; }
    else if (/^\s*(deductions|earnings|income)\b/i.test(line)) company = false;
    const nums = (line.match(AMOUNT) || []).map(toNum).filter(n => !Number.isNaN(n) && Math.abs(n) >= 1);
    if (!nums.length) continue;
    // the "this month" amount is usually the first figure on the line; year-to-date comes after
    const v = Math.abs(nums[0]);
    const lineCo = company || /\b(company|employer|er)\b/i.test(line);
    for (const [k, re] of RULES) {
      if (!re.test(line)) continue;
      if (k === 'net') { if (/net/i.test(line) && !/gross/i.test(line)) out.net ??= v; break; }
      if (k === 'basic') { if (!/gross|total/i.test(line)) out.basic ??= v; break; }
      if (k === 'pension') { lineCo ? (out.pensionCo ??= v) : (out.pensionMe ??= v); break; }
      if (k === 'medical') { lineCo ? (out.medicalCo ??= v) : (out.medicalMe ??= v); break; }
      out[k] ??= v; break;
    }
  }
  return out;
}
