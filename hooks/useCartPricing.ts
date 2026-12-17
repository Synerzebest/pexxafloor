import { useEffect, useState } from "react";

/**
 * Cart items priced by the server (PRO prices) for the logged-in user.
 * Until the server answers — or without a user — the cart items themselves are returned,
 * so the list always reflects the current cart (no stale snapshot from the first render).
 */
export function useCartPricing(items: any, user: any) {
  const [priced, setPriced] = useState<{ source: any; items: any[]; isPro: boolean } | null>(null);

  useEffect(() => {
    if (!user || !items?.length) return;

    let cancelled = false;
    fetch("/api/cart/pricing", {
      method: "POST",
      body: JSON.stringify({ items }),
    })
      .then((res) => {
        if (!res.ok) throw new Error(`pricing ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!cancelled && Array.isArray(data?.items)) {
          setPriced({ source: items, items: data.items, isPro: Boolean(data.isPro) });
        }
      })
      .catch((error) => console.error("Cart pricing failed:", error));

    return () => {
      cancelled = true;
    };
  }, [items, user]);

  const last = user ? priced : null;
  if (!last) return { pricedItems: items, isPro: false };
  if (last.source === items) return { pricedItems: last.items, isPro: last.isPro };

  // Cart changed (quantity, removal...) while the server recomputes: reuse the last server
  // prices of the lines still present, with the current quantity, to avoid a price flicker
  const keyOf = (i: any) => (i?.type === "pack" ? `pack:${i.id}` : `product:${i?.product_id}`);
  const lastByKey = new Map(last.items.map((i: any) => [keyOf(i), i]));
  return {
    pricedItems: (items || []).map((item: any) => {
      const match: any = lastByKey.get(keyOf(item));
      return match ? { ...match, quantity: item.quantity } : item;
    }),
    isPro: last.isPro,
  };
}
