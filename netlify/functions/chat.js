/**
 * @fileoverview Netlify Functions adapter for PollutionLens /api/chat endpoint.
 * Supports both Netlify Functions v1 (AWS Lambda format) and v2 (Web Standard Request / Response).
 */

import apiHandler from '../../api/chat.js';

/**
 * Netlify Functions v1 handler (AWS Lambda event format).
 * @param {object} event - Netlify event object.
 * @param {object} context - Lambda context.
 * @returns {Promise<{ statusCode: number, headers: Record<string, string>, body: string }>}
 */
export async function handler(event, context) {
  if (event.httpMethod && event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ error: 'method' })
    };
  }

  let body = {};
  try {
    body = event.body ? JSON.parse(event.body) : {};
  } catch {
    body = null;
  }

  let statusCode = 200;
  const headers = {};
  let responseData = '';

  const mockRes = {
    setHeader(k, v) { headers[k] = v; },
    end(str) { responseData = str; },
    set statusCode(c) { statusCode = c; },
    get statusCode() { return statusCode; }
  };

  const mockReq = {
    method: event.httpMethod || 'POST',
    body: body,
    headers: event.headers || {},
    socket: { remoteAddress: event.headers?.['client-ip'] || event.headers?.['x-forwarded-for'] || 'x' }
  };

  await apiHandler(mockReq, mockRes);

  return {
    statusCode,
    headers: { 'content-type': 'application/json', ...headers },
    body: responseData
  };
}

/**
 * Netlify Functions v2 handler (Web Standard Request / Response format).
 * @param {Request} req - Web standard Request object.
 * @param {object} context - Netlify v2 context.
 * @returns {Promise<Response>}
 */
export default async function (req, context) {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'method' }), {
      status: 405,
      headers: { 'content-type': 'application/json' }
    });
  }

  let body = {};
  try {
    body = await req.json();
  } catch {
    body = null;
  }

  let statusCode = 200;
  const headers = {};
  let responseData = '';

  const mockRes = {
    setHeader(k, v) { headers[k] = v; },
    end(str) { responseData = str; },
    set statusCode(c) { statusCode = c; },
    get statusCode() { return statusCode; }
  };

  const mockReq = {
    method: req.method,
    body: body,
    headers: Object.fromEntries(req.headers.entries()),
    socket: { remoteAddress: req.headers.get('x-forwarded-for') || 'x' }
  };

  await apiHandler(mockReq, mockRes);

  return new Response(responseData, {
    status: statusCode,
    headers: { 'content-type': 'application/json', ...headers }
  });
}
