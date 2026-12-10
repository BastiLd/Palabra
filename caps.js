// Brücke zu dem, was die Umgebung kann: KI fragen, über Geräte hinweg speichern, vorlesen, diktieren.
// In der Claude-Ansicht kommt das über window.claude. Fehlt etwas (z. B. am eigenen Server), läuft die App ohne diese Funktion weiter.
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
export const DEFAULT_MODEL = 'gemini-3.8-flash';
export const geminiKey = () => { try { return localStorage.getItem(KEYK) || ''; } catch { return ''; } };
export const geminiModel = () => { try { return localStorage.getItem(MODELK) || DEFAULT_MODEL; } catch { return DEFAULT_MODEL; } };
export let aiSource = '';   // 'claude', 'gemini' oder ''
const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
function gemini(key) {
  async function call(input, opts = {}, json = false) {
    const msgs = Array.isArray(input) ? input : [{ role: 'user', content: String(input) }];
    const contents = msgs.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(m.content) }] }));
    if (opts.images && opts.images.length) {
      const last = contents[contents.length - 1];
      for (const img of opts.images) last.parts.push({ inline_data: { mime_type: img.type || 'image/jpeg', data: await b64(img) } });
    }
    const gc = { thinkingConfig: { thinkingLevel: opts.modelTier === 'quick' ? 'low' : 'medium' } };
    if (json) gc.responseMimeType = 'application/json';
    const model = geminiModel(), url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const post = body => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body), signal: opts.signal });
    let r;
    try {
      r = await post({ contents, generationConfig: gc });
      if (r.status === 400) { const t = await r.clone().text(); if (/thinking/i.test(t)) { delete gc.thinkingConfig; r = await post({ contents, generationConfig: gc }); } }
    } catch (e) { if (e && e.name === 'AbortError') throw { code: 'cancelled' }; throw { code: 'network' }; }
    if (!r.ok) {
      let msg = ''; try { msg = (await r.json()).error.message || ''; } catch { }
      if (r.status === 429) throw { code: 'rate_limited', reason: 'gemini' };
      if (r.status === 401 || r.status === 403 || /api key/i.test(msg)) throw { code: 'bad_key' };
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
  const s = key ? gemini(key.trim()) : null;
  ns.sample = s; ns.limits = s ? { images: { maxCount: 4 } } : null; has.sample = !!s; has.images = !!s; aiSource = s ? 'gemini' : '';
  P.sample = Promise.resolve(s); emit();
}
export async function testKey() { const s = await P.sample; if (!s) throw { code: 'unavailable' }; const r = await s.json('Antworte nur mit JSON: {"ok": true}', { modelTier: 'quick' }); return !!(r && r.ok); }

// iOS spielt Sprachausgabe nur ab, wenn die erste davon aus einer Berührung kam. Darum einmal stumm „freischalten“.
export function unlockSpeech() {
  try { if (!('speechSynthesis' in window) || unlockSpeech.done) return; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); unlockSpeech.done = true; } catch { }
}
export function initCaps() {
  document.addEventListener('pointerdown', unlockSpeech, { once: true, passive: true });
  P.sample = use('sample').then(async s => {
    if (s) aiSource = 'claude';
    else { const k = geminiKey(); if (k) { s = gemini(k); aiSource = 'gemini'; } }
    ns.sample = s; has.sample = !!s; has.images = false;
    if (s) { try { const l = await s.limits(); ns.limits = l; has.images = !!(l && l.images); } catch { } }
    emit(); return s;
  });
  P.tts = use('tts').then(t => { ns.tts = t; has.tts = !!t; emit(); return t; });
  P.dictation = use('dictation').then(d => { d = d || webDictation(); ns.dictation = d; has.dictation = !!d; emit(); return d; });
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
  if (c === 'bad_key') return 'Google hat den Gemini-Schlüssel abgelehnt. Prüf ihn unter Profil.';
  if (c === 'bad_model') return 'Dieses Gemini-Modell gibt es für deinen Schlüssel nicht. Stell unter Profil das Modell zurück.';
  if (c === 'network') return 'Keine Verbindung zur KI. Prüf dein Internet und probier es nochmal.';
  if (c === 'images_unavailable') { has.images = false; emit(); return 'Bilder können hier nicht an die KI geschickt werden. Füge den Text ein oder tippe die Wörter ab.'; }
  if (c === 'cancelled') return '';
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
export function say(text, { lang = 'es', rate = 1, btn, onend } = {}) {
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
    const u = new SpeechSynthesisUtterance(text), full = VOICE[lang] || lang; u.lang = full; u.rate = Math.max(.4, Math.min(1.3, rate * .92));
    const vs = speechSynthesis.getVoices(); const v = vs.find(v => v.lang === full) || vs.find(v => v.lang && v.lang.startsWith(lang)); if (v) u.voice = v;
    u.onend = u.onerror = () => { if (id === sayId) done(); else done(); };
    setTimeout(done, 2500 + text.length * 110);
    speechSynthesis.speak(u);
  } catch { done(); }
}

/* ---------- Diktieren (Sprache zu Text) ---------- */
// Außerhalb von Claude (z. B. GitHub Pages) nimmt die App die Spracherkennung des Browsers: Safari am iPhone, Chrome und Edge am PC.
const LANGS = { es: 'es-ES', en: 'en-GB', de: 'de-DE' };
function webDictation() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  const subs = { p: new Set(), f: new Set(), s: new Set() }, on = k => fn => { subs[k].add(fn); return () => subs[k].delete(fn); };
  const fire = (k, e) => subs[k].forEach(f => { try { f(e); } catch { } });
  let rec = null;
  return {
    onPartial: on('p'), onFinal: on('f'), onState: on('s'),
    start(o = {}) {
      return new Promise((res, rej) => {
        try { rec && rec.abort(); } catch { }
        const r = rec = new SR(); let why = '';
        r.lang = LANGS[o.language] || o.language || 'es-ES'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
        r.onstart = () => { fire('s', { state: 'listening' }); res(); };
        r.onresult = ev => {
          let part = '';
          for (let i = ev.resultIndex; i < ev.results.length; i++) { const x = ev.results[i]; if (x.isFinal) fire('f', { text: x[0].transcript }); else part += x[0].transcript; }
          if (part) fire('p', { text: part });
        };
        r.onerror = ev => { why = ev.error === 'not-allowed' || ev.error === 'service-not-allowed' ? 'not_granted' : ev.error === 'language-not-supported' ? 'unavailable' : ev.error === 'no-speech' || ev.error === 'aborted' ? '' : 'upstream_error'; if (why === 'not_granted') rej({ code: 'not_granted' }); };
        r.onend = () => { if (rec === r) rec = null; fire('s', { state: 'idle', reason: why || undefined }); };
        fire('s', { state: 'starting' });
        try { r.start(); } catch { rej({ code: 'upstream_error' }); }
      });
    },
    stop() { try { rec && rec.stop(); } catch { } return Promise.resolve(); },
  };
}

// Muss direkt aus einem Klick heraus aufgerufen werden. Gibt null zurück, wenn es hier kein Diktat gibt (z. B. am iPhone).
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
