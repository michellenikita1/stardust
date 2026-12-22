// The exercise template: one step per screen, grey example hints, back / next, saved as you go.
// An exercise is { id, title, credit, intro, steps: [{ title, help, hint, render(el, entry, save) | fields }] }.
// A step either lists simple fields ({ k, label, hint, long }) or draws itself with render().
import { esc } from './ui.js';

/**
 * Draw one step of an exercise into `el`.
 * entry: the saved answers so far (edited in place) · save(): store the entry · go(n): move to step n · done(): finish
 */
export function drawStep(el, ex, entry, { step, save, go, done, quit }) {
  const s = ex.steps[step];
  const last = step === ex.steps.length - 1;
  el.innerHTML = `<section class="card wash">
      <div class="row between"><span class="tiny faint">${esc(ex.title)} · step ${step + 1} of ${ex.steps.length}</span><button class="link-btn" data-x="quit">save & close</button></div>
      <div class="bar" style="margin-top:8px"><i style="width:${((step + 1) / ex.steps.length) * 100}%"></i></div>
      <h2 style="margin-top:12px">${esc(s.title)}</h2>
      ${s.help ? `<p class="small muted" style="margin-top:4px">${s.help}</p>` : ''}
      <div class="form ex-body" style="margin-top:12px">${s.fields ? s.fields.map(f => `<label class="f"><span>${esc(f.label)}</span>${f.long
        ? `<textarea data-k="${f.k}" placeholder="${esc(f.hint || '')}" style="min-height:96px">${esc(entry[f.k] || '')}</textarea>`
        : `<input type="text" data-k="${f.k}" placeholder="${esc(f.hint || '')}" value="${esc(entry[f.k] || '')}">`}</label>`).join('') : ''}</div>
      <div class="row between" style="margin-top:14px">
        ${step ? '<button class="btn ghost small" data-x="back">Back</button>' : '<span></span>'}
        <button class="btn small" data-x="next">${last ? 'Finish ✦' : 'Next'}</button>
      </div>
    </section>`;
  const body = el.querySelector('.ex-body');
  if (s.render) s.render(body, entry, save);
  body.addEventListener('input', e => { const k = e.target.dataset.k; if (k) { entry[k] = e.target.value; save(); } });
  el.querySelector('[data-x="next"]').onclick = () => { save(); last ? done() : go(step + 1); };
  el.querySelector('[data-x="back"]')?.addEventListener('click', () => { save(); go(step - 1); });
  el.querySelector('[data-x="quit"]').onclick = () => { save(); quit(); };
  window.scrollTo(0, 0);
}
