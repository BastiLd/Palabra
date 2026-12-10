# palabra

Persönliche Lern-App für Vokabeln und Schulstoff (Spanisch, Englisch, Deutsch, Mathe): Lernpfad, Lektionen, sechs Spiele, Gesprächs-Anruf, Upload von Blättern. Umschaltbar zwischen Aquarell-Look und minimalistischem Schwarz-Weiß.

Live: https://bastild.github.io/Palabra/

## Aufbau

Statische Seite ohne Build: Vanilla-JS-Module, Three.js und pdf.js kommen von jsDelivr. Fortschritt wird im Browser gespeichert (localStorage).

Am iPhone: Seite in Safari öffnen, Teilen, „Zum Home-Bildschirm“.

KI (Blätter lesen, Merk-Tipps, Telefonat mit Ladora): unter Profil einen eigenen Gemini-Schlüssel aus Google AI Studio eintragen. Er bleibt nur im Browser dieses Geräts und geht direkt an Google. In der Claude-Ansicht nutzt die App stattdessen Claude.

Telefonat: Ladora spricht, danach hört die App von selbst zu (Spracherkennung des Browsers: Safari am iPhone, Chrome oder Edge am PC). Tippen und Vorschläge gehen immer auch.

Der Fortschritt wird pro Gerät im Browser gespeichert.
