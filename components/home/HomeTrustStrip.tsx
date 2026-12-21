import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Headset, RotateCcw, ShieldCheck, Truck } from "lucide-react";

/** Reassurance strip right below the hero: delivery, payment, withdrawal, support */
export default async function HomeTrustStrip() {
  const locale = await getLocale();
  const t = await getTranslations("Home.trust");

  const items = [
    { key: "delivery", icon: Truck, href: null },
    { key: "payment", icon: ShieldCheck, href: null },
    { key: "withdrawal", icon: RotateCcw, href: `/${locale}/withdrawal` },
    { key: "support", icon: Headset, href: "tel:+32494042932" },
  ] as const;

  return (
    <section aria-label={t("ariaLabel")} className="relative z-10 -mt-10 px-4 sm:px-6">
      <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-px overflow-hidden rounded-2xl border border-gray-200 bg-gray-200 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.25)] lg:grid-cols-4">
        {items.map(({ key, icon: Icon, href }) => {
          const content = (
            <>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg lg:h-11 lg:w-11 lg:rounded-xl bg-orange-50 text-orange-600 ring-1 ring-orange-100 transition group-hover:bg-orange-100">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold leading-snug text-gray-900 sm:text-sm">{t(`${key}.title`)}</span>
                <span className="mt-0.5 hidden text-sm leading-5 text-gray-500 lg:block">{t(`${key}.text`)}</span>
              </span>
            </>
          );
          // Compact (titles only, 2 × 2) below lg so the strip fits on the first screen; detailed on one row on desktop
          const className = "group flex h-full items-center gap-3 bg-white px-3 py-3 sm:px-5 lg:gap-4 lg:py-5";
          return (
            <li key={key}>
              {href ? (
                <Link href={href} className={`${className} transition hover:bg-orange-50/40`}>
                  {content}
                </Link>
              ) : (
                <div className={className}>{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
