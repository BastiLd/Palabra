// Spanisch-Test in 2 Tagen: ein fester Plan von oben nach unten. Erst verstehen (Erklärungen Schritt für Schritt),
// dann die Wörter in kleinen Paketen, am Ende ein Probetest und die eigenen Fehler. Dazu ein Spickzettel zum Nachlesen.
import { S, deckById, cardsOf, P, isNew, dayNo, flush } from './store.js';
import { $, $$, esc, ic, toast, confetti, sfx, confirmSheet } from './ui.js';
import { startSession } from './lesson.js';
import { gramGo, cheatSheet } from './grammar.js';

const KEY = 'palabra.test2', ACT = 'palabra.test2.act', PACK = 12;
const D1 = ['t-familia', 't-aspecto', 't-caracter'], D2 = ['t-berufe', 't-orte', 't-gustar', 't-frage'], ALL = [...D1, ...D2];
export const TEST_TOPICS = ['La familia', 'Aussehen und Charakter', 'ser oder estar', 'Posesivos', 'Adjektive anpassen', 'Berufe und Arbeitsorte', 'gustar, encantar, interesar, parecer', 'Fragewörter'];
const DAYS = [
  { t: 'Tag 1', s: 'Verstehen und die Personen-Wörter', steps: [
    { id: 'g-basis', k: 'teach', topic: 'basis', t: 'Personen und Konjugieren', s: 'yo, tú, nosotros, vosotros, ustedes oder ellos? Wie man jedes Verb anpasst.', min: 12 },
    { id: 'w-fam', k: 'words', decks: ['t-familia'], t: 'Vokabeln: La familia', s: 'Stammbaum und Verwandte', min: 15 },
    { id: 'g-poss', k: 'teach', topic: 'poss', t: 'Posesivos: mi, tu, su, nuestro …', s: 'Passt perfekt zur Familie: mis padres, nuestra abuela', min: 8 },
    { id: 'w-asp', k: 'words', decks: ['t-aspecto'], t: 'Vokabeln: Aussehen', s: 'alto, rubio, el pelo rizado, los ojos azules …', min: 12 },
    { id: 'w-car', k: 'words', decks: ['t-caracter'], t: 'Vokabeln: Charakter', s: 'simpático, tímido, trabajador …', min: 12 },
    { id: 'g-adj', k: 'teach', topic: 'adj', t: 'Adjektive anpassen', s: 'alto, alta, altos, altas: wann welche Form?', min: 8 },
    { id: 'g-se', k: 'teach', topic: 'serestar', t: 'ser oder estar?', s: 'Wann welches „sein“, mit allen Fallen', min: 10 },
    { id: 'r-1', k: 'review', decks: D1, t: 'Zum Schluss: was heute noch wackelt', s: 'Die schwierigsten Wörter von heute noch einmal', min: 6 },
  ] },
  { t: 'Tag 2', s: 'Berufe, gustar, Fragewörter und Probetest', steps: [
    { id: 'r-2', k: 'review', decks: D1, t: 'Aufwärmen: die Wörter von gestern', s: 'Familie, Aussehen, Charakter, das Wackeligste zuerst', min: 6 },
    { id: 'w-ber', k: 'words', decks: ['t-berufe'], t: 'Vokabeln: Berufe', s: 'el médico, la profesora, trabajar de …', min: 12 },
    { id: 'w-ort', k: 'words', decks: ['t-orte'], t: 'Vokabeln: Arbeitsorte', s: 'el hospital, la oficina, el taller …', min: 10 },
    { id: 'g-gus', k: 'teach', topic: 'gus', t: 'gustar, encantar, interesar, parecer', s: 'me gusta oder me gustan? a mí también oder tampoco?', min: 10 },
    { id: 'w-gus', k: 'words', decks: ['t-gustar'], t: 'Vokabeln: gustar und Co.', s: 'Die wichtigsten Sätze dazu', min: 6 },
    { id: 'g-fra', k: 'teach', topic: 'frage', t: 'Fragewörter', s: 'qué, quién, cuál, cuántos … und ihre Fallen', min: 8 },
    { id: 'w-fra', k: 'words', decks: ['t-frage'], t: 'Vokabeln: Fragewörter', s: 'Alle auf einen Blick', min: 6 },
    { id: 'p-gram', k: 'drill', topic: 'probe', t: 'Probetest 1: Grammatik', s: '24 Aufgaben quer durch alle Themen, alles tippen', min: 8, probe: true },
    { id: 'p-words', k: 'probe', t: 'Probetest 2: Vokabeln', s: '25 Wörter aus allen Einheiten, die schwierigen am Schluss tippen', min: 8, probe: true },
    { id: 'r-miss', k: 'miss', t: 'Deine Fehler nochmal', s: 'Alles, was im Plan falsch war', min: 5 },
  ] },
  { t: 'Am Testtag', s: 'Kurz vorher, 15 Minuten', steps: [
    { id: 's-sheet', k: 'sheet', t: 'Spickzettel lesen', s: 'Alle Regeln auf einer Seite, ganz unten', min: 5 },
    { id: 'r-3', k: 'review', decks: ALL, t: 'Die wackeligsten Wörter', s: 'Quer durch alles, was noch nicht sitzt', min: 10 },
  ] },
];
const STEPS = DAYS.flatMap(d => d.steps);

/* ---------- Stand (nur auf diesem Gerät) ---------- */
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch { return {}; } };
const save = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { } };
function state() { const o = load(); if (!o.start) { o.start = dayNo(); o.done = {}; o.packs = {}; o.miss = []; save(o); } o.done = o.done || {}; o.packs = o.packs || {}; o.miss = o.miss || []; return o; }
const today = st => Math.max(1, dayNo() - st.start + 1);
// Pakete: jede Einheit in Stücke zu höchstens 12 Wörtern, gleichmäßig geteilt
function packs(step) {
  return step.decks.flatMap(id => { const d = deckById(id); if (!d) return []; const cs = cardsOf('es').filter(c => c.deck === id), n = Math.max(1, Math.ceil(cs.length / PACK)), per = Math.ceil(cs.length / n);
    return [...Array(n)].map((_, i) => ({ title: n > 1 ? `${d.title} · Teil ${i + 1} von ${n}` : d.title, ids: cs.slice(i * per, (i + 1) * per).map(c => c.id) })); });
}
const weakScore = c => (isNew(c) ? 9 : 0) - P(c.id)[0] * 2 + Math.min(P(c.id)[3], 4) * 1.5;
function weakIds(decks, n = 16) {
  const cs = cardsOf('es').filter(c => decks.includes(c.deck)), seen = cs.filter(c => !isNew(c));
  const base = seen.length >= 6 ? seen : cs;
  return base.map(c => [c, weakScore(c) + Math.random()]).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0].id);
}
export function testInfo() {
  const st = load(); if (!st.start) return { started: false, day: 1, done: 0, total: STEPS.length };
  const done = STEPS.filter(s => st.done && st.done[s.id]).length;
  return { started: true, day: today(st), done, total: STEPS.length };
}

// Wenn eine Runde aus dem Plan zu Ende ist, den Schritt abhaken
addEventListener('palabra:done', e => {
  let act; try { act = JSON.parse(localStorage.getItem(ACT) || 'null'); } catch { } if (!act) return;
  const d = e.detail || {}, step = STEPS.find(s => s.id === act.step); if (!step) return;
  if (d.src === 'lesson' ? d.tag !== step.id : d.id !== step.topic) return;   // eine andere Runde, nicht aus dem Plan
  const st = state();
  if (d.src === 'lesson' && d.miss) st.miss = [...new Set([...d.miss, ...st.miss])].slice(0, 40);
  if (step.k === 'words') { const ps = new Set(st.packs[step.id] || []); ps.add(act.pack); st.packs[step.id] = [...ps]; if (ps.size >= packs(step).length) st.done[step.id] = true; }
  else st.done[step.id] = true;
  if (step.k === 'miss') st.miss = [];
  if (step.probe) st[step.id] = d.src === 'gram' ? d.pct : d.acc;
  save(st); localStorage.removeItem(ACT);
});

function launch(step, packIdx) {
  try { localStorage.setItem(ACT, JSON.stringify({ step: step.id, pack: packIdx })); } catch { }
  if (step.k === 'teach' || step.k === 'drill') return gramGo(step.topic, step.k);
  if (step.k === 'words') { const p = packs(step)[packIdx]; return startSession({ kind: 'pack', ids: p.ids, title: p.title, tag: step.id }); }
  if (step.k === 'review') return startSession({ kind: 'cards', ids: weakIds(step.decks, step.id === 'r-3' ? 20 : 16), title: step.t, tag: step.id });
  if (step.k === 'probe') return startSession({ kind: 'probe', decks: ALL, title: step.t, tag: step.id });
  if (step.k === 'miss') { const st = state(), ids = [...st.miss, ...weakIds(ALL, 20)].filter((x, i, a) => a.indexOf(x) === i).slice(0, 20); return startSession({ kind: 'cards', ids, title: step.t, tag: step.id }); }
}

/* ---------- Ansicht ---------- */
const WD = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('de-DE', { weekday: 'long' }); };
const SHEET = [['basis', 'Personen und Konjugieren'], ['serestar', 'ser oder estar'], ['adj', 'Adjektive anpassen'], ['poss', 'Posesivos'], ['gus', 'gustar, encantar, interesar, parecer'], ['frage', 'Fragewörter']];
const words = id => { const d = deckById(id); return d ? `<details class="x-sheet"><summary>${esc(d.title)} <small>${d.cards.length} Wörter</small></summary><div class="x-tab x-words"><table><tbody>${d.cards.map(c => `<tr><th>${esc(c.f)}</th><td>${esc(c.b)}</td></tr>`).join('')}</tbody></table></div></details>` : ''; };
export function vTest(v, ctx) {
  if (S.prefs.course !== 'es') { S.prefs.course = 'es'; }
  const st = state(), day = today(st), done = STEPS.filter(s => st.done[s.id]).length, left = STEPS.filter(s => !st.done[s.id]).reduce((a, s) => a + s.min, 0);
  const next = STEPS.find(s => !st.done[s.id]);
  const row = s => {
    const isDone = !!st.done[s.id], ps = s.k === 'words' ? packs(s) : null, pd = ps ? (st.packs[s.id] || []) : [], nxp = ps ? ps.findIndex((_, i) => !pd.includes(i)) : -1;
    const icon = isDone ? 'check' : { teach: 'book', words: 'abc', review: 'repeat', drill: 'bolt', probe: 'trophy', miss: 'repeat', sheet: 'doc' }[s.k];
    const sub = ps && ps.length > 1 ? `${esc(s.s)}<span class="x-parts"><span class="x-dots">${ps.map((_, i) => `<i class="${pd.includes(i) ? 'on' : ''}"></i>`).join('')}</span>${pd.length} von ${ps.length} Teilen</span>` : esc(s.s);
    const score = s.probe && st[s.id] != null ? ` · <b class="x-score">${st[s.id]} %</b>` : '';
    return `<div class="x-step ${isDone ? 'done' : ''} ${next === s ? 'next' : ''}"><a href="#test" class="x-go" data-step="${s.id}" data-pack="${Math.max(nxp, 0)}"><span class="p-ic">${ic(icon)}</span><span class="p-t"><b>${esc(s.t)}</b><small>${sub}${score}</small></span><span class="x-min">${s.min}<small>Min</small></span></a><button class="x-tick" data-tick="${s.id}" aria-label="${isDone ? 'Als offen markieren' : 'Abhaken'}" aria-pressed="${isDone}">${ic('check')}</button></div>`;
  };
  v.innerHTML = `<section class="page-head"><p class="kicker">Spanisch · 15-Minuten-Test</p><h1>Test in <span class="swash">2 Tagen</span></h1>
    <p class="lead">Arbeite einfach von oben nach unten. Jedes Thema wird zuerst erklärt und dann geübt, die Wörter kommen in kleinen Paketen. Am Ende von Tag 2 machst du einen Probetest.</p></section>
    <section class="card x-head"><div class="x-prog"><b class="dot-num">${done}</b><span>von ${STEPS.length} Schritten</span></div><div class="meter big"><i style="width:${Math.max(1.5, done / STEPS.length * 100)}%"></i></div>
      <p class="muted small">${left ? `Noch etwa ${left} Minuten insgesamt. Gedacht sind etwa 80 Minuten pro Tag, gern in zwei oder drei Blöcken.` : 'Alles geschafft. ¡Mucha suerte en el examen!'}</p>
      ${next ? `<button class="btn big block" id="xNext">${ic('play')}<span>${done ? 'Weiter' : 'Los geht’s'}: ${esc(next.t)}</span></button>` : ''}
      <p class="x-stoff">${TEST_TOPICS.map(t => `<span>${esc(t)}</span>`).join('')}</p></section>
    ${DAYS.map((d, i) => `<section class="block x-day"><h3 class="sec"><span>${d.t} <small class="muted">· ${WD(i + st.start - dayNo())}</small></span>${day === i + 1 ? '<span class="x-today">heute</span>' : ''}</h3><p class="muted small x-dsub">${esc(d.s)} · etwa ${d.steps.reduce((a, s) => a + s.min, 0)} Minuten</p><div class="plan x-steps">${d.steps.map(row).join('')}</div></section>`).join('')}
    <section class="block" id="xSheet"><h3 class="sec">Spickzettel</h3><p class="muted small">Alle Regeln zum Nachlesen. Tippe ein Thema an.</p>
      ${SHEET.map(([id, t]) => `<details class="x-sheet" data-sheet="${id}"><summary>${esc(t)}</summary><div class="x-sheet-in">${cheatSheet(id)}</div></details>`).join('')}
      <h3 class="sec x-wl">Alle Wörter</h3>${ALL.map(words).join('')}</section>
    <p class="x-reset"><button class="link small" id="xReset">Plan neu starten</button></p>`;
  v.onclick = e => {
    const t = e.target.closest('[data-tick]');
    if (t) { e.preventDefault(); const s2 = state(), id = t.dataset.tick; if (s2.done[id]) delete s2.done[id]; else { s2.done[id] = true; sfx.ok && sfx.ok(); } save(s2); ctx.refresh(); return; }
    const g = e.target.closest('[data-step]');
    if (g) { e.preventDefault(); const s = STEPS.find(x => x.id === g.dataset.step); if (s.k === 'sheet') { const s2 = state(); s2.done[s.id] = true; save(s2); $$('.x-sheet[data-sheet]', v).forEach((d, i) => { if (!i) d.open = true; }); $('#xSheet', v).scrollIntoView({ behavior: 'smooth' }); return; } launch(s, +g.dataset.pack); return; }
    if (e.target.closest('#xNext')) { const s = next, ps = s.k === 'words' ? packs(s) : null, pd = st.packs[s.id] || []; if (s.k === 'sheet') { $('[data-step="s-sheet"]', v).click(); return; } launch(s, ps ? Math.max(0, ps.findIndex((_, i) => !pd.includes(i))) : 0); return; }
    if (e.target.closest('#xReset')) confirmSheet('Plan neu starten?', 'Alle Haken verschwinden und heute wird Tag 1. Was du gelernt hast, bleibt gespeichert.', 'Neu starten').then(ok => { if (!ok) return; localStorage.removeItem(KEY); toast('Plan neu gestartet. Heute ist Tag 1.'); ctx.render(); });
  };
  if (done === STEPS.length && !st.cheered) { st.cheered = true; save(st); setTimeout(() => { confetti(120); sfx.win(); }, 300); }
  flush();
}
