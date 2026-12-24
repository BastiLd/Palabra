// Stoff erklären lassen: Ladora geht den ganzen Stoff eines Fachs einmal durch und liest alles vor.
// Pro Einheit: erst die Erklärung, dann jede Karte als Satz. Ab und zu eine kurze Kontrollfrage zum Antippen.
// Danach geht es direkt in die Übung.
import { S, course, decks } from './store.js';
import { $, esc, ic, mood, shuffle, sfx, buzz, fx } from './ui.js';
import { say, stopSay, canSay } from './caps.js';
import { startSession, figure } from './lesson.js';

const KEY = 'palabra.tour';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const save = (cid, i) => { const t = load(); t[cid] = i; try { localStorage.setItem(KEY, JSON.stringify(t)); } catch { } };
const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
const dot = s => /[.!?…“"]$/.test(s) ? s : s + '.';

// Alle Folien eines Fachs
export function tourSlides(cid) {
  const out = [];
  decks(cid).filter(d => d.cards.length).forEach((d, di, all) => {
    out.push({ k: 'intro', d, n: di + 1, of: all.length, text: `${d.title}. ${clean(d.rule)}` });
    d.cards.forEach((c, ci) => {
      // Erst die Frage, kurz nachdenken, dann die Antwort mit Erklärung
      out.push({ k: 'card', d, c, q: dot(clean(c.f)), text: `${dot(clean(c.b))} ${clean(c.ex)}` });
      // Nach je vier Karten eine Kontrollfrage zu einer davon
      if (ci % 4 === 3 && d.cards.length >= 3) {
        const q = d.cards[ci - Math.floor(Math.random() * 4)], others = shuffle(d.cards.filter(x => x.b !== q.b)).slice(0, 2).map(x => x.b);
        out.push({ k: 'check', d, c: q, opts: shuffle([q.b, ...others]) });
      }
    });
    if (d.rule && d.cards.length >= 4) out.push({ k: 'sum', d, text: `Zusammenfassung: ${clean(d.rule)}` });
  });
  return out;
}
// Grob geschätzte Dauer in Minuten: Vorlesen etwa 13 Zeichen pro Sekunde, plus Pausen und Kontrollfragen
export const tourMinutes = cid => { const sl = tourSlides(cid); return Math.max(1, Math.round(sl.reduce((a, s) => a + (s.k === 'check' ? 9 : ((s.text.length + (s.q || '').length) / 13) / (S.prefs.rate || 1) + (s.k === 'card' ? 4 : 1.6)), 0) / 60)); };
export const tourPos = cid => load()[cid] || 0;

export function vTour(v, ctx) {
  const c = course(), slides = tourSlides(c.id);
  let i = Math.min(tourPos(c.id), Math.max(0, slides.length - 1)), playing = false, timer = 0, token = 0;
  const stop = () => { clearTimeout(timer); token++; stopSay(); };
  ctx.cleanup(() => { stop(); document.body.classList.remove('focus'); });
  if (!slides.length) { v.innerHTML = `<section class="page-head"><h1>Noch kein Stoff</h1><p class="lead">In ${esc(c.name)} gibt es noch keine Einheiten zum Erklären.</p></section>`; return; }

  function start() {
    document.body.classList.remove('focus'); mood('calm');
    const mins = tourMinutes(c.id), at = tourPos(c.id);
    v.innerHTML = `<section class="page-head"><p class="kicker">${esc(c.name)}</p><h1>Alles <span class="swash">erklärt</span></h1>
      <p class="lead">Ladora geht den ganzen Stoff mit dir durch und liest alles vor: ${decks(c.id).filter(d => d.cards.length).length} Einheiten, etwa ${mins} Minuten. Du musst nur zuhören und mitlesen. Ab und zu kommt eine kurze Frage zum Antippen. Danach übst du alles.</p></section>
      <div class="tour-start"><button class="btn big block" id="tGo">${ic('play')}<span>${at > 0 && at < slides.length - 1 ? `Weiter, wo du warst (${Math.round(at / slides.length * 100)} %)` : 'Los geht’s'}</span></button>
      ${at > 0 ? '<button class="btn big block ghost" id="tNew">Von vorne anfangen</button>' : ''}
      <button class="btn big block ghost" id="tPractice">${ic('bolt')}<span>Gleich alles üben</span></button>
      ${canSay() ? '' : '<p class="muted small">Dein Gerät kann gerade nicht vorlesen. Die Folien laufen trotzdem von selbst weiter.</p>'}</div>`;
    v.onclick = e => {
      if (e.target.closest('#tGo')) { i = at < slides.length - 1 ? at : 0; run(); }
      else if (e.target.closest('#tNew')) { i = 0; save(c.id, 0); run(); }
      else if (e.target.closest('#tPractice')) startSession({ kind: 'all', n: 0 });
    };
  }

  function run() {
    document.body.classList.add('focus'); mood('focus');
    v.innerHTML = `<div class="g-run tour"><div class="l-top"><button class="icon-btn" id="tX" aria-label="Beenden">${ic('x')}</button><div class="bar"><i></i></div><span class="g-run-t" id="tMin"></span></div>
      <div class="tour-body" id="tb" aria-live="polite"></div>
      <div class="l-foot tour-foot"><button class="btn ghost" id="tPrev" aria-label="Zurück">${ic('back')}</button><button class="btn" id="tPlay"></button><button class="btn ghost" id="tNext" aria-label="Weiter"><span class="flip">${ic('back')}</span></button></div></div>`;
    $('#tX', v).onclick = () => { stop(); start(); };
    $('#tPrev', v).onclick = () => { if (i > 0) { i--; show(true); } };
    $('#tNext', v).onclick = () => next(true);
    $('#tPlay', v).onclick = () => { playing = !playing; playBtn(); if (playing) show(true); else stop(); };
    playing = true; playBtn(); show(true);
  }
  const playBtn = () => { const b = $('#tPlay', v); if (b) b.innerHTML = playing ? `${ic('pause')}<span>Pause</span>` : `${ic('play')}<span>Weiter vorlesen</span>`; };
  function next(manual) {
    if (i >= slides.length - 1) return end();
    i++; show(manual);
  }
  function show() {
    stop(); const my = token, sl = slides[i]; save(c.id, i);
    $('.bar i', v).style.width = (i / slides.length * 100) + '%';
    const left = Math.max(1, Math.round(tourMinutes(c.id) * (1 - i / slides.length))); $('#tMin', v).textContent = `noch etwa ${left} Min.`;
    const box = $('#tb', v);
    if (sl.k === 'intro') box.innerHTML = `<p class="label">Einheit ${sl.n} von ${sl.of}</p><h2 class="tour-h">${esc(sl.d.title)}</h2>${sl.d.sub ? `<p class="muted">${esc(sl.d.sub)}</p>` : ''}${sl.d.fig ? figure(sl.d.fig) : ''}<div class="card tour-rule">${esc(sl.d.rule || '')}</div>`;
    else if (sl.k === 'sum') box.innerHTML = `<p class="label">${esc(sl.d.title)}</p><h2 class="tour-h">Zusammenfassung</h2>${sl.d.fig ? figure(sl.d.fig) : ''}<div class="card tour-rule">${esc(sl.d.rule)}</div>`;
    else if (sl.k === 'card') box.innerHTML = `<p class="label">${esc(sl.d.title)}</p><div class="card tour-card ${playing ? 'hide' : ''}"><p class="tour-q">${esc(sl.c.f)}</p><div class="tour-ans"><p class="tour-a">${esc(sl.c.b)}</p>${sl.c.ex ? `<p class="tour-ex">${esc(sl.c.ex)}</p>` : ''}</div><p class="tour-think">Kurz überlegen …</p></div>`;
    else {
      box.innerHTML = `<p class="label">Kurz nachgefragt</p><h2 class="tour-h">${esc(sl.c.f)}</h2><div class="opts tour-opts">${sl.opts.map(o => `<button class="opt" data-o="${esc(o)}"><span>${esc(o)}</span></button>`).join('')}</div><p class="g-res" id="tRes"></p>`;
      box.onclick = e => {
        const b = e.target.closest('[data-o]'); if (!b || box.dataset.done) return; box.dataset.done = 1;
        const good = b.dataset.o === sl.c.b; box.querySelectorAll('.opt').forEach(o => { if (o.dataset.o === sl.c.b) o.classList.add('good'); else o.disabled = true; }); if (!good) b.classList.add('wrong');
        good ? (sfx.ok(), buzz(12), fx.mascot && fx.mascot.react && fx.mascot.react('happy')) : (sfx.bad(), buzz([30, 40, 30]));
        $('#tRes', box).className = 'g-res ' + (good ? 'good' : 'bad'); $('#tRes', box).textContent = good ? 'Richtig!' : `Richtig ist: ${sl.c.b}`;
        timer = setTimeout(() => { if (my === token && playing) next(); }, good ? 1600 : 3600);
      };
      delete box.dataset.done; box.scrollTop = 0; scrollTo(0, 0);
      if (canSay() && playing) say(sl.c.f, { lang: 'de', rate: S.prefs.rate });
      return;   // Kontrollfrage wartet aufs Antippen
    }
    box.onclick = null; scrollTo(0, 0);
    if (!playing) return;
    const after = () => { if (my !== token || !playing) return; timer = setTimeout(() => { if (my === token && playing) next(); }, sl.k === 'intro' ? 1500 : 1100); };
    const read = () => { if (my !== token || !playing) return; if (sl.k === 'card') $('.tour-card', box).classList.remove('hide'); if (canSay()) say(sl.text, { lang: 'de', rate: S.prefs.rate, onend: after }); else timer = setTimeout(after, Math.max(2500, sl.text.length * 70)); };
    if (sl.k !== 'card') return read();
    const think = () => { if (my === token && playing) timer = setTimeout(read, 2200); };
    if (canSay()) say(sl.q, { lang: 'de', rate: S.prefs.rate, onend: think }); else timer = setTimeout(think, Math.max(1500, sl.q.length * 70));
  }
  function end() {
    stop(); save(c.id, 0); document.body.classList.remove('focus'); mood('good');
    v.innerHTML = `<div class="end"><div class="stage" data-mascot="duo"></div><h1>Alles <span class="swash">gehört!</span></h1>
      <p class="lead">Du hast den ganzen Stoff von ${esc(c.name)} einmal durch. Jetzt festigen: am besten gleich alles üben.</p>
      <div class="end-btns"><button class="btn big" id="tAll">${ic('bolt')}<span>Jetzt alles üben</span></button><button class="btn big ghost" id="tPath">Zum Lernpfad</button></div></div>`;
    fx.mascot.mount($('[data-mascot]', v)); fx.mascot.react('happy'); sfx.win();
    $('#tAll', v).onclick = () => startSession({ kind: 'all', n: 0 }); $('#tPath', v).onclick = () => { location.hash = '#pfad'; };
  }
  start();
}
