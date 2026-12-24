// Blatt hochladen: Foto, PDF oder Text. Die KI liest Vokabeln, Sätze und Hausübungen heraus, du prüfst die Liste und speicherst sie als Einheit.
import { S, COURSES, course, addDeck, touch, uid, iso, fmtShort, deckById, cardsOf } from './store.js';
import { $, $$, esc, ic, fx, mood, sfx, toast, openSheet, closeSheet, confetti } from './ui.js';
import { has, onCaps, askJson, aiMsg, imageLimits } from './caps.js';

// „wort = bedeutung“ pro Zeile, auch mit Tabulator, Semikolon oder Gedankenstrich getrennt
export function parseLines(text) {
  return String(text).split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => { const m = l.split(/\t+|\s*\|\s*|\s+[=–—-]\s+|\s*[=;]\s*|\s{3,}/); return m.length >= 2 ? { f: m[0].trim(), b: m.slice(1).join(', ').trim() } : null; }).filter(x => x && x.f && x.b);
}
const WD = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const PROMPT = () => `Du liest Schulunterlagen eines deutschsprachigen Schülers: Fotos oder Text von Heft, Buch oder Arbeitsblatt. Lies alles genau, auch Handschrift.
Antworte NUR mit JSON in genau dieser Form:
{"fach":"es","titel":"kurzer Titel, z. B. Unidad 3: Essen","karten":[{"f":"Begriff in der Fremdsprache, mit Artikel wie auf dem Blatt","b":"deutsche Bedeutung","en":"ähnliches oder gleichbedeutendes englisches Wort, wenn es beim Merken hilft","g":"Zwischenüberschrift auf dem Blatt"}],"saetze":[{"f":"ganzer Satz in der Fremdsprache","b":"deutsche Übersetzung"}],"hausuebung":[{"titel":"was zu tun ist","bis":"JJJJ-MM-TT oder leer"}],"hinweis":"ein kurzer Satz, falls etwas unleserlich war, sonst leer"}
Regeln:
- "fach" ist es (Spanisch), en (Englisch), de (Deutsch-Grammatik), ma (Mathe), ph (Physik), mu (Musik) oder bw (Betriebswirtschaft).
- Übernimm nur, was wirklich dasteht. Erfinde nichts dazu. Steht keine Übersetzung da, übersetze selbst ins Deutsche.
- Lies Listen vollständig und in der Reihenfolge des Blatts. Lass keinen Eintrag aus.
- "en" und "g" sind freiwillig. Lass "en" weg, wenn kein englisches Wort hilft. Gib "g" nur beim ersten Begriff nach einer neuen Zwischenüberschrift an und lass es sonst weg.
- In abgetipptem Text trennt das Zeichen | die Spalten einer Tabelle. Eine Zeile, die mit | beginnt oder kein | enthält, kann die Zeile davor fortsetzen.
- Bei Korrekturen (falsch → richtig) nimm nur die richtige Form.
- Bei Mathe oder Deutsch-Grammatik: "karten" mit f = Aufgabe oder Frage und b = Lösung, "en" bleibt leer.
- Einzelne Wörter und kurze Wendungen gehören zu "karten", ganze Sätze zu "saetze".
- Hausübungen und Termine (Test, Schularbeit, Vokabel-Check) gehören zu "hausuebung". Heute ist ${WD[new Date().getDay()]}, der ${iso()}. Rechne Angaben wie "nächsten Mittwoch" in ein Datum um.
- Höchstens 120 Karten und 40 Sätze.`;
// Grenzen: Seiten pro Upload, KI-Anfragen pro Upload, Listenzeilen und Zeichen pro Text-Anfrage
const MAXP = 20, MAXJ = 14, ROWS = 72, CHARS = 9000;
const FATAL = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed', 'unavailable', 'rate_limited', 'session_expired'];
const isPdf = f => /pdf/i.test(f.type) || /\.pdf$/i.test(f.name);
// Text in Stücke teilen, damit auch lange Listen vollständig zurückkommen. Seiten bleiben in ihrer Reihenfolge.
function textJobs(pages, jobs = [], state = { cur: null }) {
  // Eine Listenzeile wird später eine Karte. Fließtext zählt kaum, damit er nicht unnötig viele Anfragen braucht.
  const weight = l => l.includes(' | ') || l.length < 60 ? 1 : .15;
  pages.forEach(p => {
    let buf = '', bw = 0;
    const put = () => { if (!buf) return; let c = state.cur; if (!c) jobs.push(c = state.cur = { text: '', w: 0, names: [], thumb: p.thumb }); c.text += `\n\n--- ${p.name} ---\n${buf}`; c.w += bw; if (!c.names.includes(p.name)) c.names.push(p.name); buf = ''; bw = 0; };
    p.text.split('\n').flatMap(l => l.length > 2000 ? l.match(/.{1,2000}(\s|$)|.{1,2000}/g) : [l]).forEach(l => {   // überlange Zeilen (Fließtext ohne Umbruch) werden geteilt, nicht gekürzt
      const lw = weight(l), c = state.cur;
      if ((c ? c.w : 0) + bw + lw > ROWS || (c ? c.text.length : 0) + buf.length + l.length > CHARS) { put(); state.cur = null; }   // die laufende Anfrage ist voll
      buf += (buf ? '\n' : '') + l; bw += lw;
    });
    put();
  });
  return jobs;
}

/* ---------- Dateien vorbereiten ---------- */
// pdf.js (Mozilla, Apache 2.0) kommt wie three.js vom CDN und wird erst beim ersten PDF geladen
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/';
let pdfjs = null;
async function loadPdf() {
  if (!pdfjs) {
    try { const lib = await import(PDFJS + 'pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs'; pdfjs = lib; }
    catch { throw { code: 'pdf_lib' }; }
  }
  return pdfjs;
}
const toBlob = (cv, q = .86) => new Promise(r => cv.toBlob(b => r(b), 'image/jpeg', q));
// Große Seiten werden in zwei überlappende Hälften geteilt, damit kleine Schrift lesbar bleibt
async function tiles(src, w, h) {
  const out = [], tall = h / w > 1.15, n = tall ? 2 : 1, th = tall ? Math.round(h * .54) : h;
  for (let i = 0; i < n; i++) { const cv = document.createElement('canvas'); cv.width = w; cv.height = th; const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, th); cx.drawImage(src, 0, i ? h - th : 0, w, th, 0, 0, w, th); out.push(await toBlob(cv)); cv.width = cv.height = 0; }
  return out.filter(Boolean);
}
async function fromImage(file) {
  let bmp; try { bmp = await createImageBitmap(file); } catch { throw { code: 'image_rejected' }; }
  const k = Math.min(1, 1500 / Math.max(bmp.width, 1)), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
  const blobs = await tiles(cv, w, h); cv.width = cv.height = 0; try { bmp.close(); } catch { }
  return [{ name: file.name, thumb: URL.createObjectURL(file), blobs }];
}
// Kleines Vorschaubild einer Seite
async function thumbOf(src, w, h) {
  const k = Math.min(1, 520 / w), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
  const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(src, 0, 0, cv.width, cv.height);
  const b = await toBlob(cv, .72); cv.width = cv.height = 0; return b ? URL.createObjectURL(b) : '';
}
// Textebene einer Seite: Zeilen bleiben Zeilen, Tabellenspalten werden mit „ | “ getrennt
export function pageText(items) {
  const rows = [];
  for (const it of items) {
    const s = it.str; if (!s || !s.trim() || !it.transform) continue;
    const x = it.transform[4], y = it.transform[5], h = it.height || Math.abs(it.transform[3]) || 10;
    let r = rows.find(r => Math.abs(r.y - y) < Math.max(2, h * .45));
    if (!r) rows.push(r = { y, parts: [] });
    r.parts.push({ x, w: it.width || 0, h, s });
  }
  rows.sort((a, b) => b.y - a.y);
  // Erst die Spaltenanfänge suchen (große Lücke in einer Zeile), dann jede Zeile an diesen Stellen trennen
  const cols = [], wide = (p, end) => p.x - end > Math.max(14, p.h * 1.5), isCol = x => cols.some(c => Math.abs(c - x) < 3);
  rows.forEach(r => { r.parts.sort((a, b) => a.x - b.x); let end = null; for (const p of r.parts) { if (end !== null && wide(p, end) && !isCol(p.x)) cols.push(p.x); end = p.x + p.w; } });
  const lines = rows.map(r => {
    let line = '', end = null;
    for (const p of r.parts) {
      if (end !== null) line += wide(p, end) || (isCol(p.x) && p.x - end > -1) ? ' | ' : p.x - end > p.h * .15 ? ' ' : '';
      line += p.s; end = p.x + p.w;
    }
    return { x: r.parts[0].x, t: line.replace(/\s+/g, ' ').trim() };
  }).filter(l => l.t);
  // Eine Zeile, die erst in der zweiten Spalte beginnt, setzt die Zeile davor fort
  return lines.map(l => (isCol(l.x) && !l.t.includes(' | ') ? '| ' : '') + l.t).join('\n');
}
export async function fromPdf(file, max, note, step, signal) {
  const lib = await loadPdf(), out = []; let doc;
  try { doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; } catch { throw { code: 'pdf_bad' }; }
  const n = Math.min(doc.numPages, max); if (doc.numPages > max) note.push(`„${file.name}“ hat ${doc.numPages} Seiten. Ich lese die ersten ${max}.`);
  const O = lib.OPS || {}, IMG = new Set(Object.keys(O).filter(k => /^paint.*Image/.test(k)).map(k => O[k]));
  for (let i = 1; i <= n && !(signal && signal.aborted); i++) {
    if (step) step(i, n, out.length ? out[out.length - 1].thumb : '');
    const page = await doc.getPage(i), tc = await page.getTextContent(), text = pageText(tc.items), chars = text.replace(/[\s|]/g, '').length;
    // Bilder, Scans und Handschrift (viele gezeichnete Linien) erkennt man an den Zeichenbefehlen der Seite
    let imgs = 0, paths = 0;
    try { const ops = await page.getOperatorList(); for (const f of ops.fnArray) { if (f === O.constructPath) paths++; else if (IMG.has(f)) imgs++; } } catch { imgs = 1; }
    const rich = imgs > 0 || paths > 300;
    if (!rich && chars < 12) continue;                                                  // leere Seite
    // Reine Textseiten brauchen nur ein Vorschaubild. Alle anderen werden groß gerendert und als Bild gelesen.
    const vp1 = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: rich ? Math.min(2.2, 1400 / vp1.width) : 520 / vp1.width });
    const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
    await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
    const p = { name: n > 1 ? `${file.name}, Seite ${i}` : file.name, thumb: await thumbOf(cv, cv.width, cv.height) };
    if (rich) { p.blobs = await tiles(cv, cv.width, cv.height); if (chars >= 20) p.hint = text.slice(0, 4000); } else p.text = text.slice(0, 12000);
    cv.width = cv.height = 0; out.push(p);
  }
  try { doc.destroy(); } catch { }
  return out;
}
function merge(parts) {
  const R = { fach: '', titel: '', karten: [], saetze: [], hausuebung: [], hinweis: '' }, seen = new Set(), votes = {}; let lastG = '';
  parts.forEach(p => {
    if (!p || typeof p !== 'object') return;
    if (p.fach) votes[p.fach] = (votes[p.fach] || 0) + 1 + (Array.isArray(p.karten) ? p.karten.length : 0);
    if (!R.titel && p.titel) R.titel = String(p.titel).slice(0, 60);
    for (const [k, lim] of [['karten', 400], ['saetze', 100]]) (Array.isArray(p[k]) ? p[k] : []).forEach(c => {
      const f = String(c && c.f || '').trim(), b = String(c && c.b || '').trim(); if (!f || !b) return;
      // Eine Liste läuft oft über mehrere Seiten weiter: ohne neue Überschrift gilt die letzte
      if (k === 'karten') lastG = String(c.g || '').replace(/\s+/g, ' ').trim().slice(0, 50) || lastG;
      if (seen.has(k + f.toLowerCase()) || R[k].length >= lim) return; seen.add(k + f.toLowerCase());
      R[k].push({ f, b, en: String(c.en || '').trim(), g: k === 'karten' ? lastG : '' });
    });
    (Array.isArray(p.hausuebung) ? p.hausuebung : []).forEach(h => { const t = String(h && h.titel || '').trim(); if (t && !R.hausuebung.some(x => x.titel === t)) R.hausuebung.push({ titel: t.slice(0, 80), bis: /^\d{4}-\d{2}-\d{2}$/.test(h.bis || '') ? h.bis : '' }); });
    if (p.hinweis && !R.hinweis) R.hinweis = String(p.hinweis).slice(0, 200);
  });
  R.fach = Object.entries(votes).sort((a, b) => b[1] - a[1]).map(x => x[0]).find(x => COURSES.some(c => c.id === x)) || S.prefs.course;
  return R;
}
const DEMO = { fach: 'es', titel: 'Unidad 3: La comida', karten: [['la manzana', 'der Apfel', ''], ['el pan', 'das Brot', 'pantry (Speisekammer)'], ['el queso', 'der Käse', 'cheese, quesadilla'], ['la leche', 'die Milch', 'lactose'], ['el agua', 'das Wasser', 'aqua'], ['el pollo', 'das Hähnchen', 'poultry'], ['la fruta', 'das Obst', 'fruit'], ['tener hambre', 'Hunger haben', 'hunger'], ['desayunar', 'frühstücken', ''], ['la cena', 'das Abendessen', '']].map(([f, b, en]) => ({ f, b, en })), saetze: [{ f: '¿Qué quieres comer?', b: 'Was möchtest du essen?' }, { f: 'Tengo mucha hambre.', b: 'Ich habe großen Hunger.' }], hausuebung: [{ titel: 'Arbeitsbuch S. 34, Übung 2', bis: '' }], hinweis: '' };
// Linienpapier mit Rand, darauf Handschrift
const sheet = inner => `<svg viewBox="0 0 300 400" class="demo-page" aria-hidden="true"><rect width="300" height="400" fill="#fffdf6"/><g stroke="#c9d6ea" stroke-width="1">${[...Array(15)].map((_, i) => `<path d="M0 ${52 + i * 23}h300"/>`).join('')}</g><path d="M36 0v400" stroke="#f3a3a3" stroke-width="1.5"/><g font-family="Caveat, cursive" fill="#27324d">${inner}</g></svg>`;
const demoPage = () => sheet(`<text x="48" y="40" font-size="24" font-weight="700">Unidad 3 · La comida</text>${DEMO.karten.slice(0, 9).map((k, i) => `<text x="48" y="${70 + i * 23}" font-size="17">${esc(k.f)}</text><text x="170" y="${70 + i * 23}" font-size="17">${esc(k.b)}</text>`).join('')}<text x="48" y="300" font-size="18" fill="#c0392b" font-weight="700">HÜ: Arbeitsbuch S. 34, Ü 2</text><text x="48" y="332" font-size="17">¿Qué quieres comer?</text><text x="48" y="356" font-size="17">Tengo mucha hambre.</text>`);
// Eingefügter Text: die ersten eigenen Zeilen stehen auf dem Blatt
const textPage = t => sheet(String(t).split(/\r?\n/).map(l => l.trim()).filter(Boolean).slice(0, 15).map((l, i) => `<text x="48" y="${47 + i * 23}" font-size="17">${esc(l.length > 33 ? l.slice(0, 32) + '…' : l)}</text>`).join(''));

const TEST = /test|schularbeit|prüfung|klausur|check|quiz|lzk|lernzielkontrolle|\bsa\b/i;
// Große Listen werden zu mehreren Einheiten: nach den Überschriften des Blatts, sonst in gleich große Teile
export function split(cards, title) {
  const gs = []; cards.forEach(c => { const l = gs[gs.length - 1]; if (l && l.g === (c.g || '')) l.cards.push(c); else gs.push({ g: c.g || '', cards: [c] }); });
  // sehr kleine Abschnitte hängen sich an den Nachbarn
  for (let i = 0; i < gs.length && gs.length > 1; i++) if (gs[i].cards.length < 5) { if (i) gs[i - 1].cards.push(...gs[i].cards); else gs[1].cards.unshift(...gs[0].cards); gs.splice(i, 1); i--; }
  const out = [];
  gs.forEach(x => {
    const name = gs.length > 1 && x.g ? x.g : title, n = Math.ceil(x.cards.length / 60), per = Math.ceil(x.cards.length / n);
    for (let i = 0; i < n; i++) out.push({ title: n > 1 ? `${name} · Teil ${i + 1}` : name, from: name === title ? '' : title, cards: x.cards.slice(i * per, (i + 1) * per) });
  });
  return out;
}

export function vUpload(v, ctx) {
  let ctrl = null, urls = [], busy = false;
  const freeUrls = () => { urls.forEach(u => { try { URL.revokeObjectURL(u); } catch { } }); urls = []; };
  ctx.cleanup(() => { ctrl && ctrl.abort(); freeUrls(); removeEventListener('paste', onPaste); });
  ctx.cleanup(onCaps(() => { const el = $('#aiState', v); if (el) el.innerHTML = aiState(); }));
  const aiState = () => has.sample === false ? `<p class="note warn">${ic('bulb')}<span>Damit die KI deine Blätter lesen kann, trag unter <a href="#ich">Profil</a> deinen Gemini-Schlüssel ein. Bis dahin kannst du Text einfügen oder das Beispielblatt ausprobieren.</span></p>` : '';

  function start() {
    busy = false; freeUrls(); mood('calm');
    v.innerHTML = `<section class="page-head"><p class="kicker">Foto, PDF oder Text</p><h1>Blatt <span class="swash">hochladen</span></h1></section>
      <div class="up-grid">
        <label class="dropzone" id="dz"><input type="file" id="file" accept="image/*,application/pdf,.pdf" multiple hidden>
          <div class="stage" data-mascot="ladora" aria-hidden="true"></div><b>Blatt auswählen oder hierher ziehen</b>
          <small>Heftseite, Buchseite, Arbeitsblatt oder PDF. Mehrere Seiten auf einmal gehen auch.</small><span class="btn">${ic('upload')}<span>Datei auswählen</span></span></label>
        <div class="up-side"><div id="aiState">${aiState()}</div>
          <div class="plan"><a href="#upload" id="paste"><span class="p-ic">${ic('doc')}</span><span class="p-t"><b>Text einfügen</b><small>Liste aus einem anderen Programm oder abgetippt</small></span>${ic('back', 'chev')}</a>
          <a href="#upload" id="demo"><span class="p-ic">${ic('star')}</span><span class="p-t"><b>Beispielblatt ausprobieren</b><small>Zeigt den Ablauf, ohne etwas hochzuladen</small></span>${ic('back', 'chev')}</a></div>
          <p class="note">${ic('bulb')}<span>GoodNotes: Dokument öffnen, auf Teilen tippen, „Exportieren“ wählen und als PDF sichern. Diese PDF-Datei kannst du hier hochladen.</span></p></div>
      </div>
      <section class="block"><h3 class="sec">Schon hochgeladen</h3><div class="plan">${S.ups.length ? [...S.ups].reverse().slice(0, 8).map(u => `<a href="#vokabeln" class="${deckById(u.deck) ? '' : 'off'}"><span class="p-ic">${ic('doc')}</span><span class="p-t"><b>${esc(u.name)}</b><small>${esc(fmtShort(u.date))}, ${u.n} ${u.n === 1 ? 'Karte' : 'Karten'}</small></span>${ic('back', 'chev')}</a>`).join('') : `<p class="empty">Noch nichts. Dein erstes Blatt landet hier.</p>`}</div></section>`;
    fx.mascot.mount($('[data-mascot]', v));
    const dz = $('#dz', v), fi = $('#file', v);
    fi.addEventListener('change', () => { if (fi.files.length) run([...fi.files]); });
    ['dragenter', 'dragover'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.remove('over'); }));
    dz.addEventListener('drop', e => { const fs = [...(e.dataTransfer ? e.dataTransfer.files : [])]; if (fs.length) run(fs); });
    $('#paste', v).onclick = e => { e.preventDefault(); pasteSheet(''); };
    $('#demo', v).onclick = e => { e.preventDefault(); demo(); };
  }
  function onPaste(e) {
    if (busy || e.target.closest('input,textarea')) return; const cd = e.clipboardData; if (!cd) return;
    const fs = [...cd.files].filter(f => /^image\//.test(f.type)); if (fs.length) { e.preventDefault(); run(fs); return; }
    const t = cd.getData('text'); if (t && t.trim().length > 8) { e.preventDefault(); pasteSheet(t); }
  }
  addEventListener('paste', onPaste);

  function work(title, sub, thumb) {
    busy = true; mood('focus');
    v.innerHTML = `<div class="scan"><div class="scan-page">${thumb}<i class="scan-line"></i></div><div class="stage" data-mascot="ladora" aria-hidden="true"></div><h2 id="scT">${esc(title)}</h2><p class="muted" id="scS">${esc(sub)}</p><div class="meter"><i id="scM" style="width:4%"></i></div><button class="btn ghost" id="scX">Abbrechen</button></div>`;
    fx.mascot.mount($('[data-mascot]', v)); fx.mascot.talk(true);
    $('#scX', v).onclick = () => { ctrl && ctrl.abort(); fx.mascot.talk(false); start(); };
  }
  const prog = (t, p, thumb, sub) => { const a = $('#scT', v); if (!a) return; a.textContent = t; $('#scM', v).style.width = Math.max(4, p * 100) + '%'; if (sub) $('#scS', v).textContent = sub; if (thumb) { const im = $('.scan-page img', v); if (im) { im.src = thumb; im.parentElement.classList.remove('blank'); } } };
  // Schickt die Anfragen los, höchstens zwei gleichzeitig. Die Ergebnisse bleiben in der Reihenfolge des Dokuments.
  async function readJobs(jobs, my, note, single = 'Ich lese dein Blatt …') {
    const parts = new Array(jobs.length), stop = new AbortController(), bad = []; let next = 0, done = 0, fatal = null;
    my.signal.addEventListener('abort', () => stop.abort(), { once: true });
    const title = () => jobs.length > 1 ? `Ich lese Teil ${Math.min(done + 1, jobs.length)} von ${jobs.length} …` : single;
    prog(title(), .25, jobs[0].thumb, 'Jetzt liest die KI. Gespeichert wird nur, was du danach bestätigst.' + (jobs.length > 3 ? ' Bei so viel Stoff dauert das ein paar Minuten.' : ''));
    const worker = async () => {
      while (next < jobs.length && !stop.signal.aborted) {
        const i = next++, j = jobs[i];
        try { parts[i] = await askJson(PROMPT() + (j.text ? '\n\nText aus dem Dokument:' + j.text : j.hint ? '\n\nGedruckter Text auf dieser Seite (aus dem PDF, kann unvollständig sein):\n' + j.hint : ''), { images: j.images, modelTier: 'default', signal: stop.signal }); }
        catch (e) { if (stop.signal.aborted) return; if (jobs.length === 1 || FATAL.includes(e && e.code)) { fatal = e || {}; stop.abort(); return; } bad.push(j.names[0].replace(/^.*, Seite /, 'Seite ')); }
        done++; prog(title(), .25 + .75 * done / jobs.length, (jobs[Math.min(next, jobs.length - 1)] || j).thumb);
      }
    };
    await Promise.all([worker(), worker()]);
    if (my.signal.aborted) return null;
    if (fatal && !parts.some(Boolean)) throw fatal;
    if (fatal) note.push('Ich konnte nicht alles lesen. ' + aiMsg(fatal));
    if (bad.length) { const u = [...new Set(bad)]; note.push(`${u.length === 1 ? 'Einen Teil' : u.length + ' Teile'} konnte ich nicht lesen (${u.slice(0, 6).join(', ')}). Lade ${u.length === 1 ? 'ihn' : 'sie'} bei Bedarf nochmal einzeln hoch.`); }
    return parts.filter(Boolean);
  }

  async function run(files) {
    if (busy) return;
    if (files.some(f => /\.goodnotes$/i.test(f.name))) { toast('GoodNotes-Dateien lassen sich nicht direkt lesen. Exportiere das Dokument in GoodNotes als PDF.', 5000); files = files.filter(f => !/\.goodnotes$/i.test(f.name)); }
    files = files.filter(f => /^image\//.test(f.type) || f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    if (!files.length) { toast('Bitte wähle ein Foto oder eine PDF-Datei.'); return; }
    if (has.sample === false) { toast('Die KI ist noch nicht eingerichtet. Trag unter Profil deinen Gemini-Schlüssel ein.', 5000); return; }
    work('Ich bereite die Seiten vor …', 'Das passiert noch auf deinem Gerät.', '<img alt="">');
    { const f0 = files[0], pg = $('.scan-page', v); if (/^image\//.test(f0.type)) { const u = URL.createObjectURL(f0); urls.push(u); $('img', pg).src = u; } else pg.classList.add('blank'); }
    const note = [], pages = []; ctrl = new AbortController(); const my = ctrl;
    try {
      const step = (i, n, thumb) => { if (!my.signal.aborted) prog(n > 1 ? `Ich bereite Seite ${i} von ${n} vor …` : 'Ich bereite die Seiten vor …', .04 + .2 * (i - 1) / n, thumb); };
      for (const f of files) { const ps = isPdf(f) ? await fromPdf(f, Math.max(1, MAXP - pages.length), note, step, my.signal) : await fromImage(f); pages.push(...ps); if (pages.length >= MAXP || my.signal.aborted) break; }
      pages.forEach(p => p.thumb && urls.push(p.thumb));
      if (my.signal.aborted) return;
      if (!pages.length) throw { code: 'empty_doc' };
      const lim = await imageLimits();
      if (!lim && !pages.some(p => p.text)) throw { code: 'images_unavailable' };
      const maxImg = Math.max(1, Math.min(4, (lim && lim.maxCount) || 2));
      // Anfragen in der Reihenfolge des Dokuments: Textseiten gemeinsam in Stücken, Bildseiten einzeln
      let jobs = []; const st = { cur: null };
      pages.forEach(p => {
        if (p.text) textJobs([p], jobs, st);
        else if (lim) { st.cur = null; for (let i = 0; i < p.blobs.length; i += maxImg) jobs.push({ images: p.blobs.slice(i, i + maxImg), hint: p.hint, names: [p.name], thumb: p.thumb }); }
      });
      if (!lim && pages.some(p => p.blobs)) note.push('Seiten mit Fotos oder Handschrift konnte ich hier nicht lesen, weil Bilder nicht an die KI geschickt werden können.');
      if (jobs.length > MAXJ) { jobs = jobs.slice(0, MAXJ); note.push('Das Dokument ist sehr lang. Ich habe den ersten Teil gelesen. Lade den Rest als eigenes Blatt hoch.'); }
      if (!jobs.length) throw { code: 'empty_doc' };
      const parts = await readJobs(jobs, my, note);
      if (!parts || my.signal.aborted) return;
      const R = merge(parts); if (note.length) R.hinweis = [R.hinweis, ...note].filter(Boolean).join(' ');
      if (!R.karten.length && !R.saetze.length && !R.hausuebung.length) { fx.mascot.talk(false); fx.mascot.react('sad'); start(); toast(R.hinweis || 'Auf diesem Blatt habe ich nichts zum Lernen gefunden. Probier ein schärferes Foto.', 6000); return; }
      review(R, files.length === 1 ? files[0].name : `${files.length} Dateien`);
    } catch (e) { if (my.signal.aborted) return; fx.mascot.talk(false); start(); const m = aiMsg(e); if (m) toast(m, 6000); }
  }
  async function demo() {
    work('Ich lese das Beispielblatt …', 'So sieht es aus, wenn du ein eigenes Blatt hochlädst.', demoPage());
    for (let i = 1; i <= 5; i++) { await new Promise(r => setTimeout(r, 380)); if (!busy || !$('#scM', v)) return; $('#scM', v).style.width = i * 20 + '%'; }
    review(JSON.parse(JSON.stringify(DEMO)), 'Beispielblatt', true);
  }
  function pasteSheet(text) {
    const b = openSheet(`<p class="label">Text einfügen</p><h2>Liste einfügen oder abtippen</h2>
      <label class="fld"><span>Eine Zeile pro Wort, z. B. „la manzana = der Apfel“</span><textarea class="field" id="pT" rows="8" autocapitalize="off" spellcheck="false" placeholder="la manzana = der Apfel&#10;el pan = das Brot">${esc(text)}</textarea></label>
      <p class="muted small" id="pI"></p>
      <div class="row">${has.sample ? `<button class="btn ghost" id="pAi">Mit KI ordnen</button>` : `<button class="btn ghost" data-close>Abbrechen</button>`}<button class="btn" id="pOk">Übernehmen</button></div>`, { tall: true });
    const ta = $('#pT', b), info = () => { const n = parseLines(ta.value).length; $('#pI', b).textContent = n ? `${n} ${n === 1 ? 'Karte' : 'Karten'} erkannt.` : ta.value.trim() ? 'Ich erkenne noch keine Paare. Trenne Wort und Bedeutung mit einem Gleichheitszeichen, oder lass die KI ordnen.' : ''; };
    ta.addEventListener('input', info); info();
    $('#pOk', b).onclick = () => { const cs = parseLines(ta.value); if (!cs.length) { toast('Ich erkenne noch keine Paare.'); return; } closeSheet(); review({ fach: S.prefs.course, titel: '', karten: cs.map(c => ({ ...c, en: '' })), saetze: [], hausuebung: [], hinweis: '' }, 'Eingefügter Text'); };
    const ai = $('#pAi', b); if (ai) ai.onclick = async () => {
      const t = ta.value.trim(); if (t.length < 8) { toast('Füge erst einen Text ein.'); return; }
      closeSheet(); work('Ich ordne deinen Text …', 'Das dauert ein paar Sekunden.', textPage(t)); ctrl = new AbortController(); const my = ctrl;
      try {
        const note = [], parts = await readJobs(textJobs([{ name: 'Eingefügter Text', text: t.slice(0, 30000), thumb: '' }]), my, note, 'Ich ordne deinen Text …');
        if (!parts || my.signal.aborted) return; const R = merge(parts); if (note.length) R.hinweis = [R.hinweis, ...note].filter(Boolean).join(' ');
        review(R, 'Eingefügter Text');
      }
      catch (e) { if (my.signal.aborted) return; start(); const m = aiMsg(e); if (m) toast(m, 6000); }
    };
  }

  /* ---------- Prüfen und speichern ---------- */
  function review(R, name, isDemo) {
    busy = false; fx.mascot.talk(false); mood('good'); let cid = COURSES.some(c => c.id === R.fach) ? R.fach : S.prefs.course;
    const qa = () => course(cid).kind === 'qa';
    const row = (c, k) => `<div class="rv-row" data-k="${k}"><input class="field" value="${esc(c.f)}" aria-label="Begriff" autocapitalize="off"><input class="field" value="${esc(c.b)}" aria-label="Bedeutung" autocapitalize="off"><button class="icon-btn" data-del aria-label="Zeile entfernen">${ic('x')}</button></div>`;
    v.innerHTML = `<section class="page-head"><p class="kicker">${esc(name)}${isDemo ? ' · Beispiel' : ''}</p><h1>Das habe ich <span class="swash">erkannt</span></h1><p class="lead">Schau kurz drüber. Du kannst alles ändern, bevor es gespeichert wird.</p></section>
      ${R.hinweis ? `<p class="note warn">${ic('bulb')}<span>${esc(R.hinweis)}</span></p>` : ''}
      <p class="note warn" id="rDup" hidden>${ic('repeat')}<span></span><button class="link" id="rNew">Nur neue behalten</button></p>
      <div class="card set"><label class="fld"><span>Name der Einheit</span><input class="field" id="rT" maxlength="60" value="${esc(R.titel || '')}" placeholder="z. B. Unidad 3"></label>
        <div class="fld"><span>Fach</span><div class="chips" id="rC">${COURSES.map(c => `<button class="chip ${c.id === cid ? 'on' : ''}" data-v="${c.id}">${esc(c.name)}</button>`).join('')}</div></div></div>
      <section class="block"><h3 class="sec"><span id="rN1"></span><button class="link" data-add="k">Zeile dazu</button></h3><div class="rv" id="rK">${(() => { let g = '', h = ''; R.karten.forEach(c => { if (c.g && c.g !== g) h += `<p class="rv-g" data-g="${esc(c.g)}">${esc(c.g)}</p>`; g = c.g || g; h += row(c, 'k'); }); return h; })()}</div></section>
      <section class="block" ${R.saetze.length ? '' : 'hidden'}><h3 class="sec"><span id="rN2"></span></h3><div class="rv" id="rS">${R.saetze.map(c => row(c, 's')).join('')}</div></section>
      <section class="block" ${R.hausuebung.length ? '' : 'hidden'}><h3 class="sec">Hausübung und Termine</h3><div class="rv" id="rH">${R.hausuebung.map(h => `<div class="rv-row hwr"><label class="checkl"><input type="checkbox" checked><span></span></label><input class="field" value="${esc(h.titel)}" aria-label="Hausübung"><input class="field" type="date" value="${esc(h.bis)}" aria-label="Bis wann"></div>`).join('')}</div></section>
      <div class="row end-row"><button class="btn ghost" id="rNo">Verwerfen</button><button class="btn big" id="rOk">${ic('check')}<span>Speichern</span></button></div>`;
    const en = new Map(R.karten.map(c => [c.f, c.en]));
    const count = () => { const a = $$('#rK .rv-row', v).length, b = $$('#rS .rv-row', v).length; $('#rN1', v).textContent = `${a} ${qa() ? (a === 1 ? 'Aufgabe' : 'Aufgaben') : (a === 1 ? 'Vokabel' : 'Vokabeln')}`; const n2 = $('#rN2', v); if (n2) n2.textContent = `${b} ${b === 1 ? 'Satz' : 'Sätze'}`; };
    // Schon vorhandene Einträge markieren, damit ein erneut hochgeladenes Blatt nichts verdoppelt
    const norm = x => String(x).toLowerCase().replace(/\s+/g, ' ').trim();
    const dups = () => {
      const have = new Set(cardsOf(cid).map(c => norm(c.f))); let n = 0;
      $$('#rK .rv-row, #rS .rv-row', v).forEach(r => { const d = have.has(norm($('input.field', r).value)); r.classList.toggle('dup', d); if (d) n++; });
      const el = $('#rDup', v); el.hidden = !n; if (n) $('span', el).textContent = `${n} ${n === 1 ? 'Eintrag ist' : 'Einträge sind'} schon in deinen Einheiten.`;
    };
    const onlyNew = () => {
      const settle = fx.move.glide(v), rs = $$('.rv-row.dup', v); rs.forEach(r => r.parentNode.removeChild(r));
      $$('#rK .rv-g', v).forEach(h => { const nx = h.nextElementSibling; if (!nx || !nx.classList.contains('rv-row')) h.parentNode.removeChild(h); });
      count(); dups(); settle(); toast(`${rs.length} ${rs.length === 1 ? 'vorhandener Eintrag' : 'vorhandene Einträge'} aus der Liste genommen.`);
    };
    count(); dups(); scrollTo({ top: 0, behavior: 'instant' });
    v.onclick = e => {
      if (e.target.closest('#rNew')) { onlyNew(); return; }
      const d = e.target.closest('[data-del]'); if (d) { const settle = fx.move.glide(v); d.closest('.rv-row').remove(); count(); settle(); return; }
      if (e.target.closest('[data-add]')) { $('#rK', v).insertAdjacentHTML('beforeend', row({ f: '', b: '' }, 'k')); count(); const r = $('#rK .rv-row:last-child input', v); r && r.focus(); return; }
      const c = e.target.closest('#rC .chip'); if (c) { cid = c.dataset.v; $$('#rC .chip', v).forEach(x => x.classList.toggle('on', x === c)); count(); dups(); return; }
      if (e.target.closest('#rNo')) { start(); return; }
      if (e.target.closest('#rOk')) save();
    };
    function save() {
      const rows = sel => $$(sel + ' .rv-row', v).map(r => { const [a, b] = $$('input.field', r); return { f: a.value.trim(), b: b.value.trim() }; }).filter(x => x.f && x.b);
      const ks = []; let grp = '';
      [...$('#rK', v).children].forEach(el => { if (el.classList.contains('rv-g')) { grp = el.dataset.g || ''; return; } const [a, b] = $$('input.field', el), f = a.value.trim(), bb = b.value.trim(); if (f && bb) ks.push({ f, b: bb, en: en.get(f) || '', g: grp }); });
      const ss = rows('#rS'), title = $('#rT', v).value.trim() || (isDemo ? DEMO.titel : 'Upload vom ' + fmtShort(iso()));
      const hws = $$('#rH .rv-row', v).filter(r => $('input[type=checkbox]', r).checked).map(r => ({ title: $$('input.field', r)[0].value.trim(), due: $$('input.field', r)[1].value || '' })).filter(h => h.title);
      if (!ks.length && !ss.length && !hws.length) { toast('Es ist nichts mehr übrig zum Speichern.'); return; }
      let first = null, n = 0; const made = [], tag = isDemo ? 'Beispiel' : 'Upload';
      split(ks, title).forEach(pt => { const d = addDeck({ course: cid, title: pt.title, sub: `${pt.cards.length} ${qa() ? 'Aufgaben' : 'Wörter'} aus ${pt.from ? '„' + pt.from + '“' : 'deinem Blatt'}`, tag, src: 'upload', cards: pt.cards }); made.push(d); first = first || d; n += pt.cards.length; });
      split(ss.map(c => ({ ...c, g: '' })), ks.length ? 'Sätze: ' + title : title).forEach(pt => { const d = addDeck({ course: cid, title: pt.title, sub: `${pt.cards.length} Sätze aus deinem Blatt`, tag, src: 'upload', sent: true, cards: pt.cards }); made.push(d); first = first || d; n += pt.cards.length; });
      // Ein Test mit Datum wird zum Ziel für die neuen Einheiten, alles andere zur Hausübung
      let goal = null, nHw = 0;
      hws.forEach(h => {
        if (!goal && made.length && h.due && h.due >= iso() && TEST.test(h.title)) {
          goal = S.goals.find(g => g.course === cid && g.date === h.due);                      // gleicher Termin: die neuen Einheiten kommen zum bestehenden Ziel
          if (goal) made.forEach(d => { if (!goal.decks.includes(d.id)) goal.decks.push(d.id); });
          else S.goals.push(goal = { id: uid('g'), course: cid, title: h.title.slice(0, 60), date: h.due, decks: made.map(d => d.id) });
        }
        else { S.hw.push({ id: uid('hw'), course: cid, title: h.title.slice(0, 80), detail: '', due: h.due, done: false }); nHw++; }
      });
      if (first) S.ups.push({ id: uid('u'), name: title, date: iso(), n, deck: first.id });
      if (cid !== S.prefs.course) { S.prefs.course = cid; document.documentElement.dataset.course = cid; touch('prefs'); }
      touch(); sfx.win(); confetti(110); fx.mascot.react('happy');
      v.innerHTML = `<div class="end"><div class="stage" data-mascot="duo"></div><h1>Ge<span class="swash">speichert!</span></h1><p class="lead">${n ? `${n} ${n === 1 ? 'Karte steht' : 'Karten stehen'} jetzt ${made.length > 1 ? `in ${made.length} Einheiten ` : ''}im Lernpfad und unter Vokabeln.` : ''}${goal ? ` Dein Ziel „${esc(goal.title)}“ am ${esc(fmtShort(goal.date))} steht auf der Startseite.` : ''}${nHw ? ` ${nHw} ${nHw === 1 ? 'Hausübung ist' : 'Hausübungen sind'} auf der Startseite eingetragen.` : ''}</p>
        <div class="end-btns">${first ? `<button class="btn big" id="goNow">${ic('play')}<span>Gleich lernen</span></button>` : ''}<a class="btn big ghost" href="#heute">Zur Startseite</a><button class="btn big ghost" id="more">Noch ein Blatt</button></div></div>`;
      fx.mascot.mount($('[data-mascot]', v)); scrollTo({ top: 0, behavior: 'instant' }); v.onclick = null;
      const g = $('#goNow', v); if (g) g.onclick = () => import('./lesson.js').then(m => m.startSession({ kind: 'node', deck: first.id, i: 0 }));
      $('#more', v).onclick = start;
    }
  }
  start();
}
