// Start-Inhalte, damit die App nicht leer beginnt. Sie sind als Beispiel markiert und lassen sich löschen.
// Aufbau einer Karte: [Begriff oder Frage, Bedeutung oder Antwort, ähnliches englisches Wort, Beispiel oder Erklärung, Übersetzung des Beispiels]
export const COURSES = [
  { id: 'es', name: 'Spanisch', lang: 'es', kind: 'lang', hello: '¡Hola', ask: 'Auf Spanisch' },
  { id: 'en', name: 'Englisch', lang: 'en', kind: 'lang', hello: 'Hi', ask: 'Auf Englisch' },
  { id: 'de', name: 'Deutsch', lang: 'de', kind: 'qa', hello: 'Hallo', ask: 'Antwort' },
  { id: 'ma', name: 'Mathe', lang: 'de', kind: 'qa', hello: 'Hallo', ask: 'Ergebnis' },
  { id: 'ph', name: 'Physik', lang: 'de', kind: 'qa', hello: 'Hallo', ask: 'Antwort' },
  { id: 'mu', name: 'Musik', lang: 'de', kind: 'qa', hello: 'Hallo', ask: 'Antwort' },
  { id: 'bw', name: 'BW', lang: 'de', kind: 'qa', hello: 'Hallo', ask: 'Antwort' }
];
export const STARTER = [
  { id: 'st-es-basics', course: 'es', title: 'Grundlagen', sub: 'Begrüßen und sich vorstellen', cards: [
    ['hola', 'hallo', 'hello', '¡Hola! ¿Qué tal?', 'Hallo! Wie geht’s?'],
    ['buenos días', 'guten Morgen', '', 'Buenos días, señora García.', 'Guten Morgen, Frau García.'],
    ['gracias', 'danke', 'grace, gratitude', 'Muchas gracias por todo.', 'Vielen Dank für alles.'],
    ['por favor', 'bitte', 'favor (Gefallen)', 'Un café, por favor.', 'Einen Kaffee, bitte.'],
    ['adiós', 'auf Wiedersehen', 'klingt wie adieu', 'Adiós, hasta mañana.', 'Auf Wiedersehen, bis morgen.'],
    ['¿cómo estás?', 'wie geht es dir?', '', 'Hola, Ana, ¿cómo estás?', 'Hallo Ana, wie geht es dir?'],
    ['me llamo', 'ich heiße', '', 'Me llamo Tinta.', 'Ich heiße Tinta.'],
    ['lo siento', 'es tut mir leid', 'sentiment (Gefühl)', 'Lo siento mucho.', 'Es tut mir sehr leid.'],
    ['hasta luego', 'bis später', '', '¡Hasta luego, amigos!', 'Bis später, Freunde!'],
    ['mucho gusto', 'freut mich', 'gusto (Genuss)', 'Mucho gusto, soy Ana.', 'Freut mich, ich bin Ana.'] ] },
  { id: 'st-es-cafe', course: 'es', title: 'Im Café', sub: 'Bestellen und bezahlen', cards: [
    ['el camarero', 'der Kellner', 'chamber (wer das Zimmer bedient)', 'El camarero es muy amable.', 'Der Kellner ist sehr freundlich.'],
    ['la cuenta', 'die Rechnung', 'account, to count', '¿Me trae la cuenta, por favor?', 'Bringen Sie mir bitte die Rechnung?'],
    ['la propina', 'das Trinkgeld', 'tip', 'Dejo una propina.', 'Ich lasse ein Trinkgeld da.'],
    ['el desayuno', 'das Frühstück', 'breakfast (des-ayuno: das Fasten brechen)', 'El desayuno está listo.', 'Das Frühstück ist fertig.'],
    ['la taza', 'die Tasse', 'klingt wie Tasse', 'Una taza de té, por favor.', 'Eine Tasse Tee, bitte.'],
    ['pagar', 'bezahlen', 'to pay', 'Quiero pagar con tarjeta.', 'Ich möchte mit Karte zahlen.'],
    ['la tarjeta', 'die Karte', 'target, card', '¿Aceptan tarjeta?', 'Nehmen Sie Karte?'],
    ['el vaso', 'das Glas', 'vase (aber: ein Glas)', 'Un vaso de agua.', 'Ein Glas Wasser.'],
    ['dulce', 'süß', 'dulcet (lieblich)', 'El pastel es muy dulce.', 'Der Kuchen ist sehr süß.'],
    ['la mesa', 'der Tisch', 'mesa (Tafelberg)', 'Una mesa para dos.', 'Ein Tisch für zwei.'],
    ['tener hambre', 'Hunger haben', 'hunger', 'Tengo mucha hambre.', 'Ich habe großen Hunger.'],
    ['la leche', 'die Milch', 'lactose', 'Un café sin leche.', 'Ein Kaffee ohne Milch.'],
    ['el zumo', 'der Saft', 'juice', 'Un zumo de naranja.', 'Ein Orangensaft.'],
    ['el café con leche', 'der Milchkaffee', 'coffee with milk', 'Un café con leche, por favor.', 'Einen Milchkaffee, bitte.'] ] },
  { id: 'st-en-phrasal', course: 'en', title: 'Phrasal verbs', sub: 'get up, give up, look after', cards: [
    ['to get up', 'aufstehen', '', 'I get up at seven.', 'Ich stehe um sieben auf.'],
    ['to give up', 'aufgeben', '', 'Never give up!', 'Gib niemals auf!'],
    ['to look after', 'sich kümmern um', '', 'She looks after her brother.', 'Sie kümmert sich um ihren Bruder.'],
    ['to find out', 'herausfinden', '', 'I want to find out the truth.', 'Ich will die Wahrheit herausfinden.'],
    ['to turn down', 'ablehnen', '', 'He turned down the offer.', 'Er lehnte das Angebot ab.'],
    ['to run out of', 'ausgehen, nichts mehr haben', '', 'We ran out of milk.', 'Uns ist die Milch ausgegangen.'],
    ['to put off', 'verschieben', '', 'Do not put off your homework.', 'Schieb deine Hausübung nicht auf.'],
    ['to come across', 'zufällig finden', '', 'I came across an old photo.', 'Ich bin auf ein altes Foto gestoßen.'] ] },
  { id: 'st-de-pron', course: 'de', title: 'Pronomen', sub: 'mich oder mir, dich oder dir?', cards: [
    ['Kannst du ___ helfen? (ich)', 'mir', '', 'helfen verlangt den Dativ. Frage: Wem?'],
    ['Ich sehe ___ morgen. (du)', 'dich', '', 'sehen verlangt den Akkusativ. Frage: Wen?'],
    ['Das Buch gehört ___. (er)', 'ihm', '', 'gehören verlangt den Dativ. Frage: Wem?'],
    ['Wir besuchen ___ am Sonntag. (ihr)', 'euch', '', 'besuchen verlangt den Akkusativ. Frage: Wen?'],
    ['Gib ___ bitte das Salz. (ich)', 'mir', '', 'geben: Wem gebe ich etwas? Dativ.'],
    ['Sie dankt ___ für die Hilfe. (wir)', 'uns', '', 'danken verlangt den Dativ.'],
    ['Er hat ___ nicht gesehen. (ich)', 'mich', '', 'sehen verlangt den Akkusativ.'],
    ['Ich rufe ___ später an. (sie, Einzahl)', 'sie', '', 'anrufen verlangt den Akkusativ.'] ] },
  { id: 'st-ma-bruch', course: 'ma', title: 'Bruchrechnen', sub: 'Kürzen, erweitern, addieren', cards: [
    ['Kürze: 6/8', '3/4', '', 'Zähler und Nenner durch 2 teilen.'],
    ['1/2 + 1/4 =', '3/4', '', 'Erst auf Viertel erweitern: 2/4 + 1/4.'],
    ['Kürze: 9/12', '3/4', '', 'Zähler und Nenner durch 3 teilen.'],
    ['2/3 + 1/6 =', '5/6', '', 'Auf Sechstel erweitern: 4/6 + 1/6.'],
    ['3/5 von 20 =', '12', '', '20 : 5 = 4, dann 4 · 3.'],
    ['1/2 · 2/3 =', '1/3', '', 'Zähler mal Zähler, Nenner mal Nenner: 2/6, gekürzt 1/3.'],
    ['3/4 − 1/8 =', '5/8', '', 'Auf Achtel erweitern: 6/8 − 1/8.'],
    ['Erweitere 2/5 auf Zehntel.', '4/10', '', 'Zähler und Nenner mal 2.'] ] }
];
export const CALL_SCENES = {
  es: [['cafe', 'Im Café bestellen', 'Du bist Kellner in einem Café in Madrid. Der Lernende ist Gast.'], ['weg', 'Nach dem Weg fragen', 'Du bist ein Passant in Sevilla. Der Lernende sucht den Weg, zum Beispiel zum Bahnhof.'], ['small', 'Smalltalk', 'Ihr lernt euch gerade kennen: Name, Herkunft, Hobbys, Schule.'], ['frei', 'Freies Gespräch', 'Ein lockeres Gespräch über den Tag.']],
  en: [['cafe', 'Ordering at a café', 'You are a waiter in a café in London. The learner is a guest.'], ['weg', 'Asking the way', 'You are a passer-by in London. The learner is looking for the way.'], ['small', 'Small talk', 'You are getting to know each other: name, hobbies, school.'], ['frei', 'Free talk', 'A relaxed chat about the day.']]
};
// Vorgespieltes Gespräch, falls die KI in dieser Ansicht nicht erreichbar ist.
export const CALL_DEMO = {
  es: [
    { t: '¡Hola! Bienvenido al Café Tinta. ¿Qué te pongo?', de: 'Hallo! Willkommen im Café Tinta. Was darf es sein?' },
    { opts: ['Un café con leche, por favor.', 'Quiero un zumo de naranja.', '¿Tienen té?'] },
    { t: '¡Claro! ¿Algo para comer? Hoy tenemos tarta de chocolate.', de: 'Klar! Etwas zu essen? Heute gibt es Schokoladentorte.' },
    { opts: ['Sí, una porción, por favor.', 'No, gracias. Solo la bebida.', '¿Es muy dulce?'] },
    { t: 'Perfecto. Son cuatro euros cincuenta. ¿Pagas con tarjeta?', de: 'Perfekt. Das macht 4,50 €. Zahlst du mit Karte?' },
    { opts: ['Sí, con tarjeta.', 'No, en efectivo.', '¿Me trae la cuenta?'] },
    { t: '¡Muy bien! Hablas genial. ¡Hasta luego!', de: 'Sehr gut! Du sprichst super. Bis später!' }
  ],
  en: [
    { t: 'Hi! Welcome to Café Tinta. What can I get you?', de: 'Hallo! Willkommen im Café Tinta. Was darf es sein?' },
    { opts: ['A hot chocolate, please.', 'I would like an orange juice.', 'Do you have tea?'] },
    { t: 'Sure! Anything to eat? We have chocolate cake today.', de: 'Klar! Etwas zu essen? Heute gibt es Schokoladenkuchen.' },
    { opts: ['Yes, one piece, please.', 'No, thanks. Just the drink.', 'Is it very sweet?'] },
    { t: 'Great. That is four pounds fifty. Are you paying by card?', de: 'Super. Das macht 4,50 Pfund. Zahlst du mit Karte?' },
    { opts: ['Yes, by card.', 'No, in cash.', 'Can I have the bill?'] },
    { t: 'Very good! Your English is great. Bye!', de: 'Sehr gut! Dein Englisch ist super. Tschüss!' }
  ]
};
