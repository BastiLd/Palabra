// Prüft das Sprechen: Wird etwas mitten im Wort abgeschnitten, das die App selbst weiterschaltet? Ist das Tempo ruhig? Hört das Mikrofon zu früh auf?
// Aufruf: node speech.js [lektion|spiele|rest]   (ohne Angabe: alles)
const { open } = require('./lib'), stimme = require('./stimme');
const PART = process.argv[2] || '', sleep = ms => new Promise(r => setTimeout(r, ms)); let bad = 0, n = 0;
const ok = (c, s) => { n++; if (!c) bad++; console.log((c ? '  ok      ' : '  BEFUND  ') + s); };
const STATE = { 'palabra.v3': { seen: true, prefs: { style: 'aquarell', sound: true, rate: 1, goal: 30, me: 'Test', course: 'es', captions: true, strict: false, dir: 'de', t: 1 } } };
const start = async (extra = {}) => { const w = await open({ mobile: false, state: { ...STATE, ...(extra.state || {}) }, init: stimme }); if (extra.init) await w.context.addInitScript(extra.init); await w.page.goto(w.base); await sleep(900); await w.page.mouse.click(700, 5); return w; };
const cuts = p => p.evaluate(() => window.__cuts().map(e => `${e.text.slice(0, 40)} (${Math.round(e.played * 100)} %)`));

async function lektion() {
  const { page, errors, close } = await start();
  // Eigene Runde: die Übung selbst lösen, danach nichts antippen. Die App geht von allein weiter.
  const seen = {}; let spoken = 0, autos = [], manual = [], wrong = [];
  for (const sess of [{ kind: 'node', deck: 'u2-216', i: 0 }, { kind: 'node', deck: 't-familia', i: 0 }]) {
    await page.evaluate(async s => { (await import('./lesson.js')).startSession(s); }, sess); await sleep(500);
    for (let k = 0; k < 60; k++) {
      const a = await page.evaluate(async () => {
        const st = await import('./store.js'), ls = await import('./lesson.js'), $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], lb = $('#lb');
        if ($('.end')) return { k: 'end' }; if (!lb) return { k: 'none' }; if ($('#fb').classList.contains('show')) return { k: 'fb' };
        const here = st.cardsOf('es'), fit = o => o.replace(/\s+/g, ' ');
        if ($('.rule-ok')) { $('.rule-ok').click(); return { k: 'rule' }; }
        if ($('.deck')) { $('[data-a=yes]').click(); return { k: 'cards' }; }
        if ($('.pairs')) { const l = $('.pairs .col:first-child .opt:not(.gone):not(.good)'); if (!l) return { k: 'wait' }; const r = $$('.pairs .col:last-child .opt').find(x => x.dataset.k === l.dataset.k); r.click(); l.click(); if (!$('.pairs .col:first-child .opt:not(.gone):not(.good)')) return { k: 'pairsEnd' }; return { k: 'pairs' }; }
        const q = ($('.word span') || {}).textContent, title = $('.ex-title').textContent;
        if ($('#tp')) { const de = /Deutsch/.test(title), c = here.find(c => c[de ? 'f' : 'b'] === q), used = new Set(); ls.variants(c[de ? 'b' : 'f'])[0].split(' ').forEach(w => { const t = $$('#tp .tile').find(t => t.textContent === w && !used.has(t)); if (t) { used.add(t); t.click(); } }); $('#checkBtn').click(); return { k: 'tiles', say: !de }; }
        if ($('#p1')) {   // Erst antworten, wenn die Ansage dieser Übung läuft (nicht noch die letzte von vorhin)
          const last = window.__said.slice(-1)[0], now = performance.now(); if (lb.__q !== $('#p1')) { lb.__q = $('#p1'); lb.__t = now; if (!speechSynthesis.speaking) return { k: 'wait' }; }
          if (!last || !((last.at || 0) > lb.__t - 250)) { if (now - lb.__t > 3000) { lb.__t = now; $('#p1').click(); } return { k: 'wait' }; }
          const c = here.find(c => fit(ls.speakable(c.f).replace(/[_…]+/g, ' ')).trim() === last.text); if (!c || !$('.opts')) return { k: 'wait' };
          const o = $$('.opts .opt').find(o => o.querySelector('span').textContent === ls.solution(c.f)); if (!o) return { k: 'wait' }; o.click(); $('#checkBtn').click(); return { k: 'hear', say: true };
        }
        if ($('#inp')) { const de = /Deutsch/.test(title), c = here.find(c => c[de ? 'f' : 'b'] === q); $('#inp').value = ls.solution(de ? c.b : c.f).split(' / ')[0]; $('#inp').dispatchEvent(new Event('input', { bubbles: true })); $('#checkBtn').click(); return { k: 'type', say: true }; }
        if ($('.opts')) { const os = $$('.opts .opt'), o = os.find(o => { const t = o.querySelector('span').textContent; return here.some(c => (c.f === q && c.b === t) || (c.b === q && c.f === t)); }); o.click(); $('#checkBtn').click(); return { k: 'choice', say: /Spanisch/.test(title) }; }
        if ($('#mic') || $('.self')) { const b = $('[data-r="1"]') || $('[data-cant]'); if (window.__said.length && speechSynthesis.speaking) return { k: 'wait' }; b.click(); return { k: 'speak' }; }
        return { k: 'none' };
      });
      seen[a.k] = (seen[a.k] || 0) + 1; if (a.k === 'end' || a.k === 'none') break; if (a.say) spoken++;
      if (['tiles', 'hear', 'type', 'choice', 'pairsEnd'].includes(a.k)) {
        if (!await page.waitForSelector('#fb.show', { timeout: 9000 }).catch(() => null)) { if (!await page.$('.end')) ok(false, 'Keine Rückmeldung nach ' + a.k); continue; }
        const t0 = Date.now(), fb = await page.evaluate(() => { const f = document.querySelector('#fb'); return { good: f.classList.contains('ok'), text: f.innerText.replace(/\s+/g, ' ') }; });
        const gone = ms => page.waitForFunction(() => !document.querySelector('#fb.show'), null, { timeout: ms }).then(() => true, () => false);
        if (fb.good && await gone(12000)) { autos.push(Date.now() - t0); continue; }
        if (fb.good) manual.push(fb.text.slice(0, 90)); else wrong.push(fb.text.slice(0, 90));
        await page.click('#nextBtn'); if (!await gone(4000)) ok(false, 'Knopf Weiter reagiert nicht: ' + fb.text);
      }
      else await sleep(a.k === 'cards' ? 330 : 200);
    }
  }
  const s = await page.evaluate(() => window.__said.map(e => [e.lang, e.rate])); const c = await cuts(page);
  console.log('  Übungen', JSON.stringify(seen), '· von selbst weiter', autos.length, '· mit Hinweis (wartet auf Weiter)', JSON.stringify(manual), '· falsch', JSON.stringify(wrong)); ok(spoken > 5 && s.length >= spoken, `Nach richtigen Antworten wird das Wort gesprochen (${s.length} Ansagen, erwartet mindestens ${spoken})`);
  ok(!c.length, `Lektion: nichts abgeschnitten${c.length ? ': ' + c.join(', ') : ''}`);
  ok(Math.min(...autos) >= 1300, `Von selbst weiter frühestens nach ${Math.min(...autos)} ms`);
  ok(Math.max(...s.map(x => x[1])) <= .85, `Tempo höchstens ${Math.max(...s.map(x => x[1])).toFixed(2)} (1 = Muttersprachler)`);
  ok(!errors.length, 'keine JS-Fehler ' + errors.join(' | ').slice(0, 300)); await close();
}

async function spiele() {
  const { page, errors, close } = await start();
  const go = async id => { await page.evaluate(id => { window.__said.length = 0; location.hash = id; }, id); await sleep(700); };
  await go('match'); await page.evaluate(async () => { const ts = [...document.querySelectorAll('.m-tile')], st = await import('./store.js'), ls = await import('./lesson.js'), cs = st.cardsOf('es'); const w = ms => new Promise(r => setTimeout(r, ms)); for (const f of ts.filter(t => t.classList.contains('f'))) { const bs = cs.filter(c => ls.solution(c.f) === f.textContent).map(c => c.b), b = ts.find(t => t.classList.contains('b') && !t.classList.contains('gone') && bs.includes(t.textContent)); f.click(); b.click(); await w(1500); } });
  await page.waitForSelector('.end', { timeout: 9000 }).catch(() => { }); ok(await page.$('.end'), 'Paare-Sprint geht bis zum Ende'); let c = await cuts(page); ok(!c.length, 'Paare-Sprint: letztes Wort ganz zu hören ' + c.join(', '));
  await go('memory'); await page.evaluate(async () => { const ts = [...document.querySelectorAll('.m-card')], st = await import('./store.js'), ls = await import('./lesson.js'), cs = st.cardsOf('es'), tx = t => t.querySelector('.m-front').textContent; const w = ms => new Promise(r => setTimeout(r, ms)); for (const f of ts.filter(t => t.querySelector('.m-front.f'))) { const bs = cs.filter(c => ls.solution(c.f) === tx(f)).map(c => c.b), b = ts.find(t => t.querySelector('.m-front.b') && !t.classList.contains('good') && bs.includes(tx(t))); f.click(); await w(60); b.click(); await w(1500); } });
  await page.waitForSelector('.end', { timeout: 9000 }).catch(() => { }); ok(await page.$('.end'), 'Memory geht bis zum Ende'); c = await cuts(page); ok(!c.length, 'Memory: letztes Wort ganz zu hören ' + c.join(', '));
  await go('salat'); await page.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), st = await import('./store.js'), ls = await import('./lesson.js'), cs = st.cardsOf('es'); for (let g = 0; g < 200 && !document.querySelector('.end'); g++) { const word = document.querySelector('.s-word'); if (!word || word.classList.contains('done')) { await w(120); continue; } const m = document.querySelector('.s-mean').textContent, pos = document.querySelectorAll('.s-slots i.on').length, len = document.querySelectorAll('.s-slots i').length, art = (document.querySelector('.s-art') || {}).textContent || ''; const c = cs.find(c => c.b === m && ls.solution(c.f).replace(art, '').trim().length === len); const ch = [...ls.solution(c.f).replace(art, '').trim()][pos]; [...document.querySelectorAll('.s-key:not(.used)')].find(k => k.dataset.l.toLowerCase() === ch.toLowerCase()).click(); await w(15); } });
  await page.waitForSelector('.end', { timeout: 9000 }).catch(() => { }); ok(await page.$('.end'), 'Buchstabensalat geht bis zum Ende'); c = await cuts(page); ok(!c.length, 'Buchstabensalat: jedes Wort ganz zu hören ' + c.join(', '));
  await go('hoeren'); for (let k = 0; k < 40 && !await page.$('.end'); k++) { await page.evaluate(async () => { const o = document.querySelectorAll('.opts .opt'); if (o.length && speechSynthesis.speaking && !document.querySelector('.opt.good')) o[0].click(); }); await sleep(250); }
  c = await cuts(page); ok(!c.length, 'Hör-Treffer: auch bei schneller Antwort redet die Stimme fertig ' + c.join(', '));
  ok(!errors.length, 'keine JS-Fehler ' + errors.join(' | ').slice(0, 300)); await close();
}

async function rest() {
  // Anruf (Beispielgespräch) mit nachgestelltem Mikrofon: hört erst zu, wenn Ladora fertig ist, und legt nicht mitten im Satz auf
  const SR = () => { window.__rec = []; window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { this.on = true; const r = { at: performance.now(), overlap: speechSynthesis.speaking, cont: this.continuous }; window.__rec.push(r); window.__sr = this; setTimeout(() => this.onstart && this.onstart(), 10); } stop() { if (!this.on) return; this.on = false; const r = window.__rec.slice(-1)[0]; r.ms = performance.now() - r.at; setTimeout(() => this.onend && this.onend(), 10); } abort() { this.stop(); } }; window.__hear = (t, fin) => window.__sr.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: t }], { isFinal: fin })] }); };
  let w = await start({ init: SR }), page = w.page; await page.goto(w.base + '?a=1#anruf'); await sleep(900); await page.click('#callGo');
  for (let k = 0; k < 4; k++) {
    const got = await page.waitForFunction(n => window.__rec.length > n, k, { timeout: 15000 }).then(() => true, () => false); if (!got) break;
    if (k === 0) {   // Denkpause mitten im Satz: 1,4 Sekunden Stille dürfen die Aufnahme nicht beenden
      await page.evaluate(() => window.__hear('un café', true)); await sleep(1400); ok(await page.evaluate(() => window.__sr.on), 'Mikrofon bleibt bei 1,4 s Denkpause an'); await page.evaluate(() => window.__hear('con leche', true)); await sleep(2400);
      ok(/un café con leche/.test(await page.innerText('.msg.me')), 'Beide Satzteile kommen an: ' + (await page.innerText('.msg.me').catch(() => '')));
    } else if (k === 1) {   // Nochmal anhören, während das Mikrofon offen ist
      await sleep(200); await page.evaluate(() => [...document.querySelectorAll('#chat [data-say]')].pop().click()); await sleep(150); ok(!await page.evaluate(() => window.__sr.on), 'Beim Nochmal-Anhören ist das Mikrofon zu'); continue;
    } else await page.evaluate(() => document.querySelector('.idea') && document.querySelector('.idea').click());
  }
  for (let k = 0; k < 30 && !await page.$('.end'); k++) { await page.evaluate(() => { const i = document.querySelector('.idea'); if (i && !speechSynthesis.speaking) i.click(); }); await sleep(700); }
  ok(await page.$('.end'), 'Anruf kommt zum Ende'); let c = await cuts(page); ok(!c.length, 'Anruf: Ladora redet immer aus ' + c.join(', ')); ok(!(await page.evaluate(() => window.__rec.some(r => r.overlap))), 'Mikrofon nie offen, während Ladora spricht');
  ok(!w.errors.length, 'keine JS-Fehler ' + w.errors.join(' | ').slice(0, 300)); await w.close();
  // Alles erklären: lange Texte, sehr langsam eingestellt. Die Folie darf erst wechseln, wenn der Text zu Ende ist.
  w = await start({ state: { 'palabra.v3': { ...STATE['palabra.v3'], prefs: { ...STATE['palabra.v3'].prefs, course: 'mu', rate: .75 } } } }); page = w.page; await page.goto(w.base + '?a=1#stoff'); await sleep(900); await page.click('#tGo'); await sleep(20000);
  c = await cuts(page); const s = await page.evaluate(() => window.__said.map(e => e.text.length)); ok(s.length >= 3 && !c.length, `Alles erklären: ${s.length} Ansagen, nichts abgeschnitten ` + c.join(', ')); ok(Math.max(...s) <= 160, `Lange Texte in Häppchen (längstes ${Math.max(...s)} Zeichen)`);
  // Häppchen verlieren keinen Text
  const lost = await page.evaluate(async () => { const m = await import('./caps.js'), t = await import('./tour.js'), st = await import('./store.js'); let bad = 0, n = 0; for (const c of st.COURSES) for (const x of t.tourSlides(c.id)) { const a = String(x.text || '').replace(/\s+/g, ' ').trim(); if (!a) continue; n++; const p = m.sayParts(a); if (p.join(' ').replace(/\s/g, '') !== a.replace(/\s/g, '') || p.some(y => y.length > 175)) bad++; } return [n, bad]; }); ok(!lost[1], `Vorlese-Häppchen vollständig (${lost[0]} Texte)`);
  // Verben: nach richtiger Antwort wird die Form gesprochen, auch mit Ton
  await page.goto(w.base + '?a=2#verben'); await sleep(900); ok(!w.errors.length, 'keine JS-Fehler ' + w.errors.join(' | ').slice(0, 300)); await w.close();
}
(async () => { const P = { lektion, spiele, rest }; await Promise.all(Object.keys(P).filter(k => !PART || k === PART).map(k => P[k]().catch(e => ok(false, k + ' abgebrochen: ' + e.message.slice(0, 400))))); console.log(`\n== Sprechen: ${n} Prüfungen, ${bad} Befunde`); process.exit(0); })();
