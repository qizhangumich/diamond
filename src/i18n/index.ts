import en, { type Dictionary } from './en'
import ar from './ar'
import { LOCALES, type Locale } from '@/lib/types'

const dictionaries: Record<Locale, Dictionary> = { en, ar }

export function isLocale(v: string): v is Locale {
  return (LOCALES as readonly string[]).includes(v)
}

export function getDictionary(locale: string): Dictionary {
  return dictionaries[isLocale(locale) ? locale : 'en']
}

export function dirOf(locale: Locale) {
  return locale === 'ar' ? 'rtl' : 'ltr'
}

export function otherLocale(locale: Locale): Locale {
  return locale === 'ar' ? 'en' : 'ar'
}

/** Route path (without basePath), always with trailing slash. */
export function localePath(locale: Locale, path = ''): string {
  const clean = path.replace(/^\/+|\/+$/g, '')
  return `/${locale}/${clean ? clean + '/' : ''}`
}

export type { Dictionary }
