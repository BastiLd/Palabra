// Übungen: Karten wischen, Paare, Auswahl, Wortkacheln, Diktat, Tippen, Nachsprechen, Fehler korrigieren.
// Grundsatz: erst zeigen, dann erkennen (Auswahl, Paare, Hören), dann bauen (Kacheln), und nur am Schluss wenige passende Wörter tippen.
// Fehler kosten nichts, sie kommen nur früher wieder. Pro Runde steigt eine Karte höchstens eine Stufe.
import { S, course, decks, deckById, deckKind, cardsOf, P, isNew, dayNo, iso, grade, acceptAlt, dropAlt, dueCards, nodes, doneOf, completeNode, nextLesson, addXp, markDone, hintOf, setHint, flush, xpToday } from './store.js';
import { EPOCHEN } from './musik.js';
import { confirmSheet, $, $$, esc, ic, shuffle, fx, mood, sfx, buzz, toast, confetti, shake, bump, charBar, glowField, quietFocus, reduced } from './ui.js';
import { say, stopSay, whenQuiet, canSay, has, dictate, askJson, aiMsg } from './caps.js';

/* ---------- Text vergleichen ---------- */
export const norm = s => String(s).toLowerCase().replace(/[¿?¡!.,;:"„“”«»()]/g, ' ').replace(/\s+/g, ' ').trim();
export const plain = s => norm(s).normalize('NFD').replace(/[̀-ͯ]/g, '');
const ART = /^(el|la|los|las|un|una|unos|unas|the|a|an|to|der|die|das|ein|eine)\s+/;
const noArt = s => plain(s).replace(ART, '');
function fem(w) { return /[oe]$/.test(w) ? w.slice(0, -1) + 'a' : w + 'a'; }
function genders(s) {                                   // „el/la médico/-a“ wird zu „el médico“ und „la médica“
  const m = s.match(/^(el|un|los)\/(la|una|las)\s+(.+)$/i), body = m ? m[3] : s;
  const g = body.match(/^(.*?)([^\s\/]+)\/-?(a)$/i);
  const masc = g ? g[1] + g[2] : body, fe = g ? g[1] + fem(g[2]) : body;
  if (m) return [m[1] + ' ' + masc, m[2] + ' ' + fe];
  return g ? [masc, fe] : [body];
}
// Alle Schreibweisen, die als richtig gelten
export function variants(term) {
  const base = String(term).replace(/\s*\([^)]*\)/g, '').replace(/\.{2,}|…/g, ' ').replace(/\s+/g, ' ').replace(/\s+([?!.,])/g, '$1').trim();
  const parts = base.split(/\s+\/\s+/); let list = parts;
  const endP = s => /[.?!]$/.test(s);
  if (parts.length > 1 && !endP(parts[0]) && endP(parts[parts.length - 1]) && parts[0].split(' ').length > 1) {   // „¿Cuál es tu / su teléfono?“: nur ein Wort wechselt
    const t1 = parts[0].split(' '), pre = t1.slice(0, -1).join(' '), last = parts[parts.length - 1].split(' '), suf = last.slice(1).join(' ');
    list = [t1[t1.length - 1], ...parts.slice(1, -1), last[0]].map(w => (pre + ' ' + w + ' ' + suf).trim());
  }
  const out = []; list.forEach(p => genders(p).forEach(v => { if (v && !out.includes(v)) out.push(v); }));
  return out.length ? out : [base];
}
export const solution = term => { const v = variants(term); return v.length === 2 && /\/-?a\b|^(el|un)\/(la|una)/i.test(term) ? v.join(' / ') : v[0]; };
export const speakable = term => { const v = variants(term); return (v.length === 2 && /^(el|un)\/(la|una)/i.test(term) ? v.join(', ') : v[0]).replace(/[_]+/g, ' '); };
function lev(a, b) { const m = a.length, n = b.length; if (!m || !n) return m + n; let prev = Array.from({ length: n + 1 }, (_, j) => j); for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; } return prev[n]; }
const strictN = s => String(s).replace(/[¿?¡!.,;:"„“”]/g, ' ').replace(/\s+/g, ' ').trim();
const mathN = s => String(s).toLowerCase().replace(/\s+/g, '').replace(/,/g, '.').replace(/[.!?=]+$/, '');
// Physik: Mal-Zeichen, Bruchstrich, Einheiten ausgeschrieben, Zahl ohne Einheit, kleine Tippfehler
const phN = s => mathN(s).replace(/[·*×]/g, '*').replace(/[:÷]/g, '/').replace(/ohm/g, 'ω').replace(/volt/g, 'v').replace(/ampere/g, 'a').replace(/coulomb/g, 'c').replace(/^(der|die|das|ein|eine)(?=[a-zäöü])/, '');
const phNum = s => { const m = phN(s).match(/^([-−]?\d+(?:\.\d+)?)(.*)$/); return m ? [parseFloat(m[1].replace('−', '-')), m[2]] : null; };
function physJudge(input, vs, sol) {
  const a = phN(input);
  if (vs.some(v => phN(v) === a)) return { ok: true };
  if (vs.some(v => { const p = phN(v); return p.includes('*') && p.split('*').reverse().join('*') === a; })) return { ok: true };
  const ni = phNum(input);
  for (const v of vs) { const nv = phNum(v); if (nv && ni && nv[0] === ni[0] && nv[1] && !ni[1]) return { ok: true, note: 'Richtig. Schreib die Einheit dazu: ' + sol }; }
  const best = vs.map(v => [lev(phN(v), a), phN(v).length]).sort((x, y) => x[0] - y[0])[0];
  if (!/\d/.test(input) && best[1] >= 5 && best[0] === 1) return { ok: true, note: 'Kleiner Tippfehler. Richtig: ' + sol };
  return { ok: false, sol };
}
// Prüft eine getippte Antwort. Gibt { ok, note, sol } zurück.
export function judge(input, card, { qa = false, strict = false, de = false } = {}) {
  const target = qa || de ? card.b : card.f, vs = [...variants(target), ...(S.alt[card.id] || [])], sol = solution(target);
  if (!String(input).trim()) return { ok: false, sol };
  if (qa && strict) { if (vs.some(v => strictN(v) === strictN(input))) return { ok: true }; return { ok: false, sol, note: vs.some(v => plain(v) === plain(input)) ? 'Fast. Hier kommt es genau auf Akzent und Großschreibung an.' : '' }; }
  if (qa && ['ph', 'mu', 'bw'].includes((deckById(card.deck) || {}).course)) return physJudge(input, vs, sol);
  if (qa) return { ok: vs.some(v => mathN(v) === mathN(input)), sol };
  const a = norm(input);
  if (vs.some(v => norm(v) === a) || norm(target) === a) return { ok: true };
  const pa = plain(input);
  if (vs.some(v => plain(v) === pa)) return S.prefs.strict ? { ok: false, sol, note: 'Fast. Es fehlt nur ein Akzent.' } : { ok: true, note: 'Achte auf die Akzente: ' + sol };
  if (vs.some(v => noArt(v) === noArt(input))) return { ok: true, note: 'Merk dir den Artikel dazu: ' + sol };
  const best = vs.map(v => [lev(plain(v), pa), plain(v).length]).sort((x, y) => x[0] - y[0])[0];
  if (!S.prefs.strict && ((best[1] >= 5 && best[0] === 1) || (best[1] >= 12 && best[0] === 2))) return { ok: true, note: 'Kleiner Tippfehler. Richtig: ' + sol };
  // Ein anderes gelerntes Wort mit genau derselben Bedeutung („la escuela“ statt „el colegio“) stimmt auch
  if (!de && cardsOf((deckById(card.deck) || {}).course).some(c => c.id !== card.id && norm(c.b) === norm(card.b) && variants(c.f).some(v => plain(v) === pa))) return { ok: true, note: 'Stimmt auch! Hier gemeint war: ' + sol };
  return { ok: false, sol };
}
// Markiert in der eigenen Antwort die Stellen, die nicht zur Lösung passen
export function diffHtml(input, sol) {
  const a = [...String(input)], b = [...String(sol)], m = a.length, n = b.length; if (m > 80 || n > 80 || !m) return esc(input);
  const L = Array.from({ length: m + 1 }, () => new Uint8Array(n + 1));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) L[i][j] = a[i].toLowerCase() === b[j].toLowerCase() ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  if (L[0][0] < Math.max(m, n) * .6) return `<mark>${esc(input)}</mark>`;   // ganz anderes Wort: nicht jeden Buchstaben einzeln anstreichen
  let i = 0, j = 0, out = '';
  while (i < m) { if (j < n && a[i].toLowerCase() === b[j].toLowerCase()) { out += esc(a[i]); i++; j++; } else if (j < n && L[i][j + 1] >= L[i + 1][j]) j++; else { out += `<mark>${esc(a[i])}</mark>`; i++; } }
  return out.replace(/<\/mark><mark>/g, '');
}

/* ---------- Runde zusammenstellen ---------- */
let pending = null;
export function startSession(sess) { pending = sess; if (location.hash === '#lektion') dispatchEvent(new Event('hashchange')); else location.hash = 'lektion'; }
// Abfragerichtung: 'de' = Deutsch → Fremdsprache (Standard), 'fl' = Fremdsprache → Deutsch
const toFl = () => S.prefs.dir !== 'fl';
// „Kann gerade nicht zuhören / sprechen“: diese Aufgaben eine Stunde lang durch Schreiben ersetzen (wie bei Duolingo)
const MUTE = 'palabra.mute', HOUR = 36e5;
const muteMap = () => { try { return JSON.parse(localStorage.getItem(MUTE) || '{}'); } catch { return {}; } };
export const muted = k => (muteMap()[k] || 0) > Date.now();
export function muteFor(k, ms = HOUR) { const m = muteMap(); m[k] = ms ? Date.now() + ms : 0; try { localStorage.setItem(MUTE, JSON.stringify(m)); } catch { } }
const cantBtn = k => `<button class="cant" data-cant="${k}">${k === 'listen' ? 'Kann gerade nicht zuhören' : k === 'write' ? 'Kann gerade nicht schreiben' : 'Kann gerade nicht sprechen'}</button>`;
// Statt Schreiben: bei Wörtern mit mehreren Teilen Satz-Bubbles, sonst Auswählen (abwechselnd in beide Richtungen)
const nWords = s => variants(s)[0].split(' ').length;
function noWrite(x, n) {
  if (deckKind(x.deck) !== 'qa' && x.type === 'type') { const de = !toFl(); if (nWords(de ? x.card.b : x.card.f) >= 2) return { ...x, type: 'tiles', de }; if (nWords(de ? x.card.f : x.card.b) >= 2) return { ...x, type: 'tiles', de: !de }; }
  return { ...x, type: 'choice', flip: deckKind(x.deck) !== 'qa' && n % 2 === 1 };
}
const speechOk = d => deckKind(d) === 'lang' && canSay();
const item = (type, card, deck, extra = {}) => ({ type, card, deck, ...extra });
// Wie viele Wörter hat eine Seite der Karte (erste Schreibweise)
const nW = (c, side) => variants(c[side])[0].split(' ').length;
// Zum Schreiben eignet sich, was kurz ist. Lange Sätze werden gebaut statt getippt.
const ansSide = deck => deckKind(deck) === 'qa' ? 'b' : toFl() ? 'f' : 'b';
const fitWrite = (c, deck) => { const raw = String(c[ansSide(deck)]), v = variants(raw)[0]; return v.length <= 26 && v.split(' ').length <= 4 && !/\.{2,}|…/.test(raw); };
const pickWrite = (cs, deck, n) => weakFirst(shuffle(cs.filter(c => fitWrite(c, deck)))).slice(0, n);
// Bauen in der Richtung, in der es etwas zu bauen gibt. Einzelne Wörter werden stattdessen ausgewählt.
function buildOrChoose(c, deck, de, extra = {}) {
  const dir = nW(c, de ? 'b' : 'f') >= 2 ? de : nW(c, de ? 'f' : 'b') >= 2 ? !de : null;
  return dir === null ? item('choice', c, deck, { flip: !de, ...extra }) : item('tiles', c, deck, { de: dir, ...extra });
}
// Eine Lektion: kennenlernen, zuordnen, erkennen (beide Richtungen), hören oder bauen. Geschrieben wird erst am Schluss,
// und nur ein Teil der Wörter: die kurzen, bei denen Schreiben wirklich etwas bringt. Der Rest kommt beim Wiederholen dran.
function lessonItems(deck, cs, withRule, n) {
  const qa = deckKind(deck) === 'qa', out = [];
  if (withRule && deck.rule) out.push({ type: 'rule', deck });
  out.push({ type: 'cards', deck, cards: cs });
  if (qa && deck.mc) { cs.forEach(c => out.push(item('choice', c, deck))); shuffle(cs).slice(0, Math.min(cs.length, 4)).forEach(c => out.push(item('choice', c, deck))); return out; }
  if (qa && deck.ask) { cs.forEach(c => out.push(item('fix', c, deck))); shuffle(cs).forEach(c => out.push(item('fix', c, deck))); return out.slice(0, 2 + cs.length); }
  if (qa) {
    cs.forEach(c => out.push(item('choice', c, deck)));
    const wr = pickWrite(cs, deck, Math.min(3, Math.ceil(cs.length / 2)));
    shuffle(cs.filter(c => !wr.includes(c))).slice(0, 2).forEach(c => out.push(item('choice', c, deck)));
    wr.forEach(c => out.push(item('type', c, deck)));
    return out;
  }
  const sh = shuffle(cs), hearOk = speechOk(deck) && !muted('listen');
  if (!deck.sent && cs.length >= 3) out.push({ type: 'pairs', deck, cards: cs });
  sh.forEach((c, i) => out.push(item('choice', c, deck, { flip: i % 2 === 1 })));
  if (deck.sent) {
    const sh2 = shuffle(cs), nh = hearOk ? Math.min(2, sh2.length - 1) : 0;
    sh2.slice(0, nh).forEach(c => out.push(item('hear', c, deck)));
    sh2.slice(nh, nh + 3).forEach((c, i) => out.push(buildOrChoose(c, deck, i === 2)));
    pickWrite(cs, deck, 1).forEach(c => out.push(item('type', c, deck)));
    return spread(out);
  }
  shuffle(cs).forEach((c, i) => out.push(hearOk && i % 2 === 0 ? item('hear', c, deck) : buildOrChoose(c, deck, i % 4 === 1)));
  if (n % 3 === 0 && speechOk(deck) && !muted('speak') && sh[2]) out.push(item('speak', sh[2], deck));
  const mid = spread(out);
  return [...mid, ...pickWrite(cs, deck, 2).map(c => item('type', c, deck))];
}
/* ---------- 5-Tage-Plan: alle Karten eines Fachs in wenigen Tagen ---------- */
// Jeden Tag kommt eine feste Portion neuer Karten dran (Rest geteilt durch die übrigen Tage).
// Modus: kurz = 1-mal schreiben, mittel = 2-mal, lang = 5-mal pro Wort.
export const MODES = { kurz: 'Kurz', mittel: 'Mittel', lang: 'Lang' };
export const PLAN_MIN = 30;                                             // Ziel: so viele Minuten am Tag
export const MODE_PACE = { kurz: .5, mittel: .8, lang: 1.3 };         // Minuten pro neuem Wort, grob
const TIME = 'palabra.time';
export const timeToday = () => { try { const t = JSON.parse(localStorage.getItem(TIME) || '{}'); return t.d === iso() ? t.s || 0 : 0; } catch { return 0; } };
const addTime = s => { try { localStorage.setItem(TIME, JSON.stringify({ d: iso(), s: timeToday() + Math.max(0, Math.min(s, 3600)) })); } catch { } };
const PLAN = 'palabra.plan';
const planAll = () => { try { return JSON.parse(localStorage.getItem(PLAN) || '{}'); } catch { return {}; } };
const planSave = a => { try { localStorage.setItem(PLAN, JSON.stringify(a)); } catch { } };
// Standard: bei Spanisch ohne das Mexiko-Kapitel (Maya-Ruinen, Kultur). Fokus-Einheiten kommen zuerst und werden öfter wiederholt.
export const PLAN_SKIP = { es: ['u2-218m'] };
const planPick = (cid, pl) => {
  const skip = new Set(pl.skip || []), focus = new Set(pl.focus || []);
  const cs = cardsOf(cid).filter(c => !skip.has(c.deck));
  return [...cs.filter(c => focus.has(c.deck)), ...cs.filter(c => !focus.has(c.deck))];
};
export const planCards = (cid = S.prefs.course) => { const pl = planAll()[cid]; return pl ? planPick(cid, pl) : cardsOf(cid).filter(c => !(PLAN_SKIP[cid] || []).includes(c.deck)); };
export function planSel(cid, skip, focus) { const all = planAll(); if (all[cid]) { all[cid].skip = skip; all[cid].focus = focus; delete all[cid].today; planSave(all); } }
export function planOf(cid = S.prefs.course) {
  const all = planAll(), pl = all[cid]; if (!pl) return null;
  if (!pl.skip) { pl.skip = PLAN_SKIP[cid] || []; pl.focus = pl.focus || []; delete pl.today; all[cid] = pl; planSave(all); }
  const cs = planPick(cid, pl), day = dayNo() - pl.start + 1, today = iso();
  if (!pl.today || pl.today.d !== today) {
    const fresh = cs.filter(c => isNew(c)), left = Math.max(1, pl.days - day + 1);
    pl.today = { d: today, ids: fresh.slice(0, Math.ceil(fresh.length / left)).map(c => c.id) }; all[cid] = pl; planSave(all);
  }
  const ids = pl.today.ids, newIds = new Set(cs.filter(c => isNew(c)).map(c => c.id)), todo = ids.filter(id => newIds.has(id));
  return { ...pl, day, ids, todo, doneToday: ids.length - todo.length, total: cs.length, learned: cs.length - newIds.size };
}
export function planDays(cid, days) { const all = planAll(); if (all[cid]) { all[cid].days = days; delete all[cid].today; planSave(all); } }
export function planStart(cid, mode, days = 5, skip = PLAN_SKIP[cid] || [], focus = []) { const all = planAll(); all[cid] = { start: dayNo(), days, mode, skip, focus }; planSave(all); }
export function planMode(cid, mode) { const all = planAll(); if (all[cid]) { all[cid].mode = mode; planSave(all); } }
export function planStop(cid) { const all = planAll(); delete all[cid]; planSave(all); }
// Gleiche Karte nie zweimal direkt hintereinander
function spread(items) {
  const out = [...items];
  for (let i = 1; i < out.length; i++) if (out[i].card && out[i - 1].card && out[i].card.id === out[i - 1].card.id) { const j = out.findIndex((x, k) => k > i && (!x.card || x.card.id !== out[i].card.id)); if (j > 0) [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
function planItems(cs, mode, rev = [], known = false) {
  const d = c => deckById(c.deck), out = [], add = (t, c, x = {}) => out.push(item(t, c, d(c), { plan: true, ...x }));
  if (deckKind(d(cs[0])) !== 'qa') {
    // Erst kennenlernen, zuordnen, hören, Sätze bauen, sprechen. Geschrieben wird nur am Schluss: kurz 1-mal, mittel 2-mal, lang 3-mal pro Runde.
    const lang = d(cs[0]), canHear = cs.filter(c => speechOk(d(c))), hear = canHear.length && !muted('listen'), speak = canHear.length && !muted('speak');
    const half = Math.ceil(cs.length / 2);
    // Bubbles für alles, was aus mehreren Wörtern besteht (auch „la profesión“), in der Richtung, in der es etwas zu bauen gibt. Sonst Zuordnen.
    const buildIt = (c, de) => out.push(buildOrChoose(c, d(c), de, { plan: true }));
    if (!known) out.push({ type: 'cards', deck: lang, cards: cs });
    if (cs.length >= 3) out.push({ type: 'pairs', deck: lang, cards: cs.slice(0, 6) });
    if (!known) shuffle(cs).forEach(c => add('choice', c));
    // Kurz: nach dem Kennenlernen nur noch EINE weitere Aufgabe pro Wort (abwechselnd Hören und Bauen). Mittel: Hören für die Hälfte und Bauen für alle. Lang: alles, in beide Richtungen.
    if (mode === 'kurz') shuffle(cs).forEach((c, i) => hear && speechOk(d(c)) && i % 2 === 0 ? add('hear', c) : buildIt(c, i % 4 === 1));
    else { if (hear) shuffle(canHear).slice(0, mode === 'mittel' ? half : cs.length).forEach(c => add('hear', c)); shuffle(cs).forEach((c, i) => buildIt(c, i % 2 === 1)); }
    rev.forEach((c, i) => buildIt(c, i % 2 === 0));
    if (mode === 'lang') { if (cs.length >= 3) out.push({ type: 'pairs', deck: lang, cards: shuffle(cs).slice(0, 6) }); shuffle(cs).forEach((c, i) => buildIt(c, i % 2 === 0)); }
    if (speak && mode !== 'kurz') shuffle(canHear).slice(0, mode === 'lang' ? 2 : 1).forEach(c => add('speak', c));
    const mid = spread(out), end = [];
    { const nWr = { kurz: 1, mittel: 2, lang: 3 }[mode] || 2, fit = weakFirst(shuffle(cs.filter(c => fitWrite(c, d(c))))), rest = weakFirst(shuffle(cs.filter(c => !fit.includes(c)))); [...fit, ...rest].slice(0, nWr).forEach(c => end.push(item('type', c, d(c), { plan: true }))); }
    return [...mid, ...end];
  }
  const qa = deckKind(d(cs[0])) === 'qa', writes = { kurz: 1, mittel: 2, lang: 5 }[mode] || 2;
  if (!known) out.push({ type: 'cards', deck: d(cs[0]), cards: cs });
  if (qa) {
    // Fragen-Fächer im Plan: erkennen (kurz 1-mal, mittel 2-mal, lang 3-mal), geschrieben wird nur am Schluss und nur Kurzes: 1, 2 oder 3 Antworten
    const ch = c => add(d(c).ask ? 'fix' : 'choice', c);
    cs.forEach(ch); if (mode !== 'kurz') shuffle(cs).forEach(ch); if (mode === 'lang') shuffle(cs).forEach(ch);
    const nWr = { kurz: 1, mittel: 2, lang: 3 }[mode] || 2, end = weakFirst(shuffle(cs.filter(c => !d(c).mc && !d(c).ask && fitWrite(c, d(c))))).slice(0, nWr).map(c => item('type', c, d(c), { plan: true }));
    return [...spread(out), ...end];
  }
  const sent = c => !!d(c).sent, words = cs.filter(c => !sent(c));
  if (words.length >= 3) out.push({ type: 'pairs', deck: d(words[0]), cards: words.slice(0, 6) });
  shuffle(cs).forEach((c, i) => add(sent(c) && c.f.split(' ').length >= 3 ? 'tiles' : i % 2 ? 'choiceR' : 'choice', c));
  for (let w = 0; w < writes; w++) shuffle(cs).forEach((c, i) => add(w === 1 && i % 2 === 0 && speechOk(d(c)) && !muted('listen') ? 'listen' : 'type', c));
  const sp = cs.filter(c => speechOk(d(c))); if (mode !== 'kurz' && sp.length && !muted('speak')) add('speak', sp[0]); if (mode === 'lang' && sp[1] && !muted('speak')) add('speak', sp[1]);
  return spread(out);
}
const weakFirst = cs => [...cs].sort((a, b) => P(a.id)[0] - P(b.id)[0] || P(b.id)[3] - P(a.id)[3]);
function reviewItems(cs, maxWrite = Math.max(2, Math.ceil(cs.length / 3))) {
  const out = [], late = [];
  cs.forEach((c, i) => {
    const d = deckById(c.deck), qa = deckKind(d) === 'qa', b = P(c.id)[0];
    if (d.ask) { out.push(item('fix', c, d)); return; }
    // Fragen-Fächer: geschrieben wird nur, was kurz ist und schon sitzt, und auch das erst am Schluss. Lange Antworten werden ausgewählt.
    if (qa) { if (!d.mc && b >= 2 && fitWrite(c, d) && late.length < maxWrite) late.push(item('type', c, d)); else out.push(item('choice', c, d)); return; }
    const hearOk = speechOk(d) && !muted('listen');
    if (b < 1) out.push(item('choice', c, d, { flip: i % 2 === 1 }));
    else if (b >= 2 && fitWrite(c, d) && late.length < maxWrite) late.push(item(hearOk && b >= 3 && Math.random() < .25 ? 'listen' : 'type', c, d));
    else out.push(hearOk && i % 3 === 0 ? item('hear', c, d) : buildOrChoose(c, d, i % 2 === 1));
  });
  return [...out, ...late];
}
const withDeck = (d, cs) => cs.map(c => ({ ...c, deck: d.id }));
// Test einer Vokabel-Einheit: alles kommt dran, aber gemischt. Geschrieben werden die passenden Wörter am Schluss (höchstens 8).
function testItems(cs, d) {
  const wr = pickWrite(cs, d, Math.min(8, Math.ceil(cs.length * .4))), hearOk = speechOk(d) && !muted('listen'), out = [];
  cs.filter(c => !wr.includes(c)).forEach((c, i) => out.push(hearOk && i % 3 === 2 ? item('hear', c, d) : buildOrChoose(c, d, i % 2 === 1)));
  return [...out, ...shuffle(wr).map(c => item('type', c, d))];
}
// Test einer Fragen-Einheit: alles kommt dran. Getippt werden nur die kurzen Antworten (höchstens die Hälfte, höchstens 8), am Schluss.
function qaTestItems(cs, d) {
  if (d.ask) return cs.map(c => item('fix', c, d)); if (d.mc) return cs.map(c => item('choice', c, d));
  const wr = pickWrite(cs, d, Math.min(8, Math.ceil(cs.length / 2)));
  return [...cs.filter(c => !wr.includes(c)).map(c => item('choice', c, d)), ...shuffle(wr).map(c => item('type', c, d))];
}
// Erst beibringen, dann abfragen: Eine Karte, die noch nie richtig beantwortet und in dieser Runde noch nicht gezeigt wurde,
// wird nicht gleich zum Schreiben (oder Hören/Sprechen) abgefragt. Sie kommt zuerst als Lernkarte und dann als Auswahl.
const ASKS = new Set(['type', 'fix', 'listen', 'speak']);
function teachFirst(items) {
  const shown = new Set(), learn = new Map(), out = [];
  for (const it of items) {
    if (it.cards) it.cards.forEach(c => shown.add(c.id));
    const c = it.card; if (!c) { out.push(it); continue; }
    if (ASKS.has(it.type) && !shown.has(c.id) && !(P(c.id)[2] > 0)) {
      const k = it.deck.id; if (!learn.has(k)) learn.set(k, { type: 'cards', deck: it.deck, cards: [] }); learn.get(k).cards.push(c);
      out.push(it.type === 'fix' ? it : { ...it, type: 'choice' });
    } else out.push(it);
    shown.add(c.id);
  }
  // Alle neuen Karten einmal vorneweg zeigen (je Einheit ein Stapel), danach die Aufgaben
  return [...learn.values(), ...out];
}
function build(sess) {
  const cid = S.prefs.course;
  if (sess.kind === 'node') {
    const d = deckById(sess.deck); if (!d) return null; const ns = nodes(d), nd = ns[sess.i]; if (!nd) return null;
    if (nd.k === 'lesson') return { title: `${d.title} · Lektion ${nd.n}`, items: lessonItems(d, withDeck(d, d.cards.slice(nd.a, nd.b)), nd.n === 1, nd.n), bonus: 10, node: [d, sess.i] };
    if (nd.k === 'review') return { title: `${d.title} · Wiederholung`, items: reviewItems(weakFirst(withDeck(d, d.cards.slice(0, nd.b))).slice(0, 10)), bonus: 8, node: [d, sess.i] };
    const pool = weakFirst(withDeck(d, d.cards)).slice(0, 20);
    return { title: `${d.title} · Test`, items: deckKind(d) === 'qa' ? qaTestItems(shuffle(pool), d) : testItems(shuffle(pool), d), bonus: 20, node: [d, sess.i], test: true };
  }
  if (sess.kind === 'review') { const cs = dueCards(cid).slice(0, 15); return cs.length ? { title: 'Wiederholen', items: reviewItems(cs), bonus: 5, mark: 'review' } : null; }
  if (sess.kind === 'short') {
    let cs = weakFirst(cardsOf(cid).filter(c => !isNew(c))).slice(0, 5);
    if (cs.length < 3) { const nx = nextLesson(cid); if (!nx) return null; cs = withDeck(nx.deck, nx.deck.cards.slice(0, 5)); return { title: 'Kurze Runde', items: cs.map(c => item(deckKind(nx.deck) === 'qa' ? (nx.deck.ask ? 'fix' : 'choice') : 'choice', c, nx.deck)), bonus: 4, mark: 'short' }; }
    return { title: 'Kurze Runde', items: reviewItems(cs), bonus: 4, mark: 'short' };
  }
  if (sess.kind === 'cards') { const all = cardsOf(null).filter(c => sess.ids.includes(c.id)).slice(0, 30); return all.length ? { title: sess.title || 'Gezielt üben', items: sess.write ? all.map(c => { const d = deckById(c.deck); return item(d.ask ? 'fix' : d.mc ? 'choice' : 'type', c, d); }) : reviewItems(all), bonus: 5 } : null; }
  if (sess.kind === 'plan') {
    const pl = planOf(cid); if (!pl) return null;
    const per = { kurz: 5, mittel: 6, lang: 6 }[pl.mode] || 6, ids = pl.todo.slice(0, per), all = planPick(cid, pl), foc = new Set(pl.focus || []);
    const title = `Tag ${Math.min(pl.day, pl.days)} von ${pl.days} · ${MODES[pl.mode] || 'Mittel'}`;
    // Portion geschafft: Gelerntes festigen, das Wackeligste zuerst
    if (!ids.length) { const known = all.filter(c => !isNew(c)), fk = weakFirst(shuffle(known.filter(c => foc.has(c.deck)))), rest = weakFirst(shuffle(known.filter(c => !foc.has(c.deck)))); const old = foc.size ? [...fk.slice(0, Math.ceil(per * 2 / 3)), ...rest].slice(0, per) : rest.slice(0, per); return old.length ? { title: title + ' · Festigen', items: planItems(old, pl.mode, [], true), bonus: 5, plan: true } : null; }
    const cs = all.filter(c => ids.includes(c.id));
    // Ein paar Wörter von vorher mischen sich dazu, damit nichts verloren geht
    const inSel = new Set(all.map(c => c.id)), due = dueCards(cid).filter(c => !ids.includes(c.id) && inSel.has(c.id)).sort((a, b) => foc.has(b.deck) - foc.has(a.deck)), older = shuffle(all.filter(c => !isNew(c) && !ids.includes(c.id) && !due.includes(c)));
    const rev = [...shuffle(due), ...older].slice(0, { kurz: 1, mittel: 2, lang: 3 }[pl.mode] || 1);
    return { title, items: planItems(cs, pl.mode, rev), bonus: 5, plan: true };
  }
  if (sess.kind === 'mix') {
    const cids = sess.courses && sess.courses.length ? sess.courses : [cid], n = sess.n || 15, per = Math.ceil(n / cids.length), pick = [];
    cids.forEach(k => {
      const cs = cardsOf(k); if (!cs.length) return;
      const due = shuffle(dueCards(k)), seen = shuffle(cs.filter(c => !isNew(c) && !due.includes(c))), fresh = cs.filter(c => isNew(c));
      pick.push(...[...due, ...seen, ...fresh].slice(0, per));
    });
    const cs = shuffle(pick).slice(0, n);
    return cs.length ? { title: sess.title || 'Gemischt', items: spread(reviewItems(cs)), bonus: 8 } : null;
  }
  // Testvorbereitung: ein Paket neuer Wörter (wie eine Lektion) oder der Probetest quer durch die gewählten Einheiten
  if (sess.kind === 'pack') {
    const cs = cardsOf(cid).filter(c => sess.ids.includes(c.id)); if (!cs.length) return null;
    const d = deckById(cs[0].deck), known = cs.filter(c => !isNew(c)).length >= cs.length * .8;
    return { title: sess.title || d.title, items: known ? [{ type: 'cards', deck: d, cards: cs }, ...planItems(cs, 'kurz', [], true)] : lessonItems(d, cs, false, 1), bonus: 8 };
  }
  if (sess.kind === 'probe') {
    const all = cardsOf(cid).filter(c => (sess.decks || []).includes(c.deck)); if (!all.length) return null;
    const weak = weakFirst(shuffle(all)).slice(0, 15), pool = shuffle([...weak, ...shuffle(all.filter(c => !weak.includes(c))).slice(0, 10)]);
    const wr = weakFirst(pool.filter(c => fitWrite(c, deckById(c.deck)))).slice(0, 12), out = [];
    pool.filter(c => !wr.includes(c)).forEach((c, i) => out.push(buildOrChoose(c, deckById(c.deck), i % 2 === 1)));
    return { title: sess.title || 'Probetest Vokabeln', items: [...out, ...shuffle(wr).map(c => item('type', c, deckById(c.deck)))], bonus: 20, test: true };
  }
  if (sess.kind === 'all') { const all = shuffle(cardsOf(cid)), cs = sess.n ? all.slice(0, sess.n) : all; return cs.length ? { title: 'Ganzer Stoff', items: reviewItems(cs), bonus: 10 } : null; }
  if (sess.kind === 'long') { const nx = nextLesson(cid); if (!nx) return build({ kind: 'review' }); const a = build({ kind: 'node', deck: nx.deck.id, i: nx.i }); const due = dueCards(cid).slice(0, 8); a.items.push(...reviewItems(due)); a.title += ' und Wiederholen'; return a; }
  return null;
}
// Für das Start-Blatt: was gerade möglich ist
export function roundInfo() {
  const cid = S.prefs.course, nx = nextLesson(cid), due = dueCards(cid).length, seen = cardsOf(cid).filter(c => !isNew(c)).length;
  return { nx, due, seen };
}

/* ---------- Ansicht ---------- */
const coach = (html, who = 'ladore') => `<div class="coach"><div class="stage" data-mascot="${who}"></div><div class="say-b">${html}</div></div>`;
const LANGNAME = { es: 'Spanisch', en: 'Englisch', de: 'Deutsch' };
export function vLesson(v, ctx) {
  const sess = pending || { kind: 'auto' }; pending = null;
  let plan = sess.kind === 'auto' ? (() => { const pl = planOf(); if (pl && pl.todo.length) return build({ kind: 'plan' }); const nx = nextLesson(); return nx ? build({ kind: 'node', deck: nx.deck.id, i: nx.i }) : build({ kind: 'review' }); })() : build(sess);
  if (plan) { plan.items = teachFirst(plan.items); if (muted('write')) { let n = 0; plan.items = plan.items.map(x => x.card && (x.type === 'type' || x.type === 'fix') ? noWrite(x, n++) : x); } }
  if (!plan || !plan.items.length) { v.innerHTML = `<div class="end"><h1>Gerade nichts zu tun</h1><p class="lead">Für diese Auswahl gibt es im Moment keine Aufgaben. Schau im Lernpfad vorbei oder lade ein neues Blatt hoch.</p><a class="btn big" href="#pfad">Zum Lernpfad</a></div>`; return; }
  document.body.classList.add('focus');
  const back = ['heute', 'pfad', 'vokabeln', 'upload', 'ich', 'test'].includes(ctx && ctx.from) ? ctx.from : 'pfad';
  const items = plan.items, lang = course().lang; let i = 0, right = 0, tried = 0, total = items.length; const t0 = Date.now(); let cur = null, hintN = 0, phase = 'answer', xp = 0;
  const practiced = new Set(), raised = new Set(), failed = new Set();
  v.innerHTML = `<div class="lesson">
    <div class="l-top"><a class="icon-btn" href="#${back}" aria-label="Runde beenden">${ic('x')}</a><div class="bar" role="progressbar" aria-label="Fortschritt"><i></i></div><span class="l-xp">${ic('bolt')}<b id="lx">0</b></span></div>
    <div class="l-body" id="lb"></div>
    <div class="l-foot"><button class="btn ghost" id="hintBtn">${ic('bulb')}<span>Tipp</span></button><button class="btn" id="checkBtn" disabled>Prüfen</button></div>
  </div><div class="feedback" id="fb" aria-live="polite"><div class="in"></div></div>`;
  const lb = $('#lb', v), checkBtn = $('#checkBtn', v), hintBtn = $('#hintBtn', v), fb = $('#fb', v);
  // Jede Übung hängt ihre Handler an lb. Sie gehören zu einem Signal, das bei der nächsten Übung abgebrochen wird.
  // Sonst stapeln sie sich über die Runde: Wörter würden doppelt vorgelesen und alte Übungen reagierten auf neue Tipps.
  let exAbort = new AbortController(); const lbOn = lb.addEventListener.bind(lb);
  lb.addEventListener = (type, fn, opts) => lbOn(type, fn, { ...(typeof opts === 'object' && opts ? opts : { capture: !!opts }), signal: exAbort.signal });
  // Mitten in der Runde kurz nachfragen, damit ein versehentlicher Tipp auf das Kreuz nichts kostet
  $('.l-top .icon-btn', v).addEventListener('click', async e => { if (!tried && !i) return; e.preventDefault(); if (await confirmSheet('Runde beenden?', 'Was du bis hierher geübt hast, bleibt gespeichert.', 'Beenden')) location.hash = back; });
  // Neue Wörter: gelten erst als eingeführt, wenn die Karte umgedreht oder einmal beantwortet wurde
  const introduced = new Set(), isFresh = x => !!(x.card && x.deck) && deckKind(x.deck) === 'lang' && isNew(x.card) && !introduced.has(x.card.id);
  const api = { intro: id => introduced.add(id), ready: on => { checkBtn.disabled = !on; }, done: res => finish(res === false ? { ok: false } : res === true ? { ok: true } : res), lang };
  function show() {
    phase = 'answer'; hintN = 0; stopSay();
    $('.bar i', v).style.width = (i / total * 100) + '%';
    if (['listen', 'speak'].includes(items[i].type) && muted(items[i].type)) items[i] = { ...items[i], type: 'type' };
    // Ein Wort, das du noch nie gesehen hast, wird nicht gleich getippt: erst als Auswahl mit „Neues Wort“
    { const x = items[i]; x.fresh = isFresh(x); if (x.fresh && ['type', 'listen', 'tiles', 'hear'].includes(x.type)) items[i] = { ...x, type: 'choice' }; }
    const it = items[i]; exAbort.abort(); exAbort = new AbortController(); lb.innerHTML = ''; lb.classList.remove('rise'); void lb.offsetWidth; lb.classList.add('rise');
    cur = EX[it.type](lb, api, it);
    const cs = $('.coach .stage', lb); if (cs) fx.mascot.mount(cs); else fx.mascot.unmount();
    checkBtn.disabled = true; checkBtn.style.display = cur.noCheck ? 'none' : ''; checkBtn.textContent = cur.checkLabel || 'Prüfen';
    hintBtn.style.display = cur.hints ? '' : 'none'; hintBtn.disabled = false; $('span', hintBtn).textContent = 'Tipp';
    const h = document.createElement('div'); h.className = 'hints'; lb.appendChild(h);
    lb.scrollTop = 0; scrollTo(0, 0);
  }
  lbOn('click', e => {
    const b = e.target.closest('[data-cant]'); if (!b || phase !== 'answer') return;
    const k = b.dataset.cant; muteFor(k); stopSay();
    // Alle Hör- bzw. Sprech-Aufgaben dieser Runde ersetzen: in Plan-Runden durch Zuordnen, sonst durch Schreiben
    const kinds = k === 'listen' ? ['listen', 'hear'] : k === 'write' ? ['type', 'fix'] : ['speak']; let n = 0;
    for (let j = i; j < items.length; j++) if (kinds.includes(items[j].type)) { const x = items[j]; items[j] = k === 'write' || muted('write') ? noWrite(x, n++) : x.plan || x.type === 'hear' ? { ...x, type: 'choice', flip: n++ % 2 === 0 } : { ...x, type: 'type' }; }
    toast(k === 'listen' ? 'Okay, eine Stunde lang keine Hör-Aufgaben.' : k === 'write' ? 'Okay, eine Stunde lang nichts schreiben. Dafür Sätze bauen und auswählen.' : 'Okay, eine Stunde lang keine Sprech-Aufgaben.', 4500, ['Rückgängig', () => muteFor(k, 0)]);
    show();
  });
  function finish(res) {
    if (phase !== 'answer') return; phase = 'fb'; const it = items[i];
    // Bei richtiger Antwort das Wort noch einmal vorsagen, nach dem Ton. Was gerade noch gesprochen wird, darf zu Ende reden.
    if (res.ok && res.say) say(res.say, { lang: course(it.deck.course).lang, rate: S.prefs.rate, delay: S.prefs.sound ? 340 : 80 });
    if (!res.skip) tried++;
    fx.mascot.react(res.ok ? 'happy' : 'sad'); mood(res.ok ? 'good' : 'bad');
    if (it.card) { const id = it.card.id; introduced.add(id); practiced.add(id); if (res.grade !== false) { if (!res.ok) { grade(it.card, false); failed.add(id); } else if (!res.skip && !raised.has(id) && !failed.has(id)) { grade(it.card, true); raised.add(id); } } }
    if (res.ok) { if (!res.skip) { right++; xp += 2; addXp(2); $('#lx', v).textContent = xp; ctx.updHeader(true); } sfx.ok(); buzz(15); if (!res.skip && Math.random() < .4) confetti(40, innerWidth / 2, innerHeight * .7); }
    else { sfx.bad(); buzz([30, 40, 30]); shake($('.l-body', v)); if (it.card && !it.again) { items.push({ ...it, again: true }); total = items.length; } }
    if (res.quiet) { next(); return; }
    const words = { es: ['¡BIEN!', '¡OLÉ!', '¡SÍ!', '¡GENIAL!'], en: ['NICE!', 'YES!', 'GREAT!'], de: ['SUPER!', 'JA!', 'STARK!'] }[lang] || ['SUPER!'];
    const head = { es: ['¡Muy bien!', '¡Perfecto!', '¡Eso es!'], en: ['Well done!', 'Perfect!', 'That is it!'], de: ['Sehr gut!', 'Genau!', 'Stimmt!'] }[lang] || ['Sehr gut!'];
    fb.className = 'feedback show ' + (res.ok ? 'ok' : 'bad');
    // Am Handy die Tastatur schließen, sonst läge die Rückmeldung dahinter
    const ae = document.activeElement; if (ae && ae !== document.body && ae.blur && !matchMedia('(hover:hover)').matches) ae.blur();
    const expl = !res.ok && it.card && deckKind(it.deck) === 'qa' && it.card.ex ? it.card.ex : '';
    const trans = res.ok && it.card && deckKind(it.deck) === 'lang' && ['listen', 'speak', 'tiles'].includes(it.type) ? it.card.b : '';
    $('.in', fb).innerHTML = `${res.ok ? `<span class="sticker">${words[Math.random() * words.length | 0]}</span>` : ''}<h3>${ic(res.ok ? 'check' : 'x')}${res.ok ? head[Math.random() * head.length | 0] : 'Noch nicht ganz'}</h3>
      ${!res.ok && res.given ? `<p class="yours"><span class="muted">Deine Antwort:</span> <span>${diffHtml(res.given, res.sol || '')}</span></p>` : ''}
      ${res.sol && !res.ok ? `<p class="sol"><span class="muted">Richtig:</span> <b>${esc(res.sol)}</b></p>` : ''}
      ${res.note ? `<p>${esc(res.note)}</p>` : ''}${trans ? `<p class="muted">${esc(trans)}</p>` : ''}${expl ? `<p class="why">${ic('bulb')}<span>${esc(expl)}</span></p>` : ''}
      <div class="fb-btns">${!res.ok && res.given && it.card ? `<button class="btn ghost sm" id="mineBtn">Meine Antwort war richtig</button>` : ''}<button class="btn" id="nextBtn">Weiter</button></div>`;
    const nb = $('#nextBtn', fb); if (matchMedia('(hover:hover)').matches) quietFocus(nb);
    // Flow: war es richtig und gibt es nichts zu lesen, geht es nach einem Moment von selbst weiter
    clearTimeout(autoT); const at = i;
    // Erst wenn das Wort fertig gesprochen ist, läuft der Balken im Knopf los
    if (res.ok && !res.note && S.prefs.flow !== false) {
      const still = () => phase === 'fb' && i === at && fb.isConnected;
      autoT = setTimeout(() => whenQuiet().then(() => { if (!still()) return; fb.classList.add('auto'); autoT = setTimeout(() => { if (still()) next(); }, 1000); }), trans ? 1200 : 800);
    }
    const mb = $('#mineBtn', fb);
    if (mb) mb.onclick = () => { acceptAlt(it.card, res.given); grade(it.card, true); raised.add(it.card.id); failed.delete(it.card.id); right++; xp += 2; addXp(2); $('#lx', v).textContent = xp; ctx.updHeader(true); if (items[items.length - 1].again && items[items.length - 1].card === it.card) { items.pop(); total = items.length; } const c = it.card, g = res.given; toast('Gespeichert. Diese Antwort zählt ab jetzt als richtig.', 6000, ['Rückgängig', () => { dropAlt(c, g); toast('Zurückgenommen. Die Antwort zählt nicht mehr als richtig.'); }]); next(); };
  }
  let autoT = 0;
  function next() { clearTimeout(autoT); if (phase !== 'fb') return; fb.classList.remove('show'); mood('focus'); i++; if (i >= items.length) end(); else show(); }
  function end() {
    const secs = Math.round((Date.now() - t0) / 1000), acc = Math.round(right / Math.max(tried, 1) * 100);
    addXp(plan.bonus); xp += plan.bonus; if (plan.node) completeNode(plan.node[0], plan.node[1]); if (plan.mark) markDone(plan.mark);
    ctx.updHeader(true); flush(); stopSay(); addTime(secs);
    dispatchEvent(new CustomEvent('palabra:done', { detail: { src: 'lesson', kind: sess.kind, tag: sess.tag, acc, miss: [...failed] } }));
    const pl = plan.plan ? planOf() : null, mins = Math.round(timeToday() / 60);
    const nx = nextLesson(), goalHit = xpToday() >= S.prefs.goal && xpToday() - xp < S.prefs.goal;
    const low = plan.test && acc < 50;   // ehrlich bleiben: unter der Hälfte ist ein Test nicht „geschafft“
    const msg = plan.test ? (acc >= 80 ? 'Test bestanden. Diese Einheit sitzt.' : low ? 'Da wackelt noch viel. Die schwierigen Aufgaben kommen beim Wiederholen wieder, mach den Test danach noch einmal.' : 'Geschafft. Was noch wackelt, kommt in den nächsten Tagen wieder.') : acc === 100 ? 'Ohne einen einzigen Fehler!' : 'Was noch wackelt, kommt beim Wiederholen wieder dran.';
    $('.bar i', v).style.width = '100%';
    v.innerHTML = `<div class="end"><div class="stage" data-mascot="duo"></div><h1>${esc(plan.test ? 'Test' : 'Runde')} <span class="swash">${low ? 'beendet' : 'geschafft!'}</span></h1><p class="lead">${esc(msg)}${goalHit ? ' Und dein Tagesziel ist erreicht.' : ''}</p>
      <div class="stats"><div class="stat"><b class="dot-num">+${xp}</b><span class="k">XP</span></div><div class="stat"><b class="dot-num">${acc}%</b><span class="k">richtig</span></div><div class="stat"><b class="dot-num">${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</b><span class="k">Minuten</span></div></div>
      ${pl ? `<div class="day-box"><p><b>${pl.todo.length ? `Heute ${pl.doneToday} von ${pl.ids.length} neuen ${course().kind === 'qa' ? 'Aufgaben' : 'Wörtern'}` : 'Heutige Portion geschafft!'}</b> · ${mins} von ${PLAN_MIN} Minuten</p><span class="meter"><i style="width:${Math.min(100, Math.round(pl.doneToday / Math.max(pl.ids.length, 1) * 100))}%"></i></span></div>` : ''}
      <div class="end-btns">${pl ? `<button class="btn big" id="morePlan">${pl.todo.length ? 'Nächste Runde' : 'Noch eine Runde festigen'}</button>` : ''}${nx && plan.node ? `<button class="btn big" id="more">Nächste Lektion</button>` : ''}<a class="btn big ${(nx && plan.node) || pl ? 'ghost' : ''}" href="#${plan.node ? 'pfad' : back}">${plan.node ? 'Zum Lernpfad' : pl ? 'Für jetzt genug' : back === 'test' ? 'Weiter im Plan' : 'Fertig'}</a></div></div>`;
    const mp = $('#morePlan', v); if (mp) mp.onclick = () => startSession({ kind: 'plan' });
    document.body.classList.remove('focus');
    fx.mascot.mount($('[data-mascot]', v)); mood('good'); setTimeout(() => { fx.mascot.react('happy'); if (!low) confetti(150); sfx.win(); }, 350);
    const m = $('#more', v); if (m) m.onclick = () => startSession({ kind: 'node', deck: nx.deck.id, i: nx.i });
  }
  checkBtn.onclick = () => { const r = cur.check(); if (r) finish(r); };
  hintBtn.onclick = async () => {
    const hs = typeof cur.hints === 'function' ? cur.hints() : cur.hints || [], h = $('.hints', lb);
    if (hintN >= hs.length) { toast('Mehr Tipps gibt es hier nicht. Du schaffst das!'); return; }
    let hint = hs[hintN]; const n = ++hintN;
    const row = document.createElement('div'); row.className = 'hint'; row.innerHTML = `${ic('bulb')}<div><small>Tipp ${n} von ${hs.length}</small><span></span></div>`; h.appendChild(row);
    const out = $('span', row);
    if (typeof hint === 'function') { out.textContent = 'Ladora überlegt …'; try { hint = await hint(); } catch (e) { hint = aiMsg(e) || 'Das hat gerade nicht geklappt.'; } }
    out.textContent = hint; fx.mascot.react('nod'); row.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
    $('span', hintBtn).textContent = hintN < hs.length ? `Tipp ${hintN + 1}` : 'Kein Tipp mehr'; hintBtn.disabled = hintN >= hs.length;
  };
  fb.addEventListener('click', e => { if (e.target.closest('#nextBtn')) next(); });
  const key = e => {
    if (!document.body.classList.contains('focus')) return;
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { if (phase === 'fb') { e.preventDefault(); next(); } else if (!checkBtn.disabled && checkBtn.style.display !== 'none') { e.preventDefault(); checkBtn.click(); } else if ($('.rule-ok', lb)) { e.preventDefault(); $('.rule-ok', lb).click(); } }
    if (phase !== 'answer' || e.target.closest('input,textarea')) return;
    if ($('.deck', lb)) {
      if (e.key === 'ArrowRight') $('[data-a=yes]', lb).click();
      if (e.key === 'ArrowLeft') $('[data-a=no]', lb).click();
      if (e.key === ' ') { e.preventDefault(); const c = $('.deck .fcard:last-child', lb); c && c.classList.toggle('flipped'); }
    }
    if (/^[1-9]$/.test(e.key)) { const o = $$('.opts .opt', lb)[+e.key - 1]; o && o.click(); }
  };
  addEventListener('keydown', key); ctx.cleanup(() => { removeEventListener('keydown', key); stopSay(); document.body.classList.remove('focus'); flush(); });
  show();
}

// Manche Einheiten fragen mit ihrem Titel („Leiter, Halbleiter oder Isolator?“) und zeigen auf der Karte nur den Begriff („Kupfer“).
// Dann gehört der Titel als Frage über die Aufgabe, sonst fehlt in gemischten Runden der Zusammenhang.
export const ctxQ = (c, deck) => deck && deckKind(deck) === 'qa' && !deck.ask && /\?\s*$/.test(deck.title) && !/[?:=…]\s*$/.test(c.f) && !/___|\?/.test(c.f) ? deck.title : '';
// Thema über jeder Frage in Fragen-Fächern („Question Tags“, „used to“): sagt, worum es geht, auch in gemischten Runden.
// Entfällt, wenn die Überschrift schon die Frage der Einheit ist (ctxQ).
const topicOf = (c, deck) => { const dk = (c.deck && deckById(c.deck)) || deck; return dk && deckKind(dk) === 'qa' && !ctxQ(c, dk) ? dk.title : ''; };
const topicTag = (c, deck) => { const t = topicOf(c, deck); return t ? `<span class="label q-topic">${esc(t)}</span>` : ''; };
/* ---------- Tipps ---------- */
const initials = s => solution(s).split(' ').map(w => { const m = w.match(/[\p{L}\p{N}]/u); return m ? w.slice(0, w.indexOf(m[0]) + 1) + '…' : w; }).join(' ');
const iniHint = s => { const ini = initials(s); return (/\s/.test(ini.trim()) ? 'Anfangsbuchstaben: ' : 'Anfangsbuchstabe: ') + ini; };
const pattern = s => solution(s).replace(/[\p{L}\p{N}]/gu, (ch, k, str) => (k === 0 || /[\s¿¡\/]/.test(str[k - 1])) ? ch : '_').replace(/_/g, '_ ');
function aiHint(card, deck) {
  return async () => {
    const lang = LANGNAME[course(deck.course).lang] || 'Spanisch';
    const r = await askJson(`Du hilfst einem deutschsprachigen Schüler beim Vokabellernen (${lang}). Wort: "${solution(card.f)}" bedeutet auf Deutsch "${card.b}".\nGib einen kurzen Merk-Tipp, ohne die Lösung zu verraten: ein englisches Wort, das ähnlich klingt oder dasselbe bedeutet, und eine Eselsbrücke in einem deutschen Satz.\nAntworte nur mit JSON: {"en": "englisches Wort", "tip": "Eselsbrücke auf Deutsch, höchstens 18 Wörter"}`, { modelTier: 'quick' });
    const en = String(r && r.en || '').slice(0, 60), tip = String(r && r.tip || '').slice(0, 200);
    if (en) setHint(card, en + (tip ? ' · ' + tip : ''));
    return (en ? `Auf Englisch: ${en}. ` : '') + tip;
  };
}
function hintsFor(card, deck, mode) {                    // mode: 'f' = die fremdsprachige Seite ist gesucht, 'b' = die deutsche
  const qa = deckKind(deck) === 'qa', hs = [];
  if (qa) { hs.push('Die Antwort beginnt mit: ' + initials(card.b)); if (card.ex) hs.push(card.ex); return hs; }
  if (mode === 'f') hs.push(iniHint(card.f));
  const en = hintOf(card);
  if (en) hs.push('Auf Englisch: ' + en); else if (has.sample) hs.push(aiHint(card, deck));
  if (mode === 'f') hs.push('Muster: ' + pattern(card.f));
  return hs;
}

/* ---------- Die Übungstypen ---------- */
const sayBtn = (text, lang, cls = '') => canSay() ? `<button class="say ${cls}" data-say="${esc(text)}" data-lang="${lang}" aria-label="Anhören">${ic('speaker')}</button>` : '';
function writeBox(box, api, lang, placeholder, multi) {
  const w = document.createElement('div'); w.className = 'write';
  w.innerHTML = multi ? `<textarea class="field" id="inp" rows="2" placeholder="${esc(placeholder)}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea>` : `<input class="field" id="inp" type="text" placeholder="${esc(placeholder)}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done">`;
  box.appendChild(w); const inp = $('#inp', w); const bar = charBar(lang, inp); if (bar) box.appendChild(bar);
  glowField(inp); inp.addEventListener('input', () => api.ready(inp.value.trim().length > 0));
  if (matchMedia('(hover:hover)').matches) setTimeout(() => inp.focus({ preventScroll: true }), 80);
  return inp;
}
const others = (card, deck, side, n, known = false) => {
  // „Schule“ ist el colegio und la escuela: das zweite Wort wäre auch richtig und darf nie als falsche Antwort dastehen
  const o = side === 'b' ? 'f' : 'b', qa = deckKind(deck) === 'qa', fits = c => c.id !== card.id && c[side] !== card[side] && (qa || norm(c[o]) !== norm(card[o]));
  const own = deck.cards.filter(fits); let pool = own.length >= n ? own : [...own, ...cardsOf(deck.course).filter(c => fits(c) && !own.some(o => o.id === c.id))];
  // Bei einem neuen Wort lieber bekannte Wörter als falsche Antworten: dann bleibt das neue übrig
  if (known) { const same = c => !!(deckById(c.deck) || {}).sent === !!deck.sent, all = [...pool, ...cardsOf(deck.course).filter(c => fits(c) && same(c) && !pool.some(o => o.id === c.id))], kn = shuffle(all.filter(c => !isNew(c))); if (kn.length >= n) pool = kn; else pool = [...kn, ...shuffle(pool.filter(c => !kn.includes(c)))]; const seen = new Set(), out = []; for (const c of pool) { if (!seen.has(c[side])) { seen.add(c[side]); out.push(c); } if (out.length >= n) break; } return out; }
  const seen = new Set(), out = []; for (const c of shuffle(pool)) { if (!seen.has(c[side])) { seen.add(c[side]); out.push(c); } if (out.length >= n) break; } return out;
};
// Skizzen für Regel-Karten (Physik): Formeldreieck zum Antippen, Stromknoten
const OHM = { U: ['U = R · I', 'Spannung in Volt'], R: ['R = U / I', 'Widerstand in Ohm'], I: ['I = U / R', 'Stromstärke in Ampere'] };
const OHM_TIP = 'Tipp auf einen Buchstaben, um ihn zuzuhalten.';
export function figure(fig) {
  if (fig === 'ohm') return `<div class="fig ohm"><svg viewBox="0 0 240 190" aria-hidden="true"><path class="tri" d="M120 12 L228 178 L12 178 Z"/><path class="tri-l" d="M50 118 H190 M120 118 V178"/></svg>
    <button class="ohm-k" data-k="U" style="left:50%;top:40%">U</button><button class="ohm-k" data-k="R" style="left:33%;top:79%">R</button><button class="ohm-k" data-k="I" style="left:67%;top:79%">I</button></div>
    <p class="fig-out" aria-live="polite">${OHM_TIP}</p>`;
  if (fig === 'knoten') return `<div class="fig knoten"><svg viewBox="0 0 260 150" aria-hidden="true"><path class="w" d="M20 40 L130 75 M20 115 L130 75 M130 75 L240 75"/><path class="ar" d="M66 47 l12 7 -13 4 M66 104 l13 -3 -10 9 M188 69 l11 6 -11 6"/><circle cx="130" cy="75" r="7"/>
    <text x="34" y="28">3 A</text><text x="34" y="142">4 A</text><text x="196" y="62">7 A</text><text x="104" y="104">Knoten</text></svg></div><p class="fig-out">Zufluss 3 A + 4 A = Abfluss 7 A</p>`;
  if (fig === 'zeit') return `<ol class="fig zeit">${EPOCHEN.map(([n, y, s]) => `<li><b>${esc(n)}</b><span class="y">${esc(y.split(' (')[0])}${y.includes(' (') ? `<i class="heft">(${esc(y.split(' (')[1])}</i>` : ''}</span>${s ? `<small>${esc(s)}</small>` : ''}</li>`).join('')}</ol>`;
  return '';
}
export function wireFigure(box) {
  $$('.ohm-k', box).forEach(b => b.onclick = () => {
    const on = !b.classList.contains('on'), out = $('.fig-out', box);
    $$('.ohm-k', box).forEach(x => x.classList.remove('on'));
    if (on) { b.classList.add('on'); out.innerHTML = `<b>${esc(OHM[b.dataset.k][0])}</b> <span class="muted">${esc(OHM[b.dataset.k][1])}</span>`; sfx.flip(); } else out.textContent = OHM_TIP;
  });
}
const EX = {
  rule(box, api, it) {
    box.innerHTML = `<p class="ex-title">Regel-Karte</p>${coach('Kurz merken, bevor es losgeht.', 'ladora')}<div class="rule-card"><span class="label">${esc(it.deck.title)}</span><p>${esc(it.deck.rule)}</p></div>${figure(it.deck.fig)}<button class="btn block rule-ok">Verstanden</button>`;
    wireFigure(box);
    $('.rule-ok', box).onclick = () => api.done({ ok: true, skip: true, quiet: true });
    return { noCheck: true, check: () => null };
  },
  cards(box, api, it) {
    const qa = deckKind(it.deck) === 'qa', lang = course(it.deck.course).lang; let rest = it.cards.map(c => ({ ...c }));
    box.innerHTML = `<p class="ex-title">${qa ? 'Erst anschauen' : 'Neue Wörter'}</p><div class="deck"></div><p class="swipe-hint"><span class="touch-hint">Antippen dreht um. Nach rechts wischen: kann ich. Nach links: nochmal.</span><span class="kbd-hint">Leertaste dreht um. Pfeil rechts: kann ich. Pfeil links: nochmal.</span></p><div class="deck-btns"><button class="btn ghost" data-a="no">Nochmal</button><button class="btn blue" data-a="yes">Kann ich</button></div>`;
    const deck = $('.deck', box);
    function draw() {
      if (!rest.length) { api.done({ ok: true, skip: true, quiet: true }); return; }
      const deF = !qa && toFl();
      const flSide = c => `<span class="label">${qa ? esc(ctxQ(c, (c.deck && deckById(c.deck)) || it.deck) || topicOf(c, it.deck) || 'Aufgabe') : esc(LANGNAME[lang] || '')}</span><b class="${c.f.length > 26 ? 'long' : ''}">${esc(c.f)}</b>${qa ? '' : sayBtn(speakable(c.f), lang)}`;
      const deSide = c => `<span class="label">${qa ? 'Lösung' : 'Deutsch'}</span><b class="${c.b.length > 26 ? 'long' : ''}">${esc(c.b)}</b>${qa && c.ex ? `<small>${esc(c.ex)}</small>` : ''}`;
      const extra = c => `${!qa && hintOf(c) ? `<small>Englisch: ${esc(hintOf(c))}</small>` : ''}${!qa && c.ex ? `<small class="exs">${esc(c.ex)}</small>` : ''}`;
      deck.innerHTML = rest.slice(0, 3).map((c, i) => `<div class="fcard" style="--i:${i}"><div class="fc-in"><div class="fc-face front">${deF ? deSide(c) : flSide(c)}<span class="flip-hint">Antippen zum Umdrehen</span></div><div class="fc-face back">${deF ? flSide(c) : deSide(c)}${extra(c)}</div></div><span class="stamp yes">Kann ich</span><span class="stamp no">Nochmal</span></div>`).reverse().join('');
      bind(deck.lastElementChild);
    }
    function fly(el, dir) {
      el.style.transition = 'transform .42s cubic-bezier(.4,0,.2,1)'; el.style.transform = `translateX(${dir === 'yes' ? 140 : -140}%) rotate(${dir === 'yes' ? 22 : -22}deg)`;
      dir === 'yes' ? sfx.ok() : sfx.flip(); buzz(10);
      const c = rest.shift(); if (el.classList.contains('flipped') || el.dataset.seen) api.intro(c.id); if (dir === 'no' && !c.again) { c.again = true; rest.push(c); }
      setTimeout(draw, 280);
    }
    function bind(el) {
      // Ziehen darf überall auf der Karte beginnen, auch auf dem Lautsprecher. Erst ab einer echten Bewegung wird gezogen.
      let sx = 0, sy = 0, dx = 0, drag = false, moved = false, onSay = false, pid = 0;
      el.onpointerdown = e => { drag = true; moved = false; onSay = !!e.target.closest('.say'); sx = e.clientX; sy = e.clientY; dx = 0; pid = e.pointerId; };
      el.onpointermove = e => {
        if (!drag) return; dx = e.clientX - sx;
        if (!moved) { if (Math.abs(dx) < 7) return; moved = true; el.style.transition = 'none'; try { el.setPointerCapture(pid); } catch { } }
        el.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; el.style.setProperty('--yes', Math.max(0, Math.min(1, dx / 110))); el.style.setProperty('--no', Math.max(0, Math.min(1, -dx / 110)));
      };
      // Nur ein echtes Antippen dreht um. Bricht der Browser die Geste ab (senkrechtes Scrollen über die Karte), passiert nichts.
      el.onpointerup = el.onpointercancel = e => {
        if (!drag) return; drag = false; el.style.transition = ''; const tap = e.type === 'pointerup' && !moved && Math.abs(e.clientY - sy) < 12;
        if (e.type === 'pointerup' && moved && dx > 100) return fly(el, 'yes'); if (e.type === 'pointerup' && moved && dx < -100) return fly(el, 'no');
        el.style.transform = ''; el.style.setProperty('--yes', 0); el.style.setProperty('--no', 0);
        if (tap && !onSay) { el.classList.toggle('flipped'); sfx.flip(); }
      };
    }
    box.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && deck.lastElementChild) fly(deck.lastElementChild, b.dataset.a); });
    draw();
    return { noCheck: true, check: () => null };
  },
  choice(box, api, it, rev) {
    if (deckKind(it.deck) !== 'qa') rev = it.flip ? !toFl() : toFl();
    const qa = deckKind(it.deck) === 'qa', lang = course(it.deck.course).lang, c = it.card; let sel = -1;
    const ask = rev ? 'b' : 'f', ans = rev ? 'f' : 'b';
    const fresh = !qa && it.fresh, own = qa && String(c.en || '').includes('|') ? c.en.split('|').map(t => ({ f: t.trim(), b: t.trim() })) : null, opts = shuffle([c, ...(own || others(c, it.deck, ans, 3, fresh))]), a = opts.indexOf(c);
    const peek = fresh ? `<button class="peek" id="peek" aria-expanded="false"><span class="peek-q">Antippen für die Übersetzung</span><span class="peek-a" hidden>${esc(c[ans])}</span></button>` : '';
    box.innerHTML = `<p class="ex-title">${qa ? esc(ctxQ(c, it.deck) || 'Was ist richtig?') : rev ? `Wie heißt das auf ${LANGNAME[lang] || 'Spanisch'}?` : 'Was bedeutet das?'}</p>${coach(`${fresh ? '<span class="new-badge">Neues Wort</span>' : ''}${qa ? topicTag(c, it.deck) : ''}<div class="word ${c[ask].length > 22 ? 'long' : ''}">${!qa && !rev ? sayBtn(speakable(c.f), lang) : ''}<span>${esc(c[ask])}</span></div>${peek}`)}
      <div class="opts ${opts.every(o => o[ans].length < 26) ? 'two' : ''}">${opts.map((o, i) => `<button class="opt" data-i="${i}"><kbd>${i + 1}</kbd><span>${esc(o[ans])}</span></button>`).join('')}</div>`;
    const pk = $('#peek', box); if (pk) pk.onclick = () => { const open = pk.getAttribute('aria-expanded') !== 'true'; pk.setAttribute('aria-expanded', String(open)); $('.peek-a', pk).hidden = !open; $('.peek-q', pk).hidden = open; sfx.flip(); if (open && rev) say(speakable(c.f), { lang, rate: S.prefs.rate }); };
    box.addEventListener('click', e => { const o = e.target.closest('.opt'); if (!o || o.classList.contains('gone')) return; $$('.opt', box).forEach(x => x.classList.remove('sel')); o.classList.add('sel'); sel = +o.dataset.i; api.ready(true); });
    return {
      strong: qa, hints: () => { const hs = [() => { const wrong = $$('.opt', box).filter((o, i) => i !== a && !o.classList.contains('gone')); if (wrong.length > 1) { const w = wrong[0]; w.classList.add('gone'); if (sel === +w.dataset.i) { sel = -1; api.ready(false); } } return Promise.resolve('Eine falsche Antwort ist gestrichen.'); }]; const en = !qa && hintOf(c); if (en) hs.push('Auf Englisch: ' + en); else if (qa && c.ex) hs.push(c.ex); return hs; },
      check: () => { const ok = sel === a; $$('.opt', box)[a].classList.add('good'); if (!ok && sel >= 0) $$('.opt', box)[sel].classList.add('wrong'); return { ok, say: !qa && rev ? speakable(c.f) : '', sol: ok ? '' : (rev ? solution(c.f) : c[ans]) }; }
    };
  },
  choiceR(box, api, it) { return EX.choice(box, api, it, true); },
  pairs(box, api, it) {
    const lang = course(it.deck.course).lang, L = shuffle(it.cards), R = shuffle(it.cards); let pick = null, left = it.cards.length, miss = 0;
    box.innerHTML = `<p class="ex-title">Finde die Paare</p><div class="pairs"><div class="col">${L.map(p => `<button class="opt" data-k="${esc(p.id)}" data-s="l" data-say-own="${esc(speakable(p.f))}"><span>${esc(p.f)}</span></button>`).join('')}</div><div class="col">${R.map(p => `<button class="opt" data-k="${esc(p.id)}" data-s="r"><span>${esc(p.b)}</span></button>`).join('')}</div></div>`;
    box.addEventListener('click', e => {
      const o = e.target.closest('.opt'); if (!o || o.classList.contains('gone')) return;
      if (!pick || pick.dataset.s === o.dataset.s) { pick && pick.classList.remove('sel'); pick = o; o.classList.add('sel'); if (o.dataset.s === 'l' && deckKind(it.deck) === 'lang') say(o.dataset.sayOwn, { lang, rate: S.prefs.rate }); return; }
      if (pick.dataset.k === o.dataset.k) {
        [pick, o].forEach(x => { x.classList.remove('sel'); x.classList.add('good'); setTimeout(() => x.classList.add('gone'), 260); }); sfx.ok(); left--;
        if (!left) setTimeout(() => whenQuiet(4000).then(() => { if (box.isConnected) api.done({ ok: miss < 2, skip: false, grade: false }); }), 450);
      } else { miss++; [pick, o].forEach(x => { x.classList.remove('sel'); shake(x); }); sfx.bad(); }
      pick = null;
    });
    return { noCheck: true, check: () => null };
  },
  tiles(box, api, it) {
    const lang = course(it.deck.course).lang, c = it.card, de = !!it.de, side = de ? 'b' : 'f', sol = variants(c[side])[0].replace(/[¿?¡!.,]/g, m => m === '¿' || m === '¡' ? m : m).trim(), words = sol.split(' ');
    const want = Math.min(10, Math.max(8, words.length + 4)) - words.length, seenW = new Set(words.map(norm)), extra = [];
    for (const x of shuffle([...it.deck.cards, ...shuffle(cardsOf(it.deck.course))])) { if (extra.length >= want) break; if (x.id === c.id) continue; for (const w of variants(x[side])[0].split(' ')) { const n = norm(w); if (w && !seenW.has(n) && extra.length < want) { seenW.add(n); extra.push(w); } } }
    const pool = shuffle([...words, ...extra]).map((w, k) => ({ w, k })); let picked = [];
    box.innerHTML = `<p class="ex-title">Bau es auf ${de ? 'Deutsch' : LANGNAME[lang] || 'Spanisch'}</p>${coach(`<div class="word long">${de ? sayBtn(speakable(c.f), lang) : ''}<span>${esc(de ? c.f : c.b)}</span></div>`)}<div class="line-slots" id="ls" aria-label="Dein Satz"></div><div class="tiles" id="tp">${pool.map(p => `<button class="tile" data-k="${p.k}">${esc(p.w)}</button>`).join('')}</div>`;
    const ls = $('#ls', box), tp = $('#tp', box);
    const draw = () => { ls.innerHTML = picked.map(k => `<button class="tile in" data-k="${k}">${esc(pool.find(p => p.k === k).w)}</button>`).join('') || '<span class="ph">Tippe die Wörter in der richtigen Reihenfolge an</span>'; $$('.tile', tp).forEach(t => t.classList.toggle('used', picked.includes(+t.dataset.k))); api.ready(picked.length > 0); };
    box.addEventListener('click', e => { const t = e.target.closest('.tile'); if (!t) return; const k = +t.dataset.k; if (t.classList.contains('in')) picked = picked.filter(x => x !== k); else if (!picked.includes(k)) picked.push(k); sfx.flip(); draw(); });
    draw();
    return {
      strong: true, hints: () => ['Das erste Wort ist: ' + words[0], 'Der Satz hat ' + words.length + ' Wörter.'],
      check: () => { const given = picked.map(k => pool.find(p => p.k === k).w).join(' '); const r = judge(given, c, { de }); return { ...r, say: de ? '' : speakable(c.f), given: r.ok ? '' : given }; }
    };
  },
  hear(box, api, it) {
    const lang = course(it.deck.course).lang, c = it.card, text = speakable(c.f), opts = shuffle([c, ...others(c, it.deck, 'f', 3, true)]), a = opts.indexOf(c); let sel = -1;
    box.innerHTML = `<p class="ex-title">Was hörst du?</p>${coach('Hör gut zu und tipp an, was ich sage.')}<div class="listen-row"><button class="say big" id="p1" aria-label="Abspielen">${ic('speaker')}</button><button class="say" id="p2" aria-label="Langsam abspielen">${ic('turtle')}</button></div>
      <div class="opts ${opts.every(o => solution(o.f).length < 26) ? 'two' : ''}">${opts.map((o, i) => `<button class="opt" data-i="${i}"><kbd>${i + 1}</kbd><span>${esc(solution(o.f))}</span></button>`).join('')}</div>${cantBtn('listen')}`;
    const p1 = $('#p1', box); p1.onclick = () => say(text, { lang, rate: S.prefs.rate, btn: p1 });
    $('#p2', box).onclick = e => say(text, { lang, rate: S.prefs.rate * .7, btn: e.currentTarget });
    setTimeout(() => { if (p1.isConnected) say(text, { lang, rate: S.prefs.rate, btn: p1 }); }, 450);
    box.addEventListener('click', e => { const o = e.target.closest('.opt'); if (!o) return; $$('.opt', box).forEach(x => x.classList.remove('sel')); o.classList.add('sel'); sel = +o.dataset.i; api.ready(true); });
    return { hints: () => ['Bedeutung: ' + c.b], check: () => { const ok = sel === a; $$('.opt', box)[a].classList.add('good'); if (!ok && sel >= 0) $$('.opt', box)[sel].classList.add('wrong'); return { ok, sol: ok ? '' : solution(c.f) }; } };
  },
  listen(box, api, it) {
    const lang = course(it.deck.course).lang, c = it.card, text = speakable(c.f);
    box.innerHTML = `<p class="ex-title">Hör zu und schreib mit</p>${coach('Ich sage es dir vor. Schreib auf, was du hörst.')}<div class="listen-row"><button class="say big" id="p1" aria-label="Abspielen">${ic('speaker')}</button><button class="say" id="p2" aria-label="Langsam abspielen">${ic('turtle')}</button></div>`;
    setTimeout(() => box.insertAdjacentHTML('beforeend', cantBtn('listen')), 0);
    const inp = writeBox(box, api, lang, `Auf ${LANGNAME[lang] || 'Spanisch'} schreiben …`, text.length > 28);
    const p1 = $('#p1', box);
    p1.onclick = () => say(text, { lang, rate: S.prefs.rate, btn: p1 });
    $('#p2', box).onclick = e => say(text, { lang, rate: S.prefs.rate * .7, btn: e.currentTarget });
    setTimeout(() => { if (p1.isConnected) say(text, { lang, rate: S.prefs.rate, btn: p1 }); }, 450);
    return { strong: true, hints: () => ['Auf Deutsch heißt das: ' + c.b, iniHint(c.f)], check: () => { const r = judge(inp.value, c); return { ...r, given: r.ok ? '' : inp.value, note: r.note || (r.ok ? '' : '') }; } };
  },
  type(box, api, it) {
    const qa = deckKind(it.deck) === 'qa', lang = course(it.deck.course).lang, c = it.card, de = !qa && !toFl(), q = qa || de ? c.f : c.b;
    box.innerHTML = `<p class="ex-title">${qa ? esc(ctxQ(c, it.deck) || 'Schreib die Antwort') : de ? 'Schreib es auf Deutsch' : `Schreib es auf ${LANGNAME[lang] || 'Spanisch'}`}</p>${coach(`${qa ? topicTag(c, it.deck) : ''}<div class="word ${q.length > 22 ? 'long' : ''}">${de ? sayBtn(speakable(c.f), lang) : ''}<span>${esc(q)}</span></div>`)}`;
    const inp = writeBox(box, api, qa || de ? (it.deck.course === 'ma' ? 'en' : it.deck.course === 'ph' ? 'ph' : 'de') : lang, 'Deine Antwort', false);
    if (it.deck.course === 'ma') inp.inputMode = 'text';
    box.insertAdjacentHTML('beforeend', cantBtn('write'));
    return { strong: true, hints: () => de ? [iniHint(c.b), ...hintsFor(c, it.deck, 'b')] : hintsFor(c, it.deck, 'f'), check: () => { const r = judge(inp.value, c, { qa, de }); return { ...r, say: qa ? '' : speakable(c.f), given: r.ok ? '' : inp.value }; } };
  },
  fix(box, api, it) {
    const lang = course(it.deck.course).lang, c = it.card;
    box.innerHTML = `<p class="ex-title">Finde den Fehler und schreib es richtig</p>${coach(`<div class="word long wrong-sample"><span>${esc(c.f)}</span></div>`, 'ladora')}`;
    const inp = writeBox(box, api, lang, 'Richtig geschrieben', false);
    box.insertAdjacentHTML('beforeend', cantBtn('write'));
    return { strong: true, hints: () => [c.ex || 'Achte auf Akzente und Großschreibung.', 'Anfang: ' + initials(c.b)], check: () => { const r = judge(inp.value, c, { qa: true, strict: true }); return { ...r, given: r.ok ? '' : inp.value }; } };
  },
  speak(box, api, it) {
    const lang = course(it.deck.course).lang, c = it.card, text = speakable(c.f); let heard = '', pend = '', session = null, rated = null;
    const mic = has.dictation;
    box.innerHTML = `<p class="ex-title">Sprich es laut nach</p>${coach(mic ? 'Hör erst zu. Dann drück auf das Mikro und sprich nach.' : 'Hör zu und sprich es laut nach. Danach sagst du mir, wie es geklappt hat.')}<div class="word ${text.length > 22 ? 'long' : ''}">${sayBtn(text, lang)}<span>${esc(text)}</span></div><p class="muted center">${esc(c.b)}</p>
      ${mic ? `<button class="mic" id="mic" aria-label="Aufnahme starten">${ic('mic')}</button><p class="heard" id="heard" aria-live="polite"></p>` : `<div class="self"><button class="btn ghost" data-r="0">Nochmal üben</button><button class="btn green" data-r="1">Hat geklappt</button></div><p class="note">Dieser Browser kann hier keine Sprache erkennen. Darum bewertest du dich selbst.</p>`}${cantBtn('speak')}`;
    setTimeout(() => { const b = $('.say', box); if (b && b.isConnected) say(text, { lang, rate: S.prefs.rate, btn: b }); }, 400);
    if (mic) {
      const btn = $('#mic', box), out = $('#heard', box);
      const stop = () => { if (session) { session.stop(); } };
      btn.onclick = () => {
        if (session) { stop(); return; }
        stopSay(); heard = ''; out.textContent = 'Ich höre zu …';
        pend = ''; session = dictate({ lang, onPartial: t => { out.textContent = (heard + ' ' + t).trim() || 'Ich höre zu …'; if (t && t !== '…') { pend = t; api.ready(true); } }, onFinal: t => { pend = ''; heard = (heard + ' ' + t).trim(); out.textContent = heard; api.ready(true); if (plain(heard).length >= plain(text).length * .8) stop(); },
          onState: (st, why) => { btn.classList.toggle('rec', st === 'listening' || st === 'starting'); if (st === 'idle') { session && session.off(); session = null; if (!heard && pend) { heard = pend.trim(); out.textContent = heard; api.ready(true); } if (heard) return; if (why === 'not_granted') { out.textContent = 'Mikrofon nicht erlaubt. Du kannst die Übung überspringen.'; api.ready(true); } else if (why === 'unavailable') { out.textContent = 'Diktat ist für diese Sprache gerade nicht verfügbar.'; api.ready(true); } else if (why && why.startsWith('ai_')) { out.textContent = aiMsg({ code: why.slice(3), reason: 'gemini' }) || 'Das habe ich nicht verstanden. Tipp nochmal auf das Mikro.'; } else if (!heard) out.textContent = 'Nichts gehört. Tipp nochmal auf das Mikro.'; } } });
        if (!session) { out.textContent = 'Das Mikrofon ist hier nicht verfügbar.'; api.ready(true); }
      };
    } else box.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; rated = b.dataset.r === '1'; api.done({ ok: rated, skip: !rated, quiet: !rated, sol: '' }); });
    return {
      noCheck: !mic, strong: false,
      check: () => {
        if (!heard && pend) heard = pend.trim(); if (session) { session.off(); session.stop(); session = null; }
        if (!heard) return { ok: true, skip: true, quiet: true };
        const tw = plain(text).split(' '), hw = plain(heard).split(' '); const hit = tw.filter(w => hw.includes(w)).length, score = Math.round(hit / tw.length * 100);
        return { ok: score >= 60, note: `Verstanden habe ich: „${heard}“. ${score} % der Wörter passen.`, sol: score >= 60 ? '' : text };
      }
    };
  }
};
document.addEventListener('click', e => { const s = e.target.closest('[data-say]'); if (s) { e.stopPropagation(); e.preventDefault(); say(s.dataset.say, { lang: s.dataset.lang || course().lang, rate: S.prefs.rate, btn: s }); } }, true);
