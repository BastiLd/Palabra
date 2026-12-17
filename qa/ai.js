// KI-Wege mit nachgestelltem Gemini: gemeinsamer Schlüssel, Zwischenserver, eigener Schlüssel, gar keine KI.
// Prüft Blatt-Foto hochladen bis zum Speichern, Text einfügen, Beispielblatt, Merk-Tipp, Anruf, Profil-Test und Fehlermeldungen.
const { open } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const res = []; const ok = (name, pass, info = '') => { res.push([name, pass, info]); console.log(pass ? '  ok  ' : '  FEHLER', name, info ? '· ' + String(info).slice(0, 260) : ''); };
const future = (() => { const d = new Date(Date.now() + 6 * 864e5); return d.toISOString().slice(0, 10); })();
const SHEET = { fach: 'es', titel: 'Unidad 9: En el mercado', karten: [{ f: 'la manzana', b: 'der Apfel', en: 'apple', g: 'Obst' }, { f: 'el queso', b: 'der Käse', en: 'cheese' }, { f: 'barato', b: 'billig', g: 'Adjektive' }, { f: 'el mercado', b: 'der Markt', en: 'market' }, { f: 'la naranja', b: 'die Orange', en: 'orange' }, { f: 'caro', b: 'teuer' }], saetze: [{ f: '¿Cuánto cuesta el queso?', b: 'Wie viel kostet der Käse?' }], hausuebung: [{ titel: 'Vokabeltest Unidad 9', bis: future }, { titel: 'Buch S. 30 Nr. 2', bis: '' }], hinweis: '' };
const answerFor = body => { const t = JSON.stringify(body); if (/Schulunterlagen/.test(t)) return SHEET; if (/Merk-Tipp/.test(t)) return { en: 'word', tip: 'Denk an ein Wort, das ähnlich klingt.' }; if (/Ladora/.test(t)) return { reply: '¡Hola! ¿Cómo estás?', de: 'Hallo! Wie geht es dir?', fix: '', why: '', ideas: ['Bien, gracias.', 'Muy bien.'] }; return { ok: true }; };

async function world(mode, { status = 200, ownKey = '' } = {}) {
  const calls = [];
  const state = { 'palabra.v3': { seen: true, prefs: { style: 'aquarell', sound: false, rate: 1, goal: 30, me: 'Test', course: 'es', captions: true, strict: false, dir: 'de', t: 1 } } };
  if (ownKey) state['palabra.gemini'] = ownKey;
  const w = await open({ mobile: true, state, init: () => { window.__said = []; const ss = window.speechSynthesis; if (ss) { ss.speak = u => { window.__said.push(u.text); setTimeout(() => { try { u.onend && u.onend({}); } catch { } }, 60); }; ss.cancel = () => { }; } } });
  await w.context.route(/\/config\.js(\?|$)/, r => r.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: `export const AI_PROXY = ${JSON.stringify(mode === 'proxy' ? 'https://palabra-ki.test.workers.dev/' : '')};\nexport const AI_KEY = ${JSON.stringify(mode === 'key' ? 'TEST-GEMEINSAM' : '')};\n` }));
  await w.context.route(/generativelanguage\.googleapis\.com|palabra-ki\.test\.workers\.dev/, async r => {
    const q = r.request(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST' } });
    let body = {}; try { body = q.postDataJSON(); } catch { }
    const parts = ((body.contents || []).slice(-1)[0] || {}).parts || [];
    calls.push({ url: q.url(), key: q.headers()['x-goog-api-key'] || '', images: parts.filter(p => p.inline_data && /^image\//.test(p.inline_data.mime_type)).length, bytes: parts.filter(p => p.inline_data).reduce((n, p) => n + p.inline_data.data.length, 0), json: (body.generationConfig || {}).responseMimeType || '' });
    if (status !== 200) return r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ error: { message: status === 429 ? 'Quota exceeded' : 'API key not valid', code: status } }) });
    r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(answerFor(body)) }] }, finishReason: 'STOP' }] }) });
  });
  await w.page.goto(w.base); await sleep(1500);
  return { ...w, calls, ev: (fn, a) => w.page.evaluate(fn, a), go: async h => { await w.page.evaluate(h => { location.hash = h; }, h); await sleep(800); } };
}
const toastText = page => page.evaluate(() => [...document.querySelectorAll('.toast, #toast, [role=status]')].map(e => e.innerText).join(' | '));

(async () => {
  /* ---------- 1: gemeinsamer Schlüssel, Foto hochladen bis Speichern ---------- */
  console.log('1 Gemeinsamer Schlüssel');
  let w = await world('key'); let { page, calls, ev, go } = w;
  const photo = await page.screenshot({ type: 'png' });   // ein echtes Bild als „Foto vom Heft“
  await go('#upload');
  ok('Upload-Seite: kein Hinweis auf fehlenden Schlüssel', !(await ev(() => /Gemini-Schlüssel/.test(document.querySelector('#view').innerText))));
  await page.setInputFiles('#file', { name: 'heft.png', mimeType: 'image/png', buffer: photo });
  await page.waitForSelector('#rOk', { timeout: 20000 }).catch(() => { });
  ok('Foto wird gelesen, die Prüf-Liste erscheint', await ev(() => !!document.querySelector('#rOk')), await ev(() => document.querySelector('#view').innerText.slice(0, 120).replace(/\n+/g, ' | ')));
  const c0 = calls[0] || {};
  ok('Anfrage geht an Google mit dem gemeinsamen Schlüssel', /generativelanguage\.googleapis\.com\/v1beta\/models\/.+:generateContent/.test(c0.url || '') && c0.key === 'TEST-GEMEINSAM', `${c0.url} key=${c0.key}`);
  ok('Das Bild hängt an der Anfrage', c0.images >= 1 && c0.bytes > 2000, `${c0.images} Bild(er), ${c0.bytes} Zeichen`);
  ok('Der Schlüssel steht nicht in der Adresse', !/TEST-GEMEINSAM/.test(c0.url || ''));
  const rv = await ev(() => ({ k: document.querySelectorAll('#rK .rv-row').length, s: document.querySelectorAll('#rS .rv-row').length, h: document.querySelectorAll('#rH .rv-row').length, t: document.querySelector('#rT').value, g: [...document.querySelectorAll('#rK .rv-g')].map(e => e.textContent), w: document.documentElement.scrollWidth, iw: innerWidth }));
  ok('Liste zeigt 6 Vokabeln, 1 Satz, 2 Hausübungen und den Titel', rv.k === 6 && rv.s === 1 && rv.h === 2 && /Unidad 9/.test(rv.t) && rv.g.length === 2, JSON.stringify(rv));
  ok('Prüf-Liste passt auf den Bildschirm', rv.w <= rv.iw + 1, `${rv.w}/${rv.iw}`);
  await page.screenshot({ path: __dirname + '/shots/upload-review.png', fullPage: true });
  // eine Zeile ändern, eine löschen
  await page.locator('#rK .rv-row').nth(1).locator('input.field').nth(1).fill('der Käse (Milchprodukt)');
  await page.locator('#rK .rv-row').nth(5).locator('[data-del]').tap(); await sleep(200);
  ok('Zeile löschen zählt mit', await ev(() => /5 Vokabeln/.test(document.querySelector('#rN1').textContent)), await ev(() => document.querySelector('#rN1').textContent));
  await page.locator('#rOk').tap(); await sleep(900);
  ok('Speichern zeigt die Bestätigung', await ev(() => /Gespeichert/i.test(document.querySelector('#view').innerText.replace(/\s+/g, ''))), await ev(() => document.querySelector('#view').innerText.slice(0, 200).replace(/\n+/g, ' | ')));
  await page.screenshot({ path: __dirname + '/shots/upload-saved.png' });
  const st = await ev(async () => { const m = await import('./store.js'); const ds = m.decks('es').filter(d => d.src === 'upload'); return { decks: ds.map(d => `${d.title}:${d.cards.length}${d.sent ? ':satz' : ''}`), hw: m.S.hw.map(h => h.title), goals: m.S.goals.map(g => g.title + '@' + g.date), ups: m.S.ups.length, edited: ds.some(d => d.cards.some(c => c.b === 'der Käse (Milchprodukt)')) }; });
  ok('Einheiten, Hausübung und Test-Ziel sind gespeichert', st.decks.length >= 2 && st.hw.includes('Buch S. 30 Nr. 2') && st.goals.some(g => /Vokabeltest/.test(g)) && st.ups === 1 && st.edited, JSON.stringify(st));
  await page.locator('#goNow').tap(); await sleep(1200);
  ok('„Gleich lernen“ startet die erste Lektion der neuen Einheit', await ev(() => location.hash === '#lektion' && !!document.querySelector('#lb')), await ev(() => document.querySelector('#view').innerText.slice(0, 80).replace(/\n+/g, ' | ')));
  // Merk-Tipp über die KI
  { let tip = ''; for (let i = 0; i < 40 && !tip; i++) { const kind = await ev(() => { const lb = document.querySelector('#lb'); if (!lb) return 'none'; if (document.querySelector('#fb.show')) return 'fb'; if (lb.querySelector('.rule-ok')) return 'rule'; if (lb.querySelector('.deck')) return 'cards'; if (lb.querySelector('.pairs')) return 'pairs'; return getComputedStyle(document.querySelector('#hintBtn')).display !== 'none' ? 'hint' : 'other'; });
      if (kind === 'rule') await page.locator('.rule-ok').tap(); else if (kind === 'cards') await page.locator('[data-a=yes]').tap(); else if (kind === 'fb') await page.locator('#nextBtn').tap().catch(() => { });
      else if (kind === 'pairs') { const k = await ev(() => { const l = document.querySelector('.pairs .col:first-child .opt:not(.gone):not(.good)'); return l && l.dataset.k; }); if (k) { await page.locator(`.pairs .col:first-child .opt[data-k="${k}"]`).tap(); await page.locator(`.pairs .col:last-child .opt[data-k="${k}"]`).tap(); } }
      else if (kind === 'hint') { for (let j = 0; j < 4; j++) { if (await page.locator('#hintBtn').isDisabled()) break; await page.locator('#hintBtn').tap(); await sleep(500); } tip = await ev(() => document.querySelector('.hints').innerText); if (!/Englisch: \w+|klingt/.test(tip)) { tip = ''; await ev(() => { const o = document.querySelector('.opts .opt:not(.gone)'); o && o.click(); }); await sleep(100); await page.locator('#checkBtn').tap().catch(() => { }); } }
      else break; await sleep(420); }
    ok('Tipps in der Lektion: englisches Merkwort erscheint (vom Blatt oder von der KI)', /Englisch: \w+|klingt/.test(tip), tip.replace(/\n+/g, ' | ')); }
  await go('#heute'); ok('Hausübung und Ziel stehen auf der Startseite', await ev(() => /Buch S\. 30 Nr\. 2/.test(document.querySelector('#view').innerText) && /Vokabeltest Unidad 9/.test(document.querySelector('#view').innerText)));
  await go('#vokabeln'); ok('Neue Einheit steht unter Vokabeln', await ev(() => /En el mercado/.test(document.querySelector('#view').innerText)));
  await go('#pfad'); ok('Neue Einheit steht im Lernpfad', await ev(() => /En el mercado/.test(document.querySelector('#view').innerText)));
  // Profil
  await go('#ich'); ok('Profil sagt: KI ist für alle eingerichtet', await ev(() => /schon für alle eingerichtet/.test(document.querySelector('#view').innerText)));
  await page.locator('#mKeyTest').scrollIntoViewIfNeeded(); await page.locator('#mKeyTest').tap(); await sleep(900);
  ok('Profil: „Testen“ meldet Erfolg', await ev(() => !!document.querySelector('#mKeyInfo').textContent.trim()), await ev(() => document.querySelector('#mKeyInfo').textContent));
  // Anruf
  await go('#anruf'); await page.locator('#callGo').tap(); await sleep(2600);
  ok('Anruf: Ladora antwortet über die KI', await ev(() => /Cómo estás/.test(document.querySelector('#chat').innerText)), await ev(() => document.querySelector('#chat').innerText.slice(0, 120).replace(/\n+/g, ' | ')));
  { const idea = page.locator('.ideas .idea').first(); if (await idea.count()) { await idea.tap(); await sleep(1800); } ok('Anruf: Antwort-Vorschlag antippen schickt ihn ab', await ev(() => document.querySelectorAll('#chat .msg.me').length === 1 && document.querySelectorAll('#chat .msg.ai:not(.typing)').length >= 2), await ev(() => document.querySelector('#chat').innerText.slice(0, 200).replace(/\n+/g, ' | ')));
    await page.locator('#hang').tap(); await sleep(700); ok('Anruf: Auflegen zeigt die Zusammenfassung', await ev(() => !!document.querySelector('.end')), await ev(() => document.querySelector('#view').innerText.slice(0, 100).replace(/\n+/g, ' | '))); }
  ok('Gemeinsamer Schlüssel: keine JS-Fehler', !w.errors.length, [...new Set(w.errors)].join(' | ')); await w.close();

  /* ---------- 2: Zwischenserver ---------- */
  console.log('2 Zwischenserver');
  w = await world('proxy'); ({ page, calls, ev, go } = w);
  await go('#upload'); await page.setInputFiles('#file', { name: 'heft.png', mimeType: 'image/png', buffer: photo }); await page.waitForSelector('#rOk', { timeout: 20000 }).catch(() => { });
  ok('Zwischenserver: Foto wird gelesen', await ev(() => document.querySelectorAll('#rK .rv-row').length === 6));
  ok('Zwischenserver: Anfrage geht dorthin, ohne Schlüssel im Browser', /^https:\/\/palabra-ki\.test\.workers\.dev\/v1beta\/models\/.+:generateContent$/.test((calls[0] || {}).url || '') && !(calls[0] || {}).key, JSON.stringify(calls[0] && { url: calls[0].url, key: calls[0].key }));
  ok('Zwischenserver: keine JS-Fehler', !w.errors.length, [...new Set(w.errors)].join(' | ')); await w.close();

  /* ---------- 3: Fehlermeldungen des gemeinsamen Zugangs ---------- */
  console.log('3 Fehlermeldungen');
  for (const [status, re, what] of [[429, /gemeinsame KI-Kontingent/, 'Kontingent aufgebraucht'], [403, /gemeinsame KI-Zugang wurde abgelehnt/, 'Schlüssel gesperrt']]) {
    w = await world('key', { status }); ({ page, calls, ev, go } = w);
    await go('#upload'); await page.setInputFiles('#file', { name: 'heft.png', mimeType: 'image/png', buffer: photo }); await sleep(2500);
    const t = await ev(() => document.body.innerText); ok(`${what}: verständliche Meldung, zurück zur Upload-Seite`, re.test(t) && await ev(() => !!document.querySelector('#dz')), (t.match(/[^\n]*gemeinsame[^\n]*/) || [''])[0]);
    await w.close();
  }

  /* ---------- 4: eigener Schlüssel hat Vorrang ---------- */
  console.log('4 Eigener Schlüssel');
  w = await world('key', { ownKey: 'MEIN-EIGENER' }); ({ page, calls, ev, go } = w);
  await go('#upload'); await page.setInputFiles('#file', { name: 'heft.png', mimeType: 'image/png', buffer: photo }); await page.waitForSelector('#rOk', { timeout: 20000 }).catch(() => { });
  ok('Eigener Schlüssel wird statt des gemeinsamen benutzt', (calls[0] || {}).key === 'MEIN-EIGENER', (calls[0] || {}).key); await w.close();

  /* ---------- 5: ganz ohne KI ---------- */
  console.log('5 Ohne KI');
  w = await world('none'); ({ page, calls, ev, go } = w);
  await go('#upload'); ok('Ohne KI: Hinweis auf den Schlüssel im Profil', await ev(() => /Gemini-Schlüssel/.test(document.querySelector('#view').innerText)));
  await page.setInputFiles('#file', { name: 'heft.png', mimeType: 'image/png', buffer: photo }); await sleep(1200);
  ok('Ohne KI: Foto wählen erklärt, was fehlt, und es geht keine Anfrage raus', !calls.length && /nicht eingerichtet|Gemini-Schlüssel/.test(await ev(() => document.body.innerText)) && await ev(() => !!document.querySelector('#dz')));
  await page.locator('#paste').tap(); await sleep(500); await page.locator('#pT').fill('la mesa = der Tisch\nla silla = der Stuhl\nla ventana - das Fenster'); await sleep(200);
  ok('Text einfügen erkennt 3 Karten', await ev(() => /3 Karten/.test(document.querySelector('#pI').textContent)), await ev(() => document.querySelector('#pI').textContent));
  await page.locator('#pOk').tap(); await sleep(600); await page.locator('#rT').fill('Möbel'); await page.locator('#rOk').tap(); await sleep(800);
  ok('Eingefügter Text wird als Einheit gespeichert', await ev(async () => { const m = await import('./store.js'); return m.decks('es').some(d => d.title === 'Möbel' && d.cards.length === 3); }));
  await page.locator('#more').tap(); await sleep(500); await page.locator('#demo').tap(); await page.waitForSelector('#rOk', { timeout: 8000 }).catch(() => { });
  ok('Beispielblatt läuft ohne KI bis zur Prüf-Liste', await ev(() => document.querySelectorAll('#rK .rv-row').length > 3), await ev(() => document.querySelectorAll('#rK .rv-row').length + ' Zeilen'));
  await page.locator('#rNo').tap(); await sleep(400); ok('Verwerfen führt zurück', await ev(() => !!document.querySelector('#dz')));
  await go('#anruf'); await page.locator('#callGo').tap(); await sleep(2200); ok('Ohne KI: Anruf spielt das Beispielgespräch', await ev(() => document.querySelectorAll('#chat .msg.ai:not(.typing)').length >= 1), await ev(() => document.querySelector('#chat').innerText.slice(0, 80).replace(/\n+/g, ' | ')));
  ok('Ohne KI: keine JS-Fehler', !w.errors.length, [...new Set(w.errors)].join(' | ')); await w.close();

  const bad = res.filter(r => !r[1]); console.log(`\n== KI und Upload: ${res.length - bad.length} von ${res.length} bestanden`); bad.forEach(b => console.log('  FEHLER', b[0], String(b[2]).slice(0, 300)));
})().catch(e => { console.error('ABBRUCH', e); process.exit(1); });
