import { handleCabAndAuthRoute } from '../server/cabs/router.js';

export default async function handler(req, res) {
  try {
    const rawBody =
      req.method === 'GET' || req.method === 'HEAD'
        ? {}
        : typeof req.body === 'string'
        ? JSON.parse(req.body || '{}')
        : req.body || {};

    const result = await handleCabAndAuthRoute({
      method: req.method,
      url: req.url,
      headers: req.headers,
      body: rawBody,
    });

    if (!result) {
      res.status(404).json({ error: 'API route not found' });
      return;
    }

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    if (result.headers) {
      for (const [k, v] of Object.entries(result.headers)) {
        res.setHeader(k, v);
      }
    }
    res.status(result.status).json(result.payload);
  } catch (err) {
    console.error('[api/cabs-api] Error:', err);
    res.status(500).json({ error: err?.message || 'Internal server error' });
  }
}
