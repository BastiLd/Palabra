// Nachgestellte Stimme mit echter Dauer. Merkt sich jede Ansage und ob sie mitten im Satz abgeschnitten wurde.
// window.__said: { text, lang, rate, ms, played (0 bis 1), cut } · window.__cuts(): nur die abgeschnittenen
module.exports = () => {
  const ss = window.speechSynthesis; if (!ss) return;
  const MS = +(localStorage.getItem('qa.ms') || 65); window.__said = []; let q = [], cur = null, t = 0;
  const next = () => {
    if (cur || !q.length) return; const u = q.shift(), e = u.__e; cur = u; e.at = performance.now(); u.onstart && u.onstart({});
    t = setTimeout(() => { e.played = 1; cur = null; u.onend && u.onend({}); next(); }, e.ms);
  };
  const def = (k, get) => Object.defineProperty(ss, k, { configurable: true, get });
  def('speaking', () => !!cur); def('pending', () => q.length > 0);
  ss.speak = u => { u.__e = { text: u.text, lang: u.lang, rate: u.rate, vol: u.volume, ms: 120 + u.text.length * MS / u.rate, played: 0, cut: false }; if (u.volume > 0) window.__said.push(u.__e); q.push(u); setTimeout(next, 15); };
  ss.cancel = () => {
    const all = cur ? [cur, ...q] : q; q = []; clearTimeout(t);
    all.forEach(u => { const e = u.__e; if (u === cur) e.played = Math.min(1, (performance.now() - e.at) / e.ms); e.cut = true; }); cur = null;
    setTimeout(() => all.forEach(u => u.onerror && u.onerror({ error: 'canceled' })), 0);
  };
  ss.resume = () => { };
  window.__cuts = () => window.__said.filter(e => e.cut && e.played < .97);
};
