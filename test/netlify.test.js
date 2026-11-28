import test from 'node:test';
import assert from 'node:assert/strict';
import netlifyV2, { handler as netlifyV1 } from '../netlify/functions/chat.js';

test('netlify v1 handler rejects non-POST with 405', async () => {
  const res = await netlifyV1({ httpMethod: 'GET' }, {});
  assert.equal(res.statusCode, 405);
  assert.match(res.body, /"error":"method"/);
});

test('netlify v1 handler returns 503 when no api key is configured', async () => {
  const origKey = process.env.OPENROUTER_API_KEY;
  delete process.env.OPENROUTER_API_KEY;

  const res = await netlifyV1({
    httpMethod: 'POST',
    body: JSON.stringify({ messages: [{ role: 'user', content: 'test' }] })
  }, {});
  assert.equal(res.statusCode, 503);
  assert.match(res.body, /"error":"no_key"/);

  if (origKey) process.env.OPENROUTER_API_KEY = origKey;
});

test('netlify v2 handler rejects non-POST with 405 Response', async () => {
  const mockReq = { method: 'GET' };
  const res = await netlifyV2(mockReq, {});
  assert.equal(res.status, 405);
  const data = await res.json();
  assert.equal(data.error, 'method');
});
