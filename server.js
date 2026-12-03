// Servidor local de la Oficina Pixel de Agentes.
// Sin dependencias: requiere Node 18+ (usa fetch nativo).
// Sirve index.html y reenvía las peticiones de los agentes a la API de Anthropic.

const http = require('http');
const fs = require('fs');
const path = require('path');

// --- Carga simple de .env ---
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const PORT = Number(process.env.PORT || 3000);
const API_KEY = process.env.ANTHROPIC_API_KEY || '';
const MODELS = {
  default: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
  complex: process.env.ANTHROPIC_MODEL_COMPLEX || process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
  quick: process.env.ANTHROPIC_MODEL_QUICK || 'claude-haiku-4-5',
};
const MAX_TOKENS = Number(process.env.MAX_TOKENS || 1500);

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 200_000) { reject(new Error('Petición demasiado grande')); req.destroy(); } });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

async function askClaude(input, tier, signal) {
  const messages = Array.isArray(input)
    ? input.filter(t => t && (t.role === 'user' || t.role === 'assistant') && t.content).map(t => ({ role: t.role, content: String(t.content) }))
    : [{ role: 'user', content: String(input || '') }];
  if (!messages.length || !messages[0].content) throw { status: 400, code: 'invalid_request', error: 'Entrada vacía' };

  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODELS[tier] || MODELS.default, max_tokens: MAX_TOKENS, messages }),
    signal,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const code = r.status === 429 ? 'rate_limited' : r.status === 401 ? 'not_granted' : 'upstream_error';
    throw { status: r.status, code, error: j?.error?.message || `Error ${r.status} de la API` };
  }
  const text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  return { text, truncated: j.stop_reason === 'max_tokens' };
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      return send(res, 200, fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8'), 'text/html; charset=utf-8');
    }
    if (req.method === 'GET' && url.pathname === '/api/health') {
      return send(res, 200, { ok: !!API_KEY, models: MODELS });
    }
    if (req.method === 'POST' && url.pathname === '/api/claude') {
      if (!API_KEY) return send(res, 503, { code: 'sampling_disabled', error: 'Falta ANTHROPIC_API_KEY en .env' });
      const { input, tier } = JSON.parse(await readBody(req) || '{}');
      const ctl = new AbortController();
      res.on('close', () => { if (!res.writableEnded) ctl.abort(); });
      const out = await askClaude(input, tier, ctl.signal);
      return send(res, 200, out);
    }
    send(res, 404, { error: 'No encontrado' });
  } catch (e) {
    if (e?.name === 'AbortError') return;
    console.error(e);
    send(res, e.status && e.status < 600 ? e.status : 500, { code: e.code || 'upstream_error', error: e.error || String(e.message || e) });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n  Oficina Pixel de Agentes → http://localhost:${PORT}`);
  console.log(API_KEY ? `  Modelos: ${MODELS.default} / rápido: ${MODELS.quick}\n` : '  Sin ANTHROPIC_API_KEY: la oficina funcionará en modo simulado.\n');
});
