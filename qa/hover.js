// Fährt auf jeder Seite, in jedem Fenster und in jeder Übung mit der echten Maus über jeden Knopf und wählt ihn mit der Tastatur an.
// Prüft: Wird die Markierung (Schatten, Rahmen) irgendwo abgeschnitten? Zuckt der Knopf unter dem Zeiger weg? Ist Text abgeschnitten, gekürzt oder verdeckt?
// Aufruf: node hover.js [seiten|faecher|fenster|lektion|spiele|rest] [breite x höhe] [mobile]    STYLE=mono DARK=1 SHOTS=1 (Bildtafeln in shots/hover)
const { open } = require('./lib'), stimme = require('./stimme'), fs = require('fs'), path = require('path');
const PART = process.argv[2] || 'seiten', VP = (process.argv[3] || '1440x900').split('x').map(Number), MOB = process.argv[4] === 'mobile';
const STYLE = process.env.STYLE || 'aquarell', DARK = !!process.env.DARK, SHOTS = !!process.env.SHOTS, TAG = `${PART}-${STYLE}${DARK ? '-dunkel' : ''}-${VP.join('x')}${MOB ? '-handy' : ''}`;
const OUT = path.join(__dirname, 'shots', 'hover'); if (SHOTS) fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms)); const finds = new Map(); let count = 0, views = 0;
const find = (view, s) => { const k = s; if (!finds.has(k)) finds.set(k, new Set()); finds.get(k).add(view); };

// Läuft in der Seite
const HELP = () => {
  if (window.__A) return; const LIST = 'button, a[href], input:not([type=hidden]), select, textarea, summary, label.checkl, label.dropzone, [role=button], [tabindex="0"], .vrow, .node, .fcard, .b-card';
  const alpha = c => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return /transparent/.test(c) ? 0 : 1; const p = m[1].split(/[ ,/]+/); return p.length > 3 ? +p[3] : 1; };
  const vis = el => { if (!el.getClientRects().length || (el.checkVisibility && !el.checkVisibility())) return false; const fc = el.closest('.fcard'), face = el.closest('.fc-face, .m-front, .m-back'); if (fc && fc.nextElementSibling) return false; if (face) { const up = face.closest('.fcard.flipped, .m-card.open, .m-card.good'), back = face.matches('.back, .m-front'); if (!!up !== back) return false; } const cs = getComputedStyle(el); if (cs.visibility === 'hidden') return false; for (let p = el; p; p = p.parentElement) { const s = getComputedStyle(p); if (+s.opacity < .05) return false; if (s.position === 'fixed' && s.visibility === 'hidden') return false; } const r = el.getBoundingClientRect(); return r.width > 3 && r.height > 3; };
  // gemalte Fläche samt Schatten und Rahmen
  const ext = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); let t = 0, l = 0, b = 0, R = 0; if (cs.boxShadow !== 'none') cs.boxShadow.split(/,(?![^(]*\))/).forEach(s => { if (/inset/.test(s)) return; const col = (s.match(/(rgba?|color)\([^)]*\)/) || [''])[0]; if (col && alpha(col) < .06) return; const n = s.replace(/(rgba?|color)\([^)]*\)/, '').match(/-?[\d.]+px/g).map(parseFloat), blur = (n[2] || 0) * .6, sp = n[3] || 0; t = Math.max(t, blur + sp - n[1]); b = Math.max(b, blur + sp + n[1]); l = Math.max(l, blur + sp - n[0]); R = Math.max(R, blur + sp + n[0]); });
    if (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) && alpha(cs.outlineColor) > .05) { const o = parseFloat(cs.outlineWidth) + parseFloat(cs.outlineOffset); t = Math.max(t, o); b = Math.max(b, o); l = Math.max(l, o); R = Math.max(R, o); }
    return { top: r.top - t, bottom: r.bottom + b, left: r.left - l, right: r.right + R }; };
  const name = p => p.id ? '#' + p.id : p.classList.length ? '.' + [...p.classList].slice(0, 2).join('.') : p.tagName.toLowerCase();
  const clips = el => { const out = []; let fixed = getComputedStyle(el).position === 'fixed'; for (let p = el.parentElement; p && p !== document.body && !fixed; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflowX !== 'visible' || s.overflowY !== 'visible' || /paint|content|strict/.test(s.contain)) { const r = p.getBoundingClientRect(); out.push({ n: name(p), top: r.top + p.clientTop, left: r.left + p.clientLeft, bottom: r.top + p.clientTop + p.clientHeight, right: r.left + p.clientLeft + p.clientWidth }); } if (s.position === 'fixed') fixed = true; }
    out.push({ n: 'Bildschirm', top: fixed ? 0 : -1e6, bottom: fixed ? innerHeight : 1e6, left: 0, right: document.documentElement.clientWidth }); return out; };
  const over = (e, c, tol) => { const o = { oben: c.top - e.top, unten: e.bottom - c.bottom, links: c.left - e.left, rechts: e.right - c.right }; return Object.entries(o).filter(([, v]) => v > tol).map(([k, v]) => `${k} ${v.toFixed(1)} px`); };
  const label = el => ((el.getAttribute('aria-label') || el.innerText || el.placeholder || el.id || el.className || '') + '').trim().replace(/\s+/g, ' ').slice(0, 44);
  const sig = el => el.tagName.toLowerCase() + '.' + [...el.classList].filter(c => !/^(on|sel|good|done|now|todo|open|used|off|r|l|squish|pop)$/.test(c)).sort().join('.') + (el.classList.contains('on') ? '!' : '') + '<' + (el.parentElement ? name(el.parentElement).replace(/#(sheetBody|lb)/, '') : '');
  const cv = document.createElement('canvas').getContext('2d');
  // Tinte der Buchstaben (nicht nur die Zeilenbox): so fällt auf, wenn ein g oder ñ unten oder oben fehlt
  const ink = tn => { const el = tn.parentElement, cs = getComputedStyle(el), g = document.createRange(); g.selectNodeContents(tn); const rs = [...g.getClientRects()].filter(r => r.width > 1); if (!rs.length) return []; cv.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const t = cs.textTransform === 'uppercase' ? tn.data.toUpperCase() : tn.data, m = cv.measureText(t.trim()); const rot = getComputedStyle(el).transform !== 'none'; const k = rs[0].height / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent || 1); return rs.map(r => rot ? r : ({ left: r.left, right: r.right, top: r.top + (m.fontBoundingBoxAscent - m.actualBoundingBoxAscent) * k, bottom: r.bottom - (m.fontBoundingBoxDescent - m.actualBoundingBoxDescent) * k, height: r.height, width: r.width })); };
  const texts = root => { const out = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) if (n.data.trim() && n.parentElement && !n.parentElement.closest('#drop') && !/^(SCRIPT|STYLE|TITLE|OPTION)$/.test(n.parentElement.tagName) && vis(n.parentElement)) out.push(n); return out; };
  window.__A = {
    items(scope) { const seen = {}, out = []; document.querySelectorAll('[data-hv]').forEach(e => e.removeAttribute('data-hv')); const els = [...document.querySelectorAll(scope)].flatMap(r => [...(r.matches(LIST) ? [r] : []), ...r.querySelectorAll(LIST)]); els.forEach(el => { if (!vis(el) || getComputedStyle(el).pointerEvents === 'none') return; const s = sig(el); seen[s] = (seen[s] || 0) + 1; out.push({ el, s, n: seen[s] }); }); return out.filter(o => o.n <= 3 || o.n === seen[o.s]).map((o, i) => { o.el.setAttribute('data-hv', i); return { i, s: o.s, label: label(o.el), dis: !!o.el.disabled }; }); },
    prep(i) { const el = document.querySelector(`[data-hv="${i}"]`); if (!el || !vis(el)) return null; el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: [r.left, r.top, r.right, r.bottom] }; },
    look(i, r0) { const el = document.querySelector(`[data-hv="${i}"]`); if (!el) return null; const out = [], e = ext(el), r = el.getBoundingClientRect();
      for (const c of clips(el)) { const o = over(e, c, .6); if (o.length) out.push(`Markierung abgeschnitten von ${c.n}: ${o.join(', ')}`); }
      if (r0) { const d = { oben: r.top - r0[1], unten: r0[3] - r.bottom, links: r.left - r0[0], rechts: r0[2] - r.right }; const z = Object.entries(d).filter(([, v]) => v > .4).map(([k, v]) => `${k} ${v.toFixed(1)} px`); if (z.length) out.push(`weicht unter dem Zeiger zurück (zuckt am Rand): ${z.join(', ')}`); if (r.width - (r0[2] - r0[0]) > 6 || r.height - (r0[3] - r0[1]) > 6) out.push('wächst stark beim Drüberfahren'); }
      // verdeckt?
      const pts = (el.classList.contains('node') ? [[.5, .4], [.25, .4], [.75, .4]] : [[.5, .5], [0, .5], [1, .5], [.5, 0], [.5, 1]]).map(([a, b]) => [r.left + Math.max(3, Math.min(r.width - 3, r.width * a)), r.top + Math.max(3, Math.min(r.height - 3, r.height * b))]).filter(([x, y]) => x > 0 && y > 0 && x < innerWidth && y < innerHeight); const cov = pts.map(([x, y]) => document.elementFromPoint(x, y)).find(h => h && !el.contains(h) && !h.contains(el) && !(el.closest('label') || el).contains(h)); if (cov) out.push(`teilweise verdeckt von ${name(cov)}`);
      return { out, clip: { x: e.left - 18, y: e.top - 18, width: e.right - e.left + 36, height: e.bottom - e.top + 36 }, sel: String(getSelection()).length }; },
    text(scope) { const out = []; const root = document.querySelector(scope); if (!root) return out; for (const tn of texts(root)) { const el = tn.parentElement, t = tn.data.trim().replace(/\s+/g, ' ').slice(0, 60), who = `„${t}“ (${name(el)}${el.parentElement ? ' in ' + name(el.parentElement) : ''})`;
        let box = null; for (let p = el; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflowX !== 'visible' || s.overflowY !== 'visible') { box = p; break; } if (s.position === 'fixed') break; }
        const ks = ink(tn); if (box) { const s = getComputedStyle(box), r = box.getBoundingClientRect(), c = { top: r.top, left: r.left, bottom: r.bottom, right: r.right }, scrollX = /auto|scroll/.test(s.overflowX), scrollY = /auto|scroll/.test(s.overflowY);
          if (s.textOverflow === 'ellipsis' && box.scrollWidth > box.clientWidth + 1 && !/INPUT/.test(box.tagName)) out.push('mit … gekürzt: ' + who); else if (s.webkitLineClamp !== 'none' && box.scrollHeight > box.clientHeight + 2) out.push('nach zwei Zeilen gekürzt: ' + who);
          else { const bad = new Set(); ks.forEach(k => over(k, c, 1).forEach(o => { const side = o.split(' ')[0]; if ((scrollX && /links|rechts/.test(side)) || (scrollY && /oben|unten/.test(side))) return; bad.add(o); })); if (bad.size) out.push(`abgeschnitten (${[...bad].join(', ')}) von ${name(box)}: ${who}`); } }
        // Text läuft aus seinem Knopf heraus
        const b = el.closest('button, .btn, .chip, .opt, .tile, .m-tile, .m-front, .say-b, .card, .plan a, .quick a, .game, .stat, .fc-face, .b-card, .msg, .gtopic, .vdeck'); if (b && b !== document.body && getComputedStyle(b).position !== 'static' | 1) { const r = b.getBoundingClientRect(), bad = new Set(); if (r.width > 4 && !b.classList.contains('node')) ks.forEach(k => over(k, r, 1.5).forEach(o => bad.add(o))); if (bad.size && !/n-lab|n-start/.test(el.className) && !(b.id === 'goBtn')) out.push(`Text ragt aus ${name(b)} (${[...bad].join(', ')}): ${who}`); }
        ks.forEach(k => { if (!box && (k.right > document.documentElement.clientWidth + 1 || k.left < -1)) out.push('Text ragt aus dem Bildschirm: ' + who); });
        const k = ks[0]; if (k && k.top > 0 && k.bottom < innerHeight) { const h = document.elementFromPoint(k.left + Math.min(k.width / 2, 40), (k.top + k.bottom) / 2); const inScroll = (() => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) { const r = p.getBoundingClientRect(); return (k.top + k.bottom) / 2 > r.top && (k.top + k.bottom) / 2 < r.bottom; } return true; })(), stuck = (() => { for (let p = h; p && p !== document.body; p = p.parentElement) if (/fixed|sticky/.test(getComputedStyle(p).position) && !p.contains(el)) return true; return false; })();
          if (h && inScroll && !stuck && !el.contains(h) && !h.contains(el) && !(el.closest('button,a,label') || el).contains(h) && getComputedStyle(el).pointerEvents !== 'none') out.push(`Text verdeckt von ${name(h)}: ${who}`); } }
      return [...new Set(out)]; }
  };
  const st = document.createElement('style'); st.textContent = '*,*::before,*::after{transition-duration:0s!important;transition-delay:0s!important;animation-duration:.001s!important;animation-delay:0s!important;animation-iteration-count:1!important}'; document.head.append(st);
};

let page, sheets = [];
async function audit(view, scope = '#view', { hover = true } = {}) {
  views++; await page.evaluate(HELP); await page.mouse.move(2, 2); await sleep(60); const cells = [];
  (await page.evaluate(s => window.__A.text(s), scope)).forEach(t => find(view, t));
  if (hover) {
    const its = await page.evaluate(s => window.__A.items(s), scope); if (!MOB) await page.keyboard.press('Shift');
    for (const it of its) {
      await page.mouse.move(2, 2); const p = await page.evaluate(i => window.__A.prep(i), it.i); if (!p) continue; count++; const what = `${it.s} „${it.label}“`;
      if (!MOB) { await page.mouse.move(p.x, p.y); await sleep(45); }
      const h = await page.evaluate(([i, r]) => window.__A.look(i, r), [it.i, p.r]); if (!h) continue; h.out.forEach(o => find(view, `Maus: ${what}: ${o}`));
      if (SHOTS) cells.push({ t: it.label || it.s, a: await snap(h.clip) });
      if (it.dis || MOB) continue;
      const f = await page.evaluate(i => { const el = document.querySelector(`[data-hv="${i}"]`); if (!el || el.classList.contains('checkl')) return null; el.focus({ preventScroll: true, focusVisible: true }); const on = document.activeElement === el, r = on ? window.__A.look(i) : null; return r; }, it.i); if (f) { f.out.filter(o => /abgeschnitten/.test(o)).forEach(o => find(view, `Tastatur: ${what}: ${o}`)); if (SHOTS) cells[cells.length - 1].b = await snap(f.clip); }
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
    }
  }
  if (SHOTS && cells.length) sheets.push({ view, cells });
}
async function snap(c) { const v = page.viewportSize(); const x = Math.max(0, c.x), y = Math.max(0, c.y), width = Math.min(c.width, v.width - x, 460), height = Math.min(c.height, v.height - y, 230); if (width < 4 || height < 4) return null; try { return (await page.screenshot({ clip: { x, y, width, height }, type: 'jpeg', quality: 80 })).toString('base64'); } catch { return null; } }
async function board(browser) {
  let k = 0; const pg = await browser.newPage({ viewport: { width: 1500, height: 900 } }); let html = '', n = 0;
  const flush = async () => { if (!html) return; await pg.setContent(`<body style="margin:10px;font:11px sans-serif;background:#888"><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start">${html}</div>`); await pg.screenshot({ path: `${OUT}/${TAG}-${++k}.jpg`, type: 'jpeg', quality: 82, fullPage: true }); html = ''; n = 0; };
  for (const s of sheets) { html += `<b style="width:100%;font-size:14px;color:#fff">${s.view}</b>`; for (const c of s.cells) { html += `<figure style="margin:0;background:#fff;padding:3px"><figcaption>${c.t.replace(/</g, '&lt;').slice(0, 30)}</figcaption>${c.a ? `<img src="data:image/jpeg;base64,${c.a}">` : ''}${c.b ? `<img src="data:image/jpeg;base64,${c.b}">` : ''}</figure>`; if (++n >= 46) await flush(); } }
  await flush(); await pg.close(); console.log(`  Bildtafeln: ${k} in shots/hover/${TAG}-*.jpg`);
}

const go = async (hash, course) => { await page.evaluate(async ([h, c]) => { const u = await import('./ui.js'); u.closeSheet && u.closeSheet(); if (c) { const m = await import('./store.js'); m.S.prefs.course = c; m.touch('prefs'); document.documentElement.dataset.course = c; } if (location.hash === h) dispatchEvent(new Event('hashchange')); else location.hash = h; }, ['#' + hash, course]); await sleep(hash === 'pfad' ? 1200 : 420); };   // der Pfad fährt erst zur aktuellen Lektion
const start = async sess => { await page.evaluate(async s => { location.hash = '#heute'; await new Promise(r => setTimeout(r, 60)); (await import('./lesson.js')).startSession(s); }, sess); await sleep(420); };
const click = async (sel, n = 0) => { const ok = await page.evaluate(([s, n]) => { const e = document.querySelectorAll(s)[n]; if (e) e.click(); return !!e; }, [sel, n]); await sleep(380); return ok; };

const PARTS = {
  async seiten() { for (const r of ['heute', 'pfad', 'spiele', 'anruf', 'upload', 'mischen', 'verben', 'vokabeln', 'ich', 'stoff', 'test']) { await go(r, 'es'); if (r === 'vokabeln') await click('.vdeck-head'); if (r === 'heute') await audit('Leiste und Kopf', '.tabs, .top'); await audit('es ' + r); } },
  async faecher() { const cs = await page.evaluate(async () => (await import('./store.js')).COURSES.map(c => c.id)); for (const c of cs.filter(c => c !== 'es')) for (const r of ['heute', 'pfad', 'verben', 'stoff', 'spiele']) { await go(r, c); await audit(`${c} ${r}`, '#view', { hover: r !== 'spiele' }); } },
  async fenster() {
    const opens = [['heute', '#view button, #view a:not([href^="#"])'], ['pfad', '.node'], ['vokabeln', '.tools .btn, .vdeck-acts button'], ['ich', '#view .btn']];
    for (const [r, sel] of opens) { await go(r, 'es'); if (r === 'vokabeln') await click('.vdeck-head'); const n = Math.min(r === 'pfad' ? 3 : 16, await page.evaluate(s => document.querySelectorAll(s).length, sel)); const done = new Set();
      for (let i = 0; i < n; i++) { await go(r, 'es'); if (r === 'vokabeln') { if (!await page.$('.vdeck.open')) await click('.vdeck-head'); } const lab = await page.evaluate(([s, i]) => { const e = document.querySelectorAll(s)[i]; if (!e || /löschen|zurücksetzen|abmelden/i.test(e.innerText) && 0) return ''; e.click(); return (e.innerText || e.className).trim().slice(0, 24); }, [sel, i]); await sleep(420);
        const t = await page.evaluate(() => document.querySelector('#sheet').classList.contains('open') ? (document.querySelector('#sheetBody h2') || {}).textContent || document.querySelector('#sheetBody').innerText.slice(0, 40) : ''); if (t && !done.has(t)) { done.add(t); await audit(`Fenster ${r}: ${t.trim().slice(0, 40)}`, '#sheet'); } await page.evaluate(async () => (await import('./ui.js')).closeSheet()); await sleep(60); if (await page.evaluate(() => document.body.classList.contains('focus'))) await page.evaluate(() => { location.hash = '#ich'; }); } }
    await go('vokabeln', 'es'); if (!await page.$('.vdeck.open')) await click('.vdeck-head'); await click('.vrow'); await audit('Fenster Wort', '#sheet');
    await page.evaluate(async () => (await import('./ui.js')).closeSheet()); await start({ kind: 'node', deck: 'u2-216', i: 0 }); await click('[data-a=yes]'); await click('.l-top .icon-btn'); await audit('Fenster Runde beenden', '#sheet');
  },
  async lektion() {
    // Jede Übungsart einmal ansehen, richtig und falsch beantworten
    const seen = {}; const sess = [{ kind: 'node', deck: 'u2-216', i: 0 }, { kind: 'node', deck: 't-familia', i: 1 }, { kind: 'node', deck: 'ph-em', i: 0 }, { kind: 'auto' }, { kind: 'long' }];
    for (const s of sess) { await start(s); let wrong = 0;
      for (let k = 0; k < 34; k++) {
        const info = await page.evaluate(() => { const $ = s => document.querySelector(s); if ($('.end')) return { k: 'Ende' }; if (!$('#lb')) return null; const f = $('#fb'); if (f && f.classList.contains('show')) return { k: 'Rückmeldung ' + (f.classList.contains('ok') ? 'richtig' : 'falsch') + ($('#mineBtn') ? ' mit Einspruch' : ''), fb: 1 }; const l = $('#lb'); const t = $('.rule-ok') ? 'Regel' : $('.deck') ? 'Karten' : $('.pairs') ? 'Paare' : $('#tp') ? 'Satz bauen' : $('#p1') && $('.opts') ? 'Hören' : $('#p1') ? 'Diktat' : $('.opts') ? 'Auswahl' : $('.self') ? 'Sprechen ohne Mikro' : $('#mic') ? 'Sprechen' : $('#inp') ? 'Tippen' : 'anderes'; return { k: t }; });
        if (!info) break; seen[info.k] = (seen[info.k] || 0) + 1;
        if (seen[info.k] <= 2) { await audit('Übung ' + info.k, info.fb ? '#fb' : '#view'); if (info.k === 'Karten') { await click('.deck .fcard:last-child'); await audit('Übung Karte umgedreht', '.deck', { hover: false }); } } else (await page.evaluate(() => { return window.__A ? window.__A.text(document.querySelector('#fb.show') ? '#fb' : '#view') : []; })).forEach(t => find('Übung ' + info.k, t));
        if (info.k === 'Ende') break; if (info.fb) { await click('#nextBtn'); continue; }
        await page.evaluate(w => { const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)]; if ($('.rule-ok')) return $('.rule-ok').click(); if ($('.deck')) return $('[data-a=yes]').click(); if ($('.pairs')) { const l = $('.pairs .col:first-child .opt:not(.gone):not(.good)'); if (!l) return; const r = $$('.pairs .col:last-child .opt').find(x => x.dataset.k === l.dataset.k); l.click(); r.click(); return; } if ($('#tp')) { const n = 1 + (w % 3); for (let i = 0; i < n; i++) { const t = $('#tp .tile:not(.used)'); t && t.click(); } return $('#checkBtn').click(); } if ($('.opts')) { const o = $$('.opts .opt'); (o[w % o.length] || o[0]).click(); return $('#checkBtn').click(); } if ($('.self')) return $('[data-r="1"]').click(); if ($('[data-cant=speak]')) return $('[data-cant=speak]').click(); if ($('#inp')) { $('#inp').value = 'casa'; $('#inp').dispatchEvent(new Event('input', { bubbles: true })); $('#checkBtn').click(); } }, wrong++); await sleep(info.k === 'Karten' ? 360 : 330);
      } }
    console.log('  Übungen', JSON.stringify(seen));
  },
  async spiele() { await go('spiele', 'es'); const ids = await page.evaluate(() => [...document.querySelectorAll('.game')].map(g => g.getAttribute('href').slice(1))); for (const id of ids) { await go(id, 'es'); await sleep(300); await audit('Spiel ' + id); } await go('spiele', 'es'); await page.evaluate(async () => { document.querySelector('.tabs a[data-tab=spiele]').click(); }); },
  async rest() {
    await go('anruf', 'es'); await click('#callGo'); await sleep(1200); await audit('Anruf läuft'); await click('#hang'); await sleep(500); await audit('Anruf Ende');
    await go('stoff', 'mu'); await click('#tGo'); await sleep(500); await audit('Alles erklären läuft');
    await go('verben', 'es'); const n = await page.evaluate(() => document.querySelectorAll('.gtopic').length); for (let i = 0; i < Math.min(n, 14); i++) { await go('verben', 'es'); await click('.gtopic', i); await audit('Thema ' + (i + 1), '#view', { hover: i < 3 }); }
    await go('verben', 'es'); await click('.gtopic', 0); if (await click('.g-acts .btn')) { await audit('Thema lernen'); }
    await go('verben', 'es'); await click('.gtopic', 0); if (await click('.g-acts .btn', 1)) { await audit('Thema üben'); }
    await go('test', 'es'); await audit('Test in 2 Tagen');
    // Einführung wie beim allerersten Start
    await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('palabra.v3')); o.seen = false; delete o.dd; o.xp = 0; localStorage.setItem('palabra.v3', JSON.stringify(o)); location.hash = '#heute'; }); await page.reload(); await sleep(1200);
    for (let i = 0; i < 6 && await page.$('.onb'); i++) { await audit('Einführung ' + (i + 1), '.onb'); const inp = await page.$('.onb input'); if (inp) await inp.fill('Test').catch(() => { }); await page.evaluate(() => { const bs = [...document.querySelectorAll('.onb .btn')].filter(b => !b.classList.contains('ghost')); bs.length && bs[bs.length - 1].click(); }); await sleep(600); }
  }
};
(async () => {
  const seed = { 'palabra.v3': { seen: true, xp: 1240, hw: [{ id: 'hw1', course: 'es', title: 'Buch Seite 30 Nummer 2 und die Sätze darunter ins Heft schreiben', detail: 'Ganze Sätze', due: '2026-12-28', done: false }, { id: 'hw2', course: 'es', title: 'Vokabeln wiederholen', detail: '', due: '', done: true }], dd: { 'u2-216': 3, 't-familia': 1 }, prefs: { style: STYLE, theme: DARK ? 'dark' : 'light', sound: false, rate: 1, goal: 30, me: 'Test', course: 'es', captions: true, strict: false, flow: false, dir: 'de', t: 1 } }, 'qa.ms': '4' };
  const w = await open({ mobile: MOB, dark: DARK, state: seed, init: stimme, extra: MOB ? (process.argv[3] ? { viewport: { width: VP[0], height: VP[1] } } : {}) : { viewport: { width: VP[0], height: VP[1] } } }); page = w.page; await page.goto(w.base); await page.evaluate(() => document.fonts.ready); await sleep(900);
  try { await PARTS[PART](); } catch (e) { find(PART, 'ABBRUCH ' + e.message.slice(0, 300)); }
  if (SHOTS) await board(w.browser); const es = [...new Set(w.errors)];
  for (const [k, v] of finds) console.log('  BEFUND', k, '·', [...v].slice(0, 3).join(', ') + (v.size > 3 ? ` und ${v.size - 3} weitere` : '')); es.slice(0, 6).forEach(e => console.log('  JS', e.slice(0, 300)));
  console.log(`\n== Hover ${TAG}: ${views} Ansichten, ${count} Elemente, ${finds.size} Befunde, ${es.length} JS-Fehler`); await w.close();
})();
