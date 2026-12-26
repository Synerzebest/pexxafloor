import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, Calculator, ChevronRight, Home, LayoutGrid, Phone, ShieldCheck } from "lucide-react";
import { publicCatalog, nameFor } from "@/lib/seo/catalog";
import { sortByCatalogOrder } from "@/lib/catalog/order";

type CategoryRow = {
  id: string;
  slug: string;
  name_fr: string;
  name_nl: string;
  name_en: string;
  order: number | null;
};

async function loadCategories(): Promise<CategoryRow[]> {
  try {
    const { data } = await publicCatalog()
      .from("categories")
      .select("id, slug, name_fr, name_nl, name_en, order");
    return sortByCatalogOrder((data as CategoryRow[] | null) ?? []).slice(0, 6);
  } catch {
    return [];
  }
}

/** Heating pipe laid in a serpentine, interrupted: the page that "lost its way" */
function BrokenLoop() {
  return (
    <svg viewBox="0 0 420 300" aria-hidden className="h-auto w-full max-w-md">
      <defs>
        <linearGradient id="nf-pipe" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#ef4444" />
        </linearGradient>
      </defs>
      <rect x="10" y="10" width="400" height="280" rx="28" className="fill-white stroke-gray-200" strokeWidth="2" />
      <path
        d="M50 60 H370 a25 25 0 0 1 0 50 H50 a25 25 0 0 0 0 50 H230"
        fill="none"
        stroke="url(#nf-pipe)"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <path
        d="M290 160 H370 a25 25 0 0 1 0 50 H50 a25 25 0 0 0 0 50 H370"
        fill="none"
        className="stroke-gray-200"
        strokeWidth="12"
        strokeLinecap="round"
        strokeDasharray="2 22"
      />
      <circle cx="260" cy="160" r="5" className="origin-center fill-orange-400 [transform-box:fill-box] motion-safe:animate-ping" />
      <circle cx="260" cy="160" r="5" className="fill-orange-500" />
    </svg>
  );
}

export default async function NotFoundContent({ withCategories = true }: { withCategories?: boolean }) {
  const locale = await getLocale();
  const t = await getTranslations("NotFound");
  const categories = withCategories ? await loadCategories() : [];

  const shortcuts = [
    { key: "catalogue", href: `/${locale}/categories`, icon: LayoutGrid },
    { key: "quote", href: `/${locale}/quote`, icon: Calculator },
    { key: "pro", href: `/${locale}/pro`, icon: ShieldCheck },
    { key: "contact", href: "tel:+32494042932", icon: Phone },
  ] as const;

  return (
    <main className="relative overflow-hidden bg-gradient-to-b from-orange-50/60 via-white to-white pb-24 pt-[calc(var(--navbar-height,5rem)+3rem)]">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-32 top-24 h-80 w-80 rounded-full bg-orange-200/30 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 text-center lg:text-left">
          <p className="inline-flex items-center gap-2 rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-orange-700">
            {t("eyebrow")}
          </p>
          <p
            aria-hidden
            className="mt-5 bg-gradient-to-br from-orange-500 to-red-500 bg-clip-text text-7xl font-black leading-none tracking-tighter text-transparent sm:text-8xl"
          >
            404
          </p>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-gray-950 sm:text-4xl">{t("title")}</h1>
          <p className="mx-auto mt-4 max-w-lg text-base leading-7 text-gray-600 lg:mx-0">{t("subtitle")}</p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
            <Link
              href={`/${locale}`}
              className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-orange-600/20 transition hover:bg-orange-700"
            >
              <Home className="h-4 w-4" />
              {t("backHome")}
            </Link>
            <Link
              href={`/${locale}/categories`}
              className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-6 py-3 text-sm font-semibold text-gray-800 shadow-sm transition hover:border-gray-300 hover:bg-gray-50"
            >
              {t("browse")}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        <div className="hidden justify-center lg:flex">
          <BrokenLoop />
        </div>
      </div>

      <div className="relative mx-auto mt-16 max-w-6xl px-4 sm:px-6">
        <h2 className="text-center text-sm font-semibold uppercase tracking-[0.16em] text-gray-400 lg:text-left">
          {t("maybe")}
        </h2>
        <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {shortcuts.map(({ key, href, icon: Icon }) => (
            <li key={key} className="min-w-0">
              <Link
                href={href}
                className="group flex h-full items-start gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-600 transition group-hover:bg-orange-600 group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold text-gray-950">{t(`links.${key}.title`)}</span>
                  <span className="mt-1 block text-sm leading-5 text-gray-500">{t(`links.${key}.desc`)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        {categories.length > 0 && (
          <div className="mt-10 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
            <span className="mr-1 text-sm font-medium text-gray-500">{t("popular")}</span>
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/${locale}/categories/${category.slug}`}
                className="group inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-sm font-medium text-gray-700 transition hover:border-orange-300 hover:text-orange-700"
              >
                {nameFor(category, locale)}
                <ChevronRight className="h-3.5 w-3.5 text-gray-300 transition group-hover:text-orange-500" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
