'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { calculate } = require('../lib/calculator');

// Typical inputs (calculated by hand)
test('typical: 70 kg, 175 cm -> BMI 22.9, normal', () => {
  const r = calculate({ weight: 70, height: 175 });
  assert.strictEqual(r.bmi, 22.9);
  assert.strictEqual(r.category, 'normal');
  assert.deepStrictEqual(r.healthyWeightKg, { min: 56.7, max: 76.3 });
});

test('typical: 90 kg, 170 cm -> BMI 31.1, obese', () => {
  const r = calculate({ weight: 90, height: 170 });
  assert.strictEqual(r.bmi, 31.1);
  assert.strictEqual(r.category, 'obese');
});

// Boundaries (height 200 cm -> 4 m2, so the BMI is exact)
test('boundary: BMI exactly 18.5 is normal', () => {
  assert.strictEqual(calculate({ weight: 74, height: 200 }).category, 'normal');
});

test('boundary: BMI exactly 25.0 is overweight', () => {
  assert.strictEqual(calculate({ weight: 100, height: 200 }).category, 'overweight');
});

test('boundary: BMI exactly 30.0 is obese', () => {
  assert.strictEqual(calculate({ weight: 120, height: 200 }).category, 'obese');
});

// One case per category
test('category: underweight', () => {
  assert.strictEqual(calculate({ weight: 50, height: 175 }).category, 'underweight');
});

test('category: overweight', () => {
  assert.strictEqual(calculate({ weight: 80, height: 175 }).category, 'overweight');
});
