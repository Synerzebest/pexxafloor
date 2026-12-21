import type { ReactNode } from "react";

/**
 * Homepage section heading: small orange eyebrow, title, optional subtitle and action link.
 * Left-aligned with the action on the right, or centered. `dark` for dark backgrounds.
 */
export default function SectionHeading({
  eyebrow,
  title,
  subtitle,
  action,
  align = "left",
  dark = false,
}: {
  eyebrow: string;
  title: ReactNode;
  subtitle?: string;
  action?: ReactNode;
  align?: "left" | "center";
  dark?: boolean;
}) {
  const centered = align === "center";
  return (
    <div
      className={
        centered
          ? "mx-auto max-w-2xl text-center"
          : "flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between"
      }
    >
      <div className={centered ? "" : "max-w-2xl"}>
        <p
          className={`inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] ${
            dark ? "text-orange-300" : "text-orange-600"
          }`}
        >
          <span className={`h-px w-6 ${dark ? "bg-orange-300/60" : "bg-orange-400"}`} aria-hidden="true" />
          {eyebrow}
        </p>
        <h2
          className={`mt-3 text-3xl font-bold tracking-tight md:text-4xl ${dark ? "text-white" : "text-gray-900"}`}
        >
          {title}
        </h2>
        {subtitle && (
          <p className={`mt-3 text-base leading-7 ${dark ? "text-slate-300" : "text-gray-600"}`}>{subtitle}</p>
        )}
      </div>
      {action && <div className={centered ? "mt-6" : "shrink-0"}>{action}</div>}
    </div>
  );
}
