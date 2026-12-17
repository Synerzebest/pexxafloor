export const VAT_PERCENT = 21;
export const VAT_RATE = VAT_PERCENT / 100;

/**
 * Money is computed in whole cents, the way Stripe charges it, so every amount shown
 * (lines, cart, side cart) adds up exactly to what the customer pays.
 */
export function toCents(amount: number) {
  // toFixed first: 12.35 * 100 is 1234.9999999999998 in floating point
  return Math.round(Number((Number(amount) * 100).toFixed(6)));
}

/** Unit price incl. VAT, in cents: HTVA unit rounded to the cent, then VAT in integer maths. */
export function unitInclVatCents(amountExclVat: number) {
  return Math.round((toCents(amountExclVat) * (100 + VAT_PERCENT)) / 100);
}

/** A line is always "unit price × quantity", never the rounded VAT of a line total. */
export const lineExclVatCents = (unitExclVat: number, quantity = 1) => toCents(unitExclVat) * quantity;
export const lineInclVatCents = (unitExclVat: number, quantity = 1) => unitInclVatCents(unitExclVat) * quantity;

/** @deprecated rounding-unsafe; use the cents helpers above for anything shown or charged */
export const toInclVat = (amountExclVat: number) => unitInclVatCents(amountExclVat) / 100;

export function formatEuro(value: number, locale: string) {
  return new Intl.NumberFormat(`${locale}-BE`, { style: "currency", currency: "EUR" }).format(value);
}

export type PricedLine = { unit: number; quantity: number };

/** A bundle's total is the sum of its lines, never the VAT of its HTVA total (rounding differs). */
export const sumExclVatCents = (lines: PricedLine[]) =>
  lines.reduce((sum, line) => sum + lineExclVatCents(line.unit, line.quantity), 0);
export const sumInclVatCents = (lines: PricedLine[]) =>
  lines.reduce((sum, line) => sum + lineInclVatCents(line.unit, line.quantity), 0);
