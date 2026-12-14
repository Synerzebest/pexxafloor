"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePriceDisplayContext } from "@/context/PriceDisplayContext";
import { formatEuro, lineExclVatCents, lineInclVatCents } from "@/lib/pricing/vat";

/**
 * Display rule: logged-in PRO → amounts excluding VAT only; everyone else → amounts including VAT only.
 * Every amount passed in is excluding VAT (the catalog's reference price).
 */
export function usePriceDisplay() {
  const { showExclVat, ready } = usePriceDisplayContext();
  const locale = useLocale();
  const t = useTranslations("Common");

  // Unit price × quantity in cents, exactly as the checkout charges it
  const amount = (unitExclVat: number, quantity = 1) =>
    (showExclVat ? lineExclVatCents(unitExclVat, quantity) : lineInclVatCents(unitExclVat, quantity)) / 100;

  return {
    showExclVat,
    ready,
    amount,
    format: (unitExclVat: number, quantity = 1) => formatEuro(amount(unitExclVat, quantity), locale),
    formatRaw: (value: number) => formatEuro(value, locale),
    label: showExclVat ? t("priceExclVat") : t("priceInclVat"),
    labelExclVat: t("priceExclVat"),
    labelInclVat: t("priceInclVat"),
  };
}
