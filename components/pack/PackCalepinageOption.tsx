"use client";

import { Price } from "@/components/ui/Price";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";

// Value of the layout plan offered with the pack (excl. VAT)
const CALEPINAGE_VALUE_EXCL_VAT = 125;

// public/images/plan-de-pose-{fr,nl,en}.webp
const PLAN_LOCALES = ["fr", "nl", "en"];

type Props = {
  calepinage: boolean;
  setCalepinage: (v: boolean) => void;
};

export function PackCalepinageOption({
  calepinage,
  setCalepinage,
}: Props) {
  const t = useTranslations('PackCalepinageOption');
  const locale = useLocale();

  const planImage = `/images/plan-de-pose-${PLAN_LOCALES.includes(locale) ? locale : "fr"}.webp`;

  return (
    <div className="bg-white p-6 rounded-xl border border-gray-100">
      <label
        className={`
          relative flex cursor-pointer items-center gap-4 rounded-xl border py-4 pr-4 transition
          pl-[96px] sm:pl-[150px]
          ${
            calepinage
              ? "border-orange-500 bg-orange-50"
              : "border-gray-200 bg-gray-50"
          }
        `}
      >
        {/* Phone mockup in the visitor's language, overflowing the card like a sticker */}
        <Image
          src={planImage}
          alt={t('title')}
          width={1024}
          height={1536}
          sizes="(min-width: 640px) 110px, 76px"
          className="pointer-events-none absolute left-2 top-1/2 h-auto w-[76px] -translate-y-1/2 drop-shadow-xl sm:left-6 sm:w-[110px]"
        />

        <div className="flex-1">
          <p className="text-sm font-semibold text-gray-800">
            {t('title')}
            <Price exclVat={CALEPINAGE_VALUE_EXCL_VAT} className="ml-2 text-gray-400 line-through text-xs" labelClassName="" />
            <span className="ml-2 text-green-600 text-xs font-medium">
              {t('gift')}
            </span>
          </p>

          <p className="mt-1 text-xs text-gray-500 leading-relaxed">
            {t('description')}
          </p>
        </div>

        <input
          type="checkbox"
          checked={calepinage}
          onChange={(e) => setCalepinage(e.target.checked)}
          className="h-5 w-5 shrink-0 accent-orange-600"
        />
      </label>
    </div>
  );
}
