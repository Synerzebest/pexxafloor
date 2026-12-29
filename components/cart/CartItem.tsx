"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Pencil, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { packInclVatCents } from "@/lib/pricing/pack";
import { Price } from "@/components/ui/Price";
import QuantityStepper from "@/components/ui/QuantityStepper";
import { PackContentsPreview } from "@/components/cart/PackContentsPreview";
import { useStoreData } from "@/context/StoreDataProvider";

/** One cart line (product or configured pack), priced by /api/cart/pricing. */
export default function CartItem({
  item,
  updateQuantity,
  onRemove,
}: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  item: any;
  updateQuantity: (key: string, quantity: number) => void;
  onRemove: (key: string) => void;
}) {
  const locale = useLocale();
  const t = useTranslations("CartDrawer");
  const tc = useTranslations("Cart");
  const { getPackImage, getPackName } = useStoreData();
  const isProduct = item.type === "product";

  const unitPrice = isProduct ? (item.unit_price ?? item.product?.price ?? 0) : item.total;
  // PRO discount: shown for products and packs (base_total = pack retail price)
  const basePrice = isProduct ? (item.base_price ?? item.product?.price ?? 0) : (item.base_total ?? item.total);
  const hasDiscount = basePrice > unitPrice;
  const discountPercent = hasDiscount ? Math.round((1 - unitPrice / basePrice) * 100) : 0;

  const key: string = isProduct ? item.product_id : item.id;
  const name: string = isProduct ? item.product?.name || t("product") : getPackName(item.slug, locale);
  const imageSrc: string | undefined = isProduct ? item.product?.image || "/images/box.png" : getPackImage(item.slug);
  const packProducts = !isProduct && Array.isArray(item.products) ? item.products : [];

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -24, transition: { duration: 0.18 } }}
      className="py-5 first:pt-0 last:pb-0"
    >
      <div className="flex gap-4 sm:gap-5">
        {/* Square crop of often landscape photos (packs are 2:1): the file is picked for the
            cropped width (sizes), otherwise it gets upscaled and blurry */}
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-gray-50 ring-1 ring-gray-100 sm:h-24 sm:w-24">
          {imageSrc ? (
            <Image
              src={imageSrc}
              alt={name}
              fill
              sizes="288px"
              className={isProduct ? "object-contain p-2" : "object-cover"}
            />
          ) : (
            <div className="h-full w-full animate-pulse bg-gray-100" />
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="line-clamp-2 font-semibold leading-snug text-gray-900 sm:text-lg">{name}</p>

              {isProduct ? (
                <p className="mt-1 text-xs text-gray-500">
                  {t("unitPrice")} :{" "}
                  <Price exclVat={unitPrice} className="font-medium text-gray-600" labelClassName="font-normal text-gray-400" />
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-700">
                    {item.surface} m²
                  </span>
                  <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
                    {tc("spacing", { value: item.pasDePose })}
                  </span>
                  <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
                    {t("pipe")} {item.tuyauType}
                  </span>
                  {item.calepinage && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                      {tc("layout.title")}
                    </span>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onRemove(key)}
              aria-label={`${t("remove")} : ${name}`}
              title={t("remove")}
              className="-mr-2 -mt-1 grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full text-gray-400 transition hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-4">
            <div className="flex items-center gap-2">
              <QuantityStepper
                quantity={item.quantity}
                onChange={(next) => updateQuantity(key, next)}
                labels={{ decrease: t("decrease"), increase: t("increase") }}
              />
              {hasDiscount && discountPercent > 0 && (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-100">
                  −{discountPercent} % PRO
                </span>
              )}
            </div>

            <div className="text-right">
              <Price
                exclVat={unitPrice}
                quantity={item.quantity}
                // A pack's TVAC is the sum of its TVAC lines
                inclVatCents={isProduct ? undefined : packInclVatCents(packProducts, item.quantities)}
                className="block text-lg font-bold text-gray-950"
                labelClassName="block text-[11px] font-normal text-gray-400"
              />
              {hasDiscount && (
                <Price
                  exclVat={basePrice}
                  quantity={item.quantity}
                  className="block text-xs text-gray-400 line-through"
                  labelClassName=""
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {!isProduct && packProducts.length > 0 && (
        <div className="mt-4 space-y-2 sm:pl-[116px]">
          <PackContentsPreview pack={item} />
          <Link
            href={`/${locale}/packs/${item.slug}?packId=${item.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-700 transition hover:text-orange-800"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            {t("editPack")}
          </Link>
        </div>
      )}
    </motion.li>
  );
}
