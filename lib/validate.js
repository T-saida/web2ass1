'use strict';
// Limits must be the same as in public/index.html (min / max).

const FIELDS = {
  weight: { label: 'Weight', min: 20, max: 300, unit: 'kg' },
  height: { label: 'Height', min: 50, max: 250, unit: 'cm' },
  age: { label: 'Age', min: 1, max: 120, unit: 'years', integer: true },
};

function validate(raw) {
  const values = {};
  const errors = {};
  for (const [name, rule] of Object.entries(FIELDS)) {
    const text = raw[name] === undefined ? '' : String(raw[name]).trim();
    if (text === '') {
      errors[name] = `${rule.label} is required`;
      continue;
    }
    const num = Number(text); // convert only after the empty check: Number("") is 0
    const bad =
      !Number.isFinite(num) ||
      (rule.integer && !Number.isInteger(num)) ||
      num < rule.min ||
      num > rule.max;
    if (bad) {
      errors[name] = `${rule.label} must be between ${rule.min} and ${rule.max} ${rule.unit}`;
      continue;
    }
    values[name] = num;
  }
  return { ok: Object.keys(errors).length === 0, values, errors };
}

module.exports = { validate, FIELDS };
