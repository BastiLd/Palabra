const { open } = require('./lib');
const fs = require('fs'); const out = __dirname + '/onb-shots'; fs.mkdirSync(out, { recursive: true });
(async () => {
  for (const [name, o] of [['m', { mobile: true }], ['s', { mobile: true, extra: { viewport: { width: 360, height: 640 } } }], ['d', { mobile: false }]]) {
    const { page, base, errors, close } = await open(o);
    await page.goto(base); await page.waitForSelector('.onb', { timeout: 8000 }); await page.waitForTimeout(1800);
    const shot = async n => { await page.waitForTimeout(700); await page.screenshot({ path: `${out}/${name}-${n}.png` }); const ov = await page.evaluate(() => { const b = document.querySelector('.onb-body'); return { scroll: b.scrollHeight - b.clientHeight, w: document.documentElement.scrollWidth - Math.min(innerWidth, screen.width) }; }); console.log(name, n, JSON.stringify(ov)); };
    await shot('1-hallo');
    await page.fill('#obName', 'Mia'); await page.click('.onb-next'); await shot('2-fach');
    await page.click('.onb-sub[data-c=ph]'); await shot('2b-fach-physik');
    await page.click('.onb-sub[data-c=en]'); await page.click('.onb-next'); await shot('3-runde');
    const card = page.locator('.onb-deck .fcard'); await card.click(); await shot('3b-umgedreht');
    const bb = await card.boundingBox(); const cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2;
    await page.mouse.move(cx, cy); await page.mouse.down(); for (let k = 1; k <= 8; k++) { await page.mouse.move(cx + k * 20, cy, { steps: 1 }); await page.waitForTimeout(16); } await page.screenshot({ path: `${out}/${name}-3c-wisch.png` }); await page.mouse.up();
    await shot('3d-gewischt');
    await page.click('.onb-next'); await shot('4-ziel');
    await page.click('.onb-goal[data-n="50"]'); await page.click('.onb-look.mo'); await shot('4b-mono');
    await page.click('.onb-back'); await shot('3-zurueck-mono'); await page.click('.onb-next');
    await page.click('.onb-look.aq'); await page.click('.onb-next'); await shot('5-fertig');
    await page.click('.onb-next'); await page.waitForTimeout(1200); await page.screenshot({ path: `${out}/${name}-6-erste-runde.png` });
    const st = await page.evaluate(async () => { const m = await import('./store.js'); return { me: m.S.prefs.me, goal: m.S.prefs.goal, course: m.S.prefs.course, seen: m.S.seen, hash: location.hash, onb: !!document.querySelector('.onb'), cls: document.body.className, hw: m.S.hw.length, goals: m.S.goals.length }; });
    console.log(name, JSON.stringify(st), 'errors', JSON.stringify([...new Set(errors)]));
    await close();
  }
})();
