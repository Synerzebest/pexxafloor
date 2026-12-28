import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { lineExclVatCents, lineInclVatCents, sumExclVatCents, sumInclVatCents, toCents } from "@/lib/pricing/vat";
import { packLines } from "@/lib/pricing/pack";

/**
 * PRO quotes (PDF). Pure layout: images arrive already converted to JPEG/PNG data URLs,
 * so this module runs anywhere (browser for the real quotes, Node for previews).
 */

export type QuoteIssuer = {
  name: string;
  addressLine1?: string | null;
  addressLine2?: string | null;
  postcode?: string | null;
  town?: string | null;
  country?: string | null;
  phone?: string | null;
  email?: string | null;
  vat?: string | null;
};

export type QuoteLine = {
  id: string;
  description: string;
  quantity: number;
  reference?: string | null;
  image?: string | null;
  proUnitPrice: number;
  customerUnitPrice: number;
  proTotal: number;
  customerTotal: number;
  discountPercent: number;
};

export type QuotePricing = {
  proIssuer: QuoteIssuer;
  packName: string;
  projectReference?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  customerEmail?: string | null;
  projectType?: string | null;
  lines: QuoteLine[];
  proTotal: number;
  customerTotal: number;
  margin: number;
};

export type QuotePackSettings = {
  slug: string;
  surface: number;
  pasDePose: number;
  tuyauType: string;
  typeAgrafe: number;
  typeIsolation: number;
};

export type QuoteImages = {
  /** PexxaFloor logo (PNG data URL), PexxaFloor-issued quotes only */
  logo?: string | null;
  /** Pack photo, already cropped to PACK_PHOTO_RATIO with the bottom shade (JPEG data URL) */
  packPhoto?: string | null;
  /** Product thumbnails by source URL (JPEG data URLs) */
  thumbnails: Map<string, string>;
};

export type QuoteMode = "pro" | "customer";

export const UNISIS_ISSUER: QuoteIssuer = {
  name: "Unisis Development SRL",
  addressLine1: "Rue du Broek 114",
  postcode: "1082",
  town: "BERCHEM-SAINTE-AGATHE",
  country: "Belgique",
  phone: "+32 494 042 932",
  email: "info@pexxafloor.be",
  vat: "BE 0871.407.121",
};

export const LOGO_RATIO = 2400 / 415;
export const THUMB_MM = 11;
const PHOTO_W = 72;
const PHOTO_H = 50;
export const PACK_PHOTO_RATIO = PHOTO_W / PHOTO_H;

type RGB = [number, number, number];
const INK: RGB = [17, 24, 39];
const MUTED: RGB = [75, 85, 99];
const SOFT: RGB = [107, 114, 128];
const LINE: RGB = [229, 231, 235];
const ORANGE: RGB = [234, 88, 12];
const BAND: RGB = [248, 250, 252];

/**
 * Standard PDF fonts cover Latin-1 + €: keep accents, map typographic characters,
 * drop what the font cannot draw (emoji...).
 */
export function pdfText(value: unknown): string {
  return String(value ?? "")
    .normalize("NFC")
    .replace(/[‘’‚]/g, "'")
    .replace(/[“”„]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/[   ]/g, " ")
    .replace(/[^\x00-\xFF€]/g, "");
}

export function formatAmount(value: number) {
  return pdfText(
    new Intl.NumberFormat("fr-BE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)
  );
}

const euro = (value: number) => `${formatAmount(value)} €`;

/** Pack names are stored as "Pack ...": never prefix them a second time. */
export function packTitle(name: string) {
  const trimmed = name.trim();
  return /^pack\b/i.test(trimmed) ? trimmed : `Pack ${trimmed}`;
}

function isAdditional(line: QuoteLine) {
  return line.id.startsWith("additional-item:");
}

/* ---------- Totals: same rule as the cart and Stripe ---------- */

export type QuoteTotals = { exclVatCents: number; inclVatCents: number; vatCents: number };

/**
 * Each line is "unit price (rounded to the cent) × quantity" and the TVAC total is the sum
 * of the TVAC lines, exactly like the cart; never "HTVA total × 1.21", which rounds differently.
 */
export function quoteTotals(pricing: QuotePricing, mode: QuoteMode, customerDiscount = 0): QuoteTotals {
  let exclVatCents = 0;
  let inclVatCents = 0;
  for (const line of pricing.lines) {
    let unit: number;
    if (mode === "pro") {
      if (isAdditional(line)) continue; // the PRO's own extras are not on their purchase quote
      unit = line.proUnitPrice;
    } else {
      // The customer discount applies to the PexxaFloor supply only, line by line
      unit = isAdditional(line)
        ? line.customerUnitPrice
        : toCents(line.customerUnitPrice * (1 - customerDiscount / 100)) / 100;
    }
    exclVatCents += lineExclVatCents(unit, line.quantity);
    inclVatCents += lineInclVatCents(unit, line.quantity);
  }
  return { exclVatCents, inclVatCents, vatCents: inclVatCents - exclVatCents };
}

/** Estimate of a configured pack (visitors): the cart's pack total. */
export function estimateTotals(
  products: { id: string; unit_price?: number | null; price?: number | null; total_price?: number | null }[],
  quantities: Record<string, number>
): QuoteTotals {
  const lines = packLines(products, quantities);
  const exclVatCents = sumExclVatCents(lines);
  const inclVatCents = sumInclVatCents(lines);
  return { exclVatCents, inclVatCents, vatCents: inclVatCents - exclVatCents };
}

const euroCents = (cents: number) => euro(cents / 100);

/** Right-aligned "Label : value", label muted and value dark. */
function labelValueRight(doc: jsPDF, label: string, value: string, rightX: number, y: number) {
  const text = pdfText(value);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...INK);
  doc.text(text, rightX, y, { align: "right" });
  const width = doc.getTextWidth(text);
  doc.setTextColor(...SOFT);
  doc.text(pdfText(`${label} : `), rightX - width, y, { align: "right" });
}

/** A row of option chips, the selected one filled in orange (as on the configurator). */
function drawChips(doc: jsPDF, x: number, y: number, options: string[], selected: string) {
  doc.setFontSize(8.5);
  let cursor = x;
  for (const option of options) {
    const label = pdfText(option);
    const width = doc.getTextWidth(label) + 7;
    const active = option === selected;
    if (active) {
      doc.setFillColor(...ORANGE);
      doc.setDrawColor(...ORANGE);
    } else {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(209, 213, 219);
    }
    doc.setLineWidth(0.25);
    doc.roundedRect(cursor, y, width, 7, 1.6, 1.6, "FD");
    doc.setFont("helvetica", active ? "bold" : "normal");
    if (active) doc.setTextColor(255, 255, 255);
    else doc.setTextColor(...MUTED);
    doc.text(label, cursor + width / 2, y + 4.7, { align: "center" });
    cursor += width + 2;
  }
}

function drawGroupLabel(doc: jsPDF, label: string, x: number, y: number) {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(55, 65, 81);
  doc.text(pdfText(label), x, y);
}

const M = 14;

export type SettingsLabels = {
  heading: string;
  step: string;
  pipe: string;
  clips: string;
  insulation: string;
  surface: string;
  pipeEstimate: (length: number, circuits: number) => string;
};

const FR_SETTINGS_LABELS: SettingsLabels = {
  heading: "Paramètres du pack",
  step: "Pas de pose (entre les tuyaux)",
  pipe: "Type de tuyau",
  clips: "Hauteur des agrafes",
  insulation: "Isolation de la natte",
  surface: "Surface à chauffer",
  pipeEstimate: (length, circuits) => `Longueur de tuyau estimée : ${length} m  -  Circuits : ${circuits}`,
};

/**
 * "Pack settings" block (chips as on the configurator) with the pack photo on the right.
 * Returns the y where the block ends.
 */
function drawPackSection(
  doc: jsPDF,
  {
    top,
    settings,
    packName,
    packPhoto,
    labels,
  }: {
    top: number;
    settings: QuotePackSettings;
    packName: string;
    packPhoto?: string | null;
    labels: SettingsLabels;
  }
) {
  const rightX = doc.internal.pageSize.getWidth() - M;
  const leftColRight = 116;
  const photoX = rightX - PHOTO_W;
  const photoY = top - 5;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(...INK);
  const heading = pdfText(labels.heading);
  doc.text(heading, M, top);
  const headingWidth = doc.getTextWidth(heading);
  doc.setTextColor(...ORANGE);
  doc.text(" PexxaFloor", M + headingWidth, top);
  doc.setDrawColor(...INK);
  doc.setLineWidth(0.35);
  doc.line(M, top + 3, leftColRight, top + 3);

  const col2 = M + 56;
  const row1 = top + 11;
  drawGroupLabel(doc, labels.step, M, row1);
  drawChips(doc, M, row1 + 2.5, ["20 cm", "15 cm", "10 cm"], `${settings.pasDePose} cm`);
  drawGroupLabel(doc, labels.pipe, col2, row1);
  drawChips(doc, col2, row1 + 2.5, ["PERT", "PERT-AL-PERT"], settings.tuyauType);

  const row2 = row1 + 16;
  let surfaceX = M;
  if (settings.slug === "agrafe") {
    drawGroupLabel(doc, labels.clips, M, row2);
    drawChips(doc, M, row2 + 2.5, ["40 mm", "60 mm"], `${settings.typeAgrafe} mm`);
    surfaceX = col2;
  } else if (settings.slug === "natte") {
    drawGroupLabel(doc, labels.insulation, M, row2);
    drawChips(doc, M, row2 + 2.5, ["0 mm", "15 mm", "30 mm"], `${settings.typeIsolation} mm`);
    surfaceX = col2;
  }

  drawGroupLabel(doc, labels.surface, surfaceX, row2);
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(209, 213, 219);
  doc.setLineWidth(0.25);
  doc.roundedRect(surfaceX, row2 + 2.5, 20, 7, 1.6, 1.6, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...INK);
  doc.text(pdfText(String(settings.surface)), surfaceX + 3, row2 + 7.3);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...SOFT);
  doc.text("m²", surfaceX + 22.5, row2 + 7.3);

  const pipeLength = Math.ceil((settings.surface / settings.pasDePose) * 100);
  const circuits = Math.ceil(pipeLength / 100);
  doc.setFontSize(8.5);
  doc.setTextColor(...SOFT);
  doc.text(pdfText(labels.pipeEstimate(pipeLength, circuits)), M, row2 + 16);

  // Pack photo with its name over a dark shade (shade baked into the image)
  if (packPhoto) {
    doc.addImage(packPhoto, "JPEG", photoX, photoY, PHOTO_W, PHOTO_H);
  } else {
    doc.setFillColor(30, 41, 59);
    doc.roundedRect(photoX, photoY, PHOTO_W, PHOTO_H, 3, 3, "F");
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  const photoTitle = doc.splitTextToSize(pdfText(packTitle(packName)), PHOTO_W - 10) as string[];
  doc.text(photoTitle.slice(-2), photoX + 5, photoY + PHOTO_H - 6 - (Math.min(photoTitle.length, 2) - 1) * 5.5, {
    lineHeightFactor: 1.15,
  });

  return Math.max(row2 + 16, photoY + PHOTO_H);
}

/** Totals card under the table (new page if it does not fit). Returns its top y. */
function drawTotalsBox(doc: jsPDF, rows: [string, string][], total: [string, string]) {
  const pageHeight = doc.internal.pageSize.getHeight();
  const rightX = doc.internal.pageSize.getWidth() - M;
  const boxWidth = 84;
  const boxHeight = 7 + rows.length * 6.5 + 11;
  let boxY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  if (boxY + boxHeight > pageHeight - 34) {
    doc.addPage();
    boxY = 20;
  }
  const boxX = rightX - boxWidth;

  doc.setFillColor(...BAND);
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.25);
  doc.roundedRect(boxX, boxY, boxWidth, boxHeight, 3, 3, "FD");
  doc.setFontSize(9.5);
  rows.forEach(([label, value], index) => {
    const y = boxY + 8 + index * 6.5;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...MUTED);
    doc.text(pdfText(label), boxX + 6, y);
    doc.setTextColor(...INK);
    doc.text(pdfText(value), rightX - 6, y, { align: "right" });
  });
  const totalY = boxY + boxHeight - 6;
  doc.setDrawColor(...LINE);
  doc.line(boxX + 6, totalY - 6.5, rightX - 6, totalY - 6.5);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...INK);
  doc.text(pdfText(total[0]), boxX + 6, totalY);
  doc.setFontSize(13);
  doc.setTextColor(...ORANGE);
  doc.text(pdfText(total[1]), rightX - 6, totalY, { align: "right" });
  return { x: boxX, y: boxY, height: boxHeight };
}

/** Footer lines (centered) + page numbers, on every page. */
function drawFooter(doc: jsPDF, footerLines: string[]) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const rightX = pageWidth - M;
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.25);
    doc.line(M, pageHeight - 24, rightX, pageHeight - 24);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(...SOFT);
    footerLines.forEach((line, index) => {
      doc.text(pdfText(line), pageWidth / 2, pageHeight - 18 + index * 4.5, { align: "center" });
    });
    if (pageCount > 1) doc.text(`${page} / ${pageCount}`, rightX, pageHeight - 18, { align: "right" });
  }
}

export function buildQuotePdf({
  pricing,
  mode,
  customerDiscount,
  settings,
  images,
  quoteDate,
}: {
  pricing: QuotePricing;
  mode: QuoteMode;
  customerDiscount: number;
  settings: QuotePackSettings;
  images: QuoteImages;
  quoteDate?: string;
}) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const rightX = pageWidth - M;
  const isCustomer = mode === "customer";
  const issuer = isCustomer ? pricing.proIssuer : UNISIS_ISSUER;

  /* ---------- Header ---------- */
  const details: [string, string][] = [
    ["Client", pricing.customerName],
    ["GSM", pricing.customerPhone],
    ["Email", pricing.customerEmail],
    ["Référence projet", pricing.projectReference],
    ["Type de projet", pricing.projectType],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]));
  const detailsTop = 27;
  const detailsBottom = detailsTop + Math.max(0, details.length - 1) * 6.5;

  // Issuer block (left)
  let nameLines: string[] = [];
  if (isCustomer || !images.logo) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    nameLines = (doc.splitTextToSize(pdfText(issuer.name), 104) as string[]).slice(0, 2);
  }
  const nameBottom = images.logo && !isCustomer ? 12 + 58 / LOGO_RATIO : 19 + (nameLines.length - 1) * 8;
  const devisY = nameBottom + 9;
  const issuerAddress = isCustomer
    ? [
        [issuer.addressLine1, issuer.addressLine2].filter(Boolean).join(", "),
        [issuer.postcode, issuer.town].filter(Boolean).join(" "),
        [issuer.vat && `TVA ${issuer.vat}`, issuer.phone].filter(Boolean).join("  ·  "),
      ].filter(Boolean)
    : [];
  const leftBottom = devisY + issuerAddress.length * 4.5;
  const bandHeight = Math.max(leftBottom, detailsBottom) + 9;

  doc.setFillColor(...BAND);
  doc.rect(0, 0, pageWidth, bandHeight, "F");
  doc.setFillColor(...ORANGE);
  doc.rect(0, 0, pageWidth, 1.8, "F");

  if (images.logo && !isCustomer) {
    doc.addImage(images.logo, "PNG", M, 12, 58, 58 / LOGO_RATIO);
  } else {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(...INK);
    doc.text(nameLines, M, 19, { lineHeightFactor: 1.1 });
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...ORANGE);
  doc.text("Devis", M, devisY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...SOFT);
  issuerAddress.forEach((line, index) => doc.text(pdfText(line), M, devisY + 5.5 + index * 4.5));

  // Date + customer (right)
  doc.setFontSize(10);
  labelValueRight(doc, "Date", new Date(quoteDate || Date.now()).toLocaleDateString("fr-BE"), rightX, 17);
  doc.setFontSize(9.5);
  details.forEach(([label, value], index) => labelValueRight(doc, label, value, rightX, detailsTop + index * 6.5));

  /* ---------- Pack settings + photo ---------- */
  const sectionBottom = drawPackSection(doc, {
    top: bandHeight + 12,
    settings,
    packName: pricing.packName,
    packPhoto: images.packPhoto,
    labels: FR_SETTINGS_LABELS,
  });

  /* ---------- Products ---------- */
  const visibleLines = isCustomer ? pricing.lines : pricing.lines.filter((line) => !isAdditional(line));
  const body = visibleLines.map((line) =>
    isCustomer
      ? ["", pdfText(line.reference || "-"), pdfText(line.description), String(line.quantity)]
      : [
          "",
          pdfText(line.reference || "-"),
          pdfText(line.description),
          String(line.quantity),
          euro(line.proUnitPrice),
          euroCents(lineExclVatCents(line.proUnitPrice, line.quantity)),
        ]
  );
  const imageByRow = visibleLines.map((line) => line.image);

  autoTable(doc, {
    startY: sectionBottom + 9,
    head: [
      isCustomer
        ? ["", "Référence", "Produit", "Qté"]
        : ["", "Référence", "Produit", "Qté", "PU HTVA", "Total HTVA"],
    ],
    body,
    bodyStyles: { minCellHeight: THUMB_MM + 3, valign: "middle", textColor: INK },
    didDrawCell: (data) => {
      if (data.section !== "body" || data.column.index !== 0) return;
      const url = imageByRow[data.row.index];
      const image = url ? images.thumbnails.get(url) : undefined;
      if (!image) return;
      doc.addImage(
        image,
        "JPEG",
        data.cell.x + (data.cell.width - THUMB_MM) / 2,
        data.cell.y + (data.cell.height - THUMB_MM) / 2,
        THUMB_MM,
        THUMB_MM
      );
    },
    margin: { left: M, right: M, bottom: 32, top: 16 },
    styles: { fontSize: 8.5, cellPadding: 3, font: "helvetica", lineColor: LINE, lineWidth: 0.2 },
    headStyles: { fillColor: INK, textColor: [255, 255, 255], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [249, 250, 251] },
    columnStyles: isCustomer
      ? {
          0: { cellWidth: THUMB_MM + 3 },
          1: { cellWidth: 32 },
          2: { cellWidth: "auto" },
          3: { halign: "center", cellWidth: 18 },
        }
      : {
          0: { cellWidth: THUMB_MM + 3 },
          1: { cellWidth: 26 },
          2: { cellWidth: "auto" },
          3: { halign: "center", cellWidth: 13 },
          4: { halign: "right", cellWidth: 26 },
          5: { halign: "right", cellWidth: 28 },
        },
  });

  /* ---------- Totals ---------- */
  const totals = quoteTotals(pricing, mode, isCustomer ? customerDiscount : 0);
  const rows: [string, string][] = [];
  if (isCustomer && customerDiscount > 0) rows.push([`Remise appliquée`, `${customerDiscount} %`]);
  rows.push(["Total HTVA", euroCents(totals.exclVatCents)], ["TVA 21 %", euroCents(totals.vatCents)]);

  drawTotalsBox(doc, rows, ["Total TVAC", euroCents(totals.inclVatCents)]);

  /* ---------- Footer (every page) ---------- */
  const footerAddress = [
    issuer.addressLine1,
    issuer.addressLine2,
    [issuer.postcode, issuer.town].filter(Boolean).join(" "),
    issuer.country,
  ]
    .filter(Boolean)
    .join(" - ");
  const footerContact = [issuer.phone && `Tél. ${issuer.phone}`, issuer.email].filter(Boolean).join(" - ");
  const footerLines = [
    [issuer.name, footerAddress].filter(Boolean).join(" - "),
    footerContact,
    issuer.vat ? `TVA/BTW ${issuer.vat}` : null,
  ].filter(Boolean) as string[];

  drawFooter(doc, footerLines);

  return doc;
}

export type GuestQuoteLabels = {
  title: string;
  date: string;
  reference: string;
  product: string;
  quantity: string;
  totalExclVat: string;
  vat: string;
  totalInclVat: string;
  note: string;
  settings: SettingsLabels;
};

export type GuestQuoteProduct = {
  id: string;
  unit_price?: number | null;
  total_price?: number | null;
  description: string;
  reference?: string | null;
  image?: string | null;
};

/**
 * Estimate for visitors and non-PRO customers. Deliberately neutral: no issuer,
 * customer or legal details, only the configuration, the products and the prices.
 */
export function buildGuestQuotePdf({
  packName,
  settings,
  products,
  quantities,
  labels,
  images,
  locale,
}: {
  packName: string;
  settings: QuotePackSettings;
  products: GuestQuoteProduct[];
  quantities: Record<string, number>;
  labels: GuestQuoteLabels;
  images: QuoteImages;
  locale: string;
}) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const rightX = pageWidth - M;

  /* Header */
  const logoHeight = 58 / LOGO_RATIO;
  const titleY = 12 + logoHeight + 9;
  const bandHeight = titleY + 8;
  doc.setFillColor(...BAND);
  doc.rect(0, 0, pageWidth, bandHeight, "F");
  doc.setFillColor(...ORANGE);
  doc.rect(0, 0, pageWidth, 1.8, "F");

  if (images.logo) {
    doc.addImage(images.logo, "PNG", M, 12, 58, logoHeight);
  } else {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(...INK);
    doc.text("PexxaFloor", M, 19);
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...ORANGE);
  doc.text(pdfText(labels.title), M, titleY);

  doc.setFontSize(10);
  labelValueRight(doc, labels.date, new Date().toLocaleDateString(`${locale}-BE`), rightX, 17);

  /* Configuration */
  const sectionBottom = drawPackSection(doc, {
    top: bandHeight + 12,
    settings,
    packName,
    packPhoto: images.packPhoto,
    labels: labels.settings,
  });

  /* Products */
  const imageByRow = products.map((product) => product.image);
  autoTable(doc, {
    startY: sectionBottom + 9,
    head: [["", pdfText(labels.reference), pdfText(labels.product), pdfText(labels.quantity)]],
    body: products.map((product) => [
      "",
      pdfText(product.reference || "-"),
      pdfText(product.description),
      String(quantities[product.id] ?? 1),
    ]),
    bodyStyles: { minCellHeight: THUMB_MM + 3, valign: "middle", textColor: INK },
    didDrawCell: (data) => {
      if (data.section !== "body" || data.column.index !== 0) return;
      const url = imageByRow[data.row.index];
      const image = url ? images.thumbnails.get(url) : undefined;
      if (!image) return;
      doc.addImage(
        image,
        "JPEG",
        data.cell.x + (data.cell.width - THUMB_MM) / 2,
        data.cell.y + (data.cell.height - THUMB_MM) / 2,
        THUMB_MM,
        THUMB_MM
      );
    },
    margin: { left: M, right: M, bottom: 24, top: 16 },
    styles: { fontSize: 8.5, cellPadding: 3, font: "helvetica", lineColor: LINE, lineWidth: 0.2 },
    headStyles: { fillColor: INK, textColor: [255, 255, 255], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [249, 250, 251] },
    columnStyles: {
      0: { cellWidth: THUMB_MM + 3 },
      1: { cellWidth: 32 },
      2: { cellWidth: "auto" },
      3: { halign: "center", cellWidth: 22 },
    },
  });

  /* Totals + note */
  const totals = estimateTotals(products, quantities);
  const box = drawTotalsBox(
    doc,
    [
      [labels.totalExclVat, euroCents(totals.exclVatCents)],
      [labels.vat, euroCents(totals.vatCents)],
    ],
    [labels.totalInclVat, euroCents(totals.inclVatCents)]
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...SOFT);
  const note = doc.splitTextToSize(pdfText(labels.note), box.x - M - 8) as string[];
  doc.text(note, M, box.y + 6, { lineHeightFactor: 1.45 });

  /* Page numbers only (no issuer details on an estimate) */
  const pageCount = doc.getNumberOfPages();
  if (pageCount > 1) {
    const pageHeight = doc.internal.pageSize.getHeight();
    for (let page = 1; page <= pageCount; page += 1) {
      doc.setPage(page);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(...SOFT);
      doc.text(`${page} / ${pageCount}`, rightX, pageHeight - 12, { align: "right" });
    }
  }

  return doc;
}
