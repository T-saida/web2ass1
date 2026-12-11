'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { calculate } = require('../lib/calculator');

// Typical inputs (calculated by hand)
test('typical: 70 kg, 175 cm -> BMI 22.9, normal', () => {
  const r = calculate({ weight: 70, height: 175, age: 25 })

  assert.strictEqual(r.bmi, 22.9);
  assert.strictEqual(r.category, 'normal');
  assert.deepStrictEqual(r.healthyWeightKg, { min: 56.7, max: 76.3 });
});

test('typical: 90 kg, 170 cm -> BMI 31.1, obese', () => {
  const r = calculate({ weight: 90, height: 170, age: 25 });
  assert.strictEqual(r.bmi, 31.1);
  assert.strictEqual(r.category, 'obese');
});

// Boundaries (height 200 cm -> 4 m2, so the BMI is exact)
test('boundary: BMI exactly 18.5 is normal', () => {
  assert.strictEqual(calculate({ weight: 74, height: 200, age: 25 }).category, 'normal');
});

test('boundary: BMI exactly 25.0 is overweight', () => {
  assert.strictEqual(calculate({ weight: 100, height: 200, age: 25 }).category, 'overweight');
});

test('boundary: BMI exactly 30.0 is obese', () => {
  assert.strictEqual(calculate({ weight: 120, height: 200, age: 25 }).category, 'obese');
});

// One case per category
test('category: underweight', () => {
  assert.strictEqual(calculate({ weight: 50, height: 175, age: 25 }).category, 'underweight');
});

test('category: overweight', () => {
  assert.strictEqual(calculate({ weight: 80, height: 175, age: 25 }).category, 'overweight');
});

// Variant 14 rule: under 18 -> no adult category, a message instead
test('age 17: no category, no healthy range, message returned', () => {
  const r = calculate({ weight: 55, height: 170, age: 17 });
  assert.strictEqual(r.bmi, 19.0);
  assert.strictEqual(r.category, null);
  assert.strictEqual(r.healthyWeightKg, null);
  assert.match(r.message, /under 18/);
});

test('age 18 is the boundary: adult categories apply', () => {
  const r = calculate({ weight: 55, height: 170, age: 18 });
  assert.strictEqual(r.category, 'normal');
  assert.ok(r.healthyWeightKg);
});