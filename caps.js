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
  if (actx && actx.state === 'suspended') actx.resume().catch(() => { });
  try { if (!('speechSynthesis' in window) || unlockSpeech.done) return; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); unlockSpeech.done = true; } catch { }
}
export function initCaps() {
  audioMode('playback');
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
let ttsOff = false, sayId = 0;
export const canSay = () => !!ns.tts || (!ttsOff && 'speechSynthesis' in window);
export function stopSay() {
  sayId++;
  try { ns.tts && ns.tts.active && ns.tts.active() && ns.tts.stop().catch(() => { }); } catch { }
  try { window.speechSynthesis && speechSynthesis.cancel(); } catch { }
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
export function say(text, { lang = 'es', rate = 1, btn, onend } = {}) {
  let wasBusy = false; try { wasBusy = !!(window.speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending)); } catch { }
  stopSay(); const id = sayId; text = String(text || '').replace(/[_…]+/g, ' ').trim();
  let fin = false;
  const done = () => { if (fin) return; fin = true; btn && btn.classList.remove('playing'); onend && onend(); };
  if (!text) { done(); return; }
  btn && btn.classList.add('playing');
  if (ns.tts) {
    ns.tts.speak(text.slice(0, 1900), { language: lang, rate: Math.max(.7, Math.min(1.5, rate)) }).then(done, e => {
      if (e && (e.code === 'not_granted' || e.code === 'unavailable')) { ns.tts = null; has.tts = false; ttsOff = true; emit(); }
      done();
    });
    return;
  }
  if (ttsOff || !('speechSynthesis' in window)) { done(); return; }
  try {
    audioMode('playback');
    // Kurze Wörter („la“, „el día“) noch etwas langsamer, sonst sind sie vorbei, bevor man hinhört
    const short = text.split(/\s+/).length <= 2, u = new SpeechSynthesisUtterance(text), full = VOICE[lang] || lang;
    u.lang = full; u.volume = 1; u.pitch = 1; u.rate = Math.max(.45, Math.min(1.2, rate * .82 * (short ? .9 : 1)));
    const v = pickVoice(lang); if (v) { u.voice = v; u.lang = v.lang.replace('_', '-'); }
    u.onend = u.onerror = () => done();
    setTimeout(done, 3000 + text.length * 140);
    // Direkt nach einem Abbruch verschluckt Safari den Anfang: kurz warten, bis die alte Ausgabe wirklich weg ist
    const go = () => { if (id !== sayId) return done(); try { speechSynthesis.resume(); speechSynthesis.speak(u); } catch { done(); } };
    if (wasBusy) setTimeout(go, 90); else go();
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
        const finish = async () => {
          if (done) return; done = true; cur = null;
          try { proc.disconnect(); src.disconnect(); } catch { } stream.getTracks().forEach(t => t.stop()); audioMode('playback');
          if (!spoke) { fire('s', { state: 'idle' }); return; }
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
          const thr = Math.max(.012, (nf ? floor / nf : 0) * 3);
          if (rms > thr) { spoke = true; last = now; }
          if ((spoke && now - last > 1200) || (!spoke && now - t0 > 8000) || now - t0 > 15000) finish();
        };
        src.connect(proc); proc.connect(ctx.destination);
        cur = { finish }; fire('s', { state: 'listening' }); res();
      });
    },
    stop() { cur && cur.finish(); return Promise.resolve(); },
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
        const r = rec = new SR(); let why = '', got = false, lastPart = '';
        r.lang = LANGS[o.language] || o.language || 'es-ES'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
        r.onstart = () => { fire('s', { state: 'listening' }); res(); };
        r.onresult = ev => {
          let part = '';
          for (let i = ev.resultIndex; i < ev.results.length; i++) { const x = ev.results[i]; if (x.isFinal) { got = true; fire('f', { text: x[0].transcript }); } else part += x[0].transcript; }
          if (part) { lastPart = part; fire('p', { text: part }); }
        };
        r.onerror = ev => { why = ev.error === 'not-allowed' ? 'not_granted' : ev.error === 'language-not-supported' ? 'unavailable' : ev.error === 'no-speech' || ev.error === 'aborted' ? '' : 'web_failed'; };
        r.onend = () => { if (rec === r) rec = null; if (!got && lastPart.trim()) { got = true; why = ''; fire('f', { text: lastPart.trim() }); } fire('s', { state: 'idle', reason: why || undefined, web: true, got }); };
        fire('s', { state: 'starting' });
        try { r.start(); } catch { rej({ code: 'upstream_error' }); }
      });
    },
    stop() { try { rec && rec.stop(); } catch { } return Promise.resolve(); },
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
  return { stop: () => { try { return d.stop().catch(() => { }); } catch { return Promise.resolve(); } }, off: () => { offs.forEach(f => { try { f(); } catch { } }); offs = []; } };
}

/* ---------- Speicher über Geräte hinweg ---------- */
export async function cloud() { const db = await P.db; return db ? { db, uid: ns.uid } : null; }
export async function myFirstName() {
  try { const u = await P.user; const me = u && u.me ? await u.me() : null; const n = me && (me.name || me.displayName) || ''; return String(n).trim().split(/\s+/)[0] || ''; } catch { return ''; }
}
