import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/chat.js';

test('api/chat rejects non-POST requests with 405', async () => {
  let statusCode = 0;
  let body = '';
  const req = { method: 'GET' };
  const res = {
    setHeader: () => {},
    end: (str) => { body = str; }
  };
  Object.defineProperty(res, 'statusCode', {
    set: (code) => { statusCode = code; },
    get: () => statusCode
  });

  await handler(req, res);
  assert.equal(statusCode, 405);
  assert.match(body, /"error":"method"/);
});

test('api/chat returns 503 when no key is set or handles bad body', async () => {
  const origKey = process.env.OPENROUTER_API_KEY;
  delete process.env.OPENROUTER_API_KEY;

  let statusCode = 0;
  let body = '';
  const req = { method: 'POST', body: { messages: [{ role: 'user', content: 'hello' }] } };
  const res = {
    setHeader: () => {},
    end: (str) => { body = str; }
  };
  Object.defineProperty(res, 'statusCode', {
    set: (code) => { statusCode = code; },
    get: () => statusCode
  });

  await handler(req, res);
  assert.equal(statusCode, 503);
  assert.match(body, /"error":"no_key"/);

  if (origKey) process.env.OPENROUTER_API_KEY = origKey;
});
