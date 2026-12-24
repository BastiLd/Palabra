// Springt die Seite, wenn man einen Abschnitt antippt? Misst die Position des angetippten Kopfes vorher und nachher.
const { open } = require('./lib');
const DEV = process.argv[2] || 'mobile', ONLY = process.argv[3], STYLES = (process.argv[4] || 'aquarell,mono').split(','), COURSES = (process.argv[5] || 'es,en,ph').split(',');
// Gemessen wird der Abschnitt, nicht sein Kopf: der gibt beim Drücken nach und wackelt kurz an Ort und Stelle
const TOP = e => e.closest('.unit,.vdeck').getBoundingClientRect().top;
(async () => {
  const bad = [];
  for (const [label, dd] of [['frisch', {}], ['mitten im Pfad', { 'u2-216': 6, 'en-noise': 5, 'ph-em': 1 }], ['erste Einheit fertig', { 'u2-216': 15, 'u2-217l': 4 }]].filter((x, i) => ONLY == null || ONLY === '' || +ONLY === i)) {
    const { page, base, errors, close } = await open({ mobile: DEV === 'mobile', state: { 'palabra.v3': { seen: true, dd, prefs: { style: 'aquarell', sound: false, rate: 1, goal: 30, me: 'Test', course: 'es', captions: true, strict: false, dir: 'de', t: 1 } } } });
    for (const style of STYLES) for (const course of COURSES) for (const route of ['pfad', 'vokabeln']) {
      await page.goto(base + '#heute'); await page.evaluate(async ([c, s]) => { const m = await import('./store.js'); m.S.prefs.course = c; m.S.prefs.style = s; m.touch('prefs'); document.documentElement.dataset.course = c; document.documentElement.dataset.style = s; }, [course, style]);
      await page.evaluate(r => { location.hash = '#' + r; }, route); await page.waitForTimeout(900);
      const sel = route === 'pfad' ? '.unit-head' : '.vdeck-head';
      const n = await page.locator(sel).count();
      for (let round = 0; round < 2; round++) for (let i = 0; i < n; i++) {
        const h = page.locator(sel).nth(i); const YS = [200, 380, 520]; await h.evaluate((e, y) => scrollBy(0, e.getBoundingClientRect().top - y), YS[(i + round) % 3]); await page.waitForTimeout(350);
        const y0 = await h.evaluate(TOP), s0 = await page.evaluate(() => scrollY);
        { const b = await h.boundingBox(); const hit = await page.evaluate(([x, y, sel]) => { const el = document.elementFromPoint(x, y); return !!(el && el.closest(sel)); }, [b.x + b.width / 2, b.y + b.height / 2, sel]); if (!hit) { console.log('VERDECKT', label, style, course, route, i + 1, Math.round(b.y)); continue; } if (DEV === 'mobile') await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); } await page.waitForTimeout(80);
        const y1 = await page.locator(sel).nth(i).evaluate(TOP);
        await page.waitForTimeout(900);
        const y2 = await page.locator(sel).nth(i).evaluate(TOP), s2 = await page.evaluate(() => scrollY);
        if (Math.abs(y1 - y0) > 3 || Math.abs(y2 - y0) > 3) { console.log('SPRUNG', label, style, course, route, i + 1, round ? 'zu' : 'auf', Math.round(y0), Math.round(y1), Math.round(y2), 'scrollY', Math.round(s0), Math.round(s2)); bad.push(`${label} ${style} ${course} ${route} Abschnitt ${i + 1} (${round ? 'zu' : 'auf'}): Kopf bei ${Math.round(y0)} -> sofort ${Math.round(y1)} -> später ${Math.round(y2)} (scrollY ${Math.round(s0)} -> ${Math.round(s2)})`); }
      }
    }
    if (errors.length) bad.push('JS: ' + [...new Set(errors)].join(' | '));
    await close();
  }
  console.log(DEV, ONLY, bad.length ? bad.length + ' Sprünge' : 'kein Springen');
})();
