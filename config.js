// Gemeinsame KI für alle, die die App öffnen (Blätter und Fotos erkennen, Merk-Tipps, Telefonat, Sprechen am iPhone).
// Es gibt zwei Wege, einer reicht. Ist beides leer, trägt jeder im Profil einen eigenen Gemini-Schlüssel ein.
//
// Weg 1: AI_PROXY. Adresse eines kleinen Zwischenservers, der den Schlüssel geheim hält (Anleitung: worker/README.md).
//         Beispiel: 'https://palabra-ki.DEINNAME.workers.dev'
// Weg 2: AI_KEY. Ein Gemini-Schlüssel aus Google AI Studio direkt hier zwischen die Anführungszeichen.
//         Achtung: Diese Datei ist öffentlich. Jeder kann den Schlüssel lesen, und Google sperrt öffentlich gefundene Schlüssel oft von selbst.
//         Nimm dafür nur einen Schlüssel aus einem Projekt OHNE hinterlegte Zahlungsdaten.
export const AI_PROXY = '';
export const AI_KEY = '';
