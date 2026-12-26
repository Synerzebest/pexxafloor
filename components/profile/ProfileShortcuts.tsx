"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ChevronRight, Calculator, FileText, LayoutGrid, Package, ShoppingCart } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useQuotes } from "@/context/QuoteContext";

type Shortcut = {
  key: string;
  label: string;
  icon: typeof Package;
  href?: string;
  onClick?: () => void;
  count?: number;
};

export default function ProfileShortcuts({ isPro }: { isPro: boolean }) {
  const locale = useLocale();
  const t = useTranslations("ProfilePage.shortcuts");
  const { items } = useCart();
  const { quotes, openQuoteList } = useQuotes();

  const scrollToOrders = () => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("orders")?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    window.history.replaceState(null, "", `/${locale}/profile#orders`);
  };

  const shortcuts: Shortcut[] = [
    { key: "orders", label: t("orders"), icon: Package, onClick: scrollToOrders },
    ...(isPro
      ? [{ key: "quotes", label: t("quotes"), icon: FileText, onClick: openQuoteList, count: quotes.length }]
      : []),
    { key: "quote", label: t("newQuote"), icon: Calculator, href: `/${locale}/quote` },
    { key: "cart", label: t("cart"), icon: ShoppingCart, href: `/${locale}/cart`, count: items.length },
    { key: "shop", label: t("shop"), icon: LayoutGrid, href: `/${locale}/categories` },
  ];

  const rowClass =
    "group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-gray-700 transition hover:bg-orange-50 hover:text-orange-700";

  const content = (shortcut: Shortcut) => (
    <>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gray-100 text-gray-500 transition group-hover:bg-white group-hover:text-orange-600">
        <shortcut.icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1 truncate">{shortcut.label}</span>
      {!!shortcut.count && (
        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600 tabular-nums group-hover:bg-white">
          {shortcut.count}
        </span>
      )}
      <ChevronRight className="h-4 w-4 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-orange-500" />
    </>
  );

  return (
    <nav aria-label={t("title")} className="rounded-3xl border border-gray-200 bg-white p-3 shadow-sm">
      <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-[0.16em] text-gray-400">
        {t("title")}
      </p>
      <ul>
        {shortcuts.map((shortcut) => (
          <li key={shortcut.key}>
            {shortcut.href ? (
              <Link href={shortcut.href} className={rowClass}>
                {content(shortcut)}
              </Link>
            ) : (
              <button type="button" onClick={shortcut.onClick} className={`${rowClass} cursor-pointer`}>
                {content(shortcut)}
              </button>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
