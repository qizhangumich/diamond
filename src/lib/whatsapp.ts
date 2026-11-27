import { site } from '@/config/site'
import { getDictionary } from '@/i18n'
import type { Diamond, Locale } from './types'
import { formatCarat } from './diamond-utils'

export function waLink(text: string): string {
  const q = `?text=${encodeURIComponent(text)}`
  return site.whatsappNumber ? `https://wa.me/${site.whatsappNumber}${q}` : `https://wa.me/${q}`
}

export function diamondWaText(d: Diamond, locale: Locale): string {
  const t = getDictionary(locale)
  return t.wa.product(
    formatCarat(d.carat),
    t.shapes[d.shape] ?? d.shape,
    d.color ?? '-',
    d.clarity ?? '-',
    d.lab || d.certificateType,
    d.certificateNumber,
  )
}
