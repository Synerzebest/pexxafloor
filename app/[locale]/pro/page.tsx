import { staticMetadata } from "@/lib/seo/metadata";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  return staticMetadata((await params).locale, "pro");
}

import Image from "next/image";
import Link from "next/link";
import {
  BadgePercent,
  Briefcase,
  Check,
  Clock,
  FileText,
  Gift,
  Headset,
  Percent,
  Receipt,
  Truck,
} from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SectionHeading from "@/components/home/SectionHeading";
import ProCallToAction from "@/components/pro/ProCallToAction";

type Step = { title: string; description: string };

export default async function ProPage() {
  const locale = await getLocale();
  const t = await getTranslations("ProLanding");
  const tSignup = await getTranslations("ProSignup");
  const tShare = await getTranslations("QuoteShare");

  const quotePoints = t.raw("quotes.points") as string[];
  const steps = t.raw("steps.items") as Step[];
  // Welcome credit from the signup page text ("10.00€"), shown big in the local format ("10 €")
  const creditValue = Number.parseFloat(tSignup("subtitle_advantage.price").replace(",", ".").replace(/[^\d.]/g, ""));
  const creditLabel = Number.isFinite(creditValue)
    ? new Intl.NumberFormat(`${locale}-BE`, {
        style: "currency",
        currency: "EUR",
        maximumFractionDigits: Number.isInteger(creditValue) ? 0 : 2,
      }).format(creditValue)
    : tSignup("subtitle_advantage.price");

  const benefits = [
    { icon: Percent, title: t("benefits.discounts.title"), description: t("benefits.discounts.description") },
    { icon: Receipt, title: t("extraBenefits.vat.title"), description: t("extraBenefits.vat.description") },
    { icon: FileText, title: t("extraBenefits.quotes.title"), description: t("extraBenefits.quotes.description") },
    { icon: Truck, title: t("benefits.delivery.title"), description: t("benefits.delivery.description") },
    { icon: Clock, title: t("benefits.priority.title"), description: t("benefits.priority.description") },
    { icon: Headset, title: t("benefits.support.title"), description: t("benefits.support.description") },
  ];


  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="pt-[var(--navbar-height,4.5rem)]">
        {/* ---------- HERO ---------- */}
        <section className="relative overflow-hidden bg-slate-950">
          <Image
            src="/images/tacker-system.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/90 to-slate-900/50" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-500/20 blur-3xl" aria-hidden="true" />

          <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.3fr_1fr] lg:items-center lg:py-28">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-orange-300 ring-1 ring-white/15">
                <Briefcase className="h-4 w-4" aria-hidden="true" />
                {t("badge")}
              </p>
              <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
                {t("title.first")} <span className="text-orange-400">{t("title.second")}</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">{t("description")}</p>

              <ProCallToAction variant="hero" />
            </div>

            {/* Welcome credit */}
            <div className="relative rounded-3xl bg-white/[0.06] p-8 ring-1 ring-white/10 backdrop-blur">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-500 text-white shadow-lg shadow-orange-500/30">
                <Gift className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="mt-6 text-5xl font-extrabold tracking-tight text-white">
                {creditLabel}
              </p>
              <p className="mt-3 text-base leading-7 text-slate-300">
                {tSignup("subtitle_advantage.first")}
                <span className="font-semibold text-white">{creditLabel} </span>
                {tSignup("subtitle_advantage.second")}
              </p>
            </div>
          </div>
        </section>

        {/* ---------- BENEFITS ---------- */}
        <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
          <SectionHeading eyebrow={t("benefitsEyebrow")} title={t("benefitsTitle")} subtitle={t("benefitsSubtitle")} />
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {benefits.map(({ icon: Icon, title, description }) => (
              <li
                key={title}
                className="group rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-orange-200 hover:shadow-lg"
              >
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-orange-50 text-orange-600 ring-1 ring-orange-100 transition group-hover:bg-orange-500 group-hover:text-white">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-bold text-gray-900">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-gray-600">{description}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* ---------- QUOTE TOOL ---------- */}
        <section className="relative overflow-hidden bg-gradient-to-b from-orange-50/80 to-white py-24">
          <div className="pointer-events-none absolute -left-32 top-0 h-80 w-80 rounded-full bg-orange-200/30 blur-3xl" aria-hidden="true" />
          <div className="relative mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-16">
            <div>
              <SectionHeading eyebrow={t("quotes.eyebrow")} title={t("quotes.title")} subtitle={t("quotes.subtitle")} />
              <ul className="mt-8 space-y-4">
                {quotePoints.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-gray-700">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-orange-500 text-white">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            {/* The two PDFs, as presented in the configurator's share window */}
            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xl shadow-gray-900/5">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 font-semibold text-gray-900">
                    <FileText className="h-5 w-5 text-orange-500" aria-hidden="true" />
                    {tShare("customerCardTitle")}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100">
                    {tShare("customerCardBadge")}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-6 text-gray-600">{tShare("customerCardText")}</p>
                <div className="mt-5 space-y-2" aria-hidden="true">
                  <div className="h-2 w-3/4 rounded-full bg-gray-100" />
                  <div className="h-2 w-full rounded-full bg-gray-100" />
                  <div className="h-2 w-2/3 rounded-full bg-gray-100" />
                </div>
              </div>
              <div className="relative -mt-4 ml-6 rounded-2xl bg-slate-900 p-6 shadow-xl shadow-slate-900/20 sm:ml-12">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 font-semibold text-white">
                    <BadgePercent className="h-5 w-5 text-orange-400" aria-hidden="true" />
                    {tShare("proCardTitle")}
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-slate-200 ring-1 ring-white/15">
                    {tShare("proCardBadge")}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-300">{tShare("proCardText")}</p>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- STEPS ---------- */}
        <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
          <SectionHeading align="center" eyebrow={t("steps.eyebrow")} title={t("steps.title")} />
          <ol className="mt-12 grid gap-5 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="relative rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <span className="text-sm font-bold text-orange-600">{String(index + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 text-lg font-bold text-gray-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-gray-600">{step.description}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ---------- FINAL CTA ---------- */}
        <ProCallToAction variant="final" />
      </main>

      <Footer />
    </div>
  );
}
