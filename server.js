'use strict';
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { calculate } = require('./lib/calculator');
const { validate } = require('./lib/validate');
const storage = require('./lib/storage');
const { sendHtml, sendJson, readBody, parseQuery } = require('./lib/http-utils');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

// TODO: put your real data here
const STUDENT = { name: 'Saida Tleugeldi', id: '251649', variant: 'N', domain: 'BMI (placeholder)' };

const esc = (v) =>
  String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const footer = `<footer>${esc(STUDENT.name)} · ${esc(STUDENT.id)}</footer>`;

function page(title, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><link rel="stylesheet" href="/style.css"></head>
<body><main>${body}</main>${footer}</body></html>`;
}

// Fills {{placeholders}} in public/index.html
async function renderForm(values = {}, errors = {}) {
  const tpl = await fs.readFile(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
  const summary = Object.keys(errors).length
    ? `<div class="errors" role="alert"><strong>Please fix the errors:</strong></div>`
    : '';
  const data = { summary };
  for (const f of ['weight', 'height', 'age']) {
    data[f] = values[f] === undefined ? '' : esc(values[f]);
    data[`err_${f}`] = errors[f] ? `<span class="error">${esc(errors[f])}</span>` : '';
  }
  return tpl.replace(/\{\{(\w+)\}\}/g, (_, key) => data[key] ?? '');
}

async function resultPage(entry) {
  const { input, result } = entry;
  const last = await storage.list(10);
  const rows = last
    .map((e) => `<li>${esc(e.createdAt)} — BMI ${esc(e.result.bmi)} (${esc(e.result.category)})</li>`)
    .join('');
  return page('Result', `
<h1>Result</h1>
<p>Weight: ${esc(input.weight)} kg · Height: ${esc(input.height)} cm · Age: ${esc(input.age)}</p>
<p class="big">BMI: ${esc(result.bmi)}</p>
<p><span class="badge cat-${esc(result.category)}">Category: ${esc(result.category)}</span></p>
<p>Healthy weight: ${esc(result.healthyWeightKg.min)}–${esc(result.healthyWeightKg.max)} kg</p>
<p><a href="/">Calculate again</a></p>
<h2>Last 10 calculations</h2><ul>${rows || '<li>No history yet</li>'}</ul>`);
}

// ---------- handlers ----------
const handlers = {
  async home(req, res) {
    sendHtml(res, 200, await renderForm());
  },

  async css(req, res) {
    const css = await fs.readFile(path.join(PUBLIC_DIR, 'style.css'));
    res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
    res.end(css);
  },

  async calculateForm(req, res) {
    const body = await readBody(req); // may throw 413
    const raw = Object.fromEntries(new URLSearchParams(body));
    const { ok, values, errors } = validate(raw);
    if (!ok) return sendHtml(res, 400, await renderForm(raw, errors));
    const result = calculate(values);
    const entry = await storage.add(values, result);
    sendHtml(res, 200, await resultPage(entry));
  },

  async apiCalculate(req, res, url) {
    const { ok, values, errors } = validate(parseQuery(url));
    if (!ok) return sendJson(res, 400, { error: 'ValidationError', details: errors });
    const result = calculate(values);
    await storage.add(values, result);
    sendJson(res, 200, { input: values, result, calculatedAt: new Date().toISOString() });
  },

  async apiHistory(req, res, url) {
    const raw = url.searchParams.get('limit');
    let limit = 20;
    if (raw !== null) {
      limit = Number(raw);
      if (raw.trim() === '' || !Number.isInteger(limit) || limit < 1 || limit > 100) {
        return sendJson(res, 400, { error: 'ValidationError', details: { limit: 'limit must be an integer from 1 to 100' } });
      }
    }
    sendJson(res, 200, await storage.list(limit));
  },

  async apiClear(req, res) {
    await storage.clear();
    res.writeHead(204);
    res.end();
  },

  async about(req, res) {
    sendHtml(res, 200, page('About', `<h1>About</h1>
<p>Name: ${esc(STUDENT.name)}</p><p>Student ID: ${esc(STUDENT.id)}</p>
<p>Variant: ${esc(STUDENT.variant)}</p><p>Domain: ${esc(STUDENT.domain)}</p>
<p><a href="/">Back</a></p>`));
  },
};

// Route table: "METHOD /path" -> handler
const routes = new Map([
  ['GET /', handlers.home],
  ['GET /style.css', handlers.css],
  ['POST /calculate', handlers.calculateForm],
  ['GET /api/calculate', handlers.apiCalculate],
  ['GET /api/history', handlers.apiHistory],
  ['DELETE /api/history', handlers.apiClear],
  ['GET /about', handlers.about],
]);

async function route(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const handler = routes.get(`${req.method} ${url.pathname}`);
  if (handler) return handler(req, res, url);

  // 404 and 405 are handled in one place
  const allowed = [...routes.keys()].filter((k) => k.split(' ')[1] === url.pathname).map((k) => k.split(' ')[0]);
  const isApi = url.pathname.startsWith('/api/');
  if (allowed.length) {
    const headers = { Allow: allowed.join(', ') };
    return isApi
      ? sendJson(res, 405, { error: 'MethodNotAllowed' }, headers)
      : sendHtml(res, 405, page('405', '<h1>405 Method Not Allowed</h1><a href="/">Home</a>'), headers);
  }
  return isApi
    ? sendJson(res, 404, { error: 'NotFound' })
    : sendHtml(res, 404, page('404', '<h1>404 Not Found</h1><a href="/">Home</a>'));
}

const server = http.createServer(async (req, res) => {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(`${new Date().toISOString()} ${req.method} ${req.url.split('?')[0]} ${res.statusCode} ${ms.toFixed(1)}ms`);
  });
  try {
    await route(req, res);
  } catch (err) {
    if (res.headersSent) return res.end();
    if (err.status === 413) {
      return sendHtml(res, 413, page('413', '<h1>413 Payload Too Large</h1>'), { Connection: 'close' });
    }
    console.error(err); // details only in the log, never in the response
    sendHtml(res, 500, page('500', '<h1>500 Internal Server Error</h1><p>Something went wrong.</p>'));
  }
});

server.listen(PORT, () => console.log(`Server: http://localhost:${PORT}`));
