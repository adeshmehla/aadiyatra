import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchAvailableModels, generateTravelReply } from './server/ai/groqService.js';
import { handleCabAndAuthRoute, sendJson as sendApiJson } from './server/cabs/router.js';
import { handleHotelsRoute } from './server/hotels/router.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');

// Minimal .env loader (no extra dependency needed)
function loadEnvFile(filename) {
  const filePath = path.join(__dirname, filename);
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile('.env.local');
loadEnvFile('.env');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 5 * 1024 * 1024) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const PORT = Number(process.env.PORT) || 3001;

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/models' && req.method === 'GET') {
    try {
      const data = await fetchAvailableModels(process.env.GROQ_API_KEY);
      return sendJson(res, 200, data);
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  }

  if (urlPath === '/api/chat' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      if (!body.message || !String(body.message).trim()) {
        return sendJson(res, 400, { error: 'Message is required.' });
      }
      const result = await generateTravelReply({
        message: String(body.message).trim(),
        history: body.history || [],
        model: body.model,
        pageContext: body.pageContext || '',
        apiKey: process.env.GROQ_API_KEY,
      });
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 500, { error: err.message || 'AI error' });
    }
  }

  if (
    urlPath.startsWith('/api/hotels') ||
    urlPath.startsWith('/api/partners') ||
    urlPath === '/api/hotel-price' ||
    urlPath.startsWith('/api/admin/hotels')
  ) {
    try {
      const body = req.method === 'GET' || req.method === 'HEAD' ? {} : await readJsonBody(req);
      const result = await handleHotelsRoute({
        method: req.method,
        url: req.url,
        headers: req.headers,
        body,
      });
      if (result) {
        return sendApiJson(res, result.status, result.payload, result.headers || {});
      }
    } catch (err) {
      return sendJson(res, 500, { error: err.message || 'Server error' });
    }
  }

  if (
    urlPath.startsWith('/api/auth') ||
    urlPath.startsWith('/api/cabs') ||
    urlPath.startsWith('/api/admin') ||
    urlPath.startsWith('/api/packages')
  ) {
    try {
      const body = req.method === 'GET' || req.method === 'HEAD' ? {} : await readJsonBody(req);
      const result = await handleCabAndAuthRoute({
        method: req.method,
        url: req.url,
        headers: req.headers,
        body,
      });
      if (result) {
        return sendApiJson(res, result.status, result.payload, result.headers || {});
      }
    } catch (err) {
      return sendJson(res, 500, { error: err.message || 'Server error' });
    }
  }

  // Static file serving from dist/
  if (fs.existsSync(DIST_DIR)) {
    const safeRel = path.normalize(urlPath).replace(/^(\.\.(\/|\\|$))+/, '');
    let filePath = path.join(DIST_DIR, safeRel === '/' ? 'index.html' : safeRel);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST_DIR, 'index.html');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
    return;
  }

  sendJson(res, 404, { error: 'Build dist/ first with npm run build' });
});

server.listen(PORT, () => {
  console.log(`AadiYatra server running on http://localhost:${PORT}`);
});
