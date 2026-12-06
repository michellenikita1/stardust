// Fine black line-art icons (inline SVG, colour follows the text colour).
const svg = (body, vb = '0 0 48 48', sw = 1.4) =>
  `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const sparklePath = (cx, cy, r) =>
  `M${cx} ${cy - r} C${cx + r * .12} ${cy - r * .12} ${cx + r * .12} ${cy - r * .12} ${cx + r} ${cy} C${cx + r * .12} ${cy + r * .12} ${cx + r * .12} ${cy + r * .12} ${cx} ${cy + r} C${cx - r * .12} ${cy + r * .12} ${cx - r * .12} ${cy + r * .12} ${cx - r} ${cy} C${cx - r * .12} ${cy - r * .12} ${cx - r * .12} ${cy - r * .12} ${cx} ${cy - r}Z`;

export const icons = {
  sparkle: svg(`<path d="${sparklePath(24, 24, 16)}"/><path d="${sparklePath(38, 10, 4)}"/>`),
  moon: svg(`<path d="M30 8a16 16 0 1 0 10 26A13 13 0 0 1 30 8z"/><path d="${sparklePath(38, 12, 3)}"/>`),
  check: svg(`<path d="M5 12.5l4.5 4.5L19 7.5"/>`, '0 0 24 24', 2.4),
  plus: svg(`<path d="M12 5v14M5 12h14"/>`, '0 0 24 24', 1.8),
  edit: svg(`<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>`, '0 0 24 24', 1.6),
  trash: svg(`<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>`, '0 0 24 24', 1.6),
  left: svg(`<path d="M15 5l-7 7 7 7"/>`, '0 0 24 24', 1.8),
  right: svg(`<path d="M9 5l7 7-7 7"/>`, '0 0 24 24', 1.8),
  close: svg(`<path d="M6 6l12 12M18 6L6 18"/>`, '0 0 24 24', 1.8),
  up: svg(`<path d="M6 15l6-6 6 6"/>`, '0 0 24 24', 1.8),
  down: svg(`<path d="M6 9l6 6 6-6"/>`, '0 0 24 24', 1.8),
  play: svg(`<path d="M8 5l11 7-11 7z"/>`, '0 0 24 24', 1.6),
  pause: svg(`<path d="M8 5v14M16 5v14"/>`, '0 0 24 24', 1.8),
  drop: svg(`<path d="M12 3C9 8 6 11 6 15a6 6 0 0 0 12 0c0-4-3-7-6-12z" fill="currentColor" fill-opacity=".18"/>`, '0 0 24 30', 1.4),
  dropOn: svg(`<path d="M12 3C9 8 6 11 6 15a6 6 0 0 0 12 0c0-4-3-7-6-12z" fill="currentColor"/>`, '0 0 24 30', 1.4),

  // nav
  today: svg(`<circle cx="20" cy="26" r="9"/><path d="M20 11v-4M20 45v-4M5 26H1M39 26h-4M9.4 15.4l-2.8-2.8M30.6 15.4l2.8-2.8"/><path d="M38 6a6 6 0 1 0 4 10 5 5 0 0 1-4-10z"/>`),
  habits: svg(`<rect x="7" y="9" width="34" height="32" rx="5"/><path d="M7 18h34M16 5v8M32 5v8"/><circle cx="16" cy="26" r="2.5"/><circle cx="24" cy="26" r="2.5"/><path d="${sparklePath(32, 26, 4)}"/><circle cx="16" cy="34" r="2.5"/><circle cx="24" cy="34" r="2.5"/>`),
  home: svg(`<path d="M7 22L24 8l17 14"/><path d="M11 19v21h26V19"/><path d="M20 40V29h8v11"/><path d="${sparklePath(36, 8, 3.5)}"/>`),
  more: svg(`<path d="${sparklePath(16, 16, 9)}"/><path d="${sparklePath(33, 31, 11)}"/><path d="${sparklePath(36, 10, 3.5)}"/>`),
  gear: svg(`<circle cx="24" cy="24" r="6"/><path d="M24 5v6M24 37v6M5 24h6M37 24h6M10.6 10.6l4.2 4.2M33.2 33.2l4.2 4.2M10.6 37.4l4.2-4.2M33.2 14.8l4.2-4.2"/>`),
  broom: svg(`<path d="M34 6L22 26"/><path d="M15 23l11 6-4 13c-6-1-12-5-14-10z"/><path d="M14 33l4 3M18 28l3 6"/>`),
  timeline: svg(`<path d="M14 6v36"/><circle cx="14" cy="12" r="3"/><circle cx="14" cy="24" r="3"/><circle cx="14" cy="36" r="3"/><path d="M22 12h18M22 24h14M22 36h16"/>`),
  heartbeat: svg(`<path d="M24 40S7 30 7 18a9 9 0 0 1 17-4 9 9 0 0 1 17 4c0 12-17 22-17 22z"/><path d="M12 24h6l3-5 4 9 3-4h8"/>`),
  meditate: svg(`<circle cx="24" cy="10" r="4"/><path d="M24 15c-5 0-8 4-8 10l-7 6M24 15c5 0 8 4 8 10l7 6"/><path d="M8 37c6-3 12-3 16 0 4-3 10-3 16 0"/><path d="M16 25l8 5 8-5"/>`),

  // goal areas (vision board)
  mountains: svg(`<path d="M3 40l13-20 7 10 6-9 16 19z"/><path d="M13 25l3 2 3-3M27 24l2 1 2-2"/><circle cx="36" cy="10" r="4"/><path d="M8 12h6M10 9h6"/>`),
  piggy: svg(`<path d="M10 24c0-8 7-13 15-13 4 0 7 1 10 3l5-2-1 6c2 2 3 4 3 6h2v6h-3c-1 2-3 4-5 5v5h-5v-3h-9v3h-5v-5c-4-2-7-6-7-11z"/><circle cx="34" cy="21" r="1" fill="currentColor"/><path d="M21 11V9a3 3 0 0 1 6 0v2"/><path d="M10 25c-3 0-5-2-4-5"/>`),
  book: svg(`<path d="M24 16c-5-3-11-4-18-3v24c7-1 13 0 18 3 5-3 11-4 18-3V13c-7-1-13 0-18 3z"/><path d="M24 16v24"/><path d="M15 12c0-3 2-5 4-6-1 2 0 4-4 6zM15 12c-2-2-5-2-6-1 2 0 3 2 6 1z"/><path d="M33 12c0-3-2-5-4-6 1 2 0 4 4 6zM33 12c2-2 5-2 6-1-2 0-3 2-6 1z"/><path d="M24 10V5"/><circle cx="24" cy="4" r="1.8"/><path d="M11 20c3 0 6 .5 9 2M11 26c3 0 6 .5 9 2M28 22c3-1.5 6-2 9-2M28 28c3-1.5 6-2 9-2"/>`),
  hands: svg(`<path d="M4 30l8-8c2-2 5-2 7 0l3 3"/><path d="M44 30l-8-8c-2-2-5-2-7 0l-6 6c-1 1-1 3 1 3 1 0 2 0 3-1l3-3"/><path d="M12 22l-1 13 6 4 9 1 9-6"/><path d="M19 30l4 4M22 27l5 5M25 25l4 4"/><path d="${sparklePath(24, 9, 4)}"/>`),
  world: svg(`<rect x="11" y="3" width="26" height="42" rx="2.5"/><rect x="14" y="6" width="20" height="36" rx="1.5"/><ellipse cx="24" cy="23" rx="7" ry="11"/><path d="M24 15v12M21 19l3-3 3 3M22 34l2-7 2 7"/><circle cx="24" cy="14" r="1.6"/><path d="M17 10l1-1M31 10l-1-1M17 37l1 1M31 37l-1 1"/><path d="M21 39h6"/>`),
  dice: svg(`<rect x="8" y="8" width="32" height="32" rx="7"/><circle cx="17" cy="16" r="2.2" fill="currentColor"/><circle cx="17" cy="24" r="2.2" fill="currentColor"/><circle cx="17" cy="32" r="2.2" fill="currentColor"/><circle cx="31" cy="16" r="2.2" fill="currentColor"/><circle cx="31" cy="24" r="2.2" fill="currentColor"/><circle cx="31" cy="32" r="2.2" fill="currentColor"/>`),
  egg: svg(`<path d="M24 5c-8 0-14 13-14 22a14 14 0 0 0 28 0C38 18 32 5 24 5z"/><path d="M11 24c4-3 8 3 13 0s9 3 13 0"/><path d="M10.5 31c4 3 9-3 13.5 0s9.5 3 13.5 0"/><path d="M21 13l3-3 3 3-3 3z"/><circle cx="18" cy="37" r="1.2"/><circle cx="24" cy="38" r="1.2"/><circle cx="30" cy="37" r="1.2"/>`),
  ola: `<svg viewBox="0 0 64 40" aria-hidden="true"><text x="32" y="29" text-anchor="middle" font-family="Pinyon Script, cursive" font-size="30" fill="currentColor">olá</text></svg>`,
  whaleshark: svg(`<path d="M4 24c6-6 15-9 25-8 6 0 11 3 14 7-3 4-8 7-14 7-10 1-19-1-25-6z"/><path d="M4 24l-2-6M4 24l-2 6"/><path d="M28 16l3-6 3 7"/><path d="M24 30l-1 5 5-4"/><path d="M38 25h3"/><circle cx="12" cy="22" r=".8" fill="currentColor"/><circle cx="16" cy="20" r=".8" fill="currentColor"/><circle cx="16" cy="25" r=".8" fill="currentColor"/><circle cx="20" cy="22" r=".8" fill="currentColor"/><circle cx="24" cy="19" r=".8" fill="currentColor"/><circle cx="24" cy="25" r=".8" fill="currentColor"/><circle cx="28" cy="22" r=".8" fill="currentColor"/><circle cx="32" cy="20" r=".8" fill="currentColor"/><circle cx="20" cy="27" r=".8" fill="currentColor"/><circle cx="40" cy="21.5" r="1" fill="currentColor"/>`),
  flower: svg(`<circle cx="24" cy="18" r="3"/><path d="M24 15c-2-5 2-9 0-11 0 0 6 4 0 11zM27 18c5-2 9 2 11 0 0 0-4 6-11 0zM21 18c-5-2-9 2-11 0 0 0 4 6 11 0zM24 21c-2 5 2 9 0 11 0 0 6-4 0-11z"/><path d="M24 32v12M24 38c-4-1-6-4-6-6 3 0 5 2 6 6zM24 40c4-1 6-4 6-6-3 0-5 2-6 6z"/>`),
  heart: svg(`<path d="M24 40S7 30 7 18a9 9 0 0 1 17-4 9 9 0 0 1 17 4c0 12-17 22-17 22z"/>`),
  leaf: svg(`<path d="M10 38C10 20 22 9 40 8c0 18-11 30-29 30z"/><path d="M10 38L28 20"/>`),
  growth: svg(`<path d="M24 42V20"/><path d="M24 26c-8 0-12-5-12-12 8 0 12 5 12 12zM24 22c0-8 4-13 12-13 0 8-4 13-12 13z"/><path d="M14 42h20"/>`),
  family: svg(`<circle cx="16" cy="13" r="4"/><circle cx="32" cy="13" r="4"/><circle cx="24" cy="25" r="3"/><path d="M8 40v-9c0-5 3-9 8-9s6 2 6 2M40 40v-9c0-5-3-9-8-9s-6 2-6 2M19 40v-5c0-3 2-5 5-5s5 2 5 5v5"/>`),
};

/** Moon phase drawing: f = 0 (new) … 1 (full) */
export function moonPhase(f) {
  const r = 14, cx = 18, cy = 18;
  let lit = '';
  if (f >= 0.99) lit = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="currentColor"/>`;
  else if (f > 0.01) {
    const rx = Math.abs(1 - 2 * f) * r;
    const sweep = f < 0.5 ? 0 : 1;
    lit = `<path d="M${cx} ${cy - r} A${r} ${r} 0 0 1 ${cx} ${cy + r} A${rx} ${r} 0 0 ${sweep} ${cx} ${cy - r}Z" fill="currentColor"/>`;
  }
  return `<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="currentColor" stroke-width="1.3"/>${lit}</svg>`;
}

/** Small progress ring */
export function ring(frac, label = '') {
  const r = 19, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, frac));
  return `<svg class="ring" viewBox="0 0 46 46" aria-label="${Math.round(f * 100)}%">
    <circle cx="23" cy="23" r="${r}" fill="none" stroke="rgba(43,42,46,.1)" stroke-width="3"/>
    <circle cx="23" cy="23" r="${r}" fill="none" stroke="${f >= 1 ? '#B14CFF' : '#9D84CF'}" stroke-width="3" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - f)}" transform="rotate(-90 23 23)" ${f >= 1 ? 'style="filter:drop-shadow(0 0 4px rgba(177,76,255,.6))"' : ''}/>
    <text x="23" y="27" text-anchor="middle" font-size="11" font-family="DM Sans, sans-serif" fill="#2B2A2E">${label}</text>
  </svg>`;
}
