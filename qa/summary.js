// Fasst qa/logs/*.txt zusammen: je Lauf eine Zeile, darunter alles, was auffällig war.
const fs = require('fs'), path = require('path'); const dir = path.join(__dirname, 'logs');
let bad = 0, rounds = 0; const lines = [];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.txt') && f !== 'ERGEBNIS.txt').sort()) {
  const t = fs.readFileSync(path.join(dir, f), 'utf8'), L = t.split('\n');
  const probs = L.filter(l => /FEHLER|ISSUE|BEFUND|ABBRUCH|^\s*JS |pageerror|^\s*!|Sprünge|SPRUNG|VERDECKT|BAD [1-9]/.test(l) && !/0 JS-Fehler|errors: none/.test(l));
  const ok = (t.match(/✓/g) || []).length; rounds += ok;
  const sum = L.filter(l => /^== |kein Springen|errors: none|^errors \[\]|BAD 0|"seen":true/.test(l)).map(l => l.trim().slice(0, 150)).slice(-3).join(' · ');
  lines.push(`${probs.length ? 'PRÜFEN' : 'ok    '} ${f.replace('.txt', '').padEnd(34)} ${ok ? ok + ' Runden · ' : ''}${sum || '(keine Zusammenfassung, Ausgabe ansehen)'}`);
  probs.slice(0, 12).forEach(p => lines.push('         ' + p.trim().slice(0, 260))); bad += probs.length;
}
console.log(`Testdurchlauf ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC: ${lines.filter(l => /^ok|^PRÜFEN/.test(l)).length} Läufe, ${rounds} gespielte Runden, ${bad} Zeilen zum Prüfen\n`); console.log(lines.join('\n'));
