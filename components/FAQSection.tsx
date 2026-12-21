"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Mail, Phone, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import JsonLd from "@/components/seo/JsonLd";
import SectionHeading from "@/components/home/SectionHeading";

const QUESTION_COUNT = 10;

export default function FAQSection() {
  const t = useTranslations("FAQ");
  const baseId = useId();
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const faqs = Array.from({ length: QUESTION_COUNT }, (_, i) => ({
    question: t(`items.${i + 1}.question`),
    answer: t(`items.${i + 1}.answer`),
  }));

  return (
    <section className="relative bg-gray-50 py-24" id="faq">
      {/* Google rich results: questions and answers of the visible FAQ */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: { "@type": "Answer", text: faq.answer },
          })),
        }}
      />

      <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[minmax(0,360px)_1fr] lg:gap-16">
        <div className="lg:sticky lg:top-[calc(var(--navbar-height,4.5rem)+2rem)] lg:self-start">
          <SectionHeading
            eyebrow={t("eyebrow")}
            title={`${t("title.first")} ${t("title.second").toLowerCase()}`}
            subtitle={t("subtitle")}
          />

          <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="font-semibold text-gray-900">{t("contactTitle")}</p>
            <p className="mt-1 text-sm text-gray-500">{t("contactText")}</p>
            <div className="mt-5 space-y-3 text-sm">
              <a
                href="tel:+32494042932"
                className="flex items-center gap-3 font-medium text-gray-800 transition hover:text-orange-600"
              >
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-orange-50 text-orange-600">
                  <Phone className="h-4 w-4" aria-hidden="true" />
                </span>
                +32 494 042 932
              </a>
              <a
                href="mailto:info@pexxafloor.be"
                className="flex items-center gap-3 font-medium text-gray-800 transition hover:text-orange-600"
              >
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-orange-50 text-orange-600">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </span>
                info@pexxafloor.be
              </a>
            </div>
          </div>
        </div>

        <ul className="space-y-3">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;
            const buttonId = `${baseId}-q${index}`;
            const panelId = `${baseId}-a${index}`;

            return (
              <li
                key={index}
                className={`overflow-hidden rounded-2xl border bg-white transition-all duration-300 ${
                  isOpen ? "border-orange-200 shadow-md shadow-orange-100/60" : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <h3>
                  <button
                    type="button"
                    id={buttonId}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-400 sm:px-6 sm:py-5"
                  >
                    <span
                      className={`text-base font-semibold transition-colors sm:text-lg ${
                        isOpen ? "text-orange-600" : "text-gray-900"
                      }`}
                    >
                      {faq.question}
                    </span>
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full transition-all duration-300 ${
                        isOpen ? "rotate-45 bg-orange-500 text-white" : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>
                </h3>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: "easeOut" }}
                    >
                      <p className="px-5 pb-5 leading-relaxed text-gray-600 sm:px-6">{faq.answer}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
