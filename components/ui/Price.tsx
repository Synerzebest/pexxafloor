"use client";

import { usePriceDisplay } from "@/hooks/usePriceDisplay";

type Props = {
  /** Unit amount excluding VAT */
  exclVat: number;
  /** For a line: shown amount is unit price × quantity, rounded per unit like the checkout */
  quantity?: number;
  /** Unit amount incl. VAT in cents when it is not "HTVA × 1.21" (a pack: sum of its TVAC lines) */
  inclVatCents?: number;
  className?: string;
  labelClassName?: string;
  /** Prefix such as "+" for add-ons */
  prefix?: string;
};

/** Shows one amount, excluding VAT for PRO customers and including VAT otherwise, with its VAT label. */
export function Price({ exclVat, quantity = 1, inclVatCents, className = "", labelClassName = "text-xs font-normal text-gray-500", prefix }: Props) {
  const { format, label, ready } = usePriceDisplay();
  return (
    // Hidden until we know whether the visitor is PRO, so the amount never flips in front of them
    <span className={`tabular-nums transition-opacity ${ready ? "opacity-100" : "opacity-0"} ${className}`}>
      {prefix}
      {format(exclVat, quantity, inclVatCents)} <span className={labelClassName}>{label}</span>
    </span>
  );
}
