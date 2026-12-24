// Tippt auf jeder Seite jeden sichtbaren Knopf einmal an (und in jedem Fenster jeden Knopf darin) und prüft danach:
// JS-Fehler, Seite breiter als der Bildschirm, „undefined“ im Text, und ob die Seite beim Tippen wegspringt („wo lande ich?“).
// Aufruf: node crawl.js [mobile|desktop] [kurse] [seiten]
const { open } = require('./lib');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DEV = process.argv[2] || 'mobile', COURSES = (process.argv[3] || 'es,ph').split(','), ROUTES = (process.argv[4] || 'heute,pfad,vokabeln,spiele,ich,upload,verben,mischen,stoff,anruf').split(',');
const SHOTS = __dirname + '/shots/crawl'; fs.mkdirSync(SHOTS, { recursive: true });
const finds = [], log = (...a) => console.log(...a); const find = s => { if (!finds.includes(s)) { finds.push(s); log('  BEFUND', s); } };
// Gewollte Ortswechsel ohne neue Adresse (stehen in BEFUNDE.md unter „Kein Fehler“): Unterseite beginnt oben, Fachwechsel im Pfad fährt zur aktuellen Lektion, Zurücksetzen beginnt von vorn
const WANTED = [[/#upload$/, /^Beispielblatt/], [/#verben$/, /./], [/#pfad$/, /^(Spanisch|Englisch|Deutsch|Mathe|Physik|Musik|BW)\b/], [/Wirklich alles zurücksetzen/, /^Zurücksetzen/]];
const seenOk = []; const jump = (where, label, s) => { if (WANTED.some(([w, l]) => w.test(where) && l.test(label))) { if (!seenOk.includes(s)) { seenOk.push(s); log('  gewollt', s); } } else find(s); };
let acts = 0;

(async () => {
  const STATE = { 'palabra.v3': JSON.stringify({ seen: true, dd: { 'u2-216': 6, 'en-noise': 3, 'ph-em': 2 }, hw: [{ id: 'hw1', course: 'es', title: 'Buch S. 30 Nr. 2', detail: '', due: '', done: false }], prefs: { style: process.env.STYLE || 'aquarell', sound: false, rate: 1, goal: 30, me: 'Test', course: 'es', captions: true, strict: false, dir: 'de', t: 1 } }) };
  const w = await open({ mobile: DEV === 'mobile', dark: !!process.env.DARK, init: () => { window.__said = []; const ss = window.speechSynthesis; if (ss) { ss.speak = u => { window.__said.push(u.text); setTimeout(() => { try { u.onend && u.onend({}); } catch { } }, 60); }; ss.cancel = () => { }; } } });
  const { page, base, errors } = w; const ev = (fn, a) => page.evaluate(fn, a);
  const fresh = async (course, route) => {   // sauberer Ausgangszustand
    await page.goto(base + '#heute').catch(() => { }); await ev(([s, c]) => { localStorage.clear(); const o = JSON.parse(s['palabra.v3']); o.prefs.course = c; localStorage.setItem('palabra.v3', JSON.stringify(o)); }, [STATE, course]);
    await page.goto(base + '?x=' + Math.random().toString(36).slice(2) + '#' + route); await sleep(900);
  };
  // Warten, bis das Fenster wirklich zu ist und der Lernpfad zur aktuellen Lektion gefahren ist
  const ready = async route => { await sleep(route === 'pfad' ? 1000 : 420); await page.waitForFunction(() => getComputedStyle(document.querySelector('#sheet')).visibility === 'hidden', null, { timeout: 3000 }).catch(() => { }); };
  const snap = () => ev(() => JSON.stringify(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k).length])));
  const LIST = 'button, a[href], [role=button], label.checkl, label.dropzone, summary, .chip, .vrow, .node';
  const items = scope => ev(([scope, LIST]) => { const root = document.querySelector(scope); if (!root) return []; const seen = {}, out = []; [...root.querySelectorAll(LIST)].forEach((el, idx) => {
      if (!el.offsetParent || el.disabled) return; const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return;
      const sig = (el.id ? '#' + el.id : '') + '.' + [...el.classList].filter(c => !/^(on|sel|good|done|now|todo|open|used|off|ghost|sm|big|block)$/.test(c)).join('.') + (el.dataset.round ? '[round=' + el.dataset.round + ']' : '') + (el.dataset.act ? '[act=' + el.dataset.act + ']' : '') + (el.dataset.f ? '[f=' + el.dataset.f + ']' : '') + (el.dataset.styleSet ? '[style=' + el.dataset.styleSet + ']' : '') + (el.getAttribute('href') && !el.classList.length ? '[' + el.getAttribute('href') + ']' : '');
      seen[sig] = (seen[sig] || 0) + 1; out.push({ idx, sig, n: seen[sig], label: (el.getAttribute('aria-label') || el.innerText || el.id || '').trim().replace(/\s+/g, ' ').slice(0, 46), href: el.getAttribute('href') || '' }); });
    // von langen Listen gleicher Art nur die ersten zwei und das letzte
    const total = {}; out.forEach(o => total[o.sig] = Math.max(total[o.sig] || 0, o.n)); return out.filter(o => o.n <= 2 || o.n === total[o.sig]); }, [scope, LIST]);
  const state = () => ev(() => ({ hash: location.hash, y: Math.round(scrollY), sheet: document.querySelector('#sheet').classList.contains('open'), sheetT: (document.querySelector('#sheetBody h2') || {}).textContent || '', onb: !!document.querySelector('.onb'), focus: document.body.classList.contains('focus'), w: document.documentElement.scrollWidth, iw: innerWidth, bad: (/undefined|NaN|\[object/.exec(document.querySelector('#view').innerText + ' ' + document.querySelector('#sheetBody').innerText) || [''])[0], toast: [...document.querySelectorAll('.toast')].map(t => t.innerText).join(' | ').slice(0, 90), view: document.querySelector('#view').innerText.length }));
  // Tippt Element idx in scope an und meldet, was passiert ist
  const act = async (scope, it, where) => {
    const pre = await ev(([scope, LIST, idx]) => { const el = [...document.querySelector(scope).querySelectorAll(LIST)][idx]; if (!el) return null; if (scope === '#view') { const r0 = el.getBoundingClientRect(); if (r0.top < 90 || r0.bottom > innerHeight - 130) scrollBy(0, r0.top - innerHeight * .4); } else el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { x: r.left + r.width / 2, y: r.top + r.height / 2, top: r.top, hit: !!(hit && (el.contains(hit) || hit.contains(el))), by: hit ? (hit.id ? '#' + hit.id : hit.className) : '' }; }, [scope, LIST, it.idx]);
    if (!pre) return null; await sleep(120);
    const s0 = await state(), e0 = errors.length;
    if (!pre.hit) { find(`${where}: „${it.label}“ ist verdeckt von ${String(pre.by).slice(0, 40)}`); return null; }
    if (DEV === 'mobile') await page.touchscreen.tap(pre.x, pre.y); else await page.mouse.click(pre.x, pre.y);
    acts++; await sleep(650); const s1 = await state();
    const after = await ev(([scope, LIST, idx]) => { const root = document.querySelector(scope), el = root && [...root.querySelectorAll(LIST)][idx]; return el && el.offsetParent ? el.getBoundingClientRect().top : null; }, [scope, LIST, it.idx]);
    if (errors.length > e0) find(`${where}: Tipp auf „${it.label}“ gibt JS-Fehler: ${errors.slice(e0).join(' | ').slice(0, 300)}`);
    if (s1.w > s1.iw + 1) find(`${where}: nach „${it.label}“ ist die Seite breiter als der Bildschirm (${s1.w}/${s1.iw})`);
    if (s1.bad) find(`${where}: nach „${it.label}“ steht „${s1.bad}“ im Text`);
    if (!s1.view && !s1.onb) find(`${where}: nach „${it.label}“ ist die Seite leer`);
    // Springen: gleiche Seite, kein Fenster auf oder zu, aber die Seite steht woanders
    if (s1.hash === s0.hash && s1.sheet === s0.sheet && !s1.onb && s1.focus === s0.focus && Math.abs(s1.y - s0.y) > 40 && !(after != null && Math.abs(after - pre.top) < 12)) jump(where, it.label, `${where}: Tipp auf „${it.label}“ lässt die Seite springen (${s0.y} -> ${s1.y}${after != null ? `, Knopf ${Math.round(pre.top)} -> ${Math.round(after)}` : ''})`);
    if (scope === '#sheetBody' && s1.hash === s0.hash && !s1.sheet && Math.abs(s1.y - s0.y) > 40) jump(where, it.label, `${where}: nach „${it.label}“ im Fenster steht die Seite dahinter woanders (${s0.y} -> ${s1.y})`);
    return { s0, s1 };
  };
  const shot = async name => { const f = `${SHOTS}/${DEV}-${name.replace(/[^\wäöüß-]+/gi, '_').slice(0, 70)}.png`; if (!fs.existsSync(f)) await page.screenshot({ path: f }); };

  for (const course of COURSES) for (const route of ROUTES) {
    await fresh(course, route); const base0 = await snap(); let its = await items('#view'); const real = await ev(() => location.hash);
    log(`${course} #${route}: ${its.length} Knöpfe`); await shot(`${course}-${route}`);
    let dirty = false;
    for (const it of its) {
      if (dirty) { await fresh(course, route); dirty = false; } else { await ev(h => { if (location.hash !== h) location.hash = h; else dispatchEvent(new Event('hashchange')); }, '#' + route); await ready(route); }
      const where = `${course} #${route}`; const r = await act('#view', it, where); if (!r) continue;
      if (r.s1.sheet) {
        await shot(`${course}-${route}-fenster-${r.s1.sheetT || it.label}`);
        const fit = await ev(() => { const s = document.querySelector('#sheet'), r = s.getBoundingClientRect(); const bad = []; if (r.top < -1) bad.push('oben abgeschnitten'); if (s.scrollWidth > s.clientWidth + 1) bad.push('innen breiter'); s.querySelectorAll('button, a.btn, .chip').forEach(b => { const q = b.getBoundingClientRect(); if (b.offsetParent && (q.right > innerWidth + 1 || q.left < -1)) bad.push('Knopf ragt hinaus: ' + b.textContent.trim().slice(0, 30)); }); return bad; });
        if (fit.length) find(`${where}: Fenster „${r.s1.sheetT || it.label}“: ${[...new Set(fit)].slice(0, 3).join(', ')}`);
        const inner = (await items('#sheetBody')).slice(0, 14);
        for (const jt of inner) {
          // Ausgangslage wiederherstellen und das Fenster erneut öffnen
          if ((await snap()) !== base0) await fresh(course, route); else { await ev(async h => { (await import('./ui.js')).closeSheet(); if (location.hash !== h) location.hash = h; else dispatchEvent(new Event('hashchange')); }, '#' + route); await ready(route); }
          const r1 = await act('#view', it, where); if (!r1 || !r1.s1.sheet) break; await sleep(150);
          const r2 = await act('#sheetBody', jt, `${where} › ${r.s1.sheetT || it.label}`); if (!r2) continue;
          if (r2.s1.sheet && r2.s1.sheetT !== r.s1.sheetT) await shot(`${course}-${route}-fenster2-${r2.s1.sheetT}`);
          if (r2.s1.onb) await shot(`${course}-${route}-onboarding-nach-${jt.label}`);
        }
        dirty = true;
      }
      if (r.s1.hash !== '#' + route || (await snap()) !== base0 || r.s1.onb || r.s1.focus) dirty = true;
      await ev(async () => (await import('./ui.js')).closeSheet()).catch(() => { });
    }
  }
  const es = [...new Set(errors)]; log(`\n== Durchklicken ${DEV} ${COURSES.join(',')}: ${acts} Tipps, ${finds.length} Befunde, ${es.length} JS-Fehler`); es.slice(0, 10).forEach(e => log('  JS', e.slice(0, 400)));
  await w.close();
})().catch(e => { console.error('ABBRUCH', e); process.exit(1); });
