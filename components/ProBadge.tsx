"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowRight, Briefcase, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useUI } from "@/context/UIContext"
import { usePriceDisplayContext } from "@/context/PriceDisplayContext"

const DISMISS_KEY = "pexx:pro-badge-dismissed"

/**
 * Floating "PRO area" tab on the right edge (desktop), for visitors and non-PRO customers.
 * Compact by default, unfolds on hover/focus; can be hidden for the browsing session.
 */
const ProBadge = () => {
  const locale = useLocale()
  const pathname = usePathname()
  const tc = useTranslations("Common")
  const { drawerOpen } = useUI()
  const { showExclVat: isPro, ready } = usePriceDisplayContext()
  const [dismissed, setDismissed] = useState(true)

  useEffect(() => {
    setDismissed(sessionStorage.getItem(DISMISS_KEY) === "1")
  }, [])

  const dismiss = () => {
    sessionStorage.setItem(DISMISS_KEY, "1")
    setDismissed(true)
  }

  // Not before the status is known (no flash for PROs), never for PROs, nor on the PRO page itself
  if (!ready || isPro || dismissed || drawerOpen) return null
  if (pathname?.endsWith("/pro") || pathname?.includes("/pro-signup")) return null

  return (
    <div className="pro-badge-enter fixed right-0 top-1/2 z-30 hidden -translate-y-1/2 md:block">
      <div className="group relative flex items-center">
        <button
          type="button"
          onClick={dismiss}
          aria-label={tc("proBadgeHide")}
          title={tc("proBadgeHide")}
          className="absolute -left-2.5 -top-2.5 z-10 grid h-6 w-6 cursor-pointer place-items-center rounded-full bg-white text-gray-400 opacity-0 shadow-md ring-1 ring-gray-200 transition hover:text-gray-700 focus-visible:opacity-100 group-hover:opacity-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>

        <Link
          href={`/${locale}/pro`}
          className="flex items-center gap-3 rounded-l-2xl bg-slate-950 py-3 pl-3 pr-3 text-white shadow-xl shadow-slate-950/20 ring-1 ring-white/10 transition-all duration-300 hover:pr-5 focus-visible:pr-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
        >
          <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-md shadow-orange-600/30">
            <Briefcase className="h-5 w-5" aria-hidden="true" />
            <span className="absolute -right-1 -top-1 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full rounded-full bg-orange-300 opacity-75 motion-safe:animate-ping" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-orange-400 ring-2 ring-slate-950" />
            </span>
          </span>

          <span className="flex flex-col leading-tight">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-orange-400">PRO</span>
            <span className="text-sm font-semibold">{tc("proArea")}</span>
          </span>

          {/* Unfolds on hover / keyboard focus */}
          <span className="grid grid-cols-[0fr] transition-[grid-template-columns] duration-300 ease-out group-hover:grid-cols-[1fr] group-focus-within:grid-cols-[1fr]">
            <span className="flex min-w-0 items-center gap-3 overflow-hidden">
              <span className="h-8 w-px shrink-0 bg-white/15" />
              <span className="w-44 shrink-0 text-xs leading-snug text-slate-300">{tc("proBadgeText")}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-orange-400" aria-hidden="true" />
            </span>
          </span>
        </Link>
      </div>
    </div>
  )
}

export default ProBadge
