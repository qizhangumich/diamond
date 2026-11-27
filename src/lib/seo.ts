import type { Metadata } from 'next'
import { site } from '@/config/site'
import { localePath } from '@/i18n'
import type { Locale } from './types'

export function absoluteUrl(routePath: string): string {
  return `${site.url}${routePath}`
}

export function pageMetadata(locale: Locale, path: string, title: string, description: string): Metadata {
  const url = absoluteUrl(localePath(locale, path))
  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: {
        en: absoluteUrl(localePath('en', path)),
        ar: absoluteUrl(localePath('ar', path)),
        'x-default': absoluteUrl(localePath('en', path)),
      },
    },
    openGraph: {
      title,
      description,
      url,
      siteName: locale === 'ar' ? site.nameAr : site.name,
      locale: locale === 'ar' ? 'ar_AE' : 'en_AE',
      alternateLocale: locale === 'ar' ? ['en_AE'] : ['ar_AE'],
      type: 'website',
    },
    twitter: { card: 'summary', title, description },
  }
}
