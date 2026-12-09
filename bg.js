// Aquarell-Hintergrund als Shader. Nasse Farbe auf Papier: verwaschene Flächen mit getrockneten Rändern,
// breit verstrichene Pinselzüge, Farbe, die langsam herunterläuft, und Wassertropfen. Jeder Fingertipp setzt einen neuen Tropfen.
// Die Farben folgen der Stimmung der App (richtig, falsch, Anruf, Übung) wie ein Stimmungsring.
const MOODS = {
  calm: ['#ffadd0', '#86dff0', '#c6b3ff', '#ffe09a'],
  good: ['#9df0cd', '#86dff0', '#d6f5a0', '#ffe09a'],
  bad: ['#ff9aa8', '#ffb3d1', '#ffc29a', '#e3b3ff'],
  call: ['#c6b3ff', '#86dff0', '#ffadd0', '#b3c8ff'],
  focus: ['#ffd0e3', '#bdecf5', '#e1d6ff', '#ffefc4'],
  play: ['#ffe09a', '#ffadd0', '#86dff0', '#c6b3ff']
};
const DARK = {
  calm: ['#7a2f7e', '#1f6f86', '#4a3aa0', '#7a5a2a'], good: ['#1f6f56', '#1f6f86', '#3f6a2a', '#7a5a2a'], bad: ['#7e2f44', '#7a2f7e', '#7a442a', '#5a2f86'],
  call: ['#4a3aa0', '#1f6f86', '#7a2f7e', '#2f4690'], focus: ['#5a2f70', '#1f5a72', '#3a2f72', '#66532a'], play: ['#7a5a2a', '#7a2f7e', '#1f6f86', '#4a3aa0']
};
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

const FS = `precision highp float;
uniform vec2 R; uniform float T, D, SB, DK;
uniform vec3 C0, C1, C2, C3, PA;
uniform vec4 SP[6];
float h1(float x){ return fract(sin(x * 127.1) * 43758.5453); }
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++){ v += a * n(p); p = p * 2.03 + 17.1; a *= .5; } return v; }
vec3 pick(float i){ return i < .5 ? C0 : i < 1.5 ? C1 : i < 2.5 ? C2 : C3; }
// Lasur: auf hellem Papier dunkelt Farbe ab, auf Nachtpapier leuchtet sie auf
vec3 lay(vec3 base, vec3 pig, float a){
  a = clamp(a, 0., 1.);
  return mix(base * mix(vec3(1.), pig, a), 1. - (1. - base) * (1. - pig * a * .6), DK);
}
vec3 wash(vec3 col, vec3 pig, float d, float str, float sf){
  float wd = mix(.01, .085, sf);
  float m = 1. - smoothstep(-wd, wd * .6, d);
  float edge = exp(-pow((d + .004) / mix(.011, .045, sf), 2.)) * (1. - .7 * sf);
  float inner = smoothstep(-.42, 0., d);
  float bloom = smoothstep(.52, .7, n(gl_FragCoord.xy / R.y * 7. + pig.xy * 9.)) * m;      // Wasserflecken in der Fläche
  col = lay(col, pig, m * str * (.42 + .58 * inner) * (1. - .45 * bloom));
  return lay(col, pig * pig, edge * str * 1.1);
}
// breiter, verstrichener Pinselzug: Borsten ziehen Streifen, das Ende franst trocken aus
float stroke(vec2 uv, vec2 a, vec2 b, float w, float seed){
  vec2 ab = b - a; float L = length(ab); vec2 dir = ab / L, nor = vec2(-dir.y, dir.x);
  vec2 p = uv - a; float u = dot(p, dir) / L, v = dot(p, nor);
  v += .03 * sin(u * 5. + seed) + .025 * (n(vec2(u * 5., seed)) - .5);
  float br = n(vec2(v * 150., u * 2.5 + seed));
  float br2 = n(vec2(v * 60. + 9., u * 1.3 + seed));
  float body = 1. - smoothstep(w * .7, w, abs(v) + .016 * br2);
  float ends = smoothstep(-.03, .05 + .1 * br2, u) * (1. - smoothstep(.72 - .35 * br * br2, 1.04, u));
  float dry = mix(1., smoothstep(.3, .62, br * .6 + br2 * .55), smoothstep(.35, 1., u));
  return body * ends * dry * (.62 + .38 * br);
}
// Farbe läuft herunter: dünne Bahn, Pigment an den Rändern, ein Tropfen am Ende
float drip(vec2 uv, float x, float yTop, float len, float w, float seed, out float bead){
  float yTip = yTop - len;
  float wob = (.007 * sin(uv.y * 19. + seed * 7.) + .004 * sin(uv.y * 43. + seed * 3.)) * smoothstep(yTop, yTop - .12, uv.y);
  float dx = uv.x - x - wob;
  float along = smoothstep(yTip - .002, yTip + .006, uv.y) * (1. - smoothstep(yTop - .03, yTop + .02, uv.y));
  float k = clamp((yTop - uv.y) / max(len, .001), 0., 1.);
  float ww = w * (1.7 - 1.15 * smoothstep(0., .35, k) + .55 * smoothstep(.8, 1., k));
  float core = (1. - smoothstep(ww * .55, ww, abs(dx))) * along;
  float rim = smoothstep(ww * .3, ww * .85, abs(dx));
  float bd = length(vec2(dx, (uv.y - yTip - ww * .3) * .75));
  bead = (1. - smoothstep(ww * 1.2, ww * 1.55, bd)) * step(.01, len);
  return core * (.5 + .5 * rim);
}
void main(){
  vec2 uv = gl_FragCoord.xy / R.y; float ar = R.x / R.y; float sb = SB / R.y;
  vec3 col = PA;
  float t = T * .05;
  vec2 wp = vec2(fbm(uv * 2.1 + vec2(1.3, t)), fbm(uv * 2.1 + vec2(7.7, -t * .8)));
  vec2 q = uv + .24 * (wp - .5);
  float det = n(uv * 6.5 + 3.);
  float mx0 = sb + (ar - sb) * .5;                 // Mitte der Inhaltsfläche
  float wide = smoothstep(.9, 1.3, ar);            // 0 = Hochformat (Handy), 1 = Querformat

  // verwaschene Flächen
  float fray = .016 * (n(uv * 23.) - .5) + .008 * (n(uv * 61.) - .5);
  float sf = smoothstep(.3, .68, n(uv * 1.9 + 4.));
  col = wash(col, C1, length((q - vec2(ar * .98, .7 + .04 * sin(t))) * vec2(1., .9)) - .34 + .1 * det + fray, .56, sf);
  col = wash(col, C2, length((q - vec2(mix(ar * .1, sb + (ar - sb) * .78, wide), .04)) * vec2(.8, 1.)) - .3 + .1 * det + fray, .52, 1. - sf);
  col = wash(col, C3, length((q - vec2(mix(ar * .95, sb + (ar - sb) * .12, wide), mix(.3, .42, wide))) * vec2(1., .8)) - .2 + .08 * det + fray, .5, sf);
  col = wash(col, C0, length((q - vec2(mx0 - ar * .05, 1.1)) * vec2(.55, 1.)) - .2 + .08 * det + fray, .5, 1. - sf);

  // verstrichene Pinselzüge
  float s1 = stroke(uv, vec2(sb - .06 + (ar - sb) * mix(-.1, .2, wide), .915), vec2(ar * 1.04, mix(.875, .83, wide)), mix(.05, .075, wide), 2.4);
  col = lay(col, mix(C0, C1, smoothstep(sb, ar, uv.x)), s1 * .85);
  float s0 = stroke(uv, vec2(ar * 1.06, mix(.972, .95, wide)), vec2(sb + (ar - sb) * mix(-.05, .32, wide), mix(.94, .9, wide)), mix(.032, .045, wide), 5.3);
  col = lay(col, mix(C2, C0, .4), s0 * .6);
  float s2 = stroke(uv, vec2(ar * 1.05, mix(.2, .24, wide)), vec2(sb + (ar - sb) * mix(.25, .5, wide), mix(.13, .1, wide)), mix(.035, .05, wide), 8.1);
  col = lay(col, mix(C2, C3, .35), s2 * .7);
  float s3 = stroke(uv, vec2(sb - .05, mix(.52, .6, wide)), vec2(sb + (ar - sb) * mix(.7, .34, wide), mix(.47, .66, wide)), mix(.028, .04, wide), 11.7);
  col = lay(col, mix(C3, C1, .3), s3 * .55);

  // linkes Panel am PC: von oben nach unten verstrichene Lasur, aus der Farbe herunterläuft
  if (sb > 0.) {
    float wv = .018 * sin(uv.y * 9. + 1.3) + .05 * (fbm(vec2(uv.y * 2.6, 4.2)) - .5);
    float d = uv.x - sb - wv;
    float m = 1. - smoothstep(-.015, .012, d);
    float bristle = n(vec2(uv.x * 170., uv.y * 1.8));
    float cloud = fbm(uv * vec2(2.6, 1.5) + 7.);
    float botFade = smoothstep(-.1, .5 + .3 * cloud, uv.y + .25 * bristle * (1. - uv.y));   // unten läuft die Farbe aus
    vec3 pc = mix(C2, C0, smoothstep(.25, .95, uv.y + .3 * (cloud - .5)));
    col = lay(col, pc, m * botFade * (.4 + .22 * cloud + .24 * bristle * cloud));
    float sa = stroke(uv, vec2(-.04, .2), vec2(sb * 1.25, .16), .05, 3.9) * m;
    float sbb = stroke(uv, vec2(sb * 1.1, .78), vec2(-.05, .74), .036, 6.6) * m;
    col = lay(col, C3, sa * .7); col = lay(col, C1, sbb * .6);
    col = lay(col, pc * pc, exp(-pow(d * 64., 2.)) * .5 * botFade);
    col = lay(col, C1, m * (1. - smoothstep(0., .45, length((q - vec2(sb * .2, .3)) * vec2(1.4, 1.)))) * .4);
  }

  // herunterlaufende Farbe
  for (int i = 0; i < 12; i++){
    float fi = float(i);
    float per = 30. + 24. * h1(fi + 3.);
    float ph = T / per + h1(fi * 7.3 + 1.);
    float cyc = floor(ph), p = fract(ph);
    float seed = fi * 13.7 + cyc * 5.1;
    float x = sb + (.04 + .92 * h1(seed + 1.)) * (ar - sb);
    float yTop = mix(.9, .84, wide) + .05 * h1(seed + 4.);
    if (fi > 7.5) { x = sb + (.1 + .8 * h1(seed + 1.)) * (ar - sb); yTop = .25 + .45 * h1(seed + 4.); }
    if (fi < 2.5 && sb > 0.) { float hx = h1(seed + 2.); x = (hx < .3 ? .02 + .2 * hx : .68 + .4 * (hx - .3)) * sb; yTop = .62 + .36 * h1(seed + 4.); }   // neben den Menüpunkten, nicht durch die Schrift
    float maxLen = (.14 + .42 * h1(seed + 5.)) * (fi > 7.5 ? .5 : 1.);
    float grow = 1. - pow(1. - min(p / .6, 1.), 2.4);
    float vis = smoothstep(0., .04, p) * (1. - smoothstep(.84, 1., p));
    float bead; float w = .0042 + .0058 * h1(seed + 6.);
    float d = drip(uv, x, yTop, maxLen * grow, w, seed, bead);
    vec3 pc = pick(mod(fi + cyc, 4.));
    if (fi > 7.5) {                                  // diese starten aus einem eigenen Klecks
      float blot = 1. - smoothstep(.014, .03 + .02 * h1(seed + 8.), length((uv - vec2(x, yTop)) * vec2(1., 1.5)) + .014 * n(uv * 34. + seed));
      col = lay(col, pc, blot * .5 * vis);
    }
    col = lay(col, pc * pc, (d * .78 + bead * .7) * vis);
  }

  // Wassertropfen: heller Kern, Pigmentrand, Glanzpunkt
  for (int i = 0; i < 10; i++){
    float fi = float(i);
    float per = 19. + 18. * h1(fi + 31.);
    float ph = T / per + h1(fi * 3.7 + 9.);
    float cyc = floor(ph), p = fract(ph);
    float seed = fi * 9.1 + cyc * 3.3;
    vec2 c = vec2(h1(seed + 1.) * ar, .04 + .92 * h1(seed + 2.));
    float r = (.007 + .016 * h1(seed + 3.)) * smoothstep(0., .03, p) * (1. + .3 * (1. - smoothstep(0., .1, p)));
    float life = 1. - smoothstep(.78, 1., p);
    float dd = length(uv - c) + .0028 * (n(uv * 95. + seed) - .5);
    float inside = 1. - smoothstep(r - .0025, r, dd);
    float rim = exp(-pow((dd - r * .92) / (r * .17 + .0004), 2.));
    vec3 pc = pick(mod(fi, 4.));
    col = mix(col, mix(col, PA, .55), inside * .6 * life);
    col = lay(col, pc * pc, rim * .6 * life);
    float hl = 1. - smoothstep(r * .07, r * .2, length(uv - c - vec2(-r * .36, r * .36)));
    col = mix(col, vec3(1.), hl * .6 * life * (1. - DK * .5));
  }

  // Tropfen vom Antippen
  for (int i = 0; i < 6; i++){
    vec4 s = SP[i]; float age = T - s.z;
    if (s.z > 0. && age > 0. && age < 8.) {
      float big = step(3.5, s.w), ci = s.w - 4. * big;
      float r = (.028 + .03 * big) * (1. - exp(-age * 6.)) * (1. + .12 * age / 8.);
      float life = 1. - smoothstep(4.5, 8., age);
      float dd = length(uv - s.xy) + .013 * (n(uv * 24. + s.z) - .5) + .006 * (n(uv * 66. + s.z) - .5);
      float inside = 1. - smoothstep(r - .008, r, dd);
      float rim = exp(-pow((dd - r) / .0042, 2.));
      vec3 pc = pick(ci);
      col = lay(col, pc, inside * .55 * life);
      col = lay(col, pc * pc, rim * .7 * life * step(.004, r));
      float sp = 0.;                                 // kleine Spritzer rundherum
      for (int k = 0; k < 5; k++){ float fk = float(k); float an = h1(s.z + fk) * 6.283; float rr = r * (1.5 + 1.3 * h1(s.z * 1.7 + fk)); sp += 1. - smoothstep(.0025, .0045 + .004 * h1(fk + s.z), length(uv - s.xy - rr * vec2(cos(an), sin(an)))); }
      col = lay(col, pc * pc, sp * .6 * life * smoothstep(.05, .3, age));
      float bead; float len = (.05 + .1 * big) * (1. - exp(-max(age - .35, 0.) * .8));
      float d = drip(uv, s.x + r * .25 * sin(s.z * 3.), s.y - r * .6, len, .0028 + .0022 * big, s.z, bead);
      col = lay(col, pc * pc, (d * .75 + bead * .6) * life);
    }
  }

  // feine Farbspritzer
  vec2 sc = uv * 26.; vec2 ci2 = floor(sc); float hh = h(ci2 + 3.1);
  float spk = (1. - smoothstep(.04, .1 * hh, length(fract(sc) - vec2(h(ci2), h(ci2 + 9.))))) * step(.86, hh) * smoothstep(.45, .75, fbm(uv * 1.7 + 11.));
  col = lay(col, pick(mod(floor(hh * 40.), 4.)) * pick(mod(floor(hh * 40.), 4.)), spk * .5);

  // Papier: Körnung und Fasern
  vec2 pc2 = gl_FragCoord.xy / D;
  float paper = fbm(pc2 * .33) * .55 + n(pc2 * 1.25) * .45;
  float fib = n(vec2(pc2.x * .07, pc2.y * 2.1)) * .5 + n(vec2(pc2.x * 2.1, pc2.y * .07)) * .5;
  col *= mix(.935 + .085 * paper + .03 * fib, .9 + .16 * paper + .05 * fib, DK);
  col = mix(col, PA, .1);
  gl_FragColor = vec4(col, 1.);
}`;
const VS = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }';

export function startBg(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  const src = hp && hp.precision > 0 ? FS : FS.replace('precision highp float', 'precision mediump float');
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, src)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const la = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
  const U = k => gl.getUniformLocation(pr, k);
  const u = { R: U('R'), T: U('T'), C: [0, 1, 2, 3].map(i => U('C' + i)), PA: U('PA'), D: U('D'), SB: U('SB'), DK: U('DK'), SP: U('SP[0]') };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scale = .5, last = 0, dark = false, slow = 0, frames = 0, lastSplash = -99;
  const t0 = performance.now() - 14000;            // startet mitten im Geschehen: ein paar Bahnen laufen schon
  let cur = MOODS.calm.map(hex), from = cur, to = cur, mix = 1, paper = hex('#fbf6ec'), moodName = 'calm';
  const sp = new Float32Array(24); let spI = 0, spCol = 0;
  const dpr = () => Math.min(devicePixelRatio || 1, 2) * scale;
  const now = () => (performance.now() - t0) / 1000;
  function size() {
    canvas.width = Math.max(2, Math.round(innerWidth * dpr())); canvas.height = Math.max(2, Math.round(innerHeight * dpr()));
    gl.viewport(0, 0, canvas.width, canvas.height); frame(true);
  }
  function frame(force) {
    if (!force && (document.hidden || canvas.clientWidth === 0)) return;
    if (mix < 1) { mix = Math.min(1, mix + .035); const k = mix * mix * (3 - 2 * mix); cur = from.map((c, i) => c.map((v, j) => v + (to[i][j] - v) * k)); }
    const sbEl = document.querySelector('.tabs'), desk = innerWidth >= 900 && sbEl && !document.body.classList.contains('focus');
    gl.uniform2f(u.R, canvas.width, canvas.height); gl.uniform1f(u.T, reduced ? 21 : now());
    cur.forEach((c, i) => gl.uniform3fv(u.C[i], c)); gl.uniform3fv(u.PA, paper); gl.uniform1f(u.D, dpr()); gl.uniform1f(u.DK, dark ? 1 : 0);
    gl.uniform1f(u.SB, desk ? (sbEl.getBoundingClientRect().right + 14) * dpr() : 0); gl.uniform4fv(u.SP, sp);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(ts) {
    requestAnimationFrame(loop);
    const busy = mix < 1 || now() - lastSplash < 8;
    const gap = reduced ? (busy ? 60 : 1e9) : busy ? 30 : 50;          // ruhig: 20 Bilder pro Sekunde, bei Bewegung 30
    if (ts - last < gap) return;
    const dt = ts - last; last = ts; frame(false);
    if (!reduced && !document.hidden && canvas.clientWidth && dt < 400) { frames++; if (dt > gap * 2.2) slow++; if (frames === 90) { if (slow > 30 && scale > .34) { scale = .34; size(); } frames = 0; slow = 0; } }
  }
  const api = {
    mood(m) { if (m === moodName && mix >= 1) return; moodName = m; const set = (dark ? DARK : MOODS)[m] || (dark ? DARK : MOODS).calm; from = cur; to = set.map(hex); mix = 0; },
    theme(isDark) { dark = isDark; paper = hex(isDark ? '#17131f' : '#fbf6ec'); const set = (dark ? DARK : MOODS)[moodName]; from = to = cur = set.map(hex); mix = 1; frame(true); },
    splash(x, y, big) {
      if (reduced || canvas.clientWidth === 0) return;
      const i = spI++ % 6; spCol = (spCol + 1) % 4;
      sp[i * 4] = x / innerHeight; sp[i * 4 + 1] = (innerHeight - y) / innerHeight; sp[i * 4 + 2] = now(); sp[i * 4 + 3] = spCol + (big ? 4 : 0); lastSplash = now();
    },
    redraw() { frame(true); }
  };
  const mq = matchMedia('(prefers-color-scheme: dark)');
  const applyTheme = () => { const a = document.documentElement.dataset.theme; api.theme(a ? a === 'dark' : mq.matches); };
  mq.addEventListener && mq.addEventListener('change', applyTheme);
  new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  addEventListener('resize', size); applyTheme(); size(); requestAnimationFrame(loop);
  return api;
}
