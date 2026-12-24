// Spiele, Verben-Trainer, Mischen und „Alles erklären“ wirklich durchspielen (echte Tipps), mit Prüfung auf Fehler und Überlauf.
// Aufruf: node others.js [games|gram|mix|tour|all] [breitexhöhe]
const { open } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const WHAT = process.argv[2] || 'all', VP = (process.argv[3] || '430x739').split('x').map(Number);
const res = []; const ok = (name, pass, info = '') => { res.push([name, pass, info]); if (!pass || process.env.V) console.log(pass ? '  ok  ' : '  FEHLER', name, info ? '· ' + String(info).slice(0, 300) : ''); };
const SHOTS = __dirname + '/shots';

(async () => {
  const w = await open({ mobile: true, extra: { viewport: { width: VP[0], height: VP[1] } }, init: () => { window.__said = []; const ss = window.speechSynthesis; if (ss) { ss.speak = u => { window.__said.push(u.text); setTimeout(() => { try { u.onend && u.onend({}); } catch { } }, 60); }; ss.cancel = () => { }; } },
    state: { 'palabra.v3': { seen: true, dd: { 'u2-216': 6, 'en-noise': 3, 'ph-em': 2 }, prefs: { style: process.env.STYLE || 'aquarell', sound: false, rate: 1, goal: 30, me: 'Test', course: 'es', captions: true, strict: false, dir: 'de', t: 1 } } } });
  const { page, base, errors } = w; const ev = (fn, a) => page.evaluate(fn, a);
  const go = async h => { await ev(h => { if (location.hash === h) dispatchEvent(new Event('hashchange')); else location.hash = h; }, h); await sleep(650); };
  const setCourse = c => ev(async c => { const m = await import('./store.js'); m.S.prefs.course = c; m.touch('prefs'); document.documentElement.dataset.course = c; }, c);
  const tap = async (sel, opt = {}) => { try { await page.locator(sel).first().tap({ timeout: 2500, ...opt }); return true; } catch (e) { return false; } };
  // Allgemeine Prüfung des sichtbaren Bildschirms
  const screen = async name => { const o = await ev(() => { const v = document.querySelector('#view'); const bad = []; if (document.documentElement.scrollWidth > Math.min(innerWidth, screen.width) + 1) bad.push('breiter als Bildschirm: ' + document.documentElement.scrollWidth); if (/undefined|NaN|\[object/.test(v.innerText)) bad.push('undefined/NaN im Text: ' + (v.innerText.match(/.{0,30}(undefined|NaN|\[object).{0,30}/) || [''])[0]);
      v.querySelectorAll('button, a.btn, .opt, .tile, .mem, .key, .chip, .gtopic').forEach(el => { if (!el.offsetParent) return; const r = el.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 2 || r.left < -2)) bad.push('ragt hinaus: ' + (el.className + ' ' + el.textContent).slice(0, 50)); });
      v.querySelectorAll('.opt span, .m-tile span, .m-front, .gtopic b, .btn span, .s-mean, #dw, #bw, #bm').forEach(el => { if (el.offsetParent && el.scrollWidth > el.clientWidth + 3 && getComputedStyle(el).overflow !== 'visible') bad.push('Text abgeschnitten: ' + el.textContent.slice(0, 40)); });
      return bad; }); ok(name + ': Bildschirm sauber', !o.length, o.slice(0, 4).join(' | ')); };
  await page.goto(base); await sleep(1500);

  /* ---------- Spiele ---------- */
  if (WHAT === 'all' || WHAT === 'games') {
    console.log('Spiele');
    for (const c of (process.env.GC || 'es,en,ph,mu,bw,de,ma').split(',')) {
      await setCourse(c); await go('#spiele'); await screen(`${c} Spiele-Übersicht`);
      const games = await ev(() => [...document.querySelectorAll('.games .game')].map(a => a.getAttribute('href')));
      ok(`${c}: sechs Spiele in der Übersicht`, games.length === 6, games.join(','));
      for (const g of games) {
        const full = c === 'es' || c === 'ph' || !['#regen', '#blitz'].includes(g);
        await go(g); await sleep(300);
        if (await ev(() => /Noch zu wenig Wörter/.test(document.querySelector('#view').innerText))) { ok(`${c} ${g}: zu wenig Wörter, saubere Meldung mit Rückweg`, await ev(() => !!document.querySelector('#view a[href="#spiele"]'))); continue; }
        await screen(`${c} ${g}`); if (c === 'es' || c === 'ph') await page.screenshot({ path: `${SHOTS}/spiel-${c}-${g.slice(1)}-${VP[0]}.png` });
        const t0 = Date.now(); let ended = false, moves = 0;
        while (Date.now() - t0 < (g === '#regen' ? 75000 : g === '#blitz' ? 60000 : 60000)) {
          if (await ev(() => !!document.querySelector('.end'))) { ended = true; break; }
          if (!full && Date.now() - t0 > 6000) break;
          if (g === '#match') { const pair = await ev(async () => { const m = await import('./store.js'), l = await import('./lesson.js'); const all = [...document.querySelectorAll('.m-tile')].map(x => x.textContent), cs = m.cardsOf(m.S.prefs.course).filter(c => (all.includes(l.solution(c.f)) || all.includes(c.f)) && all.includes(c.b)); const id = t => { const c = cs.find(c => l.solution(c.f) === t || c.f === t || c.b === t); return c && c.id; }; const ts = [...document.querySelectorAll('.m-tile:not(.gone):not(.good)')]; if (ts.length < 2) return null; const a = ts[0], ia = id(a.textContent); const b = ts.slice(1).find(x => id(x.textContent) === ia && x.className !== a.className) || ts.slice(1).find(x => id(x.textContent) === ia) || ts[1]; return [a.dataset.i, b.dataset.i]; });
            if (pair) { if (moves === 1) { await tap(`.m-tile[data-i="${pair[0]}"]`); const other = await ev(i => { const t = [...document.querySelectorAll('.m-tile:not(.gone):not(.good)')].find(x => x.dataset.i !== i && !x.classList.contains('sel')); return t && t.dataset.i; }, pair[0]); await tap(`.m-tile[data-i="${other}"]`); } else { await tap(`.m-tile[data-i="${pair[0]}"]`); await tap(`.m-tile[data-i="${pair[1]}"]`); } moves++; } await sleep(300); }
          else if (g === '#memory') { const pair = await ev(async () => { const m = await import('./store.js'), l = await import('./lesson.js'); const all = [...document.querySelectorAll('.m-card .m-front')].map(x => x.textContent), cs = m.cardsOf(m.S.prefs.course).filter(c => (all.includes(l.solution(c.f)) || all.includes(c.f)) && all.includes(c.b)); const id = t => { const c = cs.find(c => l.solution(c.f) === t || c.f === t || c.b === t); return c && c.id; }; const ts = [...document.querySelectorAll('.m-card:not(.good)')]; if (ts.length < 2) return null; const a = ts[0], ia = id(a.querySelector('.m-front').textContent); const b = ts.slice(1).find(x => id(x.querySelector('.m-front').textContent) === ia) || ts[1]; return [a.dataset.i, b.dataset.i]; });
            if (pair) { if (moves === 0) { const wrong = await ev(p => { const t = [...document.querySelectorAll('.m-card:not(.good)')].find(x => !p.includes(x.dataset.i)); return t && t.dataset.i; }, pair); await tap(`.m-card[data-i="${pair[0]}"]`); await tap(`.m-card[data-i="${wrong}"]`); await sleep(1300); } else { await tap(`.m-card[data-i="${pair[0]}"]`); await sleep(120); await tap(`.m-card[data-i="${pair[1]}"]`); await sleep(650); } moves++; } else await sleep(300); }
          else if (g === '#salat') { const keys = await ev(() => [...document.querySelectorAll('.s-key:not(.used)')].map((k, i) => i)); if (!keys.length) { await sleep(400); continue; } const before = await ev(() => document.querySelectorAll('.s-slots i.on').length); for (const i of keys) { await ev(i => { const k = [...document.querySelectorAll('.s-key:not(.used)')][i]; k && k.click(); }, i); if (await ev(() => document.querySelectorAll('.s-slots i.on').length) !== before) break; } if (moves++ % 7 === 0) await tap('.s-key:not(.used)'); await sleep(60); }
          else if (g === '#hoeren') { await sleep(450); const n = moves++; await ev(n => { const o = document.querySelectorAll('.opts .opt'); const x = o[n % o.length]; x && x.click(); }, n); await sleep(n % 2 ? 1700 : 800); }
          else if (g === '#regen') { const k = await ev(async () => { const m = await import('./store.js'), l = await import('./lesson.js'); const t = (document.querySelector('#dw') || {}).textContent; const cs = m.cardsOf(m.S.prefs.course); const c = cs.find(c => c.b === t || l.solution(c.f) === t || c.f === t); return c && c.id; }); if (k && moves % 5 !== 4) await ev(k => { const o = [...document.querySelectorAll('#ro .opt')].find(o => o.dataset.k === k && !o.disabled); o && o.click(); }, k); else await ev(() => { const o = document.querySelector('#ro .opt:not([disabled])'); o && o.click(); }); moves++; await sleep(700); }
          else if (g === '#blitz') { await tap(moves++ % 2 ? '[data-a=yes]' : '[data-a=no]'); await sleep(420); }
        }
        if (full) {
          ok(`${c} ${g}: Spiel läuft bis zum Ende`, ended, `${moves} Züge`);
          if (ended) { await sleep(500); await screen(`${c} ${g} Ende`); if (c === 'es') await page.screenshot({ path: `${SHOTS}/spiel-ende-${g.slice(1)}-${VP[0]}.png` });
            const hid = await ev(() => { const b = document.querySelector('#again'); if (!b) return 'kein Knopf'; const r = b.getBoundingClientRect(), tb = document.querySelector('.tabs'), tr = tb && getComputedStyle(tb).display !== 'none' ? tb.getBoundingClientRect() : null; const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return el && el.closest('#again') ? '' : `verdeckt (Knopf ${Math.round(r.top)}–${Math.round(r.bottom)}, Leiste ab ${tr ? Math.round(tr.top) : '-'}, Höhe ${innerHeight}, scrollbar ${document.documentElement.scrollHeight > innerHeight})`; });
            ok(`${c} ${g}: „Nochmal“ ist sichtbar und antippbar`, !hid, hid);
            await ev(() => document.querySelector('#again').scrollIntoView({ block: 'center' })); await tap('#again'); await sleep(700); ok(`${c} ${g}: „Nochmal“ startet neu`, await ev(() => !!document.querySelector('.game-wrap') && !document.querySelector('.end'))); }
        } else ok(`${c} ${g}: läuft 6 Sekunden ohne Fehler`, await ev(() => !!document.querySelector('.game-wrap')));
        await tap('.g-top .icon-btn'); await sleep(500); ok(`${c} ${g}: Kreuz führt zu den Spielen`, await ev(() => location.hash === '#spiele'), await ev(() => location.hash));
      }
    }
  }

  /* ---------- Verben & Grammatik ---------- */
  if (WHAT === 'all' || WHAT === 'gram') {
    console.log('Verben & Grammatik');
    await setCourse('es'); await go('#verben'); await screen('Verben Übersicht'); await page.screenshot({ path: `${SHOTS}/verben-${VP[0]}.png`, fullPage: true });
    const topics = await ev(() => [...document.querySelectorAll('.gtopic')].map(b => b.dataset.t));
    ok('Verben: Themen sind da', topics.length >= 8, topics.join(','));
    const known = {};   // gezeigte Lösungen merken: Frage -> richtige Antwort
    const qKey = () => ev(() => { const q = document.querySelector('.g-q'); return q ? q.innerText.replace(/\n+/g, ' | ') + ' # ' + document.querySelector('.ex-title').textContent.replace('Nochmal: ', '') : ''; });
    const [pi, pn] = (process.env.PART || '0/1').split('/').map(Number);   // in Teilen starten: PART=0/3, PART=1/3, PART=2/3
    for (const t of topics.filter((_, i) => i % pn === pi)) {
      await go('#verben'); await tap(`.gtopic[data-t="${t}"]`); await sleep(400); await screen(`Verben ${t} Tabelle`);
      ok(`Verben ${t}: Tabelle hat Inhalt`, await ev(() => document.querySelector('.g-learn').innerText.trim().length > 40));
      // Erst lernen
      await tap('#gTeach'); await sleep(300); let steps = 0, typedOk = 0, typedAll = 0, shownOnce = false;
      for (; steps < 140; steps++) {
        if (await ev(() => !!document.querySelector('.end'))) break;
        const kind = await ev(() => { const b = document.querySelector('#gd'); if (!b) return 'none'; if (b.querySelector('.t-info')) return 'info'; if (b.querySelector('.t-opts')) return document.querySelector('#gOk').disabled ? 'pick' : 'picked'; if (b.querySelector('#gIn')) return b.querySelector('#gIn').disabled ? 'typed' : 'type'; return '?'; });
        if (!shownOnce && kind !== 'info') { await screen(`Verben ${t} Lernschritt ${kind}`); shownOnce = true; }
        if (kind === 'info') { if (steps === 0) await screen(`Verben ${t} Erklärung`); await tap('#gOk'); }
        else if (kind === 'pick') { const k = await qKey(); const want = known[k]; if (want) await ev(w => { const o = [...document.querySelectorAll('.t-opts .opt')].find(o => o.dataset.o === w); (o || document.querySelector('.t-opts .opt')).click(); }, want); else await tap('.t-opts .opt'); const sol = await ev(() => (document.querySelector('.t-opts .opt.good') || {}).dataset?.o); if (sol) known[k] = sol; }
        else if (kind === 'picked' || kind === 'typed') await tap('#gOk');
        else if (kind === 'type') { const k = await qKey(); const want = known[k]; await page.fill('#gIn', want || 'xx'); await tap('#gOk'); await sleep(60); const r = await ev(() => { const e = document.querySelector('#gRes'); return { good: e.classList.contains('good'), sol: (e.querySelector('b') || {}).textContent || '', txt: e.innerText }; });
          if (want) { typedAll++; if (r.good) typedOk++; else ok(`Verben ${t} lernen: gezeigte Lösung wird angenommen`, false, `${k} · getippt „${want}“ · ${r.txt}`); } else if (r.sol) known[k] = r.sol; }
        else { ok(`Verben ${t} lernen: unbekannter Schritt`, false, kind); break; }
        await sleep(70);
      }
      ok(`Verben ${t}: „Erst lernen“ läuft bis zum Ende`, await ev(() => !!document.querySelector('.end') && /gelernt/.test(document.querySelector('.end').innerText)), `${steps} Schritte, ${typedOk}/${typedAll} Wiederholungen richtig`);
      await screen(`Verben ${t} Lern-Ende`);
      // Üben (Abfrage)
      await tap('#gGo2'); await sleep(300); let n = 0, good = 0, again = 0;
      for (; n < 80; n++) {
        if (await ev(() => !!document.querySelector('.end'))) break;
        if (await ev(() => { const i = document.querySelector('#gIn'); return !!(i && i.disabled); })) { await tap('#gOk'); await sleep(50); continue; }
        if (n === 0) await screen(`Verben ${t} Abfrage`);
        const k = await qKey(), want = known[k]; if (n === 2) { await tap('#gHint'); ok(`Verben ${t}: Tipp zeigt den Anfang`, await ev(() => /Beginnt mit/.test(document.querySelector('#gRes').textContent))); }
        await page.fill('#gIn', want || 'xx'); if (n % 2) await page.keyboard.press('Enter'); else await tap('#gOk'); await sleep(60);
        const r = await ev(() => { const e = document.querySelector('#gRes'); return { good: e.classList.contains('good'), sol: (e.querySelector('b') || {}).textContent || '', txt: e.innerText }; });
        if (want) { again++; if (r.good) good++; else ok(`Verben ${t} üben: gezeigte Lösung wird angenommen`, false, `${k} · getippt „${want}“ · ${r.txt}`); } else if (r.sol) known[k] = r.sol;
      }
      ok(`Verben ${t}: Abfrage läuft bis zum Ende`, await ev(() => !!document.querySelector('.end')), `${n} Schritte, ${good}/${again} bekannte richtig`);
      await screen(`Verben ${t} Abfrage-Ende`); await tap('#gBack2'); await sleep(300);
      // Tabelle ausfüllen
      if (await page.locator('#gFill').count()) { await tap('#gFill'); await sleep(300); await screen(`Verben ${t} Tabelle ausfüllen`); const ins = page.locator('.g-row input'); const cnt = await ins.count(); for (let i = 0; i < cnt; i++) await ins.nth(i).fill(i ? 'xx' : ''); await tap('#gCheck'); await sleep(200);
        const sols = await ev(() => [...document.querySelectorAll('.g-row .g-fix')].map(e => e.textContent)); ok(`Verben ${t}: Tabelle zeigt alle richtigen Formen`, sols.length === cnt && sols.every(Boolean), sols.join(','));
        await tap('#gCheck'); await sleep(300); await tap('#gFill'); await sleep(300);
        // jetzt richtig ausfüllen geht nur bei festen Tabellen (gleiches Verb)
        const sameTitle = await ev(() => document.querySelector('.g-fill h2').textContent); if (!['reg', 'sert', 'aus'].includes(t)) { for (let i = 0; i < cnt; i++) await ins.nth(i).fill(sols[i]); await tap('#gCheck'); await sleep(200); ok(`Verben ${t}: richtig ausgefüllte Tabelle zählt 100 %`, await ev(() => /Super/.test(document.querySelector('#gCheck').textContent)), sameTitle + ' · ' + await ev(() => document.querySelector('#gCheck').textContent)); }
        await tap('#gX'); await sleep(200); }
    }
    await go('#verben'); await tap('#gMix'); await sleep(300); ok('Verben: „Alles gemischt üben“ startet', await ev(() => !!document.querySelector('#gIn'))); await tap('#gX'); await sleep(300); ok('Verben: Kreuz führt zurück zu den Themen', await ev(() => !!document.querySelector('.gtopics')));
  }

  /* ---------- Alles mischen ---------- */
  if (WHAT === 'all' || WHAT === 'mix') {
    console.log('Mischen');
    await setCourse('es'); await go('#mischen'); await screen('Mischen'); await page.screenshot({ path: `${SHOTS}/mischen-${VP[0]}.png`, fullPage: true });
    const n0 = await ev(() => document.querySelectorAll('.mix-sel .chip.on').length); await tap('.mix-sel .chip.on'); await sleep(250);
    ok('Mischen: Fach abwählen geht', await ev(() => document.querySelectorAll('.mix-sel .chip.on').length) === n0 - 1);
    await tap('#mxOne'); await sleep(250); ok('Mischen: „nur eins“ lässt ein Fach übrig', await ev(() => document.querySelectorAll('.mix-sel .chip.on').length) === 1);
    await tap('.mix-sel .chip.on'); await sleep(250); ok('Mischen: das letzte Fach bleibt gewählt', await ev(() => document.querySelectorAll('.mix-sel .chip.on').length) === 1);
    await tap('#mxAll'); await sleep(250); ok('Mischen: „Alle auswählen“', await ev(() => document.querySelectorAll('.mix-sel .chip.on').length) === n0);
    for (const k of ['eins', 'zwei', 'alle']) { await go('#mischen'); await tap(`.round[data-k="${k}"]`); await sleep(900); ok(`Mischen ${k}: Runde startet`, await ev(() => location.hash === '#lektion' && !!document.querySelector('#lb') && document.querySelector('#lb').children.length > 0), await ev(() => document.querySelector('#view').innerText.slice(0, 70).replace(/\n+/g, ' | '))); await screen(`Mischen ${k} erste Aufgabe`); }
    await go('#mischen'); const nxt = await ev(() => document.querySelector('#mxGo').innerText); await tap('#mxGo'); await sleep(900); await go('#mischen'); ok('Mischen: nach einer Runde kommt die nächste Stufe', (await ev(() => document.querySelector('#mxGo').innerText)) !== nxt, nxt.replace(/\n/g, ' '));
  }

  /* ---------- Alles erklären ---------- */
  if (WHAT === 'all' || WHAT === 'tour') {
    console.log('Alles erklären');
    for (const c of ['ph', 'mu', 'bw', 'de', 'ma']) {
      await setCourse(c); await go('#stoff'); await screen(`${c} Erklären Start`);
      if (!(await page.locator('#tGo').count())) { ok(`${c} Erklären: Startseite oder klare Meldung`, await ev(() => /Noch kein Stoff/.test(document.querySelector('#view').innerText))); continue; }
      await tap('#tGo'); await sleep(500); await screen(`${c} Erklären erste Folie`); if (c === 'ph') await page.screenshot({ path: `${SHOTS}/erklaeren-${VP[0]}.png` });
      // erst von selbst laufen lassen
      const p0 = await ev(() => document.querySelector('.bar i').style.width); await sleep(7000); const p1 = await ev(() => document.querySelector('.bar i') ? document.querySelector('.bar i').style.width : 'ende');
      ok(`${c} Erklären: läuft von selbst weiter`, p0 !== p1 || await ev(() => !!document.querySelector('.tour-opts')), `${p0} -> ${p1}`);
      await tap('#tPlay'); await sleep(200); ok(`${c} Erklären: Pause hält an`, await ev(() => /Weiter vorlesen/.test(document.querySelector('#tPlay').innerText)));
      let n = 0, checks = 0, kinds = new Set(), bad = [];
      for (; n < 900; n++) { if (await ev(() => !!document.querySelector('.end'))) break;
        const k = await ev(() => { const b = document.querySelector('#tb'); return b.querySelector('.tour-opts') ? (b.dataset.done ? 'checked' : 'check') : b.querySelector('.tour-card') ? 'card' : 'text'; }); kinds.add(k);
        if (n % 25 === 0 || !kinds.has(k + '!')) { kinds.add(k + '!'); const o = await ev(() => { const bad = []; if (document.documentElement.scrollWidth > Math.min(innerWidth, screen.width) + 1) bad.push('breiter'); const b = document.querySelector('#tb'); if (/undefined|NaN/.test(b.innerText)) bad.push('undefined'); const f = document.querySelector('.l-foot'); if (f && f.getBoundingClientRect().bottom > innerHeight + 1) bad.push('Fußleiste unten raus'); return bad; }); if (o.length) bad.push(`Folie ${n}: ${o.join(',')}`); }
        if (k === 'check') { checks++; await ev(n => { const o = document.querySelectorAll('.tour-opts .opt'); o[n % o.length].click(); }, checks); await sleep(40); }
        await ev(() => document.querySelector('#tNext').click()); await sleep(25); }
      ok(`${c} Erklären: alle Folien durch bis zum Ende`, await ev(() => !!document.querySelector('.end')), `${n} Folien, ${checks} Fragen`); ok(`${c} Erklären: Folien sauber`, !bad.length, bad.slice(0, 3).join(' | '));
      await screen(`${c} Erklären Ende`); await tap('#tAll'); await sleep(900); ok(`${c} Erklären: „Jetzt alles üben“ startet eine Runde`, await ev(() => location.hash === '#lektion' && !!document.querySelector('#lb')));
      await go('#stoff'); await tap('#tGo'); await sleep(300); await ev(() => { for (let i = 0; i < 5; i++) document.querySelector('#tNext').click(); }); await tap('#tPrev'); await tap('#tX'); await sleep(300); ok(`${c} Erklären: Abbrechen merkt sich die Stelle`, await ev(() => /Weiter, wo du warst/.test(document.querySelector('#view').innerText)), await ev(() => (document.querySelector('#tGo') || {}).innerText));
    }
  }
  const es = [...new Set(errors)]; ok('Keine JS-Fehler', es.length === 0, es.join(' | ').slice(0, 900));
  const bad = res.filter(r => !r[1]); console.log(`\n== ${WHAT} ${VP.join('x')}: ${res.length - bad.length} von ${res.length} bestanden`);
  await w.close();
})().catch(e => { console.error('ABBRUCH', e); process.exit(1); });
