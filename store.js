// Alles, was die App sich merkt: Einstellungen, Fortschritt je Karte, eigene Einheiten, Termine.
// Gespeichert wird sofort im Browser und, wo möglich, im eigenen Claude-Konto, damit iPhone und PC denselben Stand haben.
import { ENGLISCH } from './englisch.js';
import { ENGLISCH_GRAMMATIK } from './englisch-grammatik.js';
import { COURSES, STARTER } from './data.js';
import { PACK, SEED } from './content.js';
import { TEST_ES } from './spanisch-test.js';
import { PHYSIK } from './physik.js';
import { MUSIK } from './musik.js';
import { BW } from './bw.js';
import { cloud } from './caps.js';

const KEY = 'palabra.v3', DAY = 86400000;
export const dayNo = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / DAY);
export const iso = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const isoToDay = s => { const [y, m, d] = String(s).split('-').map(Number); return dayNo(new Date(y, (m || 1) - 1, d || 1, 12)); };
export const uid = p => p + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 7);
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); };
const clone = o => JSON.parse(JSON.stringify(o));

function fixedDeck(d, src) {
  const seen = {};
  return { id: d.id, course: d.course, group: d.group || '', title: d.title, sub: d.sub || '', tag: d.tag || (src === 'starter' ? 'Beispiel' : ''), kind: d.kind || null, ask: d.ask || '', rule: d.rule || '', sent: !!d.sent, mc: !!d.mc, fig: d.fig || '', src, fixed: true,
    // Umformulierte Fragen behalten ihren Lernstand: { was: 'alte Frage' } am Ende der Karte hält die alte Kennung
    cards: d.cards.map(c => { const o = c.find(x => x && typeof x === 'object') || {}, str = x => typeof x === 'string' ? x : ''; let id = d.id + ':' + hash(o.was || c[0]); if (seen[id]) id += '-' + (seen[id]++); else seen[id] = 1; return { id, f: c[0], b: c[1], en: str(c[2]), ex: str(c[3]), exb: str(c[4]) }; }) };
}
const BASE = [...PACK.map(d => fixedDeck(d, 'pack')), ...TEST_ES.map(d => fixedDeck(d, 'pack')), ...ENGLISCH.map(d => fixedDeck(d, 'pack')), ...ENGLISCH_GRAMMATIK.map(d => fixedDeck(d, 'pack')), ...STARTER.filter(d => d.course !== 'es').map(d => fixedDeck(d, 'starter')), ...PHYSIK.map(d => fixedDeck(d, 'pack')), ...MUSIK.map(d => fixedDeck(d, 'pack')), ...BW.map(d => fixedDeck(d, 'pack'))];

export const S = {
  prefs: { style: 'aquarell', sound: true, rate: 1, goal: 30, me: '', course: 'es', captions: true, strict: false, dir: 'de', t: 0 },
  days: {}, best: {}, hw: clone(SEED.hw), goals: clone(SEED.goals), ups: [], done: { day: '', ids: {}, n: 0 },
  dd: {}, hidden: {}, my: [], gone: {}, prog: {}, alt: {}, t: 0, pt: 0, seen: false, unsynced: false
};
(function load() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (o) { for (const k in S) if (o[k] !== undefined) S[k] = (k === 'prefs') ? { ...S.prefs, ...o.prefs } : o[k]; }
    else { const old = JSON.parse(localStorage.getItem('palabra.v1') || 'null'); if (old) { if (old.style) S.prefs.style = old.style; if (old.sound === false) S.prefs.sound = false; } }
  } catch { }
  if (S.done.day !== iso()) S.done = { day: iso(), ids: {}, n: 0 };
})();
function saveLocal() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } }

/* ---------- Kurse, Einheiten, Karten ---------- */
export const course = (id = S.prefs.course) => COURSES.find(c => c.id === id) || COURSES[0];
export const decks = (cid = S.prefs.course) => [...BASE.filter(d => !S.hidden[d.id]), ...S.my].filter(d => !cid || d.course === cid);
export const deckById = id => BASE.find(d => d.id === id) || S.my.find(d => d.id === id) || null;
export const deckKind = d => d.kind || course(d.course).kind;      // 'lang' = Vokabeln, 'qa' = Frage und Antwort
export const cardsOf = (cid = S.prefs.course) => decks(cid).flatMap(d => d.cards.map(c => ({ ...c, deck: d.id })));
export const P = id => S.prog[id] || [0, 0, 0, 0, 0];               // [Stufe 0–5, fällig am Tag, richtig, falsch, letzter Fehler]
const IV = [0, 1, 2, 4, 8, 16];
export const isNew = c => !S.prog[c.id];
export const isDue = c => !!S.prog[c.id] && P(c.id)[1] <= dayNo();
export const isSure = c => P(c.id)[0] >= 4;
export const missedLately = c => P(c.id)[4] >= dayNo() - 6 && P(c.id)[3] > 0;
export function grade(card, ok) {
  const p = [...P(card.id)], d = dayNo();
  if (ok) { p[0] = Math.min(5, p[0] + 1); p[2]++; p[1] = d + IV[p[0]]; }
  else { p[0] = Math.max(0, Math.min(p[0], 2) - 1); p[3]++; p[1] = d; p[4] = d; }
  S.prog[card.id] = p; touch('prog');
}
export function acceptAlt(card, text) { (S.alt[card.id] = S.alt[card.id] || []).push(String(text).slice(0, 120)); touch('prog'); }
export function dropAlt(card, text) { const l = S.alt[card.id]; if (!l) return; const k = l.lastIndexOf(String(text).slice(0, 120)); if (k < 0) return; l.splice(k, 1); if (!l.length) delete S.alt[card.id]; touch('prog'); }
export const altsOf = card => S.alt[card.id] || [];
export const dueCards = cid => cardsOf(cid).filter(isDue).sort((a, b) => P(a.id)[1] - P(b.id)[1]);
export const stats = cid => { const cs = cardsOf(cid); return { total: cs.length, seen: cs.filter(c => !isNew(c)).length, sure: cs.filter(isSure).length, due: cs.filter(isDue).length }; };

/* ---------- Lernpfad: aus jeder Einheit werden Lektionen zu je fünf Karten, dazwischen Wiederholungen, am Ende ein Test ---------- */
export function nodes(deck) {
  const n = deck.cards.length, per = 5, out = [];
  let chunks = Math.max(1, Math.ceil(n / per)); if (chunks > 1 && n % per > 0 && n % per < 3) chunks--;
  for (let i = 0; i < chunks; i++) {
    const a = i * per, b = i === chunks - 1 ? n : a + per;
    out.push({ k: 'lesson', n: i + 1, a, b });
    if (i % 3 === 2 && i < chunks - 1) out.push({ k: 'review', b });
  }
  out.push({ k: 'test' });
  return out;
}
export const doneOf = d => Math.min(S.dd[d.id] || 0, nodes(d).length);
export function nextLesson(cid = S.prefs.course) {
  const ds = decks(cid), goal = S.goals.find(g => g.course === cid && isoToDay(g.date) >= dayNo());
  const order = goal ? [...ds.filter(d => goal.decks.includes(d.id)), ...ds.filter(d => !goal.decks.includes(d.id))] : ds;
  for (const d of order) { const ns = nodes(d), i = doneOf(d); if (i < ns.length) return { deck: d, i, node: ns[i], total: ns.length }; }
  return null;
}
export function completeNode(deck, i) {
  if (i >= (S.dd[deck.id] || 0)) { S.dd[deck.id] = i + 1; S.done.n = (S.done.n || 0) + 1; }
  markDone('lesson');
}

/* ---------- XP, Tagesziel, Streak ---------- */
export const xpTotal = () => Object.values(S.days).reduce((a, b) => a + b, 0);
export const xpToday = () => S.days[iso()] || 0;
export function addXp(n) { if (n > 0) { S.days[iso()] = (S.days[iso()] || 0) + n; touch(); } }
export function streak() {
  let n = 0; const d = new Date();
  if (!S.days[iso(d)]) d.setDate(d.getDate() - 1);
  while (S.days[iso(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function markDone(id) { if (S.done.day !== iso()) S.done = { day: iso(), ids: {}, n: 0 }; if (!S.done.ids[id]) { S.done.ids[id] = 1; touch(); } }
export const isDone = id => S.done.day === iso() && !!S.done.ids[id];

/* ---------- Lernziel bis zu einem Termin ---------- */
export function goalInfo(g) {
  const ds = g.decks.map(deckById).filter(d => d && !S.hidden[d.id]);
  const total = ds.reduce((a, d) => a + nodes(d).length, 0), done = ds.reduce((a, d) => a + doneOf(d), 0);
  const words = ds.reduce((a, d) => a + d.cards.length, 0), sure = ds.reduce((a, d) => a + d.cards.filter(c => !isNew(c)).length, 0);
  const days = isoToDay(g.date) - dayNo(), left = total - done;
  const today = S.done.day === iso() ? (S.done.n || 0) : 0;
  const perDay = days > 0 ? Math.ceil((left + today) / days) : left + today;
  return { total, done, left, days, perDay, today, words, sure };
}
export const fmtDate = s => { try { return new Date(s + 'T12:00').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }); } catch { return s; } };
export const fmtShort = s => { try { return new Date(s + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' }); } catch { return s; } };

/* ---------- Eigene Einheiten ---------- */
export function addDeck({ course: c, title, sub = '', tag = '', src = 'manuell', kind = null, rule = '', sent = false, cards = [] }) {
  const d = { id: uid('d'), course: c, group: 'Meine Einheiten', title: String(title).slice(0, 80), sub: String(sub).slice(0, 140), tag, src, kind, rule, sent: !!sent, cards: [], t: Date.now() };
  cards.forEach(x => d.cards.push({ id: uid('c'), f: String(x.f || '').slice(0, 200), b: String(x.b || '').slice(0, 200), en: String(x.en || '').slice(0, 120), ex: String(x.ex || '').slice(0, 240), exb: String(x.exb || '').slice(0, 240) }));
  S.my.push(d); touch(d.id); return d;
}
export function addCard(deck, x) { if (deck.fixed) return null; const c = { id: uid('c'), f: x.f, b: x.b, en: x.en || '', ex: x.ex || '', exb: x.exb || '' }; deck.cards.push(c); touch(deck.id); return c; }
export function updateCard(deck, id, x) { const c = deck.cards.find(c => c.id === id); if (!c || deck.fixed) return; Object.assign(c, x); touch(deck.id); }
export function removeCard(deck, id) { if (deck.fixed) return; deck.cards = deck.cards.filter(c => c.id !== id); delete S.prog[id]; touch(deck.id); }
export function removeDeck(id) {
  const d = deckById(id); if (!d) return;
  if (d.fixed) S.hidden[id] = Date.now();
  else { S.my = S.my.filter(x => x.id !== id); S.gone[id] = Date.now(); dropRemote('deck-' + id); }
  S.goals.forEach(g => g.decks = g.decks.filter(x => x !== id)); touch();
}
export function restoreHidden() { S.hidden = {}; touch(); }
export function setHint(card, en) { const d = deckById(card.deck); if (!d) return; if (d.fixed) { (S.alt['en:' + card.id] = [String(en).slice(0, 160)]); touch('prog'); } else updateCard(d, card.id, { en: String(en).slice(0, 160) }); }
export const hintOf = card => String(card.en || '').includes('|') ? '' : card.en || (S.alt['en:' + card.id] || [])[0] || '';

/* ---------- Speichern und Abgleich ---------- */
let C = null, known = false, st = 'lokal', timer = 0; const dirty = new Set(), chain = {}, subs = new Set();
export const syncState = () => st;
export const onSync = f => { subs.add(f); return () => subs.delete(f); };
const setSt = s => { if (st !== s) { st = s; subs.forEach(f => { try { f(s); } catch { } }); } };
export function touch(what) {
  const now = Date.now(); S.unsynced = true;
  if (what === 'prog') { S.pt = now; dirty.add('prog'); }
  else if (what === 'prefs') { S.prefs.t = now; S.t = now; dirty.add('main'); }
  else { S.t = now; dirty.add('main'); if (what) { const d = S.my.find(x => x.id === what); if (d) { d.t = now; dirty.add('deck-' + what); } } }
  saveLocal();
  // In einer Lernrunde oder einem Spiel höchstens alle 25 Sekunden in die Cloud schreiben. Am Ende der Runde wird sofort gespeichert.
  if (typeof document !== 'undefined' && document.body && document.body.classList.contains('focus')) { if (!timer) timer = setTimeout(flush, 25000); return; }
  clearTimeout(timer); timer = setTimeout(flush, what === 'prog' ? 7000 : 3500);
}
const col = () => C.db.collection('data/users/' + C.uid);
const mainDoc = () => clone({ v: 3, t: S.t, prefs: S.prefs, days: S.days, best: S.best, hw: S.hw, goals: S.goals, ups: S.ups, done: S.done, dd: S.dd, hidden: S.hidden, gone: S.gone, seen: S.seen, my: Object.fromEntries(S.my.map(d => [d.id, d.t || 0])) });
const progDoc = () => clone({ t: S.pt, p: S.prog, alt: S.alt });
function write(id, data) { chain[id] = (chain[id] || Promise.resolve()).then(() => col().doc(id).set(data)); return chain[id]; }
function dropRemote(id) { if (C && known) { chain[id] = (chain[id] || Promise.resolve()).then(() => col().doc(id).delete()).catch(() => { }); } }
export async function flush() {
  clearTimeout(timer); timer = 0;
  if (!C) return; if (!known) { await pull(); if (!known) return; }
  const todo = [...dirty]; dirty.clear(); if (!todo.length) return;
  setSt('speichert');
  for (const id of todo) {
    try {
      if (id === 'main') await write(id, mainDoc());
      else if (id === 'prog') await write(id, progDoc());
      else { const d = S.my.find(x => 'deck-' + x.id === id); if (d) await write(id, { t: d.t || 0, deck: clone(d) }); }
    } catch (e) { dirty.add(id); chain[id] = Promise.resolve(); setSt(e && e.code === 'quota_exceeded' ? 'voll' : 'offline'); return; }
  }
  S.unsynced = dirty.size > 0; saveLocal(); setSt('synchron');
}
const lower = { match: 1, memory: 1 };
export const betterScore = (k, a, b) => a == null ? b : b == null ? a : (lower[k] ? Math.min(a, b) : Math.max(a, b));
const timeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), ms))]);
let pulling = null, remoteChanged = null;
export function pull() {
  if (!C) return Promise.resolve();
  if (pulling) return pulling;
  pulling = (async () => {
    let changed = false;
    try {
      const [m, p] = await timeout(Promise.all([col().doc('main').get(), col().doc('prog').get()]), 10000);
      if ((!m.exists && m.metadata && m.metadata.fromCache) || (!p.exists && p.metadata && p.metadata.fromCache)) { setSt('offline'); return; }
      if (m.exists) {
        const R = m.data() || {};
        for (const k in (R.days || {})) if ((R.days[k] || 0) > (S.days[k] || 0)) { S.days[k] = R.days[k]; changed = true; }
        for (const k in (R.best || {})) { const b = betterScore(k, S.best[k], R.best[k]); if (b !== S.best[k]) { S.best[k] = b; changed = true; } }
        for (const k in (R.dd || {})) if ((R.dd[k] || 0) > (S.dd[k] || 0)) { S.dd[k] = R.dd[k]; changed = true; }
        if (((R.prefs && R.prefs.t) || 0) > (S.prefs.t || 0)) { S.prefs = { ...S.prefs, ...R.prefs }; changed = true; }
        if ((R.t || 0) > (S.t || 0)) {
          S.hw = clone(R.hw || []); S.goals = clone(R.goals || []); S.ups = clone(R.ups || []); S.hidden = clone(R.hidden || {}); S.seen = S.seen || !!R.seen;
          if (R.done && R.done.day === iso()) S.done = { day: iso(), ids: { ...S.done.ids, ...(R.done.ids || {}) }, n: Math.max(S.done.n || 0, R.done.n || 0) };
          S.t = R.t; changed = true;
        }
        Object.assign(S.gone, R.gone || {});
        const before = S.my.length; S.my = S.my.filter(d => !S.gone[d.id]); if (S.my.length !== before) changed = true;
        for (const [id, t] of Object.entries(R.my || {})) {
          if (S.gone[id]) continue; const loc = S.my.find(d => d.id === id);
          if (!loc || (loc.t || 0) < t) {
            const ds = await timeout(col().doc('deck-' + id).get(), 10000);
            if (ds.exists && ds.data() && ds.data().deck) { const d = clone(ds.data().deck); S.my = S.my.filter(x => x.id !== id); S.my.push(d); changed = true; }
          }
        }
        S.my.forEach(d => { if (!(R.my || {})[d.id] || (R.my[d.id] || 0) < (d.t || 0)) { dirty.add('deck-' + d.id); dirty.add('main'); } });
        if ((S.t || 0) > (R.t || 0)) dirty.add('main');
      } else if (S.unsynced) { dirty.add('main'); S.my.forEach(d => dirty.add('deck-' + d.id)); }
      if (p.exists) {
        const R = p.data() || {}; let localNewer = false;
        for (const [id, r] of Object.entries(R.p || {})) { const l = S.prog[id]; if (!l || (r[2] + r[3]) > (l[2] + l[3])) { S.prog[id] = [...r]; changed = true; } else if ((l[2] + l[3]) > (r[2] + r[3])) localNewer = true; }
        for (const id in S.prog) if (!(R.p || {})[id]) localNewer = true;
        for (const [id, a] of Object.entries(R.alt || {})) { const l = S.alt[id] || []; const m2 = [...new Set([...l, ...a])]; if (m2.length !== l.length) { S.alt[id] = m2; changed = true; } }
        if (localNewer) dirty.add('prog');
      } else if (Object.keys(S.prog).length) dirty.add('prog');
      known = true; saveLocal(); setSt('synchron');
      if (dirty.size) { clearTimeout(timer); timer = setTimeout(flush, 600); }
      if (changed && remoteChanged) remoteChanged();
    } catch (e) { setSt('offline'); }
  })().finally(() => { pulling = null; });
  return pulling;
}
export async function initSync(onRemote) {
  remoteChanged = onRemote;
  C = await cloud(); if (!C) { setSt('lokal'); return; }
  setSt('lädt'); await pull();
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else pull(); });
}
export async function resetAll() {
  const keep = { style: S.prefs.style, me: S.prefs.me };
  try { localStorage.removeItem(KEY); } catch { }
  if (C && known) { for (const id of ['main', 'prog', ...S.my.map(d => 'deck-' + d.id)]) { try { await col().doc(id).delete(); } catch { } } }
  try { localStorage.setItem(KEY, JSON.stringify({ prefs: { ...S.prefs, ...keep, t: Date.now() }, seen: true })); } catch { }
}
export { COURSES };
