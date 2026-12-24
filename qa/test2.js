// Test in 2 Tagen: Seite ansehen, jede Erklärung Schritt für Schritt durchspielen, Haken prüfen, Spickzettel öffnen.
// Aufruf: node test2.js [mobile|desktop] [aquarell|mono]
const { open } = require('./lib');
const [, , DEV = 'mobile', STYLE = 'aquarell'] = process.argv, out = __dirname + '/t2-shots/' + DEV + '-' + STYLE + '-';
const issues = []; const issue = s => { issues.push(s); console.log('  ISSUE', s); };
(async () => {
  const { page, base, errors, close } = await open({ mobile: DEV === 'mobile', state: { 'palabra.v3': { seen: true, prefs: { course: 'es', style: STYLE, sound: false, me: 'Robert' } } } });
  await page.goto(base + '#heute'); await page.waitForTimeout(900);
  const homeHas = await page.evaluate(() => document.querySelector('#view').innerText.includes('Test in 2 Tagen'));
  if (!homeHas) issue('Heute zeigt keinen Eintrag „Test in 2 Tagen“');
  await page.screenshot({ path: out + 'heute.png' });
  await page.click('a[href="#test"]'); await page.waitForTimeout(700);
  await page.screenshot({ path: out + 'test.png', fullPage: true });
  const chk = async n => { const w = await page.evaluate(() => { const o = []; if (document.documentElement.scrollWidth > Math.min(innerWidth, screen.width) + 1) o.push('zu breit ' + document.documentElement.scrollWidth); if (/undefined|NaN|\[object/.test(document.querySelector('#view').innerText)) o.push('undefined im Text'); return o; }); w.forEach(x => issue(n + ': ' + x)); };
  await chk('testseite');
  for (const [step, topic] of [['g-basis', 'basis'], ['g-poss', 'poss'], ['g-adj', 'adj'], ['g-se', 'serestar'], ['g-gus', 'gus'], ['g-fra', 'frage']]) {
    await page.click(`[data-step="${step}"]`); await page.waitForTimeout(500);
    let n = 0, info = 0;
    for (; n < 120; n++) {
      if (await page.$('.end')) break;
      await chk(topic + ' #' + n);
      const kind = await page.evaluate(() => document.querySelector('#gIn') ? 'type' : document.querySelector('.t-opts') ? 'pick' : 'info');
      if (kind === 'info') { if (info < 30) await page.screenshot({ path: `${out}${topic}-info${info++}.png` }); await page.click('#gOk'); }
      else if (kind === 'pick') { const opts = await page.$$eval('.t-opts .opt', b => b.map(x => x.dataset.o)); if (opts.length < 2) issue(`${topic}: nur ${opts.length} Antworten`); if (new Set(opts).size !== opts.length) issue(`${topic}: doppelte Antworten ${opts}`); await page.click('.t-opts .opt >> nth=' + (Math.random() < .8 ? 0 : 1)); await page.waitForTimeout(80); if (n < 25 && Math.random() < .2) await page.screenshot({ path: `${out}${topic}-pick${n}.png` }); await page.click('#gOk'); }
      else { const ph = await page.getAttribute('#gIn', 'placeholder'); await page.fill('#gIn', Math.random() < .5 ? 'xx' : (ph || 'a').replace('…', '')); await page.click('#gOk'); await page.waitForTimeout(80); if (Math.random() < .15) await page.screenshot({ path: `${out}${topic}-type${n}.png` }); await page.click('#gOk'); }
      await page.waitForTimeout(60);
    }
    if (!(await page.$('.end'))) issue(`${topic}: kein Ende nach ${n} Schritten`);
    console.log(`  ✓ ${topic}: ${n} Schritte`);
    await page.click('#gRet'); await page.waitForTimeout(500);
    const done = await page.evaluate(s => document.querySelector(`[data-step="${s}"]`)?.closest('.x-step')?.classList.contains('done'), step);
    if (!done) issue(`${step} nach Ende nicht abgehakt (Seite: ${await page.evaluate(() => location.hash)})`);
  }
  // Probetest Grammatik
  await page.click('[data-step="p-gram"]'); await page.waitForTimeout(500);
  for (let n = 0; n < 80; n++) { if (await page.$('.end')) break; await page.fill('#gIn', 'es'); await page.click('#gOk'); await page.waitForTimeout(40); await page.click('#gOk'); await page.waitForTimeout(40); }
  await page.screenshot({ path: out + 'probe-gram-end.png' }); await page.click('#gRet'); await page.waitForTimeout(500);
  // Abhaken per Knopf und wieder lösen
  await page.click('[data-tick="w-fam"]'); await page.waitForTimeout(300);
  if (!await page.evaluate(() => document.querySelector('[data-tick="w-fam"]').getAttribute('aria-pressed') === 'true')) issue('Abhaken geht nicht');
  await page.click('[data-tick="w-fam"]'); await page.waitForTimeout(300);
  // Spickzettel
  await page.click('[data-step="s-sheet"]'); await page.waitForTimeout(800);
  await page.evaluate(() => document.querySelectorAll('.x-sheet').forEach(d => d.open = true)); await page.waitForTimeout(200);
  await chk('spickzettel');
  await page.screenshot({ path: out + 'test-end.png', fullPage: true });
  // Wortpaket startet und X führt zurück
  await page.click('[data-step="w-fam"]'); await page.waitForTimeout(600);
  if (!await page.$('#lb')) issue('Wortpaket startet nicht'); await page.screenshot({ path: out + 'pack.png' });
  await page.click('.l-top a.icon-btn'); await page.waitForTimeout(500);
  if (await page.evaluate(() => location.hash) !== '#test') issue('X im Wortpaket führt nicht zur Testseite');
  // Verben-Seite: Banner
  await page.goto(base + '#verben'); await page.waitForTimeout(500); await page.screenshot({ path: out + 'verben.png', fullPage: true });
  const es = [...new Set(errors)]; console.log(`\n== test2 ${DEV} ${STYLE}: ${issues.length} Auffälligkeiten, ${es.length} JS-Fehler`); es.forEach(e => console.log('  JS', e));
  await close();
})();
