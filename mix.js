// Alles mischen: Fächer kombinieren wie in der Schule.
// Reihum: eine Runde mit einem Fach im Fokus, dann zwei Fächer, dann alle zusammen.
import { COURSES, cardsOf, isNew, dueCards } from './store.js';
import { esc, ic, fx, mood, shuffle } from './ui.js';
import { startSession } from './lesson.js';

const KEY = 'palabra.mix';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const save = m => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { } };
const STEPS = [['eins', 'Ein Fach im Fokus'], ['zwei', 'Zwei Fächer gemischt'], ['alle', 'Alles gemischt']];

// Welche Fächer kommen in einer Runde dran? Fächer mit fälligen oder bekannten Karten zuerst.
function pickCourses(kind, sel, m) {
  const weight = id => dueCards(id).length * 3 + cardsOf(id).filter(c => !isNew(c)).length + 1;
  if (kind === 'alle') return sel;
  const n = kind === 'eins' ? 1 : 2, last = m.last || [];
  const order = shuffle(sel).sort((a, b) => (last.includes(a) - last.includes(b)) || weight(b) - weight(a));
  return order.slice(0, Math.min(n, sel.length));
}
export function vMix(v) {
  mood('calm');
  const m = load(), all = COURSES.filter(c => cardsOf(c.id).length);
  let sel = (m.sel || all.map(c => c.id)).filter(id => all.some(c => c.id === id)); if (!sel.length) sel = all.map(c => c.id);
  const step = STEPS[(m.i || 0) % STEPS.length];
  const name = id => (COURSES.find(c => c.id === id) || {}).name || id;
  v.innerHTML = `<section class="page-head"><p class="kicker">Wie in der Schule</p><h1>Alles <span class="swash">mischen</span></h1>
    <p class="lead">Reihum fragt dich Ladora zuerst ein Fach im Fokus, dann zwei Fächer zusammen und dann alles gemischt. So musst du jederzeit alles können.</p></section>
    <div class="fld mix-pick"><span>Nur diese Fächer abfragen <b>(${sel.length} von ${all.length})</b></span><p class="muted small">Tipp ein Fach an, um es dazu- oder wegzunehmen.</p><div class="chips mix-sel" role="group" aria-label="Fächer">${all.map(c => `<button class="chip ${sel.includes(c.id) ? 'on' : ''}" aria-pressed="${sel.includes(c.id)}" data-c="${c.id}">${esc(c.name)}</button>`).join('')}</div><div class="mix-quick"><button class="link small" id="mxAll">Alle auswählen</button><button class="link small" id="mxOne">Nur eines auswählen</button></div></div>
    <button class="btn big block" id="mxGo">${ic('play')}<span>Nächste Runde: ${esc(step[1])}</span></button>
    <p class="muted small mix-next">Danach kommt: ${esc(STEPS[((m.i || 0) + 1) % STEPS.length][1])}.</p>
    <div class="rounds">${STEPS.map(([k, t]) => `<button class="round" data-k="${k}">${ic(k === 'eins' ? 'path' : k === 'zwei' ? 'repeat' : 'bolt')}<span><b>${t}</b><small>${k === 'eins' ? '15 Aufgaben aus einem Fach' : k === 'zwei' ? '15 Aufgaben aus zwei Fächern' : `15 Aufgaben aus ${sel.length === 1 ? name(sel[0]) : sel.map(name).join(', ')}`}</small></span>${ic('back', 'chev')}</button>`).join('')}</div>
    ${m.last ? `<p class="muted small">Zuletzt: ${m.last.map(name).map(esc).join(', ')}</p>` : ''}`;
  const go = (kind, adv) => {
    const cs = pickCourses(kind, sel, m); if (!cs.length) return;
    const nm = { ...m, sel, last: cs, i: adv ? (m.i || 0) + 1 : m.i || 0 }; save(nm);
    startSession({ kind: 'mix', courses: cs, n: 15, title: kind === 'alle' ? 'Alles gemischt' : cs.map(name).join(' + ') });
  };
  const redraw = () => { const settle = fx.move.glide(v); vMix(v); settle(); };
  v.onclick = e => {
    const c = e.target.closest('.mix-sel .chip');
    if (c) { const id = c.dataset.c; sel = sel.includes(id) ? (sel.length > 1 ? sel.filter(x => x !== id) : sel) : [...sel, id]; save({ ...m, sel }); redraw(); return; }
    if (e.target.closest('#mxAll')) { sel = all.map(c => c.id); save({ ...m, sel }); redraw(); return; }
    if (e.target.closest('#mxOne')) { sel = [sel[0]]; save({ ...m, sel }); redraw(); return; }
    if (e.target.closest('#mxGo')) return go(step[0], true);
    const r = e.target.closest('[data-k]'); if (r) go(r.dataset.k, false);
  };
}
