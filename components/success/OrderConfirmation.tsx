"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { createBrowserClient } from "@supabase/ssr";
import {
  ArrowRight,
  Check,
  ClipboardCheck,
  Clock3,
  LayoutGrid,
  Mail,
  MapPin,
  Package,
  PackageCheck,
  Truck,
} from "lucide-react";
import { useCart, type CartItem } from "@/context/CartContext";
import { useAuth } from "@/context/AuthProvider";
import { useStoreData } from "@/context/StoreDataProvider";
import { formatEuro } from "@/lib/pricing/vat";
import { CUSTOMER_ADDRESS_EDITABLE_STATUSES } from "@/lib/orderAddress";

type Order = {
  id: string;
  status: string;
  total: number;
  items: CartItem[];
  created_at: string;
  address?: string | null;
  postal_code?: string | null;
  city?: string | null;
  country?: string | null;
};

// The order is written by the Stripe webhook, sometimes a few seconds after the redirect
const POLL_EVERY_MS = 1500;
const POLL_ATTEMPTS = 10;

const STEPS = [
  { key: "received", icon: ClipboardCheck },
  { key: "preparing", icon: Package },
  { key: "delivering", icon: Truck },
  { key: "delivered", icon: PackageCheck },
] as const;

export default function OrderConfirmation({ sessionId }: { sessionId: string | null }) {
  const locale = useLocale();
  const t = useTranslations("Success");
  const tc = useTranslations("Common");
  const { clearCart } = useCart();
  const { user } = useAuth();
  const { getPackImage, getPackName } = useStoreData();
  const supabase = useMemo(
    () =>
      createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!),
    []
  );
  const [order, setOrder] = useState<Order | null>(null);
  const [lookup, setLookup] = useState<"loading" | "found" | "pending">(sessionId ? "loading" : "pending");

  // Paid: the cart is done
  useEffect(() => {
    clearCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout>;

    const load = async () => {
      attempts += 1;
      const { data } = await supabase
        .from("orders")
        .select("*")
        .eq("stripe_session_id", sessionId)
        .maybeSingle();
      if (cancelled) return;
      if (data) {
        setOrder(data as Order);
        setLookup("found");
      } else if (attempts < POLL_ATTEMPTS) {
        timer = setTimeout(load, POLL_EVERY_MS);
      } else {
        setLookup("pending");
      }
    };

    void load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [sessionId, supabase]);

  const orderNumber = order ? `#${order.id.slice(0, 8).toUpperCase()}` : null;
  const address = order
    ? [order.address, [order.postal_code, order.city].filter(Boolean).join(" "), order.country].filter(Boolean).join(", ")
    : "";
  const addressEditable = order ? CUSTOMER_ADDRESS_EDITABLE_STATUSES.includes(order.status.toLowerCase()) : false;
  const itemCount = order?.items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0) ?? 0;

  return (
    <main className="relative overflow-hidden bg-gradient-to-b from-emerald-50/70 via-white to-white pb-24 pt-[calc(var(--navbar-height,5rem)+3rem)]">
      <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-emerald-200/30 blur-3xl" />

      <div className="relative mx-auto max-w-5xl px-4 sm:px-6">
        {/* Hero */}
        <header className="text-center">
          <div className="relative mx-auto h-20 w-20">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((index) => (
              <motion.span
                key={index}
                aria-hidden
                className={`absolute left-1/2 top-1/2 h-2 w-2 rounded-full ${index % 2 ? "bg-orange-400" : "bg-emerald-400"}`}
                initial={{ x: "-50%", y: "-50%", opacity: 0, scale: 0.4 }}
                animate={{
                  x: `calc(-50% + ${Math.cos((index * Math.PI) / 4) * 58}px)`,
                  y: `calc(-50% + ${Math.sin((index * Math.PI) / 4) * 58}px)`,
                  opacity: [0, 1, 0],
                  scale: [0.4, 1, 0.6],
                }}
                transition={{ duration: 0.9, delay: 0.35, ease: "easeOut" }}
              />
            ))}
            <motion.div
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 15 }}
              className="grid h-20 w-20 place-items-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/30"
            >
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: "spring", stiffness: 300 }}>
                <Check className="h-10 w-10" strokeWidth={3} aria-hidden="true" />
              </motion.span>
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">{t("eyebrow")}</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-950 sm:text-4xl">{t("title")}</h1>
            <p className="mx-auto mt-3 max-w-xl text-base leading-7 text-gray-600">{t("text")}</p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm">
              {orderNumber ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 font-semibold text-gray-900 shadow-sm ring-1 ring-gray-200">
                  {tc("orderNumber")} {orderNumber}
                </span>
              ) : lookup === "loading" ? (
                <span className="h-8 w-40 animate-pulse rounded-full bg-gray-100" />
              ) : null}
              {user?.email && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-gray-600 shadow-sm ring-1 ring-gray-200">
                  <Mail className="h-4 w-4 text-orange-500" aria-hidden="true" />
                  {t.rich("emailSent", { email: () => <span className="font-medium text-gray-900">{user.email}</span> })}
                </span>
              )}
            </div>
          </motion.div>
        </header>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start"
        >
          {/* Order summary */}
          <section className="min-w-0 rounded-3xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-gray-950">{t("summaryTitle")}</h2>
              {order && <span className="text-sm text-gray-500">{tc("itemCount", { count: itemCount })}</span>}
            </div>

            {lookup === "loading" ? (
              <div className="mt-5 space-y-3" aria-label={t("loading")}>
                {[0, 1, 2].map((row) => (
                  <div key={row} className="flex items-center gap-3">
                    <div className="h-14 w-14 animate-pulse rounded-xl bg-gray-100" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-2/3 animate-pulse rounded bg-gray-100" />
                      <div className="h-3 w-1/4 animate-pulse rounded bg-gray-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : !order ? (
              <div className="mt-4 flex items-start gap-3 rounded-2xl bg-gray-50 p-4 text-sm leading-6 text-gray-600">
                <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-orange-500" aria-hidden="true" />
                <p>{t("pending")}</p>
              </div>
            ) : (
              <>
                <ul className="mt-4 divide-y divide-gray-100">
                  {order.items.map((item, index) => {
                    const isPack = item.type === "pack";
                    const image = isPack
                      ? getPackImage(item.slug)
                      : item.product?.image || item.image || "/images/box.png";
                    const name = isPack
                      ? item.names?.[locale as "fr"] || getPackName(item.slug, locale)
                      : item.product?.name || item.name || tc("product");
                    return (
                      <li key={`${isPack ? item.id : item.product_id}-${index}`} className="flex items-center gap-4 py-3">
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-gray-50 ring-1 ring-gray-100">
                          {image && (
                            <Image
                              src={image}
                              alt=""
                              fill
                              sizes="112px"
                              className={isPack ? "object-cover" : "object-contain p-1"}
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-gray-900">{name}</p>
                          <p className="mt-0.5 text-xs text-gray-500">
                            {isPack
                              ? `${item.surface} m² · ${tc("installationSpacing")} ${item.pasDePose} cm · ${item.tuyauType}`
                              : `${tc("quantityShort")} ${item.quantity}`}
                          </p>
                        </div>
                        {isPack && Number(item.quantity) > 1 && (
                          <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">
                            × {item.quantity}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-2 flex items-end justify-between border-t border-gray-100 pt-4">
                  <span className="text-sm font-medium text-gray-600">{t("totalPaid")}</span>
                  <span className="text-right">
                    <span className="block text-2xl font-bold tracking-tight text-gray-950 tabular-nums">
                      {formatEuro(Number(order.total), locale)}
                    </span>
                    <span className="text-xs text-gray-500">{tc("totalInclVat")}</span>
                  </span>
                </div>
              </>
            )}
          </section>

          <aside className="min-w-0 space-y-6">
            {/* Delivery */}
            {order && address && (
              <section className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm">
                <h2 className="flex items-center gap-2 text-sm font-bold text-gray-950">
                  <MapPin className="h-4 w-4 text-orange-500" aria-hidden="true" />
                  {tc("deliveryAddress")}
                </h2>
                <p className="mt-2 break-words text-sm leading-6 text-gray-600">{address}</p>
                {addressEditable && (
                  <Link
                    href={`/${locale}/profile?editAddress=${order.id}`}
                    className="mt-2 inline-block text-sm font-semibold text-orange-600 hover:text-orange-700"
                  >
                    {tc("editAddress")}
                  </Link>
                )}
              </section>
            )}

            {/* What happens next */}
            <section className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-bold text-gray-950">{t("nextTitle")}</h2>
              <ol className="mt-4">
                {STEPS.map(({ key, icon: Icon }, index) => {
                  const done = index === 0;
                  return (
                    <li key={key} className="relative flex gap-3 pb-5 last:pb-0">
                      {index < STEPS.length - 1 && (
                        <span aria-hidden className={`absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 ${done ? "bg-emerald-200" : "bg-gray-200"}`} />
                      )}
                      <span
                        className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ring-1 ${
                          done ? "bg-emerald-500 text-white ring-emerald-500" : "bg-white text-gray-400 ring-gray-200"
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="pt-1">
                        <span className={`block text-sm font-semibold ${done ? "text-gray-950" : "text-gray-700"}`}>
                          {t(`steps.${key}.title`)}
                        </span>
                        <span className="mt-0.5 block text-xs leading-5 text-gray-500">{t(`steps.${key}.text`)}</span>
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>
          </aside>
        </motion.div>

        {/* Actions */}
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href={`/${locale}/profile#orders`}
            className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-orange-600/20 transition hover:bg-orange-700"
          >
            {t("check_order")}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
          <Link
            href={`/${locale}/categories`}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-6 py-3 text-sm font-semibold text-gray-800 shadow-sm transition hover:bg-gray-50"
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            {t("continueShopping")}
          </Link>
        </div>
      </div>
    </main>
  );
}
