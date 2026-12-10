'use strict';
// Pure function: no files, no request, no console.
// PLACEHOLDER: BMI calculator. Replace with the formula of your variant.

const round1 = (x) => Math.round(x * 10) / 10;

function categorize(bmi) {
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'normal';
  if (bmi < 30) return 'overweight';
  return 'obese';
}

function calculate({ weight, height }) {
  const m = height / 100;
  const bmi = weight / (m * m);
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
