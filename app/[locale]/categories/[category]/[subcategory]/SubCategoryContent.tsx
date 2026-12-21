"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { ProductCard } from "@/components";
import { SubCategory } from "@/types/SubCategoryType";
import { Product } from "@/types/ProductType";
import { Category } from "@/types/CategoryType";
import { useUserProfile } from "@/hooks/useUserProfile";
import ProductCardSkeleton from "@/components/ui/Skeleton";
import { useTranslations } from "next-intl";
import CoverImage from "@/components/ui/CoverImage";

type SupportedLocale = "fr" | "nl" | "en";

type SubCategoryContentProps = {
  subcategory: SubCategory;
  category: Category;
  locale: SupportedLocale;
};

export default function SubCategoryContent({
  subcategory,
  category,
  locale,
}: SubCategoryContentProps) {
  const { isPro, categoryDiscounts, loading: loadingProfile } = useUserProfile();
  const tc = useTranslations("Common");

  const getName = (obj: {
    name_fr: string;
    name_nl: string;
    name_en: string;
  }) =>
    locale === "fr"
      ? obj.name_fr
      : locale === "nl"
      ? obj.name_nl
      : obj.name_en;

  const hasSubSub = subcategory.subsubcategories.length > 0;
  const hasSubSubImages = subcategory.subsubcategories.some((ssc) => ssc.image_url);
  const directProducts = (subcategory.products || []).filter(
    (product) => !product.subsub_id
  ).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-12 space-y-12 relative top-28 pb-36">
      {/* breadcrumb */}
      <nav className="flex items-center gap-2 text-sm font-medium text-gray-600">
        <Link
          href={`/${locale}/categories/${category.slug}`}
          className="hover:text-orange-600 transition"
        >
          {getName(category)}
        </Link>
        <ChevronRight className="w-4 h-4 text-gray-400" />
        <span className="text-gray-900">{getName(subcategory)}</span>
      </nav>

      {/* titre */}
      <h1 className="text-4xl font-semibold tracking-tight text-gray-900">
        {getName(subcategory)}
      </h1>

      {/* Produits rattachés directement à la sous-catégorie */}
      {directProducts.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold text-gray-800">
              {tc("products")}
            </h2>
            <span className="text-sm text-gray-500">
              {tc("productCount", { count: directProducts.length })}
            </span>
          </div>

          {loadingProfile ? (
            <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3">
              {Array.from({ length: Math.min(directProducts.length, 3) }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </ul>
          ) : (
            <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3">
              {directProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  locale={locale}
                  categorySlug={category.slug}
                  subcategorySlug={subcategory.slug}
                  isPro={isPro}
                  customDiscounts={categoryDiscounts}
                />
              ))}
            </ul>
          )}
        </motion.section>
      )}

      {/* liste sous sous catégories */}
      {hasSubSub && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {subcategory.subsubcategories.map((ssc) => (
            <Link
              key={ssc.id}
              href={`/${locale}/categories/${category.slug}/${subcategory.slug}/${ssc.slug}`}
              className="group relative flex flex-col overflow-hidden rounded-xl
                         bg-white border border-gray-200 hover:border-orange-400
                         shadow-sm hover:shadow-md transition"
            >
              {hasSubSubImages && (
                <CoverImage
                  src={ssc.image_url}
                  alt={getName(ssc)}
                  sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                />
              )}
              <div className="flex flex-1 items-center justify-between gap-4 p-5">
              <div>
                <h2 className="text-xl font-semibold group-hover:text-orange-600 transition">
                  {getName(ssc)}
                </h2>
                <p className="text-sm text-gray-500">
                  {tc("productCount", { count: ssc.products.length })}
                </p>
              </div>

              <div
                className="w-10 h-10 rounded-full 
                           bg-orange-50 group-hover:bg-orange-100 
                           flex items-center justify-center 
                           transition shadow-inner"
              >
                <ChevronRight className="text-orange-600" />
              </div>
              </div>
            </Link>
          ))}
        </motion.div>
      )}

      {/* produits par sous sous cat*/}
      {subcategory.subsubcategories.map((ssc) => (
        <motion.section
          key={ssc.id}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="space-y-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold text-gray-800">
              {getName(ssc)}
            </h2>

            <Link
              href={`/${locale}/categories/${category.slug}/${subcategory.slug}/${ssc.slug}`}
              className="text-orange-600 text-sm hover:underline"
            >
              {tc("viewAll")} →
            </Link>
          </div>

          {loadingProfile ? (
            <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </ul>
          ) : ssc.products.length > 0 ? (
            <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {[...ssc.products].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)).map((prod: Product) => (
                <ProductCard
                  key={prod.id}
                  product={prod}
                  locale={locale}
                  categorySlug={category.slug}
                  subcategorySlug={subcategory.slug}
                  subsubcategorySlug={ssc.slug}
                  isPro={isPro}
                  customDiscounts={categoryDiscounts}
                />
              ))}
            </ul>
          ) : (
            <p className="text-gray-500 italic">
              {tc("noProductIn", { name: getName(ssc) })}
            </p>
          )}
        </motion.section>
      ))}
    </div>
  );
}
