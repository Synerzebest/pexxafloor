import { sumInclVatCents, type PricedLine } from "./vat";

type PackProductLike = {
  id: string;
  price?: number | null;
  unit_price?: number | null;
  total_price?: number | null;
};

/**
 * Lines of a pack as shown to the customer: each product's unit price × its quantity.
 * Works for configurator results (price) and cart/order items (unit_price).
 */
export function packLines(products: PackProductLike[], quantities: Record<string, number> = {}): PricedLine[] {
  return products.map((product) => {
    const unit = Number(product.unit_price ?? product.price ?? 0);
    const fromTotal = unit > 0 && product.total_price != null ? Math.round(Number(product.total_price) / unit) : undefined;
    const quantity = Number(quantities[product.id] ?? fromTotal ?? 1);
    return { unit, quantity: Number.isFinite(quantity) ? quantity : 1 };
  });
}

/** One pack incl. VAT, in cents: the exact sum of its TVAC lines (what the customer can add up). */
export function packInclVatCents(products: PackProductLike[], quantities: Record<string, number> = {}) {
  return sumInclVatCents(packLines(products, quantities));
}
