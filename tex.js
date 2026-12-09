// Gemalte Formen ohne Bilddateien: Kleckse, Pinselstriche und Papierkorn entstehen hier aus Zufallszahlen mit festem Startwert.
export function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const f = n => Math.round(n * 10) / 10;
// Geschlossene, weiche Form durch Punkte (Catmull-Rom als Bézier)
function smooth(pts) {
  const n = pts.length; let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + 'Z';
}
// Farbklecks: unruhiger Kreis um (cx, cy)
export function blobPath(seed, cx, cy, r, wob = .12, n = 11) {
  const R = rng(seed), pts = [], ph = R() * 6.28;
  for (let i = 0; i < n; i++) { const a = ph + i / n * 6.283, rr = r * (1 - wob + R() * wob * 2); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * (.94 + R() * .1)]); }
  return smooth(pts);
}
// Pinselstrich von links nach rechts mit ausgefranstem Ende
export function strokePath(seed, w, h, t = .16, v = .16) {
  const R = rng(seed), top = [], bot = [], n = 7;
  for (let i = 0; i <= n; i++) { const x = i / n * w; top.push([x, h * (t + R() * v)]); bot.push([x, h * (1 - t - R() * v)]); }
  let d = `M${f(top[0][0])} ${f(top[0][1])}`;
  for (let i = 1; i <= n; i++) d += `L${f(top[i][0])} ${f(top[i][1])}`;
  const teeth = 5; for (let i = 0; i < teeth; i++) { const y0 = top[n][1] + (bot[n][1] - top[n][1]) * (i / teeth), y1 = top[n][1] + (bot[n][1] - top[n][1]) * ((i + .5) / teeth); d += `L${f(w + R() * h * .5)} ${f(y0 + 1)}L${f(w - R() * h * .35)} ${f(y1)}`; }
  for (let i = n; i >= 0; i--) d += `L${f(bot[i][0])} ${f(bot[i][1])}`;
  for (let i = 0; i < 3; i++) d += `L${f(-R() * h * .3)} ${f(bot[0][1] - (bot[0][1] - top[0][1]) * ((i + .5) / 3))}L${f(R() * h * .25)} ${f(bot[0][1] - (bot[0][1] - top[0][1]) * ((i + 1) / 3))}`;
  return d + 'Z';
}
// Herunterlaufender Tropfen unter einem Klecks
export function dripPath(seed, x, y, len, w = 5) {
  const R = rng(seed), k = w * (.7 + R() * .5);
  return `M${f(x - k)} ${f(y)}C${f(x - k * .6)} ${f(y + len * .5)} ${f(x - k * .9)} ${f(y + len * .8)} ${f(x - k)} ${f(y + len)}A${f(k)} ${f(k * 1.15)} 0 1 0 ${f(x + k)} ${f(y + len)}C${f(x + k * .9)} ${f(y + len * .8)} ${f(x + k * .6)} ${f(y + len * .5)} ${f(x + k)} ${f(y)}Z`;
}
// Ein gemalter Knoten für den Lernpfad: eine Lasur (Masken aus washes()), dünn in der Fläche und mit getrocknetem Rand,
// darüber eine lose, leicht versetzte Bleistiftlinie. Kein Glanzlicht, keine harte Kontur.
export function blot(seed, { size = 84, color = '#ff5fa2', edge = '#c93a78', ink = '#1d1a26', state = 'open', drip = true } = {}) {
  const s = Math.abs(seed | 0), c = size / 2, r = size * .4, W = size, H = size * 1.34, todo = state === 'todo';
  const v = drip && !todo ? 1 + s % 2 : s % 2 ? 3 : 0;                               // 1 und 2 laufen nach unten aus, 0 und 3 nicht
  const line = blobPath(seed + 11, c + 1.5, c + 1, r * 1.01, .07);
  const pen = todo ? `<path d="${line}" fill="none" stroke="${ink}" stroke-width="1.6" stroke-dasharray="5 6" stroke-linecap="round" opacity=".5"/>`
    : `<path d="${line}" fill="none" stroke="${ink}" stroke-width="1.2" stroke-dasharray="${f(r * 2.9)} ${f(r * .7)} ${f(r * 1.3)} ${f(r * 1.4)}" stroke-dashoffset="${f(s % 97)}" stroke-linecap="round" opacity=".4"/>`;
  return `<span class="wc v${v}${(s >> 2) % 2 ? ' fl' : ''}${todo ? ' todo' : ''}" style="--c:${color};--cd:${edge}" aria-hidden="true"><i></i><svg viewBox="0 0 ${f(W)} ${f(H)}">${pen}</svg></span>`;
}

/* ---------- Aquarell-Texturen ---------- */
// Kleine Bilder, die nur sagen, wie dicht das Pigment liegt: in der Fläche dünn und körnig, am Rand gesammelt, so wie Aquarell trocknet.
// Die Farbe selbst bleibt im CSS, damit Kursfarben und Dunkelmodus weiter funktionieren.
const hsh = (x, y, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const vn = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = hsh(xi, yi, s), b = hsh(xi + 1, yi, s), c = hsh(xi, yi + 1, s), d = hsh(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, y, s) => vn(x, y, s) * .5 + vn(x * 2.03 + 11.3, y * 2.03 + 7.1, s + 1) * .3 + vn(x * 4.1 + 5.7, y * 4.1 + 3.3, s + 2) * .2;
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const canvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'); return [cv, cx, cx.createImageData(w, h)]; };
// Lasurfleck: liefert [Farbdichte, getrockneter Rand] als Masken
function blotTex(seed, drip, S = 176) {
  const W = S, H = Math.round(S * 1.34), R = rng(seed), c = S / 2, r0 = S * .372;
  const waves = [2, 3, 4, 5, 7, 9].map(k => [k, R() * 6.283, (.035 + R() * .05) / Math.sqrt(k)]);
  const dx = c + (R() - .5) * r0 * .9, y0 = c + r0 * .5, yTip = Math.min(H - S * .08, c + r0 + S * (.14 + R() * .2)), dw = S * (.017 + R() * .01);
  const spat = []; for (let i = 0, k = 2 + (R() * 3 | 0); i < k; i++) { const a = R() * 6.283, d = r0 * (1.17 + R() * .24); spat.push([c + Math.cos(a) * d, c + Math.sin(a) * d, S * (.012 + R() * .02)]); }
  const bx = c + (R() - .5) * r0 * .8, by = c + (R() - .5) * r0 * .7, br = r0 * (.3 + R() * .2);
  const [c1, x1, i1] = canvas(W, H), [c2, x2, i2] = canvas(W, H), a1 = i1.data, a2 = i2.data;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
    const ax = x - c, ay = y - c, th = Math.atan2(ay, ax);
    let rb = r0; for (const [k, ph, am] of waves) rb += r0 * am * Math.cos(k * th + ph);
    rb += S * .05 * (fbm(x * .05, y * .05, seed) - .5);                                       // ausgefranster Umriss
    let d = Math.hypot(ax, ay) - rb, run = 0;
    for (const [sx, sy, sr] of spat) d = Math.min(d, Math.hypot(x - sx, y - sy) - sr);         // Spritzer daneben
    if (drip && y > y0) {                                                                      // Farbe läuft nach unten und sammelt sich im Tropfen
      const k = Math.min(1, (y - y0) / (yTip - y0)), wob = S * .014 * Math.sin(y * .07 + seed) * k;
      const dd = y <= yTip ? Math.abs(x - dx - wob) - dw * (1.5 - .75 * sst(0, .5, k)) : 1e9, db = Math.hypot(x - dx - S * .014 * Math.sin(yTip * .07 + seed), y - yTip) - dw * 1.9;
      const m = Math.min(dd, db); if (m < d) { d = m; run = .2 + .25 * k; }
    }
    const inside = sst(1.4, -1.4, d); if (inside <= 0) continue;
    const pool = Math.exp(-Math.pow((d + S * .014) / (S * .034), 2)), grav = .5 + .5 * sst(c - r0, c + r0, y);   // Pigment sammelt sich am Rand, unten mehr
    const low = fbm(x * .017, y * .017, seed + 9) - .5, gr = hsh(x >> 1, y >> 1, seed + 5) - .5;                 // ungleich verlaufen, körnig vom Papier
    const bd = Math.hypot(x - bx, y - by) - br * (1 + .5 * (fbm(x * .06, y * .06, seed + 20) - .5)), bloom = sst(5, -5, bd), brim = Math.exp(-Math.pow(bd / (S * .016), 2));   // Wasserfleck
    const dens = Math.min(1, Math.max(.3, .6 + run + low * .36 + gr * .13 + pool * .55 * grav - bloom * .2 + brim * .14));
    a1[i] = a1[i + 1] = a1[i + 2] = 255; a1[i + 3] = Math.round(255 * inside * dens);
    a2[i] = a2[i + 1] = a2[i + 2] = 255; a2[i + 3] = Math.round(255 * inside * Math.min(.85, pool * .8 * grav + brim * .22 + Math.max(0, low) * .3 + run * 1.1));
  }
  x1.putImageData(i1, 0, 0); x2.putImageData(i2, 0, 0); return [c1.toDataURL('image/png'), c2.toDataURL('image/png')];
}
function tex(w, h, fn) { const [cv, cx, im] = canvas(w, h), px = im.data; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) fn(x, y, px, i); cx.putImageData(im, 0, 0); return cv.toDataURL('image/png'); }
// Pinselzug als Maske: Borsten ziehen Streifen, am Ende geht dem Pinsel die Farbe aus
const streakTex = (seed, W = 384, H = 48) => tex(W, H, (x, y, p, i) => {
  const u = x / W, b1 = vn(x * .012, y * .6, seed), b2 = vn(x * .03 + 9, y * 1.7, seed + 3);
  let a = 1 - .16 * sst(.55, .95, b1) - .07 * b2;
  a *= 1 - .8 * sst(.66, 1.02, u) * sst(.4, .72, b1 * .6 + b2 * .5);
  a *= 1 - .45 * sst(.1, 0, u) * sst(.4, .75, b2);
  p[i] = p[i + 1] = p[i + 2] = 255; p[i + 3] = Math.round(255 * Math.max(0, Math.min(1, a)));
});
// Farbauftrag für Knöpfe: unruhig verlaufen statt glatt, unten und an den Seiten sammelt sich Pigment
const washTex = (seed, W = 256, H = 64) => tex(W, H, (x, y, p, i) => {
  const v = fbm(x * .014, y * .034, seed) - .5, gr = hsh(x, y, seed + 8) - .5;
  const t = v * .8 + gr * .1 - sst(.5, 1, y / H) * .1 - sst(.08, 0, Math.min(x, W - x) / W) * .05, lite = t > 0;
  p[i] = lite ? 255 : 44; p[i + 1] = lite ? 255 : 14; p[i + 2] = lite ? 255 : 56; p[i + 3] = Math.round(255 * Math.min(.17, Math.abs(t) * (lite ? .4 : .46)));
});
let washCache = null;
export function washes() {
  if (washCache) return washCache;
  const b = [[5, false], [12, true], [23, true], [37, false]].map(([s, d]) => blotTex(s, d));
  return washCache = { w: b.map(x => x[0]), r: b.map(x => x[1]), streak: streakTex(3), wash: washTex(7) };
}
// Pinselstrich als Hintergrund für ein Wort oder eine Überschrift
export function brush(seed, color, w = 300, h = 44, op = 1, fat = false) {
  return `<svg class="brush" viewBox="${-h * .4} 0 ${w + h * .9} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${fat ? strokePath(seed, w, h, .015, .085) : strokePath(seed, w, h)}" style="fill:${color}" opacity="${op}"/><path d="${strokePath(seed + 2, w * .86, h * .44)}" transform="translate(${w * .05} ${h * .54})" fill="#2c0e3c" opacity=".1"/></svg>`;
}
// Gewundene Linie durch Punkte (für die Spur im Lernpfad)
export function trail(pts) {
  if (pts.length < 2) return ''; let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], my = (a[1] + b[1]) / 2; d += `C${f(a[0])} ${f(my)} ${f(b[0])} ${f(my)} ${f(b[0])} ${f(b[1])}`; }
  return d;
}
// Papierkorn als Kachel (für Karten und Flächen im Aquarell-Style)
let grainUrl = null;
export function grain() {
  if (grainUrl) return grainUrl;
  try {
    const s = 128, cv = document.createElement('canvas'); cv.width = cv.height = s; const cx = cv.getContext('2d'), im = cx.createImageData(s, s), R = rng(42);
    for (let i = 0; i < s * s; i++) { const v = R(), a = v > .5 ? (v - .5) * 34 : (.5 - v) * 46; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v > .5 ? 255 : 60; im.data[i * 4 + 3] = a; }
    cx.putImageData(im, 0, 0);
    cx.globalAlpha = .05; cx.strokeStyle = '#5a4a3a'; for (let i = 0; i < 26; i++) { cx.beginPath(); const x = R() * s, y = R() * s; cx.moveTo(x, y); cx.lineTo(x + (R() - .5) * 26, y + (R() - .5) * 8); cx.stroke(); }
    grainUrl = cv.toDataURL('image/png');
  } catch { grainUrl = ''; }
  return grainUrl;
}
