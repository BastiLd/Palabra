// Anruf: ein Telefonat mit Ladora in der Fremdsprache. Sie spricht, danach hört die App von selbst zu (freihändig).
// Tippen und Vorschläge gehen immer auch.
import { S, course, addXp, markDone, flush } from './store.js';
import { $, $$, esc, ic, fx, mood, sfx, toast, charBar, glowField, confetti, reduced } from './ui.js';
import { has, onCaps, askJson, aiMsg, say, stopSay, speaking, whenQuiet, canSay, dictate, unlockSpeech, aiSource } from './caps.js';
import { CALL_SCENES, CALL_DEMO } from './data.js';

const LN = { es: 'Spanisch', en: 'Englisch' };
let scene = 'small', level = 'a1', callLang = '';
export function vCall(v, ctx) {
  const c = course(); if (!callLang || (c.lang !== callLang && LN[c.lang])) callLang = LN[c.lang] ? c.lang : (callLang || 'es');
  let ctrl = null, timer = 0, live = false, mic = null;
  ctx.cleanup(() => { live = false; ctrl && ctrl.abort(); clearInterval(timer); stopSay(); mic && mic.stop(); fx.mascot.talk(false); document.body.classList.remove('focus'); });
  ctx.cleanup(onCaps(() => { const n = $('#callNote', v); if (n) n.textContent = note(); }));
  const note = () => has.sample === false ? (aiSource === '' ? 'Für ein echtes Gespräch trag unter Profil deinen Gemini-Schlüssel ein. Bis dahin spiele ich dir ein vorbereitetes Gespräch vor.' : 'Die KI ist gerade nicht erreichbar. Ich spiele dir ein vorbereitetes Gespräch vor.') : has.dictation ? 'Wie ein Telefonat: Ladora spricht, danach hört die App zu und du antwortest einfach laut. Tippen geht auch.' : 'Du antwortest per Tippen oder wählst einen Vorschlag. Dieser Browser kann hier keine Sprache erkennen.';

  function lobby() {
    const scenes = CALL_SCENES[callLang] || CALL_SCENES.es; if (!scenes.some(s => s[0] === scene)) scene = scenes[0][0];
    v.innerHTML = `<section class="page-head"><p class="kicker">Sprechen üben</p><h1>An<span class="swash">ruf</span></h1></section>
      <div class="call-lobby"><div class="stage call-stage" data-mascot="ladora" aria-hidden="true"></div>
        <div class="call-set"><p class="lead">Ladora ruft dich an und spricht mit dir ${LN[callLang]}. Sie bleibt bei einfachen Sätzen und verbessert dich freundlich.</p>
          ${LN[c.lang] ? '' : `<div class="fld"><span>Sprache</span><div class="chips" id="cl">${Object.entries(LN).map(([k, n]) => `<button class="chip ${k === callLang ? 'on' : ''}" data-v="${k}">${n}</button>`).join('')}</div></div>`}
          <div class="fld"><span>Worüber sprecht ihr?</span><div class="chips wrap" id="sc">${scenes.map(s => `<button class="chip ${s[0] === scene ? 'on' : ''}" data-v="${s[0]}">${esc(s[1])}</button>`).join('')}</div></div>
          <div class="fld"><span>Niveau</span><div class="chips" id="lv"><button class="chip ${level === 'a1' ? 'on' : ''}" data-v="a1">Anfänger</button><button class="chip ${level === 'a2' ? 'on' : ''}" data-v="a2">Schon etwas Übung</button></div></div>
          <button class="btn big block green" id="callGo">${ic('phone')}<span>Anrufen</span></button><p class="muted small" id="callNote">${esc(note())}</p></div></div>`;
    fx.mascot.mount($('[data-mascot]', v));
    v.onclick = e => {
      const ch = e.target.closest('.chip'); if (ch) { const box = ch.parentElement; $$('.chip', box).forEach(x => x.classList.toggle('on', x === ch)); if (box.id === 'sc') scene = ch.dataset.v; if (box.id === 'lv') level = ch.dataset.v; if (box.id === 'cl') { callLang = ch.dataset.v; lobby(); } return; }
      if (e.target.closest('#callGo')) { unlockSpeech(); ring(); }
    };
  }

  function ring() {
    const sc = (CALL_SCENES[callLang] || CALL_SCENES.es).find(s => s[0] === scene), demo = has.sample !== true;
    document.body.classList.add('focus'); mood('call'); live = true; v.onclick = null;
    v.innerHTML = `<div class="call-live">
      <div class="call-bar"><a class="icon-btn" href="#heute" aria-label="Anruf verlassen">${ic('x')}</a><span class="live-dot" aria-hidden="true"></span><b class="dot-num" id="cTime">0<i>:</i>00</b><span class="who">Ladora · ${demo ? (callLang === 'en' ? 'Beispiel im Café' : 'Beispiel im Café') : esc(sc[1])}</span><button class="icon-btn ${S.prefs.captions ? 'on' : ''}" id="capBtn" aria-pressed="${!!S.prefs.captions}" aria-label="Übersetzung ein oder aus">${ic('captions')}</button></div>
      <div class="stage call-stage" data-mascot="ladora" aria-hidden="true"></div>
      <div class="chat ${S.prefs.captions ? '' : 'nocap'}" id="chat" aria-live="polite"></div>
      <p class="call-state" id="cState" aria-live="polite"></p><div class="ideas" id="ideas"></div>
      <div class="call-in"><div class="write"><input class="field" id="cIn" type="text" placeholder="Auf ${LN[callLang]} antworten …" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" disabled></div><div id="cBar"></div>
        <div class="call-btns"><button class="btn red" id="hang">${ic('phone')}<span>Auflegen</span></button>${has.dictation ? `<button class="mic call-mic" id="cMic" aria-label="Sprechen" disabled>${ic('mic')}</button>` : ''}<button class="btn" id="cSend" disabled>Senden</button></div></div></div>`;
    fx.mascot.mount($('[data-mascot]', v));
    const chat = $('#chat', v), inp = $('#cIn', v), send = $('#cSend', v), ideas = $('#ideas', v), micB = $('#cMic', v);
    const bar = charBar(callLang, inp); if (bar) $('#cBar', v).appendChild(bar); glowField(inp);
    const t0 = Date.now(), fixes = []; let turns = 0, waiting = true, step = 0, lastMe = null, hands = !!micB;
    const stEl = $('#cState', v), state = t => { if (stEl) stEl.textContent = t; };
    const hist = [{ role: 'user', content: `Du bist Ladora, eine freundliche Gesprächspartnerin am Telefon. Du sprichst mit einem deutschsprachigen Schüler, der ${LN[callLang]} lernt (Niveau ${level === 'a1' ? 'A1, absoluter Anfänger' : 'A2'}).\nSzene: ${sc[2]}\nRegeln:\n- Sprich nur ${LN[callLang]}, in kurzen, einfachen Sätzen: höchstens zwei Sätze, zusammen höchstens 18 Wörter.\n- Stell am Ende meist eine einfache Frage und bleib in der Szene.\n- Macht der Schüler einen Fehler, sprich normal weiter und gib die Korrektur nur im Feld "fix" an.\n- Schreibt der Schüler auf Deutsch, hilf ihm mit einem einfachen Satz weiter.\n- Die Nachrichten des Schülers kommen oft aus der Spracherkennung. Ignoriere fehlende Satzzeichen, Groß- und Kleinschreibung und fehlende Akzente. Korrigiere nur echte Fehler in Grammatik und Wortwahl.\nAntworte IMMER NUR mit JSON: {"reply":"dein nächster Satz auf ${LN[callLang]}","de":"deutsche Übersetzung davon","fix":"die letzte Nachricht des Schülers in richtigem ${LN[callLang]}, nur wenn sie einen Fehler hatte, sonst leer","why":"ein kurzer deutscher Satz, was falsch war, sonst leer","ideas":["zwei oder drei kurze Antworten, die der Schüler jetzt geben könnte, auf ${LN[callLang]}"]}\nBeginne jetzt das Gespräch mit einer Begrüßung.` }];
    timer = setInterval(() => { const s = Math.round((Date.now() - t0) / 1000), el = $('#cTime', v); if (el) el.innerHTML = Math.floor(s / 60) + '<i>:</i>' + String(s % 60).padStart(2, '0'); }, 1000);
    const scroll = () => chat.scrollTo({ top: chat.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
    const enable = on => { waiting = !on; inp.disabled = !on; send.disabled = !on || !inp.value.trim(); if (micB) micB.disabled = !on; };
    function bubble(who, html) { const d = document.createElement('div'); d.className = 'msg ' + who; d.innerHTML = html; chat.appendChild(d); scroll(); setTimeout(scroll, 380); return d; }
    let after = null;
    function aiSays(r, last) {
      const text = String(r.reply || '').slice(0, 400), de = String(r.de || '').slice(0, 400);
      const b = bubble('ai', `<p>${esc(text)}</p>${de ? `<small class="cap">${esc(de)}</small>` : ''}${canSay() ? `<button class="say sm" data-say="${esc(text)}" data-lang="${callLang}" aria-label="Nochmal anhören">${ic('speaker')}</button>` : ''}`);
      if (r.fix && lastMe && String(r.fix).trim() && String(r.fix).trim().toLowerCase() !== lastMe.dataset.t.toLowerCase()) { lastMe.insertAdjacentHTML('beforeend', `<small class="fix">${ic('bulb')}<span>Besser: <b>${esc(r.fix)}</b>${r.why ? ' ' + esc(r.why) : ''}</span></small>`); if (!fixes.some(f => f.fix === String(r.fix))) fixes.push({ fix: String(r.fix), why: String(r.why || '') }); }
      const list = (Array.isArray(r.ideas) ? r.ideas : []).filter(x => typeof x === 'string' && x.trim()).slice(0, 3);
      ideas.innerHTML = list.map(x => `<button class="chip idea">${esc(x)}</button>`).join('');
      after = () => { fx.mascot.talk(false, 'ladora'); if (last) { setTimeout(() => whenQuiet().then(() => live && end()), 1200); return; } if (live && !waiting && hands && micB && !mic) setTimeout(() => { if (live && !waiting && !mic && !speaking()) listen(); }, 350); else if (live && !waiting) state(micB ? 'Tippe aufs Mikro und antworte.' : ''); };
      enable(true); state(canSay() ? 'Ladora spricht …' : '');
      fx.mascot.talk(true, 'ladora'); if (canSay()) say(text, { lang: callLang, rate: S.prefs.rate, onend: after }); else setTimeout(after, last ? 3200 : 1600);
      if (!micB && matchMedia('(hover:hover)').matches) inp.focus({ preventScroll: true });
    }
    async function turn() {
      enable(false); ideas.innerHTML = ''; state(''); const dots = bubble('ai typing', '<i></i><i></i><i></i>'); fx.mascot.react('nod', 'ladora');
      if (demo) { const D = CALL_DEMO[callLang] || CALL_DEMO.es; await new Promise(r => setTimeout(r, 900)); if (!live) return; dots.remove(); const line = D[step]; step += 2; if (!line) return end(); const nextMe = D[step - 1]; if (!nextMe) hands = false; aiSays({ reply: line.t, de: line.de, ideas: nextMe ? nextMe.opts : [] }, !nextMe); return; }
      ctrl = new AbortController(); const my = ctrl;
      try {
        const r = await askJson(hist, { modelTier: 'quick', cache: false, signal: my.signal }); if (!live || my.signal.aborted) return;
        dots.remove(); if (!r || !r.reply) throw { code: 'empty_completion' };
        hist.push({ role: 'assistant', content: JSON.stringify({ reply: r.reply, de: r.de || '', fix: r.fix || '', why: r.why || '', ideas: r.ideas || [] }) }); aiSays(r);
      } catch (e) {
        if (!live || my.signal.aborted) return; dots.remove(); const m = aiMsg(e);
        if (hist[hist.length - 1].role === 'user' && hist.length > 1) { const last = hist.pop(); inp.value = last.content; }
        bubble('sys', `<p>${esc(m || 'Das hat gerade nicht geklappt.')}</p>${hist.length > 1 ? '' : `<button class="btn sm" id="retry">Nochmal versuchen</button>`}`); const rb = $('#retry', v); if (rb) rb.onclick = () => { rb.closest('.msg').remove(); turn(); };
        if (hist.length > 1) enable(true);
      }
    }
    function sendMe(text) {
      text = String(text || '').trim().slice(0, 300); if (!text || waiting) return; stopSay(); fx.mascot.talk(false, 'ladora'); dropMic(); state('');
      lastMe = bubble('me', `<p>${esc(text)}</p>`); lastMe.dataset.t = text; inp.value = ''; inp.dispatchEvent(new Event('input')); turns++; addXp(2); ctx.updHeader(true); sfx.tap();
      if (!demo) hist.push({ role: 'user', content: text });
      if (!demo && turns >= 12) return end();
      turn();
    }
    function end() {
      if (!live) return; live = false; ctrl && ctrl.abort(); clearInterval(timer); stopSay(); mic && mic.stop(); fx.mascot.talk(false);
      const secs = Math.round((Date.now() - t0) / 1000); if (turns) { addXp(5); markDone('call'); ctx.updHeader(true); }
      document.body.classList.remove('focus'); flush();
      v.innerHTML = `<div class="end"><div class="stage" data-mascot="duo"></div><h1>${turns ? 'Gut <span class="swash">gesprochen!</span>' : 'Bis zum <span class="swash">nächsten Mal!</span>'}</h1><p class="lead">${turns ? `${turns} ${turns === 1 ? 'Antwort' : 'Antworten'} in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')} Minuten.` : 'Du hast aufgelegt, bevor es losging.'}${fixes.length ? ' Das kannst du dir merken:' : turns ? ' Ohne eine einzige Korrektur.' : ''}</p>
        ${fixes.length ? `<ul class="words fixes">${fixes.slice(-5).map(f => `<li><b>${esc(f.fix)}</b><span>${esc(f.why)}</span></li>`).join('')}</ul>` : ''}
        <div class="end-btns"><button class="btn big" id="again">${ic('phone')}<span>Nochmal anrufen</span></button><a class="btn big ghost" href="#heute">Fertig</a></div></div>`;
      fx.mascot.mount($('[data-mascot]', v)); mood('good'); if (turns) { confetti(90); sfx.win(); fx.mascot.react('happy'); }
      $('#again', v).onclick = lobby;
    }
    inp.addEventListener('input', () => { send.disabled = waiting || !inp.value.trim(); });
    inp.addEventListener('focus', () => { if (mic) { dropMic(); state(''); } hands = false; });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); sendMe(inp.value); } });
    send.onclick = () => sendMe(inp.value);
    ideas.addEventListener('click', e => { const i = e.target.closest('.idea'); if (i) sendMe(i.textContent); });
    $('#hang', v).onclick = end;
    $('.call-bar .icon-btn', v).addEventListener('click', e => { if (turns) { e.preventDefault(); end(); } });   // nach den ersten Antworten zeigt auch das Kreuz die Zusammenfassung
    $('#capBtn', v).onclick = e => { S.prefs.captions = !S.prefs.captions; chat.classList.toggle('nocap', !S.prefs.captions); e.currentTarget.classList.toggle('on', S.prefs.captions); e.currentTarget.setAttribute('aria-pressed', String(S.prefs.captions)); };
    const dropMic = () => { if (!mic) return; mic.off(); mic.cancel(); mic = null; micB && micB.classList.remove('rec'); };
    // „Nochmal anhören“ im Gespräch: Mikrofon so lange zu, sonst hört die App sich selbst. Danach geht es normal weiter.
    const replay = e => {
      const b = e.target.closest && e.target.closest('#chat [data-say]'); if (!b) return; e.preventDefault(); e.stopPropagation();
      dropMic(); if (!waiting) state('Ladora spricht …'); fx.mascot.talk(true, 'ladora'); say(b.dataset.say, { lang: callLang, rate: S.prefs.rate * .92, btn: b, onend: () => after && after() });
    };
    addEventListener('click', replay, true); ctx.cleanup(() => removeEventListener('click', replay, true));
    // Zuhören: startet nach Ladoras Satz von selbst, oder per Tipp aufs Mikro. Ein Tipp während des Zuhörens schickt ab.
    function listen() {
      if (!micB || mic || waiting || !live) return; stopSay(); fx.mascot.talk(false, 'ladora'); let got = '';
      state('Ich höre zu …');
      mic = dictate({ lang: callLang, onPartial: t => { if (t === '…') { state('Einen Moment, ich schreibe mit …'); return; } inp.value = (got + ' ' + t).trim(); state('Ich höre zu …'); }, onFinal: t => { got = (got + ' ' + t).trim(); inp.value = got; inp.dispatchEvent(new Event('input')); },
        onState: (st, why) => {
          micB.classList.toggle('rec', st === 'listening' || st === 'starting');
          if (st !== 'idle') return; mic && mic.off(); mic = null;
          if (why === 'not_granted') { hands = false; state(''); toast('Das Mikrofon ist nicht erlaubt. Erlaube es in den Einstellungen des Browsers oder tippe.', 5000); }
          else if (got) sendMe(got);
          else if (live && !waiting && why && why.startsWith('ai_')) state(aiMsg({ code: why.slice(3), reason: 'gemini' }) || 'Das habe ich nicht verstanden. Tippe aufs Mikro und sprich nochmal.');
          else if (live && !waiting) state(why === 'unavailable' ? 'Die Spracherkennung kann diese Sprache hier nicht. Tippe deine Antwort.' : 'Nichts gehört. Tippe aufs Mikro und sprich nochmal.');
        } });
      if (!mic) { state(''); toast('Das Mikrofon ist hier nicht verfügbar.'); }
    }
    if (micB) micB.onclick = () => { unlockSpeech(); if (mic) { const t = inp.value.trim(); if (t) sendMe(t); else mic.stop(); return; } hands = true; listen(); };
    // Klingeln, dann hebt Ladora ab
    sfx.ring(); bubble('sys', '<p>Es klingelt …</p>'); setTimeout(() => { if (!live) return; const s = $('.msg.sys', chat); s && s.remove(); fx.mascot.react('wave', 'ladora'); turn(); }, 1300);
  }
  lobby();
}
