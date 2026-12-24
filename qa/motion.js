// Mikroanimationen: Reagiert wirklich alles? Und kommt danach alles zur Ruhe?
// Aufruf: node motion.js [ruhe|reagiert|kante|weniger|tempo] [mobile]    STYLE=mono DARK=1 COURSE=es
//  ruhe      jede Seite öffnen und durchscrollen: nach spätestens 1,8 s läuft nichts mehr, nichts bleibt unsichtbar oder übrig
//  reagiert  jeden Knopf anfahren und drücken: es muss sich sichtbar etwas tun
//  kante     Knöpfe genau an der Kante drücken: der Druck muss trotz Einsinken zählen
//  weniger   „Bewegung reduzieren“: nichts bewegt sich, alles ist sofort da
//  tempo     wie lange blockiert der Aufbau einer Seite (4-fach gebremst wie ein älteres Handy)
const { open } = require('./lib');
const PART = process.argv[2] || 'ruhe', MOB = process.argv[3] === 'mobile', STYLE = process.env.STYLE || 'aquarell', DARK = !!process.env.DARK, COURSE = process.env.COURSE || 'es';
const ROUTES = ['heute', 'pfad', 'spiele', 'anruf', 'upload', 'vokabeln', 'ich', 'verben', 'mischen', 'test', 'lektion', 'match', 'regen', 'blitz', 'memory', 'salat', 'hoeren', ...(COURSE === 'es' ? [] : ['stoff'])];
const HALF = process.env.HALF == null ? null : +process.env.HALF;   // reagiert in zwei Teilen nebeneinander
const sleep = ms => new Promise(r => setTimeout(r, ms)); const finds = new Set(); let count = 0;
const find = s => { if (!finds.has(s)) { finds.add(s); console.log('  !', s); } };
const TODAY = new Date().toISOString().slice(0, 10);
const state = { 'palabra.v3': { seen: true, dd: { 'u2-216': 6 }, days: { [TODAY]: 24 }, hw: [{ id: 'h1', course: COURSE, title: 'Buch S. 42, Übung 3', detail: 'nur a bis c', due: TODAY, done: false }, { id: 'h2', course: COURSE, title: 'Aufsatz fertig schreiben', done: true }], prefs: { me: 'Robert', style: STYLE, course: COURSE, theme: DARK ? 'dark' : 'light', goal: 30, sound: false, rate: 1, captions: true, dir: 'de', t: 1 } } };
// Läuft in der Seite
const HELP = () => {
  const LIST = 'button, a[href], summary, label.checkl, label.dropzone, .vrow';
  const name = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + [...el.classList].filter(c => c !== 'lit').slice(0, 3).map(c => '.' + c).join('') + ' „' + ((el.getAttribute('aria-label') || el.innerText || '') + '').trim().replace(/\s+/g, ' ').slice(0, 32) + '“';
  const shown = el => { if (!el.getClientRects().length || getComputedStyle(el).visibility === 'hidden' || getComputedStyle(el).pointerEvents === 'none') return false; const r = el.getBoundingClientRect(); return r.width > 3 && r.height > 3; };
  const running = root => document.getAnimations().filter(a => { const t = a.effect && a.effect.target; return t && a.playState !== 'finished' && a.effect.getTiming().iterations !== Infinity && !a.effect.getComputedTiming().activeDuration.toString().includes('Inf') && (!root || root.contains(t)) && !(a.timeline && a.timeline.constructor.name !== 'DocumentTimeline'); });
  window.__M = {
    items() { document.querySelectorAll('[data-mq]').forEach(e => e.removeAttribute('data-mq')); const seen = {}; let n = 0; for (const el of document.querySelectorAll(LIST)) { if (!shown(el) || el.disabled || el.closest('.fcard:not(:last-child),.fc-face.back')) continue; const k = name(el).replace(/„.*/, '') + '<' + (el.parentElement.className || el.parentElement.id); seen[k] = (seen[k] || 0) + 1; if (seen[k] > 2) continue; el.setAttribute('data-mq', n++); } return n; },
    at(i) { const el = document.querySelector(`[data-mq="${i}"]`); if (!el || !shown(el)) return null; el.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = getComputedStyle(el).display === 'inline' ? el.getClientRects()[0] : el.getBoundingClientRect(); const spots = el.classList.contains('node') ? [[.5, .4]] : [[.5, .5], [.2, .5], [.8, .5], [.5, .2], [.5, .8]]; for (const [a, b] of spots) { const x = r.left + r.width * a, y = r.top + r.height * b, h = document.elementFromPoint(x, y); if (h && el.contains(h) && !(h.closest(LIST) !== el)) return { x, y, name: name(el) }; } return { hidden: name(el) }; },
    look(i) { const el = document.querySelector(`[data-mq="${i}"]`); if (!el) return null; const cs = getComputedStyle(el); return { n: running(el).length + (el.classList.contains('lit') || el.querySelector('.lit') || el.parentElement.closest('.lit') ? 1 : 0), self: document.getAnimations().filter(a => a.effect.target === el && a.effect.getKeyframes().some(k => /perspective|scale/.test(k.transform || '') || k.opacity === '0.45')).length, css: [cs.backgroundColor, cs.color, cs.boxShadow, cs.opacity, cs.filter, cs.textDecorationThickness].join('|') }; },
    rest() { const out = running().filter(a => { if (a.playState !== 'paused') return true; const r = a.effect.target.getBoundingClientRect(); return r.top < innerHeight - 40 && r.bottom > 0; }).map(a => 'läuft noch: ' + name(a.effect.target) + ' ' + a.playState + ' ' + Math.round(a.effect.getTiming().duration) + ' ms' + (a.effect.pseudoElement || ''));
      // Was im Bild ist, muss ganz da sein
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let t; (t = w.nextNode());) { const el = t.parentElement; if (!t.data.trim() || !el.getClientRects().length || el.closest('.toast,.sheet,.feedback,#drop,.stamp,.ptr,script,style,svg,.fcard,.m-card,.tour-ans,.tour-think')) continue; const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight - 24 || !r.width) continue; let o = 1; for (let p = el; p; p = p.parentElement) { const c = getComputedStyle(p); o *= +c.opacity; if (c.visibility === 'hidden') o = -1; } if (o >= 0 && o < .2) out.push('unsichtbar: ' + name(el)); }
      ['.mk', '.dab', '.ring', '.tip', '.fly', '.bye', '.shake', '.pop'].forEach(s => { const e = document.querySelector(s); if (e) out.push('übrig geblieben: ' + s + ' ' + name(e)); }); return out; }
  };
};
(async () => {
  const less = PART === 'weniger';
  const { page, base, errors, context, close } = await open({ mobile: MOB, dark: DARK, state, init: HELP, extra: less ? { reducedMotion: 'reduce' } : {} });
  const goto = async r => { await page.evaluate(h => { if (location.hash === '#' + h) location.hash = '#heute'; }, r); await page.evaluate(h => { location.hash = h; }, r); };
  await page.goto(base + '#ich'); await sleep(1300);
  const T0 = Date.now(), tag = `${PART} ${STYLE}${DARK ? ' dunkel' : ''} ${COURSE} ${MOB ? 'Handy' : 'PC'}`;

  if (PART === 'ruhe' || less) for (const r of ROUTES) {
    await goto(r); if (!less) await sleep(1850); else await sleep(120);
    const H = await page.evaluate(() => [document.documentElement.scrollHeight, innerHeight]); let n = 0;
    for (let y = 0; ; y += H[1] * .8) {
      if (n++) { await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y); await sleep(less ? 60 : 1250); }
      (await page.evaluate(() => __M.rest())).filter(s => !/Uhr|läuft noch: (div#drop|i\.scan)/.test(s)).forEach(s => find(`#${r}: ${s}`)); count++;
      if (y + H[1] >= H[0] - 4 || n > 7) break;
    }
  }

  if (PART === 'reagiert') for (const r of ROUTES.filter((_, i) => HALF == null || i % 2 === HALF)) {
    await goto(r); await sleep(1500); const n = await page.evaluate(() => __M.items());
    for (let i = 0; i < n; i++) {
      if (!MOB) await page.mouse.move(3, 3); let p = await page.evaluate(i => __M.at(i), i); if (p && !p.hidden) { await sleep(MOB ? 60 : 420); p = await page.evaluate(i => __M.at(i), i); } if (!p || p.hidden) { if (p) find(`#${r}: nicht erreichbar ${p.hidden}`); continue; } const a = await page.evaluate(i => __M.look(i), i); if (!a) continue; count++;
      if (!MOB) {
        await page.mouse.move(p.x, p.y); await sleep(70); const b = await page.evaluate(i => __M.look(i), i); if (b && !b.n && b.css === a.css) { await sleep(200); const c = await page.evaluate(i => __M.look(i), i); if (c && !c.n && c.css === a.css) find(`#${r}: keine Reaktion beim Drüberfahren: ${p.name}`); }
        await page.mouse.down(); await sleep(45); const d = await page.evaluate(i => __M.look(i), i); if (d && !d.self) find(`#${r}: keine Reaktion beim Drücken: ${p.name}`);
        await page.mouse.move(3, 3); await page.mouse.up();
      } else {
        await page.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, isPrimary: true, pointerId: 5, pointerType: 'touch', clientX: x, clientY: y })); }, [p.x, p.y]); await sleep(40);
        const d = await page.evaluate(i => __M.look(i), i); if (d && !d.self) find(`#${r}: keine Reaktion beim Antippen: ${p.name}`);
        await page.evaluate(([x, y]) => dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, isPrimary: true, pointerId: 5, pointerType: 'touch', clientX: x, clientY: y })), [p.x, p.y]);
      }
    }
  }

  if (PART === 'kante') for (const [r, sel] of [['heute', '.goal .btn'], ['heute', '.plan a'], ['heute', '.quick a'], ['heute', '.chip:not(.on)'], ['spiele', '.game'], ['pfad', '.unit-head'], ['vokabeln', '.tools .btn'], ['vokabeln', '.vdeck-head'], ['ich', '.set .btn'], ['verben', '.gtopic'], ['upload', '.dropzone'], ['mischen', '.round'], ['heute', '.main-go'], ['heute', '.tabs a[data-tab=pfad]']]) for (const [ax, ay] of [[.5, 0], [.5, 1], [0, .5], [1, .5]]) {
    if (!await page.evaluate(h => location.hash === '#' + h, r)) { await goto(r); await sleep(1300); }
    const b = await page.evaluate(s => { const el = [...document.querySelectorAll(s)].find(e => !e.disabled); if (!el) return null; el.scrollIntoView({ block: 'center', behavior: 'instant' }); window.__hits = 0; window.__el = el; if (!window.__c) { window.__c = 1; addEventListener('click', e => { if (!window.__el.contains(e.target)) return; window.__hits++; e.preventDefault(); e.stopImmediatePropagation(); }, true); } const q = el.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; }, sel);
    if (!b) { find(`${sel} fehlt auf #${r}`); continue; } count++;
    const x = b[0] + Math.max(1.5, Math.min(b[2] - 1.5, b[2] * ax)), y = b[1] + Math.max(1.5, Math.min(b[3] - 1.5, b[3] * ay)); await page.mouse.move(x, y); await sleep(60); await page.mouse.down(); await sleep(110); await page.mouse.up(); await sleep(60);
    const h = await page.evaluate(() => window.__hits); if (h !== 1) find(`${sel} an der Kante ${ax}/${ay}: ${h} statt 1 Klick`); await sleep(680);   // Nachfedern abwarten
  }

  if (PART === 'tempo') {
    const c = await context.newCDPSession(page); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    for (const r of ROUTES.slice(0, 11)) { const t = await page.evaluate(async h => { const t0 = performance.now(); location.hash = h; await new Promise(r => setTimeout(r, 0)); const a = performance.now() - t0; let worst = 0, last = performance.now(), n = 0; await new Promise(done => { const f = now => { worst = Math.max(worst, now - last); last = now; n++; now - t0 < 1300 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); }); return [Math.round(a), Math.round(worst), Math.round(n / 1.3)]; }, r); console.log(`  #${r}: Aufbau ${t[0]} ms, längstes Bild ${t[1]} ms, ${t[2]} Bilder/s`); count++; await sleep(300); }
  }
  errors.forEach(e => find('JS: ' + e)); console.log(`${tag}: ${count} Prüfungen, ${finds.size} Auffälligkeiten, ${Math.round((Date.now() - T0) / 1000)} s`); await close();
})();
