"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  ChevronDown,
  Clock3,
  PauseCircle,
  PencilLine,
  Wallet,
  XCircle,
} from "lucide-react";
import { formatEuro } from "@/lib/pricing/vat";
import type { ProApplication } from "@/types/ProApplicationType";

type Status = ProApplication["status"];

const STATUS_KEYS: Record<Status, string> = {
  PENDING: "pending",
  IN_REVIEW: "inReview",
  VERIFIED: "verified",
  REJECTED: "rejected",
  SUSPENDED: "suspended",
  REVISION: "revision",
};

const STATUS_STYLES: Record<Status, { badge: string; icon: typeof Clock3 }> = {
  PENDING: { badge: "bg-amber-50 text-amber-700 ring-amber-200", icon: Clock3 },
  IN_REVIEW: { badge: "bg-blue-50 text-blue-700 ring-blue-200", icon: Clock3 },
  VERIFIED: { badge: "bg-emerald-50 text-emerald-700 ring-emerald-200", icon: BadgeCheck },
  REJECTED: { badge: "bg-red-50 text-red-700 ring-red-200", icon: XCircle },
  SUSPENDED: { badge: "bg-gray-100 text-gray-700 ring-gray-200", icon: PauseCircle },
  REVISION: { badge: "bg-violet-50 text-violet-700 ring-violet-200", icon: PencilLine },
};

export default function ProStatusCard({
  isPro,
  application,
}: {
  isPro: boolean;
  application: ProApplication | null;
}) {
  const locale = useLocale();
  const t = useTranslations("ProfilePage.pro");
  const ts = useTranslations("ProApplicationCard");

  if (isPro) return <ActivePro application={application} />;

  // No request yet: invitation to apply
  if (!application) {
    return (
      <section className="overflow-hidden rounded-3xl border border-orange-200 bg-gradient-to-br from-orange-50 via-white to-white p-6 shadow-sm">
        <div className="grid h-11 w-11 place-items-center rounded-xl bg-orange-100 text-orange-600">
          <Briefcase className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-gray-950">{t("ctaTitle")}</h2>
        <p className="mt-1.5 text-sm leading-6 text-gray-600">{t("ctaDesc")}</p>
        <Link
          href={`/${locale}/pro`}
          className="group mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700"
        >
          {t("ctaButton")}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </section>
    );
  }

  const { badge, icon: Icon } = STATUS_STYLES[application.status] ?? STATUS_STYLES.PENDING;
  const statusKey = STATUS_KEYS[application.status] ?? "pending";

  return (
    <section className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gray-400">
            {t("applicationTitle")}
          </p>
          <h2 className="mt-1 truncate text-lg font-bold text-gray-950">{application.company_name}</h2>
        </div>
        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${badge}`}>
          <Icon className="h-3.5 w-3.5" />
          {ts(`statuses.${statusKey}`)}
        </span>
      </div>

      <p className="mt-4 rounded-2xl bg-gray-50 px-4 py-3 text-sm leading-6 text-gray-600">
        {t(`hints.${statusKey}`)}
      </p>
      <p className="mt-3 text-xs text-gray-400">
        {t("submittedOn", {
          date: new Date(application.created_at).toLocaleDateString(locale, {
            day: "2-digit",
            month: "long",
            year: "numeric",
          }),
        })}
      </p>

      <ApplicationDetails application={application} />
    </section>
  );
}

function ActivePro({ application }: { application: ProApplication | null }) {
  const locale = useLocale();
  const t = useTranslations("ProfilePage.pro");
  const [balanceCents, setBalanceCents] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/pro-credit", { credentials: "include", cache: "no-store" })
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then((data: { balanceCents: number }) => {
        if (!cancelled) setBalanceCents(Number(data.balanceCents || 0));
      })
      .catch(() => {
        if (!cancelled) setBalanceCents(0);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm">
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white">
        <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-emerald-400/20 blur-2xl" />
        <span className="relative inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-inset ring-emerald-400/30">
          <BadgeCheck className="h-3.5 w-3.5" />
          {t("activeTitle")}
        </span>
        {application?.company_name && (
          <p className="relative mt-3 truncate text-lg font-bold">{application.company_name}</p>
        )}
        <p className="relative mt-1 text-sm leading-6 text-slate-300">{t("activeDesc")}</p>
      </div>

      <div className="flex items-center gap-4 p-6">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
          <Wallet className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-gray-500">{t("credit")}</p>
          {balanceCents === null ? (
            <div className="mt-1 h-7 w-24 animate-pulse rounded-lg bg-gray-100" />
          ) : (
            <p className="text-2xl font-bold tracking-tight text-gray-950 tabular-nums">
              {formatEuro(balanceCents / 100, locale)}
            </p>
          )}
          <p className="mt-0.5 text-xs text-gray-400">{t("creditHint")}</p>
        </div>
      </div>

      {application && (
        <div className="border-t border-gray-100 px-6 pb-5">
          <ApplicationDetails application={application} />
        </div>
      )}
    </section>
  );
}

function ApplicationDetails({ application }: { application: ProApplication }) {
  const t = useTranslations("ProfilePage.pro");
  const ts = useTranslations("ProApplicationCard");

  const rows: [string, string | null | undefined][] = [
    [ts("name"), [application.first_name, application.last_name].filter(Boolean).join(" ")],
    [ts("email"), application.email],
    [ts("phone"), application.phone],
    ["WhatsApp", application.whatsapp],
    [ts("businessType"), application.business_type],
    [t("vat"), application.vat],
    [
      ts("address"),
      [
        application.address_line1,
        application.address_line2,
        [application.postcode, application.town].filter(Boolean).join(" "),
        application.county,
      ]
        .filter(Boolean)
        .join(", "),
    ],
  ];

  return (
    <details className="group mt-4">
      <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-gray-700 hover:text-orange-600 [&::-webkit-details-marker]:hidden">
        {t("details")}
        <ChevronDown className="h-4 w-4 text-gray-400 transition-transform group-open:rotate-180" />
      </summary>
      <dl className="mt-3 space-y-2.5 text-sm">
        {rows
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="grid grid-cols-[110px_minmax(0,1fr)] gap-3">
              <dt className="text-gray-400">{label}</dt>
              <dd className="break-words text-gray-800">{value}</dd>
            </div>
          ))}
      </dl>
    </details>
  );
}
