// Zwischenserver für palabra (Cloudflare Worker): reicht KI-Anfragen der App an Gemini weiter.
// Der Gemini-Schlüssel liegt hier als Geheimnis GEMINI_KEY und steht nirgends im öffentlichen Code.
// Einrichtung Schritt für Schritt: siehe README.md in diesem Ordner.

const ALLOWED_ORIGINS = ['https://bastild.github.io'];   // nur von dieser Seite aus erlaubt
const MAX_BODY = 14 * 1024 * 1024;                       // bis zu 4 Fotos pro Anfrage
const PER_IP_PER_DAY = 200;                              // Tageslimit pro Anschluss (greift nur mit dem Speicher LIMITS, siehe README)

const json = (obj, status, headers) => new Response(JSON.stringify(obj), { status, headers: { ...headers, 'content-type': 'application/json' } });

export default {
  async fetch(req, env, ctx) {
    const origin = req.headers.get('Origin') || '';
    const okOrigin = ALLOWED_ORIGINS.includes(origin);
    const cors = { 'Access-Control-Allow-Origin': okOrigin ? origin : ALLOWED_ORIGINS[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (!okOrigin) return json({ error: { message: 'Diese Seite darf den Zwischenserver nicht benutzen.' } }, 403, cors);
    const m = new URL(req.url).pathname.match(/^\/v1beta\/models\/(gemini-[\w.-]+):generateContent$/);
    if (req.method !== 'POST' || !m) return json({ error: { message: 'Nicht gefunden.' } }, 404, cors);
    if ((+req.headers.get('content-length') || 0) > MAX_BODY) return json({ error: { message: 'Zu groß.' } }, 413, cors);
    if (!env.GEMINI_KEY) return json({ error: { message: 'API key fehlt: Im Worker ist kein GEMINI_KEY hinterlegt.' } }, 403, cors);

    // Tageslimit pro Anschluss. Der Speicher ist freiwillig: ohne ihn läuft alles, nur ohne Limit.
    if (env.LIMITS) {
      try {
        const key = new Date().toISOString().slice(0, 10) + ':' + (req.headers.get('CF-Connecting-IP') || '?');
        const n = +(await env.LIMITS.get(key)) || 0;
        if (n >= PER_IP_PER_DAY) return json({ error: { message: 'Tageslimit erreicht.' } }, 429, cors);
        ctx.waitUntil(env.LIMITS.put(key, String(n + 1), { expirationTtl: 2 * 86400 }).catch(() => { }));
      } catch { }
    }

    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m[1]}:generateContent`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY }, body: req.body,
    });
    return new Response(r.body, { status: r.status, headers: { ...cors, 'content-type': r.headers.get('content-type') || 'application/json' } });
  },
};
