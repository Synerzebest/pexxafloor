"use client"

import { ArrowRight, Calculator, PackageCheck, Ruler, Truck } from "lucide-react";
import Link from 'next/link';
import { useLocale, useTranslations } from "next-intl";
import SectionHeading from "@/components/home/SectionHeading";

export default function HowItWorksSection() {
  const locale = useLocale();
  const t = useTranslations('HowItWorks');
  const th = useTranslations('Home.how');

  const steps = [
    { number: "01", icon: Ruler, title: t('steps.first.title'), desc: t('steps.first.desc') },
    { number: "02", icon: PackageCheck, title: t('steps.second.title'), desc: t('steps.second.desc') },
    { number: "03", icon: Truck, title: t('steps.third.title'), desc: t('steps.third.desc') },
  ];

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-orange-50/80 via-orange-50/40 to-white py-24">
      {/* Soft decorative glows */}
      <div className="pointer-events-none absolute -left-32 top-10 h-80 w-80 rounded-full bg-orange-200/30 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-amber-200/30 blur-3xl" aria-hidden="true" />

      <div className="relative mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[minmax(0,380px)_1fr] lg:items-center lg:gap-16">
        <div>
          <SectionHeading
            eyebrow={th('eyebrow')}
            title={`${t('title.line1')}${t('title.line2')}`}
            subtitle={t('subtitle')}
          />
          <Link
            href={`/${locale}/quote`}
            className="group mt-8 inline-flex items-center gap-2 rounded-xl bg-gray-900 px-6 py-3.5 font-semibold text-white shadow-lg shadow-gray-900/10 transition hover:-translate-y-0.5 hover:bg-gray-800"
          >
            <Calculator className="h-5 w-5 text-orange-400" aria-hidden="true" />
            {t('cta')}
            <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>

        <ol className="relative grid gap-5 md:grid-cols-3">
          {steps.map(({ number, icon: Icon, title, desc }) => (
            <li
              key={number}
              className="group relative flex flex-col rounded-2xl border border-orange-100 bg-white/90 p-6 shadow-sm backdrop-blur transition duration-300 hover:-translate-y-1 hover:border-orange-200 hover:shadow-lg"
            >
              <div className="flex items-center justify-between">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-md shadow-orange-500/30">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="text-4xl font-black tracking-tight text-orange-100 transition group-hover:text-orange-200">
                  {number}
                </span>
              </div>
              <h3 className="mt-6 text-lg font-bold text-gray-900">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-gray-600">{desc}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
