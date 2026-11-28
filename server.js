/**
 * @fileoverview Zero-dependency Node.js HTTP server.
 * Serves static assets with strict security headers (CSP, HSTS) and routes /api/chat.
 */

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import handler from './api/chat.js';

try {
  process.loadEnvFile();
} catch {
  // Graceful fallback when no .env file is present: Basic offline mode
}

/**
 * Static file routing table with MIME types.
 * @type {Readonly<Record<string, [string, string]>>}
 */
const FILES = Object.freeze({
  '/': ['index.html', 'text/html'],
  '/index.html': ['index.html', 'text/html'],
  '/app.js': ['app.js', 'text/javascript'],
  '/engine.js': ['engine.js', 'text/javascript']
});

/**
 * Industry-standard HTTP security headers.
 * @type {Readonly<Record<string, string>>}
 */
const SEC = Object.freeze({
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=(self)',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https://air-quality-api.open-meteo.com https://geocoding-api.open-meteo.com;",
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'
});

/**
 * Unified application request handler.
 * @param {http.IncomingMessage & { body?: any }} req
 * @param {http.ServerResponse} res
 */
async function appHandler(req, res) {
  for (const [k, v] of Object.entries(SEC)) res.setHeader(k, v);
  const path = new URL(req.url, 'http://localhost').pathname;

  if (path === '/api/chat') {
    let raw = '';
    req.on('data', (c) => {
      raw += c;
      if (raw.length > 3e6) req.destroy();
    });
    req.on('end', () => {
      try {
        req.body = JSON.parse(raw || '{}');
      } catch {
        req.body = null;
      }
      handler(req, res);
    });
    return;
  }

  const f = FILES[path];
  if (!f) {
    res.statusCode = 404;
    res.setHeader('content-type', 'text/plain; charset=utf-8');
    return res.end('Not found');
  }

  res.setHeader('content-type', f[1] + '; charset=utf-8');
  res.end(await readFile(new URL(f[0], import.meta.url)));
}

const primaryPort = Number(process.env.PORT) || 3000;
const server = http.createServer(appHandler);

server.listen(primaryPort, () => {
  console.log('PollutionLens server running on http://localhost:' + primaryPort);
});

// Graceful shutdown handling for container and process managers
const shutdown = () => {
  server.close(() => process.exit(0));
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// Also bind to port 5174 so browser tabs pointing to either 3000 or 5174 work seamlessly
if (primaryPort !== 5174) {
  const altServer = http.createServer(appHandler);
  altServer.on('error', () => {
    // Port 5174 already bound or occupied
  });
  altServer.listen(5174, () => {
    console.log('PollutionLens also available on http://localhost:5174');
  });
}
