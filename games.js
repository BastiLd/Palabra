// Sechs kurze Spiele mit den eigenen Wörtern. Gespielt wird mit allem, was schon gelernt ist, und mit der Einheit, die gerade dran ist.
import { S, course, decks, deckKind, cardsOf, isNew, nextLesson, addXp, markDone, betterScore, touch, flush } from './store.js';
import { $, $$, esc, ic, shuffle, fx, mood, sfx, buzz, confetti, shake, bump, splash, reduced } from './ui.js';
import { say, stopSay, whenQuiet, canSay } from './caps.js';
import { solution, speakable } from './lesson.js';
import { blot, blobPath, dripPath } from './tex.js';

export const GAMES = [
  { id: 'match', name: 'Paare-Sprint', sub: 'Finde alle Paare gegen die Uhr.', icon: 'pairs', col: ['#ff5fa2', '#d93d80'], unit: 'Sekunden', lower: true },
  { id: 'regen', name: 'Tintenregen', sub: 'Fang die Wörter, bevor sie unten ankommen.', icon: 'drop', col: ['#3cc3e0', '#1590ad'], unit: 'Punkte' },
  { id: 'blitz', name: 'Blitz', sub: 'Stimmt das? Wisch so schnell du kannst.', icon: 'bolt', col: ['#ffc233', '#e09a00'], unit: 'Punkte' },
  { id: 'memory', name: 'Memory', sub: 'Merk dir, wo Wort und Bedeutung liegen.', icon: 'grid', col: ['#a48bff', '#6a49d8'], unit: 'Züge', lower: true },
  { id: 'salat', name: 'Buchstabensalat', sub: 'Bring die Buchstaben in die richtige Reihenfolge.', icon: 'abc', col: ['#3fcf9a', '#1c9a6b'], unit: 'Punkte' },
  { id: 'hoeren', name: 'Hör-Treffer', sub: 'Hör zu und tippe, was du verstanden hast.', icon: 'speaker', col: ['#ff8a6b', '#dd5636'], unit: 'Punkte' }
];
const T = c => c.qa ? c.f : solution(c.f);
// Abfragerichtung wie in den Lektionen: Standard zeigt Deutsch und fragt die Fremdsprache ab
const Q = c => !c.qa && S.prefs.dir !== 'fl' ? c.b : T(c), A = c => !c.qa && S.prefs.dir !== 'fl' ? T(c) : c.b;
// Karten fürs Spielen: kurze Begriffe, keine ganzen Sätze
function pool(min, maxLen = 26) {
  const cid = S.prefs.course, ds = decks(cid), by = Object.fromEntries(ds.map(d => [d.id, d]));
  const cs = cardsOf(cid).filter(c => !by[c.deck].sent && !by[c.deck].ask).map(c => ({ ...c, qa: deckKind(by[c.deck]) === 'qa' })).filter(c => T(c).length <= maxLen && c.b.length <= maxLen + 6);
  let known = cs.filter(c => !isNew(c));
  if (known.length < min) { const nx = nextLesson(cid), dk = nx && cs.some(c => c.deck === nx.deck.id) ? nx.deck.id : (cs[0] && cs[0].deck); known = [...known, ...cs.filter(c => c.deck === dk && isNew(c))]; }
  if (known.length < min) known = cs;
  const seen = new Set(), out = []; for (const c of shuffle(known)) { if (seen.has(c.b) || seen.has(T(c))) continue; seen.add(c.b); seen.add(T(c)); out.push(c); }
  return out;
}
const fmtScore = (g, s) => g.id === 'match' ? s.toFixed(1).replace('.', ',') + ' s' : g.lower ? `${s} Züge` : `${s} Punkte`;

export function vGames(v, ctx, name) {
  const g = GAMES.find(x => x.id === name);
  if (!g) return hub(v);
  const need = { match: 6, regen: 8, blitz: 8, memory: 6, salat: 6, hoeren: 6 }[g.id], cs = pool(need, g.id === 'memory' || g.id === 'match' || g.id === 'regen' ? 22 : 26);
  if (cs.length < Math.min(need, 4)) { v.innerHTML = `<div class="end"><h1>Noch zu wenig Wörter</h1><p class="lead">Für dieses Spiel brauche ich ein paar kurze Wörter aus diesem Kurs. Lern eine Lektion oder lade ein Blatt hoch.</p><a class="btn big" href="#spiele">Zurück zu den Spielen</a></div>`; return; }
  document.body.classList.add('focus');
  v.innerHTML = `<div class="game-wrap" data-game="${g.id}" style="--u:${g.col[0]};--u-d:${g.col[1]}"><div class="g-top"><a class="icon-btn" href="#spiele" aria-label="Spiel beenden">${ic('x')}</a><h2>${g.name}</h2><div class="g-hud" id="hud"></div></div><div class="g-body" id="gb"></div></div>`;
  let dead = false; const timers = new Set(), offs = [];
  const api = {
    box: $('#gb', v), hud: $('#hud', v), cards: cs, alive: () => !dead,
    every: (fn, ms) => { const t = setInterval(() => { if (!dead) fn(); }, ms); timers.add(t); return t; },
    later: (fn, ms) => { const t = setTimeout(() => { if (!dead) fn(); }, ms); timers.add(t); return t; },
    // Weiter, sobald mindestens ms vergangen sind und das letzte Wort fertig gesprochen ist
    quiet: (fn, ms) => api.later(() => whenQuiet(5000).then(() => { if (!dead) fn(); }), ms),
    stop: t => { clearInterval(t); clearTimeout(t); timers.delete(t); },
    on: (type, fn) => { addEventListener(type, fn); offs.push(() => removeEventListener(type, fn)); },
    end: (score, line) => {
      if (dead) return; api.clear(); stopSay();
      const best = S.best[g.id], isBest = best == null || (g.lower ? score < best : score > best), xp = g.lower ? 8 : Math.max(4, Math.min(15, Math.round(score / (g.id === 'salat' || g.id === 'hoeren' ? 8 : 2))));
      S.best[g.id] = betterScore(g.id, best, score); addXp(xp); markDone('game'); ctx.updHeader(true);
      document.body.classList.remove('focus'); flush();
      v.innerHTML = `<div class="end"><div class="stage" data-mascot="duo"></div><h1>${isBest && best != null ? 'Neuer <span class="swash">Rekord!</span>' : 'Gut <span class="swash">gespielt!</span>'}</h1><p class="lead">${esc(line || '')}</p>
        <div class="stats"><div class="stat"><b class="dot-num">${g.id === 'match' ? score.toFixed(1).replace('.', ',') : score}</b><span class="k">${g.unit}</span></div>${best == null ? '' : `<div class="stat"><b class="dot-num">${g.id === 'match' ? S.best[g.id].toFixed(1).replace('.', ',') : S.best[g.id]}</b><span class="k">${g.lower ? 'Bestwert' : 'Rekord'}</span></div>`}<div class="stat"><b class="dot-num">+${xp}</b><span class="k">XP</span></div></div>
        <div class="end-btns"><button class="btn big" id="again">Nochmal</button><a class="btn big ghost" href="#spiele">Andere Spiele</a></div></div>`;
      fx.mascot.mount($('[data-mascot]', v)); mood('good'); setTimeout(() => { fx.mascot.react('happy'); if (isBest) confetti(140); sfx.win(); }, 300);
      $('#again', v).onclick = () => ctx.render();
    },
    clear: () => { timers.forEach(t => { clearInterval(t); clearTimeout(t); }); timers.clear(); offs.splice(0).forEach(f => f()); }
  };
  ctx.cleanup(() => { dead = true; api.clear(); stopSay(); document.body.classList.remove('focus'); });
  RUN[g.id](api, g);
}
function hub(v) {
  const c = course(), nx = nextLesson(c.id), n = pool(4).length;
  v.innerHTML = `<section class="page-head"><p class="kicker long">${n >= 4 ? `Gespielt wird mit ${nx ? '„' + esc(nx.deck.title) + '“ und allem, was du schon kannst' : 'allem, was du schon kannst'}` : 'Für diesen Kurs fehlen noch Wörter'}</p><h1>Spie<span class="swash">le</span></h1></section>
    ${c.id === 'es' ? `<a class="game gram-tile" href="#verben" style="--u:#43c6c0;--u-d:#21857f"><span class="g-art">${blot(97, { size: 92, color: '#43c6c0', edge: '#21857f', ink: 'currentColor' })}${ic('abc')}</span><span class="g-t"><b>Verben &amp; Grammatik</b><small>tengo, tienes … soy, estoy … mi, su … me gusta</small><em>Konjugieren, ausfüllen, üben</em></span></a>` : ''}
    <div class="games">${GAMES.map((g, i) => { const b = S.best[g.id]; return `<a class="game" href="#${g.id}" style="--u:${g.col[0]};--u-d:${g.col[1]}"><span class="g-art">${blot(31 + i * 7, { size: 92, color: g.col[0], edge: g.col[1], ink: 'currentColor' })}${ic(g.icon)}</span><span class="g-t"><b>${g.name}</b><small>${g.sub}</small><em>${b == null ? 'Noch kein Rekord' : (g.lower ? 'Bestwert ' : 'Rekord ') + fmtScore(g, b)}</em></span></a>`; }).join('')}</div>`;
}

const RUN = {
  /* Paare-Sprint */
  match(api) {
    const cs = api.cards.slice(0, 6), tiles = shuffle([...cs.map(c => ({ k: c.id, t: T(c), s: 'f', c })), ...cs.map(c => ({ k: c.id, t: c.b, s: 'b', c }))]);
    let t = 0, pick = null, left = cs.length, pen = 0; const lang = course().lang;
    api.hud.innerHTML = `<b class="dot-num" id="gt">0,0</b>`;
    api.box.innerHTML = `<p class="g-hint">Tippe ein Wort und dann seine Bedeutung.</p><div class="m-grid">${tiles.map((x, i) => `<button class="mem m-tile ${x.s}" data-i="${i}"><span>${esc(x.t)}</span></button>`).join('')}</div>`;
    const t0 = performance.now(), clock = api.every(() => { t = (performance.now() - t0) / 1000 + pen; $('#gt').textContent = t.toFixed(1).replace('.', ','); }, 100);
    api.box.addEventListener('click', e => {
      const b = e.target.closest('.m-tile'); if (!b || b.classList.contains('gone')) return; const x = tiles[+b.dataset.i];
      if (!pick) { pick = b; b.classList.add('sel'); return; }
      if (pick === b) { b.classList.remove('sel'); pick = null; return; }
      const y = tiles[+pick.dataset.i];
      if (x.k === y.k && x.s !== y.s) {
        [b, pick].forEach(el => { el.classList.remove('sel'); el.classList.add('good'); setTimeout(() => el.classList.add('gone'), 240); }); sfx.ok(); buzz(12); left--;
        const r = b.getBoundingClientRect(); splash(r.left + r.width / 2, r.top + r.height / 2, true);
        if (!left) { api.stop(clock); t = (performance.now() - t0) / 1000 + pen; $('#gt').textContent = t.toFixed(1).replace('.', ','); }
        if (x.c && !x.c.qa && canSay()) say(speakable(x.c.f), { lang, rate: S.prefs.rate, delay: S.prefs.sound ? 260 : 0, soft: true });
        if (!left) api.quiet(() => api.end(Math.round(t * 10) / 10, pen ? `Mit ${pen / 2} ${pen === 2 ? 'Fehlgriff' : 'Fehlgriffen'}. Jeder kostet zwei Sekunden.` : 'Ohne einen einzigen Fehlgriff!'), 450);
      } else { [b, pick].forEach(el => { el.classList.remove('sel'); shake(el); }); sfx.bad(); pen += 2; bump($('#gt')); }
      pick = null;
    });
  },
  /* Tintenregen */
  regen(api, g) {
    const cs = api.cards; let score = 0, left = 60, cur = null, y = 0, speed = 46, raf = 0, last = 0, k = 0, order = shuffle(cs);
    api.hud.innerHTML = `<span class="g-time"><b class="dot-num" id="gl">60</b>s</span><b class="dot-num" id="gs">0</b>`;
    api.box.innerHTML = `<div class="rain" id="rain"><div class="drop" id="drop"><svg viewBox="0 0 120 150" aria-hidden="true"><path d="M60 6C60 6 14 66 14 98a46 46 0 0 0 92 0C106 66 60 6 60 6z" fill="${g.col[1]}"/><path d="M60 14C60 14 20 68 20 97a40 40 0 0 0 80 0C100 68 60 14 60 14z" fill="${g.col[0]}"/><path d="${blobPath(4, 44, 84, 12, .2, 7)}" fill="#fff" opacity=".28"/></svg><span id="dw"></span></div><div class="puddle"></div></div><div class="opts three" id="ro"></div>`;
    const rain = $('#rain'), drop = $('#drop'), ro = $('#ro');
    function next() {
      if (k >= order.length) { order = shuffle(cs); k = 0; }
      cur = order[k++]; y = -150; const L = Q(cur).length; drop.className = 'drop' + (L > 19 ? ' xl' : L > 12 ? ' long' : ''); $('#dw').textContent = Q(cur); drop.style.left = (14 + Math.random() * 46) + '%';
      const opts = shuffle([cur, ...shuffle(cs.filter(c => c.id !== cur.id)).slice(0, 2)]);
      ro.innerHTML = opts.map((o, i) => `<button class="opt" data-k="${esc(o.id)}"><kbd>${i + 1}</kbd><span>${esc(A(o))}</span></button>`).join('');
    }
    function tick(now) {
      if (!api.alive()) return; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
      if (cur) { y += speed * dt * (drop.classList.contains('fast') ? 3 : 1); const max = rain.clientHeight - 120; drop.style.transform = `translate(-50%,${y}px)`; if (y >= max) { cur = null; drop.classList.add('splat'); sfx.drop(); const r = drop.getBoundingClientRect(); splash(r.left + r.width / 2, r.bottom - 20, true); api.later(next, 420); } }
      raf = requestAnimationFrame(tick);
    }
    ro.addEventListener('click', e => {
      const o = e.target.closest('.opt'); if (!o || !cur || o.disabled) return;
      if (o.dataset.k === cur.id) { score++; $('#gs').textContent = score; bump($('#gs')); sfx.ok(); buzz(10); const r = drop.getBoundingClientRect(); splash(r.left + r.width / 2, r.top + r.height / 2, true); drop.classList.add('pop'); cur = null; speed = Math.min(150, speed + 5); api.later(next, 260); }
      else { o.disabled = true; o.classList.add('wrong'); shake(o); sfx.bad(); drop.classList.add('fast'); }
    });
    api.on('keydown', e => { if (/^[1-3]$/.test(e.key)) { const o = $$('.opt', ro)[+e.key - 1]; o && o.click(); } });
    api.every(() => { left--; $('#gl').textContent = left; if (left <= 0) { cancelAnimationFrame(raf); api.end(score, `${score} ${score === 1 ? 'Wort' : 'Wörter'} in einer Minute gefangen.`); } }, 1000);
    next(); raf = requestAnimationFrame(t => { last = t; tick(t); });
  },
  /* Blitz */
  blitz(api) {
    const cs = api.cards; let score = 0, combo = 0, left = 45, cur = null, truth = true, k = 0, order = shuffle(cs), lock = false;
    api.hud.innerHTML = `<span class="g-time"><b class="dot-num" id="gl">45</b>s</span><b class="dot-num" id="gs">0</b>`;
    api.box.innerHTML = `<p class="g-hint"><span class="touch-hint">Nach rechts wischen: stimmt. Nach links: stimmt nicht.</span><span class="kbd-hint">Pfeil rechts: stimmt. Pfeil links: stimmt nicht.</span></p><div class="b-stage"><div class="b-card" id="bc"><b id="bw"></b><i>heißt</i><span id="bm"></span><span class="stamp yes">Stimmt</span><span class="stamp no">Stimmt nicht</span></div></div><p class="combo" id="combo" aria-live="polite"></p><div class="deck-btns"><button class="btn red" data-a="no">${ic('x')}<span>Stimmt nicht</span></button><button class="btn green" data-a="yes">${ic('check')}<span>Stimmt</span></button></div>`;
    const bc = $('#bc');
    function next() {
      if (k >= order.length) { order = shuffle(cs); k = 0; }
      cur = order[k++]; truth = Math.random() < .5; const other = shuffle(cs.filter(c => c.id !== cur.id))[0];
      $('#bw').textContent = T(cur); $('#bm').textContent = truth || !other ? cur.b : other.b; if (!other) truth = true;
      bc.style.transition = 'none'; bc.style.transform = 'translateY(14px) scale(.94)'; bc.style.opacity = 0; bc.style.setProperty('--yes', 0); bc.style.setProperty('--no', 0);
      requestAnimationFrame(() => { bc.style.transition = ''; bc.style.transform = ''; bc.style.opacity = 1; lock = false; });
    }
    function answer(yes) {
      if (lock || !cur) return; lock = true; const ok = yes === truth;
      bc.style.transition = 'transform .28s cubic-bezier(.4,0,.2,1), opacity .28s'; bc.style.transform = `translateX(${yes ? 130 : -130}%) rotate(${yes ? 18 : -18}deg)`; bc.style.opacity = 0;
      if (ok) { combo++; score += combo >= 5 ? 2 : 1; sfx.ok(); buzz(8); } else { combo = 0; sfx.bad(); buzz([20, 30, 20]); shake($('.b-stage')); }
      $('#gs').textContent = score; if (ok) bump($('#gs')); $('#combo').textContent = combo >= 5 ? `${combo} in Folge. Jetzt zählt jede doppelt!` : combo >= 3 ? `${combo} in Folge` : '';
      api.later(next, 240);
    }
    let sx = 0, dx = 0, drag = false;
    bc.onpointerdown = e => { if (lock) return; drag = true; sx = e.clientX; dx = 0; try { bc.setPointerCapture(e.pointerId); } catch { } bc.style.transition = 'none'; };
    bc.onpointermove = e => { if (!drag) return; dx = e.clientX - sx; bc.style.transform = `translateX(${dx}px) rotate(${dx / 20}deg)`; bc.style.setProperty('--yes', Math.max(0, Math.min(1, dx / 90))); bc.style.setProperty('--no', Math.max(0, Math.min(1, -dx / 90))); };
    bc.onpointerup = bc.onpointercancel = () => { if (!drag) return; drag = false; bc.style.transition = ''; if (dx > 80) return answer(true); if (dx < -80) return answer(false); bc.style.transform = ''; bc.style.setProperty('--yes', 0); bc.style.setProperty('--no', 0); };
    api.box.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) answer(b.dataset.a === 'yes'); });
    api.on('keydown', e => { if (e.key === 'ArrowRight') answer(true); if (e.key === 'ArrowLeft') answer(false); });
    api.every(() => { left--; $('#gl').textContent = left; if (left <= 0) api.end(score, `${score} Punkte in 45 Sekunden.`); }, 1000);
    next();
  },
  /* Memory */
  memory(api) {
    const cs = api.cards.slice(0, 6), tiles = shuffle([...cs.map(c => ({ k: c.id, t: T(c), s: 'f', c })), ...cs.map(c => ({ k: c.id, t: c.b, s: 'b' }))]);
    let open = [], moves = 0, left = cs.length, miss = null, missT = 0; const lang = course().lang;
    const closeMiss = () => { if (!miss) return; api.stop(missT); miss.forEach(el => el.classList.remove('open')); miss = null; };
    api.hud.innerHTML = `<span class="g-time">Züge</span><b class="dot-num" id="gs">0</b>`;
    api.box.innerHTML = `<p class="g-hint">Deck zwei Karten auf. Wort und Bedeutung gehören zusammen.</p><div class="mem-grid">${tiles.map((x, i) => `<button class="mem m-card" data-i="${i}" aria-label="Karte ${i + 1}"><span class="m-in"><span class="m-back">${ic('star')}</span><span class="m-front ${x.s}">${esc(x.t)}</span></span></button>`).join('')}</div>`;
    api.box.addEventListener('click', e => {
      const b = e.target.closest('.m-card'); if (!b || b.classList.contains('good')) return;
      if (miss) { const was = miss.includes(b); closeMiss(); if (was) return; }   // wer schnell weitertippt, muss nicht warten
      if (b.classList.contains('open')) return;
      b.classList.add('open'); sfx.flip(); open.push(b); const x = tiles[+b.dataset.i]; if (x.s === 'f' && x.c && !x.c.qa && canSay()) say(speakable(x.c.f), { lang, rate: S.prefs.rate, delay: 80, soft: true });
      if (open.length < 2) return;
      moves++; $('#gs').textContent = moves; const [a, c] = open, A = tiles[+a.dataset.i], C = tiles[+c.dataset.i]; open = [];
      if (A.k === C.k) { api.later(() => { [a, c].forEach(el => el.classList.add('good')); sfx.ok(); buzz(12); const r = c.getBoundingClientRect(); splash(r.left + r.width / 2, r.top + r.height / 2, true); }, 300); left--; if (!left) api.quiet(() => api.end(moves, moves <= cs.length + 2 ? 'Fast perfekt gemerkt!' : `Alle ${cs.length} Paare gefunden.`), 900); }
      else { miss = [a, c]; missT = api.later(closeMiss, 1500); }
    });
  },
  /* Buchstabensalat */
  salat(api) {
    const ART = /^(el|la|los|las|un|una|the|to|der|die|das)\s+/i;
    const words = api.cards.map(c => { const full = T(c), m = full.match(ART), w = m ? full.slice(m[0].length) : full; return { c, art: m ? m[1] : '', w }; }).filter(x => /^[\p{L}]{3,12}$/u.test(x.w)).slice(0, 8);
    if (words.length < 3) { document.body.classList.remove('focus'); api.box.innerHTML = `<div class="end"><h1>Noch zu wenig Wörter</h1><p class="lead">Für den Buchstabensalat brauche ich einzelne Wörter aus diesem Kurs.</p><a class="btn big" href="#spiele">Zurück zu den Spielen</a></div>`; return; }
    let n = 0, score = 0, pos = 0, errs = 0, cur = null; const lang = course().lang;
    api.hud.innerHTML = `<span class="g-time" id="gn"></span><b class="dot-num" id="gs">0</b>`;
    function show() {
      cur = words[n]; pos = 0; errs = 0; $('#gn').textContent = `${n + 1} von ${words.length}`;
      let letters = shuffle([...cur.w]); if (letters.join('') === cur.w) letters = letters.reverse();
      api.box.innerHTML = `<p class="g-hint">Tippe die Buchstaben in der richtigen Reihenfolge.</p><div class="s-word"><span class="s-mean">${esc(cur.c.b)}</span><div class="s-slots">${cur.art ? `<span class="s-art">${esc(cur.art)}</span>` : ''}${[...cur.w].map(() => `<i></i>`).join('')}</div></div><div class="s-letters">${letters.map(l => `<button class="key s-key" data-l="${esc(l)}">${esc(l)}</button>`).join('')}</div>`;
    }
    function tap(btn) {
      if (!cur || btn.classList.contains('used')) return; const want = [...cur.w][pos];
      if (btn.dataset.l.toLowerCase() === want.toLowerCase()) {
        btn.classList.add('used'); const slot = $$('.s-slots i', api.box)[pos]; slot.textContent = want; slot.classList.add('on'); fx.move.fly(btn, slot); pos++; sfx.key();
        if (pos >= [...cur.w].length) { const pts = Math.max(2, 10 - errs * 2); score += pts; $('#gs').textContent = score; bump($('#gs')); sfx.ok(); buzz(12); if (!cur.c.qa && canSay()) say(speakable(cur.c.f), { lang, rate: S.prefs.rate, delay: S.prefs.sound ? 300 : 0 }); $('.s-word', api.box).classList.add('done'); cur = null; api.quiet(() => { n++; if (n >= words.length) api.end(score, `${words.length} Wörter sortiert.`); else show(); }, 1100); }
      } else { errs++; shake(btn); sfx.bad(); buzz(20); }
    }
    api.box.addEventListener('click', e => { const b = e.target.closest('.s-key'); if (b) tap(b); });
    api.on('keydown', e => { if (!cur || e.key.length !== 1) return; const b = $$('.s-key:not(.used)', api.box).find(x => x.dataset.l.toLowerCase() === e.key.toLowerCase()); if (b) tap(b); });
    show();
  },
  /* Hör-Treffer */
  hoeren(api) {
    const cs = api.cards, rounds = shuffle(cs).slice(0, Math.min(10, cs.length)), voice = canSay() && course().kind === 'lang'; let n = 0, score = 0, cur = null, lock = false; const lang = course().lang;
    api.hud.innerHTML = `<span class="g-time" id="gn"></span><b class="dot-num" id="gs">0</b>`;
    function show() {
      cur = rounds[n]; lock = false; $('#gn').textContent = `${n + 1} von ${rounds.length}`;
      const opts = shuffle([cur, ...shuffle(cs.filter(c => c.id !== cur.id)).slice(0, 3)]);
      api.box.innerHTML = `<p class="g-hint">${voice ? 'Hör genau hin. Was bedeutet das?' : 'Das Wort blitzt kurz auf. Was ist die Übersetzung?'}</p><div class="h-stage">${voice ? `<button class="say big" id="hp" aria-label="Nochmal anhören">${ic('speaker')}</button>` : `<b class="h-flash" id="hf">${esc(Q(cur))}</b>`}</div><div class="opts two">${opts.map((o, i) => `<button class="opt" data-k="${esc(o.id)}"><kbd>${i + 1}</kbd><span>${esc(voice ? o.b : A(o))}</span></button>`).join('')}</div>`;
      if (voice) { const p = $('#hp'); p.onclick = () => say(speakable(cur.f), { lang, rate: S.prefs.rate, btn: p }); api.later(() => { if (p.isConnected) say(speakable(cur.f), { lang, rate: S.prefs.rate, btn: p }); }, 350); }
      else api.later(() => { const f = $('#hf'); f && f.classList.add('hide'); }, 1800);
    }
    api.box.addEventListener('click', e => {
      const o = e.target.closest('.opt'); if (!o || lock || !cur) return; lock = true; const ok = o.dataset.k === cur.id;
      $$('.opt', api.box).forEach(x => { if (x.dataset.k === cur.id) x.classList.add('good'); }); if (!ok) { o.classList.add('wrong'); shake(o); sfx.bad(); } else { score += 10; $('#gs').textContent = score; bump($('#gs')); sfx.ok(); buzz(10); }
      const f = $('#hf'); if (f) { f.classList.remove('hide'); }
      api.quiet(() => { n++; if (n >= rounds.length) api.end(score, `${score / 10} von ${rounds.length} richtig verstanden.`); else show(); }, ok ? 1100 : 2400);
    });
    api.on('keydown', e => { if (/^[1-4]$/.test(e.key)) { const o = $$('.opt', api.box)[+e.key - 1]; o && o.click(); } });
    show();
  }
};
