// Bewegung: hier steht, wie die App auf Finger, Maus und Tastatur reagiert. Die Farben und Dauerbewegungen dazu liegen in motion.css.
//
// Vier Regeln, damit es lebendig wirkt und trotzdem nie stört:
// 1. Drüberfahren verschiebt nie den Knopf selbst, nur Licht, Farbe und das Symbol darin. Sonst rutscht er am Rand unter dem Zeiger weg und zuckt.
// 2. Alles ist sofort bedienbar. Keine Bewegung hält einen Tipp auf, und der Inhalt ist nach spätestens einer Sekunde ruhig.
// 3. Bewegt werden nur Lage, Größe und Deckkraft (Web Animations API). Der Aufbau der Seite ändert sich dadurch nicht, nichts springt.
// 4. Wer im Gerät „Bewegung reduzieren“ eingeschaltet hat, sieht nur Farben und Licht.
import { $, $$, fx, reduced, shake, bump } from './ui.js';

const root = document.documentElement;
const mono = () => root.dataset.style === 'mono';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SPRING = 'cubic-bezier(.22,1.35,.36,1)', SOFT = 'cubic-bezier(.2,.8,.2,1)';
const can = !reduced && typeof Element.prototype.animate === 'function';
const adds = can && 'composite' in (window.KeyframeEffect ? KeyframeEffect.prototype : {});   // ältere Safaris können Bewegungen nicht aufaddieren
// Ein einzelnes Bild ist der Anfang, das Ende ist der Zustand aus dem Stylesheet
const play = (el, frames, opts) => { if (!can || !el) return null; if (frames.length === 1 && frames[0].offset == null) frames[0].offset = 0; try { return el.animate(frames, opts); } catch { return null; } };

/* ---------- Symbole: jedes bewegt sich auf seine Art ---------- */
// Anfang und Ende fehlen absichtlich: dann startet und endet die Bewegung genau dort, wo das Symbol gerade steht.
const wiggle = (a, o = '50% 50%') => [[{ offset: .2, rotate: `${a}deg`, transformOrigin: o }, { offset: .45, rotate: `${-a * .75}deg`, transformOrigin: o }, { offset: .7, rotate: `${a * .4}deg`, transformOrigin: o }], 620];
const go = (x, y) => [[{ offset: .4, translate: `${x}px ${y}px` }, { offset: .7, translate: `${-x * .25}px ${-y * .25}px` }], 460];
const turn = (d, ms = 640) => [[{ offset: 0, rotate: '0deg' }, { offset: 1, rotate: `${d}deg` }], ms];
const swell = (s, ms = 460) => [[{ offset: .35, scale: `${s}` }, { offset: .7, scale: `${1 - (s - 1) * .35}` }], ms];
const ICON = {
  home: [[{ offset: .2, scale: '1.12 .84', translate: '0 2px' }, { offset: .5, scale: '.94 1.1', translate: '0 -5px' }, { offset: .78, scale: '1.06 .93', translate: '0 1px' }], 560],
  path: wiggle(16), game: wiggle(-15), phone: wiggle(20), bulb: wiggle(15, '50% 88%'), clock: turn(360, 760), search: wiggle(-20, '35% 35%'), trophy: wiggle(13, '50% 88%'), turtle: go(5, 0),
  play: go(4, 0), upload: go(0, -5), doc: go(0, -4), drop: go(0, 5), repeat: turn(360), grid: turn(180), plus: turn(180, 520), x: turn(180, 520), star: turn(144, 620),
  flame: [[{ offset: .25, scale: '.88 1.22', rotate: '-5deg', transformOrigin: '50% 90%' }, { offset: .5, scale: '1.1 .9', rotate: '4deg', transformOrigin: '50% 90%' }, { offset: .75, scale: '.95 1.1', transformOrigin: '50% 90%' }], 620],
  bolt: [[{ offset: .15, translate: '-2px -3px', rotate: '-14deg' }, { offset: .35, translate: '2px 3px', rotate: '10deg', scale: '1.2' }, { offset: .6, translate: '-1px 0', rotate: '-5deg' }], 480],
  book: [[{ offset: .5, scale: '.25 1' }], 520], pairs: [[{ offset: .5, scale: '.2 1' }], 520], user: go(0, -4), speaker: swell(1.24), mic: swell(1.2), check: swell(1.28), abc: wiggle(9), captions: swell(1.14), pause: swell(1.18), back: go(-5, 0)
};
const busy = new WeakSet();
function playIcon(svg, slow = 1) {
  if (!can || busy.has(svg)) return; const use = svg.querySelector('use'), n = use && (use.getAttribute('href') || '').slice(3); if (!n) return;
  // Der Pfeil am Zeilenende ist ein gedrehter Zurück-Pfeil. Auf- und zuklappende Pfeile zeigen nach oben oder unten.
  const m = n === 'back' && svg.classList.contains('chev') ? (svg.closest('.unit-head,.vdeck-head') ? go(0, 4) : go(6, 0)) : ICON[n]; if (!m) return;
  const a = play(svg, m[0], { duration: m[1] * slow, easing: 'ease-in-out' }); if (!a) return;
  busy.add(svg); a.onfinish = a.oncancel = () => busy.delete(svg);
}
const icons = el => { let n = 0; for (const s of el.matches('svg.i') ? [el] : $$('svg.i', el)) { if (s.parentElement.closest(ACT) !== el || ++n > 4) continue; playIcon(s); } };
// Striche ziehen sich selbst: Häkchen, Kreuz und beim Seitenaufbau die Symbole
const LEN = { check: 21, x: 18, back: 21, play: 46, plus: 15, bolt: 54 };
export function draw(svg, ms = 420, delay = 0) {
  const use = svg && svg.querySelector('use'); if (!can || !use) return; const n = LEN[(use.getAttribute('href') || '').slice(3)] || 58;
  play(svg, [{ strokeDasharray: `${n} ${n}`, strokeDashoffset: n }, { strokeDasharray: `${n} ${n}`, strokeDashoffset: 0 }], { duration: ms, delay, easing: 'cubic-bezier(.3,.1,.2,1)', fill: 'backwards' });
}

/* ---------- Eintreten: Seiten und neue Inhalte bauen sich als Welle auf ---------- */
// Behälter: hier treten die Kinder einzeln ein. Alles andere tritt als Ganzes ein.
const GROUP = ['#view', '#sheetBody', '#vlist', '#gb', '#lb', '#gBox', '#tBox', '.hero', '.hello', '.page-head', 'section.block', '.cols', '.col-a', '.col-b', '.plan', '.quick', '.hw', '.games', '.gtopics', '.path', '.unit-body', '.trail-box', '.tl', '.vdeck-body', '.tools', '.rounds',
  '.lesson', '.l-body', '.l-foot', '.chips', '.opts', '.pairs', '.pairs .col', '.tiles', '.listen-row', '.charbar', '.game-wrap', '.g-body', '.m-grid', '.mem-grid', '.s-word', '.s-letters', '.ideas', '.end', '.end-btns', '.stats', '.stats-row', '.up-grid', '.up-side', '.rv',
  '.call-lobby', '.call-live', '.call-btns', '.chat', '.hints', '.g-run', '#gd', '.g-res', '.g-learn', '.g-acts', '.x-day', '.x-list', '.t-grid', '.t-ends', '.x-ends', '.x-ex', '.tour-start', '.tour-body', '.row', '.fb-btns', '.pick-list', '.plan-pick', '.words', '.self', '.deck-btns', '.scan', '.stat-row', '.set', '.feedback .in'].join(',');
// Karten, die selbst eintreten und deren Inhalt danach noch einmal nachrieselt
const NEST = '.unit.open,.vdeck.open';
const SKIP = '.feedback,.sticker,.drop,.puddle,.fcard,script,style,.tip,.ring,.dab,.ptr,.toast,.scan-line,#confetti';
const SILENT = '.rain,.deck,.ptr,.tip,.toast,.fig-out,.line-slots,.onb-dots';
const isGroup = el => el.matches(GROUP) || ((el.tagName === 'DIV' || el.tagName === 'SECTION') && !el.className && el.children.length > 1);
function collect(el, out = []) {
  if (el.matches(SKIP)) return out;
  if (el.matches(NEST)) { out.push(el); for (const c of el.children) collect(c, out); }
  else if (el.children.length && isGroup(el)) for (const c of el.children) collect(c, out);
  else out.push(el);
  return out;
}
function entrance(el) {
  if (el.matches('.stage,.trail,canvas,.rain,.l-top,.g-top,.call-bar')) return [{ opacity: 0 }];
  if (mono()) return [{ opacity: 0, translate: '0 9px' }];
  if (el.matches('.node')) return [{ opacity: 0, scale: '.3', rotate: '-24deg' }];
  if (el.matches('.m-card')) return [{ opacity: 0, translate: '0 34px', rotate: '-9deg' }];
  if (el.matches('.msg.me,.msg.ai')) { const o = el.matches('.me') ? '100% 100%' : '0% 100%'; return [{ opacity: 0, scale: '.55', transformOrigin: o }, { transformOrigin: o }]; }
  if (el.matches('.coach')) return [{ opacity: 0, translate: '-18px 0' }];
  if (el.matches('.tile,.key,.m-tile,.chip,.stat,.say,.mic,.icon-btn')) return [{ opacity: 0, scale: '.55', translate: '0 10px' }];
  if (el.matches('h1')) return [{ opacity: 0, translate: '0 28px', rotate: '-1.6deg', transformOrigin: '0 100%' }, { transformOrigin: '0 100%' }];
  if (el.matches('.vrow,li')) return [{ opacity: 0, translate: '-14px 0' }];
  return [{ opacity: 0, translate: '0 20px', scale: '.965' }];
}
// Überschriften mit Linie: die Linie zieht sich von links nach rechts. Nicht, wenn ein Knopf darin steht, denn was abgedeckt ist, lässt sich nicht antippen
const LINED = '.sec,.group';
function enter(el, delay = 0, quick = false) {
  if (!can) return [];
  const as = [play(el, entrance(el), { duration: (mono() ? 420 : 560) * (quick ? .78 : 1), delay, easing: mono() ? SOFT : SPRING, fill: 'backwards' })];
  if (el.matches(LINED) && !el.querySelector('a,button')) as.push(play(el, [{ clipPath: 'inset(-12px 100% -12px -12px)' }, { clipPath: 'inset(-12px -12px -12px -12px)' }], { duration: 720, delay, easing: SOFT, fill: 'backwards' }));
  return as.filter(Boolean);
}
// Was unter dem Bildrand liegt, wartet und tritt erst beim Hinscrollen ein
const waiting = new WeakMap(); let io = null, speed = 0, lastY = 0, lastT = 0;   // speed: Pixel je Millisekunde beim Scrollen
function later(el) {
  const wait = enter(el); if (!wait.length) return; wait.forEach(a => a.pause()); waiting.set(el, wait);
  io = io || new IntersectionObserver(es => {
    es.filter(e => e.isIntersecting).sort((p, q) => p.boundingClientRect.top - q.boundingClientRect.top || p.boundingClientRect.left - q.boundingClientRect.left).forEach((e, i) => {
      io.unobserve(e.target); const as = waiting.get(e.target); if (!as) return; waiting.delete(e.target); const d = Math.min(i * 34, 260);
      if (speed > 2.2 && performance.now() - lastT < 120) { as.forEach(x => x.finish()); return; }   // Wer schnell durchscrollt, soll keine leeren Karten sehen
      as.forEach(x => { try { x.effect.updateTiming({ delay: d }); } catch { } x.play(); }); lively(e.target, d);
    });
  }, { rootMargin: '0px 0px -18px 0px' });
  io.observe(el);
}
export function wave(els, { base = 0, all = false, quick = false } = {}) {
  if (!can) return; const vh = innerHeight;
  const list = els.map(el => ({ el, r: el.getBoundingClientRect() })).filter(x => x.r.width && x.r.height);
  // Von oben nach unten, und was weiter rechts steht, kommt einen Hauch später
  const now = all ? list : list.filter(x => x.r.top < vh && x.r.bottom > 0).sort((a, b) => (a.r.top + a.r.left * .3) - (b.r.top + b.r.left * .3));
  const step = Math.min(quick ? 26 : 38, (quick ? 300 : 460) / Math.max(now.length, 1));
  now.forEach((x, i) => { const d = base + i * step; enter(x.el, d, quick); lively(x.el, d + 90); });
  if (!all) list.filter(x => x.r.top >= vh).slice(0, 70).forEach(x => later(x.el));
}

/* ---------- Zahlen, Balken und Pinselstriche in einem Element zum Leben bringen ---------- */
const memo = new Map();   // zuletzt gezeigter Wert, damit Zahlen und Balken vom alten zum neuen laufen
const spot = el => { const all = $$(el.tagName + (el.classList[0] ? '.' + el.classList[0] : ''), $('#view') || document); return [root.dataset.course, document.body.dataset.route, el.parentElement.className, all.indexOf(el)].join('|'); };
const counting = new WeakSet();
function count(el, from, to, pre, post, delay) {
  const t0 = performance.now() + delay, ms = clamp(420 + Math.abs(to - from) * 9, 500, 1100); let own = pre + from + post; counting.add(el); el.textContent = own;
  const stop = () => { setTimeout(() => counting.delete(el), 60); };
  const f = now => {
    if (el.textContent !== own) return stop();   // jemand anderes hat inzwischen etwas hineingeschrieben
    const p = clamp((now - t0) / ms, 0, 1), e = 1 - Math.pow(1 - p, 3); own = pre + (p < 1 ? Math.round(from + (to - from) * e) : to) + post; el.textContent = own;
    if (p < 1 && el.isConnected) requestAnimationFrame(f); else { el.textContent = pre + to + post; stop(); play(el, [{ offset: .4, scale: mono() ? '1.03' : '1.12' }], { duration: 300, easing: 'ease-out' }); }
  };
  requestAnimationFrame(f);
}
function lively(el, delay = 0) {
  if (!can) return; const all = s => (el.matches(s) ? [el] : []).concat($$(s, el));
  for (const b of all('.meter>i,.mini-meter>i').slice(0, 40)) {
    const k = spot(b), now = b.style.width, old = memo.get(k); memo.set(k, now); if (!now || b.id === 'scM') continue;
    play(b, [{ width: old && old !== now ? old : '0%' }, { width: now }], { duration: 900, delay, easing: SOFT, fill: 'backwards' });
  }
  all('.day>i').forEach((d, i) => play(d, [{ transform: 'scaleY(0)', transformOrigin: '50% 100%' }, { transform: 'scaleY(1)', transformOrigin: '50% 100%' }], { duration: 620, delay: delay + i * 55, easing: SPRING, fill: 'backwards', pseudoElement: '::after' }));
  all('.squares>i,.x-dots>i,.lvl').slice(0, 24).forEach((s, i) => play(s, [{ scale: '0' }], { duration: 380, delay: delay + i * 32, easing: SPRING, fill: 'backwards' }));
  for (const n of all('.bign .dot-num,.count .dot-num,.x-prog .dot-num,.stat .dot-num,.gt-p .dot-num,.onb-goal .dot-num')) {
    const m = /^(\+?)(\d{1,6})(%?)$/.exec(n.textContent.trim()); if (!m || counting.has(n) || n.children.length) continue; const k = 'n' + spot(n), to = +m[2], old = memo.get(k); memo.set(k, to);
    if (to > 1 || (old != null && old !== to)) count(n, old != null && old !== to ? old : 0, to, m[1], m[3], delay);
  }
  // Der Pinselstrich unter der Überschrift wird gemalt
  if (!mono()) all('.swash').forEach(s => paint(s, delay + 160));
  all('.unit-head .brush').forEach(s => play(s, [{ clipPath: 'inset(-20% 104% -20% -4%)' }, { clipPath: 'inset(-20% -4% -20% -4%)' }], { duration: 640, delay, easing: SOFT, fill: 'backwards' }));
  all('.quick svg.i,.p-ic svg.i,.round>svg.i:first-child,.x-banner>svg.i:first-child,.g-art svg.i,.feedback h3 svg.i,h3>svg.i,.g-res svg.i').slice(0, 16).forEach((s, i) => draw(s, 460, Math.max(0, delay - 60) + i * 16));
  all('.p-ic,.gt-dot,.g-art>.wc').slice(0, 16).forEach((s, i) => play(s, [{ scale: '.5', rotate: '-40deg' }], { duration: 620, delay: delay + i * 20, easing: SPRING, fill: 'backwards' }));
  if (el.matches('.trail')) play(el, [{ clipPath: 'inset(0 -20% 100% -20%)' }, { clipPath: 'inset(0 -20% 0 -20%)' }], { duration: 1100, delay, easing: 'ease-out', fill: 'backwards' });
  if (el.matches('.coach')) play($('.say-b', el), mono() ? [{ opacity: 0 }] : [{ opacity: 0, scale: '.7', transformOrigin: '0 50%' }, { transformOrigin: '0 50%' }], { duration: 460, delay: delay + 40, easing: SPRING, fill: 'backwards' });
}
function paint(sw, delay = 0) {
  const b = $('.brush', sw), o = { duration: 620, delay, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'backwards' }, f = [{ clipPath: 'inset(-30% 104% -30% -4%)' }, { clipPath: 'inset(-30% -4% -30% -4%)' }];
  b ? play(b, f, o) : play(sw, f, { ...o, pseudoElement: '::after' });
}

/* ---------- Nachrücken: dieselbe Seite wird neu gezeichnet, nur Geändertes bewegt sich ---------- */
const KEYS = ['data-hw', 'data-deck', 'data-c', 'data-pk', 'data-f', 'data-round', 'data-act', 'data-i', 'data-k', 'data-v', 'data-course', 'href', 'id'];
let hold = 0;
function keyed(box) {
  const seen = new Map(), out = new Map();
  for (const el of collect(box)) {
    const r = el.getBoundingClientRect(); if (!r.width && !r.height) continue;
    let id = ''; for (const a of KEYS) if (el.hasAttribute(a)) { id = a + el.getAttribute(a); break; }
    const p = el.parentElement.closest('[data-deck],[data-hw]'), k = (p ? p.dataset.deck || p.dataset.hw : '') + '/' + el.tagName + '.' + (el.classList[0] || '') + '#' + id, n = (seen.get(k) || 0) + 1; seen.set(k, n); out.set(k + n, { el, r, pc: el.parentElement.className });
  }
  return out;
}
// Vor dem Neuzeichnen aufrufen, die Rückgabe danach. Gemessen wird erst, wenn auch die Scrollstelle wieder stimmt.
export function glide(box) {
  if (!can || !box) return () => { }; const old = keyed(box), chev = $$('.unit.open,.vdeck.open', box).map(u => u.dataset.deck); let held = true; hold++;
  const free = () => { if (held) { held = false; hold--; } }; setTimeout(free, 400);   // auch wenn beim Neuzeichnen etwas schiefgeht, bleibt die Beobachtung nicht stumm
  return () => queueMicrotask(() => {
    free(); if (!box.isConnected) return; const vh = innerHeight, fresh = [], still = new Set();
    for (const [k, { el, r }] of keyed(box)) {
      const o = old.get(k); if (o) still.add(o); const dx = o ? o.r.left - r.left : 0, dy = o ? o.r.top - r.top : 0;
      if (!o) { fresh.push(el); continue; }
      if (Math.abs(dx) + Math.abs(dy) < 1.5 || (r.top > vh && o.r.top > vh) || (r.bottom < 0 && o.r.bottom < 0)) continue;
      const far = Math.abs(dy) > vh * .9 ? vh * .9 * Math.sign(dy) : dy;
      play(el, [{ translate: `${dx}px ${far}px` }, { translate: '0 0' }], { duration: mono() ? 300 : 420, easing: mono() ? SOFT : 'cubic-bezier(.25,1.12,.4,1)' });
    }
    wave(fresh, { quick: true });
    // Was weggefallen ist, verabschiedet sich an seiner alten Stelle. Kommt dort schon Neues oder ändert sich fast alles, wäre das nur Unruhe.
    const gone = [...old.values()].filter(o => !o.el.isConnected && o.r.bottom > 0 && o.r.top < vh && !still.has(o)); if (!fresh.length && gone.length < 9) gone.forEach(farewell);
    // Klapp-Pfeil dreht sich in seine neue Lage
    $$('.unit,.vdeck', box).forEach(u => { const on = u.classList.contains('open'); if (on !== chev.includes(u.dataset.deck)) play($('.chev', u), [{ rotate: on ? '-180deg' : '180deg' }, { rotate: '0deg' }], { duration: 420, easing: SPRING }); });
    $$('.meter>i,.mini-meter>i', box).slice(0, 40).forEach(b => { const k = spot(b), o = memo.get(k), n = b.style.width; memo.set(k, n); if (o && n && o !== n) play(b, [{ width: o }, { width: n }], { duration: 700, easing: SOFT }); });
  });
}
function farewell({ el, r, pc }) {
  const g = document.createElement('div'); g.className = `${pc} bye`; g.setAttribute('aria-hidden', 'true'); g.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
  [el, ...$$('[id]', el)].forEach(n => n.removeAttribute('id')); el.style.margin = '0'; g.appendChild(el); document.body.appendChild(g);
  const a = play(g, [{ opacity: 1 }, { opacity: 0, scale: mono() ? '1' : '.9' }], { duration: mono() ? 160 : 240, easing: 'ease-in', fill: 'forwards' }); if (a) a.onfinish = a.oncancel = () => g.remove(); else g.remove();
}
// Buchstabensalat: der Buchstabe fliegt von seiner Taste in die Lücke
export function fly(from, to) {
  if (!can) return; const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), cs = getComputedStyle(to), f = document.createElement('span'); if (!a.width || !b.width) return;
  f.className = 'fly'; f.setAttribute('aria-hidden', 'true'); f.textContent = to.textContent; f.style.cssText = `left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px;line-height:${b.height}px;color:${cs.color};font-family:${cs.fontFamily};font-size:${cs.fontSize};font-weight:${cs.fontWeight}`; document.body.appendChild(f);
  const dx = a.left + a.width / 2 - b.left - b.width / 2, dy = a.top + a.height / 2 - b.top - b.height / 2, o = { duration: 260, easing: mono() ? SOFT : 'cubic-bezier(.3,1.1,.4,1)' };
  play(to, [{ color: 'transparent' }, { offset: .92, color: 'transparent' }], { duration: 260 });
  const m = play(f, [{ translate: `${dx}px ${dy}px`, rotate: '0deg' }, ...(mono() ? [] : [{ offset: .5, rotate: `${clamp(-dx / 12, -14, 14)}deg`, scale: '1.15' }]), { translate: '0 0', rotate: '0deg' }], o); if (m) m.onfinish = m.oncancel = () => { f.remove(); mono() || hopEl(to, 3); }; else f.remove();
}
// Satz bauen: das Wort fliegt von unten in den Satz und wieder zurück
export function flyTiles(box, redraw) {
  const at = () => new Map($$('.tile', box).map(t => [(t.classList.contains('in') ? 'i' : 'p') + t.dataset.k, { t, r: t.getBoundingClientRect(), used: t.classList.contains('used') }]));
  const old = can ? at() : null; redraw(); if (!old) return;
  at().forEach(({ t, r, used }, k) => {
    const me = old.get(k), other = old.get((k[0] === 'i' ? 'p' : 'i') + k.slice(1)), from = k[0] === 'i' ? me || other : me && me.used && !used ? other : null; if (!from) return;
    const dx = from.r.left - r.left, dy = from.r.top - r.top; if (Math.abs(dx) + Math.abs(dy) < 1.5) return; const far = !me || k[0] === 'p';
    play(t, [{ translate: `${dx}px ${dy}px`, zIndex: 3 }, ...(far && !mono() ? [{ offset: .55, rotate: `${clamp(-dx / 14, -9, 9)}deg` }] : []), { translate: '0 0', zIndex: 3 }], { duration: far ? 300 : 220, easing: mono() ? SOFT : 'cubic-bezier(.3,1.18,.4,1)' });
  });
}

/* ---------- Drücken: neigt sich zum Finger, federt beim Loslassen nach ---------- */
const ACT = 'button,a[href],summary,[role=button],label.checkl,label.dropzone,.vrow,.pill,.stat';
// Knöpfe mit Körper neigen sich, flache Zeilen und Links geben nur nach
const BODY = '.btn,.chip,.node,.opt,.say,.mic,.tick,.game,.tile,.key,.m-tile,.m-card,.plan a,.quick a,.round,.gtopic,.main-go,.unit-head,.onb-sub,.onb-goal,.onb-look,.pick-in,.pick-star,.x-go,.x-tick,.x-banner,.avatar,.count,.ohm-k,.stat,.dropzone';
const press = (rx, ry, sx = 1, sy = 1) => `perspective(560px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
let down = null;
const movable = el => adds || getComputedStyle(el).transform === 'none';
function sink(el, x, y) {
  const r = el.getBoundingClientRect(); down = { el, r, rx: 0, ry: 0, a: null }; if (!can || !movable(el)) return;
  if (getComputedStyle(el).display === 'inline') { play(el, [{ opacity: .45 }], { duration: 420, easing: SOFT }); return; }   // Links mitten im Text lassen sich nicht verformen
  const nx = clamp((x - r.left) / r.width * 2 - 1, -1, 1), ny = clamp((y - r.top) / r.height * 2 - 1, -1, 1), deg = (px, half) => Math.atan(px / half) * 180 / Math.PI;
  // Der Rand, auf den man drückt, geht immer gleich tief hinein, egal wie groß der Knopf ist
  if (el.matches(BODY) && !mono()) { down.ry = nx * Math.min(11, deg(7, r.width / 2)); down.rx = -ny * Math.min(12, deg(5, r.height / 2)); down.s = 1; }
  else down.s = 1 - Math.min(.05, 5 / r.width);
  down.a = play(el, [{ transform: press(0, 0) }, { transform: press(down.rx, down.ry, down.s, down.s) }], { duration: 90, easing: 'ease-out', fill: 'forwards', composite: adds ? 'add' : 'replace' });
}
function jelly(el, rx = 0, ry = 0, s = 1) {
  if (!can || !movable(el)) return; const w = el.offsetWidth || 60, h = el.offsetHeight || 40, soft = mono() || !el.matches(BODY), k = soft ? .35 : 1, ax = Math.min(.05, 6 / w) * k, ay = Math.min(.09, 4 / h) * k;
  play(el, [{ transform: press(rx, ry, s, s) }, { transform: press(-rx * .45, -ry * .45, 1 + ax, 1 - ay), offset: .28 }, { transform: press(rx * .2, ry * .2, 1 - ax * .55, 1 + ay * .6), offset: .54 }, { transform: press(0, 0, 1 + ax * .2, 1 - ay * .22), offset: .78 }, { transform: press(0, 0) }], { duration: soft ? 340 : 620, easing: 'ease-in-out', composite: adds ? 'add' : 'replace' });
}
function release(ok) {
  const d = down; if (!d) return; down = null; if (!d.a) return; d.a.cancel();
  if (ok) jelly(d.el, d.rx, d.ry, d.s); else play(d.el, [{ transform: press(d.rx, d.ry, d.s, d.s) }, { transform: press(0, 0) }], { duration: 200, easing: 'ease-out', composite: adds ? 'add' : 'replace' });
}

/* ---------- Licht: folgt der Maus über Karten, Zeilen und Knöpfe und breitet sich beim Drücken aus ---------- */
const LIT = '.card,.plan a,.quick a,.round,.hw-row,.game,.gtopic,.vdeck,.vrow,.opt,.tile,.key,.m-tile,.chip,.btn,.main-go,.say,.mic,.onb-sub,.onb-goal,.onb-look,.onb-how li,.onb-tips li,.pick-in,.pick-star,.x-sheet,.x-banner,.x-box,.search,.write,.field,.stat,.b-card,.fc-face,.m-back,.say-b,.rule-card,.t-cell,.side-foot,.icon-btn,.switch,.dropzone,.plan-box,.msg.me,.msg.ai,.hint,.end-row,.tl-row,.avatar,.g-scroll,.call-mic,.pill,.x-ex li,.t-ends span,.x-ends span,.count,.tabs a[data-tab]';
const lights = new Map(); let lRaf = 0, lT = 0;
const hostsAt = t => { const a = t && t.closest ? t.closest(LIT) : null, b = a && a.parentElement.closest(LIT); return [a, b].filter(Boolean); };
function light(hosts, x, y, boom) {
  lights.forEach((l, el) => { if (!hosts.includes(el)) l.ta = 0; });
  hosts.forEach((el, i) => {
    let l = lights.get(el); if (!l) { l = { a: 0, x, y, r: 1, fresh: true }; lights.set(el, l); el.classList.add('lit'); }
    l.tx = x; l.ty = y; if (l.a < .05) { l.x = x; l.y = y; } l.ta = 1; if (boom && !i) { l.r = .15; l.a = 1.7; l.x = x; l.y = y; l.off = boom === 'touch' ? performance.now() + 260 : 0; }
  });
  if (!lRaf) { lT = performance.now(); lRaf = requestAnimationFrame(shine); }
}
function shine(now) {
  const dt = Math.min(50, now - lT) / 16.7, e = k => 1 - Math.pow(1 - k, dt); lT = now;
  lights.forEach((l, el) => {
    if (l.off && now > l.off) { l.ta = 0; l.off = 0; }
    l.x += (l.tx - l.x) * e(.3); l.y += (l.ty - l.y) * e(.3); l.a += (l.ta - l.a) * e(l.ta ? .16 : .1); l.r += (1 - l.r) * e(.14);
    if (!el.isConnected || (l.ta === 0 && l.a < .015)) { lights.delete(el); el.classList.remove('lit'); ['--la', '--mx', '--my', '--lr', '--px', '--py'].forEach(p => el.style.removeProperty(p)); return; }
    const r = el.getBoundingClientRect(), s = el.style; s.setProperty('--la', l.a.toFixed(3)); s.setProperty('--mx', (l.x - r.left).toFixed(1) + 'px'); s.setProperty('--my', (l.y - r.top).toFixed(1) + 'px'); s.setProperty('--lr', l.r.toFixed(3));
    const k = Math.min(l.a, 1); s.setProperty('--px', (clamp((l.x - r.left) / r.width * 2 - 1, -1, 1) * k).toFixed(3)); s.setProperty('--py', (clamp((l.y - r.top) / r.height * 2 - 1, -1, 1) * k).toFixed(3));
  });
  // Ruht der Zeiger, ruht auch die Schleife
  let still = true; lights.forEach(l => { if (l.off || Math.abs(l.tx - l.x) + Math.abs(l.ty - l.y) > .4 || Math.abs(l.ta - l.a) > .01 || Math.abs(1 - l.r) > .01) still = false; });
  lRaf = still ? 0 : requestAnimationFrame(shine);
}

/* ---------- Gleitende Markierung: die Farbe zieht wie ein Gummiband zur neuen Auswahl ---------- */
function slideMark(n, from) {
  const r = n.getBoundingClientRect(), dx = from.left - r.left, dy = from.top - r.top; if (!can || !r.width || Math.abs(dx) + Math.abs(dy) < 2) return;
  const w = from.width / r.width, h = from.height / r.height, span = (Math.abs(dx) + (dx > 0 ? from.width : r.width)) / r.width, flat = Math.abs(dy) < 4;
  n.classList.add('mk');
  const a = play(n, [{ transform: `translate(${dx}px,${dy}px) scale(${w},${h})` }, ...(flat ? [{ offset: .42, transform: `translate(${Math.min(dx, 0) * .82}px,0) scale(${1 + (span - 1) * .82},.86)` }] : []), { transform: 'none' }], { duration: mono() ? 300 : 440, easing: flat ? 'ease-in-out' : SPRING, pseudoElement: '::before' });
  const end = () => n.classList.remove('mk'); if (!a) return end(); a.onfinish = a.oncancel = end;
}
const ONE = '.on,[aria-checked=true]';
function watchChoice(c) {
  const box = c.closest('.chips,.switch'); if (!box) return; const on = $$(ONE, box), old = on.length === 1 ? on[0] : null, r0 = old && old.getBoundingClientRect(), sel = box.id ? '#' + box.id : box.matches('.courses') ? '.chips.courses' : '';
  requestAnimationFrame(() => {
    const b = box.isConnected ? box : sel && $(sel); if (!b) return; const n = $$(ONE, b);
    if (old && n.length === 1 && (n[0] !== old || b !== box) && n[0].textContent !== old.textContent) slideMark(n[0], r0);
  });
}

/* ---------- Kleckse, Ringe, Hinweis-Blase ---------- */
const COLS = () => mono() ? ['var(--ink)', 'var(--ink3)', 'var(--line2)'] : ['var(--acc)', 'var(--sun)', 'var(--teal)', 'var(--leaf)'];
export function splat(x, y, n = 9, far = 62) {
  if (!can) return; const cs = COLS(); if (mono()) { n = Math.ceil(n * .6); far *= .75; }
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i'), a = (i + Math.random() * .7) / n * Math.PI * 2, l = far * (.55 + Math.random() * .6), s = 5 + Math.random() * 8; d.className = 'dab'; d.style.cssText = `left:${x - s / 2}px;top:${y - s / 2}px;width:${s}px;height:${s}px;background:${cs[i % cs.length]}`; document.body.appendChild(d);
    const an = play(d, [{ translate: '0 0', scale: '.3', opacity: 1 }, { translate: `${Math.cos(a) * l}px ${Math.sin(a) * l}px`, scale: '1', opacity: 1, offset: .5, easing: 'ease-in' }, { translate: `${Math.cos(a) * l * 1.1}px ${Math.sin(a) * l + 26}px`, scale: '.2', opacity: 0 }], { duration: 560 + Math.random() * 180, easing: 'cubic-bezier(.1,.8,.3,1)' });
    if (an) an.onfinish = () => d.remove(); else d.remove();
  }
}
const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
function ring(x, y) {
  const d = document.createElement('i'); d.className = 'ring'; d.style.left = x + 'px'; d.style.top = y + 'px'; document.body.appendChild(d);
  const a = play(d, [{ scale: '.15', opacity: .8 }, { scale: '1', opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.1,.7,.3,1)' }); if (a) a.onfinish = () => d.remove(); else d.remove();
}
// Knöpfe, auf denen nur ein Symbol steht, sagen beim Verweilen, was sie tun
let tip = null, tipT = 0;
const TIP = '.icon-btn[aria-label],.say[aria-label],.tick[aria-label],.x-tick[aria-label],.pick-star[aria-label],.avatar[aria-label],.pill[data-tip],.call-mic[aria-label],.node[aria-label]';
function hideTip() { clearTimeout(tipT); if (tip) { const t = tip; tip = null; const a = play(t, [{ opacity: 1 }, { opacity: 0, scale: '.8' }], { duration: 120, fill: 'forwards' }); if (a) a.onfinish = () => t.remove(); else t.remove(); } }
function showTip(el) {
  hideTip(); tipT = setTimeout(() => {
    if (!el.isConnected || !el.matches(':hover')) return; const t = document.createElement('div'); t.className = 'tip'; t.setAttribute('aria-hidden', 'true'); t.textContent = el.dataset.tip || el.getAttribute('aria-label'); document.body.appendChild(t);
    const r = el.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight, up = r.top - h - 12 > 4, x = clamp(r.left + r.width / 2 - w / 2, 8, innerWidth - w - 8), y = up ? r.top - h - 10 : r.bottom + 12; t.style.left = x + 'px'; t.style.top = y + 'px';
    const o = `${clamp(r.left + r.width / 2 - x, 8, w - 8)}px ${up ? '100%' : '0%'}`; t.style.setProperty('--tx', o.split(' ')[0]); t.classList.toggle('below', !up); tip = t; play(t, [{ opacity: 0, scale: '.5', transformOrigin: o }, { transformOrigin: o }], { duration: 300, easing: SPRING });
  }, 480);
}

/* ---------- Hell, Dunkel und Stil: die neue Ansicht wächst als Kreis aus dem Knopf ---------- */
let last = { x: innerWidth / 2, y: innerHeight / 2, t: 0 };
export function unveil(change) {
  if (!can || !document.startViewTransition || document.hidden) { change(); return; }
  const { x, y } = last, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)); hold++;
  const t = document.startViewTransition(() => { change(); });
  t.updateCallbackDone.catch(() => { }).then(() => { hold = Math.max(0, hold - 1); });
  t.ready.then(() => root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { duration: 620, easing: 'cubic-bezier(.45,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => { });
  t.finished.catch(() => { });
}

/* ---------- Auf Zustände reagieren: richtig, falsch, gewählt, abgehakt, freigeschaltet ---------- */
const HOP = '#hXp,#hStreak,#gs,#gxp,#lx,#gn';
const values = new WeakMap();
function became(el, old, now) {
  const got = c => now.contains(c) && !old.includes(c);
  if (got('good') && el.matches('.opt,.m-tile,.m-card,.g-row')) {
    hopEl(el);   // Farbtropfen gibt es nur, wenn man selbst richtig lag, nicht wenn die Lösung gezeigt wird
    if (!el.matches('.g-row')) requestAnimationFrame(() => el.isConnected && !el.parentElement.querySelector('.wrong') && splat(...mid(el)));
  }
  if (got('wrong') && !now.contains('shake')) shake(el);
  if (got('sel') || (got('on') && el.matches('.chip,.onb-sub,.onb-goal,.onb-look,.ohm-k'))) { const s = $('svg.i', el); s && draw(s, 360, 60); hopEl(el, .6); }
  if (got('done') && el.matches('.hw-row')) { draw($('.tick svg', el), 360); }
  if (el.matches('.hw-row') && old.includes('done') && !now.contains('done')) shake($('.tick', el));
  if (got('done') && el.matches('.s-word')) $$('.s-slots i', el).forEach((s, i) => play(s, [{ offset: .4, translate: '0 -9px' }], { duration: 420, delay: i * 45, easing: 'ease-in-out' }));
  if (got('ok') && el.matches('.feedback')) splat(innerWidth / 2, el.getBoundingClientRect().top < innerHeight ? innerHeight - 160 : innerHeight - 40, 12, 110);
}
const hopEl = (el, k = 1) => play(el, [{ offset: .3, scale: `${1 + Math.min(.06, 9 / (el.offsetWidth || 90)) * k}` }, { offset: .65, scale: `${1 - Math.min(.02, 3 / (el.offsetWidth || 90)) * k}` }], { duration: 420, easing: 'ease-in-out' });
function hopNumber(el) {
  const v = el.textContent, o = values.get(el); values.set(el, v); if (o === undefined || o === v || counting.has(el) || el.classList.contains('pop')) return;
  bump(el); const p = el.closest('.pill,.l-xp'), s = p && $('svg.i', p); s && playIcon(s);
}
function changed(ms) {
  const fresh = new Set(), quiet = hold > 0;
  for (const m of ms) {
    if (m.type === 'attributes') {
      const el = m.target;
      if (m.attributeName === 'class') { const o = (m.oldValue || '').split(/\s+/); if (el.classList && !quiet) became(el, o, el.classList); }
      else if (m.attributeName === 'disabled') { if (m.oldValue !== null && !el.disabled && el.matches('.btn')) hopEl(el, 1.4); }
      else if (m.attributeName === 'hidden') { if (m.oldValue !== null && !el.hidden) enter(el, 0, true); }
      continue;
    }
    const t = m.type === 'characterData' ? m.target.parentElement : m.target; if (!t || !t.closest) continue; const h = t.closest(HOP); if (h) { hopNumber(h); continue; }
    if (quiet || m.type !== 'childList' || t.closest(SILENT)) continue;
    // Ein Knopf bekommt ein anderes Symbol (Pause, Weiter): es dreht sich herein
    if (t.matches('button') && can) for (const n of m.addedNodes) if (n.nodeType === 1 && n.matches('svg.i') && !mono()) play(n, [{ opacity: 0, scale: '.3', rotate: '-90deg' }], { duration: 380, easing: SPRING });
    for (const n of m.addedNodes) if (n.nodeType === 1 && n.isConnected && (t === document.body ? n.matches('.onb') : t.closest('.onb') || isGroup(t))) fresh.add(n);
  }
  if (!fresh.size || !can) return;
  const tops = [...fresh].filter(n => { for (let p = n.parentElement; p; p = p.parentElement) if (fresh.has(p)) return false; return true; }), onb = [], sheet = [], page = [];
  tops.forEach(n => n.closest('.onb') ? onb.push(n) : n.closest('#sheetBody') ? sheet.push(...collect(n)) : page.push(...collect(n)));
  // Neue Seite: Wartendes der alten vergessen
  if (tops.some(n => n.parentElement && n.parentElement.id === 'view')) { io && io.disconnect(); io = null; hideTip(); }
  if (onb.length) onb.forEach(n => { wave($$('.onb-subs>*,.onb-goals>*,.onb-looks>*,.onb-how>*,.onb-tips>*', n), { base: 150, all: true }); $$('.swash', n).forEach(s => mono() || paint(s, 420)); });
  if (sheet.length) wave(sheet, { base: 80, all: true, quick: true });
  if (page.length) { const busyPage = document.body.classList.contains('focus'), own = page.filter(el => !fx.again || !el.closest('.courses')); wave(own, { quick: busyPage, base: page[0].closest('.feedback') ? 60 : 0 }); }
}

export function initMotion() {
  fx.move = { glide, fly, flyTiles, unveil, splat, draw, toast: toastIn, pull };
  // Pillen oben: der Browser-Hinweis weicht der eigenen Blase
  $$('.pill[title]').forEach(p => { p.dataset.tip = p.title; p.removeAttribute('title'); });
  $$(HOP).forEach(el => values.set(el, el.textContent));
  const mo = new MutationObserver(changed); mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeOldValue: true, attributeFilter: ['class', 'disabled', 'hidden'] });

  document.addEventListener('pointerdown', e => {
    last = { x: e.clientX, y: e.clientY, t: performance.now() }; hideTip(); if (e.button || !e.isPrimary) return; const el = e.target.closest(ACT);
    light(hostsAt(e.target), e.clientX, e.clientY, e.pointerType === 'mouse' ? 'mouse' : 'touch');
    if (!el) { if (can && !e.target.closest('input,textarea,select,.fcard,.b-card,.stage,.rain,.sheet-back,.card,.toast')) ring(e.clientX, e.clientY); return; }
    if (el.disabled) return; sink(el, e.clientX, e.clientY); if (e.pointerType !== 'mouse') icons(el);
  }, { passive: true, capture: true });
  addEventListener('pointerup', e => { const d = down; if (d) { d.up = { x: e.clientX, y: e.clientY }; missed = d; } release(!!d && within(d.r, e.clientX, e.clientY, 14)); }, { passive: true, capture: true });
  addEventListener('pointercancel', () => release(false), { passive: true, capture: true });

  // Wer genau auf die Kante drückt, während der Knopf einsinkt, lässt daneben los. Der Druck zählt trotzdem.
  let missed = null;
  document.addEventListener('click', e => {
    const d = missed; missed = null; const c = e.target.closest && e.target.closest('.chip,.switch button'); if (c) watchChoice(c);
    if (d && e.detail && d.el.isConnected && !d.el.contains(e.target) && e.target.contains(d.el) && within(d.r, d.up.x, d.up.y, 0)) { e.stopPropagation(); e.preventDefault(); d.el.click(); return; }
    if (!e.detail) { const el = e.target.closest && e.target.closest(ACT); if (el && !el.disabled) { jelly(el); icons(el); } }   // Tastatur
    const tab = e.target.closest && e.target.closest('.tabs a[data-tab],.brand'); if (tab) tabHop(tab);
  }, true);

  let over = null;
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return; const el = e.target.closest(ACT + ',h1 .swash,.stat,.brand'); if (el === over) return; over = el; hideTip(); if (!el) return;
    if (el.matches('.swash')) { if (!mono() && can) paint(el); return; }
    icons(el); if (el.matches(TIP)) showTip(el);
  }, { passive: true });
  document.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') light(hostsAt(e.target), e.clientX, e.clientY); }, { passive: true });
  root.addEventListener('pointerleave', () => { light([], 0, 0); over = null; hideTip(); });
  addEventListener('scroll', () => { hideTip(); const t = performance.now(), dt = t - lastT; speed = dt > 0 && dt < 120 ? Math.abs(scrollY - lastY) / dt : 0; lastY = scrollY; lastT = t; }, { passive: true });
  document.addEventListener('focusin', e => { const s = e.target.closest('.search'); if (s) playIcon($('svg.i', s)); });
  // Aufklappbares (Spickzettel, Einstellungen): der Inhalt rieselt nach
  document.addEventListener('toggle', e => { if (e.target.matches && e.target.matches('details') && e.target.open) wave([...e.target.children].slice(1).flatMap(c => c.matches('.x-sheet-in') ? [...c.children] : [c]), { quick: true }); }, true);
  document.addEventListener('change', e => { const c = e.target.closest('.checkl'); if (c && e.target.checked) splat(...mid(c), 6, 30); });
}
const within = (r, x, y, pad) => x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
function tabHop(tab) {
  const s = $('svg.i', tab), blob = $('.tabs .blob'), wide = innerWidth >= 900; if (s) { play(s, [{ offset: .3, translate: '0 -6px' }, { offset: .6, translate: '0 1px' }], { duration: 420, easing: 'ease-in-out' }); }
  if (blob && !mono()) play(blob, [{ offset: .35, scale: wide ? '.97 1.22' : '1.7 .8' }, { offset: .7, scale: wide ? '1.01 .95' : '.9 1.15' }], { duration: 460, easing: 'ease-in-out' });
  const dot = $('.brand-dot', tab); if (dot) play(dot, [{ rotate: '0deg', scale: '1' }, { offset: .5, scale: '1.35' }, { rotate: '360deg', scale: '1' }], { duration: 700, easing: SPRING });
}
// Meldung: schwingt mit einem passenden Zeichen herein
function toastIn(t, msg) {
  const n = /entfernt|beendet|zurückgenommen|weg\b/i.test(msg) ? 'x' : /gespeichert|gesetzt|angelegt|wieder da|^okay|^plan:|übernommen|neu gestartet|du siehst jetzt/i.test(msg) ? 'check' : 'bulb';
  t.insertAdjacentHTML('afterbegin', `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`); const s = t.firstElementChild; if (!can) return;
  draw(s, 460, 140); if (n === 'bulb') setTimeout(() => s.isConnected && playIcon(s), 320);
  play(t, mono() ? [{ scale: '.98' }] : [{ scale: '.8', rotate: '-3deg' }, { offset: .5, scale: '1.03', rotate: '1deg' }], { duration: 460, easing: SPRING });
}
// Fenster wegziehen: der Griff wird länger, je weiter man zieht
function pull(sh, dy) { const g = $('.grab', sh); if (g) g.style.scale = dy ? `${1 + Math.min(dy, 160) / 200} 1` : ''; }
