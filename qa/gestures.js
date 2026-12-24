// Wischgesten mit echtem Touch (über das Chrome-Protokoll, also wie ein Finger): Karten, Blitz, Fenster, Herunterziehen.
// Aufruf: node gestures.js [breitexhöhe]
const { open } = require('./lib');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const res = []; const ok = (name, pass, info = '') => { res.push([name, pass, info]); console.log(pass ? '  ok  ' : '  FEHLER', name, info ? '· ' + info : ''); };
const VP = (process.argv[2] || '430x739').split('x').map(Number);

(async () => {
  const { page, context, base, errors, close } = await open({ mobile: true, extra: { viewport: { width: VP[0], height: VP[1] } }, init: () => { window.__said = []; const ss = window.speechSynthesis; if (ss) { ss.speak = u => { window.__said.push(u.text); setTimeout(() => { try { u.onend && u.onend({}); } catch { } }, 60); }; ss.cancel = () => { }; } },
    state: { 'palabra.v3': { seen: true, dd: { 'u2-216': 6 }, prefs: { style: 'aquarell', sound: false, rate: 1, goal: 30, me: 'Test', course: 'es', captions: true, strict: false, dir: 'de', t: 1 } } } });
  const cdp = await context.newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x: Math.round(x), y: Math.round(y) })) });
  async function swipe(x0, y0, x1, y1, { steps = 14, wait = 14, hold = 0 } = {}) {
    await touch('touchStart', [[x0, y0]]);
    for (let i = 1; i <= steps; i++) { await touch('touchMove', [[x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps]]); await sleep(wait); }
    if (hold) await sleep(hold); await touch('touchEnd', []);
  }
  const center = async sel => { const b = await page.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2, b]; };
  const ev = (fn, a) => page.evaluate(fn, a);
  const go = async h => { await ev(h => { location.hash = h; }, h); await sleep(700); };
  const start = async sess => { await ev(async s => { location.hash = '#heute'; await new Promise(r => setTimeout(r, 60)); (await import('./lesson.js')).startSession(s); }, sess); await sleep(700); };
  await page.goto(base); await sleep(1500);

  /* ---------- A: Karteikarten ---------- */
  console.log('A Karteikarten');
  const li = await ev(async () => { const m = await import('./store.js'); return m.nodes(m.deckById('u2-216')).findIndex((n, i) => i >= 6 && n.k === 'lesson'); });
  await start({ kind: 'node', deck: 'u2-216', i: li }); if (await page.locator('.rule-ok').count()) { await page.locator('.rule-ok').tap(); await sleep(600); }
  const top = () => ev(() => { const el = document.querySelector('.deck .fcard:last-child'); return el ? { t: el.querySelector('.front b').textContent, flipped: el.classList.contains('flipped'), tr: getComputedStyle(el).transform, n: document.querySelectorAll('.deck .fcard').length } : null; });
  let t0 = await top(); ok('Karten sind da', !!t0, t0 && t0.t);
  let [cx, cy] = await center('.deck .fcard:last-child');
  await page.touchscreen.tap(cx, cy); await sleep(400); let t1 = await top(); ok('Antippen dreht die Karte um', t1.flipped === true);
  await page.touchscreen.tap(cx, cy); await sleep(400); t1 = await top(); ok('Nochmal antippen dreht zurück', t1.flipped === false);
  await swipe(cx, cy, cx + 45, cy + 4); await sleep(500); t1 = await top(); ok('Kurzes Ziehen (45 px) lässt die Karte zurückfedern', t1.t === t0.t && !t1.flipped, t1.tr);
  await swipe(cx, cy, cx + 200, cy + 10); await sleep(700); t1 = await top(); ok('Nach rechts wischen: nächste Karte', t1 && t1.t !== t0.t, `${t0.t} -> ${t1 && t1.t}`);
  t0 = t1; await swipe(cx, cy, cx - 200, cy - 10); await sleep(700); t1 = await top(); ok('Nach links wischen: nächste Karte', t1 && t1.t !== t0.t, `${t0.t} -> ${t1 && t1.t}`);
  t0 = t1; await swipe(cx - 40, cy - 60, cx + 150, cy + 30, { steps: 10 }); await sleep(700); t1 = await top(); ok('Schräg nach rechts wischen zählt auch', t1 && t1.t !== t0.t);
  t0 = t1; await swipe(cx, cy, cx + 190, cy, { steps: 3, wait: 8 }); await sleep(700); t1 = await top(); ok('Schneller Schnipser nach rechts', t1 && t1.t !== t0.t);
  t0 = t1; { const y0 = await ev(() => scrollY); await swipe(cx, cy - 80, cx + 6, cy + 160); await sleep(600); t1 = await top(); const ptr = await ev(() => { const p = document.querySelector('.ptr'); return p ? +getComputedStyle(p).opacity : 0; });
    ok('Senkrecht über die Karte ziehen: Karte bleibt, kein Neuladen', t1.t === t0.t && !t1.flipped && ptr < .05 && !/[?&]r=/.test(page.url()), `ptr ${ptr}, flipped ${t1.flipped}, scrollY ${y0} -> ${await ev(() => scrollY)}`); }
  { const said0 = await ev(() => window.__said.length); const sb = await page.locator('.deck .fcard:last-child .front .say').first().boundingBox().catch(() => null);
    if (sb) { await swipe(sb.x + sb.width / 2, sb.y + sb.height / 2, sb.x + sb.width / 2 + 200, sb.y + 10); await sleep(700); t1 = await top(); ok('Wischen, das auf dem Lautsprecher beginnt', t1 && t1.t !== t0.t, `vorgelesen dabei: ${(await ev(() => window.__said.length)) - said0}`); t0 = t1; } else ok('Lautsprecher auf Karte (nicht vorhanden, übersprungen)', true); }
  // zwei Wische direkt hintereinander
  await swipe(cx, cy, cx + 200, cy, { steps: 5, wait: 8 }); await swipe(cx, cy, cx + 200, cy, { steps: 5, wait: 8 }); await sleep(900); t1 = await top(); ok('Zwei Wische direkt hintereinander: kein Hänger', !!t1 || !!(await ev(() => document.querySelector('.end, #fb.show, .l-body'))), t1 ? t1.t : 'Stapel leer');
  // Rest mit Knöpfen, bis Stapel leer; die Runde muss weitergehen
  for (let i = 0; i < 30; i++) { if (!(await ev(() => !!document.querySelector('.deck .fcard')))) break; await page.locator('[data-a=yes]').tap().catch(() => { }); await sleep(380); }
  await sleep(800); ok('Nach der letzten Karte geht es weiter (Ende oder nächste Übung)', await ev(() => !document.querySelector('.deck .fcard') || !!document.querySelector('.end')), await ev(() => document.querySelector('#view').innerText.slice(0, 60).replace(/\n/g, ' | ')));

  /* ---------- B: Blitz ---------- */
  console.log('B Blitz-Spiel');
  await go('#blitz'); await sleep(600);
  const bw = () => ev(() => { const a = document.querySelector('#bw'), b = document.querySelector('#bm'); return a ? a.textContent + '=' + b.textContent : null; });
  let b0 = await bw(); ok('Blitz läuft', !!b0, b0);
  if (b0) {
    [cx, cy] = await center('#bc');
    await swipe(cx, cy, cx + 40, cy); await sleep(450); ok('Blitz: kurzes Ziehen federt zurück', (await bw()) === b0);
    let changed = 0; for (const dir of [1, -1, 1, -1]) { const b = await bw(); await swipe(cx, cy, cx + dir * 170, cy + 8); await sleep(650); if ((await bw()) !== b) changed++; }
    ok('Blitz: viermal wischen gibt vier neue Karten', changed >= 3, changed + ' von 4 (gleiche Karte kann zufällig wiederkommen)');
    const b1 = await bw(); await swipe(cx, cy - 60, cx, cy + 150); await sleep(500); ok('Blitz: senkrecht ziehen löst nichts aus', (await bw()) === b1 && !/[?&]r=/.test(page.url()));
    ok('Blitz: Punkte werden gezählt', /\d/.test(await ev(() => document.querySelector('#gs').textContent)), await ev(() => document.querySelector('#gs').textContent));
  }

  /* ---------- C: Fenster von unten (Sheet) ---------- */
  console.log('C Fenster');
  await go('#pfad'); await sleep(900);
  const sheetOpen = () => ev(() => document.querySelector('#sheet').classList.contains('open'));
  const tapNode = async () => { const n = page.locator('.unit.open .node').first(); await n.scrollIntoViewIfNeeded(); await ev(() => scrollBy(0, 0)); const b = await n.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await sleep(600); };
  await ev(() => scrollTo(0, 300)); await sleep(200); const yBefore = await ev(() => scrollY);
  await tapNode(); const yOpen = await ev(() => scrollY); ok('Lektion antippen öffnet das Fenster', await sheetOpen());
  let [sx, sy, sbx] = await center('#sheet');
  await swipe(sx, sbx.y + 30, sx, sbx.y + 70); await sleep(500); ok('Fenster 40 px ziehen: bleibt offen und federt zurück', await sheetOpen() && await ev(() => { const m = new DOMMatrix(getComputedStyle(document.querySelector('#sheet')).transform); return Math.abs(m.m42) < 2; }));
  await swipe(sx, sbx.y + 60, sx, sbx.y - 80); await sleep(400); ok('Fenster nach oben ziehen: bleibt offen', await sheetOpen());
  await swipe(sx, sbx.y + 30, sx, sbx.y + 260); await sleep(600); ok('Fenster weit nach unten ziehen: schließt', !(await sheetOpen()));
  ok('Seite dahinter hat sich nicht bewegt', Math.abs((await ev(() => scrollY)) - yOpen) < 3, `${yOpen} -> ${await ev(() => scrollY)}`);
  await tapNode(); await swipe(sx, sbx.y + 120, sx + 8, sbx.y + 330, { steps: 4, wait: 8 }); await sleep(600); ok('Fenster: schneller Schnipser nach unten schließt', !(await sheetOpen()));
  await tapNode(); await page.touchscreen.tap(sx, 40); await sleep(500); ok('Tippen neben das Fenster schließt', !(await sheetOpen()));
  await tapNode(); { const st = page.locator('#sheet .btn').first(); const txt = await st.textContent(); await st.tap(); await sleep(900); ok('Knopf im Fenster startet die Lektion', await ev(() => location.hash === '#lektion'), txt.trim()); }
  // Runde verlassen -> zurück zum Pfad
  { const x = page.locator('.l-top .icon-btn'); await x.tap(); await sleep(500); if (await sheetOpen()) { await page.locator('#sheet .btn').filter({ hasText: 'Beenden' }).first().tap(); await sleep(700); } ok('Kreuz in der Runde führt zurück zum Lernpfad', await ev(() => location.hash === '#pfad'), await ev(() => location.hash)); }
  // langes Fenster: innen scrollen darf es nicht schließen
  await go('#vokabeln'); await sleep(500);
  { const b = page.locator('#vPractice'); if (await b.count()) { await b.tap(); await sleep(600); const info = await ev(() => { const s = document.querySelector('#sheet'); return { open: s.classList.contains('open'), sh: s.scrollHeight, ch: s.clientHeight }; });
      if (info.open && info.sh > info.ch + 40) { const [x2, , bb] = await center('#sheet'); await swipe(x2, bb.y + bb.height - 120, x2, bb.y + 80); await sleep(500); const st = await ev(() => document.querySelector('#sheet').scrollTop); await swipe(x2, bb.y + 200, x2, bb.y + 330); await sleep(500); ok('Langes Fenster: innen scrollen schließt es nicht', await sheetOpen(), `scrollTop ${st}`); }
      else ok('Langes Fenster (passt ganz auf den Bildschirm, nichts zu scrollen)', info.open, `${info.sh}/${info.ch}`);
      await ev(async () => (await import('./ui.js')).closeSheet()); await sleep(300); } }

  /* ---------- D: Herunterziehen zum Neuladen ---------- */
  console.log('D Herunterziehen');
  await go('#heute'); await sleep(500); await ev(() => scrollTo(0, 0));
  const ptrState = () => ev(() => { const p = document.querySelector('.ptr'); return p ? { op: +getComputedStyle(p).opacity, ready: p.classList.contains('ready') } : null; });
  await touch('touchStart', [[215, 200]]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [[215, 200 + i * 8]]); await sleep(14); } const mid = await ptrState(); await touch('touchEnd', []); await sleep(500);
  ok('Kurz herunterziehen: Hinweis erscheint, kein Neuladen', mid && mid.op > 0 && !mid.ready && !/[?&]r=/.test(page.url()), JSON.stringify(mid));
  await ev(() => scrollTo(0, 400)); await sleep(200); await swipe(215, 250, 215, 560); await sleep(600); ok('Weiter unten herunterziehen: scrollt nur', !/[?&]r=/.test(page.url()));
  await ev(() => scrollTo(0, 0)); await sleep(200);
  await swipe(215, 180, 215, 520, { steps: 16, hold: 80 }); await sleep(1800);
  ok('Ganz oben weit herunterziehen: lädt neu', /[?&]r=/.test(page.url()), page.url().replace(base, ''));
  await sleep(1200); ok('Nach dem Neuladen läuft die App normal', await ev(() => !!document.querySelector('#view').children.length && !document.querySelector('.onb')), await ev(() => location.hash));

  /* ---------- E: Seitliches Wischen darf die Seite nie verschieben ---------- */
  console.log('E Seitlich wischen');
  for (const r of ['heute', 'pfad', 'vokabeln', 'spiele', 'ich', 'upload', 'verben', 'mischen']) {
    await go('#' + r); await swipe(360, 420, 60, 430); await sleep(250); await swipe(60, 420, 380, 410); await sleep(250);
    const o = await ev(() => ({ x: scrollX, w: document.documentElement.scrollWidth, iw: Math.min(innerWidth, screen.width), h: location.hash }));
    ok(`Seite ${r}: seitlich wischen verschiebt nichts`, o.x === 0 && o.w <= o.iw + 1 && o.h === '#' + r, JSON.stringify(o));
  }
  // Fächer-Leiste lässt sich seitlich schieben, wenn sie breiter als der Bildschirm ist
  await go('#heute'); { const info = await ev(() => { const c = document.querySelector('.chips.courses'); return c ? { sw: c.scrollWidth, cw: c.clientWidth, ox: getComputedStyle(c).overflowX } : null; });
    if (info && info.sw > info.cw + 4) { const [x, y] = await center('.chips.courses'); await swipe(x + 120, y, x - 150, y); await sleep(400); const sl = await ev(() => document.querySelector('.chips.courses').scrollLeft); ok('Fächer-Leiste lässt sich seitlich schieben', sl > 20, `scrollLeft ${sl}`); }
    else ok('Fächer-Leiste passt ganz auf den Bildschirm', !!info, JSON.stringify(info)); }

  /* ---------- F: Unterer Leiste und Landen ---------- */
  console.log('F Untere Leiste');
  for (const t of await ev(() => [...document.querySelectorAll('.tabs a[data-tab]')].filter(a => a.offsetParent).map(a => a.getAttribute('href')))) {
    await ev(() => scrollTo(0, 500)); await sleep(150); const a = page.locator(`.tabs a[data-tab][href="${t}"]`); await a.tap(); await sleep(1300);
    const st = await ev(() => { const n = document.querySelector('.node.now'), r = n && n.getBoundingClientRect(); return { h: location.hash, y: scrollY, now: !!(r && r.top > 60 && r.bottom < innerHeight - 60) }; });
    ok(`Leiste ${t}: Seite öffnet oben${t === '#pfad' ? ' oder bei der aktuellen Lektion' : ''}`, st.h === t && (st.y === 0 || (t === '#pfad' && st.now)), JSON.stringify(st));
    await ev(() => scrollTo(0, 400)); await sleep(150); await a.tap(); await sleep(900); ok(`Leiste ${t}: nochmal antippen springt nach oben`, await ev(() => scrollY) === 0 || (await ev(() => document.documentElement.scrollHeight <= innerHeight + 4)), 'y=' + await ev(() => scrollY));
  }
  const es = [...new Set(errors)]; ok('Keine JS-Fehler bei allen Gesten', es.length === 0, es.join(' | ').slice(0, 600));
  const bad = res.filter(r => !r[1]); console.log(`\n== Gesten ${VP.join('x')}: ${res.length - bad.length} von ${res.length} bestanden`); bad.forEach(b => console.log('  FEHLER', b[0], b[2]));
  await close();
})().catch(e => { console.error('ABBRUCH', e); process.exit(1); });
