/**
 * HTTP Security Headers, Sensitive-Path Blocking, Real-404 & Caching Rules for Rawaana (server.js)
 */

import fs from 'node:fs';
import path from 'node:path';

export const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
  'Content-Security-Policy': [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'self'",
    "form-action 'self'",
    "img-src 'self' data: blob: https:",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "script-src 'self'",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.groq.com",
    'upgrade-insecure-requests',
  ].join('; '),
};

const BLOCKED_EXTENSIONS = new Set([
  '.env',
  '.sql',
  '.bak',
  '.old',
  '.orig',
  '.zip',
  '.tar',
  '.gz',
  '.htpasswd',
  '.htaccess',
  '.log',
  '.ini',
  '.conf',
  '.php',
  '.asp',
  '.aspx',
  '.jsp',
  '.sh',
  '.yml',
  '.yaml',
  '.toml',
  '.swp',
]);

const BLOCKED_EXACT_PATHS = new Set([
  '/phpinfo',
  '/phpinfo.php',
  '/wp-login.php',
  '/xmlrpc.php',
  '/server-status',
  '/package.json',
  '/package-lock.json',
  '/tsconfig.json',
]);

const DYNAMIC_SPA_ROUTE_PATTERNS = [
  /^\/hotels\/[^/]+\/?$/,
  /^\/my-bookings(\/[^/]+)?\/?$/,
  /^\/(cabs\/review|login|partner|owner\/add-hotel|add-hotel)\/?$/,
  /^\/admin(\/(hotels|cabs|packages|system))?\/?$/,
];

const PRIVATE_NO_STORE_PATTERNS = [
  /^\/api\b/,
  /^\/admin\b/,
  /^\/partner\b/,
  /^\/owner\b/,
  /^\/my-bookings\b/,
  /^\/login\b/,
  /^\/cabs\/review\b/,
];

export function isBlockedSensitivePath(rawUrlPath = '/') {
  let cleanPath = String(rawUrlPath || '/').split('?')[0];
  try {
    cleanPath = decodeURIComponent(cleanPath);
  } catch {
    return true;
  }

  if (cleanPath.includes('\0') || cleanPath.includes('\\') || cleanPath.includes('..')) {
    return true;
  }

  const lower = cleanPath.toLowerCase();
  if (BLOCKED_EXACT_PATHS.has(lower) || lower.startsWith('/wp-admin')) {
    return true;
  }

  const segments = lower.split('/').filter(Boolean);
  for (const seg of segments) {
    // Allow /.well-known/* (e.g. security.txt) and block every other dotfile/dotdir (.env, .git, .htpasswd)
    if (seg.startsWith('.') && seg !== '.well-known') {
      return true;
    }
  }

  const ext = path.posix.extname(lower);
  if (ext && BLOCKED_EXTENSIONS.has(ext)) {
    return true;
  }

  return false;
}

export function isValidDynamicSpaRoute(urlPath = '/') {
  const cleanPath = String(urlPath || '/').split('?')[0];
  return DYNAMIC_SPA_ROUTE_PATTERNS.some(rx => rx.test(cleanPath));
}

export function getCacheControlHeader(urlPath = '/', ext = '.html') {
  const lower = String(urlPath || '/').toLowerCase();
  if (PRIVATE_NO_STORE_PATTERNS.some(rx => rx.test(lower))) {
    return 'no-store';
  }
  if (lower.startsWith('/assets/') && ext !== '.html') {
    return 'public, max-age=31536000, immutable';
  }
  if (lower.startsWith('/images/')) {
    return 'public, max-age=2592000';
  }
  return 'public, max-age=300, must-revalidate';
}

export function resolveStaticRequest(distDir, rawUrlPath = '/') {
  const cleanPath = String(rawUrlPath || '/').split('?')[0] || '/';
  if (isBlockedSensitivePath(cleanPath)) {
    return { status: 404, kind: 'blocked' };
  }

  const normalizedRel = cleanPath.replace(/^\/+/, '');
  const candidate = path.resolve(distDir, normalizedRel || 'index.html');
  const distRootWithSep = distDir.endsWith(path.sep) ? distDir : `${distDir}${path.sep}`;
  if (candidate !== distDir && !candidate.startsWith(distRootWithSep)) {
    return { status: 404, kind: 'blocked' };
  }

  if (fs.existsSync(candidate)) {
    const stat = fs.statSync(candidate);
    if (stat.isFile()) {
      return { status: 200, kind: 'file', filePath: candidate };
    }
    if (stat.isDirectory()) {
      const dirIndex = path.join(candidate, 'index.html');
      if (fs.existsSync(dirIndex) && fs.statSync(dirIndex).isFile()) {
        return { status: 200, kind: 'file', filePath: dirIndex };
      }
    }
  }

  // Missing static file (e.g. /assets/missing.js or /foo.xml) -> real 404
  const ext = path.posix.extname(cleanPath.toLowerCase());
  if (ext && ext !== '.html') {
    return { status: 404, kind: 'not_found' };
  }

  if (isValidDynamicSpaRoute(cleanPath)) {
    const fallbackIndex = path.join(distDir, 'index.html');
    if (fs.existsSync(fallbackIndex)) {
      return { status: 200, kind: 'file', filePath: fallbackIndex };
    }
  }

  return { status: 404, kind: 'not_found' };
}
