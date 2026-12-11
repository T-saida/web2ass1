'use strict';
// Pure function: no files, no request, no console.
// Variant 14: BMI and healthy weight range.

const round1 = (x) => Math.round(x * 10) / 10;

function categorize(bmi) {
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'normal';
  if (bmi < 30) return 'overweight';
  return 'obese';
}

function calculate({ weight, height, age }) {
  const m = height / 100;
  const bmi = weight / (m * m);
  if (age < 18) {
    // WHO adult categories and the adult weight range do not apply
    return {
      bmi: round1(bmi),
      category: null,
      healthyWeightKg: null,
      message: 'Adult BMI categories do not apply to people under 18.',
    };
  }
  return {
    bmi: round1(bmi),               // round only the displayed value
    category: categorize(bmi),      // categorize the unrounded value
    healthyWeightKg: {
      min: round1(18.5 * m * m),
      max: round1(24.9 * m * m),
    },
  };
}

module.exports = { calculate, categorize };