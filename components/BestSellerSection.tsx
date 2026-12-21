"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import ProductCard from "@/components/ProductCard";
import ProductCardSkeleton from "@/components/ui/Skeleton";
import SectionHeading from "@/components/home/SectionHeading";
import { useFetchBestSellers } from "@/hooks/useFetchBestSellers";
import { useUserProfile } from "@/hooks/useUserProfile";

const COUNT = 6;

export default function BestSellersSection() {
  const locale = useLocale();
  const t = useTranslations("Home.bestSellers");
  const { isPro, categoryDiscounts } = useUserProfile();
  const { products, loading } = useFetchBestSellers(COUNT);

  // Nothing marked as best-seller: no empty section
  if (!loading && products.length === 0) return null;

  return (
    <section className="relative bg-white py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow={t("eyebrow")}
          title={t("title")}
          subtitle={t("subtitle")}
          action={
            <Link
              href={`/${locale}/categories`}
              className="group inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-800 shadow-sm transition hover:border-orange-300 hover:text-orange-700"
            >
              {t("all")}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          }
        />

        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 3 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : products.map((product: any) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  locale={locale as "fr" | "nl" | "en"}
                  categorySlug={product.subcategory.category.slug}
                  subcategorySlug={product.subcategory.slug}
                  subsubcategorySlug={product.subsubcategory?.slug ?? null}
                  isPro={isPro}
                  customDiscounts={categoryDiscounts}
                />
              ))}
        </ul>
      </div>
    </section>
  );
}
