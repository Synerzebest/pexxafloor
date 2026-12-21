"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BadgePercent, Check } from "lucide-react";
import { useLocale, useMessages, useTranslations } from "next-intl";
import { usePriceDisplayContext } from "@/context/PriceDisplayContext";

/** "Become PRO" banner — hidden for logged-in PRO customers (hidden until the status is known, so no flash) */
export default function HomeProBanner() {
  const locale = useLocale();
  const t = useTranslations("Home.pro");
  const messages = useMessages() as { Home?: { pro?: { benefits?: string[] } } };
  const benefits = messages.Home?.pro?.benefits ?? [];
  const { showExclVat: isPro, ready } = usePriceDisplayContext();

  if (!ready || isPro) return null;

  return (
    <section className="px-4 py-24 sm:px-6">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-slate-900 shadow-2xl shadow-slate-900/20">
        {/* Job-site photo, faded into the dark background */}
        <Image
          src="/images/tacker-system.jpg"
          alt=""
          fill
          sizes="(min-width: 1280px) 1280px, 100vw"
          className="object-cover opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-900/95 to-slate-900/60" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-orange-500/25 blur-3xl" aria-hidden="true" />

        <div className="relative grid gap-10 p-8 sm:p-12 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-16 lg:p-16">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-orange-300 ring-1 ring-white/15">
              <BadgePercent className="h-4 w-4" aria-hidden="true" />
              {t("eyebrow")}
            </p>
            <h2 className="mt-5 text-3xl font-bold tracking-tight text-white md:text-4xl">{t("title")}</h2>
            <p className="mt-4 max-w-lg text-base leading-7 text-slate-300">{t("subtitle")}</p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href={`/${locale}/pro-signup`}
                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-orange-500 to-orange-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-orange-600/30 transition hover:-translate-y-0.5 hover:shadow-xl"
              >
                {t("cta")}
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
              <Link
                href={`/${locale}/pro`}
                className="inline-flex items-center justify-center rounded-xl px-6 py-3.5 font-semibold text-white ring-1 ring-inset ring-white/25 transition hover:bg-white/10"
              >
                {t("more")}
              </Link>
            </div>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {benefits.map((benefit) => (
              <li
                key={benefit}
                className="flex items-center gap-3 rounded-2xl bg-white/[0.06] px-5 py-4 text-sm font-medium text-white ring-1 ring-white/10 backdrop-blur"
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-orange-500/20 text-orange-300">
                  <Check className="h-4 w-4" aria-hidden="true" />
                </span>
                {benefit}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
