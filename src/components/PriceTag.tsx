'use client'
import { getDictionary } from '@/i18n'
import type { Diamond, Locale } from '@/lib/types'
import { useCurrency } from './CurrencyProvider'

export function PriceTag({ d, locale }: { d: Diamond; locale: Locale }) {
  const t = getDictionary(locale)
  const { currency, money } = useCurrency()
  if (!d.price) return <span className="font-serif text-lg text-champagne-dark">{t.common.requestQuote}</span>
  const unit = d.price.unit === 'per_piece' ? t.common.perPiece : t.common.perCarat
  return (
    <span className="font-serif text-lg" dir="ltr">
      {currency} {money(d.price.amount, d.price.currency)}{' '}
      <span className="text-xs text-stone">{unit}</span>
    </span>
  )
}
