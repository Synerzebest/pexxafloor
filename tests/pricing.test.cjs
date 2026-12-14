const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

// lib/pricing/vat.ts has no imports: transpile and evaluate it directly
const source = ts.transpileModule(fs.readFileSync('lib/pricing/vat.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const vat = {};
new Function('exports', source)(vat);

test('cents conversion is exact despite floating point', () => {
  assert.equal(vat.toCents(12.35), 1235);      // 12.35 * 100 = 1234.9999999999998
  assert.equal(vat.toCents(1.005), 101);
  assert.equal(vat.toCents(9.3415), 934);      // discounted PRO unit price
});

test('unit price incl. VAT is rounded once, half-cent up', () => {
  assert.equal(vat.unitInclVatCents(12.35), 1494);  // 1494.35
  assert.equal(vat.unitInclVatCents(12.5), 1513);   // 1512.5 exactly -> up
  assert.equal(vat.unitInclVatCents(10), 1210);
  assert.equal(vat.unitInclVatCents(9.3415), vat.unitInclVatCents(9.34)); // same as the price shown
});

test('a line is unit price x quantity, so lines always add up to the total charged', () => {
  const cart = [{ unit: 12.35, qty: 5 }, { unit: 0.99, qty: 13 }, { unit: 1249.17, qty: 1 }, { unit: 9.3415, qty: 3 }];
  const lines = cart.map((l) => vat.lineInclVatCents(l.unit, l.qty));
  // What Stripe charges: sum of unit_amount (incl. VAT) x quantity
  const charged = cart.reduce((sum, l) => sum + vat.unitInclVatCents(l.unit) * l.qty, 0);
  assert.equal(lines.reduce((a, b) => a + b, 0), charged);
  for (const amount of lines) assert.ok(Number.isInteger(amount));
});
