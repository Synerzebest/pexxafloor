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

// lib/pricing/pack.ts imports ./vat: load both
function loadTs(file, modules = {}) {
  const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const exports = {};
  new Function('exports', 'require', out)(exports, (name) => modules[name]);
  return exports;
}

test('a pack total incl. VAT is the sum of its TVAC lines (agrafe pack, 55 m2)', () => {
  const pack = loadTs('lib/pricing/pack.ts', { './vat': vat });
  // Real lines of the "agrafe" pack for 55 m2 with default options (unit HTVA x quantity)
  const lines = [[82.4, 1], [58.41, 1], [26.24, 1], [19.9, 1], [5.4, 3], [1.2, 6], [130, 2], [150, 1], [5, 1], [15.25, 1], [50, 2]];
  const products = lines.map(([price], i) => ({ id: `p${i}`, price }));
  const quantities = Object.fromEntries(lines.map(([, qty], i) => [`p${i}`, qty]));

  assert.equal(vat.sumExclVatCents(pack.packLines(products, quantities)), 74060);       // 740,60 HTVA
  assert.equal(pack.packInclVatCents(products, quantities), 89610);                      // 896,10 TVAC = sum of lines
  assert.notEqual(pack.packInclVatCents(products, quantities), vat.unitInclVatCents(740.6)); // not 896,13
});
