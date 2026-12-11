import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { fetchAvailableModels, generateTravelReply } from './server/ai/groqService.js';
import { handleCabAndAuthRoute, sendJson as sendApiJson } from './server/cabs/router.js';
import { handleHotelsRoute } from './server/hotels/router.js';
import { createIpRateLimiter } from './server/security/rateLimit.js';
import {
  SECURITY_HEADERS,
  resolveStaticRequest,
  getCacheControlHeader,
} from './server/security/httpSiteSecurity.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');

// Minimal .env loader (no extra dependency needed; called only when booting server directly)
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

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.webmanifest': 'application/manifest+json',
  '.ico': 'image/x-icon',
};

const COMPRESSIBLE_EXTS = new Set(['.html', '.js', '.css', '.json', '.xml', '.txt', '.svg']);

const chatRateLimiter = createIpRateLimiter({
  name: 'ai_chat',
  maxRequests: 25,
  windowMs: 15 * 60 * 1000,
});

const modelsRateLimiter = createIpRateLimiter({
  name: 'ai_models',
  maxRequests: 60,
  windowMs: 15 * 60 * 1000,
});

const NOT_FOUND_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex" />
    <title>Page Not Found | Rawaana</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 48px 20px; background: #f8faf9; color: #1e2421; text-align: center; }
      main { max-width: 520px; margin: 40px auto; background: #fff; border: 1px solid #e4e7e5; border-radius: 16px; padding: 32px; }
      h1 { margin: 0 0 12px; font-size: 28px; }
      p { margin: 0 0 20px; color: #525b56; line-height: 1.5; }
      a { display: inline-block; padding: 12px 20px; background: #245C48; color: #fff; text-decoration: none; border-radius: 10px; font-weight: 600; }
    </style>
  </head>
  <body>
    <main>
      <h1>404 — Page Not Found</h1>
      <p>The page you requested does not exist on Rawaana.</p>
      <a href="/">Go to Rawaana Home</a>
    </main>
  </body>
</html>`;

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  res.end(JSON.stringify(data));
}

function sendBodyWithCompression(req, res, { status, headers, bodyBuffer, compressible }) {
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  const useGzip = compressible && acceptEncoding.includes('gzip') && bodyBuffer.length > 512;

  const finalHeaders = {
    ...SECURITY_HEADERS,
    Vary: 'Accept-Encoding',
    ...headers,
  };

  let payload = bodyBuffer;
  if (useGzip) {
    payload = zlib.gzipSync(bodyBuffer);
    finalHeaders['Content-Encoding'] = 'gzip';
  }
  finalHeaders['Content-Length'] = String(payload.length);

  res.writeHead(status, finalHeaders);
  if (req.method === 'HEAD') {
    res.end();
  } else {
    res.end(payload);
  }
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

export function createRequestHandler({ distDir = DIST_DIR } = {}) {
  return async (req, res) => {
    const urlPath = (req.url || '/').split('?')[0];

    if (urlPath === '/api/health' && (req.method === 'GET' || req.method === 'HEAD')) {
      return sendJson(res, 200, { ok: true, service: 'rawaana', timestamp: new Date().toISOString() });
    }

    if (urlPath === '/api/models' && req.method === 'GET') {
      const rl = modelsRateLimiter.check(req.headers, { ip: req.socket?.remoteAddress });
      if (!rl.allowed) {
        return sendJson(res, rl.status, { error: rl.error });
      }
      try {
        const data = await fetchAvailableModels(process.env.GROQ_API_KEY);
        return sendJson(res, 200, data);
      } catch (err) {
        return sendJson(res, 500, { error: err.message });
      }
    }

    if (urlPath === '/api/chat' && req.method === 'POST') {
      const rl = chatRateLimiter.check(req.headers, { ip: req.socket?.remoteAddress });
      if (!rl.allowed) {
        return sendJson(res, rl.status, { error: rl.error });
      }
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
          return sendApiJson(res, result.status, result.payload, {
            ...SECURITY_HEADERS,
            'Cache-Control': 'no-store',
            ...(result.headers || {}),
          });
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
          return sendApiJson(res, result.status, result.payload, {
            ...SECURITY_HEADERS,
            'Cache-Control': 'no-store',
            ...(result.headers || {}),
          });
        }
      } catch (err) {
        return sendJson(res, 500, { error: err.message || 'Server error' });
      }
    }

    // Static & Prerendered HTML serving from dist/
    if (fs.existsSync(distDir)) {
      const resolved = resolveStaticRequest(distDir, urlPath);

      if (resolved.status === 404) {
        return sendBodyWithCompression(req, res, {
          status: 404,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Robots-Tag': 'noindex',
          },
          bodyBuffer: Buffer.from(NOT_FOUND_HTML, 'utf8'),
          compressible: true,
        });
      }

      const ext = path.extname(resolved.filePath).toLowerCase();
      const bodyBuffer = fs.readFileSync(resolved.filePath);
      return sendBodyWithCompression(req, res, {
        status: 200,
        headers: {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Cache-Control': getCacheControlHeader(urlPath, ext),
        },
        bodyBuffer,
        compressible: COMPRESSIBLE_EXTS.has(ext),
      });
    }

    return sendJson(res, 404, { error: 'Build dist/ first with npm run build' });
  };
}

const PORT = Number(process.env.PORT) || 3001;
const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  loadEnvFile('.env.local');
  loadEnvFile('.env');
  const server = http.createServer(createRequestHandler());
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Rawaana server running on http://0.0.0.0:${PORT}`);
  });
}
