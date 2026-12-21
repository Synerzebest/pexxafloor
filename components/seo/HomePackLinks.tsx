import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { publicCatalog, nameFor, type NamedRow } from "@/lib/seo/catalog";
import { seoLocale } from "@/lib/seo/metadata";
import SectionHeading from "@/components/home/SectionHeading";

type PackRow = NamedRow & { image_url: string | null };

/**
 * Short teaser of the packs (photo + name, crawlable links to the pack pages).
 * Details, comparison and prices live on the quote page.
 */
export default async function HomePackLinks() {
  const locale = seoLocale(await getLocale());
  const t = await getTranslations("Home.packs");
  const { data, error } = await publicCatalog()
    .from("packs")
    .select("id, slug, name_fr, name_nl, name_en, image_url")
    .eq("active", true)
    .order("sort_order");
  if (error || !data?.length) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6">
      <SectionHeading
        eyebrow={t("eyebrow")}
        title={t("title")}
        subtitle={t("subtitle")}
        action={
          <Link
            href={`/${locale}/quote`}
            className="group inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-800 shadow-sm transition hover:border-orange-300 hover:text-orange-700"
          >
            {t("compare")}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        }
      />

      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {(data as PackRow[]).map((pack) => {
          const name = nameFor(pack, locale);
          return (
            <li key={pack.id}>
              <Link
                href={`/${locale}/packs/${encodeURIComponent(pack.slug)}`}
                aria-label={`${t("cta")} : ${name}`}
                className="group relative block aspect-[16/10] overflow-hidden rounded-2xl bg-gray-100 shadow-sm ring-1 ring-gray-200 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:ring-orange-300"
              >
                {pack.image_url && (
                  <Image
                    src={pack.image_url}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
                  <h3 className="text-xl font-semibold text-white drop-shadow">{name}</h3>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/90 text-gray-900 shadow transition group-hover:bg-orange-500 group-hover:text-white">
                    <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
