// Runterziehen zum Neuladen (wie in nativen Apps). Nur ganz oben auf einer Seite,
// nicht in Lektionen, Spielen, Fenstern oder beim Wischen von Karten.
const BLOCK = '.onb, .sheet, .deck, .fcard, .pairs, .tiles, input, textarea, select, [data-noptr], .game, .feedback';
export function initPullToRefresh() {
  if (!('ontouchstart' in window)) return;
  const el = document.createElement('div'); el.className = 'ptr'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5"/></svg><span>Zum Neuladen ziehen</span>';
  document.body.appendChild(el);
  const MAX = 130, GO = 78; let y0 = 0, dy = 0, on = false, done = false;
  const blocked = t => document.body.classList.contains('focus') || location.hash === '#lektion' || /^#(blitz|tinte|regen|memo|hoeren|anruf)/.test(location.hash) || (t && t.closest && t.closest(BLOCK)) || document.querySelector('.sheet.open, .sheet.show');
  const set = d => { const p = Math.min(1, d / GO); el.style.transform = `translate(-50%, ${Math.min(d, MAX) - 56}px)`; el.querySelector('svg').style.transform = `rotate(${p * 270}deg)`; el.style.opacity = String(Math.min(1, d / 40)); el.classList.toggle('ready', d >= GO); el.querySelector('span').textContent = d >= GO ? 'Loslassen zum Neuladen' : 'Zum Neuladen ziehen'; };
  document.addEventListener('touchstart', e => { if (done || e.touches.length !== 1 || (scrollY || document.documentElement.scrollTop) > 2 || blocked(e.target)) { on = false; return; } on = true; y0 = e.touches[0].clientY; dy = 0; el.classList.remove('back'); }, { passive: true });
  document.addEventListener('touchmove', e => { if (!on) return; const d = e.touches[0].clientY - y0; if (d <= 0 || (scrollY || 0) > 2) { if (dy) { dy = 0; set(0); } return; } dy = d * .55; set(dy); }, { passive: true });
  const end = () => {
    if (!on) return; on = false;
    if (dy >= GO) { done = true; el.classList.add('spin'); el.querySelector('span').textContent = 'Lädt neu …'; navigator.vibrate && navigator.vibrate(12);
      // Neu laden und dabei den Browser-Cache umgehen, damit die neueste Version kommt
      setTimeout(() => { const u = new URL(location.href); u.searchParams.set('r', Date.now().toString(36)); location.replace(u.toString()); }, 250); }
    else { el.classList.add('back'); set(0); }
    dy = 0;
  };
  document.addEventListener('touchend', end, { passive: true }); document.addEventListener('touchcancel', end, { passive: true });
}
