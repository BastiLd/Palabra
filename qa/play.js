// Spielt Lernrunden wie ein Mensch durch (echte Klicks), meldet Hänger, Fehler, verdeckte Knöpfe, Überläufe.
// Aufruf: node play.js <kurs> <modus> [mobile|desktop] [wrongRate]
const { open } = require('./lib');
const fs = require('fs');
const [, , COURSE = 'es', MODE = 'nodes', DEV = 'mobile', WR = '0.12'] = process.argv;
const wrongRate = parseFloat(WR), shots = __dirname + '/play-shots'; fs.mkdirSync(shots, { recursive: true });
const seenShot = new Set(), issues = [], log = (...a) => console.log(...a);
const issue = s => { if (!issues.includes(s)) { issues.push(s); log('  ISSUE', s); } };

const SPEECH_STUB = () => {
  window.__said = []; const ss = window.speechSynthesis; if (!ss) return;
  ss.speak = u => { window.__said.push({ text: u.text, lang: u.lang }); setTimeout(() => { try { u.onend && u.onend({}); } catch { } }, 60); };
  ss.cancel = () => { }; ss.resume = () => { };
};

// Läuft in der Seite: schaut, welche Übung gerade da ist, und sagt, was zu tun ist
async function look(wrong) {
  const st = await import('./store.js'), ls = await import('./lesson.js');
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const v = $('#view'), lb = $('#lb'), out = { warn: [] };
  document.querySelectorAll('[data-bot]').forEach(e => e.removeAttribute('data-bot'));
  const mark = (el, n) => { el.setAttribute('data-bot', n); return `[data-bot="${n}"]`; };
  if (document.documentElement.scrollWidth > Math.min(innerWidth, screen.width) + 1) out.warn.push('seite breiter als bildschirm: ' + document.documentElement.scrollWidth);
  if (/undefined|NaN|\[object/.test(v.innerText)) out.warn.push('text enthält undefined/NaN: ' + v.innerText.slice(0, 200));
  // abgeschnittener Text in Knöpfen und Wörtern
  $$('.opt span, .word span, .tile, .fcard b, .btn', v).forEach(el => { if (el.offsetParent && el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible') out.warn.push('text abgeschnitten: ' + el.textContent.slice(0, 60)); const r = el.getBoundingClientRect(); if (el.offsetParent && r.width && (r.right > innerWidth + 1 || r.left < -1)) out.warn.push('ragt aus dem bildschirm: ' + el.className + ' ' + el.textContent.slice(0, 50)); });
  if ($('.end', v)) { out.kind = 'end'; out.text = $('.end', v).innerText.replace(/\n+/g, ' | ').slice(0, 300); return out; }
  if (!lb) { out.kind = 'none'; out.text = v.innerText.slice(0, 200); return out; }
  const fb = $('#fb'); if (fb && fb.classList.contains('show')) { out.kind = 'fb'; out.ok = fb.classList.contains('ok'); out.text = fb.innerText.replace(/\n+/g, ' | ').slice(0, 300); out.next = '#nextBtn'; out.mine = !!$('#mineBtn', fb); return out; }
  const title = ($('.ex-title', lb) || {}).textContent || ''; out.title = title;
  const all = st.cardsOf(null), cid = st.S.prefs.course, here = st.cardsOf(cid);
  const find = (txt, sides = ['f', 'b']) => here.find(c => sides.some(s => c[s] === txt)) || all.find(c => sides.some(s => c[s] === txt));
  const said = (window.__said || []).slice(-1)[0];
  if ($('.rule-ok', lb)) { out.kind = 'rule'; out.clicks = ['.rule-ok']; if ($('.ohm-k', lb)) { out.clicks = [mark($$('.ohm-k', lb)[0], 'o1'), mark($$('.ohm-k', lb)[1], 'o2'), '.rule-ok']; } return out; }
  if ($('.deck', lb)) { out.kind = 'cards'; out.n = $$('.fcard', lb).length; out.top = ($('.deck .fcard:last-child', lb) || {}).innerText; out.flip = '.deck .fcard:last-child'; out.yes = '[data-a=yes]'; out.no = '[data-a=no]'; return out; }
  if ($('.pairs', lb)) { out.kind = 'pairs'; const L = $$('.pairs .col:first-child .opt:not(.gone):not(.good)', lb), R = $$('.pairs .col:last-child .opt:not(.gone):not(.good)', lb); if (!L.length) { out.wait = true; return out; }
    const l = L[0], r = wrong && R.length > 1 ? R.find(x => x.dataset.k !== l.dataset.k) : R.find(x => x.dataset.k === l.dataset.k); if (!r) out.warn.push('paar ohne partner: ' + l.textContent); out.clicks = [mark(l, 'l'), r && mark(r, 'r')].filter(Boolean); out.cnt = L.length; return out; }
  if ($('#tp', lb)) { out.kind = 'tiles'; const q = $('.word span', lb).textContent, de = /Deutsch/.test(title), have = $$('#tp .tile', lb).map(t => t.textContent), fits = c => ls.variants(c[de ? 'b' : 'f'])[0].trim().split(' ').every(w => have.includes(w)); const c = [...here, ...all].find(c => c[de ? 'f' : 'b'] === q && fits(c)) || find(q, [de ? 'f' : 'b']); if (!c) { out.warn.push('tiles: karte nicht gefunden: ' + q); return out; }
    let words = ls.variants(c[de ? 'b' : 'f'])[0].trim().split(' '); if (wrong) words = words.length > 1 ? [...words].reverse() : [$$('#tp .tile', lb).find(t => t.textContent !== words[0]).textContent];
    const used = new Set(); out.clicks = []; words.forEach((w, i) => { const t = $$('#tp .tile', lb).find(t => t.textContent === w && !used.has(t)); if (!t) { out.warn.push(`tiles: kachel fehlt "${w}" für "${q}"`); return; } used.add(t); out.clicks.push(mark(t, 't' + i)); });
    out.tiles = $$('#tp .tile', lb).length; out.check = true; out.q = q; return out; }
  if ($('#p1', lb) && $('.opts', lb)) { out.kind = 'hear'; const opts = $$('.opts .opt', lb); const t = said && said.text; const c = [...here, ...all].find(c => ls.speakable(c.f).replace(/[_…]+/g, ' ').trim() === t); if (!c) { out.warn.push('hear: gesagtes nicht gefunden: ' + t); out.clicks = [mark(opts[0], 'h')]; out.check = true; return out; }
    const good = opts.find(o => $('span', o).textContent === ls.solution(c.f)); if (!good) { out.wait = true; out.q = 'hear-wartet'; return out; } const pick = wrong ? opts.find(o => o !== good) : good; out.clicks = [mark(pick || opts[0], 'h')]; out.check = true; out.nopts = opts.length; return out; }
  if ($('#p1', lb) && $('#inp', lb)) { out.kind = 'listen'; const t = said && said.text; const c = [...here, ...all].find(c => ls.speakable(c.f).replace(/[_…]+/g, ' ').trim() === t); out.fill = wrong ? 'xx' : (c ? ls.solution(c.f).split(' / ')[0] : t); out.check = true; return out; }
  if ($('.wrong-sample', lb)) { out.kind = 'fix'; const q = $('.wrong-sample span', lb).textContent; const c = find(q, ['f']); out.fill = wrong ? q : c.b; out.check = true; return out; }
  if ($('.opts', lb)) { out.kind = 'choice'; const q = $('.word span', lb).textContent, opts = $$('.opts .opt', lb), texts = opts.map(o => $('span', o).textContent);
    if (new Set(texts).size !== texts.length) out.warn.push('choice: doppelte Antworten: ' + texts.join(' | ')); if (opts.length < 2) out.warn.push('choice: nur ' + opts.length + ' Antwort(en) bei: ' + q);
    const cands = [...here, ...all].filter(c => c.f === q || c.b === q); let good = null;
    for (const c of cands) { good = opts.find(o => { const t = $('span', o).textContent; return c.f === q ? t === c.b : t === c.f; }); if (good) break; }
    if (!good) { out.warn.push('choice: keine richtige Antwort gefunden für: ' + q + ' :: ' + texts.join(' | ')); good = opts[0]; }
    const nGood = opts.filter(o => { const t = $('span', o).textContent; return cands.some(c => c.f === q ? t === c.b : t === c.f); }).length; if (nGood > 1) out.warn.push('choice: mehrere richtige Antworten: ' + q + ' :: ' + texts.join(' | '));
    out.fresh = !!$('.new-badge', lb); out.peek = $('#peek', lb) ? '#peek' : null;
    const pick = wrong && opts.length > 1 ? (opts.find(o => o !== good && !o.classList.contains('gone')) || good) : good; out.clicks = [mark(pick, 'c')]; out.check = true; out.q = q; out.nopts = opts.length; return out; }
  if ($('.self', lb)) { out.kind = 'speak'; out.clicks = [wrong ? '[data-r="0"]' : '[data-r="1"]']; return out; }
  if ($('#mic', lb)) { out.kind = 'speak-mic'; out.clicks = ['[data-cant=speak]']; return out; }
  if ($('#inp', lb)) { out.kind = 'type'; const q = $('.word span', lb).textContent; const de = /Deutsch/.test(title), cf = find(q, ['f']), qa = /Antwort/.test(title) || !!(cf && st.deckKind(st.deckById(cf.deck)) === 'qa' && !/Schreib es auf/.test(title)); const c = find(q, [qa || de ? 'f' : 'b']); if (!c) { out.warn.push('type: karte nicht gefunden: ' + q); out.fill = '?'; out.check = true; return out; }
    out.fill = wrong ? 'falsch' : ls.solution(qa || de ? c.b : c.f).split(' / ')[0]; out.check = true; out.q = q; return out; }
  out.kind = 'unknown'; out.text = lb.innerText.slice(0, 200); return out;
}

async function playSession(page, name, opts = {}) {
  let steps = 0, lastSig = '', same = 0; const kinds = {};
  for (; steps < 900; steps++) {
    const wrong = Math.random() < (opts.wrong != null ? opts.wrong : wrongRate);
    let a; try { a = await page.evaluate(look, wrong); } catch (e) { issue(`${name}: look() Fehler ${e.message.slice(0, 200)}`); break; }
    a.warn.forEach(w => issue(`${name} [${a.kind}] ${w}`));
    const sig = a.kind + '|' + (a.title || '') + '|' + (a.q || a.top || a.text || '') + '|' + (a.cnt || '');
    same = sig === lastSig ? same + 1 : 0; lastSig = sig;
    if (same > 12) { issue(`${name}: hängt bei ${sig.slice(0, 160)}`); await page.screenshot({ path: `${shots}/STUCK-${COURSE}-${Date.now()}.png` }); return false; }
    const key = `${COURSE}-${DEV}-${a.kind}${a.kind === 'fb' ? (a.ok ? '-ok' : '-bad') : ''}${a.fresh ? '-fresh' : ''}`;
    if (!seenShot.has(key) && a.kind !== 'none') { seenShot.add(key); await page.waitForTimeout(350); await page.screenshot({ path: `${shots}/${key}.png` }); }
    kinds[a.kind] = (kinds[a.kind] || 0) + 1; if (process.env.V) log("     ", a.kind, a.title, (a.q || a.top || a.text || "").replace(/\n/g, " ").slice(0, 80), a.fill || "");
    const click = async sel => { try { await page.click(sel, { timeout: 2500 }); } catch (e) { issue(`${name} [${a.kind}] Klick ging nicht: ${sel} :: ${(a.q || a.title || '').slice(0, 60)} :: ${e.message.split('\n').slice(0, 3).join(' ').slice(0, 260)}`); try { await page.screenshot({ path: `${shots}/CLICK-${COURSE}-${a.kind}-${Date.now()}.png` }); } catch { } await page.evaluate(s => { const el = document.querySelector(s); el && el.click(); }, sel); } };
    if (a.kind === 'end') { log(`   ✓ ${name}: ${steps} Schritte, ${JSON.stringify(kinds)} :: ${a.text.slice(0, 110)}`); return true; }
    if (a.kind === 'none') { log(`   – ${name}: keine Runde (${a.text.slice(0, 80)})`); return null; }
    if (a.kind === 'unknown') { issue(`${name}: unbekannte Übung ${a.text}`); return false; }
    if (a.kind === 'fb') { if (a.mine && Math.random() < .15) await click('#mineBtn'); else if (a.ok && Math.random() < .25) await page.waitForTimeout(1700); else if (a.ok) await page.click(a.next, { timeout: 1500 }).catch(() => { }); else await click(a.next); await page.waitForTimeout(120); continue; }
    if (a.kind === 'cards') { if (Math.random() < .7) { await click(a.flip); await page.waitForTimeout(150); } await click(wrong ? a.no : a.yes); await page.waitForTimeout(330); continue; }
    if (a.wait) { await page.waitForTimeout(250); continue; }
    if ((a.kind === 'hear' || a.kind === 'listen') && same === 0) { await page.waitForTimeout(650); lastSig = sig; steps--; continue; }
    if (a.peek && Math.random() < .5) { await click(a.peek); await page.waitForTimeout(80); }
    if (opts.hint && Math.random() < .2 && await page.isVisible('#hintBtn') && await page.isEnabled('#hintBtn')) { await click('#hintBtn'); await page.waitForTimeout(150); if (a.kind === 'choice') continue; }
    if (a.fill != null) { try { await page.fill('#inp', a.fill, { timeout: 2000 }); } catch (e) { issue(`${name} [${a.kind}] Tippen ging nicht: ${e.message.slice(0, 160)}`); } }
    for (const c of a.clicks || []) { await click(c); await page.waitForTimeout(a.kind === 'pairs' ? 90 : 40); }
    if (a.kind === 'pairs') { await page.waitForTimeout(300); continue; }
    if (a.check) { if (await page.isDisabled('#checkBtn')) issue(`${name} [${a.kind}] Prüfen bleibt gesperrt: ${(a.q || '').slice(0, 80)}`); else if (a.fill != null && Math.random() < .5) await page.keyboard.press('Enter'); else await click('#checkBtn'); }
    await page.waitForTimeout(150);
  }
  issue(`${name}: nach 900 Schritten nicht fertig`); return false;
}

(async () => {
  const { page, base, errors, close } = await open({ mobile: DEV.startsWith('mobile'), init: SPEECH_STUB, extra: process.env.VP ? { viewport: { width: +process.env.VP.split('x')[0], height: +process.env.VP.split('x')[1] } } : {}, state: { 'palabra.v3': { seen: true, prefs: { style: process.env.STYLE || 'aquarell', sound: false, rate: 1, goal: 30, me: 'Test', course: COURSE, captions: true, strict: false, dir: 'de', t: 1 } } } });
  await page.goto(base); await page.waitForTimeout(1200);
  await page.evaluate(async c => { const m = await import('./store.js'); m.S.prefs.course = c; m.S.prefs.sound = false; m.S.seen = true; m.touch('prefs'); document.documentElement.dataset.course = c; dispatchEvent(new Event('hashchange')); }, COURSE);
  const start = async sess => { await page.evaluate(async s => { location.hash = '#heute'; await new Promise(r => setTimeout(r, 60)); (await import('./lesson.js')).startSession(s); }, sess); await page.waitForTimeout(450); };
  const set = (fn, arg) => page.evaluate(fn, arg);
  const [pi, pn] = (process.env.PART || '0/1').split('/').map(Number);   // in Teilen nebeneinander starten: PART=0/4 bis PART=3/4
  if (MODE === 'nodes') {
    const decks = await page.evaluate(async c => { const m = await import('./store.js'); return m.decks(c).map(d => ({ id: d.id, title: d.title, n: m.nodes(d).length, ks: m.nodes(d).map(n => n.k) })); }, COURSE);
    // SAMPLE=1: je Einheit die ersten zwei Lektionen, die erste Wiederholung und den Test (statt aller Knoten)
    const pickN = d => { if (!process.env.SAMPLE) return d.ks.map((_, i) => i); const L = d.ks.map((k, i) => k === 'lesson' ? i : -1).filter(i => i >= 0), R = d.ks.findIndex(k => k !== 'lesson'), T = d.ks.length - 1; return [...new Set([L[0], L[1], R, T].filter(i => i != null && i >= 0))].sort((a, b) => a - b); };
    for (const d of decks.filter((_, k) => k % pn === pi)) for (const i of pickN(d)) { await start({ kind: 'node', deck: d.id, i }); await playSession(page, `${d.id} #${i}`); }
  } else if (MODE === 'kinds') {
    for (const k of ['short', 'review', 'auto', 'long', 'all']) { await start(k === 'all' ? { kind: 'all', n: 20 } : { kind: k }); await playSession(page, k, { hint: true }); }
    // Richtung umdrehen
    await set(async () => { const m = await import('./store.js'); m.S.prefs.dir = 'fl'; m.touch('prefs'); });
    for (const k of ['auto', 'review', 'short']) { await start({ kind: k }); await playSession(page, k + ' (fl)', { hint: true }); }
    await set(async () => { const m = await import('./store.js'); m.S.prefs.dir = 'de'; m.touch('prefs'); });
    // Kann gerade nicht schreiben / zuhören / sprechen
    await set(async () => { const m = await import('./lesson.js'); m.muteFor('write'); });
    for (const k of ['auto', 'review']) { await start({ kind: k }); await playSession(page, k + ' (ohne Schreiben)'); }
    await set(async () => { const m = await import('./lesson.js'); m.muteFor('listen'); m.muteFor('speak'); m.muteFor('write', 0); });
    for (const k of ['auto', 'long']) { await start({ kind: k }); await playSession(page, k + ' (ohne Hören/Sprechen)'); }
    await set(async () => { const m = await import('./lesson.js'); m.muteFor('listen', 0); m.muteFor('speak', 0); });
    await start({ kind: 'mix', courses: ['es', 'en', 'ph', 'mu', 'bw', 'de', 'ma'], n: 21 }); await playSession(page, 'mix alle');
    // streng + flow aus
    await set(async () => { const m = await import('./store.js'); m.S.prefs.strict = true; m.S.prefs.flow = false; m.touch('prefs'); });
    await start({ kind: 'auto' }); await playSession(page, 'auto (streng, ohne flow)');
  } else if (MODE === 'test2') {
    // Test in 2 Tagen: jedes Wortpaket, Wiederholen, Probetest
    const packs = await page.evaluate(async () => { const st = await import('./store.js'); const ids = ['t-familia', 't-aspecto', 't-caracter', 't-berufe', 't-orte', 't-gustar', 't-frage']; return ids.flatMap(id => { const cs = st.cardsOf('es').filter(c => c.deck === id), n = Math.max(1, Math.ceil(cs.length / 12)), per = Math.ceil(cs.length / n); return [...Array(n)].map((_, i) => ({ title: id + ' ' + (i + 1), ids: cs.slice(i * per, (i + 1) * per).map(c => c.id) })); }); });
    for (const p of packs.filter((_, k) => k % pn === pi)) { await start({ kind: 'pack', ids: p.ids, title: p.title }); await playSession(page, 'pack ' + p.title); }
    if (pi === pn - 1) { await start({ kind: 'probe', decks: ['t-familia', 't-aspecto', 't-caracter', 't-berufe', 't-orte', 't-gustar', 't-frage'] }); await playSession(page, 'probetest'); }
    for (const p of packs.filter((_, k) => k % pn === pi).slice(0, 3)) { await start({ kind: 'pack', ids: p.ids, title: p.title + ' (nochmal)' }); await playSession(page, 'pack nochmal ' + p.title); }
  } else if (MODE === 'plan') {
    for (const mode of ['kurz', 'mittel', 'lang']) {
      await set(async ([c, mode]) => { const m = await import('./lesson.js'); m.planStop(c); m.planStart(c, mode, 5); }, [COURSE, mode]);
      for (let r = 0; r < 3; r++) { await start({ kind: 'plan' }); const ok = await playSession(page, `plan ${mode} Runde ${r + 1}`); if (ok === null) break; }
      const pl = await page.evaluate(async c => { const m = await import('./lesson.js'); const p = m.planOf(c); return p && { day: p.day, todo: p.todo.length, ids: p.ids.length, learned: p.learned, total: p.total }; }, COURSE); log('   plan', mode, JSON.stringify(pl));
    }
    // Portion fertig spielen -> Festigen
    await set(async c => { const m = await import('./lesson.js'); m.planStop(c); m.planStart(c, 'kurz', 5); }, COURSE);
    for (let r = 0; r < 14; r++) { const pl = await page.evaluate(async c => { const m = await import('./lesson.js'); const p = m.planOf(c); return p ? p.todo.length : -1; }, COURSE); await start({ kind: 'plan' }); const ok = await playSession(page, `plan kurz bis Festigen ${r + 1} (todo ${pl})`, { wrong: 0 }); if (ok === null || pl === 0) break; }
  }
  const es = [...new Set(errors)]; log(`\n== ${COURSE} ${MODE} ${DEV}: ${issues.length} Auffälligkeiten, ${es.length} JS-Fehler`); es.forEach(e => log('  JS', e));
  await close();
})();
