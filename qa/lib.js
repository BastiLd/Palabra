// Gemeinsame Helfer: statischer Server + Browser mit lokal umgeleitetem CDN
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const { chromium, devices } = require('playwright');
const ROOT = process.env.APP_ROOT || path.resolve(__dirname, '..'), CDN = process.env.QA_CDN || path.join(__dirname, 'cdn', 'node_modules');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.svg': 'image/svg+xml' };
function serve(port = 0) {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end('nf'); return; }
      r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r);
    }).listen(port, '127.0.0.1', () => res(s));
  });
}
// Echte Schriften: einmal von Google geladen und in qa/cdn/fonts abgelegt. Ohne sie misst man Ersatzschriften und übersieht abgeschnittene Texte.
const FONTS = path.join(__dirname, 'cdn', 'fonts');
function font(url) {
  const f = path.join(FONTS, crypto.createHash('md5').update(url).digest('hex'));
  if (!fs.existsSync(f)) {
    fs.mkdirSync(FONTS, { recursive: true });
    try { execFileSync('curl', ['-fsS', '--max-time', '30', '-A', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', '-o', f + '.tmp', url]); fs.renameSync(f + '.tmp', f); } catch { return null; }
  }
  return fs.readFileSync(f);
}
async function open({ mobile = true, dark = false, state = null, extra = {}, init = null } = {}) {
  const server = await serve(); const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const dev = mobile ? { ...devices['iPhone 15 Pro Max'], deviceScaleFactor: 1 } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };
  const context = await browser.newContext({ ...dev, colorScheme: dark ? 'dark' : 'light', locale: 'de-AT', ...extra });
  await context.route(/cdn\.jsdelivr\.net/, route => {
    const u = new URL(route.request().url()); const m = u.pathname.match(/^\/npm\/([^@/]+)@[^/]+\/(.*)$/);
    const f = m && path.join(CDN, m[1], m[2]);
    if (f && fs.existsSync(f)) route.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) });
    else route.fulfill({ status: 404, body: 'nf' });
  });
  await context.route(/fonts\.(googleapis|gstatic)\.com/, route => {
    const u = route.request().url(), body = font(u); if (!body) return route.abort();
    route.fulfill({ status: 200, contentType: /googleapis/.test(u) ? 'text/css; charset=utf-8' : 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body });
  });
  if (process.env.LITE) await context.route(/\/(mascot|bg)\.js/, r => r.abort());
  if (state) await context.addInitScript(s => { for (const k in s) if (localStorage.getItem(k) == null) localStorage.setItem(k, typeof s[k] === 'string' ? s[k] : JSON.stringify(s[k])); }, state);
  if (init) await context.addInitScript(init);
  const page = await context.newPage(); const errors = [];
  page.on('console', m => { if (m.type() === 'error' && !(process.env.LITE && /ERR_FAILED/.test(m.text()))) errors.push('console: ' + m.text().slice(0, 300)); });
  page.on('pageerror', e => errors.push('pageerror: ' + (e.stack || e.message).slice(0, 500)));
  page.on('requestfailed', r => { const u = r.url(); if (!/fonts\.g|\/(mascot|bg)\.js/.test(u)) errors.push('reqfail: ' + u.slice(0, 160)); });
  page.on('response', r => { if (r.status() >= 400) errors.push('http ' + r.status() + ': ' + r.url().slice(0, 160)); });
  const close = async () => { await browser.close(); server.close(); };
  return { page, context, browser, base, errors, close };
}
module.exports = { open, serve };
