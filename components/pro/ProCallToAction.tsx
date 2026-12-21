"use client";

import Link from "next/link";
import { ArrowRight, BadgeCheck, Boxes, Calculator } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { usePriceDisplayContext } from "@/context/PriceDisplayContext";

/**
 * Calls to action of the /pro page. Visitors and non-PRO customers get the signup buttons;
 * logged-in PRO customers get "you are already PRO" with shortcuts instead.
 * Kept invisible (but laid out) until the status is known, so neither version flashes.
 */
export default function ProCallToAction({ variant }: { variant: "hero" | "final" }) {
  const locale = useLocale();
  const t = useTranslations("ProLanding");
  const { showExclVat: isPro, ready } = usePriceDisplayContext();
  const hidden = ready ? "opacity-100" : "opacity-0";

  if (variant === "hero") {
    if (ready && isPro) {
      return (
        <div className="mt-10 transition-opacity duration-300">
          <p className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1.5 text-sm font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
            <BadgeCheck className="h-4 w-4" aria-hidden="true" />
            {t("alreadyPro.badge")}
          </p>
          <p className="mt-4 text-slate-300">{t("alreadyPro.text")}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href={`/${locale}/quote`}
              className="group inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-orange-500 to-orange-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-orange-600/30 transition hover:-translate-y-0.5 hover:shadow-xl"
            >
              <Calculator className="h-5 w-5" aria-hidden="true" />
              {t("alreadyPro.configure")}
            </Link>
            <Link
              href={`/${locale}/categories`}
              className="inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 font-semibold text-white ring-1 ring-inset ring-white/25 transition hover:bg-white/10"
            >
              <Boxes className="h-5 w-5" aria-hidden="true" />
              {t("alreadyPro.catalog")}
            </Link>
          </div>
        </div>
      );
    }

    return (
      <div className={`transition-opacity duration-300 ${hidden}`}>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Link
            href={`/${locale}/pro-signup`}
            className="group inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-orange-500 to-orange-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-orange-600/30 transition hover:-translate-y-0.5 hover:shadow-xl"
          >
            {t("cta")}
            <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
          <Link
            href={`/${locale}/login`}
            className="inline-flex items-center justify-center rounded-xl px-6 py-3.5 font-semibold text-white ring-1 ring-inset ring-white/25 transition hover:bg-white/10"
          >
            {t("login")}
          </Link>
        </div>
        <p className="mt-4 text-sm text-slate-400">{t("heroNote")}</p>
      </div>
    );
  }

  // Final band: pointless for a PRO, who already has everything
  if (ready && isPro) return null;

  return (
    <section className={`px-4 pb-24 transition-opacity duration-300 sm:px-6 ${hidden}`}>
      <div className="relative mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 overflow-hidden rounded-3xl bg-gradient-to-br from-orange-500 to-orange-600 p-8 shadow-xl shadow-orange-600/20 sm:p-12 md:flex-row md:items-center">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/15 blur-2xl" aria-hidden="true" />
        <div className="relative">
          <h2 className="text-2xl font-bold text-white md:text-3xl">{t("finalTitle")}</h2>
          <p className="mt-2 text-orange-50">{t("finalText")}</p>
        </div>
        <Link
          href={`/${locale}/pro-signup`}
          className="group relative inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-6 py-3.5 font-semibold text-orange-700 shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl"
        >
          {t("cta")}
          <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
