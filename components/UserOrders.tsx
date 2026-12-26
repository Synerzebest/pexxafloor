"use client";

import { packInclVatCents } from "@/lib/pricing/pack";
import { toast } from "sonner";
import { CUSTOMER_ADDRESS_EDITABLE_STATUSES } from "@/lib/orderAddress";
import { isOrderPaid } from "@/types/OrderType";
import { formatEuro } from "@/lib/pricing/vat";
import { Price } from "@/components/ui/Price";
import { useEffect, useMemo, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Box,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  CreditCard,
  Clock3,
  Home,
  PackageCheck,
  ShoppingBag,
  Truck,
  XCircle,
} from "lucide-react";
import type { CartItem } from "@/context/CartContext";
import type { PackProduct } from "@/types/PackProductType";
import { useLocale, useTranslations } from "next-intl";
import { useStoreData } from "@/context/StoreDataProvider";

type Order = {
  id: string;
  status: string;
  total: number;
  items: CartItem[];
  created_at: string;
  paid_at?: string | null;
  stripe_session_id?: string | null;
  address?: string | null;
  postal_code?: string | null;
  city?: string | null;
  country?: string | null;
};

const statusStyles: Record<string, string> = {
  paid: "bg-gray-50 text-gray-700 ring-gray-200",
  preparing: "bg-amber-50 text-amber-700 ring-amber-200",
  verification: "bg-amber-50 text-amber-700 ring-amber-200",
  packed: "bg-blue-50 text-blue-700 ring-blue-200",
  ready: "bg-cyan-50 text-cyan-700 ring-cyan-200",
  delivering: "bg-violet-50 text-violet-700 ring-violet-200",
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-red-50 text-red-700 ring-red-200",
};

function PaymentBadge({ paid, label }: { paid: boolean; label: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${
        paid ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-red-50 text-red-700 ring-red-200"
      }`}
    >
      {paid ? <CreditCard className="h-3.5 w-3.5" /> : <CircleAlert className="h-3.5 w-3.5" />}
      {label}
    </span>
  );
}

function StatusIcon({ status }: { status: string }) {
  const className = "h-3.5 w-3.5";
  if (status === "cancelled") return <XCircle className={className} />;
  if (status === "preparing" || status === "verification") return <Clock3 className={className} />;
  if (status === "packed" || status === "ready") return <PackageCheck className={className} />;
  if (status === "delivering") return <Truck className={className} />;
  return <CheckCircle2 className={className} />;
}

export default function UserOrders() {
  const { getPackImage, getPackName } = useStoreData();
  const locale = useLocale();
  const tc = useTranslations("Common");
  const supabase = useMemo(
    () =>
      createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      ),
    []
  );
  const [orders, setOrders] = useState<Order[]>([]);
  // ?editAddress=<order id>, from the "change your delivery address" link in order emails
  const [addressOrderId, setAddressOrderId] = useState<string | null>(null);

  // /profile#orders (user menu): the browser would jump; glide from the top instead
  useEffect(() => {
    if (window.location.hash !== "#orders") return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    const timer = setTimeout(() => {
      document.getElementById("orders")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 150);
    return () => clearTimeout(timer);
  }, []);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function fetchOrders() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        if (mounted) {
          setOrders([]);
          setLoading(false);
        }
        return;
      }

      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (!error && data && mounted) setOrders(data as Order[]);
      if (mounted) setLoading(false);
    }

    fetchOrders();
    const { data: subscription } = supabase.auth.onAuthStateChange(fetchOrders);
    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [supabase]);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("editAddress");
    if (!requested || !orders.some((order) => order.id === requested)) return;
    setAddressOrderId(requested);
    document.getElementById(`order-${requested}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [orders]);

  const statusLabel = (status: string) => {
    const knownStatuses = ["paid", "preparing", "verification", "packed", "ready", "delivering", "delivered", "cancelled"];
    return knownStatuses.includes(status) ? tc(`orderStatus.${status}`) : status;
  };

  return (
    // #orders: target of the "My orders" link in the user menu (offset for the fixed navbar)
    <section id="orders" className="mx-auto max-w-5xl scroll-mt-32">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-600">
            PexxaFloor
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-gray-950 sm:text-3xl">
            {tc("myOrders")}
          </h2>
        </div>
        {!loading && orders.length > 0 && (
          <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
            {tc("orderCount", { count: orders.length })}
          </span>
        )}
      </div>

      {loading ? (
        <div className="space-y-4" aria-label={tc("loadingOrders")}>
          {[0, 1].map((item) => (
            <div key={item} className="h-40 animate-pulse rounded-2xl border border-gray-100 bg-gray-50" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-gray-200 bg-gray-50/70 px-6 py-12 text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white text-orange-500 shadow-sm ring-1 ring-gray-100">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <h3 className="mt-5 text-lg font-semibold text-gray-900">{tc("noOrders")}</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
            {tc("noOrdersDescription")}
          </p>
          <Link href={`/${locale}`} className="group mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gray-950 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600">
            <Home className="h-4 w-4" />
            {tc("backHome")}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const status = order.status.toLowerCase();
            return (
              <article key={order.id} id={`order-${order.id}`} className="scroll-mt-32 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:border-gray-300 hover:shadow-md">
                <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-600">
                      <Box className="h-6 w-6" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-950">
                        {tc("orderFrom", { date: new Date(order.created_at).toLocaleDateString(locale, { day: "2-digit", month: "long", year: "numeric" }) })}
                      </p>
                      <p className="mt-1 truncate text-xs text-gray-400">
                        {tc("orderNumber")} #{order.id.slice(0, 8).toUpperCase()}
                      </p>
                    </div>
                  </div>
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 sm:flex-nowrap sm:justify-end">
                    {/* Fulfilment status and payment are independent */}
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${statusStyles[status] || "bg-gray-50 text-gray-600 ring-gray-200"}`}>
                        <StatusIcon status={status} />
                        {statusLabel(status)}
                      </span>
                      <PaymentBadge paid={isOrderPaid(order)} label={tc(`paymentStatus.${isOrderPaid(order) ? "paid" : "unpaid"}`)} />
                    </div>
                    {/* Amount actually paid: always VAT included, for every customer */}
                    <p className="text-right">
                      <span className="block text-xl font-bold tracking-tight text-gray-950 tabular-nums">
                        {formatEuro(Number(order.total), locale)}
                      </span>
                      <span className="text-xs font-medium text-gray-500">{tc("totalInclVat")}</span>
                    </p>
                  </div>
                </div>

                <OrderAddress
                  order={order}
                  autoOpen={addressOrderId === order.id}
                  onSaved={(saved) =>
                    setOrders((current) => current.map((o) => (o.id === order.id ? { ...o, ...saved } : o)))
                  }
                />

                <details className="group border-t border-gray-100">
                  <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 sm:px-6 [&::-webkit-details-marker]:hidden">
                    <span>{tc("viewItems")} · {tc("itemCount", { count: order.items.length })}</span>
                    <ChevronDown className="h-4 w-4 text-gray-400 transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="space-y-3 bg-gray-50/70 px-4 pb-4 pt-1 sm:px-6 sm:pb-6">
                    {order.items.map((item, index) =>
                      item.type === "pack" ? (
                        <div key={`${item.id}-${index}`} className="rounded-xl border border-gray-100 bg-white p-4">
                          <div className="flex items-center gap-4">
                            {getPackImage(item.slug) ? (
                              <Image src={getPackImage(item.slug)!} alt={getPackName(item.slug, locale)} width={72} height={72} sizes="216px" className="h-16 w-16 shrink-0 rounded-xl bg-gray-50 object-cover" />
                            ) : (
                              <div className="h-16 w-16 shrink-0 animate-pulse rounded-xl bg-gray-100" />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <p className="font-semibold text-gray-900">{item.names?.[locale as "fr"] || getPackName(item.slug, locale)}</p>
                                  <p className="mt-1 text-xs text-gray-500">{item.surface} m² · {tc("installationSpacing")} {item.pasDePose} cm · {item.tuyauType}</p>
                                </div>
                                <Price exclVat={item.total} quantity={item.quantity} inclVatCents={packInclVatCents(item.products || [], item.quantities)} className="shrink-0 text-right font-semibold text-gray-900" labelClassName="block text-xs font-normal text-gray-500" />
                              </div>
                            </div>
                          </div>
                          <div className="mt-4 border-t border-gray-100 pt-3">
                            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">{tc("includedProducts")}</p>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {item.products?.map((product: PackProduct) => (
                                <div key={product.id} className="flex items-center gap-3 rounded-lg bg-gray-50 p-2.5">
                                  <Image src={product.image || "/images/box.png"} alt={product.description} width={44} height={44} className="h-11 w-11 shrink-0 rounded-lg bg-white object-contain" />
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-medium text-gray-700">{product.description}</p>
                                    <p className="mt-0.5 text-xs text-gray-400">{tc("quantityShort")} {item.quantities?.[product.id] ?? 1}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div key={`${item.product_id}-${index}`} className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white p-4">
                          <Image src={item.product?.image || item.image || "/images/box.png"} alt={item.product?.name || item.name || tc("product")} width={64} height={64} className="h-16 w-16 shrink-0 rounded-xl bg-gray-50 object-contain" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold text-gray-900">{item.product?.name || item.name || tc("product")}</p>
                            <p className="mt-1 text-sm text-gray-500">{tc("quantityShort")} {item.quantity}</p>
                          </div>
                          <Price exclVat={item.product?.price ?? item.price ?? 0} quantity={item.quantity} className="shrink-0 text-right font-semibold text-gray-900" labelClassName="block text-xs font-normal text-gray-500" />
                        </div>
                      )
                    )}
                  </div>
                </details>
              </article>
            );
          })}
        </div>
      )}

    </section>
  );
}

type SavedAddress = Pick<Order, "address" | "postal_code" | "city" | "country">;

// Delivery address of an order, editable by the customer until the order leaves the warehouse
function OrderAddress({
  order,
  autoOpen,
  onSaved,
}: {
  order: Order;
  autoOpen: boolean;
  onSaved: (address: SavedAddress) => void;
}) {
  const tc = useTranslations("Common");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ address: "", postal_code: "", city: "", country: "" });
  const editable = CUSTOMER_ADDRESS_EDITABLE_STATUSES.includes(order.status.toLowerCase());
  const line = [order.address, [order.postal_code, order.city].filter(Boolean).join(" "), order.country]
    .filter(Boolean)
    .join(", ");

  const open = () => {
    setForm({
      address: order.address || "",
      postal_code: order.postal_code || "",
      city: order.city || "",
      country: order.country || "",
    });
    setEditing(true);
  };

  useEffect(() => {
    if (autoOpen && editable) open();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpen]);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/address`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error);
      onSaved(json.order);
      setEditing(false);
      toast.success(tc("addressSaved"));
    } catch {
      toast.error(tc("addressError"));
    } finally {
      setSaving(false);
    }
  };

  if (order.status.toLowerCase() === "cancelled") return null;

  const input = (key: keyof typeof form, label: string, className = "") => (
    <label className={`block ${className}`}>
      <span className="text-xs text-gray-500">{label}</span>
      <input
        value={form[key]}
        onChange={(e) => setForm((current) => ({ ...current, [key]: e.target.value }))}
        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
      />
    </label>
  );

  return (
    <div className="border-t border-gray-100 px-5 py-3 text-sm sm:px-6">
      {editing ? (
        <div className="space-y-3">
          {input("address", tc("addressStreet"))}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[140px_minmax(0,1fr)_minmax(0,1fr)]">
            {input("postal_code", tc("addressPostalCode"))}
            {input("city", tc("addressCity"))}
            {input("country", tc("addressCountry"))}
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(false)} className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
              {tc("cancelEdit")}
            </button>
            <button
              type="button"
              onClick={save}
              disabled={saving || Object.values(form).some((value) => !value.trim())}
              className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
            >
              {tc("saveAddress")}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="min-w-0 break-words text-gray-600">
            <span className="font-medium text-gray-900">{tc("deliveryAddress")} :</span> {line || "—"}
          </p>
          {editable ? (
            <button type="button" onClick={open} className="text-sm font-semibold text-orange-600 hover:text-orange-700">
              {tc("editAddress")}
            </button>
          ) : order.status.toLowerCase() !== "delivered" ? (
            <p className="text-xs text-gray-400">{tc("addressLocked")}</p>
          ) : null}
        </div>
      )}
    </div>
  );
}
