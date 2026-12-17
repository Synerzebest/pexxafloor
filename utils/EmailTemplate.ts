import { packInclVatCents } from "@/lib/pricing/pack";
import { lineExclVatCents, lineInclVatCents } from "@/lib/pricing/vat";

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[char]!));
}

type Locale = "fr" | "en" | "nl";

const BRAND = "#ea580c";
const CONTACT_PHONE = "+32 494 042 932";
const CONTACT_EMAIL = "info@pexxafloor.be";

// Email clients (Gmail proxies images) must reach images over the public internet,
// so they never come from NEXT_PUBLIC_URL, which is localhost in development.
const EMAIL_ASSETS_ORIGIN = process.env.EMAIL_ASSETS_URL?.trim() || "https://www.pexxafloor.be";

const copy: Record<Locale, {
  greeting: string; orderLabel: string; recapTitle: string; noItems: string; quantity: string;
  inclVat: string; exclVat: string; total: string; totalExclVat: string; button: string; thanks: string; team: string; questions: string;
}> = {
  fr: {
    greeting: "Bonjour,", orderLabel: "Commande", recapTitle: "Récapitulatif", noItems: "Aucun article dans la commande.",
    quantity: "Qté", inclVat: "TVAC", exclVat: "HTVA", total: "Total TVAC", totalExclVat: "Total HTVA", button: "Suivre ma commande",
    thanks: "Merci pour votre confiance,", team: "L’équipe PexxaFloor", questions: "Une question ? Contactez-nous",
  },
  en: {
    greeting: "Hello,", orderLabel: "Order", recapTitle: "Summary", noItems: "No items in the order.",
    quantity: "Qty", inclVat: "incl. VAT", exclVat: "excl. VAT", total: "Total incl. VAT", totalExclVat: "Total excl. VAT", button: "Track my order",
    thanks: "Thank you for your trust,", team: "The PexxaFloor team", questions: "Any questions? Contact us",
  },
  nl: {
    greeting: "Hallo,", orderLabel: "Bestelling", recapTitle: "Overzicht", noItems: "Geen artikelen in de bestelling.",
    quantity: "Aantal", inclVat: "incl. btw", exclVat: "excl. btw", total: "Totaal incl. btw", totalExclVat: "Totaal excl. btw", button: "Mijn bestelling volgen",
    thanks: "Bedankt voor uw vertrouwen,", team: "Het PexxaFloor-team", questions: "Een vraag? Neem contact op",
  },
};

type ItemForEmail = {
  name: string;
  detail?: string;
  quantity: number;
  unitPrice: number;
  /** Pack: TVAC = sum of its TVAC lines, as charged */
  unitInclVatCents?: number;
};

function parseOrderItems(orderItems: unknown, locale: Locale): ItemForEmail[] {
  let rawItems = orderItems;
  if (typeof rawItems === "string") {
    try {
      rawItems = JSON.parse(rawItems);
    } catch (e) {
      console.error("Erreur critique lors du JSON.parse des articles de commande:", e);
      return [];
    }
  }
  if (!Array.isArray(rawItems)) return [];

  return rawItems.flatMap((item: any): ItemForEmail[] => {
    if (!item?.type || !item.quantity) return [];
    const quantity = Number(item.quantity) || 1;

    if (item.type === "product") {
      const unitPrice = Number(item.unit_price ?? item.product?.price ?? item.price);
      if (!Number.isFinite(unitPrice)) return [];
      return [{ name: item.product?.name ?? item.name ?? item.product_id, quantity, unitPrice }];
    }

    if (item.type === "pack" && item.slug) {
      const packPrice = Number(item.total);
      if (!Number.isFinite(packPrice)) return [];
      const name = item.names?.[locale] || item.names?.fr || `Pack ${item.slug.charAt(0).toUpperCase()}${item.slug.slice(1)}`;
      const detail = [item.surface && `${item.surface} m²`, item.tuyauType].filter(Boolean).join(" · ");
      const unitInclVatCents = Array.isArray(item.products)
        ? packInclVatCents(item.products, item.quantities || {})
        : undefined;
      return [{ name, detail, quantity, unitPrice: packPrice, unitInclVatCents }];
    }
    return [];
  });
}

const formatEuro = (value: number, locale: Locale) =>
  new Intl.NumberFormat(`${locale}-BE`, { style: "currency", currency: "EUR" }).format(value);

// Same rule as the site: PRO customers see HTVA amounts, everyone else TVAC (always labelled).
// Lines are unit price × quantity in cents, exactly as the checkout charged them.
function itemsHtml(items: ItemForEmail[], totalPaid: number, locale: Locale, pricesExclVat: boolean) {
  const t = copy[locale];
  const lineCents = (item: ItemForEmail) =>
    pricesExclVat
      ? lineExclVatCents(item.unitPrice, item.quantity)
      : item.unitInclVatCents != null
        ? item.unitInclVatCents * item.quantity
        : lineInclVatCents(item.unitPrice, item.quantity);
  const vatLabel = pricesExclVat ? t.exclVat : t.inclVat;
  // TVAC: the amount actually paid. HTVA: the sum of the HTVA lines.
  const total = pricesExclVat ? items.reduce((sum, item) => sum + lineCents(item), 0) / 100 : totalPaid;
  if (items.length === 0) {
    return `<p style="margin:0;font-size:14px;color:#6b7280;">${t.noItems}</p>`;
  }
  const rows = items.map((item) => `
    <tr>
      <td style="padding:12px 0;border-bottom:1px solid #f1f1f1;font-size:14px;color:#111827;">
        <div style="font-weight:600;">${escapeHtml(item.name)}</div>
        <div style="font-size:12px;color:#6b7280;margin-top:2px;">
          ${item.detail ? `${escapeHtml(item.detail)} · ` : ""}${t.quantity} ${item.quantity}
        </div>
      </td>
      <td align="right" valign="top" style="padding:12px 0;border-bottom:1px solid #f1f1f1;font-size:14px;font-weight:600;color:#111827;white-space:nowrap;">
        ${formatEuro(lineCents(item) / 100, locale)}
        <div style="font-size:11px;font-weight:400;color:#6b7280;">${vatLabel}</div>
      </td>
    </tr>`).join("");

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
      ${rows}
      <tr>
        <td style="padding-top:14px;font-size:15px;font-weight:700;color:#111827;">${pricesExclVat ? t.totalExclVat : t.total}</td>
        <td align="right" style="padding-top:14px;font-size:18px;font-weight:700;color:${BRAND};white-space:nowrap;">
          ${formatEuro(total, locale)}
        </td>
      </tr>
    </table>`;
}

// Progress through the order workflow; labels are the site's own status labels
function stepperHtml(labels: string[], currentIndex: number) {
  if (currentIndex < 0) return "";
  const width = `${(100 / labels.length).toFixed(2)}%`;
  const bars = labels.map((_, index) => `
    <td width="${width}" style="padding:0 2px;">
      <div style="height:6px;border-radius:3px;background:${index <= currentIndex ? BRAND : "#e5e7eb"};font-size:0;line-height:0;">&nbsp;</div>
    </td>`).join("");
  const names = labels.map((label, index) => `
    <td width="${width}" align="center" valign="top" style="padding:8px 2px 0;font-size:11px;line-height:1.3;
      color:${index === currentIndex ? "#111827" : index < currentIndex ? "#6b7280" : "#9ca3af"};
      font-weight:${index === currentIndex ? 700 : 400};">
      ${escapeHtml(label)}
    </td>`).join("");
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
      <tr>${bars}</tr>
      <tr>${names}</tr>
    </table>`;
}

export interface EmailParams {
  orderId: string;
  orderItems: unknown;
  orderTotal: number;
  title: string;
  mainText: string;
  statusLabel: string;
  steps: { labels: string[]; currentIndex: number };
  cancelled: boolean;
  /** PRO customer: amounts excluding VAT; otherwise including VAT */
  pricesExclVat?: boolean;
  /** Shown for the "out for delivery" email */
  deliveryAddress?: { label: string; lines: string[] };
  /** "Change your delivery address" link, while the customer can still do it online */
  editAddress?: { question: string; linkText: string; url: string };
  link: string;
  siteUrl: string;
  locale: Locale;
}

export function generateOrderEmailHtml({
  orderId, orderItems, orderTotal, title, mainText, statusLabel, steps, cancelled, pricesExclVat, deliveryAddress, editAddress, link, siteUrl, locale,
}: EmailParams): string {
  const t = copy[locale];
  const logoUrl = new URL("/images/pexxafloor-logo.png", EMAIL_ASSETS_ORIGIN).toString();
  const homeUrl = new URL(`/${locale}`, siteUrl).toString();
  const badgeBg = cancelled ? "#fef2f2" : "#fff7ed";
  const badgeColor = cancelled ? "#b91c1c" : "#c2410c";

  return `<!DOCTYPE html>
<html lang="${locale}">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="light">
    <title>${escapeHtml(title)}</title>
    <style>
      @media only screen and (max-width: 600px) {
        .card { padding: 24px 18px !important; }
        .title { font-size: 22px !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
    <div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(mainText)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;">
      <tr>
        <td align="center" style="padding:28px 12px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">

            <!-- Logo -->
            <tr>
              <td align="center" style="padding-bottom:18px;">
                <a href="${escapeHtml(homeUrl)}" style="text-decoration:none;">
                  <img src="${escapeHtml(logoUrl)}" width="200" height="35" alt="PexxaFloor" style="display:block;width:200px;max-width:200px;height:auto;border:0;">
                </a>
              </td>
            </tr>

            <!-- Card -->
            <tr>
              <td class="card" style="background:#ffffff;border-radius:16px;padding:36px 32px;box-shadow:0 1px 3px rgba(0,0,0,0.06);">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td>
                      <span style="display:inline-block;background:${badgeBg};color:${badgeColor};padding:5px 12px;border-radius:999px;font-size:12px;font-weight:700;letter-spacing:0.3px;text-transform:uppercase;">
                        ${escapeHtml(statusLabel)}
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td class="title" style="padding-top:14px;font-size:26px;line-height:1.25;font-weight:700;color:#111827;">
                      ${escapeHtml(title)}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding-top:6px;font-size:13px;color:#6b7280;">
                      ${t.orderLabel} <span style="font-family:Menlo,Consolas,monospace;color:#374151;">#${escapeHtml(orderId.slice(0, 8))}</span>
                    </td>
                  </tr>

                  ${steps.currentIndex >= 0 ? `
                  <tr>
                    <td style="padding-top:26px;">${stepperHtml(steps.labels, steps.currentIndex)}</td>
                  </tr>` : ""}

                  <tr>
                    <td style="padding-top:26px;font-size:15px;line-height:1.6;color:#374151;">
                      ${t.greeting}<br>${escapeHtml(mainText)}
                    </td>
                  </tr>

                  ${deliveryAddress ? `
                  <tr>
                    <td style="padding-top:22px;">
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border:1px solid #f1f1f1;border-radius:12px;">
                        <tr>
                          <td style="padding:16px 18px;">
                            <div style="font-size:12px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:#9ca3af;padding-bottom:6px;">
                              ${escapeHtml(deliveryAddress.label)}
                            </div>
                            <div style="font-size:14px;line-height:1.55;color:#111827;">
                              ${deliveryAddress.lines.map((line, index) => index === 0 ? `<strong>${escapeHtml(line)}</strong>` : escapeHtml(line)).join("<br>")}
                            </div>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>` : ""}

                  <tr>
                    <td align="center" style="padding-top:26px;">
                      <a href="${escapeHtml(link)}" style="display:inline-block;background:${BRAND};color:#ffffff;padding:13px 26px;border-radius:10px;font-size:15px;font-weight:600;text-decoration:none;">
                        ${t.button}
                      </a>
                    </td>
                  </tr>
                  ${editAddress ? `
                  <tr>
                    <td align="center" style="padding-top:14px;font-size:13px;line-height:1.5;color:#6b7280;">
                      ${escapeHtml(editAddress.question)}
                      <a href="${escapeHtml(editAddress.url)}" style="color:${BRAND};font-weight:600;text-decoration:underline;">${escapeHtml(editAddress.linkText)}</a>
                    </td>
                  </tr>` : ""}

                  <tr>
                    <td style="padding-top:32px;">
                      <div style="font-size:12px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:#9ca3af;padding-bottom:4px;">
                        ${t.recapTitle}
                      </div>
                      ${itemsHtml(parseOrderItems(orderItems, locale), orderTotal, locale, pricesExclVat === true)}
                    </td>
                  </tr>

                  <tr>
                    <td style="padding-top:30px;border-bottom:1px solid #f1f1f1;font-size:0;line-height:0;">&nbsp;</td>
                  </tr>
                  <tr>
                    <td style="padding-top:20px;font-size:14px;line-height:1.5;color:#374151;">
                      ${t.thanks}<br><strong>${t.team}</strong>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td align="center" style="padding:20px 12px 0;font-size:12px;line-height:1.6;color:#9ca3af;">
                ${t.questions} :
                <a href="tel:${CONTACT_PHONE.replace(/\s/g, "")}" style="color:#6b7280;text-decoration:none;">${CONTACT_PHONE}</a>
                ·
                <a href="mailto:${CONTACT_EMAIL}" style="color:#6b7280;text-decoration:none;">${CONTACT_EMAIL}</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/** Simple branded email (logo, title, paragraphs, one button, contact footer) for account notices. */
export function generateNoticeEmailHtml({
  locale,
  title,
  paragraphs,
  button,
}: {
  locale: Locale;
  title: string;
  paragraphs: string[];
  button?: { label: string; url: string };
}): string {
  const t = copy[locale];
  const logoUrl = new URL("/images/pexxafloor-logo.png", EMAIL_ASSETS_ORIGIN).toString();
  return `<!DOCTYPE html>
<html lang="${locale}">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="light">
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;">
      <tr>
        <td align="center" style="padding:28px 12px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
            <tr>
              <td align="center" style="padding-bottom:18px;">
                <img src="${escapeHtml(logoUrl)}" width="200" height="35" alt="PexxaFloor" style="display:block;width:200px;max-width:200px;height:auto;border:0;">
              </td>
            </tr>
            <tr>
              <td style="background:#ffffff;border-radius:16px;padding:36px 32px;box-shadow:0 1px 3px rgba(0,0,0,0.06);">
                <div style="font-size:24px;line-height:1.3;font-weight:700;color:#111827;">${escapeHtml(title)}</div>
                ${paragraphs.map((paragraph) => `<p style="margin:16px 0 0;font-size:15px;line-height:1.6;color:#374151;">${escapeHtml(paragraph)}</p>`).join("")}
                ${button ? `
                <div style="padding-top:26px;text-align:center;">
                  <a href="${escapeHtml(button.url)}" style="display:inline-block;background:${BRAND};color:#ffffff;padding:13px 26px;border-radius:10px;font-size:15px;font-weight:600;text-decoration:none;">
                    ${escapeHtml(button.label)}
                  </a>
                </div>` : ""}
                <p style="margin:30px 0 0;padding-top:20px;border-top:1px solid #f1f1f1;font-size:14px;line-height:1.5;color:#374151;">
                  ${t.thanks}<br><strong>${t.team}</strong>
                </p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:20px 12px 0;font-size:12px;line-height:1.6;color:#9ca3af;">
                ${t.questions} :
                <a href="tel:${CONTACT_PHONE.replace(/\s/g, "")}" style="color:#6b7280;text-decoration:none;">${CONTACT_PHONE}</a>
                ·
                <a href="mailto:${CONTACT_EMAIL}" style="color:#6b7280;text-decoration:none;">${CONTACT_EMAIL}</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
