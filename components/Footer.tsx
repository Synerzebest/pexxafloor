'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import { Check, Crown, Mail, Phone } from 'lucide-react';
import { useCookieConsent } from '@/context/CookieConsentContext';
import { useAuth } from '@/context/AuthProvider';
import { useStoreData } from '@/context/StoreDataProvider';
import { useUserProfile } from '@/hooks/useUserProfile';

const PAYMENT_LOGOS = [
  { src: '/images/payments/visa.svg', alt: 'Visa' },
  { src: '/images/payments/mastercard.svg', alt: 'Mastercard' },
  { src: '/images/payments/amex.svg', alt: 'American Express' },
  { src: '/images/payments/applepay.svg', alt: 'Apple Pay' },
  { src: '/images/payments/googlepay.svg', alt: 'Google Pay' },
  { src: '/images/payments/klarna.svg', alt: 'Klarna' },
  { src: '/images/payments/stripe.svg', alt: 'Stripe' },
];

const linkClass = 'text-sm text-slate-400 transition hover:text-white';

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{title}</p>
      <ul className="mt-4 space-y-3">{children}</ul>
    </div>
  );
}

export default function Footer() {
  const locale = useLocale();
  const t = useTranslations('Footer');
  const { openSettings } = useCookieConsent();
  const { user } = useAuth();
  const { categories } = useStoreData();
  const { isPro, profileName, loading: profileLoading } = useUserProfile();
  const memberName = profileName || user?.user_metadata?.full_name || user?.email?.split('@')[0] || t('proMemberFallback');
  const nameOf = (c: { name_fr: string; name_nl: string; name_en: string }) =>
    (locale === 'nl' ? c.name_nl : locale === 'en' ? c.name_en : c.name_fr) || c.name_fr;

  return (
    <footer className="relative mt-20 overflow-hidden bg-slate-950 text-slate-300">
      {/* Thin orange line + soft glow to tie the footer to the brand */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-orange-500/70 to-transparent" aria-hidden="true" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[40rem] -translate-x-1/2 rounded-full bg-orange-500/10 blur-3xl" aria-hidden="true" />

      <div className="relative mx-auto max-w-7xl space-y-12 px-4 py-16 sm:px-6 lg:px-8">
        {/* === TOP: brand + link columns === */}
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div className="max-w-sm">
            <Link href={`/${locale}`} aria-label="PexxaFloor" className="inline-block">
              <Image
                src="/images/pexxafloor-logo-light.svg"
                alt="PexxaFloor"
                width={180}
                height={31}
                className="h-auto w-[180px]"
              />
            </Link>
            <p className="mt-5 text-sm leading-6 text-slate-400">{t('tagline')}</p>

            <div className="mt-6 space-y-3">
              <a href="mailto:info@pexxafloor.be" className="group flex items-center gap-3 text-sm text-slate-300 transition hover:text-white">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/5 text-orange-400 ring-1 ring-white/10 transition group-hover:bg-orange-500 group-hover:text-white">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </span>
                info@pexxafloor.be
              </a>
              <a href="tel:+32494042932" className="group flex items-center gap-3 text-sm text-slate-300 transition hover:text-white">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/5 text-orange-400 ring-1 ring-white/10 transition group-hover:bg-orange-500 group-hover:text-white">
                  <Phone className="h-4 w-4" aria-hidden="true" />
                </span>
                +32 494 042 932
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            <Column title={t('navTitle')}>
              <li><Link href={`/${locale}`} className={linkClass}>{t('home')}</Link></li>
              <li><Link href={`/${locale}/quote`} className={linkClass}>{t('quote')}</Link></li>
              <li><Link href={`/${locale}/categories`} className={linkClass}>{t('products')}</Link></li>
              {!profileLoading && !isPro && (
                <li><Link href={`/${locale}/pro`} className={linkClass}>{t('pro')}</Link></li>
              )}
              {user && (
                <li><Link href={`/${locale}/profile#orders`} className={linkClass}>{t('myOrders')}</Link></li>
              )}
            </Column>

            {categories.length > 0 && (
              <Column title={t('catalogTitle')}>
                {categories.map((category) => (
                  <li key={category.id}>
                    <Link href={`/${locale}/categories/${category.slug}`} className={linkClass}>
                      {nameOf(category)}
                    </Link>
                  </li>
                ))}
              </Column>
            )}

            <Column title={t('helpTitle')}>
              <li><Link href={`/${locale}#faq`} className={linkClass}>{t('faq')}</Link></li>
              <li><Link href={`/${locale}/withdrawal`} className={linkClass}>{t('withdrawal')}</Link></li>
              <li><Link href={`/${locale}/terms`} className={linkClass}>{t('terms')}</Link></li>
            </Column>
          </div>
        </div>

        {/* === PRO MEMBER CARD (logged-in PRO only) === */}
        {!profileLoading && isPro && (
          <div className="overflow-hidden rounded-2xl bg-white/[0.04] ring-1 ring-white/10">
            <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[1.1fr_1fr] lg:items-center">
              <div className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-orange-500 text-white shadow-lg shadow-orange-500/20">
                  <Crown className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-400">{t('proMemberEyebrow')}</p>
                  <p className="mt-1 text-lg font-bold text-white">{t('proMemberTitle', { name: memberName })}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-400">{t('proMemberDescription')}</p>
                </div>
              </div>
              <ul className="grid gap-2 text-sm text-slate-300 sm:grid-cols-3 lg:grid-cols-1">
                {(['proBenefitPrices', 'proBenefitQuotes', 'proBenefitSupport'] as const).map((key) => (
                  <li key={key} className="flex items-center gap-2">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-400">
                      <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                    </span>
                    {t(key)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* === PAYMENT === */}
        <div className="flex flex-col gap-4 border-t border-white/10 pt-8 md:flex-row md:items-center md:justify-between">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{t('paymentTitle')}</p>
          <ul className="flex flex-wrap items-center gap-2">
            {PAYMENT_LOGOS.map((logo) => (
              <li key={logo.alt} className="grid h-8 w-12 place-items-center rounded-md bg-white px-1.5 shadow-sm">
                <Image src={logo.src} alt={logo.alt} width={40} height={24} className="h-5 w-auto" />
              </li>
            ))}
          </ul>
        </div>

        {/* === BOTTOM === */}
        <div className="flex flex-col justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-500 lg:flex-row lg:items-center">
          <p>© {new Date().getFullYear()} PexxaFloor. {t('rights')}</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href={`/${locale}/legal`} className="transition hover:text-white">{t('legal')}</Link>
            <Link href={`/${locale}/privacy`} className="transition hover:text-white">{t('privacy')}</Link>
            <Link href={`/${locale}/cookies`} className="transition hover:text-white">{t('cookies')}</Link>
            <button type="button" onClick={openSettings} className="transition hover:text-white">{t('cookieSettings')}</button>
          </div>
        </div>
      </div>
    </footer>
  );
}
