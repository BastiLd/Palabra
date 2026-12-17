# palabra

Lern-App für Vokabeln und Schulstoff (Spanisch, Englisch, Deutsch, Mathe, Physik, Musik, Betriebswirtschaft): Lernpfad, Lektionen, sechs Spiele, Gesprächs-Anruf, Upload von Blättern. Umschaltbar zwischen Aquarell-Look und minimalistischem Schwarz-Weiß.

Live: https://bastild.github.io/Palabra/

## Aufbau

Statische Seite ohne Build: Vanilla-JS-Module, Three.js und pdf.js kommen von jsDelivr. Fortschritt wird im Browser gespeichert (localStorage).

Am iPhone: Seite in Safari öffnen, Teilen, „Zum Home-Bildschirm“.

Beim ersten Öffnen führt eine kurze Einführung durch Name, Fach, eine Probe-Karte zum Wischen, Tagesziel und Aussehen. Im Profil lässt sie sich nochmal ansehen.

## KI für alle (Blätter und Fotos lesen, Merk-Tipps, Telefonat mit Ladora)

In `config.js` stehen zwei Wege, einer reicht:

- `AI_KEY`: ein Gemini-Schlüssel aus Google AI Studio direkt in der Datei. Am einfachsten, aber die Datei ist öffentlich. Jeder kann den Schlüssel lesen, und Google sperrt öffentlich gefundene Schlüssel oft von selbst. Nur einen Schlüssel aus einem Projekt ohne Zahlungsdaten nehmen.
- `AI_PROXY`: Adresse eines kleinen Zwischenservers (Cloudflare Worker, gratis), der den Schlüssel geheim hält und ein Tageslimit pro Person setzt. Anleitung: `worker/README.md`.

Ist beides leer, trägt jeder unter Profil einen eigenen Gemini-Schlüssel ein. Ein eigener Schlüssel hat immer Vorrang, bleibt nur im Browser dieses Geräts und geht direkt an Google. In der Claude-Ansicht nutzt die App stattdessen Claude.

Telefonat: Ladora spricht, danach hört die App von selbst zu (Spracherkennung des Browsers: Safari am iPhone, Chrome oder Edge am PC). Tippen und Vorschläge gehen immer auch.

Der Fortschritt wird pro Gerät im Browser gespeichert.
