"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Loader2, MapPin, Trash2 } from "lucide-react";

type SavedAddress = {
  id: string;
  address: string;
  postal_code: string;
  city: string;
  country: string;
};

// Addresses remembered at checkout ("save this address"), deletable here
export default function SavedAddresses() {
  const t = useTranslations("ProfilePage.addresses");
  const [addresses, setAddresses] = useState<SavedAddress[] | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/shipping-addresses", { credentials: "include", cache: "no-store" })
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then((data: SavedAddress[]) => {
        if (!cancelled) setAddresses(data);
      })
      .catch(() => {
        if (!cancelled) setAddresses([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Two-step delete: the confirmation resets on its own after a few seconds
  useEffect(() => {
    if (!confirmId) return;
    const timer = setTimeout(() => setConfirmId(null), 4000);
    return () => clearTimeout(timer);
  }, [confirmId]);

  const remove = async (id: string) => {
    if (confirmId !== id) {
      setConfirmId(id);
      return;
    }
    setDeletingId(id);
    try {
      const response = await fetch(`/api/shipping-addresses?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) throw new Error(String(response.status));
      setAddresses((current) => current?.filter((item) => item.id !== id) ?? null);
      toast.success(t("deleted"));
    } catch {
      toast.error(t("deleteError"));
    } finally {
      setDeletingId(null);
      setConfirmId(null);
    }
  };

  return (
    <section className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-gray-950">{t("title")}</h2>
        {!!addresses?.length && (
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600 tabular-nums">
            {addresses.length}
          </span>
        )}
      </div>

      {addresses === null ? (
        <div className="mt-4 space-y-2">
          {[0, 1].map((item) => (
            <div key={item} className="h-14 animate-pulse rounded-xl bg-gray-50" />
          ))}
        </div>
      ) : addresses.length === 0 ? (
        <p className="mt-3 text-sm leading-6 text-gray-500">{t("empty")}</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {addresses.map((item) => {
            const confirming = confirmId === item.id;
            const deleting = deletingId === item.id;
            return (
              <li key={item.id} className="flex items-start gap-3 rounded-xl border border-gray-100 bg-gray-50/70 p-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-medium text-gray-900">{item.address}</p>
                  <p className="truncate text-gray-500">
                    {[item.postal_code, item.city].filter(Boolean).join(" ")}
                    {item.country ? `, ${item.country}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => remove(item.id)}
                  disabled={deleting}
                  aria-label={t("delete")}
                  title={t("delete")}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition disabled:cursor-wait ${
                    confirming
                      ? "bg-red-600 text-white hover:bg-red-700"
                      : "text-gray-400 hover:bg-red-50 hover:text-red-600"
                  }`}
                >
                  {deleting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  {confirming && !deleting && t("confirm")}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
