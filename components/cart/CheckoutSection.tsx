"use client";

import { packInclVatCents } from "@/lib/pricing/pack";
import { formatEuro, lineExclVatCents, lineInclVatCents } from "@/lib/pricing/vat";
import { useEffect, useState, type ReactNode } from "react";
import { Check, Loader2, Lock, MapPin, Plus, RotateCcw, ShieldCheck, Truck, X } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useLocale } from "next-intl";
import { useTranslations } from "next-intl";
import { useJsApiLoader, type Libraries } from "@react-google-maps/api";
import AddressAutocomplete from "@/components/ui/AddressAutocomplete";
import { useCartCheckout } from "@/hooks/useCartCheckout";
import Link from "next/link";
import { useCookieConsent } from "@/context/CookieConsentContext";

type CartItem =
  | {
      type: "product";
      product_id: string;
      quantity: number;
      product?: { price?: number };
    }
  | {
      type: "pack";
      id: string;
      quantity: number;
      total: number;
    };

type Props = {
  items: CartItem[];
  isPro: boolean;
  /** Left column content (cart lines), rendered above the address form */
  children?: ReactNode;
};

type AddressSelection = {
  address: string;
  postalCode: string;
  city: string;
  country: string;
};

type SavedAddress = {
  id: string;
  address: string;
  postal_code: string;
  city: string;
  country: string;
  last_used_at: string;
};

const GOOGLE_MAPS_LIBRARIES: Libraries = ["places"];


function GoogleDeliveryAddressAutocomplete({
  value,
  onChange,
  onPlaceSelected,
}: {
  value: string;
  onChange: (value: string) => void;
  onPlaceSelected: (data: AddressSelection) => void;
}) {
  const t = useTranslations("Cart");
  const { isLoaded, loadError } = useJsApiLoader({
    id: "pexxafloor-google-maps",
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "",
    libraries: GOOGLE_MAPS_LIBRARIES,
  });

  // Keep the address editable even if Google Places is temporarily unavailable.
  if (loadError) {
    return (
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t("placeholderStreet")}
        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-[15px] shadow-sm outline-none transition-all placeholder:text-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500"
      />
    );
  }

  if (!isLoaded) {
    return <div className="h-10 w-full animate-pulse rounded-xl bg-gray-100" />;
  }

  return (
    <AddressAutocomplete
      value={value}
      onChange={onChange}
      onPlaceSelected={onPlaceSelected}
    />
  );
}

function DeliveryAddressAutocomplete({
  value,
  onChange,
  onPlaceSelected,
}: {
  value: string;
  onChange: (value: string) => void;
  onPlaceSelected: (data: AddressSelection) => void;
}) {
  const t = useTranslations("Cart");
  const { consent, savePreferences } = useCookieConsent();

  if (consent?.externalServices) {
    return (
      <GoogleDeliveryAddressAutocomplete
        value={value}
        onChange={onChange}
        onPlaceSelected={onPlaceSelected}
      />
    );
  }

  return (
    <div>
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t("placeholderStreet")}
        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-[15px] shadow-sm outline-none transition-all placeholder:text-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
        <span>{t("addressAutocompleteDisabled")}</span>
        <button type="button" onClick={() => savePreferences(true)} className="font-semibold text-orange-700 underline underline-offset-2">
          {t("enableAddressAutocomplete")}
        </button>
      </div>
    </div>
  );
}

export default function CheckoutSection({ items, isPro, children }: Props) {
  const locale = useLocale();
  const t = useTranslations("Cart");
  const [creditBalanceCents, setCreditBalanceCents] = useState(0);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState("new");
  const [saveAddress, setSaveAddress] = useState(false);

  const {
    user,
    address,
    setAddress,
    postalCode,
    setPostalCode,
    city,
    setCity,
    country,
    setCountry,
    isAddressValid,
  } = useCartCheckout();

  // Everything in cents, line by line (unit price × quantity), exactly as Stripe charges it,
  // so gross − discount = net and the TVAC total is the amount paid
  const lines = items.map((i: any) =>
    i.type === "pack"
      ? {
          quantity: Number(i.quantity || 1),
          finalUnit: Number(i.total || 0),
          // base_total: retail price before the PRO discount (sent by /api/cart/pricing)
          baseUnit: Number(i.base_total ?? i.total ?? 0),
          // A pack's TVAC is the sum of its TVAC lines, exactly as sent to Stripe
          finalUnitInclVatCents: packInclVatCents(i.products || [], i.quantities) as number | undefined,
        }
      : {
          quantity: Number(i.quantity || 0),
          finalUnit: Number(i.unit_price ?? i.product?.price ?? 0),
          baseUnit: Number(i.base_price ?? i.product?.price ?? 0),
          finalUnitInclVatCents: undefined as number | undefined,
        }
  );
  const baseTotalCents = lines.reduce((sum, l) => sum + lineExclVatCents(l.baseUnit, l.quantity), 0);
  const finalTotalCents = lines.reduce((sum, l) => sum + lineExclVatCents(l.finalUnit, l.quantity), 0);
  const finalTotalTVACCents = lines.reduce(
    (sum, l) =>
      sum + (l.finalUnitInclVatCents != null ? l.finalUnitInclVatCents * l.quantity : lineInclVatCents(l.finalUnit, l.quantity)),
    0
  );
  const itemCount = items.length;
  const baseTotal = baseTotalCents / 100;
  const finalTotal = finalTotalCents / 100;
  const discountTotal = (baseTotalCents - finalTotalCents) / 100;

  const hasDiscount = isPro && baseTotal > finalTotal;
  const creditAppliedCents =
    isPro && creditBalanceCents > 0
      ? Math.min(creditBalanceCents, Math.max(0, finalTotalTVACCents - 50))
      : 0;
  const displayedTotalTVAC = Math.max(0, finalTotalTVACCents - creditAppliedCents) / 100;

  useEffect(() => {
    if (!user || !isPro) {
      setCreditBalanceCents(0);
      return;
    }

    let cancelled = false;

    fetch("/api/pro-credit", { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(await response.text());
        return response.json() as Promise<{ balanceCents: number }>;
      })
      .then((data) => {
        if (!cancelled) setCreditBalanceCents(Number(data.balanceCents || 0));
      })
      .catch((error) => {
        console.error("Impossible de charger le crédit PRO:", error);
      });

    return () => {
      cancelled = true;
    };
  }, [user, isPro]);

  useEffect(() => {
    if (!user) {
      setSavedAddresses([]);
      setSelectedAddressId("new");
      return;
    }

    let cancelled = false;
    fetch("/api/shipping-addresses", { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(await response.text());
        return response.json() as Promise<SavedAddress[]>;
      })
      .then((data) => {
        if (!cancelled) setSavedAddresses(data);
      })
      .catch((error) => {
        // Le checkout reste utilisable si la table n'a pas encore été installée.
        console.error("Impossible de charger les adresses enregistrées:", error);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  function selectSavedAddress(id: string) {
    setSelectedAddressId(id);
    setSaveAddress(false);
    if (id === "new") {
      setAddress("");
      setPostalCode("");
      setCity("");
      setCountry("");
      return;
    }

    const saved = savedAddresses.find((item) => item.id === id);
    if (!saved) return;
    setAddress(saved.address);
    setPostalCode(saved.postal_code);
    setCity(saved.city);
    setCountry(saved.country);
  }

  function markAddressAsNew() {
    if (selectedAddressId !== "new") {
      setSelectedAddressId("new");
      setSaveAddress(false);
    }
  }

  async function deleteSelectedAddress() {
    if (selectedAddressId === "new") return;
    const id = selectedAddressId;
    const response = await fetch(`/api/shipping-addresses?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (!response.ok) {
      toast.error(t("errors.deleteAddress"));
      return;
    }

    setSavedAddresses((current) => current.filter((item) => item.id !== id));
    selectSavedAddress("new");
  }

  async function handleCheckout() {
    if (!user || checkoutLoading) return;

    if (!isAddressValid) {
      toast.error(t("errors.address"));
      document.getElementById("delivery-address")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    try {
      setCheckoutLoading(true);

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          locale,
          items,
          shipping: { address, postalCode, city, country, locale },
          saveAddress: selectedAddressId === "new" && saveAddress,
          savedAddressId: selectedAddressId === "new" ? null : selectedAddressId,
        }),
      });

      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Checkout failed");
      }

      window.location.href = data.url;
    } catch (error) {
      console.error(error);
      toast.error(t("errors.checkout"));
      setCheckoutLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-[15px] shadow-sm outline-none transition placeholder:text-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20";
  const savedSelected = selectedAddressId !== "new";

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8 xl:gap-10">
      <div className="min-w-0 space-y-6">
        {children}

        {user && (
          <section id="delivery-address" className="scroll-mt-32 rounded-3xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2.5 text-lg font-bold text-gray-950">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-orange-50 text-orange-600">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </span>
                {t("deliveryAddressTitle")}
              </h2>
              {isAddressValid && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("addressComplete")}
                </span>
              )}
            </div>

            {/* Saved addresses as cards, plus "new address" */}
            {savedAddresses.length > 0 && (
              <div className="mt-5">
                <p className="mb-2 text-sm font-medium text-gray-700">{t("savedAddresses")}</p>
                <div role="radiogroup" aria-label={t("savedAddresses")} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {savedAddresses.map((saved) => {
                    const active = selectedAddressId === saved.id;
                    return (
                      <button
                        key={saved.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => selectSavedAddress(saved.id)}
                        className={`flex min-w-0 cursor-pointer items-start gap-3 rounded-2xl border p-3 text-left text-sm transition ${
                          active
                            ? "border-orange-400 bg-orange-50/60 ring-2 ring-orange-100"
                            : "border-gray-200 hover:border-orange-200 hover:bg-orange-50/30"
                        }`}
                      >
                        <span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border ${active ? "border-orange-600 bg-orange-600" : "border-gray-300 bg-white"}`}>
                          {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-gray-900">{saved.address}</span>
                          <span className="block truncate text-gray-500">
                            {saved.postal_code} {saved.city}
                            {saved.country ? `, ${saved.country}` : ""}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={!savedSelected}
                    onClick={() => selectSavedAddress("new")}
                    className={`flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed p-3 text-left text-sm font-medium transition ${
                      !savedSelected
                        ? "border-orange-400 bg-orange-50/60 text-orange-700 ring-2 ring-orange-100"
                        : "border-gray-300 text-gray-600 hover:border-orange-300 hover:text-orange-700"
                    }`}
                  >
                    <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {t("newAddress")}
                  </button>
                </div>
                {savedSelected && (
                  <button
                    type="button"
                    onClick={deleteSelectedAddress}
                    className="mt-2 inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-gray-400 transition hover:text-red-600"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("deleteAddress")}
                  </button>
                )}
              </div>
            )}

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">{t("fullAddress")}</label>
                <DeliveryAddressAutocomplete
                  value={address}
                  onChange={(value) => {
                    markAddressAsNew();
                    setAddress(value);
                  }}
                  onPlaceSelected={(data) => {
                    markAddressAsNew();
                    setAddress(data.address);
                    setPostalCode(data.postalCode);
                    setCity(data.city);
                    setCountry(data.country);
                  }}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_minmax(0,1fr)]">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">{t("zipCode")}</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    value={postalCode}
                    onChange={(e) => {
                      markAddressAsNew();
                      setPostalCode(e.target.value);
                    }}
                    placeholder={t("placeholderZip")}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">{t("city")}</label>
                  <input
                    type="text"
                    autoComplete="address-level2"
                    value={city}
                    onChange={(e) => {
                      markAddressAsNew();
                      setCity(e.target.value);
                    }}
                    placeholder={t("placeholderCity")}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">{t("country")}</label>
                  <input
                    type="text"
                    autoComplete="country-name"
                    value={country}
                    onChange={(e) => {
                      markAddressAsNew();
                      setCountry(e.target.value);
                    }}
                    placeholder={t("placeholderCountry")}
                    className={inputClass}
                  />
                </div>
              </div>

              {!savedSelected && (
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-gray-100 bg-gray-50 p-4">
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(event) => setSaveAddress(event.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-orange-600"
                  />
                  <span>
                    <span className="block text-sm font-medium text-gray-800">{t("saveAddress")}</span>
                    <span className="mt-1 block text-xs leading-5 text-gray-500">{t("saveAddressConsent")}</span>
                  </span>
                </label>
              )}
            </div>
          </section>
        )}
      </div>

      {/* Summary: sticky at the bottom on mobile, sticky right column on large screens */}
      <aside className="sticky bottom-0 z-10 mt-6 lg:bottom-auto lg:top-[calc(var(--navbar-height,4.5rem)+1.5rem)] lg:mt-0">
        <div className="rounded-t-3xl border border-gray-200 bg-white p-4 shadow-[0_-8px_30px_-12px_rgba(0,0,0,0.15)] sm:rounded-3xl sm:p-5 lg:p-6 lg:shadow-[0_20px_50px_-24px_rgba(0,0,0,0.25)]">
          <div className="mb-4 hidden items-baseline justify-between lg:flex">
            <h2 className="text-lg font-bold text-gray-950">{t("summaryTitle")}</h2>
            <span className="text-sm text-gray-500">{t("articleCount", { count: itemCount })}</span>
          </div>

          <dl className="w-full space-y-2 text-sm">
            {isPro ? (
              <>
                <SummaryLine label={t("grossTotalExclVat")} value={formatEuro(baseTotal, locale)} />
                <SummaryLine
                  label={t("proDiscountExclVat")}
                  value={`− ${formatEuro(discountTotal, locale)}`}
                  valueClassName={hasDiscount ? "text-emerald-600" : undefined}
                />
                <SummaryLine label={t("netTotalExclVat")} value={formatEuro(finalTotal, locale)} strong />
              </>
            ) : (
              <SummaryLine label={t("totalExclVat")} value={formatEuro(finalTotal, locale)} />
            )}
            <SummaryLine
              label={t("vatLine")}
              value={formatEuro((finalTotalTVACCents - finalTotalCents) / 100, locale)}
            />

            <div className="!my-3 border-t border-dashed border-gray-200" role="separator" />

            {creditAppliedCents > 0 && (
              <SummaryLine
                label={t("creditLine")}
                value={`− ${formatEuro(creditAppliedCents / 100, locale)}`}
                valueClassName="text-emerald-600"
              />
            )}
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-base font-semibold text-gray-900">{t("totalInclVat")}</dt>
              <dd className="text-2xl font-bold tracking-tight text-orange-600 tabular-nums sm:text-3xl">
                {formatEuro(displayedTotalTVAC, locale)}
              </dd>
            </div>
          </dl>

          <div className="mt-4 lg:mt-6">
            {!user ? (
              <>
                <p className="mb-2 text-sm text-gray-500">{t("loginRequired")}</p>
                <Link
                  href={`/${locale}/login?next=${encodeURIComponent(`/${locale}/cart`)}`}
                  className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-orange-600 px-5 text-base font-semibold text-white shadow-sm transition hover:bg-orange-700 hover:shadow-md"
                >
                  {t("loginToCheckout")}
                </Link>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleCheckout}
                  disabled={checkoutLoading}
                  aria-busy={checkoutLoading}
                  aria-disabled={!isAddressValid}
                  className={`relative flex h-12 w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-xl px-5 text-base font-semibold text-white shadow-sm transition disabled:cursor-wait ${
                    isAddressValid
                      ? "bg-gradient-to-b from-orange-500 to-orange-600 shadow-orange-600/25 hover:from-orange-600 hover:to-orange-700 hover:shadow-md"
                      : "bg-gray-300 shadow-none"
                  }`}
                >
                  {checkoutLoading && (
                    <motion.span
                      aria-hidden
                      className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                      initial={{ left: "-35%" }}
                      animate={{ left: "105%" }}
                      transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
                    />
                  )}
                  {checkoutLoading ? (
                    <Loader2 className="relative h-5 w-5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Lock className="relative h-4 w-4" aria-hidden="true" />
                  )}
                  <span className="relative">{checkoutLoading ? t("paymentLoading") : t("payment")}</span>
                </button>
                {/* Why the button is grey: one click takes the customer to the missing field */}
                {!isAddressValid && (
                  <button
                    type="button"
                    onClick={() =>
                      document.getElementById("delivery-address")?.scrollIntoView({ behavior: "smooth", block: "center" })
                    }
                    className="mt-2 flex w-full cursor-pointer items-center justify-center gap-1.5 text-xs font-medium text-gray-500 transition hover:text-orange-700"
                  >
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("addressMissing")}
                  </button>
                )}
              </>
            )}
          </div>

          {/* Reassurance (large screens: the mobile bar stays compact) */}
          <ul className="mt-5 hidden space-y-2.5 border-t border-gray-100 pt-5 text-sm text-gray-600 lg:block">
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              {t("securePayment")}
            </li>
            <li className="flex items-center gap-2.5">
              <Truck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              {t("reassurance.delivery")}
            </li>
            <li className="flex items-center gap-2.5">
              <RotateCcw className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <Link href={`/${locale}/withdrawal`} className="underline-offset-2 hover:text-orange-700 hover:underline">
                {t("reassurance.withdrawal")}
              </Link>
            </li>
          </ul>
        </div>
      </aside>
    </div>
  );
}

function SummaryLine({
  label,
  value,
  strong = false,
  valueClassName,
}: {
  label: string;
  value: string;
  strong?: boolean;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className={strong ? "font-semibold text-gray-900" : "text-gray-600"}>{label}</dt>
      <dd className={`tabular-nums ${strong ? "font-semibold text-gray-900" : "text-gray-700"} ${valueClassName ?? ""}`}>
        {value}
      </dd>
    </div>
  );
}
