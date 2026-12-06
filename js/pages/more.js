// Section pages (the Goals, Money and Heart tabs), plus "Everything": all sections on one page.
import { icons } from '../icons.js';
import { esc, head } from '../ui.js';
import { SECTIONS } from '../sections.js';

const menu = rows => `<div class="menu">${rows.map(([href, name, icon, sub]) =>
  `<a href="#/${href}">${icons[icon]}<div class="grow"><b>${esc(name)}</b><div class="small muted">${esc(sub)}</div></div>${icons.right.replace('<svg', '<svg style="width:18px;height:18px"')}</a>`).join('')}</div>`;

/** One section, e.g. #/hub/money */
export function hub(root, id) {
  const s = SECTIONS.find(x => x.id === id) || SECTIONS[1];
  root.innerHTML = `<div class="page">
    ${head(s.script, s.label)}
    <section class="card wash">${menu(s.items)}</section>
    <p class="divider">✦ ✦ ✦</p>
  </div>`;
}

/** Everything in one list (#/more) */
export default function render(root) {
  root.innerHTML = `<div class="page">
    ${head('everything', 'All sections')}
    ${SECTIONS.map((s, i) => `<section class="card ${i === 0 ? 'wash' : ''}">
      <div class="tiny faint" style="margin-bottom:6px">${esc(s.label)}</div>${menu(s.items)}
    </section>`).join('')}
    <p class="divider">✦ ✦ ✦</p>
  </div>`;
}
