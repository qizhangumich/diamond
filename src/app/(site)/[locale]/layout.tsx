import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import '../../globals.css'
import { fontVars } from '../../fonts'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { WhatsAppFloat } from '@/components/WhatsAppFloat'
import { CurrencyProvider } from '@/components/CurrencyProvider'
import { dirOf, getDictionary, isLocale } from '@/i18n'
import { LOCALES } from '@/lib/types'
import { site } from '@/config/site'

export const dynamicParams = false

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const t = getDictionary(locale)
  const name = locale === 'ar' ? site.nameAr : site.name
  return {
    metadataBase: new URL(site.url + '/'),
    title: { default: `${name} — ${t.brandTagline}`, template: `%s | ${name}` },
    description: t.home.metaDescription,
    applicationName: name,
    formatDetection: { telephone: false },
    icons: { icon: `${site.basePath}/favicon.svg` },
    verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
      ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
      : undefined,
  }
}

export const viewport: Viewport = {
  themeColor: '#faf7f1',
  width: 'device-width',
  initialScale: 1,
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  return (
    <html lang={locale === 'ar' ? 'ar' : 'en'} dir={dirOf(locale)} className={fontVars}>
      <body className="min-h-screen overflow-x-hidden">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">
          {locale === 'ar' ? 'انتقل إلى المحتوى' : 'Skip to content'}
        </a>
        <CurrencyProvider>
          <Header locale={locale} />
          <main id="main">{children}</main>
          <Footer locale={locale} />
          <WhatsAppFloat locale={locale} />
        </CurrencyProvider>
      </body>
    </html>
  )
}
