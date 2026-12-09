/**
 * Shared Sliding-Window IP Rate Limiter (Server)
 * Used across public lookup, pricing, inquiry, partner application, and auth endpoints.
 */

const registeredLimiters = [];

export function extractRequestIp(headers = {}, explicitIp = '') {
  if (explicitIp) return String(explicitIp).trim();
  const fwd = headers['x-forwarded-for'] || headers['X-Forwarded-For'] || '';
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  const realIp = headers['x-real-ip'] || headers['X-Real-Ip'] || '';
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return 'unknown-ip';
}

export function createIpRateLimiter({
  name = 'endpoint',
  maxRequests = 60,
  windowMs = 5 * 60 * 1000,
} = {}) {
  const hitsByIp = new Map();

  const limiter = {
    name,
    maxRequests,
    windowMs,
    check(headers = {}, { ip = '', nowFn = () => Date.now() } = {}) {
      const clientIp = extractRequestIp(headers, ip);
      const now = nowFn();
      const cutoff = now - windowMs;
      const recent = (hitsByIp.get(clientIp) || []).filter(ts => ts > cutoff);

      if (recent.length >= maxRequests) {
        return {
          allowed: false,
          status: 429,
          remaining: 0,
          error: `Too many requests from this network (${name}). Please wait a moment and try again.`,
        };
      }

      recent.push(now);
      hitsByIp.set(clientIp, recent);
      return {
        allowed: true,
        status: 200,
        remaining: Math.max(0, maxRequests - recent.length),
      };
    },
    reset() {
      hitsByIp.clear();
    },
  };

  registeredLimiters.push(limiter);
  return limiter;
}

export function resetAllRateLimiters() {
  for (const limiter of registeredLimiters) {
    limiter.reset();
  }
}
