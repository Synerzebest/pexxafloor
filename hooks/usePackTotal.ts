import { useMemo } from "react";

export function usePackTotal({
  products,
  quantities,
  options,
  selectedOptions,
}: any) {
  return useMemo(() => {
    let total = 0;

    products.forEach((p: any) => {
      total += (quantities[p.id] || 0) * p.price;
    });

    Object.keys(selectedOptions).forEach(id => {
      if (selectedOptions[id]) {
        const opt = options.find((o: any) => o.id === id);
        if (opt) total += opt.price * Math.max(1, Number(quantities[id]) || 1);
      }
    });

    return total;
  }, [products, quantities, options, selectedOptions]);
}
