# Zwischenserver für die KI (falls der Schlüssel im Repo gesperrt wird)

Der Zwischenserver hält den Gemini-Schlüssel geheim. Die App schickt ihre KI-Anfragen an ihn, er hängt den Schlüssel an und reicht sie an Google weiter. Das kostet nichts (Cloudflare Workers, Gratis-Tarif) und dauert etwa 10 Minuten.

## Einrichten

1. Auf https://dash.cloudflare.com ein Gratis-Konto anlegen und anmelden.
2. Links **Workers & Pages** öffnen, **Create**, dann **Create Worker** (Vorlage „Hello World“). Name: `palabra-ki`. **Deploy** drücken.
3. **Edit code** öffnen. Den ganzen Inhalt löschen und den Inhalt von `worker.js` aus diesem Ordner einfügen. **Deploy** drücken.
4. Zurück zum Worker, **Settings**, **Variables and Secrets**, **Add**. Typ **Secret**, Name `GEMINI_KEY`, Wert: dein Gemini-Schlüssel aus Google AI Studio. Speichern.
5. Oben steht die Adresse des Workers, zum Beispiel `https://palabra-ki.deinname.workers.dev`. Diese Adresse in `config.js` bei `AI_PROXY` eintragen (und `AI_KEY` leer lassen).

Fertig. In der App unter Profil, Abschnitt KI, auf **Testen** drücken.

## Tageslimit pro Person (freiwillig)

1. In Cloudflare: **Storage & Databases**, **KV**, **Create**. Name: `palabra-limits`.
2. Beim Worker: **Settings**, **Bindings**, **Add**, **KV namespace**. Variable name `LIMITS`, Namespace `palabra-limits`. Speichern.

Ab dann sind pro Anschluss 200 Anfragen am Tag erlaubt (Zahl oben in `worker.js`).

## Gut zu wissen

- Der Zwischenserver nimmt nur Anfragen an, die von `https://bastild.github.io` kommen. Zieht die App um, die Adresse oben in `worker.js` anpassen.
- Das Gratis-Kontingent von Gemini gilt für alle zusammen. Wer viel nutzt, kann im Profil einen eigenen Schlüssel eintragen.
