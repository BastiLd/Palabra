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
  { id: 'aus', t: 'Ausnahmen', s: 'tengo, quiero, puedo, voy …', col: ['#ff7a59', '#c24a2c'] },
  { id: 'sert', t: 'ser in allen Zeiten', s: 'fui, era, seré, sería, sea', col: ['#ff6fcf', '#b83c93'] },
  { id: 'poss', t: 'mi, tu, su, nuestro …', s: 'Possessivbegleiter', col: ['#ffd54d', '#c9a019'] },
  { id: 'gus', t: 'me gusta / me gustan', s: 'ich mag, du magst …', col: ['#9ad14b', '#5f9a1d'] },
];

// Aufgaben eines Themas: { q, sub, a: [richtige Antworten], show, say }
function items(id) {
  const T = TOPICS.find(t => t.id === id);
  if (T && T.verb) { const v = IRR[T.verb]; return v.forms.map((f, p) => ({ q: `${PR[p]} · ${T.verb}`, sub: v.deForms[p], a: [f, `${PRSAY[p]} ${f}`], show: f, why: whyOf(T.verb, v.forms, p), say: (T.verb === 'llamarse' ? '' : PRSAY[p] + ' ') + f })); }
  if (id === 'pron') return [...PRON.map(([d, e]) => ({ q: d, sub: 'auf Spanisch', a: e.split(' / '), show: e, say: e.split(' / ')[0] })), ...PRON.slice(0, 5).map(([d, e]) => ({ q: e.split(' / ')[0], sub: 'auf Deutsch', a: [d.replace(/\s*\(.*\)/, ''), d], show: d, de: true, say: e.split(' / ')[0] }))];
  if (id === 'reg') return shuffle(REG).slice(0, 16).map(([inf, de]) => { const p = Math.floor(Math.random() * 6), f = reg(inf)[p]; return { q: `${PR[p]} · ${inf}`, sub: `${PRDE[p]} · ${de}`, a: [f, `${PRSAY[p]} ${f}`], show: f, why: `Regelmäßig: Stamm ${inf.slice(0, -2)}- plus Endung -${END[inf.slice(-2)][p]}.`, say: `${PRSAY[p]} ${f}` }; });
  if (id === 'aus') return shuffle(AUS).slice(0, 16).map(([inf, de, forms, g, extra]) => { const x = exc(inf, forms), ps = [0, 1, 2, 3, 4, 5].filter(p => x[p]), p = Math.random() < .75 && ps.length ? shuffle(ps)[0] : Math.floor(Math.random() * 6); return { q: `${PR[p]} · ${inf}`, sub: `${PRDE[p]} · ${de}`, a: [forms[p], `${PRSAY[p]} ${forms[p]}`], show: forms[p], why: whyOf(inf, forms, p, extra) || AUS_G[g].r, say: `${PRSAY[p]} ${forms[p]}` }; });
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
  const acc = [...it.a, it.show].filter(Boolean);
  if (acc.some(x => clean(x) === a)) return { ok: true };
  // Wer beide Formen tippt, so wie sie in der Tabelle stehen („nosotros / nosotras“), hat auch recht
  const parts = String(input).split(/\s*[\/,]\s*|\s+(?:o|y|oder|und)\s+/).filter(x => x.trim());
  if (parts.length > 1 && parts.every(p => it.a.some(x => clean(x) === clean(p)))) return { ok: true };
  if (acc.some(x => plain(x) === plain(input)) || (parts.length > 1 && parts.every(p => it.a.some(x => plain(x) === plain(p))))) return S.prefs.strict ? { ok: false, note: 'Fast. Es fehlt nur ein Akzent.' } : { ok: true, note: 'Achte auf den Akzent: ' + it.show };
  return { ok: false };
}

/* ---------- Ausnahmen: unregelmäßige Verben im Präsens ---------- */
const AUS_G = {
  go: { t: 'Nur „yo“ ist anders', r: 'Bei diesen Verben ist nur die yo-Form unregelmäßig (oft auf -go oder -oy). Alle anderen Formen gehen ganz normal.' },
  ie: { t: 'Stiefel-Verben: e wird ie', r: 'Im Stamm wird aus e ein ie. Aber nicht bei nosotros und vosotros. In der Tabelle sieht das aus wie ein Stiefel.' },
  ue: { t: 'Stiefel-Verben: o wird ue', r: 'Im Stamm wird aus o ein ue (bei jugar aus u ein ue). Wieder nicht bei nosotros und vosotros.' },
  i: { t: 'Stiefel-Verben: e wird i', r: 'Im Stamm wird aus e ein i. Nicht bei nosotros und vosotros.' },
  ganz: { t: 'Komplett unregelmäßig', r: 'Diese Verben halten sich an fast keine Regel. Die musst du auswendig lernen.' },
};
const AUS = [
  ['hacer', 'machen', ['hago', 'haces', 'hace', 'hacemos', 'hacéis', 'hacen'], 'go'],
  ['poner', 'legen, stellen', ['pongo', 'pones', 'pone', 'ponemos', 'ponéis', 'ponen'], 'go'],
  ['salir', 'ausgehen', ['salgo', 'sales', 'sale', 'salimos', 'salís', 'salen'], 'go'],
  ['dar', 'geben', ['doy', 'das', 'da', 'damos', 'dais', 'dan'], 'go'],
  ['ver', 'sehen', ['veo', 'ves', 've', 'vemos', 'veis', 'ven'], 'go'],
  ['querer', 'wollen, lieben', ['quiero', 'quieres', 'quiere', 'queremos', 'queréis', 'quieren'], 'ie'],
  ['entender', 'verstehen', ['entiendo', 'entiendes', 'entiende', 'entendemos', 'entendéis', 'entienden'], 'ie'],
  ['pensar', 'denken', ['pienso', 'piensas', 'piensa', 'pensamos', 'pensáis', 'piensan'], 'ie'],
  ['empezar', 'anfangen', ['empiezo', 'empiezas', 'empieza', 'empezamos', 'empezáis', 'empiezan'], 'ie'],
  ['tener', 'haben', ['tengo', 'tienes', 'tiene', 'tenemos', 'tenéis', 'tienen'], 'ie', 'Doppelte Ausnahme: yo tengo (-go) und e wird ie.'],
  ['venir', 'kommen', ['vengo', 'vienes', 'viene', 'venimos', 'venís', 'vienen'], 'ie', 'Doppelte Ausnahme: yo vengo (-go) und e wird ie.'],
  ['poder', 'können', ['puedo', 'puedes', 'puede', 'podemos', 'podéis', 'pueden'], 'ue'],
  ['dormir', 'schlafen', ['duermo', 'duermes', 'duerme', 'dormimos', 'dormís', 'duermen'], 'ue'],
  ['volver', 'zurückkommen', ['vuelvo', 'vuelves', 'vuelve', 'volvemos', 'volvéis', 'vuelven'], 'ue'],
  ['encontrar', 'finden', ['encuentro', 'encuentras', 'encuentra', 'encontramos', 'encontráis', 'encuentran'], 'ue'],
  ['jugar', 'spielen', ['juego', 'juegas', 'juega', 'jugamos', 'jugáis', 'juegan'], 'ue', 'jugar ist besonders: u wird ue.'],
  ['pedir', 'bitten, bestellen', ['pido', 'pides', 'pide', 'pedimos', 'pedís', 'piden'], 'i'],
  ['repetir', 'wiederholen', ['repito', 'repites', 'repite', 'repetimos', 'repetís', 'repiten'], 'i'],
  ['corregir', 'korrigieren', ['corrijo', 'corriges', 'corrige', 'corregimos', 'corregís', 'corrigen'], 'i', 'Dazu bei yo: g wird j (corrijo), damit es gleich klingt.'],
  ['ser', 'sein', ['soy', 'eres', 'es', 'somos', 'sois', 'son'], 'ganz'],
  ['ir', 'gehen, fahren', ['voy', 'vas', 'va', 'vamos', 'vais', 'van'], 'ganz'],
  ['oír', 'hören', ['oigo', 'oyes', 'oye', 'oímos', 'oís', 'oyen'], 'ganz'],
  ['decir', 'sagen', ['digo', 'dices', 'dice', 'decimos', 'decís', 'dicen'], 'ganz'],
];
const noAcc = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// Was wäre die regelmäßige Form? Daran sieht man, wo die Ausnahme steckt.
const regGuess = inf => { const b = inf.replace(/se$/, ''), e = noAcc(b.slice(-2)); return END[e] ? END[e].map(x => b.slice(0, -2) + x) : null; };
const FULL = new Set(['ser', 'ir']);
function exc(inf, forms) {
  if (inf === 'llamarse') return forms.map(() => null);
  const r = regGuess(inf); if (!r) return forms.map(() => null);
  return forms.map((f, p) => f === r[p] ? null : FULL.has(inf) ? { full: true } : noAcc(f) === noAcc(r[p]) ? { acc: true } : { reg: r[p] });
}
function whyOf(inf, forms, p, extra = '') {
  const x = exc(inf, forms)[p]; if (!x) return extra || '';
  if (x.full) return `${inf} ist komplett unregelmäßig: ${forms[p]} musst du auswendig können.`;
  if (x.acc) return `Achte auf den Akzent: ${forms[p]}.`;
  return `Ausnahme: ${PRSAY[p]} ${forms[p]}, nicht ${x.reg}.${extra ? ' ' + extra : ''}`;
}
// Tabelle wie im Heft: links Einzahl, rechts Mehrzahl. Ausnahmen markiert, darunter die regelmäßige Form zum Vergleich.
function grid(inf, forms, de) {
  const x = exc(inf, forms), cell = p => `<div class="t-cell ${x[p] ? 'x' : ''}"><small>${PR[p]}</small><b>${esc(forms[p])}</b>${x[p] && x[p].reg ? `<i>statt ${esc(x[p].reg)}</i>` : x[p] && x[p].acc ? '<i>Akzent!</i>' : ''}</div>`;
  return `<div class="t-grid-wrap"><div class="t-grid-h"><b>${esc(inf)}</b><span>${esc(de || '')}</span>${canSay() ? `<button class="link" data-all="${esc(forms.map((f, p) => (inf === 'llamarse' ? '' : PRSAY[p] + ' ') + f).join('. '))}">${ic('speaker')}<span>Anhören</span></button>` : ''}</div>
    <div class="t-grid">${[0, 3, 1, 4, 2, 5].map(cell).join('')}</div>${x.some(Boolean) ? '<p class="t-leg"><span class="t-sw"></span>Markiert = Ausnahme</p>' : '<p class="t-leg">Alles regelmäßig</p>'}</div>`;
}

/* ---------- Erst lernen: Schritte pro Thema ---------- */
// Schritte: info (Erklärung), pick (antippen), type (schreiben, mit oder ohne Hilfe)
function pickOpts(right, pool) { const o = [right], cand = shuffle([...new Set(pool)].filter(x => x && x !== right)); for (const c of cand) { if (o.length >= 4) break; o.push(c); } return shuffle(o); }
function verbSteps(inf, de, forms, note, extra = '') {
  const x = exc(inf, forms), regs = regGuess(inf) || [], st = [], sayF = p => (inf === 'llamarse' ? '' : PRSAY[p] + ' ') + forms[p];
  st.push({ k: 'info', title: `${inf} · ${de}`, html: `${grid(inf, forms, de)}${note ? `<p class="t-txt">${esc(note)}</p>` : ''}${x.some(v => v && v.reg) ? '<p class="t-txt">Schau dir die markierten Formen genau an. Genau da machen die meisten Fehler.</p>' : ''}` });
  [[0, 1, 2], [3, 4, 5]].forEach((ch, ci) => {
    st.push({ k: 'info', title: ci ? 'Jetzt die Mehrzahl' : 'Zuerst die Einzahl', html: `<div class="t-mini">${ch.map(p => `<div class="t-cell ${x[p] ? 'x' : ''}"><small>${PR[p]}</small><b>${esc(forms[p])}</b><span>${esc(PRDE[p])}</span></div>`).join('')}</div>${ch.some(p => x[p] && x[p].reg) ? `<p class="t-txt">${ch.filter(p => x[p] && x[p].reg).map(p => `<b>${esc(forms[p])}</b> statt ${esc(x[p].reg)}`).join(', ')}.</p>` : ''}`, say: ch.map(sayF).join('. ') });
    shuffle(ch).forEach(p => st.push({ k: 'pick', q: `${PR[p]} · ${inf}`, sub: PRDE[p], a: forms[p], opts: pickOpts(forms[p], [regs[p], ...forms]), why: whyOf(inf, forms, p, extra), say: sayF(p) }));
  });
  shuffle([0, 1, 2, 3, 4, 5]).forEach(p => st.push({ k: 'type', q: `${PR[p]} · ${inf}`, sub: PRDE[p], a: [forms[p], `${PRSAY[p]} ${forms[p]}`], show: forms[p], hint: true, why: whyOf(inf, forms, p, extra), say: sayF(p) }));
  shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3).forEach(p => st.push({ k: 'type', q: `${PR[p]} · ${inf}`, sub: PRDE[p], a: [forms[p], `${PRSAY[p]} ${forms[p]}`], show: forms[p], why: whyOf(inf, forms, p, extra), say: sayF(p) }));
  return st;
}
function regSteps() {
  const st = [], E = ['o', 'as', 'a', 'amos', 'áis', 'an'];
  st.push({ k: 'info', title: 'Stamm + Endung', html: `<p class="t-txt">Ein regelmäßiges Verb besteht aus zwei Teilen. Der <b>Stamm</b> bleibt immer gleich, die <b>Endung</b> zeigt, wer etwas macht.</p><div class="t-split"><span class="st">habl</span><span class="en">ar</span></div><p class="t-txt">hablar: Stamm <b>habl-</b>, Endung <b>-ar</b>. Zum Konjugieren nimmst du -ar weg und hängst die neue Endung an.</p>` });
  shuffle([['trabajar', 'trabaj'], ['comer', 'com'], ['vivir', 'viv'], ['escuchar', 'escuch']]).slice(0, 3).forEach(([inf, s]) => st.push({ k: 'pick', q: inf, sub: 'Was ist der Stamm?', a: s + '-', opts: pickOpts(s + '-', [inf.slice(0, -1) + '-', inf.slice(0, -3) + '-', inf + '-', s.slice(0, -1) + '-']), why: `Endung (-${inf.slice(-2)}) weg, übrig bleibt ${s}-.` }));
  const grp = (t, inf, de, txt) => { st.push({ k: 'info', title: t, html: `${grid(inf, reg(inf), de)}<p class="t-txt">${txt}</p><div class="t-ends">${END[inf.slice(-2)].map((e, p) => `<span><small>${PR[p]}</small><b>-${e}</b></span>`).join('')}</div>`, say: reg(inf).map((f, p) => PRSAY[p] + ' ' + f).join('. ') }); };
  const endPick = (inf, de, ps) => ps.forEach(p => { const en = END[inf.slice(-2)], s = inf.slice(0, -2); st.push({ k: 'pick', q: `${PR[p]} · ${inf}`, sub: `${PRDE[p]} · ${de}`, a: s + en[p], opts: pickOpts(s + en[p], en.map(e => s + e)), why: `${PR[p]}: Endung -${en[p]}.`, say: `${PRSAY[p]} ${s + en[p]}` }); });
  grp('Verben auf -ar', 'hablar', 'sprechen', 'Das sind die Endungen für alle regelmäßigen Verben auf -ar. Am besten laut mitsprechen: o, as, a, amos, áis, an.');
  endPick('trabajar', 'arbeiten', shuffle([0, 1, 2, 3, 4, 5]).slice(0, 4));
  grp('Verben auf -er', 'comer', 'essen', 'Fast wie bei -ar, nur steht überall e statt a: o, es, e, emos, éis, en.');
  endPick('aprender', 'lernen', shuffle([0, 1, 2, 3, 4, 5]).slice(0, 4));
  grp('Verben auf -ir', 'vivir', 'wohnen, leben', 'Genau wie -er. Nur nosotros (<b>-imos</b>) und vosotros (<b>-ís</b>) sind anders.');
  endPick('escribir', 'schreiben', [3, 4, ...shuffle([0, 1, 2, 5]).slice(0, 2)]);
  st.push({ k: 'pick', q: 'nosotros · vivir', sub: 'Achtung bei -ir!', a: 'vivimos', opts: ['vivimos', 'vivemos', 'vivamos', 'viven'], why: '-ir: nosotros -imos (vivimos), nicht -emos.', say: 'nosotros vivimos' });
  shuffle(REG).slice(0, 6).forEach(([inf, de]) => { const p = Math.floor(Math.random() * 6), f = reg(inf)[p]; st.push({ k: 'type', q: `${PR[p]} · ${inf}`, sub: `${PRDE[p]} · ${de}`, a: [f, `${PRSAY[p]} ${f}`], show: f, hint: true, why: `Stamm ${inf.slice(0, -2)}- plus Endung -${END[inf.slice(-2)][p]}.`, say: `${PRSAY[p]} ${f}` }); });
  st.push({ k: 'info', title: 'Achtung: nicht alle sind regelmäßig', html: '<p class="t-txt">Viele wichtige Verben halten sich nicht an diese Regel, zum Beispiel tener (tengo), poder (puedo) oder hacer (hago). Die lernst du im Thema <b>Ausnahmen</b>.</p>' });
  shuffle(REG).slice(0, 4).forEach(([inf, de]) => { const p = Math.floor(Math.random() * 6), f = reg(inf)[p]; st.push({ k: 'type', q: `${PR[p]} · ${inf}`, sub: `${PRDE[p]} · ${de}`, a: [f, `${PRSAY[p]} ${f}`], show: f, why: `Stamm ${inf.slice(0, -2)}- plus Endung -${END[inf.slice(-2)][p]}.`, say: `${PRSAY[p]} ${f}` }); });
  return st;
}
function ausSteps() {
  const st = [];
  st.push({ k: 'info', title: 'Ausnahmen', html: '<p class="t-txt">Manche Verben ändern beim Konjugieren ihren Stamm. Es gibt aber Muster. Wir gehen sie der Reihe nach durch: erst nur yo, dann die Stiefel-Verben, am Schluss die ganz unregelmäßigen.</p>' });
  Object.entries(AUS_G).forEach(([g, G]) => {
    const vs = AUS.filter(a => a[3] === g), ex = vs[0];
    st.push({ k: 'info', title: G.t, html: `<p class="t-txt">${esc(G.r)}</p>${grid(ex[0], ex[2], ex[1])}<p class="t-txt">Genauso: ${vs.slice(1).map(a => `<b>${esc(a[0])}</b> (${esc(a[2][0])}, ${esc(a[2][3])})`).join(', ')}</p>`, say: ex[2].map((f, p) => PRSAY[p] + ' ' + f).join('. ') });
    shuffle(vs).slice(0, 3).forEach(([inf, de, forms, , extra]) => {
      const x = exc(inf, forms), ps = [0, 1, 2, 3, 4, 5].filter(p => x[p]), p = shuffle(ps.length ? ps : [0])[0], r = regGuess(inf) || [];
      st.push({ k: 'pick', q: `${PR[p]} · ${inf}`, sub: `${PRDE[p]} · ${de}`, a: forms[p], opts: pickOpts(forms[p], [r[p], ...forms, r[p] && r[p] + 's']), why: whyOf(inf, forms, p, extra) || G.r, say: `${PRSAY[p]} ${forms[p]}` });
    });
    if (g !== 'go') { const [inf, de, forms] = shuffle(vs)[0]; st.push({ k: 'pick', q: `nosotros · ${inf}`, sub: `wir · ${de}`, a: forms[3], opts: pickOpts(forms[3], [forms[0].replace(/o$/, 'amos'), forms[1].replace(/s$/, 'mos'), forms[5], forms[0]]), why: g === 'ganz' ? `${inf}: ${forms[3]}.` : `nosotros gehört nicht zum Stiefel: ${forms[3]} bleibt regelmäßig.`, say: `nosotros ${forms[3]}` }); }
  });
  shuffle(AUS).slice(0, 8).forEach(([inf, de, forms, g, extra]) => { const x = exc(inf, forms), ps = [0, 1, 2, 3, 4, 5].filter(p => x[p]), p = shuffle(ps.length ? ps : [0])[0]; st.push({ k: 'type', q: `${PR[p]} · ${inf}`, sub: `${PRDE[p]} · ${de}`, a: [forms[p], `${PRSAY[p]} ${forms[p]}`], show: forms[p], hint: true, why: whyOf(inf, forms, p, extra) || AUS_G[g].r, say: `${PRSAY[p]} ${forms[p]}` }); });
  shuffle(AUS).slice(0, 5).forEach(([inf, de, forms, g, extra]) => { const p = Math.floor(Math.random() * 6); st.push({ k: 'type', q: `${PR[p]} · ${inf}`, sub: `${PRDE[p]} · ${de}`, a: [forms[p], `${PRSAY[p]} ${forms[p]}`], show: forms[p], why: whyOf(inf, forms, p, extra) || AUS_G[g].r, say: `${PRSAY[p]} ${forms[p]}` }); });
  return st;
}
function sertSteps() {
  const st = [{ k: 'info', title: 'ser in allen Zeiten', html: '<p class="t-txt">ser ist in jeder Zeit unregelmäßig. Wir lernen eine Zeit nach der anderen und üben sie gleich.</p>' }];
  SERT.forEach(([n, de, fs]) => {
    st.push({ k: 'info', title: `${n} · ${de}`, html: `<div class="t-grid">${[0, 3, 1, 4, 2, 5].map(p => `<div class="t-cell"><small>${PR[p]}</small><b>${esc(fs[p])}</b></div>`).join('')}</div>`, say: fs.map((f, p) => PRSAY[p] + ' ' + f).join('. ') });
    shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3).forEach(p => st.push({ k: 'pick', q: `${PR[p]} · ser`, sub: `${n}: ${de}`, a: fs[p], opts: pickOpts(fs[p], [...fs, ...SERT.map(s => s[2][p])]), why: `${n}: ${PRSAY[p]} ${fs[p]}.`, say: `${PRSAY[p]} ${fs[p]}` }));
  });
  shuffle(SERT.flatMap(([n, de, fs]) => fs.map((f, p) => ({ n, de, f, p })))).slice(0, 8).forEach(({ n, de, f, p }, i) => st.push({ k: 'type', q: `${PR[p]} · ser`, sub: `${n}: ${de}`, a: [f, `${PRSAY[p]} ${f}`], show: f, hint: i < 4, why: `${n}: ${PRSAY[p]} ${f}.`, say: `${PRSAY[p]} ${f}` }));
  return st;
}
export function teachSteps(id, bodyHtml = '') {
  const T = TOPICS.find(t => t.id === id); if (!T) return [];
  if (T.verb) { const v = IRR[T.verb]; return verbSteps(T.verb, v.de, v.forms, v.note); }
  if (id === 'reg') return regSteps();
  if (id === 'aus') return ausSteps();
  if (id === 'sert') return sertSteps();
  // Pronomen, mi/tu/su, gustar: erst die Tabelle, dann antippen, dann mit Hilfe schreiben
  const its = shuffle(items(id));
  return [{ k: 'info', title: T.t, html: bodyHtml }, ...its.slice(0, 6).map(x => ({ k: 'pick', q: x.q, sub: x.sub, a: x.show, opts: pickOpts(x.show, its.filter(y => !!y.de === !!x.de).map(y => y.show)), say: x.de ? '' : x.say })), ...its.slice(6, 11).map((x, i) => ({ ...x, k: 'type', hint: i < 3, say: x.de ? '' : x.say }))];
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
      <p class="lead">Tippe ein Thema an und starte mit „Erst lernen“: Ladora erklärt dir Schritt für Schritt, mit allen Ausnahmen. Danach erst die Abfrage.</p></section>
      <button class="btn big block" id="gMix">${ic('bolt')}<span>Alles gemischt üben</span></button>
      <div class="gtopics">${TOPICS.map(t => { const b = (p[t.id] || {}).best; return `<button class="gtopic" data-t="${t.id}" style="--u:${t.col[0]};--u-d:${t.col[1]}"><span class="gt-dot" aria-hidden="true"></span><span class="gt-t"><b>${esc(t.t)}</b><small>${esc(t.s)}</small></span><span class="gt-p">${b == null ? `<em>${(p[t.id] || {}).learned ? 'gelernt' : 'erst lernen'}</em>` : `<b class="dot-num">${b}</b><small>%</small>`}</span></button>`; }).join('')}</div>`;
    v.onclick = e => { const t = e.target.closest('[data-t]'); if (t) return open(t.dataset.t); if (e.target.closest('#gMix')) drill('mix'); };
  }

  // Lernansicht eines Themas: Tabelle mit Anhören, darunter die zwei Übungsarten
  function open(id) {
    topic = TOPICS.find(t => t.id === id); document.body.classList.remove('focus'); mood('calm'); stopSay();
    let body = '';
    if (topic.verb) { const vb = IRR[topic.verb]; body = `<div class="card t-card">${grid(topic.verb, vb.forms, vb.de)}<p class="g-note">${esc(vb.note)}</p></div>`; }
    else if (id === 'aus') body = Object.entries(AUS_G).map(([g, G]) => `<div class="card t-card"><h3 class="t-h">${esc(G.t)}</h3><p class="g-note">${esc(G.r)}</p>${AUS.filter(a => a[3] === g).map(a => grid(a[0], a[2], a[1]) + (a[4] ? `<p class="g-note">${esc(a[4])}</p>` : '')).join('')}</div>`).join('');
    if (false) { const vb = IRR[topic.verb]; body = table(`${topic.verb} · ${vb.de}`, vb.forms.map((f, p) => [PR[p], f, vb.deForms[p], (topic.verb === 'llamarse' ? '' : PRSAY[p] + ' ') + f]), vb.note); }
    if (id === 'pron') body = table('Personalpronomen', PRON.map(([d, e]) => [d, e, '', e.split(' / ')[0]]), 'usted und ustedes sind die höfliche Anrede (Sie). Im Verb zählen sie wie él und ellos.');
    else if (id === 'reg') body = [['cantar', 'singen'], ['comer', 'essen'], ['vivir', 'wohnen, leben']].map(([inf, de]) => table(`${inf} · ${de}`, reg(inf).map((f, p) => [PR[p], f, PRDE[p], PRSAY[p] + ' ' + f]))).join('') + `<p class="g-note">Genauso gehen: ${REG.filter(r => !['cantar', 'comer', 'vivir'].includes(r[0])).map(r => `<b>${r[0]}</b> ${esc(r[1])}`).join(' · ')}</p>`;
    else if (id === 'sert') body = `<div class="g-scroll"><table class="g-big"><thead><tr><th></th>${SERT.map(([n, de]) => `<th>${esc(n)}<small>${esc(de)}</small></th>`).join('')}</tr></thead><tbody>${PR.map((pr, p) => `<tr><th>${pr}</th>${SERT.map(s => `<td>${s[2][p]}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="g-note">Befehl: ¡sé! (tú) · ¡sea! (Ud.) · ¡sed! (vosotros) · ¡sean! (Uds.) · Gerundio: siendo · Partizip: sido</p>`;
    else if (id === 'poss') body = table('Wem gehört es?', OWN.map(([pr, es, de], oi) => [pr, es.endsWith('r') ? `${es}o / ${es}a · ${es}os / ${es}as` : `${es} · ${es}s`, de, es.endsWith('r') ? es + 'o' : es]), '1. Wem es gehört, bestimmt das Wort. 2. Das Ding bestimmt die Endung: mehrere Dinge + s, bei nuestr- und vuestr- auch männlich -o, weiblich -a. su padre kann heißen: sein, ihr oder Ihr Vater.');
    else if (id === 'gus') body = table('gustar · mögen', GUS.map(([pr, de, who]) => [who, `${pr} gusta(n)`, de, `${pr} gusta`]), 'gusta für eine Sache oder ein Verb (me gusta la música, me gusta viajar), gustan für mehrere Sachen (me gustan las flores).');
    const canFill = !!(topic.verb || id === 'reg' || id === 'sert' || id === 'aus'), learned = (prog()[id] || {}).learned;
    v.innerHTML = `<section class="page-head"><button class="link g-back" id="gBack">${ic('back')}<span>Alle Themen</span></button><h1>${esc(topic.t)}</h1><p class="lead">${esc(topic.s)}</p></section>
      <button class="btn big block t-start ${learned ? 'ghost' : ''}" id="gTeach">${ic('book')}<span>${learned ? 'Nochmal Schritt für Schritt lernen' : 'Erst lernen: Schritt für Schritt'}</span></button>
      <div class="g-learn">${body}</div>
      <div class="g-acts">${canFill ? `<button class="btn big ghost" id="gFill">${ic('grid')}<span>Tabelle ausfüllen</span></button>` : ''}<button class="btn big ${learned ? '' : 'ghost'}" id="gGo">${ic('bolt')}<span>Üben${learned ? '' : ' (Abfrage)'}</span></button></div>`;
    v.onclick = e => { if (e.target.closest('#gBack')) lobby(); else if (e.target.closest('#gTeach')) teach(id); else if (e.target.closest('#gGo')) drill(id); else if (e.target.closest('#gFill')) fill(id); };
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
    else if (id === 'aus') { const a = shuffle(AUS)[0]; title = a[0]; sub = `${a[1]} · ${AUS_G[a[3]].t}`; rows = a[2]; }
    else { const [n, de, fs] = shuffle(SERT.slice(1))[0]; title = 'ser · ' + n; sub = de; rows = fs; }
    document.body.classList.add('focus'); mood('focus');
    v.innerHTML = `<div class="g-run"><div class="l-top"><button class="icon-btn" id="gX" aria-label="Zurück">${ic('x')}</button><span class="g-run-t">Tabelle ausfüllen</span></div>
      <div class="g-fill"><h2>${esc(title)}</h2><p class="muted">${esc(sub)}</p>
        ${rows.map((f, p) => `<label class="g-row"><span>${PR[p]}</span><input class="field" data-p="${p}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next"><i class="g-fix" hidden></i></label>`).join('')}
        <div id="gBar"></div></div>
      <div class="l-foot"><button class="btn ghost" id="gOther">${id === 'reg' || id === 'sert' || id === 'aus' ? 'Andere Tabelle' : 'Leeren'}</button><button class="btn" id="gCheck">Prüfen</button></div></div>`;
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
    $('#gOther', v).onclick = () => { if (id === 'reg' || id === 'sert' || id === 'aus') fill(id); else { ins.forEach(i => { i.value = ''; i.parentElement.classList.remove('good', 'bad'); i.parentElement.querySelector('.g-fix').hidden = true; }); checked = false; $('#gCheck', v).textContent = 'Prüfen'; ins[0].focus(); } };
    $('#gX', v).onclick = () => open(id);
  }

  // Erst lernen: Erklärung, antippen, mit Hilfe schreiben, dann ohne. Falsches kommt am Ende nochmal.
  function teach(id) {
    const T = TOPICS.find(t => t.id === id); topic = T;
    const steps = teachSteps(id, $('.g-learn', v) ? $('.g-learn', v).innerHTML : ''); let i = 0, phase = 'ask', wrong = 0;
    document.body.classList.add('focus'); mood('focus'); stopSay();
    v.innerHTML = `<div class="g-run"><div class="l-top"><button class="icon-btn" id="gX" aria-label="Beenden">${ic('x')}</button><div class="bar"><i></i></div><span class="g-run-t">Lernen</span></div>
      <div class="g-drill t-step" id="gd"></div>
      <div class="l-foot"><button class="btn ghost" id="gHint">${ic('bulb')}<span>Tipp</span></button><button class="btn" id="gOk">Weiter</button></div></div>`;
    const box = $('#gd', v), ok = $('#gOk', v), hint = $('#gHint', v);
    $('#gX', v).onclick = () => open(id);
    const fb = (good, st, note) => { const res = $('#gRes', box); res.className = 'g-res ' + (good ? 'good' : 'bad'); res.innerHTML = good ? `${ic('check')}<span>${esc(note || 'Richtig!')}${st.why && note !== st.why && /Ausnahme|Akzent|Achtung/.test(st.why) ? ' · ' + esc(st.why) : ''}</span>` : `<span>Richtig ist: <b>${esc(st.show || st.a)}</b>${st.why ? '<br>' + esc(st.why) : ''}</span>${st.say ? sayBtn(st.say) : ''}`; };
    const done = (good, st) => {
      if (good) { sfx.ok(); buzz(12); addXp(1); box.classList.add('g-good'); setTimeout(() => box.classList.remove('g-good'), 500); if (st.say) say(st.say, { lang: 'es', rate: S.prefs.rate }); }
      else { sfx.bad(); buzz([30, 40, 30]); shake(box); wrong++; if (!st.again) steps.push({ ...st, again: true, hint: false }); }
      phase = 'done'; ok.disabled = false; ok.textContent = 'Weiter'; hint.disabled = true; ctx.updHeader(true);
    };
    function show() {
      phase = 'ask'; const st = steps[i]; $('.bar i', v).style.width = (i / steps.length * 100) + '%'; hint.disabled = st.k !== 'type'; hint.style.visibility = st.k === 'type' ? '' : 'hidden';
      if (st.k === 'info') {
        box.innerHTML = `<p class="ex-title">${esc(st.title)}</p><div class="t-info">${st.html}</div>${st.say && canSay() ? `<button class="link t-listen" data-all="${esc(st.say)}">${ic('speaker')}<span>Vorlesen</span></button>` : ''}`;
        ok.disabled = false; ok.textContent = i ? 'Verstanden' : 'Los geht’s'; phase = 'done'; return;
      }
      if (st.k === 'pick') {
        box.innerHTML = `<p class="ex-title">${st.again ? 'Nochmal: ' : ''}Welche Form ist richtig?</p><div class="g-q"><b>${esc(st.q)}</b><small>${esc(st.sub || '')}</small></div><div class="opts t-opts">${st.opts.map(o => `<button class="opt" data-o="${esc(o)}"><span>${esc(o)}</span></button>`).join('')}</div><p class="g-res" id="gRes" aria-live="polite"></p>`;
        ok.disabled = true; ok.textContent = 'Weiter';
        box.onclick = e => { const b = e.target.closest('[data-o]'); if (!b || phase !== 'ask') return; const good = b.dataset.o === st.a; $$('.opt', box).forEach(o => { o.disabled = o !== b && o.dataset.o !== st.a; if (o.dataset.o === st.a) o.classList.add('good'); }); if (!good) b.classList.add('wrong'); fb(good, st); done(good, st); };
        return;
      }
      box.onclick = null;
      const n = Math.max(1, Math.min(3, Math.ceil(st.show.length / 3)));
      box.innerHTML = `<p class="ex-title">${st.again ? 'Nochmal: ' : ''}${st.hint ? 'Schreib die Form, der Anfang hilft dir' : 'Jetzt ohne Hilfe'}</p><div class="g-q"><b>${esc(st.q)}</b><small>${esc(st.sub || '')}</small></div>
        <div class="write"><input class="field" id="gIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="${st.hint ? esc(st.show.slice(0, n)) + '…' : 'Deine Antwort'}"></div><div id="gB"></div><p class="g-res" id="gRes" aria-live="polite">${st.hint ? `Beginnt mit <b>${esc(st.show.slice(0, n))}</b>` : ''}</p>`;
      const inp = $('#gIn', box); glowField(inp); if (!st.de) { const b = charBar('es', inp); if (b) $('#gB', box).appendChild(b); }
      inp.addEventListener('input', () => { ok.disabled = !inp.value.trim(); });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); ok.click(); } });
      ok.disabled = true; ok.textContent = 'Prüfen'; inp.focus({ preventScroll: true });
    }
    ok.onclick = () => {
      const st = steps[i];
      if (phase === 'done') { i++; if (i >= steps.length) return end(); return show(); }
      if (st.k === 'type') { const inp = $('#gIn', box), r = check(inp.value, st); inp.disabled = true; fb(r.ok, st, r.note); done(r.ok, st); ok.focus({ preventScroll: true }); }
    };
    hint.onclick = () => { const st = steps[i]; if (st.k !== 'type') return; const res = $('#gRes', box), n = Math.max(2, Math.ceil(st.show.length / 2)); res.className = 'g-res'; res.innerHTML = `Beginnt mit <b>${esc(st.show.slice(0, n))}</b>…${st.why ? '<br>' + esc(st.why) : ''}`; };
    function end() {
      const p = prog(), o = p[id] || { best: 0, n: 0 }; o.learned = true; p[id] = o; try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { }
      markDone('gram'); flush(); document.body.classList.remove('focus'); mood('good');
      v.innerHTML = `<div class="end"><div class="stage" data-mascot="duo"></div><h1>${esc(T.t)} <span class="swash">gelernt!</span></h1>
        <p class="lead">${wrong ? `${wrong} ${wrong === 1 ? 'Fehler hast' : 'Fehler hast'} du am Ende nochmal geübt.` : 'Ohne einen Fehler.'} Jetzt kannst du es in der Übung abfragen lassen.</p>
        <div class="end-btns"><button class="btn big" id="gGo2">${ic('bolt')}<span>Jetzt üben</span></button><button class="btn big ghost" id="gBack2">Zur Tabelle</button></div></div>`;
      fx.mascot.mount($('[data-mascot]', v)); confetti(80); sfx.win(); fx.mascot.react('happy');
      $('#gGo2', v).onclick = () => drill(id); $('#gBack2', v).onclick = () => open(id);
    }
    show();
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
      else { tries++; sfx.bad(); buzz([30, 40, 30]); shake(box); res.innerHTML = `<span>Richtig ist: <b>${esc(it.show)}</b>${r.note ? ' · ' + esc(r.note) : ''}${it.why ? '<br>' + esc(it.why) : ''}</span>${it.say && !it.de ? sayBtn(it.say) : ''}`; res.className = 'g-res bad'; if (!it.again) list.push({ ...it, again: true }); }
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
