// Alle Routen, alle Kurse, Handy + Desktop: Fehler sammeln, Screenshots
const { open } = require('./lib');
const fs = require('fs');
const ROUTES = ['heute', 'pfad', 'spiele', 'anruf', 'upload', 'mischen', 'verben', 'vokabeln', 'ich', 'stoff'];
(async () => {
  const out = process.argv[2] || __dirname + '/shots'; fs.mkdirSync(out, { recursive: true });
  for (const mobile of [true, false]) {
    const { page, base, errors, close } = await open({ mobile, dark: !!process.env.DARK, state: { 'palabra.v3': { seen: true, prefs: { style: process.env.STYLE || 'aquarell', sound: false, rate: 1, goal: 30, me: 'Test', course: 'es', captions: true, strict: false, dir: 'de', t: 1 } } } });
    await page.goto(base); await page.waitForTimeout(1500);
    const courses = await page.evaluate(async () => (await import('./store.js')).COURSES.map(c => c.id));
    console.log(mobile ? 'MOBILE' : 'DESKTOP', 'courses', courses.join(','));
    for (const c of courses) {
      await page.evaluate(async c => { const m = await import('./store.js'); m.S.prefs.course = c; m.touch('prefs'); }, c);
      for (const r of ROUTES) {
        await page.goto(base + '#' + r); await page.evaluate(() => dispatchEvent(new Event('hashchange'))); await page.waitForTimeout(700);
        const info = await page.evaluate(() => ({ h: document.documentElement.scrollWidth - Math.min(innerWidth, screen.width), txt: document.querySelector('#view').innerText.length, undef: /undefined|NaN|\[object/.test(document.querySelector('#view').innerText) }));
        if (info.h > 1 || info.txt < 20 || info.undef) console.log('  !', c, r, JSON.stringify(info));
        await page.evaluate(() => document.getAnimations().forEach(x => { if (x.playState === 'paused') try { x.finish(); } catch { } }));   // was erst beim Hinscrollen erscheint, soll aufs Bild
        await page.screenshot({ path: `${out}/${mobile ? 'm' : 'd'}-${c}-${r}.png`, fullPage: true });
      }
    }
    console.log('errors:', [...new Set(errors)].join('\n') || 'none');
    await close();
  }
})();
