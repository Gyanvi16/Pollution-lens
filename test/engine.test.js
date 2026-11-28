import test from 'node:test';
import assert from 'node:assert/strict';
import { category, buildPlan, monthlySaving, basicAnswer, scanTips, CATS, FACTORS } from '../engine.js';

test('category boundaries on PM2.5 and PM10', () => {
  // PM2.5 boundaries
  assert.equal(category(30, null).id, 'good');
  assert.equal(category(31, null).id, 'satisfactory');
  assert.equal(category(60, null).id, 'satisfactory');
  assert.equal(category(61, null).id, 'moderate');
  assert.equal(category(90, null).id, 'moderate');
  assert.equal(category(91, null).id, 'poor');
  assert.equal(category(120, null).id, 'poor');
  assert.equal(category(121, null).id, 'verypoor');
  assert.equal(category(250, null).id, 'verypoor');
  assert.equal(category(251, null).id, 'severe');

  // PM10 boundaries
  assert.equal(category(null, 50).id, 'good');
  assert.equal(category(null, 51).id, 'satisfactory');
  assert.equal(category(null, 100).id, 'satisfactory');
  assert.equal(category(null, 101).id, 'moderate');
  assert.equal(category(null, 250).id, 'moderate');
  assert.equal(category(null, 251).id, 'poor');
  assert.equal(category(null, 350).id, 'poor');
  assert.equal(category(null, 351).id, 'verypoor');
  assert.equal(category(null, 430).id, 'verypoor');
  assert.equal(category(null, 431).id, 'severe');
});

test('worst of PM2.5 and PM10 wins', () => {
  assert.equal(category(20, 300).id, 'poor');
  assert.equal(category(150, 40).id, 'verypoor');
  assert.equal(category(300, 50).id, 'severe');
});

test('no data gives null category and low confidence', () => {
  assert.equal(category(null, null), null);
  assert.equal(category(undefined, undefined), null);
  assert.equal(category(NaN, NaN), null);
  const p = buildPlan({}, null);
  assert.equal(p.confidence, 'low');
  assert.deepEqual(p.routine, []);
});

test('partial data gives medium confidence', () => {
  const p1 = buildPlan({}, { pm25: 45, pm10: null });
  assert.equal(p1.confidence, 'medium');
  const p2 = buildPlan({}, { pm25: null, pm10: 80 });
  assert.equal(p2.confidence, 'medium');
  const p3 = buildPlan({}, { pm25: 45, pm10: 80 });
  assert.equal(p3.confidence, 'high');
});

test('sensitive groups raise the risk level by one for each type', () => {
  const base = buildPlan({ who: [] }, { pm25: 100, pm10: null });
  const child = buildPlan({ who: ['child'] }, { pm25: 100, pm10: null });
  const elder = buildPlan({ who: ['elder'] }, { pm25: 100, pm10: null });
  const asthma = buildPlan({ who: ['asthma'] }, { pm25: 100, pm10: null });

  assert.equal(child.level, base.level + 1);
  assert.equal(elder.level, base.level + 1);
  assert.equal(asthma.level, base.level + 1);
  assert.ok(child.rules.includes('sensitive'));
});

test('risk level is capped at 5', () => {
  assert.equal(buildPlan({ who: ['elder'] }, { pm25: 400, pm10: null }).level, 5);
});

test('clean air keeps a normal routine and ventilation', () => {
  const p = buildPlan({}, { pm25: 10, pm10: 20 });
  assert.ok(p.rules.includes('r-ok'));
  assert.ok(p.rules.includes('i-vent'));
});

test('poor air closes windows and suggests a DIY filter without a purifier', () => {
  const r = buildPlan({ purifier: false }, { pm25: 100, pm10: 150 }).rules;
  assert.ok(r.includes('i-close') && r.includes('i-diy'));
});

test('wood fuel triggers the cooking rule', () => {
  assert.ok(buildPlan({ fuel: 'wood' }, { pm25: 100, pm10: null }).rules.includes('i-fuel'));
});

test('car and bike commute gets a savings estimate range', () => {
  const pCar = buildPlan({ commute: 'car', km: 10 }, { pm25: 100, pm10: null });
  assert.ok(pCar.rules.includes('s-commute'));

  const pBike = buildPlan({ commute: 'bike', km: 10 }, { pm25: 100, pm10: null });
  assert.ok(pBike.rules.includes('s-commute'));
});

test('commute saving is a non-negative range', () => {
  const s = monthlySaving('car', 'bus', 10);
  assert.ok(s.lo >= 0 && s.hi >= s.lo);
  assert.equal(monthlySaving('walk', 'bus', 10).hi, 0);
  assert.equal(monthlySaving('car', 'bus', 0), null);
  assert.equal(monthlySaving('car', 'invalid_mode', 10), null);
});

test('basic answers work in both languages for all domains', () => {
  assert.match(basicAnswer('which mask should i buy?', 'en'), /N95/);
  assert.match(basicAnswer('मास्क कौन सा पहनें', 'hi'), /मास्क/);
  assert.match(basicAnswer('what about kids and babies?', 'en'), /children/i);
  assert.match(basicAnswer('how to safely dispose of waste items?', 'en'), /never burn/i);
  assert.match(basicAnswer('should i keep windows open?', 'en'), /closed/i);
  assert.match(basicAnswer('cooking with wood or gas', 'en'), /exhaust/i);
  assert.match(basicAnswer('exercise and morning run', 'en'), /indoor/i);
  assert.match(basicAnswer('air purifier recommendations', 'en'), /purifier/i);
  assert.match(basicAnswer('unknown query xyz', 'en'), /basic mode/i);
  assert.match(basicAnswer('अज्ञात सवाल', 'hi'), /बेसिक मोड/);
});

test('buildPlan generates appropriate rules for purifier and mask ownership', () => {
  const p1 = buildPlan({ purifier: true, mask: true }, { pm25: 120, pm10: 150 });
  assert.ok(p1.rules.includes('i-purifier'));
  assert.ok(p1.rules.includes('r-mask'));

  const p2 = buildPlan({ commute: 'walk', km: 2 }, { pm25: 40, pm10: 50 });
  assert.ok(p2.rules.includes('s-keep'));
});

test('scan tips exist for all 6 core categories', () => {
  ['smoke', 'haze', 'dust', 'burning', 'traffic', 'construction'].forEach((k) => {
    assert.ok(scanTips[k]?.label, `Label exists for ${k}`);
    assert.ok(scanTips[k]?.tip, `Tip exists for ${k}`);
  });
});

test('immutability of exported constants CATS and FACTORS', () => {
  assert.ok(Object.isFrozen(CATS));
  assert.ok(Object.isFrozen(FACTORS));
});
