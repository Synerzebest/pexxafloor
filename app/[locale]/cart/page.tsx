"use client";

import { useCart } from "@/context/CartContext";
import { Navbar, Footer } from "@/components";
import { useLocale, useTranslations } from "next-intl";
import CartList from "@/components/cart/CartList";
import CheckoutSection from "@/components/cart/CheckoutSection";
import { useCartCheckout } from "@/hooks/useCartCheckout";
import { useCartPricing } from "@/hooks/useCartPricing";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Calculator, Check, CreditCard, MapPin, ShoppingBag } from "lucide-react";
import { toast } from "sonner";

export default function CartPage() {
  const { items, hydrated, updateQuantity, removeFromCart, restoreItem } = useCart();
  const { user } = useCartCheckout();
  const { pricedItems, isPro } = useCartPricing(items, user);
  const t = useTranslations("Cart");
  const locale = useLocale();

  // Removing a line can be undone for a few seconds
  const removeWithUndo = (key: string) => {
    const index = items.findIndex((item) => (item.type === "product" ? item.product_id : item.id) === key);
    if (index < 0) return;
    const removed = items[index];
    removeFromCart(key);
    toast(t("removed"), {
      duration: 5000,
      action: { label: t("undo"), onClick: () => restoreItem(removed, index) },
    });
  };

  // Cart not read from localStorage yet: skeleton rather than the "empty cart" message
  if (!hydrated) {
    return (
      <>
        <Navbar />
        <main className="mx-auto max-w-6xl px-4 pb-24 pt-[calc(var(--navbar-height,4.5rem)+3rem)] sm:px-6" aria-busy="true">
          <div className="mb-8 h-9 w-48 animate-pulse rounded-lg bg-gray-100" />
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8 xl:gap-10">
            <div className="space-y-5">
              {[0, 1].map((i) => (
                <div key={i} className="h-36 animate-pulse rounded-2xl bg-gray-100" />
              ))}
            </div>
            <div className="mt-8 h-64 animate-pulse rounded-2xl bg-gray-100 lg:mt-0" />
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (!items.length) {
    return (
      <>
        <Navbar />
        <main className="mx-auto flex min-h-[75vh] max-w-5xl items-center justify-center px-4 pb-20 pt-32 sm:pt-40">
          <section className="relative w-full overflow-hidden rounded-3xl border border-gray-200 bg-white px-6 py-14 text-center shadow-sm sm:px-12 sm:py-20">
            <div className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-orange-100/60 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-28 -right-16 h-64 w-64 rounded-full bg-amber-100/50 blur-3xl" />

            <div className="relative mx-auto flex max-w-xl flex-col items-center">
              <div className="relative grid h-24 w-24 place-items-center rounded-3xl border border-orange-100 bg-gradient-to-br from-orange-50 to-amber-50 text-orange-600 shadow-sm">
                <ShoppingBag className="h-11 w-11" strokeWidth={1.7} aria-hidden="true" />
                <span className="absolute -right-1 -top-1 grid h-7 w-7 place-items-center rounded-full bg-white text-sm font-bold text-orange-500 shadow ring-1 ring-orange-100">
                  0
                </span>
              </div>

              <p className="mt-7 text-xs font-semibold uppercase tracking-[0.2em] text-orange-600">
                PexxaFloor
              </p>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                {t("empty.title")}
              </h1>
              <p className="mt-4 max-w-md text-base leading-7 text-gray-500">
                {t("empty.description")}
              </p>

              <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
                <Link
                  href={`/${locale}/categories`}
                  className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700 hover:shadow-md"
                >
                  {t("empty.browse")}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
                <Link
                  href={`/${locale}/quote`}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-6 py-3 text-sm font-semibold text-gray-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                >
                  <Calculator className="h-4 w-4" aria-hidden="true" />
                  {t("empty.calculate")}
                </Link>
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-[calc(var(--navbar-height,4.5rem)+2.5rem)] sm:px-6">
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Link
              href={`/${locale}/categories`}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 transition hover:text-orange-700"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {t("continueShopping")}
            </Link>
            <h1 className="mt-2 flex items-baseline gap-3 text-3xl font-bold tracking-tight text-gray-950 sm:text-4xl">
              {t("myCart")}
              <span className="text-base font-medium text-gray-400">{t("articleCount", { count: items.length })}</span>
            </h1>
          </div>

          {/* Checkout progress: cart → delivery → payment (Stripe) */}
          <ol className="flex items-center gap-2 text-xs font-semibold sm:gap-3" aria-label={t("steps.label")}>
            {[
              { key: "cart", icon: ShoppingBag },
              { key: "delivery", icon: MapPin },
              { key: "payment", icon: CreditCard },
            ].map(({ key, icon: Icon }, index) => (
              <li key={key} className="flex items-center gap-2 sm:gap-3">
                {index > 0 && <span aria-hidden className="h-px w-5 bg-gray-200 sm:w-8" />}
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 ${
                    index === 0
                      ? "bg-orange-600 text-white shadow-sm shadow-orange-600/20"
                      : "bg-white text-gray-500 ring-1 ring-inset ring-gray-200"
                  }`}
                  aria-current={index === 0 ? "step" : undefined}
                >
                  {index === 0 ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
                  {t(`steps.${key}`)}
                </span>
              </li>
            ))}
          </ol>
        </div>

        <CheckoutSection items={pricedItems} isPro={isPro}>
          <section className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
            <CartList items={pricedItems} updateQuantity={updateQuantity} onRemove={removeWithUndo} />
          </section>
        </CheckoutSection>
      </main>

      <Footer />
    </>
  );
}
