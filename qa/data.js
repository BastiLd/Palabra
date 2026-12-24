// Daten-Checks: jede Karte muss mit ihrer eigenen Lösung als richtig gelten (Tippen, Bauen, beide Richtungen)
const { open } = require('./lib');
(async () => {
  const { page, base, errors, close } = await open({ mobile: true });
  await page.goto(base); await page.waitForTimeout(1200);
  const res = await page.evaluate(async () => {
    const st = await import('./store.js'), ls = await import('./lesson.js');
    const out = { courses: {}, bad: [], dupF: [], dupB: [], weird: [] };
    for (const c of st.COURSES) {
      const ds = st.decks(c.id); out.courses[c.id] = { name: c.name, kind: c.kind, lang: c.lang, decks: ds.length, cards: ds.reduce((a, d) => a + d.cards.length, 0), list: ds.map(d => `${d.id}|${d.title}|${d.cards.length}|${st.deckKind(d)}${d.ask ? '|ask' : ''}${d.mc ? '|mc' : ''}${d.sent ? '|sent' : ''}${d.rule ? '|rule' : ''}${d.fig ? '|fig:' + d.fig : ''}|nodes:${st.nodes(d).map(n => n.k[0]).join('')}`) };
      const byF = {}, byB = {};
      for (const d of ds) for (const card0 of d.cards) {
        const card = { ...card0, deck: d.id }, qa = st.deckKind(d) === 'qa';
        const chk = (label, input, opts) => { const r = ls.judge(input, card, opts); if (!r.ok || r.note) out.bad.push(`${c.id} ${d.id} [${label}] f="${card.f}" b="${card.b}" input="${input}" -> ${JSON.stringify(r)}`); };
        if (qa) { if (d.ask) chk('fix', ls.solution(card.b), { qa: true, strict: true }); else if (!d.mc) { chk('type-qa', ls.solution(card.b), { qa: true }); ls.variants(card.b).forEach(v => chk('type-qa-var', v, { qa: true })); } }
        else {
          chk('type-fl', ls.solution(card.f).split(' / ')[0], {}); ls.variants(card.f).forEach(v => chk('var-fl', v, {}));
          chk('type-de', ls.solution(card.b).split(' / ')[0], { de: true }); ls.variants(card.b).forEach(v => chk('var-de', v, { de: true }));
          chk('tiles-fl', ls.variants(card.f)[0].trim(), {}); chk('tiles-de', ls.variants(card.b)[0].trim(), { de: true });
          // Zweites Wort mit genau derselben Bedeutung muss auch zählen
          for (const t of st.cardsOf(c.id)) if (t.id !== card0.id && ls.norm(t.b) === ls.norm(card.b) && ls.norm(t.f) !== ls.norm(card.f)) ls.variants(t.f).forEach(v => { if (!ls.judge(v, card, {}).ok) out.bad.push(`${c.id} ${d.id} [gleiche Bedeutung] "${v}" für "${card.b}" abgelehnt`); });
        }
        if (!card.f || !card.b || !String(card.f).trim() || !String(card.b).trim()) out.weird.push(`${d.id} leer: ${JSON.stringify(card0)}`);
        if (/undefined|null|\s{2,}/.test(card.f + card.b)) out.weird.push(`${d.id} komisch: ${card.f} | ${card.b}`);
        const kf = ls.norm(card.f), kb = ls.norm(card.b);
        (byF[kf] = byF[kf] || []).push(`${d.id}: ${card.f} = ${card.b}`); (byB[kb] = byB[kb] || []).push(`${d.id}: ${card.f} = ${card.b}`);
      }
      for (const k in byF) if (new Set(byF[k].map(x => x.split(' = ')[1])).size > 1) out.dupF.push(c.id + ' ' + byF[k].join('  ||  '));
      for (const k in byB) if (new Set(byB[k].map(x => x.split(': ')[1].split(' = ')[0])).size > 1) out.dupB.push(c.id + ' ' + byB[k].join('  ||  '));
    }
    return out;
  });
  for (const c in res.courses) { const x = res.courses[c]; console.log(`\n== ${c} ${x.name} (${x.kind}/${x.lang}) ${x.decks} Einheiten, ${x.cards} Karten`); x.list.forEach(l => console.log('   ' + l)); }
  console.log('\nBAD (' + res.bad.length + ')'); res.bad.forEach(x => console.log(' ', x));
  console.log('\nGleiche Frage, andere Antwort (' + res.dupF.length + ')'); res.dupF.forEach(x => console.log(' ', x));
  console.log('\nGleiche Antwort, andere Frage (' + res.dupB.length + ')'); res.dupB.forEach(x => console.log(' ', x));
  console.log('\nWEIRD (' + res.weird.length + ')'); res.weird.forEach(x => console.log(' ', x));
  console.log('errors', errors);
  await close();
})();
