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
  // unitInclVatCents: for a bundle (pack) whose TVAC is the sum of its own lines
  const amount = (unitExclVat: number, quantity = 1, unitInclVatCents?: number) =>
    (showExclVat
      ? lineExclVatCents(unitExclVat, quantity)
      : unitInclVatCents != null
        ? unitInclVatCents * quantity
        : lineInclVatCents(unitExclVat, quantity)) / 100;

  return {
    showExclVat,
    ready,
    amount,
    format: (unitExclVat: number, quantity = 1, unitInclVatCents?: number) =>
      formatEuro(amount(unitExclVat, quantity, unitInclVatCents), locale),
    formatRaw: (value: number) => formatEuro(value, locale),
    label: showExclVat ? t("priceExclVat") : t("priceInclVat"),
    labelExclVat: t("priceExclVat"),
    labelInclVat: t("priceInclVat"),
  };
}
