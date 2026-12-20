"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ProductCard } from "@/components";
import { Category } from "@/types/CategoryType";
import { SubSubCategory } from "@/types/SubSubCategoryType";
import { useUserProfile } from "@/hooks/useUserProfile";
import { useTranslations } from "next-intl";
import CoverImage from "@/components/ui/CoverImage";

type SupportedLocale = "fr" | "nl" | "en";

export default function CategoryContent({
  category,
  locale,
}: {
  category: Category;
  locale: SupportedLocale;
}) {
  const { isPro, categoryDiscounts, loading: loadingProfile } = useUserProfile();
  const t = useTranslations("Categories");
  const tc = useTranslations("Common");
  const getName = (
    obj: { name_fr: string; name_nl: string; name_en: string }
  ) => (locale === "fr" ? obj.name_fr : locale === "nl" ? obj.name_nl : obj.name_en);

  const hasSubImages = category.subcategories?.some((sub) => sub.image_url) ?? false;

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-16 space-y-12 relative top-28">
      {/* ---------- HEADER ---------- */}
      <section>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
          {getName(category)}
        </h1>
      </section>

      {/* ---------- GRILLE DE SOUS-CATÉGORIES ---------- */}
      {category.subcategories?.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {category.subcategories.map((sub) => (
            <Link
              key={sub.id}
              href={`/${locale}/categories/${category.slug}/${sub.slug}`}
              className="group relative flex flex-col overflow-hidden rounded-xl
                        bg-white border border-gray-200 hover:border-orange-400
                        shadow-sm hover:shadow-md transition"
            >
              {hasSubImages && (
                <CoverImage
                  src={sub.image_url}
                  alt={getName(sub)}
                  sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                />
              )}
              <div className="flex flex-1 items-center justify-between gap-4 p-5">
              <div>
                <h2 className="text-xl font-semibold group-hover:text-orange-600 transition">
                  {getName(sub)}
                </h2>
                <p className="text-sm text-gray-500">
                  {t("productCount", { count: sub.products?.length ?? 0 })}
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

      {/* ---------- SECTIONS DE PRODUITS POUR CHAQUE SOUS-CATÉGORIE ---------- */}
      {category.subcategories?.map((sub) => {
        const directProducts = (sub.products || [])
          .filter((product) => !product.subsub_id)
          .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

        return <motion.section
          key={sub.id}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          viewport={{ once: true }}
          className="space-y-10"
        >
          {/* Titre sous-catégorie */}
          <div className="flex items-center justify-between">
            <h2 className="text-3xl font-semibold">{getName(sub)}</h2>
            <Link
              href={`/${locale}/categories/${category.slug}/${sub.slug}`}
              className="text-orange-600 hover:underline text-sm"
            >
              {tc("viewAll")} →
            </Link>
          </div>

          {/* Produits sans sous-sous-catégorie */}
          {directProducts.length > 0 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-700">{tc("products")}</h3>
                <span className="text-sm text-gray-500">
                  {tc("productCount", { count: directProducts.length })}
                </span>
              </div>
              <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-4">
                {directProducts.slice(0, 8).map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    locale={locale}
                    categorySlug={category.slug}
                    subcategorySlug={sub.slug}
                    isPro={isPro}
                    customDiscounts={categoryDiscounts}
                  />
                ))}
              </ul>
            </div>
          )}

          {/* Liste des sous-sous-catégories */}
          {sub.subsubcategories?.map((ssc: SubSubCategory) => (
            <div key={ssc.id} className="space-y-6">
              <h3 className="text-xl font-semibold text-gray-700">
                {getName(ssc)}
              </h3>

              {/* grid si peu de produits, carrousel si beaucoup */}
              {ssc.products.length <= 4 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
                  {[...ssc.products].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)).slice(0, 4).map((prod) => (
                    <ProductCard
                      key={prod.id}
                      product={prod}
                      locale={locale}
                      categorySlug={category.slug}
                      subcategorySlug={sub.slug}
                      subsubcategorySlug={ssc.slug}
                      isPro={isPro}
                      customDiscounts={categoryDiscounts}
                    />
                  ))}
                </div>
              ) : (
                <div className="overflow-x-auto pb-2">
                  <ul className="flex gap-6 snap-x snap-mandatory scroll-smooth">
                    {[...ssc.products].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)).slice(0, 8).map((prod) => (
                      <li
                        key={prod.id}
                        className="snap-start flex-shrink-0 w-64"
                      >
                        <ProductCard
                          product={prod}
                          locale={locale}
                          categorySlug={category.slug}
                          subcategorySlug={sub.slug}
                          subsubcategorySlug={ssc.slug}
                          isPro={isPro}
                          customDiscounts={categoryDiscounts}
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </motion.section>;
      })}
    </div>
  );
}
