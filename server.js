// Zero-dependency local/production server: static files + /api/chat.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import handler from './api/chat.js';
try { process.loadEnvFile(); } catch { /* no .env file: Basic mode */ }

const FILES = { '/': ['index.html', 'text/html'], '/index.html': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'], '/engine.js': ['engine.js', 'text/javascript'] };
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=(self)' };

async function appHandler(req, res) {
  for (const [k, v] of Object.entries(SEC)) res.setHeader(k, v);
  const path = new URL(req.url, 'http://localhost').pathname;
  if (path === '/api/chat') {
    let raw = '';
    req.on('data', (c) => { raw += c; if (raw.length > 3e6) req.destroy(); });
    req.on('end', () => { try { req.body = JSON.parse(raw || '{}'); } catch { req.body = null; } handler(req, res); });
    return;
  }
  const f = FILES[path];
  if (!f) { res.statusCode = 404; return res.end('Not found'); }
  res.setHeader('content-type', f[1] + '; charset=utf-8');
  res.end(await readFile(new URL(f[0], import.meta.url)));
}

const primaryPort = Number(process.env.PORT) || 3000;
const server = http.createServer(appHandler);

server.listen(primaryPort, () => {
  console.log('PollutionLens combined server running on http://localhost:' + primaryPort);
});

// Also bind to port 5174 so browser tabs pointing to either 3000 or 5174 work seamlessly
if (primaryPort !== 5174) {
  const altServer = http.createServer(appHandler);
  altServer.on('error', () => { /* ignore if already occupied */ });
  altServer.listen(5174, () => {
    console.log('PollutionLens also available on http://localhost:5174');
  });
}
