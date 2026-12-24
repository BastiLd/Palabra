// Verben und Grammatik: Pronomen, Konjugation (ser, estar, tener, poder, llamarse, -ar/-er/-ir), ser in allen Zeiten,
// Possessivbegleiter und gustar. Inhalte aus der Lernunterlage Lektion 1–3.
// Jedes Thema: Tabelle ansehen und anhören, Tabelle selbst ausfüllen, Schnell-Übung mit Tippen.
import { S, addXp, markDone, flush } from './store.js';
import { $, $$, esc, ic, shuffle, fx, mood, sfx, buzz, toast, confetti, shake, bump, charBar, glowField, quietFocus } from './ui.js';
import { say, stopSay, canSay } from './caps.js';

/* ---------- Inhalte ---------- */
const PR = ['yo', 'tú', 'él/ella/Ud.', 'nosotros', 'vosotros', 'ellos/Uds.'];
const PRSAY = ['yo', 'tú', 'él', 'nosotros', 'vosotros', 'ellos'];
const PRDE = ['ich', 'du', 'er/sie/Sie', 'wir', 'ihr', 'sie/Sie'];
const END = { ar: ['o', 'as', 'a', 'amos', 'áis', 'an'], er: ['o', 'es', 'e', 'emos', 'éis', 'en'], ir: ['o', 'es', 'e', 'imos', 'ís', 'en'] };
const reg = inf => END[inf.slice(-2)].map(e => inf.slice(0, -2) + e);
const IRR = {
  ser: { de: 'sein', forms: ['soy', 'eres', 'es', 'somos', 'sois', 'son'], deForms: ['ich bin', 'du bist', 'er/sie ist, Sie sind', 'wir sind', 'ihr seid', 'sie/Sie sind'], note: 'Name, Herkunft, Beruf, Eigenschaft: Soy Basti. Soy de Austria. Ana es profesora.' },
  estar: { de: 'sein, sich befinden', forms: ['estoy', 'estás', 'está', 'estamos', 'estáis', 'están'], deForms: ['ich bin', 'du bist', 'er/sie ist, Sie sind', 'wir sind', 'ihr seid', 'sie/Sie sind'], note: 'Ort, Befinden, Zustand: Estoy en Villach. ¿Cómo estás? Estoy cansado.' },
  tener: { de: 'haben', forms: ['tengo', 'tienes', 'tiene', 'tenemos', 'tenéis', 'tienen'], deForms: ['ich habe', 'du hast', 'er/sie hat', 'wir haben', 'ihr habt', 'sie haben'], note: 'Stiefel-Verb: e wird ie, nur nosotros und vosotros nicht. yo: tengo.' },
  poder: { de: 'können', forms: ['puedo', 'puedes', 'puede', 'podemos', 'podéis', 'pueden'], deForms: ['ich kann', 'du kannst', 'er/sie kann', 'wir können', 'ihr könnt', 'sie können'], note: 'Stiefel-Verb: o wird ue, nur nosotros und vosotros nicht.' },
  llamarse: { de: 'heißen', forms: ['me llamo', 'te llamas', 'se llama', 'nos llamamos', 'os llamáis', 'se llaman'], deForms: ['ich heiße', 'du heißt', 'er/sie heißt', 'wir heißen', 'ihr heißt', 'sie heißen'], note: '¿Cómo te llamas? – Me llamo Basti.' },
};
const REG = [['cantar', 'singen'], ['hablar', 'sprechen'], ['trabajar', 'arbeiten'], ['estudiar', 'lernen, studieren'], ['comprar', 'kaufen'], ['escuchar', 'hören'], ['buscar', 'suchen'], ['visitar', 'besuchen'], ['viajar', 'reisen'], ['organizar', 'organisieren'], ['reservar', 'reservieren'], ['preguntar', 'fragen'], ['pasar', 'verbringen'], ['cuidar', 'pflegen'],
  ['comer', 'essen'], ['beber', 'trinken'], ['aprender', 'lernen'], ['vender', 'verkaufen'], ['leer', 'lesen'],
  ['vivir', 'wohnen, leben'], ['escribir', 'schreiben'], ['abrir', 'öffnen'], ['existir', 'existieren'], ['añadir', 'hinzufügen']];
const SERT = [
  ['Präsens', 'ich bin', ['soy', 'eres', 'es', 'somos', 'sois', 'son']],
  ['Indefinido', 'ich war (einmal)', ['fui', 'fuiste', 'fue', 'fuimos', 'fuisteis', 'fueron']],
  ['Imperfecto', 'ich war (früher)', ['era', 'eras', 'era', 'éramos', 'erais', 'eran']],
  ['Futuro', 'ich werde sein', ['seré', 'serás', 'será', 'seremos', 'seréis', 'serán']],
  ['Condicional', 'ich wäre', ['sería', 'serías', 'sería', 'seríamos', 'seríais', 'serían']],
  ['Subjuntivo', 'dass ich sei', ['sea', 'seas', 'sea', 'seamos', 'seáis', 'sean']]];
const PRON = [['ich', 'yo'], ['du', 'tú'], ['er', 'él'], ['sie (eine Frau)', 'ella'], ['Sie (höflich, eine Person)', 'usted'], ['wir', 'nosotros / nosotras'], ['ihr', 'vosotros / vosotras'], ['sie (mehrere)', 'ellos / ellas'], ['Sie (höflich, mehrere)', 'ustedes']];
// Possessiv: [spanisch, Geschlecht m/f, Zahl s/p, deutsch]
const NOUNS = [['hijo', 'm', 's', 'Sohn'], ['hija', 'f', 's', 'Tochter'], ['hijos', 'm', 'p', 'Kinder'], ['hijas', 'f', 'p', 'Töchter'], ['tío', 'm', 's', 'Onkel'], ['tías', 'f', 'p', 'Tanten'], ['coche', 'm', 's', 'Auto'], ['coches', 'm', 'p', 'Autos'], ['padres', 'm', 'p', 'Eltern'], ['madre', 'f', 's', 'Mutter'], ['primos', 'm', 'p', 'Cousins'], ['prima', 'f', 's', 'Cousine'], ['familia', 'f', 's', 'Familie'], ['abuelos', 'm', 'p', 'Großeltern']];
const DE_N = { Auto: 'n' };   // deutsches Geschlecht, wo es nicht dem spanischen folgt
const OWN = [['yo', 'mi', 'mein'], ['tú', 'tu', 'dein'], ['él', 'su', 'sein'], ['nosotros', 'nuestr', 'unser'], ['vosotros', 'vuestr', 'euer'], ['ellos', 'su', 'ihr']];
function poss(o, n) {
  const [, es, de] = OWN[o], [w, g, num, dw] = n;
  const sp = es.endsWith('r') ? es + (g === 'f' ? 'a' : 'o') + (num === 'p' ? 's' : '') : es + (num === 'p' ? 's' : '');
  const fem = num === 'p' || (DE_N[dw] ? false : g === 'f');
  const dp = (de === 'euer' && fem ? 'eure' : de + (fem ? 'e' : ''));
  return { es: sp, full: sp + ' ' + w, de: (dp[0].toUpperCase() + dp.slice(1)) + ' ' + dw };
}
const GUS = [['me', 'ich mag', 'yo'], ['te', 'du magst', 'tú'], ['le', 'er/sie mag', 'él/ella'], ['nos', 'wir mögen', 'nosotros'], ['os', 'ihr mögt', 'vosotros'], ['les', 'sie mögen', 'ellos']];
const THINGS = [['la música', 'Musik', 0], ['las flores', 'Blumen', 1], ['correr', 'laufen (Verb)', 0], ['el fútbol', 'Fußball', 0], ['las tormentas', 'Gewitter', 1], ['viajar', 'reisen (Verb)', 0], ['los coches', 'Autos', 1], ['Madrid', 'Madrid', 0], ['la naturaleza', 'die Natur', 0], ['las sorpresas', 'Überraschungen', 1]];


/* ---------- Für den Test: Personen, ser oder estar, Adjektive, gustar und Co., Fragewörter, Posesivos ---------- */
// Jede Lektion hat: body (Erklärung zum Nachlesen, auch im Spickzettel), steps (Schritt für Schritt lernen), items (Abfrage)
const xTab = (rows, head) => `<div class="x-tab"><table>${head ? `<thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th>${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const xBox = (t, html) => `<div class="x-box"><b>${t}</b><div>${html}</div></div>`;
const xEx = list => `<ul class="x-ex">${list.map(([es, de]) => `<li><b>${es}</b><span>${de}</span></li>`).join('')}</ul>`;
const P_ = (t, html, say = '') => ({ k: 'info', title: t, html, say });
const K_ = (q, sub, a, opts, why, say = '') => ({ k: 'pick', q, sub, a, opts: shuffle([a, ...shuffle([...new Set(opts.filter(o => o && o !== a))]).slice(0, 3)]), why, say });
const T_ = (q, sub, a, why, hint = true, say = '') => { const all = Array.isArray(a) ? a : [a]; return { k: 'type', q, sub, a: all, show: all[0], hint, why, say: say || '' }; };
const toItem = s => ({ q: s.q, sub: s.sub, a: Array.isArray(s.a) ? s.a : [s.a], show: Array.isArray(s.a) ? s.a[0] : s.a, why: s.why, say: s.say || '' });

// --- 1. Personen und Konjugieren ---
const PERS = [['yo', 'ich', 0], ['tú', 'du', 1], ['él', 'er', 2], ['ella', 'sie (eine Frau)', 2], ['usted', 'Sie (höflich, eine Person)', 2], ['nosotros / nosotras', 'wir', 3], ['vosotros / vosotras', 'ihr', 4], ['ellos / ellas', 'sie (mehrere)', 5], ['ustedes', 'Sie (höflich, mehrere)', 5]];
// Wer ist das? [Subjekt, Person 0–5, Pronomen, Erklärung]
const SUBJ = [
  ['Ana y yo', 3, 'nosotros', 'Ich bin dabei („y yo“), also wir. Bin ich ein Junge: nosotros (zwei Mädchen: nosotras).'],
  ['mi hermano y yo', 3, 'nosotros', 'Ich bin dabei: wir, also nosotros.'],
  ['mis amigos y yo', 3, 'nosotros', 'Ich bin dabei: wir, also nosotros.'],
  ['tú y Pedro', 4, 'vosotros', '„Du“ ist dabei, ich nicht: ihr, also vosotros.'],
  ['tú y tu hermana', 4, 'vosotros', '„Du“ ist dabei, ich nicht: ihr, also vosotros.'],
  ['Marta y Lucía (du redest sie direkt an)', 4, 'vosotras', 'Ich rede mit ihnen und duze sie: ihr. Nur Frauen: vosotras.'],
  ['mi madre', 2, 'ella', 'Eine Person, über die ich rede: ella (wie él).'],
  ['mi padre', 2, 'él', 'Eine Person, über die ich rede: él.'],
  ['el profesor', 2, 'él', 'Eine Person: él.'],
  ['usted', 2, 'usted', 'usted (Sie, eine Person) hat die gleiche Verbform wie él.'],
  ['ustedes', 5, 'ustedes', 'ustedes (Sie, mehrere) hat die gleiche Verbform wie ellos.'],
  ['mis padres', 5, 'ellos', 'Mehrere Personen, über die ich rede: ellos.'],
  ['mis abuelos', 5, 'ellos', 'Mehrere, Mann und Frau gemischt: ellos.'],
  ['Carmen y Rosa', 5, 'ellas', 'Mehrere Frauen, über die ich rede: ellas.'],
  ['Juan y María', 5, 'ellos', 'Gemischte Gruppe: immer die männliche Form, ellos.'],
  ['mis primas', 5, 'ellas', 'Nur Frauen: ellas.'],
  ['la gente', 2, 'ella', 'Achtung: la gente (die Leute) ist auf Spanisch Einzahl, wie „die Menge“. Verb in der él-Form.'],
  ['mi familia', 2, 'ella', 'Achtung: la familia ist Einzahl. Verb in der él-Form: Mi familia es grande.'],
];
const VB = () => [...REG.slice(0, 8).map(([inf, de]) => [inf, de, reg(inf)]), ['ser', 'sein', IRR.ser.forms], ['estar', 'sein, sich befinden', IRR.estar.forms], ['tener', 'haben', IRR.tener.forms], ['vivir', 'wohnen', reg('vivir')], ['comer', 'essen', reg('comer')], ['hablar', 'sprechen', reg('hablar')]];
const ENDS = '<div class="x-ends"><span><small>yo</small><b>-o</b></span><span><small>tú</small><b>-s</b></span><span><small>él/ella/Ud.</small><b>-a / -e</b></span><span><small>nosotros</small><b>-mos</b></span><span><small>vosotros</small><b>-is</b></span><span><small>ellos/Uds.</small><b>-n</b></span></div>';
const basisBody = () => `<div class="card t-card"><h3 class="t-h">Die sechs Personen</h3>${xTab(PERS.map(([e, d]) => [e, d]))}
  <p class="g-note">Jede Person hat ihre eigene Verbform. Darum lässt man das Pronomen meistens weg: <b>Hablo español.</b> = Ich spreche Spanisch.</p></div>
  <div class="card t-card"><h3 class="t-h">-os oder -as?</h3><p class="g-note"><b>nosotras, vosotras, ellas</b> nur, wenn alle in der Gruppe Frauen sind. Ist auch nur ein Mann dabei, nimmt man <b>nosotros, vosotros, ellos</b>. Die Verbform ist bei beiden gleich.</p></div>
  <div class="card t-card"><h3 class="t-h">tú, usted, vosotros, ustedes</h3>${xTab([['', 'eine Person', 'mehrere'], ['duzen', 'tú hablas', 'vosotros habláis'], ['siezen', 'usted habla', 'ustedes hablan']])}
  <p class="g-note"><b>usted</b> und <b>ustedes</b> sind die höfliche Anrede (Sie). Im Verb zählen sie wie él und ellos. In Lateinamerika sagt man statt vosotros immer ustedes.</p></div>
  <div class="card t-card"><h3 class="t-h">ustedes oder ellos/ellas?</h3><p class="g-note">Frag dich: <b>Rede ich MIT den Leuten oder ÜBER sie?</b><br><b>ustedes</b> = ich spreche die Leute direkt an (Sie, groß geschrieben).<br><b>ellos / ellas</b> = ich rede über andere (sie, klein geschrieben).<br>Das Verb ist gleich: ustedes hablan, ellos hablan.</p>
  ${xEx([['¿Ustedes son de Madrid?', 'Sind Sie aus Madrid? (ich frage die Leute)'], ['Ellos son de Madrid.', 'Sie sind aus Madrid. (ich erzähle über sie)']])}</div>
  <div class="card t-card"><h3 class="t-h">Konjugieren = Stamm + Endung</h3><p class="g-note">Endung weg (-ar, -er, -ir), neue Endung dran. Das Muster ist bei fast allen Verben gleich:</p>${ENDS}
  <p class="g-note">-ar: o, as, a, amos, áis, an · -er: o, es, e, emos, éis, en · -ir: o, es, e, <b>imos</b>, <b>ís</b>, en</p></div>
  <div class="card t-card"><h3 class="t-h">Wer ist das? Erst die Person finden</h3>${xTab([['Ana y yo', 'nosotros', 'hablamos'], ['tú y Pedro', 'vosotros', 'habláis'], ['mi madre', 'ella', 'habla'], ['Juan y María', 'ellos', 'hablan'], ['la gente, mi familia', 'Einzahl!', 'habla']])}</div>`;
function basisSteps() {
  const st = [];
  st.push(P_('Die sechs Personen', `${xTab([['yo', 'ich'], ['tú', 'du'], ['él / ella / usted', 'er / sie / Sie']], ['Einzahl', ''])}${xTab([['nosotros/-as', 'wir'], ['vosotros/-as', 'ihr'], ['ellos / ellas / ustedes', 'sie / Sie']], ['Mehrzahl', ''])}<p class="t-txt">Im Spanischen gibt es für jede Person eine eigene Verbform. Darum lässt man yo, tú usw. meistens weg: <b>Hablo</b> = ich spreche.</p>`, 'yo, tú, él, ella, usted. nosotros, vosotros, ellos, ellas, ustedes'));
  st.push(K_('ihr', 'auf Spanisch', 'vosotros', ['nosotros', 'ustedes', 'ellos'], 'ihr = vosotros.'));
  st.push(K_('wir', 'auf Spanisch', 'nosotros', ['vosotros', 'ellos', 'usted'], 'wir = nosotros.'));
  st.push(P_('-os oder -as?', `<p class="t-txt"><b>nosotras, vosotras, ellas</b> sagt man nur, wenn <b>alle</b> in der Gruppe Frauen sind.</p><p class="t-txt">Ist auch nur <b>ein</b> Mann dabei, nimmt man die männliche Form: <b>nosotros, vosotros, ellos</b>. Zehn Frauen und ein Mann sind also ellos.</p><p class="t-txt">Die Verbform ist bei beiden gleich: ellos hablan, ellas hablan.</p>`));
  st.push(K_('Carmen y Rosa', 'Welches Pronomen?', 'ellas', ['ellos', 'nosotras', 'ustedes'], 'Nur Frauen, über die ich rede: ellas.'));
  st.push(K_('Juan y María', 'Welches Pronomen?', 'ellos', ['ellas', 'vosotros', 'nosotros'], 'Gemischte Gruppe: immer männlich, ellos.'));
  st.push(P_('tú oder usted?', `${xTab([['tú', 'du', 'Freunde, Familie, Mitschüler'], ['usted', 'Sie', 'Fremde, ältere Leute, im Beruf']])}<p class="t-txt"><b>usted</b> klingt wie „Sie“, aber das Verb steht in der él-Form: <b>usted habla</b> (wie él habla), nicht hablas.</p><p class="t-txt">Abgekürzt schreibt man <b>Ud.</b> oder <b>Vd.</b></p>`));
  st.push(K_('usted · hablar', 'Sie sprechen (höflich)', 'habla', ['hablas', 'hablan', 'hablamos'], 'usted hat die Form von él: habla.', 'usted habla'));
  st.push(P_('vosotros oder ustedes?', `${xTab([['', 'eine Person', 'mehrere'], ['duzen', 'tú', 'vosotros'], ['siezen', 'usted', 'ustedes']])}<p class="t-txt"><b>vosotros</b> = ihr, für mehrere Leute, die man duzt. Das sagt man nur in Spanien.</p><p class="t-txt"><b>ustedes</b> = Sie, für mehrere Leute, die man siezt. In Lateinamerika sagt man ustedes auch für „ihr“.</p><p class="t-txt">Verb: vosotros habl<b>áis</b>, ustedes habl<b>an</b>.</p>`, 'vosotros habláis. ustedes hablan'));
  st.push(K_('Du sprichst zwei Freunde an: „Habt ihr Hunger?“', 'Wen nimmst du?', 'vosotros', ['ustedes', 'ellos', 'nosotros'], 'Mehrere Leute, die du duzt: vosotros.'));
  st.push(K_('Du sprichst zwei Lehrer an: „Sind Sie aus Spanien?“', 'Wen nimmst du?', 'ustedes', ['vosotros', 'ellos', 'usted'], 'Mehrere Leute, die du siezt: ustedes.'));
  st.push(P_('ustedes oder ellos?', `<p class="t-txt">Das ist die wichtigste Frage: <b>Rede ich MIT den Leuten oder ÜBER sie?</b></p>${xEx([['¿Ustedes son de Madrid?', 'Sind Sie aus Madrid? Ich rede MIT ihnen.'], ['Ellos son de Madrid.', 'Sie (die da) sind aus Madrid. Ich rede ÜBER sie.']])}<p class="t-txt">Im Deutschen hilft die Schreibung: <b>Sie</b> groß = ustedes, <b>sie</b> klein = ellos/ellas. Die Verbform ist dieselbe: son, hablan, tienen.</p>`));
  st.push(K_('„Sie sind sehr nett.“ (du erzählst über deine Großeltern)', 'Welches Pronomen?', 'ellos', ['ustedes', 'vosotros', 'ellas'], 'Du redest ÜBER sie, gemischte Gruppe: ellos.'));
  st.push(K_('„Wo wohnen Sie?“ (du fragst ein Ehepaar)', 'Welches Pronomen?', 'ustedes', ['ellos', 'vosotros', 'usted'], 'Du redest MIT ihnen und siezt: ustedes.'));
  st.push(P_('Konjugieren = Stamm + Endung', `<p class="t-txt">Nimm die Endung weg (-ar, -er, -ir). Übrig bleibt der Stamm: habl-ar, com-er, viv-ir. Dann hängst du die Endung der Person an.</p>${ENDS}<p class="t-txt">Merke das Muster: <b>yo -o</b>, <b>tú -s</b>, <b>nosotros -mos</b>, <b>vosotros -is</b>, <b>ellos -n</b>. Bei -ar steht davor ein a, bei -er und -ir ein e.</p>`));
  st.push(K_('tú · hablar', 'du sprichst', 'hablas', ['hablo', 'habla', 'hablan'], 'tú endet auf -s: hablas.', 'tú hablas'));
  st.push(K_('nosotros · comer', 'wir essen', 'comemos', ['comamos', 'comen', 'comimos'], '-er: nosotros -emos.', 'nosotros comemos'));
  st.push(K_('vosotros · vivir', 'ihr wohnt', 'vivís', ['vivéis', 'viváis', 'viven'], '-ir: vosotros -ís (mit Akzent).', 'vosotros vivís'));
  st.push(P_('Erst die Person finden, dann die Form', `${xTab([['Ana y yo', 'nosotros', 'hablamos'], ['tú y Pedro', 'vosotros', 'habláis'], ['mi madre', 'ella', 'habla'], ['Juan y María', 'ellos', 'hablan'], ['usted', 'wie él', 'habla'], ['ustedes', 'wie ellos', 'hablan']])}<p class="t-txt"><b>Achtung:</b> la gente (die Leute) und la familia sind Einzahl: <b>La gente habla</b>, <b>Mi familia es grande</b>.</p>`));
  shuffle(SUBJ).slice(0, 5).forEach(s => { const [inf, de, fs] = shuffle(VB())[0]; st.push(K_(`${s[0]} · ${inf}`, `Welche Form? (${de})`, fs[s[1]], [...new Set(fs)], `${s[3]} → ${fs[s[1]]}.`)); });
  shuffle(SUBJ).slice(0, 6).forEach((s, i) => { const [inf, de, fs] = shuffle(VB())[0]; st.push(T_(`${s[0]} · ${inf}`, de, fs[s[1]], `${s[3]} → ${fs[s[1]]}.`, i < 3)); });
  return st;
}
function basisItems() {
  const out = [];
  SUBJ.forEach(s => { const [inf, de, fs] = shuffle(VB())[0]; out.push({ q: `${s[0]} · ${inf}`, sub: de, a: [fs[s[1]]], show: fs[s[1]], why: `${s[3]} → ${fs[s[1]]}.`, say: fs[s[1]] }); });
  return out;
}

// --- 2. ser oder estar ---
// [Satz mit Lücke, Lösung, ser/estar, Grund, Übersetzung]
const SE = [
  ['Mi madre ___ profesora.', 'es', 'ser', 'Beruf → ser', 'Meine Mutter ist Lehrerin.'],
  ['Mis primos ___ de México.', 'son', 'ser', 'Herkunft → ser', 'Meine Cousins sind aus Mexiko.'],
  ['Mi hermano ___ alto y moreno.', 'es', 'ser', 'Aussehen → ser', 'Mein Bruder ist groß und dunkelhaarig.'],
  ['Mis abuelos ___ muy cariñosos.', 'son', 'ser', 'Charakter → ser', 'Meine Großeltern sind sehr liebevoll.'],
  ['Yo ___ Robert.', 'soy', 'ser', 'Name → ser', 'Ich bin Robert.'],
  ['Vosotros ___ muy trabajadores.', 'sois', 'ser', 'Charakter → ser', 'Ihr seid sehr fleißig.'],
  ['Ustedes ___ austriacos, ¿verdad?', 'son', 'ser', 'Nationalität → ser', 'Sie sind Österreicher, oder?'],
  ['El libro ___ de mi hermana.', 'es', 'ser', 'Wem etwas gehört → ser', 'Das Buch gehört meiner Schwester.'],
  ['La película ___ aburrida.', 'es', 'ser', 'Eigenschaft (langweilig) → ser', 'Der Film ist langweilig.'],
  ['Hoy ___ lunes.', 'es', 'ser', 'Tag, Datum, Uhrzeit → ser', 'Heute ist Montag.'],
  ['Nosotros ___ en Villach.', 'estamos', 'estar', 'Ort → estar', 'Wir sind in Villach.'],
  ['¿Dónde ___ el hospital?', 'está', 'estar', 'Wo etwas ist → estar', 'Wo ist das Krankenhaus?'],
  ['Hoy (yo) ___ muy cansado.', 'estoy', 'estar', 'Befinden (gerade müde) → estar', 'Heute bin ich sehr müde.'],
  ['¿Cómo ___ (tú)?', 'estás', 'estar', 'Wie es jemandem geht → estar', 'Wie geht es dir?'],
  ['Mi padre ___ enfermo.', 'está', 'estar', 'Zustand (krank) → estar', 'Mein Vater ist krank.'],
  ['Mis tíos ___ casados.', 'están', 'estar', 'Familienstand → estar (casado, soltero, divorciado)', 'Mein Onkel und meine Tante sind verheiratet.'],
  ['La sopa ___ fría.', 'está', 'estar', 'Zustand gerade (kalt geworden) → estar', 'Die Suppe ist kalt.'],
  ['Mi hermana ___ nerviosa por el examen.', 'está', 'estar', 'Gefühl gerade → estar', 'Meine Schwester ist wegen der Prüfung nervös.'],
  ['Mi abuelo ___ jubilado.', 'está', 'estar', 'estar jubilado (in Pension sein) → estar', 'Mein Opa ist in Pension.'],
  ['Las chicas ___ en clase.', 'están', 'estar', 'Ort → estar', 'Die Mädchen sind im Unterricht.'],
];
const SE_OPTS = { ser: IRR.ser.forms, estar: IRR.estar.forms };
const seBody = () => `<div class="card t-card"><h3 class="t-h">ser · was jemand IST</h3><p class="g-note">Dauerhaft, das Wesen, die „Etikette“ einer Person oder Sache.</p>${xTab([['Name', 'Soy Robert.'], ['Herkunft, Nationalität', 'Somos de Austria. Es español.'], ['Beruf', 'Mi madre es médica.'], ['Aussehen', 'Mi hermano es alto y rubio.'], ['Charakter', 'Mis abuelos son simpáticos.'], ['Besitz', 'El libro es de Ana.'], ['Tag, Datum, Uhrzeit', 'Hoy es lunes. Son las tres.']])}</div>
  <div class="card t-card"><h3 class="t-h">estar · WO und WIE GEHT ES</h3><p class="g-note">Ort und Zustand im Moment.</p>${xTab([['Ort, Lage', 'Estoy en casa. Madrid está en España.'], ['Befinden', '¿Cómo estás? Estoy bien.'], ['Gefühl, Zustand gerade', 'Estoy cansado. Está nerviosa.'], ['Familienstand', 'Están casados. Está soltero.'], ['Pension, arbeitslos', 'Está jubilado. Está en paro.']])}</div>
  <div class="card t-card"><h3 class="t-h">Gleiches Wort, andere Bedeutung</h3>${xTab([['ser aburrido', 'langweilig sein'], ['estar aburrido', 'sich langweilen'], ['ser listo', 'klug sein'], ['estar listo', 'fertig sein'], ['ser guapa', 'hübsch sein (immer)'], ['estar guapa', 'heute hübsch aussehen']])}
  <p class="g-note">Merksatz: <b>Wie jemand IST → ser. Wo jemand ist und wie es ihm GEHT → estar.</b></p></div>`;
function seSteps() {
  const st = [], it = i => SE[i], pk = (i, sub) => { const [q, a, v, why, de] = it(i), o = v === 'ser' ? 'estar' : 'ser', p = SE_OPTS[v].indexOf(a), q2 = p === 2 ? 5 : 2; return K_(q, sub || de, a, [SE_OPTS[o][p], SE_OPTS[v][q2], SE_OPTS[o][q2]], why, q.replace('___', a)); };
  st.push(P_('Zwei Verben für „sein“', `<p class="t-txt">Deutsch hat nur „sein“. Spanisch hat zwei: <b>ser</b> und <b>estar</b>. Beide sind unregelmäßig.</p>${xTab([['yo', 'soy', 'estoy'], ['tú', 'eres', 'estás'], ['él/ella/Ud.', 'es', 'está'], ['nosotros', 'somos', 'estamos'], ['vosotros', 'sois', 'estáis'], ['ellos/Uds.', 'son', 'están']], ['', 'ser', 'estar'])}`, 'soy, eres, es, somos, sois, son. estoy, estás, está, estamos, estáis, están'));
  st.push(P_('ser: was jemand IST', `<p class="t-txt">ser beschreibt das Wesen, das was dauerhaft zu jemandem gehört:</p>${xTab([['Name', 'Soy Robert.'], ['Herkunft', 'Somos de Austria.'], ['Beruf', 'Mi madre es médica.'], ['Aussehen', 'Es alto y rubio.'], ['Charakter', 'Son simpáticos.'], ['Besitz', 'Es de Ana.'], ['Tag, Uhrzeit', 'Hoy es lunes.']])}`));
  st.push(pk(0)); st.push(pk(2)); st.push(pk(3));
  st.push(P_('estar: WO und WIE GEHT ES', `<p class="t-txt">estar sagt, wo jemand ist und wie es ihm gerade geht:</p>${xTab([['Ort', 'Estamos en Villach.'], ['Befinden', '¿Cómo estás? Estoy bien.'], ['Zustand gerade', 'Estoy cansado.'], ['Familienstand', 'Están casados.'], ['Pension', 'Está jubilado.']])}<p class="t-txt">Merksatz: <b>Wie jemand IST → ser. Wo er ist und wie es ihm GEHT → estar.</b></p>`));
  st.push(pk(10)); st.push(pk(12)); st.push(pk(15));
  st.push(P_('Gleiches Wort, andere Bedeutung', `${xTab([['Es aburrido.', 'Er ist langweilig.'], ['Está aburrido.', 'Er langweilt sich.'], ['Es lista.', 'Sie ist klug.'], ['Está lista.', 'Sie ist fertig.'], ['Es guapa.', 'Sie ist hübsch.'], ['Está guapa hoy.', 'Sie sieht heute hübsch aus.']])}<p class="t-txt">Im Test sind Beschreibungen von Personen (Aussehen, Charakter) fast immer <b>ser</b>.</p>`));
  shuffle([1, 4, 5, 6, 7, 8, 9, 11, 13, 14, 16, 17, 18, 19]).slice(0, 5).forEach(i => st.push(pk(i)));
  shuffle(SE.map((_, i) => i)).slice(0, 6).forEach((i, n) => { const [q, a, v, why, de] = it(i); st.push(T_(q, `${de} (${v})`, a, why, n < 3)); });
  return st;
}
const seItems = () => SE.map(([q, a, v, why, de]) => ({ q, sub: de, a: [a], show: a, why, say: q.replace('___', a) }));

// --- 3. Adjektive anpassen ---
// [m Einzahl, f Einzahl, m Mehrzahl, f Mehrzahl, deutsch, Regel]
const ADJ = [
  ['alto', 'alta', 'altos', 'altas', 'groß', 'o'], ['simpático', 'simpática', 'simpáticos', 'simpáticas', 'nett', 'o'], ['rubio', 'rubia', 'rubios', 'rubias', 'blond', 'o'],
  ['delgado', 'delgada', 'delgados', 'delgadas', 'schlank', 'o'], ['cariñoso', 'cariñosa', 'cariñosos', 'cariñosas', 'liebevoll', 'o'], ['tímido', 'tímida', 'tímidos', 'tímidas', 'schüchtern', 'o'],
  ['inteligente', 'inteligente', 'inteligentes', 'inteligentes', 'intelligent', 'e'], ['amable', 'amable', 'amables', 'amables', 'freundlich', 'e'], ['alegre', 'alegre', 'alegres', 'alegres', 'fröhlich', 'e'],
  ['joven', 'joven', 'jóvenes', 'jóvenes', 'jung', 'k'], ['azul', 'azul', 'azules', 'azules', 'blau', 'k'], ['marrón', 'marrón', 'marrones', 'marrones', 'braun', 'k'], ['feliz', 'feliz', 'felices', 'felices', 'glücklich', 'k'],
  ['optimista', 'optimista', 'optimistas', 'optimistas', 'optimistisch', 'ista'],
  ['trabajador', 'trabajadora', 'trabajadores', 'trabajadoras', 'fleißig', 'or'], ['hablador', 'habladora', 'habladores', 'habladoras', 'gesprächig', 'or'],
  ['español', 'española', 'españoles', 'españolas', 'spanisch', 'nat'], ['alemán', 'alemana', 'alemanes', 'alemanas', 'deutsch', 'nat'],
];
const ADJ_R = { o: 'Endet auf -o: -o, -a, -os, -as.', e: 'Endet auf -e: gleich für männlich und weiblich, Mehrzahl + s.', k: 'Endet auf Konsonant: gleich für männlich und weiblich, Mehrzahl + es (z wird c, Akzent kann wandern: joven → jóvenes, marrón → marrones).', ista: 'Endet auf -ista: gleich für männlich und weiblich, Mehrzahl + s.', or: 'Endet auf -or: weiblich + a, Mehrzahl -ores / -oras.', nat: 'Nationalität: weiblich + a (Akzent fällt weg), Mehrzahl + es / + as.' };
// [Nomen, Geschlecht, Zahl, deutsch]
const ANOUN = [['mi madre', 'f', 's', 'meine Mutter'], ['mi padre', 'm', 's', 'mein Vater'], ['mis hermanas', 'f', 'p', 'meine Schwestern'], ['mis primos', 'm', 'p', 'meine Cousins'], ['la profesora', 'f', 's', 'die Lehrerin'], ['los abuelos', 'm', 'p', 'die Großeltern'], ['mi tía', 'f', 's', 'meine Tante'], ['las chicas', 'f', 'p', 'die Mädchen'], ['Ana y Pedro', 'm', 'p', 'Ana und Pedro']];
const aForm = (a, g, n) => a[(g === 'f' ? 1 : 0) + (n === 'p' ? 2 : 0)];
const verbSer = n => n === 'p' ? 'son' : 'es';
const adjBody = () => `<div class="card t-card"><h3 class="t-h">Das Adjektiv passt sich an</h3><p class="g-note">Ein Adjektiv richtet sich nach dem Nomen: <b>männlich oder weiblich</b> und <b>Einzahl oder Mehrzahl</b>. Es steht meistens nach dem Nomen: un chico <b>alto</b>, una chica <b>alta</b>.</p>
  ${xTab([['-o', 'alto, alta, altos, altas'], ['-e', 'inteligente, inteligentes'], ['Konsonant', 'azul, azules · joven, jóvenes · feliz, felices'], ['-ista', 'optimista, optimistas'], ['-or', 'trabajador, trabajadora, trabajadores, trabajadoras'], ['Nationalität', 'español, española · alemán, alemana, alemanes']], ['Endung', 'Formen'])}
  <p class="g-note"><b>Gemischte Gruppe</b> (Männer und Frauen): immer männliche Mehrzahl. Ana y Pedro son altos.</p>
  <p class="g-note">Auch nach ser und bei den Haaren und Augen: Mis hermanas son rubi<b>as</b>. Tiene los ojos azul<b>es</b>.</p></div>`;
function adjSteps() {
  const st = [], pk = (a, nn) => { const f = aForm(a, nn[1], nn[2]); return K_(`${nn[0]} ${verbSer(nn[2])} ___`, `${a[0]} · ${a[4]}`, f, [a[0], a[1], a[2], a[3]], ADJ_R[a[5]], `${nn[0]} ${verbSer(nn[2])} ${f}`); };
  const by = r => ADJ.filter(a => a[5] === r), N = k => ANOUN[k];
  st.push(P_('Das Adjektiv passt sich an', `<p class="t-txt">Im Deutschen sagt man „Er ist groß“ und „Sie ist groß“. Im Spanischen ändert sich das Adjektiv mit:</p>${xEx([['Mi padre es alto.', 'Mein Vater ist groß.'], ['Mi madre es alta.', 'Meine Mutter ist groß.'], ['Mis primos son altos.', 'Meine Cousins sind groß.'], ['Mis hermanas son altas.', 'Meine Schwestern sind groß.']])}<p class="t-txt">Zwei Fragen: <b>männlich oder weiblich?</b> und <b>eins oder mehrere?</b></p>`));
  st.push(P_('Endung -o: vier Formen', `${xTab([['', 'Einzahl', 'Mehrzahl'], ['männlich', 'simpático', 'simpáticos'], ['weiblich', 'simpática', 'simpáticas']])}<p class="t-txt">Die meisten Adjektive enden auf -o. Weiblich wird -a, Mehrzahl hängt -s an.</p>`));
  shuffle(by('o')).slice(0, 3).forEach((a, i) => st.push(pk(a, N([0, 2, 3][i]))));
  st.push(P_('Endung -e, -ista oder Konsonant: nur zwei Formen', `${xTab([['-e', 'inteligente → inteligentes'], ['-ista', 'optimista → optimistas'], ['Konsonant', 'azul → azules, joven → jóvenes'], ['-z', 'feliz → felices']])}<p class="t-txt">Männlich und weiblich sind gleich. Nur die Mehrzahl ändert sich: nach Vokal <b>+s</b>, nach Konsonant <b>+es</b>.</p>`));
  [by('e')[0], by('k')[0], by('k')[1]].forEach((a, i) => st.push(pk(a, N([4, 5, 7][i]))));
  st.push(P_('Aufpassen: -or und Nationalitäten', `${xTab([['trabajador', 'trabajadora', 'trabajadores', 'trabajadoras'], ['español', 'española', 'españoles', 'españolas'], ['alemán', 'alemana', 'alemanes', 'alemanas']], ['m', 'f', 'm Mz.', 'f Mz.'])}<p class="t-txt">Diese bekommen trotz Konsonant ein <b>-a</b> für weiblich. Bei alemán fällt der Akzent dann weg.</p>`));
  st.push(pk(by('or')[0], N(0))); st.push(pk(by('nat')[0], N(2)));
  st.push(P_('Gemischte Gruppe', `<p class="t-txt">Sind Männer und Frauen zusammen, nimmt man <b>immer die männliche Mehrzahl</b>.</p>${xEx([['Ana y Pedro son simpáticos.', 'Ana und Pedro sind nett.'], ['Mis padres son altos.', 'Meine Eltern sind groß.']])}`));
  st.push(pk(by('o')[1], N(8)));
  shuffle(ADJ).slice(0, 6).forEach((a, i) => { const nn = shuffle(ANOUN)[0], f = aForm(a, nn[1], nn[2]); st.push(T_(`${nn[0]} ${verbSer(nn[2])} ___`, `${a[0]} · ${a[4]}`, f, ADJ_R[a[5]], i < 3, `${nn[0]} ${verbSer(nn[2])} ${f}`)); });
  return st;
}
const adjItems = () => shuffle(ADJ).map(a => { const nn = shuffle(ANOUN)[0], f = aForm(a, nn[1], nn[2]); return { q: `${nn[0]} ${verbSer(nn[2])} ___`, sub: `${a[0]} · ${a[4]}`, a: [f], show: f, why: ADJ_R[a[5]], say: `${nn[0]} ${verbSer(nn[2])} ${f}` }; });

// --- 4. gustar, encantar, interesar, parecer ---
const GV = { gustar: ['gusta', 'gustan', 'mögen'], encantar: ['encanta', 'encantan', 'lieben'], interesar: ['interesa', 'interesan', 'interessieren'] };
const GWHO = [['a mí', 'me', 'ich'], ['a ti', 'te', 'du'], ['a él / a ella / a usted', 'le', 'er / sie / Sie'], ['a nosotros', 'nos', 'wir'], ['a vosotros', 'os', 'ihr'], ['a ellos / a ellas / a ustedes', 'les', 'sie / Sie']];
const GWHO_X = [['(a mí)', 'me'], ['(a ti)', 'te'], ['A Ana', 'le'], ['A mi padre', 'le'], ['(a nosotros)', 'nos'], ['(a vosotros)', 'os'], ['A mis abuelos', 'les'], ['A mis primas', 'les']];
const GTH = [['la música', 0], ['los perros', 1], ['bailar', 0], ['el fútbol', 0], ['las películas de terror', 1], ['viajar', 0], ['la historia', 0], ['los idiomas', 1], ['el chocolate', 0], ['las matemáticas', 1]];
const gusBody = () => `<div class="card t-card"><h3 class="t-h">So funktioniert gustar</h3><p class="g-note">Wörtlich: „mir <b>gefällt</b> etwas“. Die Sache ist das Subjekt, darum richtet sich das Verb nach der <b>Sache</b>, nicht nach der Person.</p>
  ${xTab([['eine Sache oder ein Verb', 'me gusta la música · me gusta bailar'], ['mehrere Sachen', 'me gustan los perros']])}
  ${xTab(GWHO.map(([a, p, d]) => [a, `<b>${p}</b> gusta(n)`, d]))}
  <p class="g-note">Mit Namen: <b>A Ana le gusta</b> el fútbol. <b>A mis padres les gustan</b> los perros. „a mí“ betont nur, <b>me</b> muss trotzdem stehen.</p></div>
  <div class="card t-card"><h3 class="t-h">encantar und interesar gehen genauso</h3>${xTab([['me encanta(n)', 'ich liebe (sehr stark, nie „mucho“ dazu)'], ['me interesa(n)', 'mich interessiert / interessieren'], ['me gusta(n)', 'ich mag']])}
  <p class="g-note">Skala: no me gusta nada · no me gusta · me gusta · me gusta mucho · me encanta</p></div>
  <div class="card t-card"><h3 class="t-h">parecer = finden, halten von</h3>${xEx([['¿Qué te parece el libro?', 'Wie findest du das Buch?'], ['Me parece interesante.', 'Ich finde es interessant.'], ['Tus amigos me parecen simpáticos.', 'Ich finde deine Freunde nett.']])}
  <p class="g-note">Eine Sache: <b>parece</b>, mehrere: <b>parecen</b>. Das Adjektiv passt sich an die Sache an.</p></div>
  <div class="card t-card"><h3 class="t-h">Antworten: también und tampoco</h3>${xTab([['Me gusta.', 'A mí también. (ich auch)', 'A mí no. (ich nicht)'], ['No me gusta.', 'A mí tampoco. (ich auch nicht)', 'A mí sí. (ich schon)']])}</div>`;
function gusQ(verb) { const [w, p] = shuffle(GWHO_X)[0], [th, pl] = shuffle(GTH)[0], f = `${p} ${GV[verb][pl]}`; return { q: `${w} ___ ${th}`, sub: `${verb}${pl ? ' · mehrere Sachen' : ''}`, a: f, why: `${p}, weil ${w.replace(/[()]/g, '')}; ${GV[verb][pl]}, weil ${pl ? 'mehrere Sachen' : 'eine Sache'}.`, say: `${w.replace(/[()]/g, '')} ${f} ${th}` }; }
const PAR = [['(a mí) El libro ___ interesante.', 'me parece', 'Eine Sache (el libro): parece.'], ['(a mí) Tus padres ___ simpáticos.', 'me parecen', 'Mehrere (tus padres): parecen.'], ['¿Qué ___ la película? (a ti)', 'te parece', 'a ti → te, eine Sache → parece.'], ['A Ana las clases ___ aburridas.', 'le parecen', 'A Ana → le, mehrere → parecen.']];
const TT = [['Me gusta el fútbol. (Du auch.)', 'a mí también', 'Zustimmung zu einem positiven Satz: también.'], ['No me gusta el café. (Du auch nicht.)', 'a mí tampoco', 'Zustimmung zu einem verneinten Satz: tampoco.'], ['No me gusta bailar. (Du schon.)', 'a mí sí', 'Widerspruch zu einem verneinten Satz: a mí sí.'], ['Me encantan los perros. (Du nicht.)', 'a mí no', 'Widerspruch zu einem positiven Satz: a mí no.']];
function gusSteps() {
  const st = [], one = v => { const x = gusQ(v); return K_(x.q, x.sub, x.a, ['me', 'te', 'le', 'nos', 'les'].flatMap(p => [`${p} ${GV[v][0]}`, `${p} ${GV[v][1]}`]).filter(o => o.split(' ')[0] === x.a.split(' ')[0] || o.split(' ')[1] === x.a.split(' ')[1]), x.why, x.say); };
  st.push(P_('So funktioniert gustar', `<p class="t-txt">„Me gusta la música“ heißt wörtlich: <b>Mir gefällt die Musik.</b> Die Musik ist das Subjekt. Darum richtet sich das Verb nach der Sache:</p>${xEx([['Me gusta la música.', 'eine Sache → gusta'], ['Me gusta bailar.', 'ein Verb → gusta'], ['Me gustan los perros.', 'mehrere Sachen → gustan']])}`));
  st.push(K_('(a mí) ___ los perros', 'gustar', 'me gustan', ['me gusta', 'me gusto', 'mi gustan'], 'los perros sind mehrere → gustan.', 'me gustan los perros'));
  st.push(K_('(a mí) ___ bailar', 'gustar', 'me gusta', ['me gustan', 'me gusto', 'yo gusta'], 'Ein Verb → immer gusta.', 'me gusta bailar'));
  st.push(P_('Wem gefällt es?', `${xTab(GWHO.map(([a, p, d]) => [a, `<b>${p}</b> gusta(n)`, d]))}<p class="t-txt">Bei einem Namen steht <b>a</b> davor, und das kleine Wort trotzdem: <b>A Ana le gusta</b> el fútbol. <b>A mis padres les gustan</b> los perros.</p>`, 'me gusta, te gusta, le gusta, nos gusta, os gusta, les gusta'));
  st.push(K_('A mis abuelos ___ viajar', 'gustar', 'les gusta', ['le gusta', 'les gustan', 'nos gusta'], 'mis abuelos → les; viajar ist ein Verb → gusta.', 'a mis abuelos les gusta viajar'));
  st.push(K_('A Ana ___ las flores', 'gustar', 'le gustan', ['les gustan', 'le gusta', 'la gustan'], 'Ana (eine Person) → le; las flores (mehrere) → gustan.', 'a Ana le gustan las flores'));
  st.push(P_('encantar und interesar: genau gleich', `${xEx([['Me encanta el chocolate.', 'Ich liebe Schokolade.'], ['Nos encantan las películas.', 'Wir lieben Filme.'], ['Me interesa la historia.', 'Mich interessiert Geschichte.'], ['¿Te interesan los idiomas?', 'Interessieren dich Sprachen?']])}<p class="t-txt">Achtung: <b>me encanta</b> ist schon das Stärkste. Nie „me encanta mucho“ sagen.</p><p class="t-txt">no me gusta nada · no me gusta · me gusta · me gusta mucho · me encanta</p>`));
  st.push(one('encantar')); st.push(one('interesar'));
  st.push(P_('parecer: wie findest du …?', `${xEx([['¿Qué te parece el libro?', 'Wie findest du das Buch?'], ['Me parece interesante.', 'Ich finde es interessant.'], ['Tus padres me parecen simpáticos.', 'Ich finde deine Eltern nett.']])}<p class="t-txt">Auch hier zählt die Sache: eine → <b>parece</b>, mehrere → <b>parecen</b>. Und das Adjektiv passt sich an.</p>`));
  PAR.slice(0, 2).forEach(([q, a, why]) => st.push(K_(q, 'parecer', a, ['me parece', 'me parecen', 'me parezco', 'te parece'], why)));
  st.push(P_('Antworten: también und tampoco', `${xTab([['Me gusta.', 'A mí también.', 'A mí no.'], ['No me gusta.', 'A mí tampoco.', 'A mí sí.']], ['Satz', 'gleiche Meinung', 'andere Meinung'])}<p class="t-txt"><b>también</b> = auch (nach einem Ja-Satz), <b>tampoco</b> = auch nicht (nach einem Nein-Satz).</p>`));
  TT.slice(0, 2).forEach(([q, a, why]) => st.push(K_(q, 'Antwort', a, TT.map(t => t[1]), why)));
  [gusQ('gustar'), gusQ('gustar'), gusQ('encantar'), gusQ('interesar')].forEach((x, i) => st.push(T_(x.q, x.sub, x.a, x.why, i < 2, x.say)));
  st.push(T_(PAR[2][0], 'parecer', PAR[2][1], PAR[2][2], false));
  return st;
}
const gusItems = () => [...['gustar', 'gustar', 'gustar', 'encantar', 'encantar', 'interesar', 'interesar'].map(v => { const x = gusQ(v); return { q: x.q, sub: x.sub, a: [x.a], show: x.a, why: x.why, say: x.say }; }), ...PAR.map(([q, a, why]) => ({ q, sub: 'parecer', a: [a], show: a, why })), ...TT.map(([q, a, why]) => ({ q, sub: 'Antwort', a: [a, a.replace('a mí', 'a mi')], show: a, why }))];

// --- 5. Fragewörter ---
const FW = [['¿qué?', 'was? welche/r/s?'], ['¿quién?', 'wer? (eine Person)'], ['¿quiénes?', 'wer? (mehrere)'], ['¿dónde?', 'wo?'], ['¿de dónde?', 'woher?'], ['¿adónde?', 'wohin?'], ['¿cuándo?', 'wann?'], ['¿cómo?', 'wie?'], ['¿cuánto/-a?', 'wie viel?'], ['¿cuántos/-as?', 'wie viele?'], ['¿cuál? / ¿cuáles?', 'welche/r/s? (Auswahl)'], ['¿por qué?', 'warum?'], ['¿para qué?', 'wozu?'], ['¿a qué hora?', 'um wie viel Uhr?'], ['¿con quién?', 'mit wem?'], ['¿de quién?', 'wem gehört? wessen?']];
// [Frage mit Lücke, Lösung, deutsch, Grund]
const FQ = [
  ['¿___ hermanos tienes?', 'cuántos', 'Wie viele Geschwister hast du?', 'hermanos ist männlich, Mehrzahl → cuántos.'],
  ['¿___ hermanas tienes?', 'cuántas', 'Wie viele Schwestern hast du?', 'hermanas ist weiblich, Mehrzahl → cuántas.'],
  ['¿___ cuesta el libro?', 'cuánto', 'Wie viel kostet das Buch?', 'Preis → cuánto.'],
  ['¿___ eres?', 'de dónde', 'Woher kommst du?', 'Herkunft: ser de → ¿de dónde?'],
  ['¿___ vives?', 'dónde', 'Wo wohnst du?', 'Ort → ¿dónde?'],
  ['¿___ vas?', 'adónde', 'Wohin gehst du?', 'Richtung (ir) → ¿adónde?'],
  ['¿___ es tu número de teléfono?', 'cuál', 'Wie ist deine Telefonnummer?', 'Bei ser + Nomen (Nummer, Adresse, Name) nimmt man cuál, nicht qué.'],
  ['¿___ son tus colores favoritos?', 'cuáles', 'Welche sind deine Lieblingsfarben?', 'Mehrzahl → cuáles.'],
  ['¿___ son ellos?', 'quiénes', 'Wer sind sie?', 'Mehrere Personen → quiénes.'],
  ['¿___ es tu profesora?', 'quién', 'Wer ist deine Lehrerin?', 'Eine Person → quién.'],
  ['¿___ estudias español? Porque me gusta.', 'por qué', 'Warum lernst du Spanisch? Weil es mir gefällt.', 'warum = por qué (getrennt, Akzent). weil = porque (zusammen).'],
  ['¿___ te llamas?', 'cómo', 'Wie heißt du?', 'wie → cómo.'],
  ['¿___ es tu cumpleaños?', 'cuándo', 'Wann ist dein Geburtstag?', 'wann → cuándo.'],
  ['¿___ haces? Soy estudiante.', 'qué', 'Was machst du? Ich bin Schüler.', 'was → qué.'],
  ['¿___ vives? Con mis padres.', 'con quién', 'Mit wem wohnst du? Mit meinen Eltern.', 'Präposition kommt vor das Fragewort: con quién.'],
  ['¿___ empieza la clase?', 'a qué hora', 'Um wie viel Uhr beginnt der Unterricht?', 'Uhrzeit → a qué hora.'],
  ['¿___ es el coche? Es de mi tío.', 'de quién', 'Wem gehört das Auto? Meinem Onkel.', 'Besitz → de quién.'],
  ['¿___ es tu hermano? Es alto y simpático.', 'cómo', 'Wie ist dein Bruder? Groß und nett.', 'Beschreibung (Aussehen, Charakter) → cómo.'],
];
const FW_ALL = ['qué', 'quién', 'quiénes', 'dónde', 'de dónde', 'adónde', 'cuándo', 'cómo', 'cuánto', 'cuánta', 'cuántos', 'cuántas', 'cuál', 'cuáles', 'por qué', 'a qué hora', 'con quién', 'de quién'];
const fwBody = () => `<div class="card t-card"><h3 class="t-h">Die Fragewörter</h3>${xTab(FW)}<p class="g-note">Alle Fragewörter haben einen <b>Akzent</b>. Vorne steht <b>¿</b>, hinten <b>?</b>.</p></div>
  <div class="card t-card"><h3 class="t-h">Die Fallen</h3>${xTab([['quién / quiénes', 'eine Person oder mehrere: ¿Quiénes son?'], ['cuánto / cuánta / cuántos / cuántas', 'passt sich an: ¿Cuántas hermanas tienes?'], ['qué oder cuál', 'qué + Nomen: ¿Qué libro? · cuál + es: ¿Cuál es tu número?'], ['dónde / adónde / de dónde', 'wo / wohin (ir) / woher (ser de)'], ['por qué / porque', 'warum? (getrennt, Akzent) / weil (zusammen)'], ['Präposition vorne', '¿Con quién? ¿De quién? ¿A qué hora?']])}</div>`;
function fwSteps() {
  const st = [], pk = i => { const [q, a, de, why] = FQ[i]; return K_(q, de, a, shuffle(FW_ALL.filter(x => x !== a)).slice(0, 2).concat(FW_ALL.filter(x => x !== a && (x.startsWith(a.slice(0, 3)) || a.includes(x)))), why); };
  st.push(P_('Die Fragewörter', `${xTab(FW.slice(0, 8))}<p class="t-txt">Alle haben einen <b>Akzent</b>, und die Frage beginnt mit <b>¿</b>.</p>`));
  [11, 4, 12, 13].forEach(i => st.push(pk(i)));
  st.push(P_('quién oder quiénes?', `${xEx([['¿Quién es?', 'Wer ist das? (eine Person)'], ['¿Quiénes son?', 'Wer sind die? (mehrere)']])}`));
  st.push(pk(8));
  st.push(P_('cuánto passt sich an', `${xTab([['¿Cuánto cuesta?', 'wie viel (Geld, unbestimmt)'], ['¿Cuánta agua?', 'weiblich, Einzahl'], ['¿Cuántos hermanos?', 'männlich, Mehrzahl'], ['¿Cuántas hermanas?', 'weiblich, Mehrzahl']])}<p class="t-txt">Wie ein Adjektiv: Es richtet sich nach dem Nomen danach.</p>`));
  st.push(pk(0)); st.push(pk(1));
  st.push(P_('wo, wohin, woher', `${xTab([['¿Dónde vives?', 'Wo wohnst du?'], ['¿Adónde vas?', 'Wohin gehst du? (mit ir)'], ['¿De dónde eres?', 'Woher kommst du? (mit ser de)']])}`));
  st.push(pk(3)); st.push(pk(5));
  st.push(P_('qué oder cuál?', `<p class="t-txt"><b>qué</b> steht vor einem Nomen oder fragt nach „was“: ¿Qué libro lees? ¿Qué haces?</p><p class="t-txt"><b>cuál</b> steht vor <b>es / son</b>, wenn man nach einer Angabe aus vielen möglichen fragt: <b>¿Cuál es</b> tu número / tu dirección / tu color favorito?</p>`));
  st.push(pk(6));
  st.push(P_('por qué oder porque?', `${xEx([['¿Por qué estudias español?', 'Warum lernst du Spanisch?'], ['Porque me gusta.', 'Weil es mir gefällt.']])}<p class="t-txt">Frage: zwei Wörter mit Akzent. Antwort: ein Wort ohne Akzent.</p><p class="t-txt">Und Präpositionen kommen nach vorne: <b>¿Con quién?</b> <b>¿De quién?</b> <b>¿A qué hora?</b></p>`));
  st.push(pk(10)); st.push(pk(14));
  shuffle(FQ.map((_, i) => i)).slice(0, 6).forEach((i, n) => { const [q, a, de, why] = FQ[i]; st.push(T_(q, de, a, why, n < 3)); });
  return st;
}
const fwItems = () => FQ.map(([q, a, de, why]) => ({ q, sub: de, a: [a], show: a, why, say: q.replace('___', a) }));

// --- 6. Posesivos ---
const possBody = () => `<div class="card t-card"><h3 class="t-h">Wem gehört es?</h3>${xTab([['yo', 'mi · mis', 'mein'], ['tú', 'tu · tus', 'dein'], ['él / ella / usted', 'su · sus', 'sein / ihr / Ihr'], ['nosotros', 'nuestro/-a · nuestros/-as', 'unser'], ['vosotros', 'vuestro/-a · vuestros/-as', 'euer'], ['ellos / ustedes', 'su · sus', 'ihr / Ihr']])}
  <p class="g-note"><b>1.</b> Wem es gehört, bestimmt das Wort (mi, tu, su …). <b>2.</b> Das Ding bestimmt die Endung: mehrere Dinge + s. Nur nuestro und vuestro haben auch -o / -a.</p>
  ${xEx([['mi hermano · mis hermanos', 'mein Bruder · meine Brüder'], ['nuestra madre · nuestros abuelos', 'unsere Mutter · unsere Großeltern'], ['su padre', 'sein, ihr oder Ihr Vater']])}
  <p class="g-note">Achtung: <b>tu</b> (dein) ohne Akzent, <b>tú</b> (du) mit Akzent. <b>mi</b> (mein) ohne, <b>mí</b> (a mí) mit.</p></div>`;
function possSteps() {
  const st = [], one = (o, n) => { const x = poss(o, n), opts = [x.full, ...OWN.map((_, k) => poss(k, n).full), n[2] === 's' ? poss(o, [n[0] + 's', n[1], 'p', n[3]]).full : '']; return K_(x.de, `(${OWN[o][0]}) ___ ${n[0]}`, x.full, [...new Set(opts)], o === 3 || o === 4 ? 'nuestro/vuestro: Endung passt sich an das Ding an (Geschlecht und Zahl).' : 'Das Ding bestimmt: eins → ohne s, mehrere → mit s.', x.full); };
  st.push(P_('mi, tu, su …', `${xTab([['yo', 'mi'], ['tú', 'tu'], ['él / ella / usted', 'su'], ['nosotros', 'nuestro'], ['vosotros', 'vuestro'], ['ellos / ustedes', 'su']])}<p class="t-txt">Sie stehen vor dem Nomen: <b>mi madre</b>, <b>tu padre</b>, <b>su hermano</b>.</p>`, 'mi, tu, su, nuestro, vuestro, su'));
  st.push(one(0, NOUNS[9])); st.push(one(1, NOUNS[4]));
  st.push(P_('Mehrere Dinge: + s', `${xEx([['mi hermano → mis hermanos', 'mein Bruder → meine Brüder'], ['tu prima → tus primas', 'deine Cousine → deine Cousinen'], ['su hijo → sus hijos', 'sein Sohn → seine Kinder']])}<p class="t-txt">Nicht die Person zählt, sondern das <b>Ding</b>: Ich habe mehrere Brüder → <b>mis</b> hermanos.</p>`));
  st.push(one(0, NOUNS[2])); st.push(one(2, NOUNS[8]));
  st.push(P_('nuestro und vuestro: vier Formen', `${xTab([['', 'Einzahl', 'Mehrzahl'], ['männlich', 'nuestro tío', 'nuestros tíos'], ['weiblich', 'nuestra tía', 'nuestras tías']])}<p class="t-txt">Nur nuestro und vuestro passen sich auch an männlich und weiblich an. Wieder bestimmt das <b>Ding</b>: nuestr<b>a</b> madre, auch wenn „wir“ Jungs sind.</p>`));
  st.push(one(3, NOUNS[9])); st.push(one(3, NOUNS[13])); st.push(one(4, NOUNS[5]));
  st.push(P_('su hat viele Bedeutungen', `<p class="t-txt"><b>su padre</b> kann heißen: sein Vater, ihr Vater, Ihr Vater oder ihr (Mehrzahl) Vater. Wenn es unklar ist, sagt man: <b>el padre de Ana</b>.</p><p class="t-txt">Und: <b>tu</b> (dein) hat keinen Akzent, <b>tú</b> (du) schon.</p>`));
  shuffle(OWN.map((_, k) => k)).slice(0, 5).forEach((o, i) => { const n = shuffle(NOUNS)[0], x = poss(o, n); st.push(T_(x.de, `(${OWN[o][0]}) ___ ${n[0]}`, [x.full, x.es], 'Wem es gehört → mi/tu/su/nuestro …; Endung nach dem Ding.', i < 2, x.full)); });
  return st;
}

// Alles für den Test zusammen: Lektionen mit Erklärung, Schritten und Abfrage
const XL = { basis: { body: basisBody, steps: basisSteps, items: basisItems }, serestar: { body: seBody, steps: seSteps, items: seItems }, adj: { body: adjBody, steps: adjSteps, items: adjItems }, gus: { body: gusBody, steps: gusSteps, items: gusItems }, frage: { body: fwBody, steps: fwSteps, items: fwItems }, poss: { body: possBody, steps: possSteps, items: null } };
// Für den Spickzettel auf der Testseite
export const cheatSheet = id => XL[id] ? XL[id].body() : '';

export const TOPICS = [
  { id: 'basis', t: 'Personen und Konjugieren', s: 'nosotros, vosotros, ustedes oder ellos?', col: ['#ff9f43', '#c96f12'], test: true },
  { id: 'pron', t: 'Personalpronomen', s: 'yo, tú, él, ella, usted …', col: ['#ffb84d', '#c98419'] },
  { id: 'ser', t: 'ser', s: 'soy, eres, es …', col: ['#ff5fa2', '#c93a78'], verb: 'ser' },
  { id: 'estar', t: 'estar', s: 'estoy, estás, está …', col: ['#5aa9ff', '#2f6fc4'], verb: 'estar' },
  { id: 'serestar', t: 'ser oder estar?', s: 'Wann welches „sein“?', col: ['#8f7bff', '#5a46c9'], test: true },
  { id: 'tener', t: 'tener', s: 'tengo, tienes, tenemos …', col: ['#7ed492', '#3f9a57'], verb: 'tener' },
  { id: 'poder', t: 'poder', s: 'puedo, puedes, podemos …', col: ['#b58cff', '#7a52c7'], verb: 'poder' },
  { id: 'llamarse', t: 'llamarse', s: 'me llamo, te llamas …', col: ['#ff8a6b', '#c75438'], verb: 'llamarse' },
  { id: 'reg', t: 'Verben auf -ar, -er, -ir', s: 'hablo, comes, vivimos …', col: ['#43c6c0', '#21857f'] },
  { id: 'aus', t: 'Ausnahmen', s: 'tengo, quiero, puedo, voy …', col: ['#ff7a59', '#c24a2c'] },
  { id: 'sert', t: 'ser in allen Zeiten', s: 'fui, era, seré, sería, sea', col: ['#ff6fcf', '#b83c93'] },
  { id: 'poss', t: 'Posesivos: mi, tu, su, nuestro …', s: 'Wem gehört es?', col: ['#ffd54d', '#c9a019'], test: true },
  { id: 'adj', t: 'Adjektive anpassen', s: 'alto, alta, altos, altas', col: ['#4dd0e1', '#1f8f9c'], test: true },
  { id: 'gus', t: 'gustar, encantar, interesar, parecer', s: 'me gusta, me encantan, me parece …', col: ['#9ad14b', '#5f9a1d'], test: true },
  { id: 'frage', t: 'Fragewörter', s: 'qué, quién, cuál, dónde …', col: ['#f06292', '#b03562'], test: true },
];

// Aufgaben eines Themas: { q, sub, a: [richtige Antworten], show, say }
function items(id) {
  const T = TOPICS.find(t => t.id === id);
  if (T && T.verb) { const v = IRR[T.verb]; return v.forms.map((f, p) => ({ q: `${PR[p]} · ${T.verb}`, sub: v.deForms[p], a: [f, `${PRSAY[p]} ${f}`], show: f, why: whyOf(T.verb, v.forms, p), say: (T.verb === 'llamarse' ? '' : PRSAY[p] + ' ') + f })); }
  if (XL[id] && XL[id].items) return XL[id].items();
  if (id === 'pron') return [...PRON.map(([d, e]) => ({ q: d, sub: 'auf Spanisch', a: e.split(' / '), show: e, say: e.split(' / ')[0] })), ...PRON.slice(0, 5).map(([d, e]) => ({ q: e.split(' / ')[0], sub: 'auf Deutsch', a: [d.replace(/\s*\(.*\)/, ''), d], show: d, de: true, say: e.split(' / ')[0] }))];
  if (id === 'reg') return shuffle(REG).slice(0, 16).map(([inf, de]) => { const p = Math.floor(Math.random() * 6), f = reg(inf)[p]; return { q: `${PR[p]} · ${inf}`, sub: `${PRDE[p]} · ${de}`, a: [f, `${PRSAY[p]} ${f}`], show: f, why: `Regelmäßig: Stamm ${inf.slice(0, -2)}- plus Endung -${END[inf.slice(-2)][p]}.`, say: `${PRSAY[p]} ${f}` }; });
  if (id === 'aus') return shuffle(AUS).slice(0, 16).map(([inf, de, forms, g, extra]) => { const x = exc(inf, forms), ps = [0, 1, 2, 3, 4, 5].filter(p => x[p]), p = Math.random() < .75 && ps.length ? shuffle(ps)[0] : Math.floor(Math.random() * 6); return { q: `${PR[p]} · ${inf}`, sub: `${PRDE[p]} · ${de}`, a: [forms[p], `${PRSAY[p]} ${forms[p]}`], show: forms[p], why: whyOf(inf, forms, p, extra) || AUS_G[g].r, say: `${PRSAY[p]} ${forms[p]}` }; });
  if (id === 'sert') return SERT.flatMap(([n, de, fs]) => fs.map((f, p) => ({ q: `${PR[p]} · ser`, sub: `${n}: ${de}`, a: [f, `${PRSAY[p]} ${f}`], show: f, say: `${PRSAY[p]} ${f}` })));
  if (id === 'poss') return OWN.flatMap((o, oi) => shuffle(NOUNS).slice(0, 3).map(n => { const x = poss(oi, n); return { q: x.de, sub: `(${o[0]}) ___ ${n[0]}`, a: [x.full, x.es], show: x.full, say: x.full }; }));
  if (id === 'gus') return GUS.flatMap(([pr, de, who]) => shuffle(THINGS).slice(0, 2).map(([es, d, pl]) => { const v = `${pr} ${pl ? 'gustan' : 'gusta'}`; return { q: `${de} ${d}`, sub: `(${who}) ___ ${es}`, a: [`${v} ${es}`, v], show: `${v} ${es}`, say: `${v} ${es}` }; }));
  if (id === 'mix') return TOPICS.flatMap(t => shuffle(items(t.id)).slice(0, 3));
  if (id === 'probe') return ['basis', 'serestar', 'adj', 'gus', 'frage', 'poss'].flatMap(t => shuffle(items(t)).slice(0, t === 'poss' ? 3 : 4));
  return [];
}

/* ---------- Fortschritt (nur auf diesem Gerät) ---------- */
const KEY = 'palabra.gram';
const prog = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
function saveProg(id, pct) { const p = prog(); const o = p[id] || { best: 0, n: 0 }; o.best = Math.max(o.best, pct); o.last = pct; o.n++; p[id] = o; try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { } }

/* ---------- Antworten prüfen ---------- */
const clean = s => String(s || '').toLowerCase().replace(/[¿?¡!.,;:"„“”]/g, ' ').replace(/\s+/g, ' ').trim();
const plain = s => clean(s).normalize('NFD').replace(/[̀-ͯ]/g, '');
function check(input, it) {
  const a = clean(input); if (!a) return { ok: false };
  const acc = [...it.a, it.show].filter(Boolean);
  if (acc.some(x => clean(x) === a)) return { ok: true };
  // Wer beide Formen tippt, so wie sie in der Tabelle stehen („nosotros / nosotras“), hat auch recht
  const parts = String(input).split(/\s*[\/,]\s*|\s+(?:o|y|oder|und)\s+/).filter(x => x.trim());
  if (parts.length > 1 && parts.every(p => it.a.some(x => clean(x) === clean(p)))) return { ok: true };
  if (acc.some(x => plain(x) === plain(input)) || (parts.length > 1 && parts.every(p => it.a.some(x => plain(x) === plain(p))))) return S.prefs.strict ? { ok: false, note: 'Fast. Es fehlt nur ein Akzent.' } : { ok: true, note: 'Achte auf den Akzent: ' + it.show };
  return { ok: false };
}

/* ---------- Ausnahmen: unregelmäßige Verben im Präsens ---------- */
const AUS_G = {
  go: { t: 'Nur „yo“ ist anders', r: 'Bei diesen Verben ist nur die yo-Form unregelmäßig (oft auf -go oder -oy). Alle anderen Formen gehen ganz normal.' },
  ie: { t: 'Stiefel-Verben: e wird ie', r: 'Im Stamm wird aus e ein ie. Aber nicht bei nosotros und vosotros. In der Tabelle sieht das aus wie ein Stiefel.' },
  ue: { t: 'Stiefel-Verben: o wird ue', r: 'Im Stamm wird aus o ein ue (bei jugar aus u ein ue). Wieder nicht bei nosotros und vosotros.' },
  i: { t: 'Stiefel-Verben: e wird i', r: 'Im Stamm wird aus e ein i. Nicht bei nosotros und vosotros.' },
  ganz: { t: 'Komplett unregelmäßig', r: 'Diese Verben halten sich an fast keine Regel. Die musst du auswendig lernen.' },
};
const AUS = [
  ['hacer', 'machen', ['hago', 'haces', 'hace', 'hacemos', 'hacéis', 'hacen'], 'go'],
  ['poner', 'legen, stellen', ['pongo', 'pones', 'pone', 'ponemos', 'ponéis', 'ponen'], 'go'],
  ['salir', 'ausgehen', ['salgo', 'sales', 'sale', 'salimos', 'salís', 'salen'], 'go'],
  ['dar', 'geben', ['doy', 'das', 'da', 'damos', 'dais', 'dan'], 'go'],
  ['ver', 'sehen', ['veo', 'ves', 've', 'vemos', 'veis', 'ven'], 'go'],
  ['querer', 'wollen, lieben', ['quiero', 'quieres', 'quiere', 'queremos', 'queréis', 'quieren'], 'ie'],
  ['entender', 'verstehen', ['entiendo', 'entiendes', 'entiende', 'entendemos', 'entendéis', 'entienden'], 'ie'],
  ['pensar', 'denken', ['pienso', 'piensas', 'piensa', 'pensamos', 'pensáis', 'piensan'], 'ie'],
  ['empezar', 'anfangen', ['empiezo', 'empiezas', 'empieza', 'empezamos', 'empezáis', 'empiezan'], 'ie'],
  ['tener', 'haben', ['tengo', 'tienes', 'tiene', 'tenemos', 'tenéis', 'tienen'], 'ie', 'Doppelte Ausnahme: yo tengo (-go) und e wird ie.'],
  ['venir', 'kommen', ['vengo', 'vienes', 'viene', 'venimos', 'venís', 'vienen'], 'ie', 'Doppelte Ausnahme: yo vengo (-go) und e wird ie.'],
  ['poder', 'können', ['puedo', 'puedes', 'puede', 'podemos', 'podéis', 'pueden'], 'ue'],
  ['dormir', 'schlafen', ['duermo', 'duermes', 'duerme', 'dormimos', 'dormís', 'duermen'], 'ue'],
  ['volver', 'zurückkommen', ['vuelvo', 'vuelves', 'vuelve', 'volvemos', 'volvéis', 'vuelven'], 'ue'],
  ['encontrar', 'finden', ['encuentro', 'encuentras', 'encuentra', 'encontramos', 'encontráis', 'encuentran'], 'ue'],
  ['jugar', 'spielen', ['juego', 'juegas', 'juega', 'jugamos', 'jugáis', 'juegan'], 'ue', 'jugar ist besonders: u wird ue.'],
  ['pedir', 'bitten, bestellen', ['pido', 'pides', 'pide', 'pedimos', 'pedís', 'piden'], 'i'],
  ['repetir', 'wiederholen', ['repito', 'repites', 'repite', 'repetimos', 'repetís', 'repiten'], 'i'],
  ['corregir', 'korrigieren', ['corrijo', 'corriges', 'corrige', 'corregimos', 'corregís', 'corrigen'], 'i', 'Dazu bei yo: g wird j (corrijo), damit es gleich klingt.'],
  ['ser', 'sein', ['soy', 'eres', 'es', 'somos', 'sois', 'son'], 'ganz'],
  ['ir', 'gehen, fahren', ['voy', 'vas', 'va', 'vamos', 'vais', 'van'], 'ganz'],
  ['oír', 'hören', ['oigo', 'oyes', 'oye', 'oímos', 'oís', 'oyen'], 'ganz'],
  ['decir', 'sagen', ['digo', 'dices', 'dice', 'decimos', 'decís', 'dicen'], 'ganz'],
];
const noAcc = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// Was wäre die regelmäßige Form? Daran sieht man, wo die Ausnahme steckt.
const regGuess = inf => { const b = inf.replace(/se$/, ''), e = noAcc(b.slice(-2)); return END[e] ? END[e].map(x => b.slice(0, -2) + x) : null; };
const FULL = new Set(['ser', 'ir']);
function exc(inf, forms) {
  if (inf === 'llamarse') return forms.map(() => null);
  const r = regGuess(inf); if (!r) return forms.map(() => null);
  return forms.map((f, p) => f === r[p] ? null : FULL.has(inf) ? { full: true } : noAcc(f) === noAcc(r[p]) ? { acc: true } : { reg: r[p] });
}
function whyOf(inf, forms, p, extra = '') {
  const x = exc(inf, forms)[p]; if (!x) return extra || '';
  if (x.full) return `${inf} ist komplett unregelmäßig: ${forms[p]} musst du auswendig können.`;
  if (x.acc) return `Achte auf den Akzent: ${forms[p]}.`;
  return `Ausnahme: ${PRSAY[p]} ${forms[p]}, nicht ${x.reg}.${extra ? ' ' + extra : ''}`;
}
// Tabelle wie im Heft: links Einzahl, rechts Mehrzahl. Ausnahmen markiert, darunter die regelmäßige Form zum Vergleich.
function grid(inf, forms, de) {
  const x = exc(inf, forms), cell = p => `<div class="t-cell ${x[p] ? 'x' : ''}"><small>${PR[p]}</small><b>${esc(forms[p])}</b>${x[p] && x[p].reg ? `<i>statt ${esc(x[p].reg)}</i>` : x[p] && x[p].acc ? '<i>Akzent!</i>' : ''}</div>`;
  return `<div class="t-grid-wrap"><div class="t-grid-h"><b>${esc(inf)}</b><span>${esc(de || '')}</span>${canSay() ? `<button class="link" data-all="${esc(forms.map((f, p) => (inf === 'llamarse' ? '' : PRSAY[p] + ' ') + f).join('. '))}">${ic('speaker')}<span>Anhören</span></button>` : ''}</div>
    <div class="t-grid">${[0, 3, 1, 4, 2, 5].map(cell).join('')}</div>${x.some(Boolean) ? '<p class="t-leg"><span class="t-sw"></span>Markiert = Ausnahme</p>' : '<p class="t-leg">Alles regelmäßig</p>'}</div>`;
}

/* ---------- Erst lernen: Schritte pro Thema ---------- */
// Schritte: info (Erklärung), pick (antippen), type (schreiben, mit oder ohne Hilfe)
function pickOpts(right, pool) { const o = [right], cand = shuffle([...new Set(pool)].filter(x => x && x !== right)); for (const c of cand) { if (o.length >= 4) break; o.push(c); } return shuffle(o); }
function verbSteps(inf, de, forms, note, extra = '') {
  const x = exc(inf, forms), regs = regGuess(inf) || [], st = [], sayF = p => (inf === 'llamarse' ? '' : PRSAY[p] + ' ') + forms[p];
  st.push({ k: 'info', title: `${inf} · ${de}`, html: `${grid(inf, forms, de)}${note ? `<p class="t-txt">${esc(note)}</p>` : ''}${x.some(v => v && v.reg) ? '<p class="t-txt">Schau dir die markierten Formen genau an. Genau da machen die meisten Fehler.</p>' : ''}` });
  [[0, 1, 2], [3, 4, 5]].forEach((ch, ci) => {
    st.push({ k: 'info', title: ci ? 'Jetzt die Mehrzahl' : 'Zuerst die Einzahl', html: `<div class="t-mini">${ch.map(p => `<div class="t-cell ${x[p] ? 'x' : ''}"><small>${PR[p]}</small><b>${esc(forms[p])}</b><span>${esc(PRDE[p])}</span></div>`).join('')}</div>${ch.some(p => x[p] && x[p].reg) ? `<p class="t-txt">${ch.filter(p => x[p] && x[p].reg).map(p => `<b>${esc(forms[p])}</b> statt ${esc(x[p].reg)}`).join(', ')}.</p>` : ''}`, say: ch.map(sayF).join('. ') });
    shuffle(ch).forEach(p => st.push({ k: 'pick', q: `${PR[p]} · ${inf}`, sub: PRDE[p], a: forms[p], opts: pickOpts(forms[p], [regs[p], ...forms]), why: whyOf(inf, forms, p, extra), say: sayF(p) }));
  });
  shuffle([0, 1, 2, 3, 4, 5]).forEach(p => st.push({ k: 'type', q: `${PR[p]} · ${inf}`, sub: PRDE[p], a: [forms[p], `${PRSAY[p]} ${forms[p]}`], show: forms[p], hint: true, why: whyOf(inf, forms, p, extra), say: sayF(p) }));
  shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3).forEach(p => st.push({ k: 'type', q: `${PR[p]} · ${inf}`, sub: PRDE[p], a: [forms[p], `${PRSAY[p]} ${forms[p]}`], show: forms[p], why: whyOf(inf, forms, p, extra), say: sayF(p) }));
  return st;
}
function regSteps() {
  const st = [], E = ['o', 'as', 'a', 'amos', 'áis', 'an'];
  st.push({ k: 'info', title: 'Stamm + Endung', html: `<p class="t-txt">Ein regelmäßiges Verb besteht aus zwei Teilen. Der <b>Stamm</b> bleibt immer gleich, die <b>Endung</b> zeigt, wer etwas macht.</p><div class="t-split"><span class="st">habl</span><span class="en">ar</span></div><p class="t-txt">hablar: Stamm <b>habl-</b>, Endung <b>-ar</b>. Zum Konjugieren nimmst du -ar weg und hängst die neue Endung an.</p>` });
  shuffle([['trabajar', 'trabaj'], ['comer', 'com'], ['vivir', 'viv'], ['escuchar', 'escuch']]).slice(0, 3).forEach(([inf, s]) => st.push({ k: 'pick', q: inf, sub: 'Was ist der Stamm?', a: s + '-', opts: pickOpts(s + '-', [inf.slice(0, -1) + '-', inf.slice(0, -3) + '-', inf + '-', s.slice(0, -1) + '-']), why: `Endung (-${inf.slice(-2)}) weg, übrig bleibt ${s}-.` }));
  const grp = (t, inf, de, txt) => { st.push({ k: 'info', title: t, html: `${grid(inf, reg(inf), de)}<p class="t-txt">${txt}</p><div class="t-ends">${END[inf.slice(-2)].map((e, p) => `<span><small>${PR[p]}</small><b>-${e}</b></span>`).join('')}</div>`, say: reg(inf).map((f, p) => PRSAY[p] + ' ' + f).join('. ') }); };
  const endPick = (inf, de, ps) => ps.forEach(p => { const en = END[inf.slice(-2)], s = inf.slice(0, -2); st.push({ k: 'pick', q: `${PR[p]} · ${inf}`, sub: `${PRDE[p]} · ${de}`, a: s + en[p], opts: pickOpts(s + en[p], en.map(e => s + e)), why: `${PR[p]}: Endung -${en[p]}.`, say: `${PRSAY[p]} ${s + en[p]}` }); });
  grp('Verben auf -ar', 'hablar', 'sprechen', 'Das sind die Endungen für alle regelmäßigen Verben auf -ar. Am besten laut mitsprechen: o, as, a, amos, áis, an.');
  endPick('trabajar', 'arbeiten', shuffle([0, 1, 2, 3, 4, 5]).slice(0, 4));
  grp('Verben auf -er', 'comer', 'essen', 'Fast wie bei -ar, nur steht überall e statt a: o, es, e, emos, éis, en.');
  endPick('aprender', 'lernen', shuffle([0, 1, 2, 3, 4, 5]).slice(0, 4));
  grp('Verben auf -ir', 'vivir', 'wohnen, leben', 'Genau wie -er. Nur nosotros (<b>-imos</b>) und vosotros (<b>-ís</b>) sind anders.');
  endPick('escribir', 'schreiben', [3, 4, ...shuffle([0, 1, 2, 5]).slice(0, 2)]);
  st.push({ k: 'pick', q: 'nosotros · vivir', sub: 'Achtung bei -ir!', a: 'vivimos', opts: ['vivimos', 'vivemos', 'vivamos', 'viven'], why: '-ir: nosotros -imos (vivimos), nicht -emos.', say: 'nosotros vivimos' });
  shuffle(REG).slice(0, 6).forEach(([inf, de]) => { const p = Math.floor(Math.random() * 6), f = reg(inf)[p]; st.push({ k: 'type', q: `${PR[p]} · ${inf}`, sub: `${PRDE[p]} · ${de}`, a: [f, `${PRSAY[p]} ${f}`], show: f, hint: true, why: `Stamm ${inf.slice(0, -2)}- plus Endung -${END[inf.slice(-2)][p]}.`, say: `${PRSAY[p]} ${f}` }); });
  st.push({ k: 'info', title: 'Achtung: nicht alle sind regelmäßig', html: '<p class="t-txt">Viele wichtige Verben halten sich nicht an diese Regel, zum Beispiel tener (tengo), poder (puedo) oder hacer (hago). Die lernst du im Thema <b>Ausnahmen</b>.</p>' });
  shuffle(REG).slice(0, 4).forEach(([inf, de]) => { const p = Math.floor(Math.random() * 6), f = reg(inf)[p]; st.push({ k: 'type', q: `${PR[p]} · ${inf}`, sub: `${PRDE[p]} · ${de}`, a: [f, `${PRSAY[p]} ${f}`], show: f, why: `Stamm ${inf.slice(0, -2)}- plus Endung -${END[inf.slice(-2)][p]}.`, say: `${PRSAY[p]} ${f}` }); });
  return st;
}
function ausSteps() {
  const st = [];
  st.push({ k: 'info', title: 'Ausnahmen', html: '<p class="t-txt">Manche Verben ändern beim Konjugieren ihren Stamm. Es gibt aber Muster. Wir gehen sie der Reihe nach durch: erst nur yo, dann die Stiefel-Verben, am Schluss die ganz unregelmäßigen.</p>' });
  Object.entries(AUS_G).forEach(([g, G]) => {
    const vs = AUS.filter(a => a[3] === g), ex = vs[0];
    st.push({ k: 'info', title: G.t, html: `<p class="t-txt">${esc(G.r)}</p>${grid(ex[0], ex[2], ex[1])}<p class="t-txt">Genauso: ${vs.slice(1).map(a => `<b>${esc(a[0])}</b> (${esc(a[2][0])}, ${esc(a[2][3])})`).join(', ')}</p>`, say: ex[2].map((f, p) => PRSAY[p] + ' ' + f).join('. ') });
    shuffle(vs).slice(0, 3).forEach(([inf, de, forms, , extra]) => {
      const x = exc(inf, forms), ps = [0, 1, 2, 3, 4, 5].filter(p => x[p]), p = shuffle(ps.length ? ps : [0])[0], r = regGuess(inf) || [];
      st.push({ k: 'pick', q: `${PR[p]} · ${inf}`, sub: `${PRDE[p]} · ${de}`, a: forms[p], opts: pickOpts(forms[p], [r[p], ...forms, r[p] && r[p] + 's']), why: whyOf(inf, forms, p, extra) || G.r, say: `${PRSAY[p]} ${forms[p]}` });
    });
    if (g !== 'go') { const [inf, de, forms] = shuffle(vs)[0]; st.push({ k: 'pick', q: `nosotros · ${inf}`, sub: `wir · ${de}`, a: forms[3], opts: pickOpts(forms[3], [forms[0].replace(/o$/, 'amos'), forms[1].replace(/s$/, 'mos'), forms[5], forms[0]]), why: g === 'ganz' ? `${inf}: ${forms[3]}.` : `nosotros gehört nicht zum Stiefel: ${forms[3]} bleibt regelmäßig.`, say: `nosotros ${forms[3]}` }); }
  });
  shuffle(AUS).slice(0, 8).forEach(([inf, de, forms, g, extra]) => { const x = exc(inf, forms), ps = [0, 1, 2, 3, 4, 5].filter(p => x[p]), p = shuffle(ps.length ? ps : [0])[0]; st.push({ k: 'type', q: `${PR[p]} · ${inf}`, sub: `${PRDE[p]} · ${de}`, a: [forms[p], `${PRSAY[p]} ${forms[p]}`], show: forms[p], hint: true, why: whyOf(inf, forms, p, extra) || AUS_G[g].r, say: `${PRSAY[p]} ${forms[p]}` }); });
  shuffle(AUS).slice(0, 5).forEach(([inf, de, forms, g, extra]) => { const p = Math.floor(Math.random() * 6); st.push({ k: 'type', q: `${PR[p]} · ${inf}`, sub: `${PRDE[p]} · ${de}`, a: [forms[p], `${PRSAY[p]} ${forms[p]}`], show: forms[p], why: whyOf(inf, forms, p, extra) || AUS_G[g].r, say: `${PRSAY[p]} ${forms[p]}` }); });
  return st;
}
function sertSteps() {
  const st = [{ k: 'info', title: 'ser in allen Zeiten', html: '<p class="t-txt">ser ist in jeder Zeit unregelmäßig. Wir lernen eine Zeit nach der anderen und üben sie gleich.</p>' }];
  SERT.forEach(([n, de, fs]) => {
    st.push({ k: 'info', title: `${n} · ${de}`, html: `<div class="t-grid">${[0, 3, 1, 4, 2, 5].map(p => `<div class="t-cell"><small>${PR[p]}</small><b>${esc(fs[p])}</b></div>`).join('')}</div>`, say: fs.map((f, p) => PRSAY[p] + ' ' + f).join('. ') });
    shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3).forEach(p => st.push({ k: 'pick', q: `${PR[p]} · ser`, sub: `${n}: ${de}`, a: fs[p], opts: pickOpts(fs[p], [...fs, ...SERT.map(s => s[2][p])]), why: `${n}: ${PRSAY[p]} ${fs[p]}.`, say: `${PRSAY[p]} ${fs[p]}` }));
  });
  shuffle(SERT.flatMap(([n, de, fs]) => fs.map((f, p) => ({ n, de, f, p })))).slice(0, 8).forEach(({ n, de, f, p }, i) => st.push({ k: 'type', q: `${PR[p]} · ser`, sub: `${n}: ${de}`, a: [f, `${PRSAY[p]} ${f}`], show: f, hint: i < 4, why: `${n}: ${PRSAY[p]} ${f}.`, say: `${PRSAY[p]} ${f}` }));
  return st;
}
export function teachSteps(id, bodyHtml = '') {
  const T = TOPICS.find(t => t.id === id); if (!T) return [];
  if (T.verb) { const v = IRR[T.verb]; return verbSteps(T.verb, v.de, v.forms, v.note); }
  if (id === 'reg') return regSteps();
  if (id === 'aus') return ausSteps();
  if (id === 'sert') return sertSteps();
  if (XL[id]) return XL[id].steps();
  // Pronomen, mi/tu/su, gustar: erst die Tabelle, dann antippen, dann mit Hilfe schreiben
  const its = shuffle(items(id));
  return [{ k: 'info', title: T.t, html: bodyHtml }, ...its.slice(0, 6).map(x => ({ k: 'pick', q: x.q, sub: x.sub, a: x.show, opts: pickOpts(x.show, its.filter(y => !!y.de === !!x.de).map(y => y.show)), say: x.de ? '' : x.say })), ...its.slice(6, 11).map((x, i) => ({ ...x, k: 'type', hint: i < 3, say: x.de ? '' : x.say }))];
}

/* ---------- Ansicht ---------- */
const sayBtn = (t, cls = '') => canSay() && t ? `<button class="say sm ${cls}" data-say="${esc(t)}" data-lang="es" aria-label="Anhören">${ic('speaker')}</button>` : '';
// Von der Testseite aus direkt ein Thema starten: danach geht es dorthin zurück
let pend = null;
export function gramGo(id, mode, ret = 'test') { pend = { id, mode, ret }; if (location.hash === '#verben') dispatchEvent(new Event('hashchange')); else location.hash = 'verben'; }
const doneEv = detail => dispatchEvent(new CustomEvent('palabra:done', { detail: { src: 'gram', ...detail } }));
export function vGram(v, ctx) {
  let topic = null, ret = null;
  const goRet = () => { location.hash = ret; };
  ctx.cleanup(() => { stopSay(); document.body.classList.remove('focus'); });

  function lobby() {
    document.body.classList.remove('focus'); mood('calm'); topic = null; ret = null;
    const p = prog();
    v.innerHTML = `<section class="page-head"><p class="kicker">Aus deiner Lernunterlage, Lektion 1 bis 3</p><h1>Verben &amp; <span class="swash">Grammatik</span></h1>
      <p class="lead">Tippe ein Thema an und starte mit „Erst lernen“: Ladora erklärt dir Schritt für Schritt, mit allen Ausnahmen. Danach erst die Abfrage.</p></section>
      <a class="x-banner" href="#test">${ic('flame')}<span><b>Test in 2 Tagen</b><small>Plan mit allen Themen, Erklärungen und Probetest</small></span>${ic('back', 'chev')}</a>
      <button class="btn big block" id="gMix">${ic('bolt')}<span>Alles gemischt üben</span></button>
      <div class="gtopics">${TOPICS.map(t => { const b = (p[t.id] || {}).best; return `<button class="gtopic" data-t="${t.id}" style="--u:${t.col[0]};--u-d:${t.col[1]}"><span class="gt-dot" aria-hidden="true"></span><span class="gt-t"><b>${esc(t.t)}</b><small>${esc(t.s)}</small></span><span class="gt-p">${b == null || !(p[t.id] || {}).n ? `<em>${(p[t.id] || {}).learned ? 'gelernt' : 'erst lernen'}</em>` : `<b class="dot-num">${b}</b><small>%</small>`}</span></button>`; }).join('')}</div>`;
    v.onclick = e => { const t = e.target.closest('[data-t]'); if (t) return open(t.dataset.t); if (e.target.closest('#gMix')) drill('mix'); };
  }

  // Lernansicht eines Themas: Tabelle mit Anhören, darunter die zwei Übungsarten
  function open(id) {
    topic = TOPICS.find(t => t.id === id); document.body.classList.remove('focus'); mood('calm'); stopSay();
    let body = '';
    if (topic.verb) { const vb = IRR[topic.verb]; body = `<div class="card t-card">${grid(topic.verb, vb.forms, vb.de)}<p class="g-note">${esc(vb.note)}</p></div>`; }
    else if (id === 'aus') body = Object.entries(AUS_G).map(([g, G]) => `<div class="card t-card"><h3 class="t-h">${esc(G.t)}</h3><p class="g-note">${esc(G.r)}</p>${AUS.filter(a => a[3] === g).map(a => grid(a[0], a[2], a[1]) + (a[4] ? `<p class="g-note">${esc(a[4])}</p>` : '')).join('')}</div>`).join('');
    if (false) { const vb = IRR[topic.verb]; body = table(`${topic.verb} · ${vb.de}`, vb.forms.map((f, p) => [PR[p], f, vb.deForms[p], (topic.verb === 'llamarse' ? '' : PRSAY[p] + ' ') + f]), vb.note); }
    if (id === 'pron') body = table('Personalpronomen', PRON.map(([d, e]) => [d, e, '', e.split(' / ')[0]]), 'usted und ustedes sind die höfliche Anrede (Sie). Im Verb zählen sie wie él und ellos.');
    else if (id === 'reg') body = [['cantar', 'singen'], ['comer', 'essen'], ['vivir', 'wohnen, leben']].map(([inf, de]) => table(`${inf} · ${de}`, reg(inf).map((f, p) => [PR[p], f, PRDE[p], PRSAY[p] + ' ' + f]))).join('') + `<p class="g-note">Genauso gehen: ${REG.filter(r => !['cantar', 'comer', 'vivir'].includes(r[0])).map(r => `<b>${r[0]}</b> ${esc(r[1])}`).join(' · ')}</p>`;
    else if (id === 'sert') body = `<div class="g-scroll"><table class="g-big"><thead><tr><th></th>${SERT.map(([n, de]) => `<th>${esc(n)}<small>${esc(de)}</small></th>`).join('')}</tr></thead><tbody>${PR.map((pr, p) => `<tr><th>${pr}</th>${SERT.map(s => `<td>${s[2][p]}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="g-note">Befehl: ¡sé! (tú) · ¡sea! (Ud.) · ¡sed! (vosotros) · ¡sean! (Uds.) · Gerundio: siendo · Partizip: sido</p>`;
    else if (id === 'poss') body = table('Wem gehört es?', OWN.map(([pr, es, de], oi) => [pr, es.endsWith('r') ? `${es}o / ${es}a · ${es}os / ${es}as` : `${es} · ${es}s`, de, es.endsWith('r') ? es + 'o' : es]), '1. Wem es gehört, bestimmt das Wort. 2. Das Ding bestimmt die Endung: mehrere Dinge + s, bei nuestr- und vuestr- auch männlich -o, weiblich -a. su padre kann heißen: sein, ihr oder Ihr Vater.');
    else if (id === 'gus') body = table('gustar · mögen', GUS.map(([pr, de, who]) => [who, `${pr} gusta(n)`, de, `${pr} gusta`]), 'gusta für eine Sache oder ein Verb (me gusta la música, me gusta viajar), gustan für mehrere Sachen (me gustan las flores).');
    if (XL[id]) body = XL[id].body();
    const canFill = !!(topic.verb || id === 'reg' || id === 'sert' || id === 'aus'), learned = (prog()[id] || {}).learned;
    v.innerHTML = `<section class="page-head"><button class="link g-back" id="gBack">${ic('back')}<span>${ret ? 'Zurück zum Plan' : 'Alle Themen'}</span></button><h1>${esc(topic.t)}</h1><p class="lead">${esc(topic.s)}</p></section>
      <button class="btn big block t-start ${learned ? 'ghost' : ''}" id="gTeach">${ic('book')}<span>${learned ? 'Nochmal Schritt für Schritt lernen' : 'Erst lernen: Schritt für Schritt'}</span></button>
      <div class="g-learn">${body}</div>
      <div class="g-acts">${canFill ? `<button class="btn big ghost" id="gFill">${ic('grid')}<span>Tabelle ausfüllen</span></button>` : ''}<button class="btn big ${learned ? '' : 'ghost'}" id="gGo">${ic('bolt')}<span>Üben${learned ? '' : ' (Abfrage)'}</span></button></div>`;
    v.onclick = e => { if (e.target.closest('#gBack')) ret ? goRet() : lobby(); else if (e.target.closest('#gTeach')) teach(id); else if (e.target.closest('#gGo')) drill(id); else if (e.target.closest('#gFill')) fill(id); };
    scrollTo(0, 0);
  }
  function table(title, rows, note = '') {
    return `<div class="card g-table"><div class="g-th"><b>${esc(title)}</b>${canSay() ? `<button class="link" data-all="${esc(rows.map(r => r[3]).filter(Boolean).join('. '))}">${ic('speaker')}<span>Alle anhören</span></button>` : ''}</div>
      <table><tbody>${rows.map(r => `<tr><th>${esc(r[0])}</th><td><b>${esc(r[1])}</b></td><td class="de">${esc(r[2])}</td><td class="sy">${sayBtn(r[3])}</td></tr>`).join('')}</tbody></table>${note ? `<p class="g-note">${esc(note)}</p>` : ''}</div>`;
  }
  v.addEventListener('click', e => { const b = e.target.closest('[data-all]'); if (b) say(b.dataset.all, { lang: 'es', rate: S.prefs.rate * .9 }); });

  // Tabelle selbst ausfüllen
  function fill(id) {
    let rows, title, sub = '';
    if (topic.verb) { const vb = IRR[topic.verb]; title = topic.verb; sub = vb.de; rows = vb.forms; }
    else if (id === 'reg') { const [inf, de] = shuffle(REG)[0]; title = inf; sub = de; rows = reg(inf); }
    else if (id === 'aus') { const a = shuffle(AUS)[0]; title = a[0]; sub = `${a[1]} · ${AUS_G[a[3]].t}`; rows = a[2]; }
    else { const [n, de, fs] = shuffle(SERT.slice(1))[0]; title = 'ser · ' + n; sub = de; rows = fs; }
    document.body.classList.add('focus'); mood('focus');
    v.innerHTML = `<div class="g-run"><div class="l-top"><button class="icon-btn" id="gX" aria-label="Zurück">${ic('x')}</button><span class="g-run-t">Tabelle ausfüllen</span></div>
      <div class="g-fill"><h2>${esc(title)}</h2><p class="muted">${esc(sub)}</p>
        ${rows.map((f, p) => `<label class="g-row"><span>${PR[p]}</span><input class="field" data-p="${p}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next"><i class="g-fix" hidden></i></label>`).join('')}
        <div id="gBar"></div></div>
      <div class="l-foot"><button class="btn ghost" id="gOther">${id === 'reg' || id === 'sert' || id === 'aus' ? 'Andere Tabelle' : 'Leeren'}</button><button class="btn" id="gCheck">Prüfen</button></div></div>`;
    const ins = $$('.g-row input', v); let last = ins[0];
    ins.forEach((inp, i) => { glowField(inp); inp.addEventListener('focus', () => { last = inp; }); inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (ins[i + 1]) ins[i + 1].focus(); else $('#gCheck', v).click(); } }); });
    const bar = charBar('es', ins[0]); if (bar) { $('#gBar', v).appendChild(bar); bar.addEventListener('click', e => { const k = e.target.closest('.key'); if (!k || last === ins[0]) return; e.stopImmediatePropagation(); const s = last.selectionStart ?? last.value.length; last.value = last.value.slice(0, s) + k.textContent + last.value.slice(last.selectionEnd ?? s); last.focus(); last.setSelectionRange(s + 1, s + 1); }, true); }
    if (matchMedia('(hover:hover)').matches) ins[0].focus();
    let checked = false;
    $('#gCheck', v).onclick = () => {
      if (checked) return open(id);
      let right = 0;
      ins.forEach((inp, p) => { const r = check(inp.value, { a: [rows[p], `${PRSAY[p]} ${rows[p]}`], show: rows[p] }), fx2 = inp.parentElement.querySelector('.g-fix'); inp.parentElement.classList.toggle('good', r.ok); inp.parentElement.classList.toggle('bad', !r.ok); fx2.hidden = r.ok && !r.note; fx2.textContent = r.ok ? r.note || '' : rows[p]; if (r.ok) right++; });
      const pct = Math.round(right / rows.length * 100); saveProg(topic.id, pct); addXp(right); ctx.updHeader(true); markDone('gram'); flush();
      if (pct === 100) { sfx.win(); confetti(70); fx.mascot.react('happy'); } else { sfx.bad(); shake($('.g-fill', v)); }
      checked = true; $('#gCheck', v).textContent = pct === 100 ? 'Super! Weiter' : `${right} von ${rows.length} richtig · Weiter`;
    };
    $('#gOther', v).onclick = () => { if (id === 'reg' || id === 'sert' || id === 'aus') fill(id); else { ins.forEach(i => { i.value = ''; i.parentElement.classList.remove('good', 'bad'); i.parentElement.querySelector('.g-fix').hidden = true; }); checked = false; $('#gCheck', v).textContent = 'Prüfen'; ins[0].focus(); } };
    $('#gX', v).onclick = () => open(id);
  }

  // Erst lernen: Erklärung, antippen, mit Hilfe schreiben, dann ohne. Falsches kommt am Ende nochmal.
  function teach(id) {
    const T = TOPICS.find(t => t.id === id); topic = T;
    const steps = teachSteps(id, $('.g-learn', v) ? $('.g-learn', v).innerHTML : ''); let i = 0, phase = 'ask', wrong = 0;
    document.body.classList.add('focus'); mood('focus'); stopSay();
    v.innerHTML = `<div class="g-run"><div class="l-top"><button class="icon-btn" id="gX" aria-label="Beenden">${ic('x')}</button><div class="bar"><i></i></div><span class="g-run-t">Lernen</span></div>
      <div class="g-drill t-step" id="gd"></div>
      <div class="l-foot"><button class="btn ghost" id="gHint">${ic('bulb')}<span>Tipp</span></button><button class="btn" id="gOk">Weiter</button></div></div>`;
    const box = $('#gd', v), ok = $('#gOk', v), hint = $('#gHint', v);
    $('#gX', v).onclick = () => ret ? goRet() : open(id);
    const fb = (good, st, note) => { const res = $('#gRes', box); res.className = 'g-res ' + (good ? 'good' : 'bad'); res.innerHTML = good ? `${ic('check')}<span>${esc(note || 'Richtig!')}${st.why && note !== st.why && /Ausnahme|Akzent|Achtung/.test(st.why) ? ' · ' + esc(st.why) : ''}</span>` : `<span>Richtig ist: <b>${esc(st.show || st.a)}</b>${st.why ? '<br>' + esc(st.why) : ''}</span>${st.say ? sayBtn(st.say) : ''}`; };
    const done = (good, st) => {
      if (good) { sfx.ok(); buzz(12); addXp(1); box.classList.add('g-good'); setTimeout(() => box.classList.remove('g-good'), 500); if (st.say) say(st.say, { lang: 'es', rate: S.prefs.rate, delay: S.prefs.sound ? 340 : 0 }); }
      else { sfx.bad(); buzz([30, 40, 30]); shake(box); wrong++; if (!st.again) steps.push({ ...st, again: true, hint: false }); }
      phase = 'done'; ok.disabled = false; ok.textContent = 'Weiter'; hint.disabled = true; ctx.updHeader(true);
    };
    function show() {
      phase = 'ask'; const st = steps[i]; $('.bar i', v).style.width = (i / steps.length * 100) + '%'; hint.disabled = st.k !== 'type'; hint.style.visibility = st.k === 'type' ? '' : 'hidden';
      if (st.k === 'info') {
        box.innerHTML = `<p class="ex-title">${esc(st.title)}</p><div class="t-info">${st.html}</div>${st.say && canSay() ? `<button class="link t-listen" data-all="${esc(st.say)}">${ic('speaker')}<span>Vorlesen</span></button>` : ''}`;
        ok.disabled = false; ok.textContent = i ? 'Verstanden' : 'Los geht’s'; phase = 'done'; return;
      }
      if (st.k === 'pick') {
        box.innerHTML = `<p class="ex-title">${st.again ? 'Nochmal: ' : ''}Welche Form ist richtig?</p><div class="g-q"><b>${esc(st.q)}</b><small>${esc(st.sub || '')}</small></div><div class="opts t-opts">${st.opts.map(o => `<button class="opt" data-o="${esc(o)}"><span>${esc(o)}</span></button>`).join('')}</div><p class="g-res" id="gRes" aria-live="polite"></p>`;
        ok.disabled = true; ok.textContent = 'Weiter';
        box.onclick = e => { const b = e.target.closest('[data-o]'); if (!b || phase !== 'ask') return; const good = b.dataset.o === st.a; $$('.opt', box).forEach(o => { o.disabled = o !== b && o.dataset.o !== st.a; if (o.dataset.o === st.a) o.classList.add('good'); }); if (!good) b.classList.add('wrong'); fb(good, st); done(good, st); };
        return;
      }
      box.onclick = null;
      const n = Math.max(1, Math.min(3, Math.ceil(st.show.length / 3)));
      box.innerHTML = `<p class="ex-title">${st.again ? 'Nochmal: ' : ''}${st.hint ? 'Schreib die Form, der Anfang hilft dir' : 'Jetzt ohne Hilfe'}</p><div class="g-q"><b>${esc(st.q)}</b><small>${esc(st.sub || '')}</small></div>
        <div class="write"><input class="field" id="gIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="${st.hint ? esc(st.show.slice(0, n)) + '…' : 'Deine Antwort'}"></div><div id="gB"></div><p class="g-res" id="gRes" aria-live="polite">${st.hint ? `Beginnt mit <b>${esc(st.show.slice(0, n))}</b>` : ''}</p>`;
      const inp = $('#gIn', box); glowField(inp); if (!st.de) { const b = charBar('es', inp); if (b) $('#gB', box).appendChild(b); }
      inp.addEventListener('input', () => { ok.disabled = !inp.value.trim(); });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); ok.click(); } });
      ok.disabled = true; ok.textContent = 'Prüfen'; inp.focus({ preventScroll: true });
    }
    ok.onclick = () => {
      const st = steps[i];
      if (phase === 'done') { if (st.k === 'info') stopSay(); i++; if (i >= steps.length) return end(); return show(); }
      if (st.k === 'type') { const inp = $('#gIn', box), r = check(inp.value, st); inp.disabled = true; fb(r.ok, st, r.note); done(r.ok, st); quietFocus(ok); }
    };
    hint.onclick = () => { const st = steps[i]; if (st.k !== 'type') return; const res = $('#gRes', box), n = Math.max(2, Math.ceil(st.show.length / 2)); res.className = 'g-res'; res.innerHTML = `Beginnt mit <b>${esc(st.show.slice(0, n))}</b>…${st.why ? '<br>' + esc(st.why) : ''}`; };
    function end() {
      const p = prog(), o = p[id] || { best: 0, n: 0 }; o.learned = true; p[id] = o; try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { }
      markDone('gram'); flush(); document.body.classList.remove('focus'); mood('good');
      v.innerHTML = `<div class="end"><div class="stage" data-mascot="duo"></div><h1>${esc(T.t)} <span class="swash">gelernt!</span></h1>
        <p class="lead">${wrong ? `${wrong} ${wrong === 1 ? 'Fehler hast' : 'Fehler hast'} du am Ende nochmal geübt.` : 'Ohne einen Fehler.'} Jetzt kannst du es in der Übung abfragen lassen.</p>
        <div class="end-btns">${ret ? `<button class="btn big" id="gRet">${ic('check')}<span>Weiter im Plan</span></button>` : ''}<button class="btn big ${ret ? 'ghost' : ''}" id="gGo2">${ic('bolt')}<span>Jetzt üben</span></button><button class="btn big ghost" id="gBack2">${ret ? 'Erklärung nachlesen' : 'Zur Tabelle'}</button></div></div>`;
      fx.mascot.mount($('[data-mascot]', v)); confetti(80); sfx.win(); fx.mascot.react('happy');
      doneEv({ id, mode: 'teach', wrong });
      $('#gGo2', v).onclick = () => drill(id); $('#gBack2', v).onclick = () => open(id); const gr = $('#gRet', v); if (gr) gr.onclick = goRet;
    }
    show();
  }

  // Schnell-Übung: eine Form nach der anderen tippen. Falsches kommt am Ende nochmal.
  function drill(id) {
    const pool = shuffle(items(id)), list = pool.slice(0, id === 'mix' ? 20 : id === 'probe' ? 24 : 12); let i = 0, right = 0, first = 0, phase = 'ask', tries = 0;
    const back = () => ret ? goRet() : id === 'mix' || id === 'probe' ? lobby() : open(id);
    document.body.classList.add('focus'); mood('focus');
    v.innerHTML = `<div class="g-run"><div class="l-top"><button class="icon-btn" id="gX" aria-label="Übung beenden">${ic('x')}</button><div class="bar"><i></i></div><span class="l-xp">${ic('bolt')}<b id="gxp">0</b></span></div>
      <div class="g-drill" id="gd"></div>
      <div class="l-foot"><button class="btn ghost" id="gHint">${ic('bulb')}<span>Tipp</span></button><button class="btn" id="gOk" disabled>Prüfen</button></div></div>`;
    const box = $('#gd', v), ok = $('#gOk', v), hint = $('#gHint', v);
    $('#gX', v).onclick = back;
    function show() {
      phase = 'ask'; tries = 0; const it = list[i]; $('.bar i', v).style.width = (i / list.length * 100) + '%';
      box.innerHTML = `<p class="ex-title">${it.de ? 'Wie heißt das auf Deutsch?' : 'Schreib die richtige Form'}</p><div class="g-q"><b>${esc(it.q)}</b><small>${esc(it.sub)}</small></div>
        <div class="write"><input class="field" id="gIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Deine Antwort"></div><div id="gB"></div><p class="g-res" id="gRes" aria-live="polite"></p>`;
      const inp = $('#gIn', box); glowField(inp); if (!it.de) { const b = charBar('es', inp); if (b) $('#gB', box).appendChild(b); }
      inp.addEventListener('input', () => { ok.disabled = !inp.value.trim(); });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); ok.click(); } });
      ok.disabled = true; ok.textContent = 'Prüfen'; hint.disabled = false; inp.focus({ preventScroll: true });
    }
    ok.onclick = () => {
      const it = list[i], inp = $('#gIn', box), res = $('#gRes', box);
      if (phase === 'done') { i++; if (i >= list.length) return end(); return show(); }
      const r = check(inp.value, it);
      if (r.ok) { if (!tries) { right++; if (!it.again) first++; } addXp(1); $('#gxp', v).textContent = right; bump($('#gxp', v)); sfx.ok(); buzz(12); box.classList.add('g-good'); setTimeout(() => box.classList.remove('g-good'), 500); res.innerHTML = `${ic('check')}<span>${r.note ? esc(r.note) : 'Richtig!'}</span>`; res.className = 'g-res good'; if (it.say) say(it.say, { lang: it.de ? 'de' : 'es', rate: S.prefs.rate, delay: S.prefs.sound ? 340 : 0 }); }
      else { tries++; sfx.bad(); buzz([30, 40, 30]); shake(box); res.innerHTML = `<span>Richtig ist: <b>${esc(it.show)}</b>${r.note ? ' · ' + esc(r.note) : ''}${it.why ? '<br>' + esc(it.why) : ''}</span>${it.say && !it.de ? sayBtn(it.say) : ''}`; res.className = 'g-res bad'; if (!it.again) list.push({ ...it, again: true }); }
      phase = 'done'; inp.disabled = true; ok.disabled = false; ok.textContent = 'Weiter'; hint.disabled = true; quietFocus(ok);
      ctx.updHeader(true);
    };
    hint.onclick = () => { const it = list[i], s = it.show, n = Math.max(1, Math.ceil(s.length / 3)); const res = $('#gRes', box); res.className = 'g-res'; res.textContent = 'Beginnt mit: ' + s.slice(0, n) + '…'; tries++; };
    function end() {
      const total = list.filter(x => !x.again).length, pct = Math.round(first / total * 100);
      if (id !== 'probe') saveProg(id, pct); markDone('gram'); flush(); doneEv({ id, mode: 'drill', pct, first, total, miss: list.filter(x => x.again).map(x => x.q) });
      document.body.classList.remove('focus'); mood('good');
      v.innerHTML = `<div class="end"><div class="stage" data-mascot="duo"></div><h1>${pct >= 90 ? 'Sitzt <span class="swash">perfekt!</span>' : pct >= 60 ? 'Gut <span class="swash">gemacht!</span>' : 'Weiter <span class="swash">üben!</span>'}</h1>
        <p class="lead">${first} von ${total} beim ersten Versuch richtig. Was falsch war, hast du am Ende nochmal geübt.</p>
        <div class="end-btns">${ret ? `<button class="btn big" id="gRet">${ic('check')}<span>Weiter im Plan</span></button>` : ''}<button class="btn big ${ret ? 'ghost' : ''}" id="gAgain">${ic('repeat')}<span>Nochmal</span></button>${ret ? '' : `<button class="btn big ghost" id="gBack2">${id === 'mix' ? 'Zu den Themen' : 'Zur Tabelle'}</button>`}</div></div>`;
      fx.mascot.mount($('[data-mascot]', v)); if (pct >= 60) { confetti(90); sfx.win(); fx.mascot.react('happy'); }
      $('#gAgain', v).onclick = () => drill(id); const gb = $('#gBack2', v); if (gb) gb.onclick = back; const gr = $('#gRet', v); if (gr) gr.onclick = goRet;
    }
    show();
  }
  if (pend) { const p = pend; pend = null; if (TOPICS.some(t => t.id === p.id)) open(p.id); else lobby(); ret = p.ret; if (p.mode === 'teach') teach(p.id); else if (p.mode === 'drill') drill(p.id); }
  else lobby();
}
