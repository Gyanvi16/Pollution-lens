import test from 'node:test';
import assert from 'node:assert/strict';
import { category, buildPlan, monthlySaving, basicAnswer } from '../engine.js';

test('category boundaries on PM2.5', () => {
  assert.equal(category(30, null).id, 'good');
  assert.equal(category(31, null).id, 'satisfactory');
  assert.equal(category(250, null).id, 'verypoor');
  assert.equal(category(251, null).id, 'severe');
});
test('worst of PM2.5 and PM10 wins', () => assert.equal(category(20, 300).id, 'poor'));
test('no data gives null category and low confidence', () => {
  assert.equal(category(null, null), null);
  const p = buildPlan({}, null);
  assert.equal(p.confidence, 'low');
  assert.deepEqual(p.routine, []);
});
test('sensitive groups raise the risk level by one', () => {
  const a = buildPlan({ who: [] }, { pm25: 100, pm10: null });
  const b = buildPlan({ who: ['child'] }, { pm25: 100, pm10: null });
  assert.equal(b.level, a.level + 1);
});
test('risk level is capped at 5', () => assert.equal(buildPlan({ who: ['elder'] }, { pm25: 400, pm10: null }).level, 5));
test('clean air keeps a normal routine', () => assert.ok(buildPlan({}, { pm25: 10, pm10: 20 }).rules.includes('r-ok')));
test('poor air closes windows and suggests a DIY filter without a purifier', () => {
  const r = buildPlan({ purifier: false }, { pm25: 100, pm10: 150 }).rules;
  assert.ok(r.includes('i-close') && r.includes('i-diy'));
});
test('wood fuel triggers the cooking rule', () => assert.ok(buildPlan({ fuel: 'wood' }, { pm25: 100, pm10: null }).rules.includes('i-fuel')));
test('car commute gets a savings estimate range', () => {
  const p = buildPlan({ commute: 'car', km: 10 }, { pm25: 100, pm10: null });
  assert.ok(p.rules.includes('s-commute'));
});
test('commute saving is a non-negative range', () => {
  const s = monthlySaving('car', 'bus', 10);
  assert.ok(s.lo >= 0 && s.hi >= s.lo);
  assert.equal(monthlySaving('walk', 'bus', 10).hi, 0);
  assert.equal(monthlySaving('car', 'bus', 0), null);
});
test('basic answers work in both languages', () => {
  assert.match(basicAnswer('which mask?', 'en'), /N95/);
  assert.match(basicAnswer('मास्क', 'hi'), /मास्क/);
  assert.match(basicAnswer('what about kids?', 'en'), /children/i);
  assert.match(basicAnswer('how to dispose waste item?', 'en'), /never burn/i);
});
