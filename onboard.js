// Einführung beim ersten Start: Name, Fach, eine Probe-Karte zum Antippen und Wischen, Tagesziel und Aussehen.
// Läuft als eigener Vollbild-Schritt über der App. Danach steht alles in den Einstellungen (Profil) wieder zur Verfügung.
import { S, COURSES, cardsOf, touch } from './store.js';
import { $, $$, esc, ic, fx, sfx, buzz, confetti } from './ui.js';
import { has, aiSource } from './caps.js';

// Farbe je Fach (wie in styles.css), für die Fach-Kacheln
const TINT = { es: ['#ff4f93', '#cf2a6e'], en: ['#3d9bff', '#1c5ccc'], de: ['#ffb81f', '#cf8b00'], ma: ['#9a82ff', '#5a3fd0'], ph: ['#14b8b0', '#0b7f79'], mu: ['#ff7a33', '#cc4f0e'], bw: ['#55b947', '#2f8326'] };
const ABOUT = { es: 'Vokabeln, Sätze, Verben', en: 'Vokabeln aus dem Heft', de: 'Grammatik', ma: 'Rechnen', ph: 'Elektrizität, Ohm, Kirchhoff', mu: 'Epochen und Komponisten', bw: 'Unternehmen, Firma, Steuern' };
const GOALS = [[20, 'Locker', 'etwa 3 Minuten'], [30, 'Normal', 'etwa 5 Minuten'], [50, 'Fleißig', 'etwa 10 Minuten'], [100, 'Vollgas', 'etwa 20 Minuten']];
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

let open = false;
export const onboardingOpen = () => open;

// apply(): Farbe und Stil neu setzen. done(start): Einführung zu, bei start === true gleich die erste Runde.
export function startOnboarding({ apply, done }) {
  if (open) return; open = true;
  const el = document.createElement('div'); el.className = 'onb'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Einführung');
  el.innerHTML = `<header class="onb-top"><button class="icon-btn onb-back" aria-label="Zurück">${ic('back')}</button><div class="onb-dots" role="img"></div><button class="link onb-skip">Überspringen</button></header>
    <div class="onb-body" tabindex="-1"></div>
    <footer class="onb-foot"><button class="btn big block onb-next"></button><button class="link onb-alt" hidden></button></footer>`;
  document.body.appendChild(el); document.body.classList.add('onb-on');
  let body = $('.onb-body', el); const next = $('.onb-next', el), alt = $('.onb-alt', el), back = $('.onb-back', el), skip = $('.onb-skip', el), dots = $('.onb-dots', el);
  const st = { name: S.prefs.me || '', course: S.prefs.course, goal: S.prefs.goal || 30 };
  let i = 0, demoDone = false;

  const steps = [
    { // 1: Hallo
      cta: 'Los geht’s',
      html: () => `<div class="stage onb-stage" data-mascot="duo" aria-hidden="true"></div>
        <p class="kicker">Willkommen bei palabra</p>
        <h1>Lernen, das <span class="swash">hängen bleibt</span></h1>
        <p class="lead">Vokabeln und Schulstoff in kurzen Runden. Ladore und Ladora üben mit dir, bis es sitzt.</p>
        <label class="fld"><span>Wie sollen wir dich nennen?</span><input class="field" id="obName" maxlength="24" autocomplete="given-name" autocapitalize="words" enterkeyhint="next" placeholder="Dein Vorname" value="${esc(st.name)}"></label>`,
      bind: () => { const n = $('#obName', body); n.addEventListener('input', () => { st.name = n.value.trim().slice(0, 24); }); },
    },
    { // 2: Fach
      cta: 'Weiter',
      html: () => `<p class="kicker">Schritt 2 von 5</p><h2 class="onb-h">${st.name ? esc(st.name) + ', womit' : 'Womit'} fängst du an?</h2>
        <p class="lead">Alle Fächer bleiben offen, wechseln geht jederzeit.</p>
        <div class="onb-subs" role="radiogroup" aria-label="Fach">${COURSES.map(c => { const n = cardsOf(c.id).length, t = TINT[c.id] || TINT.es; return `<button class="onb-sub ${c.id === st.course ? 'on' : ''}" role="radio" aria-checked="${c.id === st.course}" data-c="${c.id}" style="--t:${t[0]};--td:${t[1]}"><i class="onb-blob" aria-hidden="true"></i><b>${esc(c.name)}</b><small>${esc(ABOUT[c.id] || '')}</small><em>${n} ${c.kind === 'qa' ? 'Aufgaben' : 'Wörter'}</em><span class="onb-tick" aria-hidden="true">${ic('check')}</span></button>`; }).join('')}</div>`,
      bind: () => body.addEventListener('click', e => { const b = e.target.closest('.onb-sub'); if (!b) return; st.course = b.dataset.c; $$('.onb-sub', body).forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); }); S.prefs.course = st.course; apply(); sfx.flip(); }),
    },
    { // 3: So läuft eine Runde, mit Probe-Karte
      cta: 'Weiter',
      html: () => `<p class="kicker">Schritt 3 von 5</p><h2 class="onb-h">So läuft eine Runde</h2>
        <div class="onb-demo"><div class="deck onb-deck"><div class="fcard" style="--i:0"><div class="fc-in"><div class="fc-face front"><span class="label">Spanisch</span><b>la palabra</b><span class="flip-hint">Antippen zum Umdrehen</span></div><div class="fc-face back"><span class="label">Deutsch</span><b>das Wort</b></div></div><span class="stamp yes">Kann ich</span><span class="stamp no">Nochmal</span></div></div>
        <p class="onb-say" id="obSay" aria-live="polite">Probier es aus: Tipp die Karte an.</p></div>
        <ol class="onb-how"><li><span class="p-ic">${ic('pairs')}</span><span><b>Kennenlernen</b><small>Karten umdrehen, wischen, Paare finden</small></span></li><li><span class="p-ic">${ic('speaker')}</span><span><b>Üben</b><small>Auswählen, hören, Sätze aus Wörtern bauen</small></span></li><li><span class="p-ic">${ic('abc')}</span><span><b>Schreiben</b><small>Erst am Schluss und nur ein paar Wörter</small></span></li></ol>
        <p class="muted small onb-note">Fehler kosten nichts. Was noch wackelt, kommt einfach früher wieder.</p>`,
      bind: () => {
        const card = $('.fcard', body), sayEl = $('#obSay', body);
        if (demoDone) { card.remove(); sayEl.textContent = 'Du weißt, wie es geht.'; $('.onb-deck', body).classList.add('gone'); return; }
        let sx = 0, sy = 0, dx = 0, drag = false, moved = false, pid = 0, flipped = false;
        const fly = dir => {
          card.style.transition = 'transform .42s cubic-bezier(.4,0,.2,1)'; card.style.transform = `translateX(${dir > 0 ? 140 : -140}%) rotate(${dir > 0 ? 22 : -22}deg)`;
          dir > 0 ? sfx.ok() : sfx.flip(); buzz(10);
          if (dir > 0) { demoDone = true; sayEl.innerHTML = '<b>Genau so.</b> Rechts heißt: kann ich. Links heißt: nochmal.'; fx.mascot.react('happy'); const r = card.getBoundingClientRect(); confetti(36, innerWidth / 2, r.top + r.height / 2); setTimeout(() => { card.remove(); $('.onb-deck', body) && $('.onb-deck', body).classList.add('gone'); }, 420); }
          else { sayEl.textContent = 'Links heißt: nochmal. Die Karte kommt wieder. Jetzt nach rechts.'; setTimeout(() => { card.style.transition = 'none'; card.style.transform = 'translateX(0) scale(.9)'; card.style.setProperty('--no', 0); void card.offsetWidth; card.style.transition = ''; card.style.transform = ''; }, 430); }
        };
        card.onpointerdown = e => { drag = true; moved = false; sx = e.clientX; sy = e.clientY; dx = 0; pid = e.pointerId; };
        card.onpointermove = e => {
          if (!drag) return; dx = e.clientX - sx;
          if (!moved) { if (Math.abs(dx) < 7) return; moved = true; card.style.transition = 'none'; try { card.setPointerCapture(pid); } catch { } }
          card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; card.style.setProperty('--yes', Math.max(0, Math.min(1, dx / 110))); card.style.setProperty('--no', Math.max(0, Math.min(1, -dx / 110)));
        };
        card.onpointerup = card.onpointercancel = e => {
          if (!drag) return; drag = false; card.style.transition = ''; const up = e.type === 'pointerup';
          if (up && moved && dx > 90) return fly(1); if (up && moved && dx < -90) return fly(-1);
          card.style.transform = ''; card.style.setProperty('--yes', 0); card.style.setProperty('--no', 0);
          if (up && !moved && Math.abs(e.clientY - sy) < 12) { flipped = !flipped; card.classList.toggle('flipped', flipped); sfx.flip(); sayEl.textContent = flipped ? 'Jetzt wisch die Karte nach rechts.' : 'Probier es aus: Tipp die Karte an.'; }
        };
      },
    },
    { // 4: Tagesziel und Aussehen
      cta: 'Weiter',
      html: () => `<p class="kicker">Schritt 4 von 5</p><h2 class="onb-h">Wie viel am Tag?</h2>
        <p class="lead">Lieber jeden Tag kurz als einmal lang.</p>
        <div class="onb-goals" role="radiogroup" aria-label="Tagesziel">${GOALS.map(([n, t, s]) => `<button class="onb-goal ${n === st.goal ? 'on' : ''}" role="radio" aria-checked="${n === st.goal}" data-n="${n}"><b class="dot-num">${n}<i>XP</i></b><span><b>${t}</b><small>${s}</small></span><span class="onb-tick" aria-hidden="true">${ic('check')}</span></button>`).join('')}</div>
        <h3 class="sec onb-sec">Wie soll es aussehen?</h3>
        <div class="onb-looks" role="radiogroup" aria-label="Aussehen"><button class="onb-look aq ${S.prefs.style !== 'mono' ? 'on' : ''}" role="radio" aria-checked="${S.prefs.style !== 'mono'}" data-style-set="aquarell"><i aria-hidden="true"></i><b>Farbe</b><small>Aquarell, bunt</small></button><button class="onb-look mo ${S.prefs.style === 'mono' ? 'on' : ''}" role="radio" aria-checked="${S.prefs.style === 'mono'}" data-style-set="mono"><i aria-hidden="true"></i><b>Schwarz-Weiß</b><small>Ruhig, minimal</small></button></div>`,
      bind: () => body.addEventListener('click', e => {
        const g = e.target.closest('.onb-goal'); if (g) { st.goal = +g.dataset.n; $$('.onb-goal', body).forEach(x => { const on = x === g; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); }); sfx.flip(); return; }
        const l = e.target.closest('.onb-look'); if (l) setTimeout(() => $$('.onb-look', body).forEach(x => { const on = x.dataset.styleSet === S.prefs.style; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); }), 0);
      }),
    },
    { // 5: Fertig
      cta: 'Erste Runde starten', alt: 'Erst mal umschauen',
      html: () => {
        const c = COURSES.find(x => x.id === st.course) || COURSES[0], tips = [];
        if (!installed() && matchMedia('(pointer:coarse)').matches) tips.push(['home', 'Als App aufs Handy', isIOS ? 'In Safari unten auf Teilen tippen, dann „Zum Home-Bildschirm“.' : 'Im Menü des Browsers „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen.']);
        tips.push(['upload', 'Eigene Blätter', has.sample ? 'Unter Upload wird aus einem Foto oder PDF eine eigene Einheit.' : 'Unter Upload legst du eigene Einheiten an: Text einfügen oder abtippen.']);
        tips.push(['check', 'Dein Fortschritt', aiSource === 'claude' ? 'Wird in deinem Konto gespeichert.' : 'Bleibt auf diesem Gerät gespeichert. Am besten immer im selben Browser lernen.']);
        tips.push(['bulb', 'Etwas fehlt oder geht nicht?', 'Schreib es in die Klassengruppe. Jede Rückmeldung hilft.']);
        return `<div class="stage onb-stage sm" data-mascot="ladora" aria-hidden="true"></div>
        <p class="kicker">Schritt 5 von 5</p><h2 class="onb-h">Alles bereit${st.name ? ', ' + esc(st.name) : ''}!</h2>
        <p class="lead">Du startest mit <b>${esc(c.name)}</b>, Tagesziel <b>${st.goal} XP</b>. Unten in der Mitte geht es immer weiter.</p>
        <ul class="onb-tips">${tips.map(([icn, t, s]) => `<li><span class="p-ic">${ic(icn)}</span><span><b>${t}</b><small>${s}</small></span></li>`).join('')}</ul>`;
      },
    },
  ];

  function save() { S.prefs.me = st.name; S.prefs.goal = st.goal; S.prefs.course = st.course; S.seen = true; touch('prefs'); }
  function finish(start) {
    if (!open) return; save(); open = false;
    removeEventListener('keydown', key); fx.mascot.unmount();
    el.classList.add('out'); document.body.classList.remove('onb-on');
    setTimeout(() => el.remove(), 320);
    apply(); done(!!start);
  }
  function show(dir = 1) {
    const s = steps[i];
    dots.innerHTML = steps.map((_, k) => `<i class="${k === i ? 'on' : k < i ? 'was' : ''}"></i>`).join(''); dots.setAttribute('aria-label', `Schritt ${i + 1} von ${steps.length}`);
    back.style.visibility = i ? '' : 'hidden'; skip.style.visibility = i === steps.length - 1 ? 'hidden' : '';
    body.className = 'onb-body'; body.innerHTML = s.html(); body.scrollTop = 0;
    [...body.children].forEach((c, k) => c.style.setProperty('--d', k));
    void body.offsetWidth; body.classList.add(dir > 0 ? 'in-r' : 'in-l');
    next.textContent = s.cta; alt.hidden = !s.alt; alt.textContent = s.alt || '';
    const stg = $('[data-mascot]', body); if (stg) { fx.mascot.mount(stg); setTimeout(() => fx.mascot.react(i ? 'happy' : 'wave'), 350); } else fx.mascot.unmount();
    s.bind && s.bind();
  }
  // Die Schritt-Handler hängen am Inhalt. Damit sich beim Hin- und Herblättern nichts stapelt, bekommt jeder Schritt einen frischen Knoten.
  function go(d) {
    const n = i + d; if (n < 0) return; if (n >= steps.length) return finish(true);
    i = n; const fresh = document.createElement('div'); fresh.className = 'onb-body'; fresh.tabIndex = -1; body.replaceWith(fresh); body = fresh; show(d);
  }
  const key = e => { if (!open) return; if (e.key === 'Enter' && !e.isComposing && !e.target.closest('button')) { e.preventDefault(); next.click(); } };
  next.onclick = () => { save(); go(1); };
  back.onclick = () => go(-1);
  skip.onclick = () => finish(false);
  alt.onclick = () => finish(false);
  addEventListener('keydown', key);
  show(1);
}
