"use client";

import { useCart } from "@/context/CartContext";
import { Navbar, Footer } from "@/components";
import { useLocale, useTranslations } from "next-intl";
import CartList from "@/components/cart/CartList";
import CheckoutSection from "@/components/cart/CheckoutSection";
import { useCartCheckout } from "@/hooks/useCartCheckout";
import { useCartPricing } from "@/hooks/useCartPricing";
import Link from "next/link";
import { ArrowRight, Calculator, ShoppingBag } from "lucide-react";

export default function CartPage() {
  const { items, hydrated, updateQuantity, removeFromCart } = useCart();
  const { user } = useCartCheckout();
  const { pricedItems, isPro } = useCartPricing(items, user);
  const t = useTranslations("Cart");
  const locale = useLocale();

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

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-[calc(var(--navbar-height,4.5rem)+3rem)] sm:px-6">
        <h1 className="mb-8 text-3xl font-bold">
          {t("myCart")}
        </h1>

        <CheckoutSection items={pricedItems} isPro={isPro}>
          <CartList
            items={pricedItems}
            isPro={isPro}
            updateQuantity={updateQuantity}
            removeFromCart={removeFromCart}
            t={t}
          />
        </CheckoutSection>
      </main>

      <Footer />
    </>
  );
}
