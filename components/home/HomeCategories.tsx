import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { publicCatalog, nameFor } from "@/lib/seo/catalog";
import { sortByCatalogOrder } from "@/lib/catalog/order";
import CoverImage from "@/components/ui/CoverImage";
import SectionHeading from "./SectionHeading";

type CategoryRow = {
  id: string;
  slug: string;
  name_fr: string;
  name_nl: string;
  name_en: string;
  image_url: string | null;
  order: number | null;
};

/** Catalogue entry points with the category images, in the admin display order */
export default async function HomeCategories() {
  const locale = await getLocale();
  const t = await getTranslations("Home.categories");
  const { data, error } = await publicCatalog()
    .from("categories")
    .select("id, slug, name_fr, name_nl, name_en, image_url, order");
  if (error || !data?.length) return null;

  const categories = sortByCatalogOrder(data as CategoryRow[]);
  const hasImages = categories.some((category) => category.image_url);

  return (
    <section className="bg-gray-50 py-24">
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

        <ul className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <li key={category.id}>
              <Link
                href={`/${locale}/categories/${category.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-orange-300 hover:shadow-lg"
              >
                {hasImages && (
                  <CoverImage
                    src={category.image_url}
                    alt={nameFor(category, locale)}
                    sizes="(min-width: 1024px) 300px, (min-width: 640px) 50vw, 100vw"
                  />
                )}
                <div className="flex flex-1 items-center justify-between gap-3 p-5">
                  <h3 className="text-lg font-semibold text-gray-900 transition group-hover:text-orange-600">
                    {nameFor(category, locale)}
                  </h3>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-orange-50 transition group-hover:bg-orange-100">
                    <ChevronRight className="h-5 w-5 text-orange-600" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
