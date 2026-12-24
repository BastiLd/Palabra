// Brücke zu dem, was die Umgebung kann: KI fragen, über Geräte hinweg speichern, vorlesen, diktieren.
// In der Claude-Ansicht kommt das über window.claude. Fehlt etwas (z. B. am eigenen Server), läuft die App ohne diese Funktion weiter.
import { AI_PROXY, AI_KEY } from './config.js';
export const has = { sample: null, images: null, db: null, tts: null, dictation: null }; // null = noch unbekannt
const ns = {}, listeners = new Set();
export const onCaps = fn => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => [...listeners].forEach(f => { if (listeners.has(f)) try { f(has); } catch { } });

function use(name) {
  const c = window.claude;
  if (!c || typeof c.use !== 'function') return Promise.resolve(null);
  try { return Promise.resolve(c.use(name)).catch(() => null); } catch { return Promise.resolve(null); }
}
const P = {};

/* ---------- Eigener Gemini-Schlüssel (für GitHub Pages und den eigenen Server) ---------- */
// Der Schlüssel bleibt nur auf diesem Gerät (localStorage) und geht direkt an Google, an niemanden sonst.
const KEYK = 'palabra.gemini', MODELK = 'palabra.gemini.model';
export const DEFAULT_MODEL = 'gemini-3.5-flash-lite';   // im kostenlosen Kontingent mit Abstand die meisten Anfragen pro Tag
export const geminiKey = () => { try { return localStorage.getItem(KEYK) || ''; } catch { return ''; } };
export const geminiModel = () => { try { return localStorage.getItem(MODELK) || DEFAULT_MODEL; } catch { return DEFAULT_MODEL; } };
export let aiSource = '';   // 'claude', 'gemini' oder ''
const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
// Gemeinsamer Zugang aus config.js: Zwischenserver (ohne Schlüssel im Browser) oder ein fest eingetragener Schlüssel
const PROXY = String(AI_PROXY || '').trim().replace(/\/+$/, ''), SHARED_KEY = String(AI_KEY || '').trim();
export const sharedAi = () => !!(PROXY || SHARED_KEY);
export const usingShared = () => aiSource === 'gemini' && !geminiKey() && sharedAi();
function gemini(key) {
  async function call(input, opts = {}, json = false) {
    const msgs = Array.isArray(input) ? input : [{ role: 'user', content: String(input) }];
    const contents = msgs.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(m.content) }] }));
    if (opts.audio) contents[contents.length - 1].parts.push({ inline_data: { mime_type: opts.audio.type || 'audio/wav', data: await b64(opts.audio) } });
    if (opts.images && opts.images.length) {
      const last = contents[contents.length - 1];
      for (const img of opts.images) last.parts.push({ inline_data: { mime_type: img.type || 'image/jpeg', data: await b64(img) } });
    }
    const gc = { thinkingConfig: { thinkingLevel: opts.modelTier === 'quick' ? 'low' : 'medium' } };
    if (json) gc.responseMimeType = 'application/json';
    // Ohne eigenen Schlüssel: über den Zwischenserver (der hängt den Schlüssel an) oder mit dem gemeinsamen Schlüssel
    const viaProxy = !key && !!PROXY, k = key || SHARED_KEY, model = geminiModel(), url = `${viaProxy ? PROXY : 'https://generativelanguage.googleapis.com'}/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const post = body => fetch(url, { method: 'POST', headers: viaProxy ? { 'content-type': 'application/json' } : { 'content-type': 'application/json', 'x-goog-api-key': k }, body: JSON.stringify(body), signal: opts.signal });
    let r;
    try {
      r = await post({ contents, generationConfig: gc });
      if (r.status === 400) { const t = await r.clone().text(); if (/thinking/i.test(t)) { delete gc.thinkingConfig; r = await post({ contents, generationConfig: gc }); } }
    } catch (e) { if (e && e.name === 'AbortError') throw { code: 'cancelled' }; throw { code: 'network' }; }
    if (!r.ok) {
      let msg = ''; try { msg = (await r.json()).error.message || ''; } catch { }
      if (r.status === 429) throw { code: 'rate_limited', reason: key ? 'gemini' : 'shared' };
      if (r.status === 401 || r.status === 403 || /api key/i.test(msg)) throw { code: 'bad_key', shared: !key };
      if (r.status === 413) throw { code: 'prompt_too_large' };
      if (r.status === 404) throw { code: 'bad_model', msg };
      if (r.status === 400 && /token|too large|exceed/i.test(msg)) throw { code: 'prompt_too_large' };
      throw { code: 'upstream_error', msg };
    }
    const d = await r.json(), c = d.candidates && d.candidates[0];
    if (!c) throw { code: d.promptFeedback && d.promptFeedback.blockReason ? 'refused' : 'empty_completion' };
    const text = ((c.content && c.content.parts) || []).filter(p => !p.thought && typeof p.text === 'string').map(p => p.text).join('').trim();
    if (!text) throw { code: c.finishReason === 'SAFETY' ? 'refused' : 'empty_completion' };
    if (!json) return text;
    try { return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { throw { code: 'invalid_json' }; }
  }
  const s = (input, opts) => call(input, opts, false);
  s.json = (input, opts) => call(input, opts, true);
  s.limits = async () => ({ images: { maxCount: 4 } });
  return s;
}
// Neuen Schlüssel setzen (leer = entfernen). Wirkt sofort, ohne Neuladen.
export function setGeminiKey(key, model) {
  try { key ? localStorage.setItem(KEYK, key.trim()) : localStorage.removeItem(KEYK); } catch { }
  try { model && model.trim() && model.trim() !== DEFAULT_MODEL ? localStorage.setItem(MODELK, model.trim()) : localStorage.removeItem(MODELK); } catch { }
  if (aiSource === 'claude') return;
  const s = key ? gemini(key.trim()) : sharedAi() ? gemini('') : null;
  ns.sample = s; ns.limits = s ? { images: { maxCount: 4 } } : null; has.sample = !!s; has.images = !!s; aiSource = s ? 'gemini' : '';
  P.sample = Promise.resolve(s);
  if (ns.web) { ns.dictation = ns.web.available() ? ns.web : null; has.dictation = !!ns.dictation; }
  emit();
}
export async function testKey() { const s = await P.sample; if (!s) throw { code: 'unavailable' }; const r = await s.json('Antworte nur mit JSON: {"ok": true}', { modelTier: 'quick' }); return !!(r && r.ok); }

// iOS spielt Sprachausgabe nur ab, wenn die erste davon aus einer Berührung kam. Darum einmal stumm „freischalten“.
export function unlockSpeech() {
  if (!isIOS) audioCtx();
  if (actx && actx.state === 'suspended') actx.resume().catch(() => { });
  try { if (!('speechSynthesis' in window) || unlockSpeech.done) return; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); unlockSpeech.done = true; } catch { }
}
export function initCaps() {
  audioMode('playback'); try { window.speechSynthesis && speechSynthesis.getVoices(); } catch { }   // Stimmenliste früh laden
  document.addEventListener('pointerdown', unlockSpeech, { once: true, passive: true });
  P.sample = use('sample').then(async s => {
    if (s) aiSource = 'claude';
    else { const k = geminiKey(); if (k || sharedAi()) { s = gemini(k); aiSource = 'gemini'; } }
    ns.sample = s; has.sample = !!s; has.images = false;
    if (s) { try { const l = await s.limits(); ns.limits = l; has.images = !!(l && l.images); } catch { } }
    emit(); return s;
  });
  P.tts = use('tts').then(t => { ns.tts = t; has.tts = !!t; emit(); return t; });
  P.dictation = Promise.all([use('dictation'), P.sample]).then(([d]) => { if (!d) { const w = webDictation(); d = w && w.available() ? w : null; ns.web = w; } ns.dictation = d; has.dictation = !!d; emit(); return d; });
  P.user = use('user');
  P.db = Promise.all([use('db'), P.user]).then(async ([db, user]) => {
    let uid = null; try { uid = user ? await user.id() : null; } catch { }
    ns.db = db && uid ? db : null; ns.uid = uid; has.db = !!ns.db; emit(); return ns.db;
  });
}

/* ---------- KI ---------- */
const GONE = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed', 'unavailable'];
export async function ask(input, opts = {}) { const s = await P.sample; if (!s) throw { code: 'unavailable' }; return s(input, opts); }
export async function askJson(input, opts = {}) { const s = await P.sample; if (!s) throw { code: 'unavailable' }; return s.json(input, opts); }
export async function imageLimits() { await P.sample; return (ns.limits && ns.limits.images) || null; }
// Macht aus einem Fehler einen Satz für den Bildschirm. Leerer Text heißt: nichts anzeigen.
export function aiMsg(e) {
  const c = e && e.code;
  if (GONE.includes(c)) { has.sample = false; has.images = false; emit(); return 'Die KI ist noch nicht eingerichtet. Trag unter Profil deinen Gemini-Schlüssel ein.'; }
  if (c === 'bad_key') return e.shared ? 'Der gemeinsame KI-Zugang wurde abgelehnt. Sag in der Klassengruppe Bescheid, oder trag im Profil einen eigenen Gemini-Schlüssel ein.' : 'Google hat den Gemini-Schlüssel abgelehnt. Prüf ihn unter Profil.';
  if (c === 'bad_model') return 'Dieses Gemini-Modell gibt es für deinen Schlüssel nicht. Stell unter Profil das Modell zurück.';
  if (c === 'network') return 'Keine Verbindung zur KI. Prüf dein Internet und probier es nochmal.';
  if (c === 'images_unavailable') { has.images = false; emit(); return 'Bilder können hier nicht an die KI geschickt werden. Füge den Text ein oder tippe die Wörter ab.'; }
  if (c === 'cancelled') return '';
  if (c === 'rate_limited' && e.reason === 'shared') return 'Das gemeinsame KI-Kontingent ist gerade aufgebraucht. Probier es in ein paar Minuten nochmal, oder trag im Profil einen eigenen Gemini-Schlüssel ein.';
  if (c === 'rate_limited' && e.reason === 'gemini') return 'Dein Gemini-Kontingent ist gerade aufgebraucht. Warte eine Minute und probier es nochmal.';
  if (c === 'rate_limited') return e.reason === 'usage_limit' ? 'Dein Claude-Limit ist gerade erreicht. Probier es später nochmal.' : 'Gerade zu viele Anfragen. Warte kurz und probier es nochmal.';
  if (c === 'session_expired') return 'Bitte melde dich bei Claude neu an und probier es dann nochmal.';
  if (c === 'image_rejected') return 'Diese Datei konnte nicht gelesen werden. Probier ein Foto als JPG oder PNG oder ein PDF.';
  if (c === 'pdf_lib') return 'Der PDF-Leser konnte nicht geladen werden. Prüf deine Verbindung und probier es nochmal, oder lade ein Foto hoch.';
  if (c === 'empty_doc') return 'In dieser Datei habe ich keine lesbare Seite gefunden.';
  if (c === 'pdf_bad') return 'Dieses PDF konnte ich nicht öffnen. Exportiere es nochmal als PDF oder lade ein Foto der Seite hoch.';
  if (c === 'refused') return 'Das wollte die KI so nicht beantworten. Probier ein anderes Blatt oder einen anderen Text.';
  if (c === 'invalid_json' || c === 'empty_completion') return 'Die Antwort kam unvollständig an. Probier es nochmal, am besten mit weniger Seiten auf einmal.';
  if (c === 'prompt_too_large') return 'Das war zu viel auf einmal. Probier es mit weniger Text oder Seiten.';
  return 'Die Verbindung wurde unterbrochen. Probier es nochmal.';
}

/* ---------- Vorlesen ---------- */
let ttsOff = false, sayId = 0, cur = null, cutAt = -1e9, lastSound = -1e9;   // cur: was gerade gesprochen wird
const quietW = new Set(), speakL = new Set();
export const canSay = () => !!ns.tts || (!ttsOff && 'speechSynthesis' in window);
export const speaking = () => !!cur;
export const onSpeak = fn => { speakL.add(fn); return () => speakL.delete(fn); };
function setCur(x) {
  if (cur === x) return; if (cur && cur.btn) cur.btn.classList.remove('playing');
  const was = !!cur; cur = x; if (x && x.btn) x.btn.classList.add('playing');
  if (was !== !!x) speakL.forEach(f => { try { f(!!x); } catch { } });
  if (!x) [...quietW].forEach(f => f());
}
// Wartet, bis der Satz fertig gesprochen ist (höchstens max ms). Alles, was von selbst weitergeht, wartet hierauf, damit kein Wort abgeschnitten wird.
// Beginnt direkt danach schon die nächste Ansage (zum Beispiel „Nochmal anhören“), wird auch die noch abgewartet.
export const whenQuiet = (max = 12000) => !cur ? Promise.resolve() : new Promise(res => { const end = () => { clearTimeout(t); quietW.delete(f); res(); }, f = () => setTimeout(() => { if (!cur && quietW.has(f)) end(); }, 20), t = setTimeout(end, max); quietW.add(f); });
export function stopSay() {
  sayId++; queued = null; setCur(null);
  try { ns.tts && ns.tts.active && ns.tts.active() && ns.tts.stop().catch(() => { }); } catch { }
  try { if (window.speechSynthesis) { if (speechSynthesis.speaking || speechSynthesis.pending) cutAt = performance.now(); speechSynthesis.cancel(); } } catch { }
}
const VOICE = { es: 'es-ES', en: 'en-GB', de: 'de-DE' };
// Am iPhone bestimmt die „Audio-Sitzung“ die Lautstärke: nach einer Mikrofon-Aufnahme bliebe alles leise (Hörer-Modus).
// Darum außerhalb von Aufnahmen immer auf Wiedergabe stellen. Das spielt auch bei Stummschalter.
export const audioMode = t => { try { if (navigator.audioSession && navigator.audioSession.type !== t) navigator.audioSession.type = t; } catch { } };
// Stimme wählen: keine Spaß-Stimmen (Eddy, Flo, Grandma … nuscheln und sind schnell), lieber die hochwertigen.
const BAD_V = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Eddy|Flo|Fred|Good News|Grandma|Grandpa|Jester|Junior|Kathy|Organ|Ralph|Reed|Rocko|Sandy|Shelley|Superstar|Trinoids|Whisper|Wobble|Zarvox)\b/i;
const GOOD_V = { es: /^(Mónica|Monica|Marisol|Jorge|Paulina|Google español|Microsoft (Elvira|Alvaro|Helena))/i, en: /^(Daniel|Kate|Serena|Arthur|Martha|Google UK|Microsoft (Sonia|Ryan|Libby))/i, de: /^(Anna|Petra|Markus|Viktor|Google Deutsch|Microsoft (Katja|Conrad))/i };
const voiceCache = {};
try { window.speechSynthesis && speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', () => { for (const k in voiceCache) delete voiceCache[k]; }); } catch { }
export function pickVoice(lang, list) {
  const vs = list || speechSynthesis.getVoices(), full = (VOICE[lang] || lang).toLowerCase(), L = v => String(v.lang || '').replace('_', '-').toLowerCase();
  if (!list && voiceCache[lang]) return voiceCache[lang];
  const cand = vs.filter(v => L(v).startsWith(lang)); if (!cand.length) return null;
  const score = v => { const n = v.name + ' ' + (v.voiceURI || ''); return (BAD_V.test(v.name) ? -60 : 0) + (L(v) === full ? 20 : 0) + (/enhanced|premium|erweitert|natural|neural/i.test(n) ? 15 : 0) + (GOOD_V[lang] && GOOD_V[lang].test(v.name) ? 10 : 0) + (/siri/i.test(n) ? 6 : 0) + (/compact/i.test(n) ? -2 : 0); };
  const best = [...cand].sort((a, b) => score(b) - score(a))[0]; if (!list) voiceCache[lang] = best; return best;
}
// Grundtempo: die Stimmen reden von Haus aus so schnell wie Muttersprachler. Fremdsprachen darum deutlich langsamer.
const TEMPO = { es: .76, en: .78, de: .84 };
// Lange Texte in Häppchen aus ganzen Sätzen: Chrome bricht einzelne lange Ansagen nach etwa 15 Sekunden mittendrin ab
export function sayParts(text, max = 160) {
  if (text.length <= max) return [text];
  const out = []; let buf = '';
  const push = s => { if (buf && (buf + s).length > max && /\s$/.test(buf)) { out.push(buf.trim()); buf = ''; } buf += s; };
  (text.match(/[^.!?…]+[.!?…]*\s*|[.!?…]+\s*/g) || [text]).forEach(s => { if (s.length <= max) push(s); else (s.match(/[^,;:]+[,;:]*\s*|[,;:]+\s*/g) || [s]).forEach(p => p.length <= max ? push(p) : (p.match(/\S+\s*/g) || [p]).forEach(push)); });
  if (buf.trim()) out.push(buf.trim()); return out;
}
// Lautsprecher und Kopfhörer am PC schlafen nach ein paar Sekunden Stille ein und verschlucken dann den ersten Laut.
// Ein unhörbar leiser Ton weckt sie kurz vorher auf. Am iPhone nicht nötig.
function wake(ms) {
  if (isIOS || performance.now() - lastSound < 4000) return 0;
  const ctx = audioCtx(); if (!ctx || ctx.state !== 'running') return 0;
  try { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 40; g.gain.value = .0004; o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + ms / 1000); return 180; } catch { return 0; }
}
// delay: so lange warten, bevor es losgeht (zum Beispiel, bis der Richtig-Ton verklungen ist). onend kommt nur, wenn wirklich zu Ende gesprochen wurde.
// soft: fällt der laufenden Ansage nicht ins Wort, sondern kommt danach dran (bei mehreren nur die neueste). Für schnelle Spiele.
let queued = null;
export function say(text, { lang = 'es', rate = 1, btn, onend, delay = 0, soft = false } = {}) {
  if (soft && cur) { queued = [text, { lang, rate, btn, onend }]; return; }
  stopSay(); const id = sayId, me = { btn }; text = String(text || '').replace(/[_…]+/g, ' ').replace(/\s+/g, ' ').trim();
  const done = () => { if (me.fin) return; me.fin = true; clearTimeout(me.wd); if (id !== sayId) return; lastSound = performance.now(); const q = queued; queued = null; if (cur === me) setCur(null); onend && onend(); if (q && !cur) say(...q); };
  if (!text) { done(); return; }
  setCur(me);
  if (ns.tts) {
    const go = () => { if (id === sayId) ns.tts.speak(text.slice(0, 1900), { language: lang, rate: Math.max(.7, Math.min(1.5, rate)) }).then(done, e => {
      if (e && (e.code === 'not_granted' || e.code === 'unavailable')) { ns.tts = null; has.tts = false; ttsOff = true; emit(); }
      done();
    }); };
    if (delay) setTimeout(go, delay); else go();
    return;
  }
  if (ttsOff || !('speechSynthesis' in window)) { done(); return; }
  try {
    audioMode('playback');
    // Kurze Wörter („la“, „el día“) noch etwas langsamer, sonst sind sie vorbei, bevor man hinhört
    const short = text.split(' ').length <= 2, v = pickVoice(lang), r = Math.max(.45, Math.min(1.1, rate * (TEMPO[lang] || .8) * (short ? .92 : 1)));
    const parts = sayParts(text), est = 2500 + text.length * 95 / r + parts.length * 500; let left = parts.length;
    // me.us hält die Ansagen fest: Chrome räumt sie sonst manchmal weg, bevor sie sich fertig melden
    me.us = parts.map(p => {
      const u = new SpeechSynthesisUtterance(p); u.lang = VOICE[lang] || lang; u.volume = 1; u.pitch = 1; u.rate = r;
      if (v) { u.voice = v; u.lang = v.lang.replace('_', '-'); }
      let over = false; u.onend = u.onerror = () => { if (over) return; over = true; if (!--left) done(); }; return u;
    });
    // Notausgang, falls sich die Stimme nie fertig meldet. Solange sie noch redet, wird gewartet.
    const watch = (ms, n) => { me.wd = setTimeout(() => { if (me.fin || id !== sayId) return; if (n < 6 && speechSynthesis.speaking) watch(est / 5, n + 1); else done(); }, ms); };
    // Direkt nach einem Abbruch verschluckt der Browser den Anfang: kurz warten, bis die alte Ausgabe wirklich weg ist
    const pause = Math.max(delay, cutAt + 130 - performance.now(), wake(est + 500));
    const go = () => { if (id !== sayId) return; try { speechSynthesis.resume(); me.us.forEach(u => speechSynthesis.speak(u)); } catch { done(); } };
    watch(est + pause, 0);
    if (pause > 0) setTimeout(go, pause); else go();
  } catch { done(); }
}

/* ---------- Diktieren (Sprache zu Text) ---------- */
// Zwei Wege außerhalb von Claude:
// 1. Spracherkennung des Browsers (Chrome und Edge am PC).
// 2. Aufnehmen und von Gemini abschreiben lassen. Das nimmt die App am iPhone, und überall dann, wenn Weg 1 scheitert.
const LANGS = { es: 'es-ES', en: 'en-GB', de: 'de-DE' }, LNAME = { es: 'Spanisch', en: 'Englisch', de: 'Deutsch' };
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const canRecord = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (window.AudioContext || window.webkitAudioContext));
let actx = null, preferRec = isIOS;
function audioCtx() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  if (!actx) { try { actx = new AC(); } catch { return null; } }
  if (actx.state === 'suspended') actx.resume().catch(() => { });
  return actx;
}
// Float-Samples auf 16 kHz bringen und als WAV verpacken
function wav(chunks, rate) {
  const n = chunks.reduce((a, c) => a + c.length, 0), all = new Float32Array(n); let o = 0; chunks.forEach(c => { all.set(c, o); o += c.length; });
  const ratio = rate / 16000, len = Math.floor(n / ratio), pcm = new Int16Array(len);
  for (let i = 0; i < len; i++) { const v = all[Math.floor(i * ratio)]; pcm[i] = Math.max(-1, Math.min(1, v)) * 0x7fff; }
  const buf = new ArrayBuffer(44 + pcm.length * 2), d = new DataView(buf), w = (off, str) => [...str].forEach((ch, i) => d.setUint8(off + i, ch.charCodeAt(0)));
  w(0, 'RIFF'); d.setUint32(4, 36 + pcm.length * 2, true); w(8, 'WAVE'); w(12, 'fmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, 16000, true); d.setUint32(28, 32000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, pcm.length * 2, true);
  new Int16Array(buf, 44).set(pcm); return new Blob([buf], { type: 'audio/wav' });
}
function recEngine(fire) {
  let cur = null;
  return {
    start(o = {}) {
      return new Promise(async (res, rej) => {
        const ctx = audioCtx(); if (!ctx) return rej({ code: 'unavailable' });
        let stream; fire('s', { state: 'starting' }); audioMode('play-and-record');
        try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
        catch (e) { audioMode('playback'); fire('s', { state: 'idle', reason: 'not_granted' }); return rej({ code: 'not_granted' }); }
        const src = ctx.createMediaStreamSource(stream), proc = ctx.createScriptProcessor(4096, 1, 1), chunks = [], t0 = performance.now();
        let spoke = false, last = t0, floor = 0, nf = 0, done = false;
        const lang = o.language || 'es';
        const finish = async drop => {
          if (done) return; done = true; cur = null;
          try { proc.disconnect(); src.disconnect(); } catch { } stream.getTracks().forEach(t => t.stop()); audioMode('playback');
          if (!spoke || drop) { fire('s', { state: 'idle' }); return; }
          fire('p', { text: '…' });
          try {
            const s = ns.sample; if (!s || aiSource !== 'gemini') throw { code: 'unavailable' };
            const r = await s.json(`Schreib diese Sprachaufnahme wörtlich ab. Gesprochen wird vermutlich ${LNAME[lang] || lang}, von einem deutschsprachigen Schüler. Spricht er Deutsch, schreib Deutsch. Verbessere keine Fehler und übersetze nichts. Antworte nur mit JSON: {"text": "das Gesagte, oder leer, wenn nichts Verständliches gesagt wurde"}`, { audio: wav(chunks, ctx.sampleRate), modelTier: 'quick' });
            const t = String((r && r.text) || '').trim();
            if (t) fire('f', { text: t });
            fire('s', { state: 'idle' });
          } catch (e) { fire('s', { state: 'idle', reason: 'ai_' + ((e && e.code) || 'upstream_error') }); }
        };
        proc.onaudioprocess = ev => {
          if (done) return; const d = ev.inputBuffer.getChannelData(0); chunks.push(new Float32Array(d));
          let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] * d[i]; const rms = Math.sqrt(sum / (d.length / 4)), now = performance.now();
          if (now - t0 < 350) { floor += rms; nf++; return; }
          const thr = Math.max(.012, Math.min(.05, (nf ? floor / nf : 0) * 3));   // Deckel: wer sofort losredet, macht sonst sich selbst zum „Grundrauschen“
          if (rms > thr) { spoke = true; last = now; }
          // Beim Überlegen mitten im Satz nicht abwürgen: erst nach zwei Sekunden Stille ist Schluss
          if ((spoke && now - last > 2000) || (!spoke && now - t0 > 10000) || now - t0 > 30000) finish();
        };
        src.connect(proc); proc.connect(ctx.destination);
        cur = { finish }; fire('s', { state: 'listening' }); res();
      });
    },
    stop() { cur && cur.finish(); return Promise.resolve(); },
    cancel() { cur && cur.finish(true); return Promise.resolve(); },
  };
}
function webEngine(fire) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  let rec = null;
  return {
    start(o = {}) {
      return new Promise((res, rej) => {
        try { rec && rec.abort(); } catch { }
        const r = rec = new SR(); let why = '', got = false, lastPart = '', quiet = 0;
        // Am PC hören wir durch und beenden selbst nach zwei Sekunden Stille. Sonst schneidet Chrome bei der ersten kleinen Denkpause ab.
        const cont = !/Android/i.test(navigator.userAgent) && !isIOS, hush = ms => { if (!cont) return; clearTimeout(quiet); quiet = setTimeout(() => { try { r.stop(); } catch { } }, ms); };
        r.lang = LANGS[o.language] || o.language || 'es-ES'; r.interimResults = true; r.continuous = cont; r.maxAlternatives = 1;
        r.onstart = () => { hush(10000); fire('s', { state: 'listening' }); res(); };
        r.onresult = ev => {
          let part = ''; hush(2000);
          for (let i = ev.resultIndex; i < ev.results.length; i++) { const x = ev.results[i]; if (x.isFinal) { got = true; lastPart = ''; fire('f', { text: x[0].transcript }); } else part += x[0].transcript; }
          if (part) { lastPart = part; fire('p', { text: part }); }
        };
        r.onerror = ev => { why = ev.error === 'not-allowed' ? 'not_granted' : ev.error === 'language-not-supported' ? 'unavailable' : ev.error === 'no-speech' || ev.error === 'aborted' ? '' : 'web_failed'; };
        r.onend = () => { clearTimeout(quiet); if (rec === r) rec = null; if (lastPart.trim()) { got = true; fire('f', { text: lastPart.trim() }); } if (got) why = ''; fire('s', { state: 'idle', reason: why || undefined, web: true, got }); };
        fire('s', { state: 'starting' });
        try { r.start(); } catch { rej({ code: 'upstream_error' }); }
      });
    },
    stop() { try { rec && rec.stop(); } catch { } return Promise.resolve(); },
    cancel() { try { rec && rec.abort(); } catch { } return Promise.resolve(); },
  };
}
// Ein Diktat-Objekt mit derselben Form wie das von Claude
function webDictation() {
  const subs = { p: new Set(), f: new Set(), s: new Set() }, on = k => fn => { subs[k].add(fn); return () => subs[k].delete(fn); };
  let engine = null, opts = {};
  const useRec = () => canRecord() && aiSource === 'gemini';
  const fire = (k, e) => {
    // Scheitert die Spracherkennung des Browsers, übernimmt die Aufnahme mit Gemini (und bleibt dann dabei)
    if (k === 's' && e.state === 'idle' && e.web && (e.reason === 'web_failed' || e.reason === 'not_granted') && useRec()) { preferRec = true; engine = rec; rec.start(opts).catch(() => { }); return; }
    subs[k].forEach(f => { try { f(e); } catch { } });
  };
  const web = webEngine(fire), rec = recEngine(fire);
  if (!web && !canRecord()) return null;
  return {
    onPartial: on('p'), onFinal: on('f'), onState: on('s'),
    available: () => !!web || useRec(),
    start(o = {}) { opts = o; audioCtx(); engine = (preferRec || !web) && useRec() ? rec : web || (useRec() ? rec : null); if (!engine) return Promise.reject({ code: 'unavailable' }); return engine.start(o); },
    stop() { return engine ? engine.stop() : Promise.resolve(); },
    cancel() { return engine ? engine.cancel() : Promise.resolve(); },
  };
}

export function dictate({ lang, onPartial, onFinal, onState } = {}) {
  const d = ns.dictation; if (!d) return null;
  let offs = [];
  try {
    offs = [d.onPartial(e => onPartial && onPartial(e.text)), d.onFinal(e => onFinal && onFinal(e.text)), d.onState(e => onState && onState(e.state, e.reason))];
    d.start(lang ? { language: lang } : undefined).catch(e => {
      if (e && e.code === 'not_granted') { ns.dictation = null; has.dictation = false; emit(); }
      onState && onState('idle', (e && e.code) || 'upstream_error');
    });
  } catch { onState && onState('idle', 'upstream_error'); }
  // cancel verwirft die Aufnahme, stop wertet sie aus
  return { cancel: () => { try { return (d.cancel ? d.cancel() : d.stop()).catch(() => { }); } catch { return Promise.resolve(); } }, stop: () => { try { return d.stop().catch(() => { }); } catch { return Promise.resolve(); } }, off: () => { offs.forEach(f => { try { f(); } catch { } }); offs = []; } };
}

/* ---------- Speicher über Geräte hinweg ---------- */
export async function cloud() { const db = await P.db; return db ? { db, uid: ns.uid } : null; }
export async function myFirstName() {
  try { const u = await P.user; const me = u && u.me ? await u.me() : null; const n = me && (me.name || me.displayName) || ''; return String(n).trim().split(/\s+/)[0] || ''; } catch { return ''; }
}
