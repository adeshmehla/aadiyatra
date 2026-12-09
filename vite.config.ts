import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fetchAvailableModels, generateTravelReply } from './server/ai/groqService.js';
import { handleCabAndAuthRoute, sendJson } from './server/cabs/router.js';
import { handleHotelsRoute } from './server/hotels/router.js';

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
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

function attachAiMiddleware(middlewares, apiKey) {
  middlewares.use(async (req, res, next) => {
    const urlPath = (req.url || '').split('?')[0];

    if (urlPath === '/api/models' && req.method === 'GET') {
      try {
        const result = await fetchAvailableModels(apiKey);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(result));
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: err?.message || 'Failed to fetch models' }));
      }
      return;
    }

    if (urlPath === '/api/chat' && req.method === 'POST') {
      try {
        const body = await readRequestBody(req);
        if (!body.message || !String(body.message).trim()) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Message is required.' }));
          return;
        }
        const result = await generateTravelReply({
          message: String(body.message).trim(),
          history: body.history || [],
          model: body.model,
          pageContext: body.pageContext || '',
          apiKey,
        });
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(result));
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: err?.message || 'AI request failed' }));
      }
      return;
    }

    if (
      urlPath.startsWith('/api/hotels') ||
      urlPath.startsWith('/api/partners') ||
      urlPath === '/api/hotel-price' ||
      urlPath.startsWith('/api/admin/hotels')
    ) {
      try {
        const body = req.method === 'GET' || req.method === 'HEAD' ? {} : await readRequestBody(req);
        const result = await handleHotelsRoute({
          method: req.method,
          url: req.url,
          headers: req.headers,
          body,
        });
        if (result) {
          sendJson(res, result.status, result.payload, result.headers || {});
          return;
        }
      } catch (err) {
        sendJson(res, 500, { error: err?.message || 'Hotels API error' });
        return;
      }
    }

    if (
      urlPath.startsWith('/api/auth') ||
      urlPath.startsWith('/api/cabs') ||
      urlPath.startsWith('/api/admin') ||
      urlPath.startsWith('/api/packages')
    ) {
      try {
        const body = req.method === 'GET' || req.method === 'HEAD' ? {} : await readRequestBody(req);
        const result = await handleCabAndAuthRoute({
          method: req.method,
          url: req.url,
          headers: req.headers,
          body,
        });
        if (result) {
          sendJson(res, result.status, result.payload, result.headers || {});
          return;
        }
      } catch (err) {
        sendJson(res, 500, { error: err?.message || 'API error' });
        return;
      }
    }

    next();
  });
}

function aadiYatraAiPlugin(apiKey) {
  return {
    name: 'aadiyatra-groq-ai-api',
    configureServer(server) {
      attachAiMiddleware(server.middlewares, apiKey);
    },
    configurePreviewServer(server) {
      attachAiMiddleware(server.middlewares, apiKey);
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  for (const [key, val] of Object.entries(env)) {
    if (!process.env[key] && val !== undefined) {
      process.env[key] = val;
    }
  }
  const apiKey = env.GROQ_API_KEY || process.env.GROQ_API_KEY || '';

  return {
    plugins: [react(), aadiYatraAiPlugin(apiKey)],
  };
});
