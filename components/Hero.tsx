"use client";

import { motion } from "framer-motion";
import { useTranslations, useLocale } from "next-intl";
import { ArrowRight, Calculator, Boxes } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export default function Hero() {
  const locale = useLocale();
  const t = useTranslations("Hero");

  return (
    <section
      className="
        relative w-full mt-[var(--navbar-height,4.5rem)]
        h-[82vh] md:h-[82vh] 
        flex items-center justify-start 
        overflow-hidden
        px-4 sm:px-6
        py-10 md:py-0
      "
    >
      {/* Background Image */}
      <Image
        src="/images/hero.png"
        alt=""
        sizes="100vw"
        fill
        priority
        className="object-cover opacity-40"
      />

      {/* Overlay gradient */}
      <div className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/40 to-white/40"></div>

      {/* Content */}
      <div
        className="
          relative z-10 
          max-w-3xl lg:max-w-4xl
          pl-0 md:pl-20
          text-center md:text-left
          mx-auto md:mx-0
        "
      >
        {/* Title */}
        <motion.h1
          initial={false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="
            font-extrabold leading-tight text-gray-900 pt-2
            text-4xl sm:text-5xl md:text-6xl
          "
        >
          {t("title")} <br />
          <span className="text-orange-500">{t("subtitle")}</span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7 }}
          className="
            mt-4 text-lg text-gray-700 
            max-w-xl lg:max-w-none
            mx-auto md:mx-0
          "
        >
          <b>{t("description.bold1")}</b>
          {t("description.text1")}
          {/* On desktop, "explore …" gets its own unbroken line */}
          <br className="hidden lg:block" />
          <span className="lg:whitespace-nowrap">
            <b>{t('description.bold2')}</b>
            {t('description.text2')}
          </span>
        </motion.p>

        {/* CTA buttons */}
        <div
          className="
            mt-8 flex gap-4 
            flex-col sm:flex-row 
            justify-center md:justify-start
          "
        >
          {/* Primary: calculate a pack */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.5, ease: "easeOut" }}
            className="w-full sm:w-auto"
          >
            <Link
              href={`/${locale}/quote`}
              className="
                group relative flex w-full items-center justify-center gap-3 overflow-hidden
                rounded-xl bg-gradient-to-b from-orange-500 to-orange-600
                px-6 py-3.5 font-semibold text-white
                shadow-lg shadow-orange-600/30 ring-1 ring-inset ring-white/20
                transition duration-300 ease-out
                hover:-translate-y-0.5 hover:shadow-xl hover:shadow-orange-600/40
                active:translate-y-0 active:scale-[0.98]
                focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-300
                sm:w-auto
              "
            >
              {/* Sheen sweeping across on hover */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-0 transition-all duration-700 group-hover:left-full group-hover:opacity-100"
              />
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/15">
                <Calculator size={17} aria-hidden="true" />
              </span>
              <span>{t("calculate_button")}</span>
              <ArrowRight
                size={18}
                aria-hidden="true"
                className="-ml-1 transition-transform duration-300 group-hover:translate-x-1"
              />
            </Link>
          </motion.div>

          {/* Secondary: browse the products */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.5, ease: "easeOut" }}
            className="w-full sm:w-auto"
          >
            <Link
              href={`/${locale}/categories`}
              className="
                group flex w-full items-center justify-center gap-3
                rounded-xl border border-white/70 bg-white/70 backdrop-blur-md
                px-6 py-3.5 font-semibold text-gray-900
                shadow-md shadow-gray-900/5
                transition duration-300 ease-out
                hover:-translate-y-0.5 hover:border-orange-200 hover:bg-white hover:shadow-lg hover:shadow-orange-500/10
                active:translate-y-0 active:scale-[0.98]
                focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-200
                sm:w-auto
              "
            >
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-orange-50 text-orange-600 transition-colors duration-300 group-hover:bg-orange-100">
                <Boxes size={17} aria-hidden="true" />
              </span>
              <span>{t("products_button")}</span>
            </Link>
          </motion.div>
        </div>
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="
            inline-flex items-center gap-2 
            rounded-full border border-orange-200 bg-orange-50 
            px-3 py-2 text-xs font-medium text-orange-700 shadow-sm
            mx-auto md:mx-0 mt-5
          "
        >
          {/* Animated Dot */}
          <motion.div
            className="w-2 h-2 rounded-full"
            animate={{
              backgroundColor: ["#fdba74", "#f97316", "#ea580c", "#f97316", "#fdba74"],
            }}
            transition={{
              duration: 2.5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />

          <span className="text-orange-600">{t("badge")}</span>
        </motion.div>
      </div>
    </section>
  );
}
