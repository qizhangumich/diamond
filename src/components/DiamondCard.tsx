import Link from 'next/link'
import { getDictionary, localePath } from '@/i18n'
import type { Diamond, Locale } from '@/lib/types'
import { formatCarat, labDisplay } from '@/lib/diamond-utils'
import { diamondWaText, waLink } from '@/lib/whatsapp'
import { formatAmount } from '@/lib/pricing'
import { DiamondArt } from './DiamondArt'
import { WhatsAppIcon } from './Icons'

export function diamondHref(locale: Locale, d: Diamond, prebuilt = true) {
  return prebuilt ? localePath(locale, `diamonds/${d.slug}`) : `${localePath(locale, 'diamonds/view')}?c=${encodeURIComponent(d.certificateNumber)}`
}

export function PriceTag({ d, locale }: { d: Diamond; locale: Locale }) {
  const t = getDictionary(locale)
  if (!d.price) return <span className="font-serif text-lg text-champagne-dark">{t.common.requestQuote}</span>
  const unit = d.price.unit === 'per_piece' ? t.common.perPiece : t.common.perCarat
  return (
    <span className="font-serif text-lg" dir="ltr">
      {d.price.currency === 'CNY' ? 'RMB' : d.price.currency} {formatAmount(d.price.amount)}{' '}
      <span className="text-xs text-stone">{unit}</span>
    </span>
  )
}

export function DiamondCard({ d, locale, prebuilt = true }: { d: Diamond; locale: Locale; prebuilt?: boolean }) {
  const t = getDictionary(locale)
  const shape = t.shapes[d.shape] ?? d.shape
  const href = diamondHref(locale, d, prebuilt)
  return (
    <article className="group flex flex-col border border-line bg-white transition-shadow hover:shadow-[0_12px_40px_-18px_rgba(29,28,26,0.35)]">
      <Link href={href} className="relative block aspect-square overflow-hidden bg-gradient-to-b from-white to-pearl">
        {d.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={d.imageUrl} alt={t.product.title(formatCarat(d.carat), shape)} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <>
            <DiamondArt
              title={`${t.common.illustration}: ${shape}`}
              className="absolute inset-[14%] transition-transform duration-700 group-hover:scale-[1.04]"
              sparkle={false}
            />
            <span className="absolute bottom-2 text-[0.6rem] tracking-[0.18em] text-stone/80 uppercase start-3">
              {t.common.illustrationShort}
            </span>
          </>
        )}
        <span className="absolute top-3 border border-line bg-white/90 px-2 py-1 text-[0.65rem] tracking-[0.14em] text-graphite start-3" dir="ltr">
          {d.lab}
        </span>
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-serif text-xl leading-snug">
          <Link href={href} className="hover:text-champagne-dark">
            {t.product.title(formatCarat(d.carat), shape)}
          </Link>
        </h3>
        <p className="mt-1.5 text-sm text-stone" dir="ltr">
          {[d.color, d.clarity, d.cut, d.productionMethod].filter(Boolean).join(' · ')}
        </p>
        <p className="mt-1 text-xs text-stone/80" dir="ltr">
          {labDisplay(d, locale)} · {d.certificateNumber}
        </p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <PriceTag d={d} locale={locale} />
          <a
            href={waLink(diamondWaText(d, locale))}
            target="_blank"
            rel="noopener"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-[#1f7a4d] hover:border-[#1f7a4d]"
            aria-label={`${t.common.whatsappInquiry} — ${d.certificateNumber}`}
          >
            <WhatsAppIcon className="h-5 w-5" />
          </a>
        </div>
      </div>
    </article>
  )
}
