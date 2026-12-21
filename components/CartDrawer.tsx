"use client";

import { useEffect } from "react";
import { packInclVatCents } from "@/lib/pricing/pack";
import { useStoreData } from "@/context/StoreDataProvider";
import { formatEuro, lineExclVatCents, lineInclVatCents } from "@/lib/pricing/vat";
import { Price } from "@/components/ui/Price";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Calculator, Lock, Minus, Pencil, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import Image from "next/image";
import { PackContentsPreview } from "./cart/PackContentsPreview";

function QuantityStepper({
  quantity,
  onChange,
  labels,
}: {
  quantity: number;
  onChange: (next: number) => void;
  labels: { decrease: string; increase: string };
}) {
  const button =
    "grid h-8 w-8 place-items-center rounded-full text-gray-600 transition hover:bg-white hover:text-orange-600 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:shadow-none";
  return (
    <div className="inline-flex items-center rounded-full bg-gray-100 p-0.5">
      <button
        type="button"
        onClick={() => onChange(Math.max(1, quantity - 1))}
        disabled={quantity <= 1}
        aria-label={labels.decrease}
        className={button}
      >
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <span className="w-8 text-center text-sm font-semibold tabular-nums text-gray-900">{quantity}</span>
      <button type="button" onClick={() => onChange(quantity + 1)} aria-label={labels.increase} className={button}>
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

export default function CartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeFromCart } = useCart();
  const locale = useLocale();
  const t = useTranslations("CartDrawer");
  const tEmpty = useTranslations("Cart.empty");
  const tc = useTranslations("Common");
  const { getPackName, getPackImage } = useStoreData();
  const stepperLabels = { decrease: t("decrease"), increase: t("increase") };

  // Escape closes the drawer; the page behind does not scroll while it is open
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCart();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, closeCart]);

  // Totals are the exact sum of the lines, in cents, as charged at checkout
  const lineUnits = items.map((i) => ({
    unit: i.type === "product" ? i.product?.price ?? 0 : i.type === "pack" ? i.total : 0,
    // A pack's TVAC is the sum of its own TVAC lines
    unitInclVatCents: i.type === "pack" ? packInclVatCents(i.products, i.quantities) : undefined,
    quantity: i.quantity,
  }));
  const totalHTVA = lineUnits.reduce((sum, l) => sum + lineExclVatCents(l.unit, l.quantity), 0) / 100;
  // "Mon panier" is the one place (with payment) where both totals are shown
  const totalTVAC =
    lineUnits.reduce(
      (sum, l) => sum + (l.unitInclVatCents != null ? l.unitInclVatCents * l.quantity : lineInclVatCents(l.unit, l.quantity)),
      0
    ) / 100;

  const removeButton =
    "grid h-8 w-8 shrink-0 place-items-center rounded-full text-gray-400 transition hover:bg-red-50 hover:text-red-600";

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            className="fixed inset-0 z-40 bg-gray-950/40 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
          />

          {/* Drawer */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-drawer-title"
            className="fixed right-0 top-0 z-50 flex h-full w-full flex-col bg-white shadow-2xl sm:w-[420px] sm:rounded-l-3xl"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 260, damping: 30 }}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div className="flex items-center gap-3">
                <h2 id="cart-drawer-title" className="text-lg font-bold text-gray-900">
                  {t("myCart")}
                </h2>
                {items.length > 0 && (
                  <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-700 ring-1 ring-orange-100">
                    {t("itemCount", { count: items.length })}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={closeCart}
                aria-label={t("close")}
                className="grid h-9 w-9 place-items-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center px-4 text-center">
                  <span className="grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-orange-50 to-amber-50 text-orange-500 ring-1 ring-orange-100">
                    <ShoppingBag className="h-9 w-9" strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <p className="mt-6 text-lg font-bold text-gray-900">{tEmpty("title")}</p>
                  <p className="mt-2 text-sm leading-6 text-gray-500">{tEmpty("description")}</p>
                  <div className="mt-6 flex w-full flex-col gap-2">
                    <Link
                      href={`/${locale}/quote`}
                      onClick={closeCart}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700"
                    >
                      <Calculator className="h-4 w-4" aria-hidden="true" />
                      {tEmpty("calculate")}
                    </Link>
                    <Link
                      href={`/${locale}/categories`}
                      onClick={closeCart}
                      className="inline-flex items-center justify-center rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                    >
                      {tEmpty("browse")}
                    </Link>
                  </div>
                </div>
              ) : (
                <ul className="divide-y divide-gray-100">
                  <AnimatePresence initial={false}>
                    {items.map((item) => {
                      // === PRODUIT ===
                      if (item.type === "product") {
                        const priceHTVA = item.product?.price ?? 0;

                        return (
                          <motion.li
                            key={`product-${item.product_id}`}
                            layout
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0, x: 40 }}
                            transition={{ duration: 0.2 }}
                            className="flex gap-4 py-4 first:pt-1"
                          >
                            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-gray-50 ring-1 ring-gray-100">
                              <Image
                                src={item.product?.image || "/images/box.png"}
                                alt={item.product?.name || t("product")}
                                fill
                                sizes="240px"
                                className="object-contain p-1.5"
                              />
                            </div>

                            <div className="flex min-w-0 flex-1 flex-col">
                              <div className="flex items-start justify-between gap-2">
                                <p className="line-clamp-2 text-sm font-semibold leading-snug text-gray-900">
                                  {item.product?.name ?? t("product")}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => removeFromCart(item.product_id)}
                                  aria-label={t("remove")}
                                  title={t("remove")}
                                  className={`-mr-1.5 -mt-1 ${removeButton}`}
                                >
                                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </div>
                              <p className="mt-0.5 text-xs text-gray-500">
                                {t("unitPrice")} :{" "}
                                <Price exclVat={priceHTVA} className="font-medium text-gray-600" labelClassName="font-normal text-gray-400" />
                              </p>

                              <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                                <QuantityStepper
                                  quantity={item.quantity}
                                  onChange={(next) => updateQuantity(item.product_id, next)}
                                  labels={stepperLabels}
                                />
                                <Price
                                  exclVat={priceHTVA}
                                  quantity={item.quantity}
                                  className="text-right text-base font-bold text-gray-900"
                                  labelClassName="block text-[11px] font-normal text-gray-400"
                                />
                              </div>
                            </div>
                          </motion.li>
                        );
                      }

                      // === PACK ===
                      if (item.type === "pack") {
                        const editPackHref = `/${locale}/packs/${item.slug}?packId=${item.id}`;
                        const packImage = getPackImage(item.slug);

                        return (
                          <motion.li
                            key={`pack-${item.id}`}
                            layout
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0, x: 40 }}
                            transition={{ duration: 0.2 }}
                            className="py-4 first:pt-1"
                          >
                            <div className="flex gap-4">
                              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-gray-100 ring-1 ring-gray-100">
                                {packImage && (
                                  <Image
                                    src={packImage}
                                    alt={getPackName(item.slug, locale)}
                                    fill
                                    sizes="240px"
                                    className="object-cover"
                                  />
                                )}
                              </div>

                              <div className="flex min-w-0 flex-1 flex-col">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-sm font-semibold leading-snug text-gray-900">
                                    {getPackName(item.slug, locale)}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => removeFromCart(item.id)}
                                    aria-label={t("remove")}
                                    title={t("remove")}
                                    className={`-mr-1.5 -mt-1 ${removeButton}`}
                                  >
                                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                </div>
                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                  <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-orange-700">
                                    {item.surface} m²
                                  </span>
                                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">
                                    {t("pipe")} {item.tuyauType}
                                  </span>
                                </div>

                                <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                                  <QuantityStepper
                                    quantity={item.quantity}
                                    onChange={(next) => updateQuantity(item.id, next)}
                                    labels={stepperLabels}
                                  />
                                  <Price
                                    exclVat={item.total}
                                    quantity={item.quantity}
                                    inclVatCents={packInclVatCents(item.products, item.quantities)}
                                    className="text-right text-base font-bold text-gray-900"
                                    labelClassName="block text-[11px] font-normal text-gray-400"
                                  />
                                </div>
                              </div>
                            </div>

                            <div className="mt-3">
                              <PackContentsPreview pack={item} />
                            </div>
                            <Link
                              href={editPackHref}
                              onClick={closeCart}
                              className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700 transition hover:text-orange-800"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              {t("editPack")}
                            </Link>
                          </motion.li>
                        );
                      }

                      return null;
                    })}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="border-t border-gray-100 bg-gray-50/80 px-5 pb-5 pt-4">
                <dl className="space-y-1.5">
                  <div className="flex justify-between text-sm text-gray-500">
                    <dt>{tc("totalExclVat")}</dt>
                    <dd className="tabular-nums">{formatEuro(totalHTVA, locale)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <dt className="text-base font-semibold text-gray-900">{tc("totalInclVat")}</dt>
                    <dd className="text-2xl font-bold tracking-tight text-orange-600 tabular-nums">
                      {formatEuro(totalTVAC, locale)}
                    </dd>
                  </div>
                </dl>

                <Link
                  href={`/${locale}/cart`}
                  onClick={closeCart}
                  className="group mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-green-600 to-green-700 text-sm font-semibold text-white shadow-lg shadow-green-700/25 transition hover:from-green-700 hover:to-green-800 hover:shadow-xl hover:shadow-green-700/30"
                >
                  {t("checkCart")}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={closeCart}
                  className="mt-2 w-full rounded-xl py-2 text-sm font-medium text-gray-600 transition hover:text-gray-900"
                >
                  {t("continue")}
                </button>
                <p className="mt-1 flex items-center justify-center gap-1.5 text-xs text-gray-400">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("secure")}
                </p>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
