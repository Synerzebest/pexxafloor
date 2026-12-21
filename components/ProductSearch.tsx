"use client";

import { Price } from "@/components/ui/Price";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { ArrowRight, CornerDownLeft, Loader2, Search, SearchX, X } from "lucide-react";
import type { Product } from "@/types/ProductType";
import Image from "next/image";

type Props = {
  /** "inline" renders results in the flow (mobile drawer) instead of a floating dropdown */
  variant?: "dropdown" | "inline";
  onNavigate?: () => void;
  onFocusChange?: (focused: boolean) => void;
};

export default function ProductSearch({ variant = "dropdown", onNavigate, onFocusChange }: Props) {
  const supabase = createClientComponentClient();
  const locale = useLocale();
  const t = useTranslations("Navbar.search");

  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Product[]>([]);
  // Query whose results are currently displayed; avoids flashing "no results" during the debounce
  const [searchedQuery, setSearchedQuery] = useState("");

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    const term = query.trim().replace(/[,()%*\\]/g, " ").trim();
    if (term.length < 2) {
      // Only filter characters typed: nothing to search for
      setResults([]);
      setSearchedQuery(query);
      setLoading(false);
      return;
    }
    let cancelled = false;

    const fetchProducts = async () => {
      setLoading(true);

      const { data, error } = await supabase
        .from("products")
        .select(`
          id,
          slug,
          name_fr,
          name_nl,
          name_en,
          price,
          sort_order,

          subcategory:subcategories(
            id,
            slug,
            name_fr,
            name_nl,
            name_en,
            category:categories(
              id,
              slug,
              name_fr,
              name_nl,
              name_en
            )
          ),

          subsubcategory:subsubcategories!left(
            id,
            slug,
            name_fr,
            name_nl,
            name_en
          ),

          reference,

          product_images!fk_product (
            image_url
          )
        `)
        // Name in the current language or product reference. Characters that have a meaning
        // in PostgREST filters are stripped from the term.
        .or(`name_${locale}.ilike.%${term}%,reference.ilike.%${term}%`)
        .order("sort_order", { ascending: true })
        .limit(6);

      if (cancelled) return; // a newer query has started meanwhile
      if (!error) setResults(data as unknown as Product[]);
      setSearchedQuery(query);
      setLoading(false);
    };

    const timer = setTimeout(fetchProducts, 250); // debounce
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, locale, supabase]);

  const entries = results.map((p) => {
    const name =
      locale === "fr" ? p.name_fr : locale === "nl" ? p.name_nl : p.name_en;
  
    const sub =
      locale === "fr"
        ? p.subcategory?.name_fr
        : locale === "nl"
        ? p.subcategory?.name_nl
        : p.subcategory?.name_en;
  
    const cat =
      locale === "fr"
        ? p.subcategory?.category?.name_fr
        : locale === "nl"
        ? p.subcategory?.category?.name_nl
        : p.subcategory?.category?.name_en;
  
    const img = p.product_images?.[0]?.image_url;
    const url = p.subsubcategory
      ? `/${locale}/categories/${p.subcategory.category.slug}/${p.subcategory.slug}/${p.subsubcategory.slug}/${p.slug}`
      : `/${locale}/categories/${p.subcategory.category.slug}/${p.subcategory.slug}/default/${p.slug}`;
  
    return { id: p.id, name, sub, cat, img, url, price: Number(p.price), reference: (p as { reference?: string | null }).reference ?? null };
  });

  if (variant === "inline") {
    const searching = query.length >= 2 && searchedQuery === query;
    return (
      <div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" aria-hidden="true" />
          <input
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder={t("placeholder")}
            aria-label={t("placeholder")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => onFocusChange?.(true)}
            onBlur={() => onFocusChange?.(false)}
            className="h-12 w-full rounded-xl border border-gray-200 bg-gray-50 pl-11 pr-11 text-base text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-100 [&::-webkit-search-cancel-button]:hidden"
          />
          {loading ? (
            <Loader2 className="absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin text-orange-500" aria-hidden="true" />
          ) : query ? (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setQuery("")}
              aria-label={t("clear")}
              className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {searching && !loading && (
          <div
            className="mt-2 overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm"
            aria-live="polite"
            // Keep the input focused while tapping a result so the full-width drawer stays put
            onMouseDown={(e) => e.preventDefault()}
          >
            {entries.length === 0 ? (
              <p className="px-4 py-5 text-center text-sm text-gray-500">{t("noResults")}</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {entries.map(({ id, name, sub, cat, img, url, price }) => (
                  <li key={id}>
                    <Link
                      href={url}
                      onClick={() => {
                        setQuery("");
                        onNavigate?.();
                      }}
                      className="flex items-center gap-3 px-3 py-2.5 transition active:bg-orange-50"
                    >
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-gray-100 bg-gray-50">
                        <Image src={img || "/images/box.png"} alt="" fill sizes="48px" className="object-contain p-1" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-sm font-medium leading-snug text-gray-900">{name}</p>
                        <p className="truncate text-xs text-gray-500">{[cat, sub].filter(Boolean).join(" › ")}</p>
                      </div>
                      <Price
                        exclVat={price}
                        className="shrink-0 text-right text-sm font-semibold text-orange-600"
                        labelClassName="block text-[10px] font-normal text-gray-500"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <DesktopSearch
      query={query}
      setQuery={setQuery}
      loading={loading}
      searchedQuery={searchedQuery}
      entries={entries}
      onNavigate={onNavigate}
    />
  );
}

type Entry = {
  id: string;
  name: string;
  sub?: string;
  cat?: string;
  img?: string;
  url: string;
  price: number;
  reference: string | null;
};

/** Wraps the searched term in <mark> wherever it occurs (case and accent insensitive) */
function highlight(text: string, query: string): ReactNode {
  const term = query.trim();
  if (!text || term.length < 2) return text;
  const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  // Folding keeps one character per character for latin text, so indexes line up
  const haystack = fold(text);
  const needle = fold(term);
  if (haystack.length !== text.length) return text;
  const parts: ReactNode[] = [];
  let from = 0;
  let index = haystack.indexOf(needle);
  while (index !== -1) {
    if (index > from) parts.push(text.slice(from, index));
    parts.push(
      <mark key={index} className="rounded-sm bg-orange-100 px-0.5 text-orange-800">
        {text.slice(index, index + needle.length)}
      </mark>
    );
    from = index + needle.length;
    index = haystack.indexOf(needle, from);
  }
  if (from < text.length) parts.push(text.slice(from));
  return parts;
}

function DesktopSearch({
  query,
  setQuery,
  loading,
  searchedQuery,
  entries,
  onNavigate,
}: {
  query: string;
  setQuery: (value: string) => void;
  loading: boolean;
  searchedQuery: string;
  entries: Entry[];
  onNavigate?: () => void;
}) {
  const locale = useLocale();
  const t = useTranslations("Navbar.search");
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [shortcut, setShortcut] = useState("Ctrl K");

  const ready = query.trim().length >= 2 && searchedQuery === query;
  const showPanel = open && query.trim().length >= 2 && (ready || loading);

  // Platform-specific shortcut label, and ⌘K / Ctrl+K / "/" to jump to the search field
  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform)) setShortcut("⌘K");
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((event.key === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Click outside closes the panel
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  // New results: nothing preselected
  useEffect(() => setActive(-1), [searchedQuery]);

  function go(url: string) {
    setOpen(false);
    setQuery("");
    inputRef.current?.blur();
    onNavigate?.();
    router.push(url);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      if (query) setQuery("");
      else inputRef.current?.blur();
      setOpen(false);
      return;
    }
    if (!ready || entries.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((current) => (current + 1) % entries.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => (current <= 0 ? entries.length - 1 : current - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(entries[Math.max(active, 0)].url);
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <div className="group relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-400 transition group-focus-within:text-orange-500"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls="product-search-results"
          aria-activedescendant={active >= 0 ? `product-search-${active}` : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder={t("placeholder")}
          aria-label={t("placeholder")}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="h-11 w-full rounded-full border border-gray-200 bg-gray-50 pl-11 pr-24 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 hover:border-gray-300 hover:bg-white focus:border-orange-400 focus:bg-white focus:shadow-[0_8px_30px_-12px_rgba(249,115,22,0.35)] focus:ring-4 focus:ring-orange-100 [&::-webkit-search-cancel-button]:hidden"
        />
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {loading && <Loader2 className="h-4 w-4 animate-spin text-orange-500" aria-hidden="true" />}
          {query ? (
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              aria-label={t("clear")}
              className="grid h-8 w-8 place-items-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <kbd className="pointer-events-none hidden rounded-md border border-gray-200 bg-white px-1.5 py-0.5 font-sans text-[11px] font-medium text-gray-400 shadow-sm md:inline-block">
              {shortcut}
            </kbd>
          )}
        </div>
      </div>

      {showPanel && (
        <div
          id="product-search-results"
          role="listbox"
          aria-label={t("resultsTitle")}
          className="absolute left-0 right-0 top-full z-50 mt-2 min-w-[420px] overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl shadow-gray-900/10 ring-1 ring-black/5"
        >
          {!ready ? (
            <ul className="space-y-1 p-2" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <li key={i} className="flex items-center gap-3 rounded-xl px-2 py-2">
                  <div className="h-12 w-12 animate-pulse rounded-lg bg-gray-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-2/3 animate-pulse rounded bg-gray-100" />
                    <div className="h-2.5 w-1/3 animate-pulse rounded bg-gray-100" />
                  </div>
                </li>
              ))}
            </ul>
          ) : entries.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-8 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gray-50 text-gray-400">
                <SearchX className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-semibold text-gray-900">{t("noResults")}</p>
              <p className="mt-1 text-sm text-gray-500">« {query.trim()} »</p>
            </div>
          ) : (
            <>
              <p className="px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-gray-400">
                {t("resultsTitle")}
              </p>
              <ul className="px-2 pb-2">
                {entries.map((entry, index) => (
                  <li key={entry.id} id={`product-search-${index}`} role="option" aria-selected={active === index}>
                    <Link
                      href={entry.url}
                      onClick={(event) => {
                        event.preventDefault();
                        go(entry.url);
                      }}
                      onMouseEnter={() => setActive(index)}
                      className={`flex items-center gap-3 rounded-xl px-2 py-2 transition ${
                        active === index ? "bg-orange-50" : "hover:bg-gray-50"
                      }`}
                    >
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-gray-100 bg-white">
                        <Image src={entry.img || "/images/box.png"} alt="" fill sizes="144px" className="object-contain p-1" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-sm font-medium text-gray-900">{highlight(entry.name, query)}</p>
                        <p className="truncate text-xs text-gray-500">
                          {[entry.cat, entry.sub].filter(Boolean).join(" › ")}
                          {entry.reference && (
                            <span className="ml-2 text-gray-400">
                              {t("reference")} {highlight(entry.reference, query)}
                            </span>
                          )}
                        </p>
                      </div>
                      <Price
                        exclVat={entry.price}
                        className="shrink-0 text-right text-sm font-semibold text-gray-900"
                        labelClassName="block text-[10px] font-normal text-gray-400"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}

          <div className="flex items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/80 px-4 py-2.5">
            <Link
              href={`/${locale}/categories`}
              onClick={(event) => {
                event.preventDefault();
                go(`/${locale}/categories`);
              }}
              className="group inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700 hover:text-orange-800"
            >
              {t("browseAll")}
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
            {ready && entries.length > 0 && (
              <p className="hidden items-center gap-3 text-[11px] text-gray-400 lg:flex">
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-gray-200 bg-white px-1 font-sans">↑</kbd>
                  <kbd className="rounded border border-gray-200 bg-white px-1 font-sans">↓</kbd>
                  {t("navigateHint")}
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="inline-flex items-center rounded border border-gray-200 bg-white px-1 font-sans">
                    <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
                  </kbd>
                  {t("openHint")}
                </span>
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
