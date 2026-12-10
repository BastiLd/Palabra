// Verben und Grammatik: Pronomen, Konjugation (ser, estar, tener, poder, llamarse, -ar/-er/-ir), ser in allen Zeiten,
// Possessivbegleiter und gustar. Inhalte aus der Lernunterlage Lektion 1–3.
// Jedes Thema: Tabelle ansehen und anhören, Tabelle selbst ausfüllen, Schnell-Übung mit Tippen.
import { S, addXp, markDone, flush } from './store.js';
import { $, $$, esc, ic, shuffle, fx, mood, sfx, buzz, toast, confetti, shake, bump, charBar, glowField } from './ui.js';
import { say, stopSay, canSay } from './caps.js';

/* ---------- Inhalte ---------- */
const PR = ['yo', 'tú', 'él/ella/Ud.', 'nosotros', 'vosotros', 'ellos/Uds.'];
const PRSAY = ['yo', 'tú', 'él', 'nosotros', 'vosotros', 'ellos'];
const PRDE = ['ich', 'du', 'er/sie/Sie', 'wir', 'ihr', 'sie/Sie'];
const END = { ar: ['o', 'as', 'a', 'amos', 'áis', 'an'], er: ['o', 'es', 'e', 'emos', 'éis', 'en'], ir: ['o', 'es', 'e', 'imos', 'ís', 'en'] };
const reg = inf => END[inf.slice(-2)].map(e => inf.slice(0, -2) + e);
const IRR = {
  ser: { de: 'sein', forms: ['soy', 'eres', 'es', 'somos', 'sois', 'son'], deForms: ['ich bin', 'du bist', 'er/sie ist, Sie sind', 'wir sind', 'ihr seid', 'sie/Sie sind'], note: 'Name, Herkunft, Beruf, Eigenschaft: Soy Basti. Soy de Austria. Ana es profesora.' },
  estar: { de: 'sein, sich befinden', forms: ['estoy', 'estás', 'está', 'estamos', 'estáis', 'están'], deForms: ['ich bin', 'du bist', 'er/sie ist, Sie sind', 'wir sind', 'ihr seid', 'sie/Sie sind'], note: 'Ort, Befinden, Zustand: Estoy en Villach. ¿Cómo estás? Estoy cansado.' },
  tener: { de: 'haben', forms: ['tengo', 'tienes', 'tiene', 'tenemos', 'tenéis', 'tienen'], deForms: ['ich habe', 'du hast', 'er/sie hat', 'wir haben', 'ihr habt', 'sie haben'], note: 'Stiefel-Verb: e wird ie, nur nosotros und vosotros nicht. yo: tengo.' },
  poder: { de: 'können', forms: ['puedo', 'puedes', 'puede', 'podemos', 'podéis', 'pueden'], deForms: ['ich kann', 'du kannst', 'er/sie kann', 'wir können', 'ihr könnt', 'sie können'], note: 'Stiefel-Verb: o wird ue, nur nosotros und vosotros nicht.' },
  llamarse: { de: 'heißen', forms: ['me llamo', 'te llamas', 'se llama', 'nos llamamos', 'os llamáis', 'se llaman'], deForms: ['ich heiße', 'du heißt', 'er/sie heißt', 'wir heißen', 'ihr heißt', 'sie heißen'], note: '¿Cómo te llamas? – Me llamo Basti.' },
};
const REG = [['cantar', 'singen'], ['hablar', 'sprechen'], ['trabajar', 'arbeiten'], ['estudiar', 'lernen, studieren'], ['comprar', 'kaufen'], ['escuchar', 'hören'], ['buscar', 'suchen'], ['visitar', 'besuchen'], ['viajar', 'reisen'], ['organizar', 'organisieren'], ['reservar', 'reservieren'], ['preguntar', 'fragen'], ['pasar', 'verbringen'], ['cuidar', 'pflegen'],
  ['comer', 'essen'], ['beber', 'trinken'], ['aprender', 'lernen'], ['vender', 'verkaufen'], ['leer', 'lesen'],
  ['vivir', 'wohnen, leben'], ['escribir', 'schreiben'], ['abrir', 'öffnen'], ['existir', 'existieren'], ['añadir', 'hinzufügen']];
const SERT = [
  ['Präsens', 'ich bin', ['soy', 'eres', 'es', 'somos', 'sois', 'son']],
  ['Indefinido', 'ich war (einmal)', ['fui', 'fuiste', 'fue', 'fuimos', 'fuisteis', 'fueron']],
  ['Imperfecto', 'ich war (früher)', ['era', 'eras', 'era', 'éramos', 'erais', 'eran']],
  ['Futuro', 'ich werde sein', ['seré', 'serás', 'será', 'seremos', 'seréis', 'serán']],
  ['Condicional', 'ich wäre', ['sería', 'serías', 'sería', 'seríamos', 'seríais', 'serían']],
  ['Subjuntivo', 'dass ich sei', ['sea', 'seas', 'sea', 'seamos', 'seáis', 'sean']]];
const PRON = [['ich', 'yo'], ['du', 'tú'], ['er', 'él'], ['sie (eine Frau)', 'ella'], ['Sie (höflich, eine Person)', 'usted'], ['wir', 'nosotros / nosotras'], ['ihr', 'vosotros / vosotras'], ['sie (mehrere)', 'ellos / ellas'], ['Sie (höflich, mehrere)', 'ustedes']];
// Possessiv: [spanisch, Geschlecht m/f, Zahl s/p, deutsch]
const NOUNS = [['hijo', 'm', 's', 'Sohn'], ['hija', 'f', 's', 'Tochter'], ['hijos', 'm', 'p', 'Kinder'], ['hijas', 'f', 'p', 'Töchter'], ['tío', 'm', 's', 'Onkel'], ['tías', 'f', 'p', 'Tanten'], ['coche', 'm', 's', 'Auto'], ['coches', 'm', 'p', 'Autos'], ['padres', 'm', 'p', 'Eltern'], ['madre', 'f', 's', 'Mutter'], ['primos', 'm', 'p', 'Cousins'], ['prima', 'f', 's', 'Cousine'], ['familia', 'f', 's', 'Familie'], ['abuelos', 'm', 'p', 'Großeltern']];
const DE_N = { Auto: 'n' };   // deutsches Geschlecht, wo es nicht dem spanischen folgt
const OWN = [['yo', 'mi', 'mein'], ['tú', 'tu', 'dein'], ['él', 'su', 'sein'], ['nosotros', 'nuestr', 'unser'], ['vosotros', 'vuestr', 'euer'], ['ellos', 'su', 'ihr']];
function poss(o, n) {
  const [, es, de] = OWN[o], [w, g, num, dw] = n;
  const sp = es.endsWith('r') ? es + (g === 'f' ? 'a' : 'o') + (num === 'p' ? 's' : '') : es + (num === 'p' ? 's' : '');
  const fem = num === 'p' || (DE_N[dw] ? false : g === 'f');
  const dp = (de === 'euer' && fem ? 'eure' : de + (fem ? 'e' : ''));
  return { es: sp, full: sp + ' ' + w, de: (dp[0].toUpperCase() + dp.slice(1)) + ' ' + dw };
}
const GUS = [['me', 'ich mag', 'yo'], ['te', 'du magst', 'tú'], ['le', 'er/sie mag', 'él/ella'], ['nos', 'wir mögen', 'nosotros'], ['os', 'ihr mögt', 'vosotros'], ['les', 'sie mögen', 'ellos']];
const THINGS = [['la música', 'Musik', 0], ['las flores', 'Blumen', 1], ['correr', 'laufen (Verb)', 0], ['el fútbol', 'Fußball', 0], ['las tormentas', 'Gewitter', 1], ['viajar', 'reisen (Verb)', 0], ['los coches', 'Autos', 1], ['Madrid', 'Madrid', 0], ['la naturaleza', 'die Natur', 0], ['las sorpresas', 'Überraschungen', 1]];

export const TOPICS = [
  { id: 'pron', t: 'Personalpronomen', s: 'yo, tú, él, ella, usted …', col: ['#ffb84d', '#c98419'] },
  { id: 'ser', t: 'ser', s: 'soy, eres, es …', col: ['#ff5fa2', '#c93a78'], verb: 'ser' },
  { id: 'estar', t: 'estar', s: 'estoy, estás, está …', col: ['#5aa9ff', '#2f6fc4'], verb: 'estar' },
  { id: 'tener', t: 'tener', s: 'tengo, tienes, tenemos …', col: ['#7ed492', '#3f9a57'], verb: 'tener' },
  { id: 'poder', t: 'poder', s: 'puedo, puedes, podemos …', col: ['#b58cff', '#7a52c7'], verb: 'poder' },
  { id: 'llamarse', t: 'llamarse', s: 'me llamo, te llamas …', col: ['#ff8a6b', '#c75438'], verb: 'llamarse' },
  { id: 'reg', t: 'Verben auf -ar, -er, -ir', s: 'hablo, comes, vivimos …', col: ['#43c6c0', '#21857f'] },
  { id: 'sert', t: 'ser in allen Zeiten', s: 'fui, era, seré, sería, sea', col: ['#ff6fcf', '#b83c93'] },
  { id: 'poss', t: 'mi, tu, su, nuestro …', s: 'Possessivbegleiter', col: ['#ffd54d', '#c9a019'] },
  { id: 'gus', t: 'me gusta / me gustan', s: 'ich mag, du magst …', col: ['#9ad14b', '#5f9a1d'] },
];

// Aufgaben eines Themas: { q, sub, a: [richtige Antworten], show, say }
function items(id) {
  const T = TOPICS.find(t => t.id === id);
  if (T && T.verb) { const v = IRR[T.verb]; return v.forms.map((f, p) => ({ q: `${PR[p]} · ${T.verb}`, sub: v.deForms[p], a: [f, `${PRSAY[p]} ${f}`], show: f, say: (T.verb === 'llamarse' ? '' : PRSAY[p] + ' ') + f })); }
  if (id === 'pron') return [...PRON.map(([d, e]) => ({ q: d, sub: 'auf Spanisch', a: e.split(' / '), show: e, say: e.split(' / ')[0] })), ...PRON.slice(0, 5).map(([d, e]) => ({ q: e.split(' / ')[0], sub: 'auf Deutsch', a: [d.replace(/\s*\(.*\)/, ''), d], show: d, de: true, say: e.split(' / ')[0] }))];
  if (id === 'reg') return shuffle(REG).slice(0, 16).map(([inf, de]) => { const p = Math.floor(Math.random() * 6), f = reg(inf)[p]; return { q: `${PR[p]} · ${inf}`, sub: `${PRDE[p]} · ${de}`, a: [f, `${PRSAY[p]} ${f}`], show: f, say: `${PRSAY[p]} ${f}` }; });
  if (id === 'sert') return SERT.flatMap(([n, de, fs]) => fs.map((f, p) => ({ q: `${PR[p]} · ser`, sub: `${n}: ${de}`, a: [f, `${PRSAY[p]} ${f}`], show: f, say: `${PRSAY[p]} ${f}` })));
  if (id === 'poss') return OWN.flatMap((o, oi) => shuffle(NOUNS).slice(0, 3).map(n => { const x = poss(oi, n); return { q: x.de, sub: `(${o[0]}) ___ ${n[0]}`, a: [x.full, x.es], show: x.full, say: x.full }; }));
  if (id === 'gus') return GUS.flatMap(([pr, de, who]) => shuffle(THINGS).slice(0, 2).map(([es, d, pl]) => { const v = `${pr} ${pl ? 'gustan' : 'gusta'}`; return { q: `${de} ${d}`, sub: `(${who}) ___ ${es}`, a: [`${v} ${es}`, v], show: `${v} ${es}`, say: `${v} ${es}` }; }));
  if (id === 'mix') return TOPICS.flatMap(t => shuffle(items(t.id)).slice(0, 3));
  return [];
}

/* ---------- Fortschritt (nur auf diesem Gerät) ---------- */
const KEY = 'palabra.gram';
const prog = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
function saveProg(id, pct) { const p = prog(); const o = p[id] || { best: 0, n: 0 }; o.best = Math.max(o.best, pct); o.last = pct; o.n++; p[id] = o; try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { } }

/* ---------- Antworten prüfen ---------- */
const clean = s => String(s || '').toLowerCase().replace(/[¿?¡!.,;:"„“”]/g, ' ').replace(/\s+/g, ' ').trim();
const plain = s => clean(s).normalize('NFD').replace(/[̀-ͯ]/g, '');
function check(input, it) {
  const a = clean(input); if (!a) return { ok: false };
  if (it.a.some(x => clean(x) === a)) return { ok: true };
  if (it.a.some(x => plain(x) === plain(input))) return S.prefs.strict ? { ok: false, note: 'Fast. Es fehlt nur ein Akzent.' } : { ok: true, note: 'Achte auf den Akzent: ' + it.show };
  return { ok: false };
}

/* ---------- Ansicht ---------- */
const sayBtn = (t, cls = '') => canSay() && t ? `<button class="say sm ${cls}" data-say="${esc(t)}" data-lang="es" aria-label="Anhören">${ic('speaker')}</button>` : '';
export function vGram(v, ctx) {
  let topic = null;
  ctx.cleanup(() => { stopSay(); document.body.classList.remove('focus'); });

  function lobby() {
    document.body.classList.remove('focus'); mood('calm'); topic = null;
    const p = prog();
    v.innerHTML = `<section class="page-head"><p class="kicker">Aus deiner Lernunterlage, Lektion 1 bis 3</p><h1>Verben &amp; <span class="swash">Grammatik</span></h1>
      <p class="lead">Jedes Thema zum Ansehen und Anhören, zum Ausfüllen der Tabelle und als schnelle Übung.</p></section>
      <button class="btn big block" id="gMix">${ic('bolt')}<span>Alles gemischt üben</span></button>
      <div class="gtopics">${TOPICS.map(t => { const b = (p[t.id] || {}).best; return `<button class="gtopic" data-t="${t.id}" style="--u:${t.col[0]};--u-d:${t.col[1]}"><span class="gt-dot" aria-hidden="true"></span><span class="gt-t"><b>${esc(t.t)}</b><small>${esc(t.s)}</small></span><span class="gt-p">${b == null ? '<em>neu</em>' : `<b class="dot-num">${b}</b><small>%</small>`}</span></button>`; }).join('')}</div>`;
    v.onclick = e => { const t = e.target.closest('[data-t]'); if (t) return open(t.dataset.t); if (e.target.closest('#gMix')) drill('mix'); };
  }

  // Lernansicht eines Themas: Tabelle mit Anhören, darunter die zwei Übungsarten
  function open(id) {
    topic = TOPICS.find(t => t.id === id); document.body.classList.remove('focus'); mood('calm'); stopSay();
    let body = '';
    if (topic.verb) { const vb = IRR[topic.verb]; body = table(`${topic.verb} · ${vb.de}`, vb.forms.map((f, p) => [PR[p], f, vb.deForms[p], (topic.verb === 'llamarse' ? '' : PRSAY[p] + ' ') + f]), vb.note); }
    else if (id === 'pron') body = table('Personalpronomen', PRON.map(([d, e]) => [d, e, '', e.split(' / ')[0]]), 'usted und ustedes sind die höfliche Anrede (Sie). Im Verb zählen sie wie él und ellos.');
    else if (id === 'reg') body = [['cantar', 'singen'], ['comer', 'essen'], ['vivir', 'wohnen, leben']].map(([inf, de]) => table(`${inf} · ${de}`, reg(inf).map((f, p) => [PR[p], f, PRDE[p], PRSAY[p] + ' ' + f]))).join('') + `<p class="g-note">Genauso gehen: ${REG.filter(r => !['cantar', 'comer', 'vivir'].includes(r[0])).map(r => `<b>${r[0]}</b> ${esc(r[1])}`).join(' · ')}</p>`;
    else if (id === 'sert') body = `<div class="g-scroll"><table class="g-big"><thead><tr><th></th>${SERT.map(([n, de]) => `<th>${esc(n)}<small>${esc(de)}</small></th>`).join('')}</tr></thead><tbody>${PR.map((pr, p) => `<tr><th>${pr}</th>${SERT.map(s => `<td>${s[2][p]}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="g-note">Befehl: ¡sé! (tú) · ¡sea! (Ud.) · ¡sed! (vosotros) · ¡sean! (Uds.) · Gerundio: siendo · Partizip: sido</p>`;
    else if (id === 'poss') body = table('Wem gehört es?', OWN.map(([pr, es, de], oi) => [pr, es.endsWith('r') ? `${es}o / ${es}a · ${es}os / ${es}as` : `${es} · ${es}s`, de, es.endsWith('r') ? es + 'o' : es]), '1. Wem es gehört, bestimmt das Wort. 2. Das Ding bestimmt die Endung: mehrere Dinge + s, bei nuestr- und vuestr- auch männlich -o, weiblich -a. su padre kann heißen: sein, ihr oder Ihr Vater.');
    else if (id === 'gus') body = table('gustar · mögen', GUS.map(([pr, de, who]) => [who, `${pr} gusta(n)`, de, `${pr} gusta`]), 'gusta für eine Sache oder ein Verb (me gusta la música, me gusta viajar), gustan für mehrere Sachen (me gustan las flores).');
    const canFill = !!(topic.verb || id === 'reg' || id === 'sert');
    v.innerHTML = `<section class="page-head"><button class="link g-back" id="gBack">${ic('back')}<span>Alle Themen</span></button><h1>${esc(topic.t)}</h1><p class="lead">${esc(topic.s)}</p></section>
      <div class="g-learn">${body}</div>
      <div class="g-acts">${canFill ? `<button class="btn big ghost" id="gFill">${ic('grid')}<span>Tabelle ausfüllen</span></button>` : ''}<button class="btn big" id="gGo">${ic('bolt')}<span>Üben</span></button></div>`;
    v.onclick = e => { if (e.target.closest('#gBack')) lobby(); else if (e.target.closest('#gGo')) drill(id); else if (e.target.closest('#gFill')) fill(id); };
    scrollTo(0, 0);
  }
  function table(title, rows, note = '') {
    return `<div class="card g-table"><div class="g-th"><b>${esc(title)}</b>${canSay() ? `<button class="link" data-all="${esc(rows.map(r => r[3]).filter(Boolean).join('. '))}">${ic('speaker')}<span>Alle anhören</span></button>` : ''}</div>
      <table><tbody>${rows.map(r => `<tr><th>${esc(r[0])}</th><td><b>${esc(r[1])}</b></td><td class="de">${esc(r[2])}</td><td class="sy">${sayBtn(r[3])}</td></tr>`).join('')}</tbody></table>${note ? `<p class="g-note">${esc(note)}</p>` : ''}</div>`;
  }
  v.addEventListener('click', e => { const b = e.target.closest('[data-all]'); if (b) say(b.dataset.all, { lang: 'es', rate: S.prefs.rate * .9 }); });

  // Tabelle selbst ausfüllen
  function fill(id) {
    let rows, title, sub = '';
    if (topic.verb) { const vb = IRR[topic.verb]; title = topic.verb; sub = vb.de; rows = vb.forms; }
    else if (id === 'reg') { const [inf, de] = shuffle(REG)[0]; title = inf; sub = de; rows = reg(inf); }
    else { const [n, de, fs] = shuffle(SERT.slice(1))[0]; title = 'ser · ' + n; sub = de; rows = fs; }
    document.body.classList.add('focus'); mood('focus');
    v.innerHTML = `<div class="g-run"><div class="l-top"><button class="icon-btn" id="gX" aria-label="Zurück">${ic('x')}</button><span class="g-run-t">Tabelle ausfüllen</span></div>
      <div class="g-fill"><h2>${esc(title)}</h2><p class="muted">${esc(sub)}</p>
        ${rows.map((f, p) => `<label class="g-row"><span>${PR[p]}</span><input class="field" data-p="${p}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next"><i class="g-fix" hidden></i></label>`).join('')}
        <div id="gBar"></div></div>
      <div class="l-foot"><button class="btn ghost" id="gOther">${id === 'reg' || id === 'sert' ? 'Andere Tabelle' : 'Leeren'}</button><button class="btn" id="gCheck">Prüfen</button></div></div>`;
    const ins = $$('.g-row input', v); let last = ins[0];
    ins.forEach((inp, i) => { glowField(inp); inp.addEventListener('focus', () => { last = inp; }); inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (ins[i + 1]) ins[i + 1].focus(); else $('#gCheck', v).click(); } }); });
    const bar = charBar('es', ins[0]); if (bar) { $('#gBar', v).appendChild(bar); bar.addEventListener('click', e => { const k = e.target.closest('.key'); if (!k || last === ins[0]) return; e.stopImmediatePropagation(); const s = last.selectionStart ?? last.value.length; last.value = last.value.slice(0, s) + k.textContent + last.value.slice(last.selectionEnd ?? s); last.focus(); last.setSelectionRange(s + 1, s + 1); }, true); }
    if (matchMedia('(hover:hover)').matches) ins[0].focus();
    let checked = false;
    $('#gCheck', v).onclick = () => {
      if (checked) return open(id);
      let right = 0;
      ins.forEach((inp, p) => { const r = check(inp.value, { a: [rows[p], `${PRSAY[p]} ${rows[p]}`], show: rows[p] }), fx2 = inp.parentElement.querySelector('.g-fix'); inp.parentElement.classList.toggle('good', r.ok); inp.parentElement.classList.toggle('bad', !r.ok); fx2.hidden = r.ok && !r.note; fx2.textContent = r.ok ? r.note || '' : rows[p]; if (r.ok) right++; });
      const pct = Math.round(right / rows.length * 100); saveProg(topic.id, pct); addXp(right); ctx.updHeader(true); markDone('gram'); flush();
      if (pct === 100) { sfx.win(); confetti(70); fx.mascot.react('happy'); } else { sfx.bad(); shake($('.g-fill', v)); }
      checked = true; $('#gCheck', v).textContent = pct === 100 ? 'Super! Weiter' : `${right} von ${rows.length} richtig · Weiter`;
    };
    $('#gOther', v).onclick = () => { if (id === 'reg' || id === 'sert') fill(id); else { ins.forEach(i => { i.value = ''; i.parentElement.classList.remove('good', 'bad'); i.parentElement.querySelector('.g-fix').hidden = true; }); checked = false; $('#gCheck', v).textContent = 'Prüfen'; ins[0].focus(); } };
    $('#gX', v).onclick = () => open(id);
  }

  // Schnell-Übung: eine Form nach der anderen tippen. Falsches kommt am Ende nochmal.
  function drill(id) {
    const pool = shuffle(items(id)), list = pool.slice(0, id === 'mix' ? 20 : 12); let i = 0, right = 0, first = 0, phase = 'ask', tries = 0;
    const back = () => id === 'mix' ? lobby() : open(id);
    document.body.classList.add('focus'); mood('focus');
    v.innerHTML = `<div class="g-run"><div class="l-top"><button class="icon-btn" id="gX" aria-label="Übung beenden">${ic('x')}</button><div class="bar"><i></i></div><span class="l-xp">${ic('bolt')}<b id="gxp">0</b></span></div>
      <div class="g-drill" id="gd"></div>
      <div class="l-foot"><button class="btn ghost" id="gHint">${ic('bulb')}<span>Tipp</span></button><button class="btn" id="gOk" disabled>Prüfen</button></div></div>`;
    const box = $('#gd', v), ok = $('#gOk', v), hint = $('#gHint', v);
    $('#gX', v).onclick = back;
    function show() {
      phase = 'ask'; tries = 0; const it = list[i]; $('.bar i', v).style.width = (i / list.length * 100) + '%';
      box.innerHTML = `<p class="ex-title">${it.de ? 'Wie heißt das auf Deutsch?' : 'Schreib die richtige Form'}</p><div class="g-q"><b>${esc(it.q)}</b><small>${esc(it.sub)}</small></div>
        <div class="write"><input class="field" id="gIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Deine Antwort"></div><div id="gB"></div><p class="g-res" id="gRes" aria-live="polite"></p>`;
      const inp = $('#gIn', box); glowField(inp); if (!it.de) { const b = charBar('es', inp); if (b) $('#gB', box).appendChild(b); }
      inp.addEventListener('input', () => { ok.disabled = !inp.value.trim(); });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); ok.click(); } });
      ok.disabled = true; ok.textContent = 'Prüfen'; hint.disabled = false; inp.focus({ preventScroll: true });
    }
    ok.onclick = () => {
      const it = list[i], inp = $('#gIn', box), res = $('#gRes', box);
      if (phase === 'done') { i++; if (i >= list.length) return end(); return show(); }
      const r = check(inp.value, it);
      if (r.ok) { if (!tries) { right++; if (!it.again) first++; } addXp(1); $('#gxp', v).textContent = right; bump($('#gxp', v)); sfx.ok(); buzz(12); box.classList.add('g-good'); setTimeout(() => box.classList.remove('g-good'), 500); res.innerHTML = `${ic('check')}<span>${r.note ? esc(r.note) : 'Richtig!'}</span>`; res.className = 'g-res good'; if (it.say) say(it.say, { lang: it.de ? 'de' : 'es', rate: S.prefs.rate }); }
      else { tries++; sfx.bad(); buzz([30, 40, 30]); shake(box); res.innerHTML = `<span>Richtig ist: <b>${esc(it.show)}</b>${r.note ? ' · ' + esc(r.note) : ''}</span>${it.say && !it.de ? sayBtn(it.say) : ''}`; res.className = 'g-res bad'; if (!it.again) list.push({ ...it, again: true }); }
      phase = 'done'; inp.disabled = true; ok.disabled = false; ok.textContent = 'Weiter'; hint.disabled = true; ok.focus({ preventScroll: true });
      ctx.updHeader(true);
    };
    hint.onclick = () => { const it = list[i], s = it.show, n = Math.max(1, Math.ceil(s.length / 3)); const res = $('#gRes', box); res.className = 'g-res'; res.textContent = 'Beginnt mit: ' + s.slice(0, n) + '…'; tries++; };
    function end() {
      const total = list.filter(x => !x.again).length, pct = Math.round(first / total * 100);
      if (id !== 'mix') saveProg(id, pct); else saveProg('mix', pct); markDone('gram'); flush();
      document.body.classList.remove('focus'); mood('good');
      v.innerHTML = `<div class="end"><div class="stage" data-mascot="duo"></div><h1>${pct >= 90 ? 'Sitzt <span class="swash">perfekt!</span>' : pct >= 60 ? 'Gut <span class="swash">gemacht!</span>' : 'Weiter <span class="swash">üben!</span>'}</h1>
        <p class="lead">${first} von ${total} beim ersten Versuch richtig. Was falsch war, hast du am Ende nochmal geübt.</p>
        <div class="end-btns"><button class="btn big" id="gAgain">${ic('repeat')}<span>Nochmal</span></button><button class="btn big ghost" id="gBack2">${id === 'mix' ? 'Zu den Themen' : 'Zur Tabelle'}</button></div></div>`;
      fx.mascot.mount($('[data-mascot]', v)); if (pct >= 60) { confetti(90); sfx.win(); fx.mascot.react('happy'); }
      $('#gAgain', v).onclick = () => drill(id); $('#gBack2', v).onclick = back;
    }
    show();
  }
  lobby();
}
