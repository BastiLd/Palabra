// palabra: persönliche Lern-App. Diese Datei verbindet alles: Start, Navigation, Startseite, Lernpfad, Vokabeln, Profil.
import { S, COURSES, course, decks, deckById, deckKind, cardsOf, P, isNew, isDue, isSure, missedLately, stats, nodes, doneOf, nextLesson, xpTotal, xpToday, streak, isDone, markDone, goalInfo, fmtDate, fmtShort, iso, dayNo, isoToDay, touch, flush, initSync, onSync, syncState, addDeck, addCard, updateCard, removeCard, removeDeck, restoreHidden, resetAll, hintOf, dueCards, uid, altsOf, dropAlt } from './store.js';
import { $, $$, esc, ic, fx, mood, sfx, toast, openSheet, closeSheet, initSheet, confirmSheet, confetti, bump, nope, initMicro, reduced } from './ui.js';
import { initCaps, has, onCaps, onSpeak, say, stopSay, canSay, aiSource, geminiKey, geminiModel, setGeminiKey, testKey, aiMsg, DEFAULT_MODEL, sharedAi } from './caps.js';
import { startSession, vLesson, roundInfo, speakable, solution, planOf, planStart, planMode, planStop, planDays, planSel, planCards, PLAN_SKIP, timeToday, MODES, MODE_PACE, PLAN_MIN } from './lesson.js';
import { blot, brush, trail, grain, washes } from './tex.js';
import { vGames, GAMES } from './games.js';
import { vUpload, parseLines } from './upload.js';
import { vCall } from './call.js';
import { vGram } from './grammar.js';
import { vMix } from './mix.js';
import { vTest, testInfo } from './test2.js';
import { vTour, tourMinutes, tourPos, tourSlides } from './tour.js';
import { initPullToRefresh } from './ptr.js';
import { initMotion } from './motion.js';
import { startOnboarding, onboardingOpen } from './onboard.js';

const view = $('#view'), root = document.documentElement;
initCaps(); onSpeak(on => fx.mascot.talk(on)); initSheet(); initMicro(); initMotion(); initPullToRefresh();

/* ---------- Figuren und Hintergrund nachladen ---------- */
// Klappt das Nachladen nicht (z. B. offline), bleiben gezeichnete Figuren und der Rest läuft weiter.
const fig = (x, c, lady) => `<g transform="translate(${x} 0)"><path class="mf-leg" d="M-34 62q-6 26 4 40M-12 70q-2 24 4 36M12 70q2 24-4 36M34 62q6 26-4 40" fill="none" stroke="${c}" stroke-width="11" stroke-linecap="round"/><ellipse class="mf-body" cx="0" cy="38" rx="46" ry="42" fill="${c}"/><circle class="mf-eye" cx="-15" cy="36" r="11" fill="#fff"/><circle class="mf-eye" cx="15" cy="36" r="11" fill="#fff"/><circle cx="-13" cy="38" r="5" fill="#1d1a26"/><circle cx="17" cy="38" r="5" fill="#1d1a26"/><path d="M-8 56q8 7 16 0" fill="none" stroke="#1d1a26" stroke-width="3" stroke-linecap="round"/>${lady ? '<path class="mf-bow" d="M-10-4l-14-10v20zM10-4l14-10v20z" fill="#ffc93c"/><circle class="mf-bow" cx="0" cy="-4" r="5" fill="#ffc93c"/>' : ''}</g>`;
const FALLBACK = mode => `<svg class="mascot-fallback" viewBox="0 -22 260 172" aria-hidden="true">${mode === 'duo' ? fig(70, 'var(--pink)') + fig(190, 'var(--teal)', true) : mode === 'ladora' ? fig(130, 'var(--teal)', true) : fig(130, 'var(--pink)')}</svg>`;
let mascotFailed = false;
fx.mascot = { ok: false, mount(el) { if (el && mascotFailed && !el.querySelector('.mascot-fallback')) el.insertAdjacentHTML('beforeend', FALLBACK(el.dataset.mascot)); }, unmount() { }, setStyle() { }, react() { }, talk() { } };
import('./mascot.js').then(m => {
  const real = new m.Mascot(); if (!real.ok) throw new Error('webgl');
  real.setStyle(S.prefs.style); fx.mascot = real;
  const st = $('.onb [data-mascot]') || $('[data-mascot]', view); if (st) real.mount(st);
}).catch(() => { mascotFailed = true; const st = $('.onb [data-mascot]') || $('[data-mascot]', view); if (st) fx.mascot.mount(st); });
import('./bg.js').then(m => { try { fx.bg = m.startBg($('#bg')); fx.bg.mood(moodFor(route())); } catch { } }).catch(() => { });
try { const g = grain(); if (g) { $('#grainImg').setAttribute('href', g); root.style.setProperty('--grain', `url(${g})`); } } catch { }
// Aquarell-Masken für Kleckse, Pinselzüge und Knöpfe (einmal beim Start gemalt)
try { const w = washes(); w.w.forEach((u, i) => { root.style.setProperty('--wcw' + i, `url(${u})`); root.style.setProperty('--wcr' + i, `url(${w.r[i]})`); }); root.style.setProperty('--streak-tex', `url(${w.streak})`); root.style.setProperty('--wash-tex', `url(${w.wash})`); } catch { }

/* ---------- Style, Farbe, Hell und Dunkel ---------- */
const mqDark = matchMedia('(prefers-color-scheme: dark)');
const theme = () => S.prefs.theme === 'dark' || S.prefs.theme === 'light' ? S.prefs.theme : (mqDark.matches ? 'dark' : 'light');
function applyStyle() {
  root.dataset.style = S.prefs.style; root.dataset.course = S.prefs.course; root.dataset.theme = theme();
  $$('[data-style-set]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.styleSet === S.prefs.style)));
  fx.mascot.setStyle(S.prefs.style);
  const tc = $('meta[name=theme-color]'); if (tc) tc.content = theme() === 'dark' ? (S.prefs.style === 'mono' ? '#0b0b0c' : '#17131f') : (S.prefs.style === 'mono' ? '#ffffff' : '#fbf6ec');
  requestAnimationFrame(moveBlob);
}
mqDark.addEventListener('change', applyStyle);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-style-set]'); if (!b || S.prefs.style === b.dataset.styleSet) return;
  S.prefs.style = b.dataset.styleSet; touch('prefs');
  fx.move.unveil(() => { applyStyle(); fx.mascot.react('happy'); if (route() === 'pfad') render(); });
});
function moveBlob() {
  const on = $('.tabs a.on'), blob = $('.tabs .blob'); if (!blob) return;
  if (!on || getComputedStyle(on).display === 'none' || !on.offsetHeight) { blob.style.opacity = 0; return; }
  blob.style.opacity = 1;
  if (innerWidth >= 900) { blob.style.transform = `translateY(${on.offsetTop}px)`; blob.style.width = ''; blob.style.height = on.offsetHeight + 'px'; }
  else { blob.style.transform = `translateX(${on.offsetLeft + on.offsetWidth / 2 - 22}px)`; blob.style.width = '44px'; blob.style.height = ''; }
}
addEventListener('resize', moveBlob);
// Nach einer Lernrunde taucht die Leiste wieder auf: Markierung neu ausrichten
new MutationObserver(() => requestAnimationFrame(moveBlob)).observe(document.body, { attributes: true, attributeFilter: ['class'] });

/* ---------- Kopfzeile ---------- */
function updHeader(bumpIt) {
  const xp = xpTotal(), st = streak();
  $('#hXp').textContent = xp; $('#hStreak').textContent = st;
  $('.pill.streak').classList.toggle('cold', !S.days[iso()]);
  const av = $('#avatar'); if (av) av.textContent = (S.prefs.me || '?').slice(0, 1).toUpperCase();
  const t = xpToday(), g = S.prefs.goal; const m = $('#sideMeter'); if (m) { m.style.width = Math.min(100, t / g * 100) + '%'; $('#sideXp').textContent = `${t} von ${g} XP heute`; }
  if (bumpIt) bump($('.pill.xp'));
}
const SYNC = { lokal: 'Nur auf diesem Gerät', 'lädt': 'Stand wird geladen', speichert: 'Wird gespeichert', synchron: 'Gespeichert', offline: 'Offline, speichert später', voll: 'Speicher voll' };
function updSync() { const s = syncState(); $$('[data-sync]').forEach(el => { el.textContent = SYNC[s] || s; el.dataset.sync = s; }); }
onSync(updSync);

/* ---------- Navigation ---------- */
const GAME_IDS = GAMES.map(g => g.id);
const routes = { heute: vHome, pfad: vPath, lektion: vLesson, spiele: vGames, anruf: vCall, upload: vUpload, vokabeln: vVocab, ich: vMe, verben: vGram, mischen: vMix, stoff: vTour, test: vTest };
GAME_IDS.forEach(id => routes[id] = vGames);
const route = () => routes[location.hash.slice(1)] ? location.hash.slice(1) : 'heute';
const moodFor = n => n === 'anruf' ? 'call' : n === 'lektion' ? 'focus' : (n === 'spiele' || GAME_IDS.includes(n)) ? 'play' : 'calm';
let cleanups = [];
const ctx = { updHeader, cleanup: fn => cleanups.push(fn), render: () => render(true), refresh: () => render() };
// Jede Seite hängt ihre Handler an #view. Damit sich nach mehrmaligem Öffnen nichts stapelt, gehören alle Handler
// zu einem Signal, das beim nächsten Seitenwechsel abgebrochen wird.
let viewAbort = new AbortController();
{ const add = view.addEventListener.bind(view); view.addEventListener = (type, fn, opts) => add(type, fn, { ...(typeof opts === 'object' && opts ? opts : { capture: !!opts }), signal: viewAbort.signal }); }
// Seitenwechsel (Hash geändert oder top === true) beginnt oben. Wird dieselbe Seite nur neu gezeichnet
// (etwas gespeichert, gelöscht, ausgeblendet), bleibt man genau dort, wo man war.
let lastRoute = '';
function render(top) {
  const name = route(), nav = top === true || top instanceof Event || name !== lastRoute, keepY = nav ? 0 : scrollY, settle = nav ? null : fx.move.glide(view); fx.again = name === lastRoute; lastRoute = name;
  cleanups.forEach(f => { try { f(); } catch { } }); cleanups = [];
  viewAbort.abort(); viewAbort = new AbortController(); view.onclick = null;   // Klick-Handler der vorigen Seite entfernen
  if (!onboardingOpen()) fx.mascot.unmount(); closeSheet(); stopSay();
  document.body.classList.remove('focus'); document.body.dataset.route = name;
  if (name !== 'lektion' && !GAME_IDS.includes(name)) ctx.from = name;   // dorthin führt das Kreuz in einer Runde zurück
  const tab = name === 'lektion' ? 'pfad' : GAME_IDS.includes(name) ? 'spiele' : name;
  $$('.tabs a[data-tab]').forEach(a => { const on = a.dataset.tab === tab; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  view.className = ''; view.style.minHeight = ''; view.innerHTML = '';
  routes[name](view, ctx, name);
  const st = $('[data-mascot]', view); if (st && !onboardingOpen()) fx.mascot.mount(st);
  updSync();
  scrollTo({ top: keepY, behavior: 'instant' });
  moveBlob(); mood(moodFor(name)); updHeader(); settle && settle();
}
addEventListener('hashchange', render);
// Tipp auf den Reiter, auf dem man schon ist: zurück nach oben (wie in nativen Apps)
document.addEventListener('click', e => { const a = e.target.closest('.tabs a[href]'); if (a && a.getAttribute('href') === '#' + route() && location.hash.slice(1) === route() && scrollY > 4) { e.preventDefault(); scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); } });
// Kurs wechseln (Chips auf mehreren Seiten)
const chipsCourses = () => `<div class="chips courses" role="tablist" aria-label="Kurs">${COURSES.map(c => `<button class="chip ${c.id === S.prefs.course ? 'on' : ''}" role="tab" aria-selected="${c.id === S.prefs.course}" data-course="${c.id}">${esc(c.name)}</button>`).join('')}</div>`;
document.addEventListener('click', e => {
  const b = e.target.closest('button[data-course]'); if (!b || b.dataset.course === S.prefs.course) return;
  S.prefs.course = b.dataset.course; touch('prefs'); applyStyle(); render(true);
});

/* ---------- Weiterlernen: Rundenlänge wählen ---------- */
function roundSheet() {
  const { nx, due, seen } = roundInfo(), c = course();
  const row = (kind, t, s, icon, off) => `<button class="round" data-round="${kind}" ${off ? 'disabled' : ''}>${ic(icon)}<span><b>${t}</b><small>${s}</small></span>${ic('back', 'chev')}</button>`;
  const pl = planOf(c.id);
  const planBox = pl ? `<div class="plan-box"><div class="plan-top"><span><b>5-Tage-Plan · Tag ${Math.min(pl.day, pl.days)} von ${pl.days}</b><small>${pl.todo.length ? `Heute noch ${pl.todo.length} von ${pl.ids.length} neuen ${c.kind === 'qa' ? 'Aufgaben' : 'Wörtern'}` : 'Heutige Portion geschafft. Jetzt festigen.'} · gesamt ${pl.learned} von ${pl.total}</small><small>${Math.round(timeToday() / 60)} von ${PLAN_MIN} Minuten heute gelernt</small></span></div>
      <div class="chips" id="pMode">${Object.entries(MODES).map(([k, t]) => `<button class="chip ${pl.mode === k ? 'on' : ''}" data-v="${k}">${t}</button>`).join('')}</div>
      <p class="muted small" id="pModeTxt">${modeTxt(pl.mode, pl.todo.length)}</p>${row('plan', 'Plan-Runde', pl.todo.length ? `Neue ${c.kind === 'qa' ? 'Aufgaben' : 'Wörter'} lernen, Schreiben erst am Schluss` : 'Gelerntes festigen', 'flame', false)}
      <div class="plan-links">${c.kind === 'lang' ? '<button class="link small" id="pPick">Vokabeln auswählen</button>' : ''}<button class="link small" id="pStop">Plan beenden</button></div></div>`
    : `<div class="plan-box off">${row('planNew', 'In 5 Tagen alles lernen', `${planCards(c.id).length} ${c.kind === 'qa' ? 'Aufgaben' : 'Wörter'}, du wählst die Einheiten, jeden Tag eine feste Portion`, 'flame', !cardsOf(c.id).length)}</div>`;
  const b = openSheet(`<p class="label">${esc(c.name)}</p><h2>Wie lange magst du lernen?</h2>${planBox}
    <div class="rounds">
    ${row('auto', 'Normal', nx ? `${esc(nx.deck.title)}, ${nx.node.k === 'lesson' ? 'Lektion ' + nx.node.n : nx.node.k === 'review' ? 'Wiederholung' : 'Test'}` : 'Alles geschafft. Es wird wiederholt.', 'path', !nx && !due)}
    ${row('short', 'Kurz', seen >= 3 ? 'Fünf Aufgaben, nur Bekanntes' : 'Fünf Aufgaben zum Reinkommen', 'bolt', !nx && seen < 3)}
    ${row('review', 'Nur wiederholen', due ? `${due} ${due === 1 ? 'Karte ist' : 'Karten sind'} fällig` : 'Gerade ist nichts fällig', 'repeat', !due)}
    ${row('long', 'Lang', 'Eine Lektion und danach wiederholen', 'flame', !nx)}
    ${c.kind === 'qa' ? row('tour', 'Alles erklären lassen', `Ladora liest dir den ganzen Stoff vor, etwa ${tourMinutes(c.id)} Minuten`, 'speaker', !cardsOf(c.id).length) : ''}
    ${row('all', 'Ganzen Stoff abfragen', `Alle Einheiten gemischt, ${cardsOf(c.id).length} ${c.kind === 'qa' ? 'Aufgaben' : 'Wörter'}`, 'book', !cardsOf(c.id).length)}
    </div>${c.kind === 'lang' ? `<div class="fld dir-set"><span>Abfragen</span><div class="chips" id="rDir"><button class="chip ${S.prefs.dir !== 'fl' ? 'on' : ''}" data-v="de">Deutsch → ${esc(c.name)}</button><button class="chip ${S.prefs.dir === 'fl' ? 'on' : ''}" data-v="fl">${esc(c.name)} → Deutsch</button></div></div>` : ''}<p class="muted small">Fehler kosten nichts. Was noch nicht sitzt, kommt einfach früher wieder.</p>`);
  b.addEventListener('click', e => {
    const md = e.target.closest('#pMode .chip'); if (md) { planMode(c.id, md.dataset.v); $$('#pMode .chip', b).forEach(x => x.classList.toggle('on', x === md)); $('#pModeTxt', b).textContent = modeTxt(md.dataset.v, pl.todo.length); return; }
    if (e.target.closest('#pPick')) { closeSheet(); setTimeout(pickSheet, 260); return; }
    if (e.target.closest('#pStop')) { planStop(c.id); closeSheet(); toast('Plan beendet.'); render(); return; }
  });
  b.addEventListener('click', e => { const d = e.target.closest('#rDir .chip'); if (d) { S.prefs.dir = d.dataset.v; touch('prefs'); $$('#rDir .chip', b).forEach(x => x.classList.toggle('on', x === d)); return; } });
  b.addEventListener('click', e => { const r = e.target.closest('[data-round]'); if (!r || r.disabled) return; closeSheet(); if (r.dataset.round === 'all') setTimeout(allSheet, 260); else if (r.dataset.round === 'tour') location.hash = '#stoff'; else if (r.dataset.round === 'planNew') setTimeout(planSheet, 260); else startSession({ kind: r.dataset.round }); });
}
// 5-Tage-Plan starten: Modus wählen
const modeTxt = (m, left) => MODE_TXT[m] + (left ? ` Für den Rest von heute etwa ${Math.max(1, Math.round(left * MODE_PACE[m]))} Minuten.` : '');
const MODE_TXT = { kurz: 'Kurz: 5 Wörter, zuordnen und je eine Hör- oder Bau-Aufgabe, am Ende einmal schreiben.', mittel: 'Mittel: 6 Wörter, zuordnen, hören, bauen und sprechen, am Ende zweimal schreiben.', lang: 'Lang: 6 Wörter, alles in beide Richtungen, am Ende dreimal schreiben.' };
// Welche Einheiten im Plan, welche im Fokus
function pickHtml(cid, skip, focus) {
  const ds = decks(cid).filter(d => d.cards.length);
  return `<div class="fld plan-pick"><span>Welche Vokabeln? <b>${ds.filter(d => !skip.includes(d.id)).length} von ${ds.length}</b></span>
    <p class="muted small">Tippe eine Einheit an, um sie dazu oder weg zu nehmen. Mit dem Stern kommt sie in den Fokus: zuerst dran und öfter wiederholt.</p>
    <div class="pick-list">${ds.map(d => { const on = !skip.includes(d.id), f = on && focus.includes(d.id); return `<div class="pick-row ${on ? 'on' : ''} ${f ? 'foc' : ''}"><button class="pick-in" data-pk="${esc(d.id)}"><span class="box">${on ? ic('check') : ''}</span><span><b>${esc(d.title)}</b><small>${d.cards.length} ${deckKind(d) === 'qa' ? 'Aufgaben' : 'Wörter'}${f ? ' · Fokus' : ''}</small></span></button><button class="pick-star" data-pf="${esc(d.id)}" aria-label="Fokus" ${on ? '' : 'disabled'}>${f ? '★' : '☆'}</button></div>`; }).join('')}</div></div>`;
}
let pickH = null;   // das Fenster wird wiederverwendet: nur der letzte Auswahl-Handler darf laufen
function bindPick(b, cid, sel, onChange) {
  if (pickH) b.removeEventListener('click', pickH);
  b.addEventListener('click', pickH = e => {
    const i = e.target.closest('[data-pk]'), f = e.target.closest('[data-pf]'); if (!i && !f) return;
    const id = (i || f).dataset[i ? 'pk' : 'pf'];
    if (i) { sel.skip = sel.skip.includes(id) ? sel.skip.filter(x => x !== id) : [...sel.skip, id]; sel.focus = sel.focus.filter(x => !sel.skip.includes(x)); }
    else sel.focus = sel.focus.includes(id) ? sel.focus.filter(x => x !== id) : [...sel.focus, id];
    const ds = decks(cid).filter(d => d.cards.length); if (sel.skip.length >= ds.length) { sel.skip = sel.skip.filter(x => x !== id); toast('Mindestens eine Einheit muss dabei sein.'); }
    const settle = fx.move.glide($('.plan-pick', b)); $('.plan-pick', b).outerHTML = pickHtml(cid, sel.skip, sel.focus); settle(); onChange && onChange();
  });
}
function pickSheet() {
  const c = course(), pl = planOf(c.id); if (!pl) return;
  const sel = { skip: [...(pl.skip || [])], focus: [...(pl.focus || [])] };
  const b = openSheet(`<p class="label">${esc(c.name)} · 5-Tage-Plan</p><h2>Vokabeln auswählen</h2>${pickHtml(c.id, sel.skip, sel.focus)}<button class="btn big block" id="pkOk">Übernehmen</button>`);
  bindPick(b, c.id, sel);
  $('#pkOk', b).onclick = () => { planSel(c.id, sel.skip, sel.focus); closeSheet(); const n = planOf(c.id); toast(`Plan: ${n.total} Wörter, heute ${n.todo.length} neue.`); render(); };
}
function planSheet() {
  const c = course(), sel = { skip: [...(PLAN_SKIP[c.id] || [])], focus: [] }, noun = c.kind === 'qa' ? 'Aufgaben' : 'Wörter';
  const fresh = () => cardsOf(c.id).filter(x => isNew(x) && !sel.skip.includes(x.deck)).length; let n = fresh();
  const b = openSheet(`<p class="label">${esc(c.name)}</p><h2>In 5 Tagen alles lernen</h2><p class="muted">Noch ${n} neue ${noun}. Jeden Tag kommt eine feste Portion dran, gedacht sind etwa ${PLAN_MIN} Minuten am Tag. In jeder Runde übst du zuerst mit Zuordnen, Hören und Sätze bauen, geschrieben wird erst ganz am Schluss. Den Modus kannst du für jede Runde wechseln.</p>
    ${pickHtml(c.id, sel.skip, sel.focus)}<div class="fld"><span>Wie viele Tage?</span><div class="chips" id="pDays"><button class="chip on" data-v="5">5 Tage, ${Math.ceil(n / 5)} pro Tag</button><button class="chip" data-v="6">6 Tage, ${Math.ceil(n / 6)} pro Tag</button></div></div>
    <div class="rounds">${Object.entries(MODES).map(([k, t]) => `<button class="round" data-m="${k}">${ic(k === 'kurz' ? 'bolt' : k === 'mittel' ? 'path' : 'flame')}<span><b>${t} · etwa ${k === 'kurz' ? '2 bis 3' : k === 'mittel' ? 5 : 8} Minuten pro Runde</b><small>${MODE_TXT[k].split(': ')[1]}</small></span>${ic('back', 'chev')}</button>`).join('')}</div>`);
  let days = 5;
  bindPick(b, c.id, sel, () => { n = fresh(); const cs = $$('#pDays .chip', b); cs[0].textContent = `5 Tage, ${Math.ceil(n / 5)} pro Tag`; cs[1].textContent = `6 Tage, ${Math.ceil(n / 6)} pro Tag`; });
  b.addEventListener('click', e => { const dchip = e.target.closest('#pDays .chip'); if (dchip) { days = +dchip.dataset.v; $$('#pDays .chip', b).forEach(x => x.classList.toggle('on', x === dchip)); return; } const r = e.target.closest('[data-m]'); if (!r) return; planStart(c.id, r.dataset.m, days, sel.skip, sel.focus); closeSheet(); startSession({ kind: 'plan' }); });
}
// Ganzen Stoff eines Fachs gemischt abfragen, auf Wunsch nur ein Teil davon
function allSheet() {
  const c = course(), n = cardsOf(c.id).length, noun = c.kind === 'qa' ? 'Aufgaben' : 'Wörter';
  const opt = (k, t, s) => `<button class="round" data-all="${k}">${ic('book')}<span><b>${t}</b><small>${s}</small></span>${ic('back', 'chev')}</button>`;
  const b = openSheet(`<p class="label">${esc(c.name)}</p><h2>Ganzen Stoff abfragen</h2><p class="muted">Ladora fragt dich quer durch alle Einheiten, bunt gemischt. Was du noch nicht kennst, kommt als Auswahl.</p>
    <div class="rounds">${n > 20 ? opt(20, '20 Aufgaben', 'Gemischt, etwa 5 Minuten') : ''}${n > 40 ? opt(40, '40 Aufgaben', 'Gemischt, etwa 10 Minuten') : ''}${opt(0, `Alles (${n} ${noun})`, 'Der komplette Stoff wie bei einer Prüfung')}</div>`);
  b.addEventListener('click', e => { const r = e.target.closest('[data-all]'); if (!r) return; closeSheet(); startSession({ kind: 'all', n: +r.dataset.all }); });
}
$('#goBtn').addEventListener('click', roundSheet);
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (!g) return; e.preventDefault();
  const k = g.dataset.go;
  if (k === 'rounds') roundSheet(); else if (k === 'all') allSheet(); else if (k === 'node') startSession({ kind: 'node', deck: g.dataset.deck, i: +g.dataset.i }); else startSession({ kind: k });
});

/* ---------- Erster Start ---------- */
// Die Einführung (onboard.js) fragt Name, Fach, Tagesziel und Aussehen ab. Im Profil lässt sie sich nochmal ansehen.
function welcome() {
  if (location.hash && location.hash !== '#heute') location.hash = '#heute';
  startOnboarding({ apply: applyStyle, done: start => { render(); fx.mascot.react('wave'); if (start && (nextLesson() || cardsOf(S.prefs.course).length)) startSession({ kind: 'auto' }); } });
}

/* ---------- Heute ---------- */
const nodeName = n => n.k === 'lesson' ? 'Lektion ' + n.n : n.k === 'review' ? 'Wiederholung' : 'Test';
const upcoming = cid => S.goals.filter(g => g.course === cid && isoToDay(g.date) >= dayNo()).sort((a, b) => a.date < b.date ? -1 : 1)[0];
const lastGoal = cid => S.goals.filter(g => g.course === cid && isoToDay(g.date) < dayNo()).sort((a, b) => a.date < b.date ? 1 : -1)[0];   // abgelaufen: bleibt sichtbar, bis ein neuer Termin steht
function vHome(v) {
  const c = course(), cid = c.id, st = stats(cid), nx = nextLesson(cid), goal = upcoming(cid), gi = goal ? goalInfo(goal) : null, old = goal ? null : lastGoal(cid);
  const me = S.prefs.me, t = xpToday(), g = S.prefs.goal;
  const later = S.goals.filter(x => x.course === cid && x !== goal && isoToDay(x.date) >= dayNo()).sort((a, b) => a.date < b.date ? -1 : 1);
  const date = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  const hw = S.hw.filter(h => h.course === cid || !h.course);
  const sq = gi ? Math.min(Math.max(gi.perDay, 1), 12) : 0;
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); const x = S.days[iso(d)] || 0; return { l: d.toLocaleDateString('de-DE', { weekday: 'short' }).slice(0, 2), x, on: i === 6 }; });
  const gl = c.kind === 'lang' ? GAMES : GAMES.filter(g => g.id !== 'hoeren'), game = gl[dayNo() % gl.length];
  const todo = [];
  if (nx) todo.push({ id: 'lesson', icon: 'path', t: `${nx.deck.title}: ${nodeName(nx.node)}`, s: nx.node.k === 'lesson' ? `${nx.node.b - nx.node.a} neue ${deckKind(nx.deck) === 'qa' ? 'Aufgaben' : nx.deck.sent ? 'Sätze' : 'Wörter'}` : nx.node.k === 'review' ? 'Die letzten Lektionen gemischt' : 'Alles aus dieser Einheit', go: 'auto' });
  const pln = planOf(cid); if (pln) todo.unshift({ id: 'plan', icon: 'flame', t: `5-Tage-Plan: Tag ${Math.min(pln.day, pln.days)} von ${pln.days}`, s: (pln.todo.length ? `Heute noch ${pln.todo.length} neue` : 'Heutige Portion geschafft') + ` · ${Math.round(timeToday() / 60)} von ${PLAN_MIN} Minuten`, go: 'plan' });
  if (st.due) todo.push({ id: 'review', icon: 'repeat', t: 'Wiederholen', s: `${st.due} ${st.due === 1 ? 'Karte ist' : 'Karten sind'} heute fällig`, go: 'review' });
  todo.push({ id: 'game', icon: 'game', t: `Spiel: ${game.name}`, s: game.sub, href: '#' + game.id });
  if (c.kind === 'lang') todo.push({ id: 'call', icon: 'phone', t: 'Kurz telefonieren', s: 'Zwei Minuten sprechen üben', href: '#anruf' });
  if (cid === 'es') todo.push({ id: 'gram', icon: 'abc', t: 'Verben konjugieren', s: 'tener, ser, estar, -ar/-er/-ir, mi/su, gustar', href: '#verben' });
  v.innerHTML = `
  <section class="hero">
    <div class="hello">
      <p class="kicker">${esc(date)}</p>
      <h1>${esc(c.hello)}${me ? `, <span class="swash">${esc(me)}${brush(3, 'var(--acc)', 260, 40)}</span>` : ''}!</h1>
      ${chipsCourses()}
    </div>
    <div class="stage hero-stage" data-mascot="duo" aria-hidden="true"></div>
  </section>
  ${cid === 'es' ? (() => { const ti = testInfo(); return `<a class="x-banner x-home" href="#test">${ic('flame')}<span><b>Test in 2 Tagen${ti.started ? ` · Tag ${Math.min(ti.day, 3)}` : ''}</b><small>${ti.started ? `${ti.done} von ${ti.total} Schritten geschafft. Hier geht es weiter.` : 'Familie, Personen, ser/estar, gustar, Fragewörter: alles erklärt, mit Probetest'}</small></span>${ic('back', 'chev')}</a>`; })() : ''}
  <div class="cols"><div class="col-a">
  ${gi ? `<section class="card goal">
    <div class="goal-top"><div><p class="label">Dein Ziel</p><h2>${esc(goal.title)}</h2><p class="muted">${esc(fmtDate(goal.date))}</p><button class="link" data-goal="${esc(goal.id)}">Termin ändern</button></div>
      <button class="count" data-goal="${esc(goal.id)}" aria-label="Noch ${gi.days} ${gi.days === 1 ? 'Tag' : 'Tage'}, Termin ändern"><b class="dot-num">${gi.days}</b><span>${gi.days === 1 ? 'Tag' : 'Tage'}</span></button></div>
    <div class="meter big" role="img" aria-label="${gi.sure} von ${gi.words} Wörtern gelernt"><i style="width:${Math.max(gi.words ? gi.sure / gi.words * 100 : 0, 1.5)}%"></i></div>
    <div class="goal-row"><span><b>${gi.sure}</b> von ${gi.words} Wörtern gelernt</span><span><b>${gi.done}</b> von ${gi.total} Lektionen</span></div>
    ${gi.left > 0 ? `<div class="today"><span class="hand">Für heute</span><div class="squares" role="img" aria-label="${gi.today} von ${gi.perDay} Lektionen heute">${[...Array(sq)].map((_, i) => `<i class="${i < gi.today ? 'on' : ''}"></i>`).join('')}</div><span class="muted">${Math.min(gi.today, gi.perDay)} von ${gi.perDay} Lektionen</span></div>` : `<p class="hand">Alles durch. Jetzt nur noch wiederholen!</p>`}
    <button class="btn big block" data-go="rounds">${ic('play')}<span>${nx ? 'Weiterlernen' : 'Wiederholen'}</span></button>
    ${later.length ? `<p class="goal-old">Danach: ${later.slice(0, 3).map(x => `<button class="link" data-goal="${esc(x.id)}">${esc(x.title)}, ${esc(fmtShort(x.date))}</button>`).join(' · ')}</p>` : ''}
  </section>` : `<section class="card goal">
    <p class="label">${esc(c.name)}</p><h2>${nx ? esc(nx.deck.title) + ': ' + nodeName(nx.node) : st.total ? 'Alles geschafft' : 'Noch keine Einheit'}</h2>
    <p class="muted">${st.total ? `${st.seen} von ${st.total} ${c.kind === 'qa' ? 'Aufgaben' : 'Wörtern'} gelernt, ${st.sure} sitzen sicher.` : 'Lade ein Blatt hoch oder leg eine eigene Einheit an.'}</p>
    ${st.total ? `<div class="meter big"><i style="width:${Math.max(st.seen / st.total * 100, 1.5)}%"></i></div><button class="btn big block" data-go="rounds">${ic('play')}<span>${nx ? 'Weiterlernen' : 'Wiederholen'}</span></button>` : `<a class="btn big block" href="#upload">${ic('upload')}<span>Blatt hochladen</span></a>`}
    ${st.total ? (old ? `<p class="goal-old">Dein Termin „${esc(old.title)}“ war am ${esc(fmtDate(old.date))}. <button class="link" data-goal="${esc(old.id)}">Neuen Termin setzen</button></p>` : `<p class="goal-old">Steht ein Test oder eine Schularbeit an? <button class="link" data-goal="new">Ziel mit Termin setzen</button></p>`) : ''}
  </section>`}
  <section class="block">
    <h3 class="sec">Heute dran</h3>
    <div class="plan">${todo.map(x => `<a ${x.href ? `href="${x.href}"` : `href="#lektion" data-go="${x.go}"`} class="${isDone(x.id) ? 'done' : ''}"><span class="p-ic">${ic(isDone(x.id) ? 'check' : x.icon)}</span><span class="p-t"><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span>${ic('back', 'chev')}</a>`).join('')}</div>
  </section>
  <section class="block">
    <div class="quick">${c.kind === 'qa' && cardsOf(c.id).length ? `<a href="#stoff">${ic('speaker')}<b>Alles erklären lassen</b><small>${tourPos(c.id) ? 'Weiter, wo du warst' : `Vorgelesen, etwa ${tourMinutes(c.id)} Min.`}</small></a>` : ''}<a href="#mischen">${ic('grid')}<b>Alles mischen</b><small>Fächer wie in der Schule</small></a><a href="#upload">${ic('upload')}<b>Blatt hochladen</b><small>Foto, PDF oder Text</small></a><a href="#vokabeln">${ic('book')}<b>Vokabeln</b><small>${st.total} ${c.kind === 'qa' ? 'Aufgaben' : 'Wörter'}</small></a>${c.kind === 'qa' && st.total ? `<a href="#" data-go="all">${ic('book')}<b>Ganzen Stoff abfragen</b><small>Alle ${st.total} Aufgaben gemischt</small></a>` : ''}${cid === 'es' ? `<a href="#verben">${ic('abc')}<b>Verben &amp; Grammatik</b><small>Konjugieren üben</small></a>` : ''}</div>
  </section>
  </div><div class="col-b">
  <section class="block week-box">
    <h3 class="sec">Diese Woche</h3>
    <div class="card week">
      <div class="bigs"><div class="bign s1"><b class="dot-num">${streak()}</b><span>${streak() === 1 ? 'Tag' : 'Tage'} am Stück</span></div><div class="bign s2"><b class="dot-num" id="tXp">${t}</b><span>von ${g} XP heute</span></div></div>
      <div class="meter" role="img" aria-label="${t} von ${g} XP heute"><i style="width:${Math.min(100, t / g * 100)}%"></i></div>
      <div class="days">${days.map(d => `<div class="day ${d.on ? 'on' : ''} ${d.x ? 'has' : ''}"><i style="--h:${Math.min(1, d.x / g)}"></i><span>${d.l}</span></div>`).join('')}</div>
    </div>
  </section>
  <section class="block">
    <h3 class="sec">Hausübungen <button class="link" id="hwAdd">Neu</button></h3>
    <div class="hw">${hw.length ? hw.map(h => `<div class="hw-row ${h.done ? 'done' : ''}" data-hw="${esc(h.id)}"><button class="tick" aria-label="${h.done ? 'Als offen markieren' : 'Als erledigt markieren'}" aria-pressed="${!!h.done}">${ic('check')}</button><button class="hw-t"><b>${esc(h.title)}</b>${h.detail ? `<small>${esc(h.detail)}</small>` : ''}${h.due ? `<small class="due">${ic('clock')}Bis ${esc(fmtShort(h.due))}</small>` : ''}</button></div>`).join('') : `<p class="empty">Keine Hausübung offen. Beim Hochladen eines Blatts erkenne ich sie automatisch.</p>`}</div>
  </section>
  </div></div>`;
  v.addEventListener('click', e => {
    const row = e.target.closest('[data-hw]');
    if (row && e.target.closest('.tick')) { const h = S.hw.find(x => x.id === row.dataset.hw); if (!h) return; h.done = !h.done; touch(); row.classList.toggle('done', h.done); if (h.done) { sfx.ok(); fx.mascot.react('happy'); const r = row.getBoundingClientRect(); confetti(30, r.left + 30, r.top); } return; }
    if (row && e.target.closest('.hw-t')) return hwSheet(S.hw.find(x => x.id === row.dataset.hw));
    if (e.target.closest('#hwAdd')) return hwSheet(null);
    const gb = e.target.closest('[data-goal]'); if (gb) goalSheet(gb.dataset.goal === 'new' ? null : S.goals.find(x => x.id === gb.dataset.goal));
  });
}
function hwSheet(h) {
  const b = openSheet(`<p class="label">Hausübung</p><h2>${h ? 'Bearbeiten' : 'Neue Hausübung'}</h2>
    <label class="fld"><span>Was ist zu tun?</span><input class="field" id="hT" maxlength="80" value="${esc(h ? h.title : '')}" placeholder="z. B. Buch S. 42, Übung 3" autofocus></label>
    <label class="fld"><span>Notiz</span><input class="field" id="hD" maxlength="140" value="${esc(h ? h.detail || '' : '')}"></label>
    <label class="fld"><span>Bis wann?</span><input class="field" id="hDue" type="date" value="${esc(h ? h.due || '' : '')}"></label>
    <div class="row">${h ? `<button class="btn ghost" id="hDel">Löschen</button>` : `<button class="btn ghost" data-close>Abbrechen</button>`}<button class="btn" id="hOk">Speichern</button></div>`);
  $('#hOk', b).onclick = () => {
    const title = $('#hT', b).value.trim(); if (!title) { toast('Schreib kurz dazu, was zu tun ist.'); nope($('#hT', b)); return; }
    const x = { title, detail: $('#hD', b).value.trim(), due: $('#hDue', b).value || '' };
    if (h) Object.assign(h, x); else S.hw.push({ id: uid('hw'), course: S.prefs.course, done: false, ...x });
    touch(); closeSheet(); render();
  };
  const del = $('#hDel', b); if (del) del.onclick = () => { S.hw = S.hw.filter(x => x !== h); touch(); closeSheet(); render(); };
}
// Lernziel anlegen oder ändern: Name, Termin und welche Einheiten bis dahin sitzen sollen
function goalSheet(g) {
  const c = course(), ds = decks(c.id), fresh = !g, past = !!g && isoToDay(g.date) < dayNo();
  const pick = new Set(g ? g.decks.filter(id => ds.some(d => d.id === id)) : ds.filter(d => doneOf(d) < nodes(d).length).map(d => d.id));
  const d0 = new Date(); d0.setDate(d0.getDate() + 7);
  const b = openSheet(`<p class="label">Lernziel · ${esc(c.name)}</p><h2>${fresh ? 'Ziel mit Termin' : past ? 'Neuen Termin setzen' : 'Ziel anpassen'}</h2><p class="lead">Aus dem Termin rechne ich aus, wie viele Lektionen du pro Tag brauchst.</p>
    <label class="fld"><span>Wofür lernst du?</span><input class="field" id="gT" maxlength="60" value="${esc(g ? g.title : '')}" placeholder="z. B. Vokabeltest Unidad 3"></label>
    <label class="fld"><span>Wann ist es so weit?</span><input class="field" id="gD" type="date" min="${iso(new Date())}" value="${esc(g && !past ? g.date : iso(d0))}"></label>
    <div class="fld"><span>Was kommt dran?</span>${ds.length ? `<div class="chips wrap" id="gU">${ds.map(d => `<button class="chip ${pick.has(d.id) ? 'on' : ''}" data-d="${esc(d.id)}" aria-pressed="${pick.has(d.id)}">${esc(d.title)}</button>`).join('')}</div>` : `<p class="muted small">In diesem Kurs gibt es noch keine Einheit. Lade zuerst ein Blatt hoch.</p>`}</div>
    <div class="row">${fresh ? `<button class="btn ghost" data-close>Abbrechen</button>` : `<button class="btn ghost danger" id="gDel">Ziel entfernen</button>`}<button class="btn" id="gOk">Speichern</button></div>`, { tall: true });
  const gu = $('#gU', b); if (gu) gu.addEventListener('click', e => { const ch = e.target.closest('.chip'); if (!ch) return; const id = ch.dataset.d; pick.has(id) ? pick.delete(id) : pick.add(id); ch.classList.toggle('on', pick.has(id)); ch.setAttribute('aria-pressed', pick.has(id)); });
  $('#gOk', b).onclick = () => {
    const title = $('#gT', b).value.trim(), date = $('#gD', b).value;
    if (!title) { toast('Gib dem Ziel einen Namen.'); nope($('#gT', b)); return; }
    if (!date || isoToDay(date) < dayNo()) { toast('Der Termin muss heute oder später sein.'); nope($('#gD', b)); return; }
    if (!pick.size) { toast('Wähle mindestens eine Einheit aus.'); nope($('#gU', b)); return; }
    const sel = ds.filter(d => pick.has(d.id)).map(d => d.id);
    if (g) Object.assign(g, { title, date, decks: sel }); else S.goals.push({ id: 'g-' + Date.now().toString(36), course: c.id, title, date, decks: sel });
    touch(); closeSheet(); render(); toast(fresh ? 'Ziel gesetzt. Ich teile die Lektionen auf die Tage auf.' : 'Gespeichert.');
  };
  const del = $('#gDel', b); if (del) del.onclick = async () => { if (await confirmSheet('Ziel entfernen?', `„${g.title}“ wird entfernt. Dein Lernfortschritt bleibt erhalten.`, 'Entfernen')) { S.goals = S.goals.filter(x => x !== g); touch(); render(); } };
}

/* ---------- Lernpfad ---------- */
const PAL = [['#ff5fa2', '#d93d80', '#1d1a26'], ['#3cc3e0', '#1590ad', '#1d1a26'], ['#ffc233', '#e09a00', '#1d1a26'], ['#a48bff', '#6a49d8', '#1d1a26'], ['#3fcf9a', '#1c9a6b', '#1d1a26'], ['#ff8a6b', '#dd5636', '#1d1a26']];   // Farbe, getrockneter Rand, Schrift darauf
const hashN = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h % 9973; };
const openUnits = new Set(); let openInit = '', pathStay = false;
// Bei Fragen reicht die erste, sauber am Wortende gekürzt
const cutWords = (t, n) => t.length <= n ? t : t.slice(0, n + 1).replace(/[\s,;:(–-]*\s\S*$/, '') + ' …';
const preview = (d, n) => n.k === 'lesson' ? deckKind(d) === 'qa' ? cutWords(d.cards[n.a].f, 46) : d.cards.slice(n.a, n.b).slice(0, 2).map(c => solution(c.f).split(' / ')[0]).join('\u00a0· ') : n.k === 'review' ? 'Wiederholung' : 'Test';
function vPath(v) {
  const c = course(), cid = c.id, ds = decks(cid), nx = nextLesson(cid), mono = S.prefs.style === 'mono', st = stats(cid);
  if (openInit !== cid) { openUnits.clear(); if (nx) openUnits.add(nx.deck.id); else if (ds[0]) openUnits.add(ds[0].id); openInit = cid; }
  const ink = theme() === 'dark' ? '#f3eee6' : '#1d1a26';
  let lastGroup = null, html = '';
  ds.forEach((d, di) => {
    const ns = nodes(d), done = doneOf(d), open = openUnits.has(d.id), [col, edge, uink] = PAL[di % PAL.length], seed = hashN(d.id), isNext = nx && nx.deck.id === d.id;
    const g = d.group || 'Beispiele';
    if (g !== lastGroup) { html += `<h2 class="group"><span>${esc(g)}</span></h2>`; lastGroup = g; }
    const meta = [d.tag, `${d.cards.length} ${deckKind(d) === 'qa' ? 'Aufgaben' : d.sent ? 'Sätze' : 'Wörter'}`].filter(Boolean).join(' · ');
    let body = '';
    if (open && mono) {
      body = `<ol class="tl">${ns.map((n, i) => { const s = i < done ? 'done' : i === done ? 'now' : 'todo'; return `<li class="${s}"><button class="tl-row" data-i="${i}"><i class="dot"></i><b>${nodeName(n)}</b><span>${esc(n.k === 'lesson' ? preview(d, n) : n.k === 'review' ? 'Letzte Lektionen gemischt' : 'Alles aus dieser Einheit')}</span><em>${s === 'done' ? ic('check') : s === 'now' ? 'Start' : ''}</em></button></li>`; }).join('')}</ol>`;
    } else if (open) {
      const W = 340, step = 98, top = 96, amp = 78, pts = ns.map((n, i) => [W / 2 + Math.sin(i * .92 + seed % 5) * amp, top + i * step]);
      const H = top + (ns.length - 1) * step + 96, cur = Math.min(done, ns.length - 1);
      body = `<div class="trail-box" style="height:${H}px"><svg class="trail" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
          <path d="${trail(pts)}" fill="none" stroke="${ink}" stroke-width="2.2" stroke-dasharray="2 9" stroke-linecap="round" opacity=".5"/>
          ${done > 0 ? `<path d="${trail(pts.slice(0, Math.min(done, ns.length - 1) + 1))}" fill="none" stroke="${col}" stroke-width="9" stroke-linecap="round" opacity=".55"/><path d="${trail(pts.slice(0, Math.min(done, ns.length - 1) + 1))}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" transform="translate(3 2)" opacity=".8"/>` : ''}
        </svg>
        ${ns.map((n, i) => {
          const s = i < done ? 'done' : i === done ? 'now' : 'todo', [x, y] = pts[i], big = s === 'now', size = big ? 104 : n.k === 'lesson' ? 76 : 86, left = x < W / 2;
          const inner = s === 'done' ? ic('check') : n.k === 'lesson' ? `<b>${n.n}</b>` : ic(n.k === 'review' ? 'repeat' : 'trophy');
          return `<button class="node ${s} k-${n.k}" data-i="${i}" style="left:${x}px;top:${y}px;--s:${size}px" aria-label="${esc(nodeName(n))}, ${s === 'done' ? 'erledigt' : s === 'now' ? 'als Nächstes dran' : 'noch offen'}">${blot(seed + i * 13, { size, color: col, edge, ink, state: s === 'todo' ? 'todo' : 'open', drip: s !== 'todo' && (i + seed) % 3 !== 1 })}<span class="n-in">${inner}</span></button>
            ${big && isNext ? `<span class="n-start ${left ? 'r' : 'l'}" style="left:${x}px;top:${y}px">Start</span><div class="stage path-stage ${left ? 'r' : 'l'}" data-mascot="ladore" style="top:${y}px" aria-hidden="true"></div>` : `<span class="n-lab ${left ? 'r' : 'l'}" style="top:${y}px;${left ? `left:${x + size / 2 + 6}px` : `right:${W - x + size / 2 + 6}px`}">${esc(preview(d, n))}</span>`}`;
        }).join('')}</div>`;
    }
    html += `<section class="unit ${open ? 'open' : ''} ${done >= ns.length ? 'complete' : ''}" data-deck="${esc(d.id)}" style="--u:${col};--u-d:${edge};--u-ink:${uink}">
      <button class="unit-head" aria-expanded="${open}">${mono ? '' : brush(seed, col, 620, 70, done >= ns.length ? .5 : 1, true)}<span class="u-no dot-num">${String(di + 1).padStart(2, '0')}</span><span class="u-t"><b>${esc(d.title)}</b><small>${esc(meta)}</small></span><span class="u-pr">${done >= ns.length ? ic('check') : `<b>${done}</b>/${ns.length}`}</span>${ic('back', 'chev')}</button>
      ${body ? `<div class="unit-body">${body}</div>` : ''}</section>`;
  });
  v.innerHTML = `<section class="page-head"><p class="kicker">${st.seen} von ${st.total} Karten gelernt</p><h1>Lern<span class="swash">pfad${brush(9, 'var(--acc)', 200, 40)}</span></h1>${chipsCourses()}</section>
    <div class="path">${html || `<div class="card"><h2>Noch keine Einheit</h2><p class="muted">Für ${esc(c.name)} gibt es noch nichts. Lade ein Blatt hoch oder leg unter Vokabeln eine eigene Einheit an.</p><a class="btn" href="#upload">${ic('upload')}<span>Blatt hochladen</span></a></div>`}</div>`;
  v.addEventListener('click', e => {
    const u = e.target.closest('.unit'); if (!u) return; const d = deckById(u.dataset.deck); if (!d) return;
    if (e.target.closest('.unit-head')) {
      // Der angetippte Kopf bleibt genau dort, wo der Finger ist. Reicht die Seite danach nicht mehr so weit, wird unten Platz gelassen.
      const y = u.getBoundingClientRect().top; openUnits.has(d.id) ? openUnits.delete(d.id) : openUnits.add(d.id);
      pathStay = true; try { render(); } finally { pathStay = false; }
      const nu = $(`.unit[data-deck="${CSS.escape(d.id)}"]`, view); if (!nu) return;
      const want = scrollY + nu.getBoundingClientRect().top - y, max = document.documentElement.scrollHeight - innerHeight;
      if (want > max) view.style.minHeight = (view.offsetHeight + want - max) + 'px';
      scrollTo({ top: Math.max(0, want), behavior: 'instant' }); return;
    }
    const n = e.target.closest('[data-i]'); if (n) nodeSheet(d, +n.dataset.i);
  });
  const now = $('.node.now', v); if (!pathStay && now && nx && nx.i > 2) setTimeout(() => now.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' }), 250);
}
function nodeSheet(d, i) {
  const ns = nodes(d), n = ns[i], done = doneOf(d), s = i < done ? 'done' : i === done ? 'now' : 'todo', qa = deckKind(d) === 'qa';
  const cs = n.k === 'lesson' ? d.cards.slice(n.a, n.b) : [];
  openSheet(`<p class="label">${esc(d.title)}${d.tag ? ' · ' + esc(d.tag) : ''}</p><h2>${nodeName(n)}</h2>
    ${n.k === 'lesson' ? `<ul class="words">${cs.map(c => `<li><b>${esc(qa ? c.f : solution(c.f))}</b><span>${esc(c.b)}</span></li>`).join('')}</ul>` : `<p class="lead">${n.k === 'review' ? 'Die Wörter der letzten Lektionen kommen gemischt dran. Was wackelt, zuerst.' : qa ? 'Alles aus dieser Einheit kommt dran. Danach weißt du, was sitzt.' : 'Alles aus dieser Einheit kommt gemischt dran: erkennen, hören, bauen. Die kurzen Wörter schreibst du am Schluss.'}</p>`}
    ${s === 'todo' ? `<p class="muted small">Du kannst vorspringen. Die Lektionen davor gelten dann als erledigt.</p>` : ''}
    <button class="btn big block" data-go="node" data-deck="${esc(d.id)}" data-i="${i}">${ic('play')}<span>${s === 'done' ? 'Nochmal üben' : s === 'now' ? 'Starten' : 'Hier starten'}</span></button>`);
}

/* ---------- Vokabeln ---------- */
let vq = '', vf = 'alle'; const vOpen = new Set(); let vInit = '';
const FILTERS = [['alle', 'Alle'], ['neu', 'Neu'], ['faellig', 'Fällig'], ['wackelig', 'Wackelig'], ['sicher', 'Sicher']];
const passF = c => vf === 'alle' || (vf === 'neu' && isNew(c)) || (vf === 'faellig' && isDue(c)) || (vf === 'wackelig' && !isNew(c) && (P(c.id)[0] < 2 || missedLately(c))) || (vf === 'sicher' && isSure(c));
function vVocab(v) {
  const c = course(), cid = c.id, st = stats(cid), noun = c.kind === 'qa' ? 'Aufgaben' : 'Wörter';
  if (vInit !== cid) { vOpen.clear(); const nx = nextLesson(cid); if (nx) vOpen.add(nx.deck.id); vInit = cid; vq = ''; vf = 'alle'; }
  v.innerHTML = `<section class="page-head"><p class="kicker">${st.total} ${noun}, ${st.sure} sitzen sicher, ${st.due} fällig</p><h1>Voka<span class="swash">beln${brush(5, 'var(--acc)', 200, 40)}</span></h1>${chipsCourses()}</section>
    <div class="tools"><label class="search">${ic('search')}<input id="vq" type="search" placeholder="Wort oder Bedeutung suchen" value="${esc(vq)}" autocomplete="off" aria-label="Suchen"></label><button class="btn" id="vPractice">${ic('bolt')}<span>Gezielt üben</span></button></div>
    <div class="chips filters" role="tablist" aria-label="Filter">${FILTERS.map(([k, n]) => `<button class="chip ${k === vf ? 'on' : ''}" data-f="${k}">${n}</button>`).join('')}</div>
    <div id="vlist"></div>
    <div class="row left"><button class="btn ghost" id="vNew">${ic('plus')}<span>Eigene Einheit</span></button></div>`;
  const list = $('#vlist', v);
  // Beim Suchen, Filtern und Auf- und Zuklappen rückt nur nach, was sich geändert hat
  const draw = () => { const settle = fx.move.glide(list); paint(); settle(); };
  function paint() {
    const q = vq.trim().toLowerCase(); let any = false; list.style.minHeight = '';
    list.innerHTML = decks(cid).map(d => {
      const qa = deckKind(d) === 'qa', cs = d.cards.filter(x => passF(x) && (!q || x.f.toLowerCase().includes(q) || x.b.toLowerCase().includes(q)));
      if ((q || vf !== 'alle') && !cs.length) return '';
      any = true; const open = q || vf !== 'alle' ? true : vOpen.has(d.id), seen = d.cards.filter(x => !isNew(x)).length;
      return `<section class="vdeck ${open ? 'open' : ''}" data-deck="${esc(d.id)}"><button class="vdeck-head" aria-expanded="${!!open}"><span class="u-t"><b>${esc(d.title)}</b><small>${esc([d.tag, `${seen} von ${d.cards.length} gelernt`].filter(Boolean).join(' · '))}</small></span><span class="mini-meter"><i style="width:${d.cards.length ? seen / d.cards.length * 100 : 0}%"></i></span>${ic('back', 'chev')}</button>
        ${open ? `<div class="vdeck-body"><div class="vdeck-acts"><button class="link" data-act="practice">Diese Einheit üben</button>${d.fixed ? `<button class="link" data-act="hide">Ausblenden</button>` : `<button class="link" data-act="add">Wort hinzufügen</button><button class="link" data-act="del">Löschen</button>`}</div>
          ${cs.map(x => `<button class="vrow" data-c="${esc(x.id)}"><span class="lvl" data-l="${isNew(x) ? 'n' : P(x.id)[0]}" aria-hidden="true"></span><b>${esc(qa ? x.f : solution(x.f))}</b><span>${esc(x.b)}</span></button>`).join('') || '<p class="empty">Hier ist noch nichts drin.</p>'}</div>` : ''}</section>`;
    }).join('') || '';
    if (!any) list.innerHTML = `<p class="empty">${q || vf !== 'alle' ? 'Dazu habe ich nichts gefunden.' : `Für ${esc(c.name)} gibt es noch keine ${noun}. Lade ein Blatt hoch oder leg eine eigene Einheit an.`}</p>`;
  }
  paint();
  $('#vq', v).addEventListener('input', e => { vq = e.target.value; draw(); });
  v.addEventListener('click', async e => {
    const f = e.target.closest('[data-f]'); if (f) { vf = f.dataset.f; $$('.filters .chip', v).forEach(x => x.classList.toggle('on', x === f)); draw(); return; }
    if (e.target.closest('#vPractice')) return practiceSheet();
    if (e.target.closest('#vNew')) return deckSheet();
    const sec = e.target.closest('.vdeck'); if (!sec) return; const d = deckById(sec.dataset.deck); if (!d) return;
    if (e.target.closest('.vdeck-head')) {
      // Wie im Lernpfad: der angetippte Kopf bleibt unter dem Finger, auch wenn die Seite kürzer wird
      const y = sec.getBoundingClientRect().top; vOpen.has(d.id) ? vOpen.delete(d.id) : vOpen.add(d.id); draw();
      const ns = $(`.vdeck[data-deck="${CSS.escape(d.id)}"]`, list); if (!ns) return;
      const want = scrollY + ns.getBoundingClientRect().top - y, max = document.documentElement.scrollHeight - innerHeight;
      if (want > max) list.style.minHeight = (list.offsetHeight + want - max) + 'px';
      scrollTo({ top: Math.max(0, want), behavior: 'instant' }); return;
    }
    const act = e.target.closest('[data-act]');
    if (act) {
      const a = act.dataset.act;
      if (a === 'practice') startSession({ kind: 'cards', ids: [...d.cards].sort((x, y) => P(x.id)[0] - P(y.id)[0]).slice(0, 20).map(x => x.id), title: d.title });
      if (a === 'add') cardSheet(d, null, draw);
      if (a === 'hide' && await confirmSheet('Einheit ausblenden?', `„${d.title}“ verschwindet aus Lernpfad und Vokabeln. Im Profil kannst du sie zurückholen.`, 'Ausblenden')) { removeDeck(d.id); render(); }
      if (a === 'del' && await confirmSheet('Einheit löschen?', `„${d.title}“ mit ${d.cards.length} Karten wird gelöscht. Das lässt sich nicht rückgängig machen.`, 'Löschen')) { removeDeck(d.id); render(); }
      return;
    }
    const row = e.target.closest('.vrow'); if (row) { const card = d.cards.find(x => x.id === row.dataset.c); if (card) cardSheet(d, card, draw); }
  });
}
const LVL = ['neu', 'gerade gelernt', 'wackelig', 'wird besser', 'sitzt gut', 'sitzt sicher'];
function cardSheet(d, card, redraw) {
  const qa = deckKind(d) === 'qa', lang = course(d.course).lang, p = card ? P(card.id) : null, own = !d.fixed;
  if (card && !own) {
    const due = p && !isNew(card) ? p[1] - dayNo() : null;
    const sb = openSheet(`<p class="label">${esc(d.title)}</p><div class="big-word"><h2>${esc(qa ? card.f : solution(card.f))}</h2>${!qa && canSay() ? `<button class="say" data-say="${esc(speakable(card.f))}" data-lang="${lang}" aria-label="Anhören">${ic('speaker')}</button>` : ''}</div>
      <p class="lead">${esc(card.b)}</p>
      ${hintOf(card) ? `<p class="why">${ic('bulb')}<span>Englisch: ${esc(hintOf(card))}</span></p>` : ''}${card.ex ? `<p class="why">${ic('doc')}<span>${esc(card.ex)}${card.exb ? ' ' + esc(card.exb) : ''}</span></p>` : ''}
      <div class="kv"><span>Stand</span><b>${isNew(card) ? 'noch nicht geübt' : LVL[p[0]]}</b><span>Richtig und falsch</span><b>${p[2]} zu ${p[3]}</b><span>Nächste Wiederholung</span><b>${due === null ? 'nach der ersten Lektion' : due <= 0 ? 'heute' : due === 1 ? 'morgen' : `in ${due} Tagen`}</b></div>
      ${altsOf(card).length ? `<div class="fld alts"><span>Zählt bei dir auch als richtig (antippen zum Entfernen)</span><div class="chips wrap">${altsOf(card).map(a => `<button class="chip" data-alt="${esc(a)}">${esc(a)}${ic('x')}</button>`).join('')}</div></div>` : ''}
      <button class="btn big block" data-one="${esc(card.id)}">${ic('bolt')}<span>Diese Karte üben</span></button>`);
    $('[data-one]', sb).onclick = () => { closeSheet(); startSession({ kind: 'cards', ids: [card.id], title: 'Gezielt üben', write: true }); };
    const al = $('.alts', sb); if (al) al.onclick = e => { const a = e.target.closest('[data-alt]'); if (!a) return; dropAlt(card, a.dataset.alt); cardSheet(d, card, redraw); toast('Entfernt. Diese Antwort zählt nicht mehr als richtig.'); };
    return;
  }
  const b = openSheet(`<p class="label">${esc(d.title)}</p><h2>${card ? 'Karte bearbeiten' : 'Neue Karte'}</h2>
    <label class="fld"><span>${qa ? 'Aufgabe' : esc(course(d.course).name)}</span><input class="field" id="cF" maxlength="200" value="${esc(card ? card.f : '')}" autocapitalize="off" autofocus></label>
    <label class="fld"><span>${qa ? 'Lösung' : 'Deutsch'}</span><input class="field" id="cB" maxlength="200" value="${esc(card ? card.b : '')}" autocapitalize="off"></label>
    <label class="fld"><span>${qa ? 'Erklärung' : 'Merkhilfe, z. B. ein englisches Wort'}</span><input class="field" id="cE" maxlength="200" value="${esc(card ? (qa ? card.ex : card.en) : '')}"></label>
    <div class="row">${card ? `<button class="btn ghost" id="cDel">Löschen</button>` : `<button class="btn ghost" data-close>Abbrechen</button>`}<button class="btn" id="cOk">Speichern</button></div>`);
  $('#cOk', b).onclick = () => {
    const f = $('#cF', b).value.trim(), bb = $('#cB', b).value.trim(), e = $('#cE', b).value.trim(); if (!f || !bb) { toast('Beide Seiten brauchen einen Text.'); nope($(f ? '#cB' : '#cF', b)); return; }
    const x = qa ? { f, b: bb, ex: e } : { f, b: bb, en: e };
    if (card) updateCard(d, card.id, x); else addCard(d, x);
    closeSheet(); redraw(); toast('Gespeichert.');
  };
  const del = $('#cDel', b); if (del) del.onclick = () => { removeCard(d, card.id); closeSheet(); redraw(); };
}
// Gezielt üben: Auswahl nach Einheit und Stand
function practiceSheet() {
  const cid = S.prefs.course, ds = decks(cid); let what = 'alle', n = 10, write = false; const pick = new Set(ds.map(d => d.id));
  const b = openSheet(`<p class="label">Gezielt üben</p><h2>Was soll drankommen?</h2>
    <div class="fld"><span>Welche Karten</span><div class="chips wrap" id="pW">${[['alle', 'Alles'], ['fehler', 'Meine Fehler der letzten Tage'], ['faellig', 'Fällige'], ['neu', 'Noch nie geübt']].map(([k, t]) => `<button class="chip ${k === what ? 'on' : ''}" data-k="${k}">${t}</button>`).join('')}</div></div>
    <div class="fld"><span>Aus welchen Einheiten</span><div class="chips wrap" id="pD">${ds.map(d => `<button class="chip on" data-d="${esc(d.id)}">${esc(d.tag && d.fixed && !d.title.includes(d.tag) ? d.title + ' (' + d.tag.replace('Buch ', '') + ')' : d.title)}</button>`).join('')}</div></div>
    <div class="fld two"><div><span>Wie viele</span><div class="chips" id="pN">${[10, 20, 30].map(x => `<button class="chip ${x === n ? 'on' : ''}" data-n="${x}">${x}</button>`).join('')}</div></div><div><span>Wie</span><div class="chips" id="pM"><button class="chip on" data-m="0">Gemischt</button><button class="chip" data-m="1">Nur tippen</button></div></div></div>
    <p class="muted small" id="pInfo"></p><button class="btn big block" id="pGo">${ic('play')}<span>Starten</span></button>`, { tall: true });
  const ids = () => { let cs = cardsOf(cid).filter(c => pick.has(c.deck)); if (what === 'fehler') cs = cs.filter(missedLately); if (what === 'faellig') cs = cs.filter(isDue); if (what === 'neu') cs = cs.filter(isNew); return cs.sort((x, y) => P(x.id)[0] - P(y.id)[0] || P(y.id)[3] - P(x.id)[3]).slice(0, n).map(c => c.id); };
  const upd = () => { const k = ids().length; $('#pInfo', b).textContent = k ? `${k} ${k === 1 ? 'Karte passt' : 'Karten passen'} zu dieser Auswahl.` : 'Zu dieser Auswahl gibt es gerade keine Karten.'; $('#pGo', b).disabled = !k; };
  b.addEventListener('click', e => {
    const c = e.target.closest('.chip'); if (!c) return;
    if (c.dataset.k) { what = c.dataset.k; $$('#pW .chip', b).forEach(x => x.classList.toggle('on', x === c)); }
    if (c.dataset.d) { pick.has(c.dataset.d) ? pick.delete(c.dataset.d) : pick.add(c.dataset.d); c.classList.toggle('on', pick.has(c.dataset.d)); }
    if (c.dataset.n) { n = +c.dataset.n; $$('#pN .chip', b).forEach(x => x.classList.toggle('on', x === c)); }
    if (c.dataset.m) { write = c.dataset.m === '1'; $$('#pM .chip', b).forEach(x => x.classList.toggle('on', x === c)); }
    upd();
  });
  $('#pGo', b).onclick = () => { const list = ids(); closeSheet(); startSession({ kind: 'cards', ids: list, title: 'Gezielt üben', write }); };
  upd();
}
// Eigene Einheit von Hand anlegen
function deckSheet() {
  const c = course();
  const b = openSheet(`<p class="label">${esc(c.name)}</p><h2>Eigene Einheit</h2>
    <label class="fld"><span>Name</span><input class="field" id="dT" maxlength="60" placeholder="z. B. Unidad 3, Essen" autofocus></label>
    <label class="fld"><span>Eine Karte pro Zeile: ${c.kind === 'qa' ? 'Aufgabe = Lösung' : esc(c.name) + ' = Deutsch'}</span><textarea class="field" id="dL" rows="6" autocapitalize="off" spellcheck="false" placeholder="${c.kind === 'qa' ? '7 · 8 = 56' : 'la manzana = der Apfel'}"></textarea></label>
    <p class="muted small" id="dInfo">Du kannst auch eine Liste aus einem anderen Programm einfügen.</p>
    <div class="row"><button class="btn ghost" data-close>Abbrechen</button><button class="btn" id="dOk">Anlegen</button></div>`, { tall: true });
  $('#dL', b).addEventListener('input', e => { const n = parseLines(e.target.value).length; $('#dInfo', b).textContent = n ? `${n} ${n === 1 ? 'Karte erkannt' : 'Karten erkannt'}.` : 'Noch keine Karte erkannt. Trenne beide Seiten mit einem Gleichheitszeichen.'; });
  $('#dOk', b).onclick = () => {
    const title = $('#dT', b).value.trim(), cards = parseLines($('#dL', b).value);
    if (!title) { toast('Gib der Einheit einen Namen.'); nope($('#dT', b)); return; } if (!cards.length) { toast('Trag mindestens eine Karte ein.'); nope($('#dL', b)); return; }
    const d = addDeck({ course: c.id, title, sub: `${cards.length} Karten`, tag: 'Eigene', cards }); vOpen.add(d.id); closeSheet(); render(); toast('Einheit angelegt. Sie steht jetzt auch im Lernpfad.');
  };
}

/* ---------- Profil ---------- */
function vMe(v) {
  const all = cardsOf(null), learned = all.filter(c => !isNew(c)).length, sure = all.filter(isSure).length, hid = Object.keys(S.hidden).length;
  const chips = (id, list, cur) => `<div class="chips" id="${id}">${list.map(([k, t]) => `<button class="chip ${String(k) === String(cur) ? 'on' : ''}" data-v="${k}">${t}</button>`).join('')}</div>`;
  const yes = b => b === null ? 'wird geprüft' : b ? 'bereit' : 'hier nicht verfügbar';
  v.innerHTML = `<section class="page-head"><p class="kicker">Profil und Einstellungen</p><h1>${S.prefs.me ? esc(S.prefs.me) + 's' : 'Dein'} <span class="swash">Profil${brush(4, 'var(--acc)', 200, 40)}</span></h1></section>
    <section class="stats-row"><div class="stat"><b class="dot-num" id="sXp">${xpTotal()}</b><span class="k">XP gesamt</span></div><div class="stat"><b class="dot-num">${streak()}</b><span class="k">Tage am Stück</span></div><div class="stat"><b class="dot-num">${learned}</b><span class="k">Karten gelernt</span></div><div class="stat"><b class="dot-num">${sure}</b><span class="k">Sitzen sicher</span></div></section>
    <section class="block"><h3 class="sec">Ich</h3><div class="card set">
      <label class="fld"><span>Name</span><input class="field" id="mName" maxlength="24" value="${esc(S.prefs.me)}" placeholder="Dein Vorname" autocomplete="given-name"></label>
      <div class="fld"><span>Tagesziel</span>${chips('mGoal', [[20, '20 XP'], [30, '30 XP'], [50, '50 XP'], [100, '100 XP']], S.prefs.goal)}</div>
    </div></section>
    <section class="block"><h3 class="sec">Aussehen</h3><div class="card set">
      <div class="fld"><span>Stil</span><div class="chips"><button class="chip ${S.prefs.style === 'aquarell' ? 'on' : ''}" data-style-set="aquarell">Farbe</button><button class="chip ${S.prefs.style === 'mono' ? 'on' : ''}" data-style-set="mono">Schwarz-Weiß</button></div></div>
      <div class="fld"><span>Hell oder dunkel</span>${chips('mTheme', [['auto', 'Wie das Gerät'], ['light', 'Hell'], ['dark', 'Dunkel']], S.prefs.theme || 'auto')}</div>
    </div></section>
    <section class="block"><h3 class="sec">Lernen</h3><div class="card set">
      <div class="fld"><span>Abfragen</span>${(() => { const fl = COURSES.find(x => x.id === S.prefs.course && x.kind === 'lang') ? course().name : 'Spanisch'; return chips('mDir', [['de', 'Deutsch → ' + fl], ['fl', fl + ' → Deutsch']], S.prefs.dir || 'de'); })()}</div>
      <div class="fld"><span>Sprechtempo beim Vorlesen</span>${chips('mRate', [[.75, 'Sehr langsam'], [.88, 'Langsam'], [1, 'Normal'], [1.15, 'Schnell']], S.prefs.rate)}</div>
      <div class="fld"><span>Nach richtiger Antwort</span>${chips('mFlow', [[1, 'Von selbst weiter'], [0, 'Erst auf Weiter tippen']], S.prefs.flow === false ? 0 : 1)}</div>
      <div class="fld"><span>Akzente (á, ñ)</span>${chips('mStrict', [[0, 'Nachsichtig'], [1, 'Müssen stimmen']], S.prefs.strict ? 1 : 0)}</div>
      <div class="fld"><span>Töne</span>${chips('mSound', [[1, 'An'], [0, 'Aus']], S.prefs.sound ? 1 : 0)}</div>
      <div class="fld"><span>Übersetzung im Anruf</span>${chips('mCap', [[1, 'Anzeigen'], [0, 'Verstecken']], S.prefs.captions ? 1 : 0)}</div>
    </div></section>
    ${aiSource === 'claude' ? '' : `<section class="block" id="kiSet"><h3 class="sec">KI</h3><div class="card set">
      ${sharedAi() ? `<p class="muted small"><b>Die KI ist schon für alle eingerichtet.</b> Du musst nichts tun. Blätter lesen, Merk-Tipps und das Telefonat mit Ladora laufen über einen gemeinsamen Zugang. Ist dessen Kontingent einmal aufgebraucht, kannst du hier einen eigenen Schlüssel aus <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a> eintragen. Er bleibt nur auf diesem Gerät.</p>` : `<p class="muted small">Für Blätter lesen, Merk-Tipps und das Telefonat mit Ladora braucht die App einen Gemini-Schlüssel von Google. Du bekommst ihn kostenlos in <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a>. Er bleibt nur auf diesem Gerät gespeichert und geht direkt an Google.</p>`}
      <label class="fld"><span>${sharedAi() ? 'Eigener Gemini-Schlüssel (freiwillig)' : 'Gemini-Schlüssel'}</span><input class="field" id="mKey" type="password" value="${esc(geminiKey())}" placeholder="AIza…" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
      <details class="adv"><summary>Modell</summary><label class="fld"><span>Modell-ID</span><input class="field" id="mModel" value="${esc(geminiModel())}" placeholder="${DEFAULT_MODEL}" autocapitalize="off" autocorrect="off" spellcheck="false"></label></details>
      <div class="row"><button class="btn ghost" id="mKeyTest" ${geminiKey() || sharedAi() ? '' : 'disabled'}>Testen</button><button class="btn" id="mKeySave">Speichern</button></div>
      <p class="muted small" id="mKeyInfo" aria-live="polite"></p>
    </div></section>`}
    <section class="block"><h3 class="sec">Was hier gerade geht</h3><div class="card set"><div class="kv">
      <span>Fortschritt speichern</span><b data-sync></b>
      <span>Blätter mit KI erkennen</span><b data-cap>${yes(has.sample)}</b>
      <span>KI-Gespräch und Tipps</span><b data-cap>${yes(has.sample)}</b>
      <span>Vorlesen</span><b>${canSay() ? 'bereit' : 'hier nicht verfügbar'}</b>
      <span>Mikrofon</span><b>${yes(has.dictation)}</b></div>
      ${has.dictation ? '' : '<p class="muted small">Dieser Browser kann hier keine Sprache erkennen. Sprechübungen bewertest du dann selbst, im Anruf tippst du oder wählst einen Vorschlag.</p>'}
    </div></section>
    <section class="block"><h3 class="sec">Daten</h3><div class="card set">
      ${hid ? `<button class="btn ghost" id="mRestore">${hid} ausgeblendete ${hid === 1 ? 'Einheit' : 'Einheiten'} zurückholen</button>` : ''}
      <button class="btn ghost" id="mIntro">Einführung nochmal ansehen</button>
      <button class="btn ghost danger" id="mReset">Alles zurücksetzen</button>
    </div></section>`;
  const set = (id, fn) => $('#' + id, v).addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; $$('#' + id + ' .chip', v).forEach(x => x.classList.toggle('on', x === c)); fn(c.dataset.v); touch('prefs'); });
  set('mGoal', x => { S.prefs.goal = +x; updHeader(); });
  set('mTheme', x => { S.prefs.theme = x; fx.move.unveil(applyStyle); });
  set('mRate', x => { S.prefs.rate = +x; if (canSay()) say(course().lang === 'en' ? 'This is how fast I speak.' : 'Así de rápido hablo.', { lang: course().lang === 'en' ? 'en' : 'es', rate: +x }); });
  set('mStrict', x => { S.prefs.strict = x === '1'; });
  set('mFlow', x => { S.prefs.flow = x === '1'; });
  set('mDir', x => { S.prefs.dir = x; toast(x === 'de' ? 'Du siehst jetzt Deutsch und antwortest in der Fremdsprache.' : 'Du siehst jetzt die Fremdsprache und antwortest auf Deutsch.'); });
  set('mSound', x => { S.prefs.sound = x === '1'; if (S.prefs.sound) sfx.ok(); });
  set('mCap', x => { S.prefs.captions = x === '1'; });
  $('#mName', v).addEventListener('change', e => { S.prefs.me = e.target.value.trim().slice(0, 24); touch('prefs'); updHeader(); toast('Gespeichert.'); });
  v.addEventListener('click', e => { if (e.target.closest('[data-style-set]')) setTimeout(() => $$('[data-style-set].chip', v).forEach(c => c.classList.toggle('on', c.dataset.styleSet === S.prefs.style)), 0); });
  const rs = $('#mRestore', v); if (rs) rs.onclick = () => { restoreHidden(); render(); toast('Alle Einheiten sind wieder da.'); };
  $('#mIntro', v).onclick = () => welcome();
  $('#mReset', v).onclick = async () => { if (await confirmSheet('Wirklich alles zurücksetzen?', 'Fortschritt, eigene Einheiten und Hausübungen werden auf diesem Gerät gelöscht. Die mitgelieferten Fächer bleiben.', 'Zurücksetzen')) { await resetAll(); location.reload(); } };
  const kS = $('#mKeySave', v);
  if (kS) {
    const info = $('#mKeyInfo', v), test = async () => {
      info.textContent = 'Ich frage Gemini kurz …';
      try { await testKey(); info.textContent = 'Läuft. Die KI ist bereit.'; sfx.ok(); } catch (e) { info.textContent = aiMsg(e) || 'Das hat nicht geklappt.'; }
    };
    kS.onclick = () => { const k = $('#mKey', v).value.trim(); info.textContent = k ? 'Gespeichert.' : 'Schlüssel entfernt.'; setGeminiKey(k, $('#mModel', v).value); $('#mKeyTest', v).disabled = !k && !sharedAi(); if (k) test(); else info.textContent = sharedAi() ? 'Eigener Schlüssel entfernt. Es gilt wieder der gemeinsame Zugang.' : 'Schlüssel entfernt.'; };
    $('#mKeyTest', v).onclick = test;
  }
  ctx.cleanup(onCaps(() => { $$('[data-cap]', view).forEach(x => x.textContent = yes(has.sample)); const a = document.activeElement; if (route() === 'ich' && !$('#sheet').classList.contains('open') && !(a && ['mName', 'mKey', 'mModel'].includes(a.id)) && !$('#mKeyInfo', view)?.textContent) render(); }));
}

/* ---------- Start ---------- */
applyStyle(); updHeader(); render();
const wait = ms => new Promise(r => setTimeout(r, ms));
const quiet = () => !document.body.classList.contains('focus') && !$('#sheet').classList.contains('open') && !['upload', 'anruf', ...GAME_IDS].includes(route());
Promise.race([initSync(() => { applyStyle(); if (quiet()) render(); else updHeader(); }), wait(2500)]).then(() => { if (!S.seen && !document.body.classList.contains('focus')) welcome(); });
addEventListener('pagehide', () => flush());
