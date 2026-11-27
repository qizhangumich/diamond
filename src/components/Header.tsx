'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { getDictionary, localePath, otherLocale } from '@/i18n'
import type { Locale } from '@/lib/types'
import { site } from '@/config/site'
import { CurrencySelect } from './CurrencyProvider'

export function Header({ locale }: { locale: Locale }) {
  const t = getDictionary(locale)
  const pathname = usePathname() || `/${locale}/`
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [pathname])

  const nav = [
    { href: localePath(locale, 'diamonds'), label: t.nav.collection },
    { href: localePath(locale, 'price-list'), label: t.nav.priceList },
    { href: localePath(locale, 'large-diamonds'), label: t.nav.large },
    { href: localePath(locale, 'about-lab-grown-diamonds'), label: t.nav.about },
    { href: localePath(locale, 'contact'), label: t.nav.contact },
  ]
  const other = otherLocale(locale)
  const switchHref = pathname.replace(/^\/(en|ar)(?=\/|$)/, `/${other}`)
  const isActive = (href: string) => pathname.startsWith(href)

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ivory/90 backdrop-blur supports-[backdrop-filter]:bg-ivory/80">
      <div className="container-lux flex h-16 items-center justify-between gap-4 md:h-20">
        <Link href={localePath(locale)} className="group flex flex-col leading-none" aria-label={site.name}>
          <span className="font-serif text-[1.12rem] whitespace-nowrap tracking-[0.14em] text-charcoal sm:text-[1.35rem] md:text-2xl md:tracking-[0.18em]" dir="ltr">
            GULF <span className="text-champagne-dark">LAB</span> DIAMONDS
          </span>
          <span className="mt-1.5 hidden whitespace-nowrap text-[0.6rem] tracking-[0.26em] text-stone uppercase md:block">
            {t.brandTagline}
          </span>
        </Link>

        <nav className="hidden items-center gap-6 xl:flex" aria-label="Main">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`whitespace-nowrap text-[0.76rem] tracking-[0.14em] uppercase transition-colors hover:text-champagne-dark ${
                isActive(n.href) ? 'text-champagne-dark' : 'text-graphite'
              }`}
            >
              {n.label}
            </Link>
          ))}
          <CurrencySelect locale={locale} />
          <Link
            href={switchHref}
            hrefLang={other}
            lang={other}
            className="border border-line px-3 py-1.5 text-sm text-graphite hover:border-champagne-dark"
          >
            {t.otherLangName}
          </Link>
        </nav>

        <div className="flex items-center gap-1 sm:gap-2 xl:hidden">
          <CurrencySelect locale={locale} className="hidden sm:inline-flex" />
          <Link href={switchHref} hrefLang={other} lang={other} className="px-2 py-2 text-sm text-graphite">
            {t.otherLangName}
          </Link>
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? t.nav.close : t.nav.menu}
            onClick={() => setOpen((v) => !v)}
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M3 7h18M3 12h18M3 17h18" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" className="border-t border-line bg-ivory xl:hidden" aria-label="Mobile">
          <ul className="container-lux py-2">
            {nav.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  className={`block border-b border-line/70 py-4 font-serif text-xl ${isActive(n.href) ? 'text-champagne-dark' : ''}`}
                >
                  {n.label}
                </Link>
              </li>
            ))}
            <li className="flex items-center justify-between py-4 sm:hidden">
              <span className="label !mb-0">{locale === 'ar' ? 'العملة' : 'Currency'}</span>
              <CurrencySelect locale={locale} />
            </li>
          </ul>
        </nav>
      )}
    </header>
  )
}
