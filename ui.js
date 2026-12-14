// Gemeinsame Bausteine der Oberfläche: Töne, Toast, Bottom-Sheet, Konfetti, kleine Helfer.
import { S } from './store.js';
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ic = (n, cls = '') => `<svg class="i ${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wait = ms => new Promise(r => setTimeout(r, ms));
// Die Figur und der Hintergrund werden nachgeladen; bis dahin stehen hier Platzhalter, die nichts tun.
export const fx = { mascot: { mount() { }, unmount() { }, setStyle() { }, react() { }, talk() { }, ok: false }, bg: null };
export const mood = m => { try { fx.bg && fx.bg.mood(m); } catch { } };
export const splash = (x, y, big) => { try { fx.bg && fx.bg.splash(x, y, big); } catch { } };

/* ---------- Ton und Haptik ---------- */
let ac;
function tone(fs, type = 'sine', d = .1, vol = .1) {
  if (!S.prefs.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const t0 = ac.currentTime;
    fs.forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t0 + i * d); g.gain.exponentialRampToValueAtTime(vol, t0 + i * d + .015);
      g.gain.exponentialRampToValueAtTime(.0001, t0 + i * d + d * 1.8);
      o.connect(g).connect(ac.destination); o.start(t0 + i * d); o.stop(t0 + i * d + d * 2);
    });
  } catch { }
}
export const sfx = {
  ok: () => tone([660, 990]), bad: () => tone([240, 190], 'triangle', .13), tap: () => tone([520], 'sine', .04, .04), key: () => tone([880 + Math.random() * 120], 'sine', .025, .018),
  win: () => tone([523, 659, 784, 1047], 'sine', .09), ring: () => tone([440, 480, 440, 480], 'sine', .18, .05), drop: () => tone([900, 500], 'sine', .05, .05), flip: () => tone([340], 'triangle', .04, .05)
};
export const buzz = n => { try { navigator.vibrate && navigator.vibrate(n); } catch { } };

/* ---------- Toast ---------- */
let tt;
// Kurze Meldung. Mit act = [Beschriftung, Funktion] bekommt sie einen Knopf, zum Beispiel zum Rückgängigmachen.
export function toast(msg, ms = 2800, act = null) {
  const t = $('#toast'); if (!t || !msg) return; t.textContent = msg; t.classList.toggle('has-act', !!act);
  if (act) { const b = document.createElement('button'); b.textContent = act[0]; b.onclick = () => { t.classList.remove('show'); act[1](); }; t.appendChild(b); }
  t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), act ? Math.max(ms, 6000) : ms);
}

/* ---------- Bottom-Sheet ---------- */
let onClose = null;
export function openSheet(html, opts = {}) {
  const sh = $('#sheet'); $('#sheetBody').innerHTML = html; sh.classList.add('open'); $('#sheetBack').classList.add('open'); sh.style.transform = ''; sh.scrollTop = 0;
  sh.classList.toggle('tall', !!opts.tall); onClose = opts.onClose || null;
  const f = $('[autofocus]', sh); if (f && matchMedia('(hover:hover)').matches) setTimeout(() => f.focus({ preventScroll: true }), 350);
  return $('#sheetBody');
}
export function closeSheet() { const sh = $('#sheet'); if (!sh.classList.contains('open')) return; sh.classList.remove('open'); $('#sheetBack').classList.remove('open'); sh.style.transform = ''; const f = onClose; onClose = null; f && f(); }
export function initSheet() {
  const sh = $('#sheet'); let y0 = null, dy = 0, drag = false;
  $('#sheetBack').addEventListener('click', closeSheet);
  // Mit dem Finger nach unten ziehen schließt das Fenster. Das geht von überall im Fenster, solange es nicht gescrollt ist.
  // Bewusst über Touch-Ereignisse: bei Zeiger-Ereignissen übernimmt der Browser das Scrollen und bricht die Geste ab.
  sh.addEventListener('touchstart', e => { y0 = null; drag = false; if (innerWidth >= 900 || e.touches.length !== 1 || sh.scrollTop > 0 || e.target.closest('input,textarea,select,.scroll')) return; y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
  sh.addEventListener('touchmove', e => {
    if (y0 === null) return; const d = e.touches[0].clientY - y0;
    if (!drag) { if (d < -6) { y0 = null; return; } if (d < 6) return; drag = true; sh.style.transition = 'none'; }
    dy = Math.max(0, d); sh.style.transform = `translate(-50%,${dy}px)`; $('#sheetBack').style.opacity = Math.max(.25, 1 - dy / 420); if (e.cancelable) e.preventDefault();
  }, { passive: false });
  const up = () => { if (y0 === null) return; y0 = null; if (!drag) return; drag = false; sh.style.transition = ''; $('#sheetBack').style.opacity = ''; if (dy > 90) closeSheet(); else sh.style.transform = ''; };
  sh.addEventListener('touchend', up); sh.addEventListener('touchcancel', up);
  document.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && sh.classList.contains('open')) { e.preventDefault(); closeSheet(); } });
}
// Rückfrage im Sheet statt confirm()
export function confirmSheet(title, text, yes = 'Ja', cls = 'red') {
  return new Promise(res => {
    let done = false;
    const b = openSheet(`<h2>${esc(title)}</h2><p class="lead">${esc(text)}</p><div class="row"><button class="btn ghost" data-close>Abbrechen</button><button class="btn ${cls}" id="cfY">${esc(yes)}</button></div>`, { onClose: () => { if (!done) res(false); } });
    $('#cfY', b).onclick = () => { done = true; closeSheet(); res(true); };
  });
}

/* ---------- Konfetti: Farbkleckse statt Papierschnipsel ---------- */
let parts = [], cRaf = 0;
export function confetti(n = 110, x = innerWidth / 2, y = innerHeight * .45) {
  if (reduced) return;
  const cv = $('#confetti'), cx = cv.getContext('2d'), mono = S.prefs.style === 'mono';
  cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio;
  const cols = mono ? ['#111', '#777', '#bbb'] : ['#ff5fa2', '#2bb8d9', '#ffc93c', '#8b6cf6', '#22b784', '#ff8a3d'];
  if (mono) n = Math.round(n * .45);
  for (let i = 0; i < n; i++) parts.push({ x: x + (Math.random() - .5) * 120, y, vx: (Math.random() - .5) * 15, vy: -Math.random() * 15 - 5, r: Math.random() * Math.PI, vr: (Math.random() - .5) * .4, s: 5 + Math.random() * 8, c: cols[i % cols.length], life: 1, k: Math.random() < .55 });
  if (!cRaf) cRaf = requestAnimationFrame(tick);
  function tick() {
    cx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
    parts.forEach(p => {
      p.vy += .45; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life -= .008; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.globalAlpha = Math.max(p.life, 0); cx.fillStyle = p.c;
      if (p.k && !mono) { cx.beginPath(); cx.ellipse(0, 0, p.s * .6, p.s * .45, 0, 0, 7); cx.fill(); } else cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      cx.restore();
    });
    parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 40);
    cRaf = parts.length ? requestAnimationFrame(tick) : (cx.clearRect(0, 0, innerWidth, innerHeight), 0);
  }
}

/* ---------- Kleine Bewegungen ---------- */
export function shake(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
export function bump(el) { if (!el) return; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
export function countUp(el, to, ms = 900) {
  if (reduced || !to) { el.textContent = to; return; }
  const t0 = performance.now(); const f = now => { const p = Math.min((now - t0) / ms, 1), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(to * e); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f);
}
export function initMicro() {
  // Bildschirmtastatur: sichtbare Höhe merken, damit Eingabefeld und Knöpfe über der Tastatur bleiben
  const vv = window.visualViewport;
  if (vv) { const set = () => { const kb = innerHeight - vv.height > 140 && Math.abs(vv.scale - 1) < .02; document.body.classList.toggle('kbd', kb); if (kb) { document.documentElement.style.setProperty('--vvh', Math.round(vv.height) + 'px'); document.documentElement.style.setProperty('--kbh', Math.max(0, Math.round(innerHeight - vv.height)) + 'px'); if (document.body.classList.contains('focus')) scrollTo(0, 0); } else { document.documentElement.style.removeProperty('--vvh'); document.documentElement.style.removeProperty('--kbh'); } }; vv.addEventListener('resize', set); vv.addEventListener('scroll', () => { if (document.body.classList.contains('kbd') && document.body.classList.contains('focus') && vv.offsetTop > 0) scrollTo(0, 0); }); }
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('.btn,.chip,.node,.opt,.icon-btn,.tick,.say,.game,.tile,.key,.mem,.plan a,.quick a,.tabs a,.unit-head');
    if (!el || el.disabled) return;
    el.classList.remove('squish'); void el.offsetWidth; el.classList.add('squish'); sfx.tap(); buzz(8);
  });
  // jeder Fingertipp hinterlässt einen kleinen Wassertropfen im Hintergrund
  document.addEventListener('pointerdown', e => { if (!e.target.closest('input,textarea')) splash(e.clientX, e.clientY, !!e.target.closest('.btn.big,.node,.main-go')); }, { passive: true });
  document.addEventListener('animationend', e => e.target.classList && e.target.classList.remove('squish', 'pop', 'shake'));
  if (matchMedia('(hover:hover)').matches && !reduced) {
    document.addEventListener('pointermove', e => {
      const el = e.target.closest && e.target.closest('[data-tilt]'); $$('[data-tilt].tilting').forEach(t => { if (t !== el) { t.style.transform = ''; t.classList.remove('tilting'); } });
      if (!el) return; const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.classList.add('tilting'); el.style.transform = `perspective(700px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateY(-2px)`;
    });
  }
}
// Chips-Leisten bekommen nur dann einen Auslauf am Rand, wenn wirklich etwas abgeschnitten ist
export function fadeEdges(root = document) {
  $$('.chips', root).forEach(c => {
    const upd = () => { const more = c.scrollWidth - c.clientWidth > 4; c.classList.toggle('more-r', more && c.scrollLeft + c.clientWidth < c.scrollWidth - 4); c.classList.toggle('more-l', more && c.scrollLeft > 4); };
    if (!c._fe) { c._fe = true; c.addEventListener('scroll', upd, { passive: true }); new ResizeObserver(upd).observe(c); }
    upd();
  });
}
// Leiste mit Sonderzeichen über dem Schreibfeld
const CHARS = { es: ['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü', '¿', '¡'], de: ['ä', 'ö', 'ü', 'ß'], en: [], ph: ['·', '/', 'Ω', 'V', 'A', 'ä', 'ö', 'ü'] };
export function charBar(lang, input) {
  const cs = CHARS[lang] || []; if (!cs.length) return null;
  const bar = document.createElement('div'); bar.className = 'charbar'; bar.setAttribute('aria-label', 'Sonderzeichen');
  bar.innerHTML = cs.map(c => `<button type="button" class="key" tabindex="-1">${c}</button>`).join('');
  bar.addEventListener('pointerdown', e => e.preventDefault());            // Fokus und Tastatur bleiben im Feld
  bar.addEventListener('click', e => {
    const k = e.target.closest('.key'); if (!k) return;
    const a = input.selectionStart ?? input.value.length, b = input.selectionEnd ?? a;
    input.value = input.value.slice(0, a) + k.textContent + input.value.slice(b); input.selectionStart = input.selectionEnd = a + 1;
    input.focus({ preventScroll: true }); input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  return bar;
}
// Schreibfeld: ein warmes Licht folgt dem Tippen, jeder Anschlag gibt leise Rückmeldung
let meas;
export function glowField(input) {
  const wrap = input.closest('.write'); if (!wrap) return;
  const upd = () => {
    meas = meas || document.createElement('canvas').getContext('2d'); const cs = getComputedStyle(input); meas.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const line = input.value.slice(0, input.selectionStart ?? input.value.length).split('\n').pop();
    const x = Math.min(input.clientWidth - 12, parseFloat(cs.paddingLeft) + meas.measureText(line).width % Math.max(40, input.clientWidth - 2 * parseFloat(cs.paddingLeft)));
    wrap.style.setProperty('--cx', x + 'px'); wrap.classList.toggle('has', input.value.length > 0);
  };
  input.addEventListener('input', () => { upd(); wrap.classList.remove('typed'); void wrap.offsetWidth; wrap.classList.add('typed'); sfx.key(); });
  ['focus', 'click', 'keyup'].forEach(t => input.addEventListener(t, upd)); upd();
}
