import test from 'node:test';
import assert from 'node:assert/strict';
import { searchAndFetchAir } from '../engine.js';

test('city search validates empty or whitespace query', async () => {
  await assert.rejects(async () => searchAndFetchAir(''), { message: /Please enter a city name/i });
  await assert.rejects(async () => searchAndFetchAir('   '), { message: /Please enter a city name/i });
  await assert.rejects(async () => searchAndFetchAir(null), { message: /Please enter a city name/i });
});

test('city search success: resolves place, coords, and air data', async () => {
  const mockFetch = async (url) => {
    if (url.includes('geocoding-api.open-meteo.com')) {
      return {
        ok: true,
        json: async () => ({
          results: [{ name: 'Patna', country: 'India', latitude: 25.594, longitude: 85.135 }]
        })
      };
    }
    if (url.includes('air-quality-api.open-meteo.com')) {
      return {
        ok: true,
        json: async () => ({
          current: { pm2_5: 180.4, pm10: 210.1 }
        })
      };
    }
    throw new Error('Unknown URL: ' + url);
  };

  const res = await searchAndFetchAir('Patna', { fetchFn: mockFetch });
  assert.equal(res.place, 'Patna, India');
  assert.equal(res.coords.lat, 25.594);
  assert.equal(res.coords.lon, 85.135);
  assert.equal(res.air.pm25, 180);
  assert.equal(res.air.pm10, 210);
});

test('city search failure: throws friendly error when city is not found', async () => {
  const mockFetch = async () => ({
    ok: true,
    json: async () => ({ results: [] })
  });

  await assert.rejects(
    async () => {
      await searchAndFetchAir('NonExistentCityXYZ123', { fetchFn: mockFetch });
    },
    { message: /City not found/i }
  );
});

test('city search failure: handles network / connection failure with friendly message', async () => {
  const mockFetch = async () => {
    throw new Error('Failed to fetch (CORS/Network error)');
  };

  await assert.rejects(
    async () => {
      await searchAndFetchAir('Delhi', { fetchFn: mockFetch });
    },
    { message: /Connection failed/i }
  );
});

test('city search failure: handles timeout properly', async () => {
  const mockFetch = async (url, opts) => {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => resolve({ ok: true, json: async () => ({ results: [] }) }), 500);
      opts?.signal?.addEventListener('abort', () => {
        clearTimeout(timer);
        const err = new Error('The operation was aborted');
        err.name = 'AbortError';
        reject(err);
      });
    });
  };

  await assert.rejects(
    async () => {
      await searchAndFetchAir('Delhi', { fetchFn: mockFetch, timeoutMs: 50 });
    },
    { message: /timed out/i }
  );
});

test('city search failure: handles missing air particles gracefully', async () => {
  const mockFetch = async (url) => {
    if (url.includes('geocoding-api.open-meteo.com')) {
      return { ok: true, json: async () => ({ results: [{ name: 'Remote Island', country: 'Test', latitude: 0, longitude: 0 }] }) };
    }
    return { ok: true, json: async () => ({ current: { pm2_5: null, pm10: null } }) };
  };

  await assert.rejects(
    async () => searchAndFetchAir('Remote Island', { fetchFn: mockFetch }),
    { message: /No particle data available/i }
  );
});

test('real Open-Meteo live search for Patna, Delhi, and Mumbai', async () => {
  for (const city of ['Patna', 'Delhi', 'Mumbai']) {
    const res = await searchAndFetchAir(city);
    assert.ok(res.place.toLowerCase().includes(city.toLowerCase()), `Place name contains ${city}`);
    assert.ok(typeof res.coords.lat === 'number', 'Latitude is a number');
    assert.ok(typeof res.coords.lon === 'number', 'Longitude is a number');
    assert.ok(res.air.pm25 !== null || res.air.pm10 !== null, `Particle data returned for ${city}`);
  }
});
