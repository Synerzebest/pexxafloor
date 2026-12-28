"use client";

import { useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { ArrowLeft, ArrowRight, Briefcase, Share2, UserRound, X } from "lucide-react";
import { useTranslations } from "next-intl";
import type { PackQuoteDraft } from "@/context/QuoteContext";
import { sanitizeForPDF as s } from "@/utils/sanitize";
import { useStoreData } from "@/context/StoreDataProvider";
import {
  buildQuotePdf,
  LOGO_RATIO,
  PACK_PHOTO_RATIO,
  THUMB_MM,
  type QuotePricing,
} from "@/lib/quotes/quotePdf";

type SharePricing = QuotePricing;

type ShareMode = "pro" | "customer" | "guest";

type Props = {
  open: boolean;
  draft: PackQuoteDraft;
  isPro: boolean;
  /** Save date of the linked quote, shown in the header */
  quoteDate?: string;
  onClose: () => void;
};

type GuestPdfLabels = {
  title: string;
  product: string;
  quantity: string;
  totalExclVat: string;
  totalInclVat: string;
};

const LOGO_URL = "/images/pexxafloor-logo.png"; // jsPDF cannot embed SVG; 2400 x 415 px

/**
 * Redraws an image as a white-background square JPEG: jsPDF only embeds PNG/JPEG,
 * and catalog images may be WebP or have transparency. Returns null if it cannot load.
 */
function loadImageAsJpeg(url: string, sizePx = 160): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = sizePx;
        canvas.height = sizePx;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, sizePx, sizePx);
        const scale = Math.min(sizePx / img.width, sizePx / img.height);
        const width = img.width * scale;
        const height = img.height * scale;
        ctx.drawImage(img, (sizePx - width) / 2, (sizePx - height) / 2, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      } catch {
        resolve(null); // canvas tainted (no CORS) or decode error
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

async function loadImages(urls: (string | null | undefined)[]) {
  const unique = [...new Set(urls.filter((url): url is string => Boolean(url)))];
  const entries = await Promise.all(unique.map(async (url) => [url, await loadImageAsJpeg(url)] as const));
  return new Map(entries.filter((entry): entry is readonly [string, string] => entry[1] !== null));
}

/**
 * Pack photo for the quote header: cropped like object-cover, rounded corners on white,
 * with a dark shade at the bottom so the pack name printed over it stays readable.
 */
function loadPackPhoto(url: string, widthPx = 864): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const width = widthPx;
        const height = Math.round(widthPx / PACK_PHOTO_RATIO);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        const radius = Math.round(width * 0.04);
        ctx.beginPath();
        ctx.roundRect(0, 0, width, height, radius);
        ctx.clip();
        const scale = Math.max(width / img.width, height / img.height);
        const drawWidth = img.width * scale;
        const drawHeight = img.height * scale;
        ctx.drawImage(img, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
        const shade = ctx.createLinearGradient(0, height * 0.45, 0, height);
        shade.addColorStop(0, "rgba(15, 23, 42, 0)");
        shade.addColorStop(1, "rgba(15, 23, 42, 0.78)");
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.88));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/** Draws the product thumbnail in the first table column. */
function drawThumbnailCell(doc: jsPDF, images: Map<string, string>, imageByRow: (string | null | undefined)[]) {
  return (data: { section: string; column: { index: number }; row: { index: number }; cell: { x: number; y: number; width: number; height: number } }) => {
    if (data.section !== "body" || data.column.index !== 0) return;
    const url = imageByRow[data.row.index];
    const image = url ? images.get(url) : undefined;
    if (!image) return;
    const x = data.cell.x + (data.cell.width - THUMB_MM) / 2;
    const y = data.cell.y + (data.cell.height - THUMB_MM) / 2;
    doc.addImage(image, "JPEG", x, y, THUMB_MM, THUMB_MM);
  };
}

function formatPrice(value: number) {
  return new Intl.NumberFormat("fr-BE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

async function loadPexxaLogo() {
  const response = await fetch(LOGO_URL);
  if (!response.ok) throw new Error("Unable to load PexxaFloor logo");
  const blob = await response.blob();

  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function buildGuestQuotePdf(
  draft: PackQuoteDraft,
  labels: GuestPdfLabels
) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const [logo, images] = await Promise.all([
    loadPexxaLogo(),
    loadImages(draft.products.map((product) => product.image)),
  ]);

  // The neutral estimate deliberately contains no issuer, customer or legal data.
  const logoWidth = 80;
  doc.addImage(logo, "PNG", (pageWidth - logoWidth) / 2, 14, logoWidth, logoWidth / LOGO_RATIO);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.setTextColor(17, 24, 39);
  doc.text(s(labels.title), pageWidth / 2, 44, { align: "center" });

  const lines = draft.products.map((product) => [
    "",
    s(product.description),
    s(String(draft.quantities[product.id] ?? 1)),
  ]);

  autoTable(doc, {
    startY: 54,
    head: [["", s(labels.product), s(labels.quantity)]],
    body: lines,
    bodyStyles: { minCellHeight: THUMB_MM + 3, valign: "middle" },
    didDrawCell: drawThumbnailCell(doc, images, draft.products.map((product) => product.image)),
    margin: { left: 18, right: 18, bottom: 18 },
    styles: {
      fontSize: 9,
      cellPadding: 3.5,
      font: "helvetica",
      lineColor: [229, 231, 235],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [17, 24, 39],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    alternateRowStyles: { fillColor: [249, 250, 251] },
    columnStyles: {
      0: { cellWidth: THUMB_MM + 3 },
      1: { cellWidth: "auto" },
      2: { halign: "center", cellWidth: 28 },
    },
  });

  const totalHTVA = Number(draft.total || 0);
  const totalTVAC = totalHTVA * 1.21;
  const finalY = (doc as any).lastAutoTable.finalY + 12;
  const rightX = pageWidth - 18;

  doc.setFillColor(249, 250, 251);
  doc.roundedRect(pageWidth - 92, finalY - 7, 74, 26, 3, 3, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(17, 24, 39);
  doc.text(s(`${labels.totalExclVat} : ${formatPrice(totalHTVA)} EUR`), rightX, finalY, {
    align: "right",
  });
  doc.text(s(`${labels.totalInclVat} : ${formatPrice(totalTVAC)} EUR`), rightX, finalY + 8, {
    align: "right",
  });

  return doc;
}

export function PackShareQuoteModal({ open, draft, isPro, quoteDate, onClose }: Props) {
  const t = useTranslations("QuoteShare");
  const { getPackImage } = useStoreData();

  // Native share sheet with the PDF (phones, Safari...); where the device cannot share files, download it
  const sharePdf = async () => {
    if (!preview) return;
    try {
      const blob = await (await fetch(preview.url)).blob();
      const file = new File([blob], preview.filename, { type: "application/pdf" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: preview.filename });
        return;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return; // share sheet closed
    }

    const link = document.createElement("a");
    link.href = preview.url;
    link.download = preview.filename;
    link.click();
  };
  const [pricing, setPricing] = useState<SharePricing | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customerDiscount, setCustomerDiscount] = useState(0);
  const [preview, setPreview] = useState<{
    url: string;
    filename: string;
    mode: ShareMode;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (preview?.url) URL.revokeObjectURL(preview.url);
    };
  }, [preview]);

  useEffect(() => {
    if (!open) setPreview(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    if (!isPro) {
      setPricing(null);
      setLoading(false);
      setError(null);
      return;
    }

    async function loadPricing() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/pack-quotes/share", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(draft),
        });

        if (!response.ok) {
          throw new Error(await response.text());
        }

        const data = (await response.json()) as SharePricing;
        if (!cancelled) setPricing(data);
      } catch (err) {
        if (!cancelled) {
          console.error(err);
          setError(t("prepareError"));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPricing();

    return () => {
      cancelled = true;
    };
  }, [open, draft, isPro, t]);

  const customerTotalAfterDiscount = useMemo(() => {
    if (!pricing) return 0;
    const additionalItemsTotal = pricing.lines
      .filter((line) => line.id.startsWith("additional-item:"))
      .reduce((sum, line) => sum + line.customerTotal, 0);
    return (
      (pricing.customerTotal - additionalItemsTotal) *
        (1 - customerDiscount / 100) +
      additionalItemsTotal
    );
  }, [pricing, customerDiscount]);

  const marginAfterDiscount = pricing
    ? customerTotalAfterDiscount - pricing.proTotal
    : 0;

  const buildProQuotePdf = async (pricing: SharePricing, mode: "pro" | "customer") => {
    const packImage = getPackImage(draft.slug);
    const [logo, packPhoto, thumbnails] = await Promise.all([
      mode === "pro" ? loadPexxaLogo().catch(() => null) : Promise.resolve(null),
      packImage ? loadPackPhoto(packImage) : Promise.resolve(null),
      loadImages(pricing.lines.map((line) => line.image)),
    ]);
    return buildQuotePdf({
      pricing,
      mode,
      customerDiscount,
      settings: draft,
      images: { logo, packPhoto, thumbnails },
      quoteDate,
    });
  };

  const handlePreview = async (mode: ShareMode) => {
    try {
      const doc = mode === "guest"
        ? await buildGuestQuotePdf(draft, {
            title: t("guestDocumentTitle"),
            product: t("product"),
            quantity: t("quantity"),
            totalExclVat: t("totalExclVat"),
            totalInclVat: t("totalInclVat"),
          })
        : pricing
          ? await buildProQuotePdf(pricing, mode)
          : null;
      if (!doc) return;
      const suffix = mode === "customer" ? "particulier" : mode === "pro" ? "pro" : "estimatif";
      const blob = doc.output("blob");
      setPreview({
        url: URL.createObjectURL(blob),
        filename: `devis-${suffix}.pdf`,
        mode,
      });
    } catch (err) {
      console.error(err);
      setError(t("previewError"));
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/40 px-4">
      <div className={`max-h-[94vh] w-full overflow-y-auto rounded-xl bg-white p-5 shadow-xl ${preview ? "max-w-6xl" : "max-w-2xl"}`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              {preview
                ? t(preview.mode === "customer"
                    ? "previewCustomerTitle"
                    : preview.mode === "pro"
                      ? "previewProTitle"
                      : "previewGuestTitle")
                : t(isPro ? "title" : "guestTitle")}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {preview ? t("previewDescription") : t(isPro ? "description" : "guestDescription")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!preview && isPro && (draft.projectReference || draft.customerName) && (
          <dl className="mt-4 grid gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t("infoDate")}</dt>
              <dd className="mt-0.5 font-medium text-gray-900">
                {new Date(quoteDate || Date.now()).toLocaleDateString("fr-BE")}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t("infoProject")}</dt>
              <dd className="mt-0.5 truncate font-medium text-gray-900">{draft.projectReference || "—"}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t("infoCustomer")}</dt>
              <dd className="mt-0.5 truncate font-medium text-gray-900">{draft.customerName || "—"}</dd>
            </div>
          </dl>
        )}

        {preview ? (
          <div className="mt-5">
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
              <iframe
                src={preview.url}
                title={t("previewFrameTitle")}
                className="h-[68vh] w-full bg-white"
              />
            </div>

            <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                {t("back")}
              </button>
              <button
                type="button"
                onClick={sharePdf}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                {t("share")}
              </button>
            </div>
          </div>
        ) : loading && (
          <div className="mt-6 rounded-lg bg-gray-50 p-5 text-sm text-gray-500">
            {t("preparing")}
          </div>
        )}

        {!preview && error && (
          <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {!preview && pricing && !loading && (
          <div className="mt-6">
            <p className="text-sm font-semibold text-gray-900">{t("choiceQuestion")}</p>

            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {/* For the customer: the usual case, so it comes first */}
              <div className="flex flex-col rounded-xl border-2 border-orange-500 bg-orange-50/40 p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="flex items-center gap-2 font-semibold text-gray-900">
                    <UserRound className="h-4 w-4 text-orange-600" aria-hidden="true" />
                    {t("customerCardTitle")}
                  </span>
                  <span className="shrink-0 rounded-full bg-orange-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                    {t("customerCardBadge")}
                  </span>
                </div>
                <p className="mt-2 text-sm text-gray-600">{t("customerCardText")}</p>

                <label className="mt-4 block text-xs font-medium text-gray-700">
                  {t("customerDiscount")}{" "}
                  <span className="font-normal text-gray-500">({t("customerDiscountScope")})</span>
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={customerDiscount}
                    onChange={(event) =>
                      setCustomerDiscount(
                        Math.min(100, Math.max(0, Number(event.target.value) || 0))
                      )
                    }
                    className="w-24 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
                  />
                  <span className="text-sm text-gray-500">%</span>
                </div>

                <dl className="mt-4 space-y-1 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-gray-600">{t("totalExclVat")}</dt>
                    <dd className="font-semibold tabular-nums text-gray-900">{formatPrice(customerTotalAfterDiscount)} €</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-gray-600">{t("estimatedProfit")}</dt>
                    <dd className="font-semibold tabular-nums text-emerald-700">{formatPrice(marginAfterDiscount)} €</dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => handlePreview("customer")}
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700"
                >
                  {t("previewAction")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* For the PRO: purchase prices, internal only */}
              <div className="flex flex-col rounded-xl border border-gray-200 bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="flex items-center gap-2 font-semibold text-gray-900">
                    <Briefcase className="h-4 w-4 text-gray-500" aria-hidden="true" />
                    {t("proCardTitle")}
                  </span>
                  <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600">
                    {t("proCardBadge")}
                  </span>
                </div>
                <p className="mt-2 text-sm text-gray-600">{t("proCardText")}</p>

                <dl className="mt-auto pt-4 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-gray-600">{t("totalExclVat")}</dt>
                    <dd className="font-semibold tabular-nums text-gray-900">{formatPrice(pricing.proTotal)} €</dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => handlePreview("pro")}
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  {t("previewAction")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}

        {!preview && !isPro && !loading && (
          <div className="mt-6">
            <button
              type="button"
              onClick={() => handlePreview("guest")}
              className="w-full rounded-xl border border-orange-200 bg-orange-50 p-5 text-left transition hover:bg-orange-100"
            >
              <span className="block font-semibold text-orange-800">
                {t("previewGuest")}
              </span>
              <span className="mt-2 block text-sm text-gray-600">
                {t("totalInclVat")} : {formatPrice(draft.total * 1.21)} €
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
