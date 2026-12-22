// Do Hard Things: small brave steps, planned or done. Synced like the rest of your goals.
// { id, text, added, done: 'YYYY-MM-DD' | null, from: 'me' | 'dbt' | 'love' }
import * as store from './store.js';
import * as D from './dates.js';
import { uid } from './ui.js';

export const getHard = () => store.get('hard', []);
/** Add a step. done=true logs it as already done today (and drops it in the wins jar). */
export function addHard(text, { done = false, from = 'me' } = {}) {
  const item = { id: uid(), text, added: D.today(), done: done ? D.today() : null, from };
  store.update('hard', l => [item, ...l], []);
  if (done) toWinsJar(item);
  return item;
}
export function toggleHard(id) {
  let item;
  store.update('hard', l => l.map(x => (x.id === id ? (item = { ...x, done: x.done ? null : D.today() }) : x)), []);
  if (item?.done) toWinsJar(item);
  else store.update('wins', l => l.filter(w => w.hardId !== id), []);
  return !!item?.done;
}
export function deleteHard(id) {
  store.update('hard', l => l.filter(x => x.id !== id), []);
  store.update('wins', l => l.filter(w => w.hardId !== id), []);
}
function toWinsJar(item) {
  store.update('wins', l => [...l.filter(w => w.hardId !== item.id), { id: uid(), date: D.today(), text: `Did a hard thing: ${item.text}`, kind: 'hard', hardId: item.id }], []);
}
export const hardDoneOn = d => getHard().filter(x => x.done === d);
