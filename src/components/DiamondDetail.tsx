import Link from 'next/link'
import { getDictionary, localePath } from '@/i18n'
import type { Diamond, Locale } from '@/lib/types'
import { formatCarat, formatMeasurements, labDisplay } from '@/lib/diamond-utils'
import { diamondWaText, waLink } from '@/lib/whatsapp'
import { DiamondArt } from './DiamondArt'
import { PriceTag } from './DiamondCard'
import { InquiryForm } from './InquiryForm'
import { WhatsAppIcon } from './Icons'

const LAB_SITES: Record<string, string> = {
  IGI: 'https://www.igi.org/',
  NGTC: 'https://www.ngtc.com.cn/',
  GIA: 'https://www.gia.edu/report-check-landing',
}

export function DiamondDetail({ d, locale }: { d: Diamond; locale: Locale }) {
  const t = getDictionary(locale)
  const p = t.product
  const shape = t.shapes[d.shape] ?? d.shape
  const title = p.title(formatCarat(d.carat), shape)
  const grade = (v: string | null) => (v ? (t.grades[v] ? `${v} — ${t.grades[v]}` : v) : null)

  const rows: [string, string | null, boolean?][] = [
    [p.certificateNumber, d.certificateNumber, true],
    [p.lab, labDisplay(d, locale), true],
    [p.method, d.productionMethod, true],
    [p.carat, `${formatCarat(d.carat)} ct`, true],
    [p.measurements, formatMeasurements(d.measurements), true],
    [p.shape, shape],
    [p.color, d.color, true],
    [p.clarity, d.clarity, true],
    [p.cut, grade(d.cut)],
    [p.proportions, grade(d.proportions)],
    [p.finish, grade(d.finish)],
    [p.polish, grade(d.polish)],
    [p.symmetry, grade(d.symmetry)],
    [p.availability, t.availability[d.availability]],
  ]

  return (
    <div className="container-lux py-8 md:py-12">
      <nav aria-label="Breadcrumb" className="text-xs tracking-[0.1em] text-stone uppercase">
        <ol className="flex flex-wrap items-center gap-2">
          <li><Link href={localePath(locale)} className="hover:text-champagne-dark">{t.nav.home}</Link></li>
          <li aria-hidden="true">/</li>
          <li><Link href={localePath(locale, 'diamonds')} className="hover:text-champagne-dark">{t.nav.collection}</Link></li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-graphite" dir="ltr">{d.certificateNumber}</li>
        </ol>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <div className="relative aspect-square border border-line bg-gradient-to-b from-white to-pearl">
            {d.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={d.imageUrl} alt={title} className="h-full w-full object-cover" />
            ) : (
              <DiamondArt title={`${t.common.illustration}: ${shape}`} className="absolute inset-[12%]" />
            )}
          </div>
          {!d.imageUrl && (
            <p className="mt-3 text-xs text-stone">
              {t.common.illustration}. {p.photoNote}
            </p>
          )}
        </div>

        <div>
          <p className="eyebrow" dir="ltr">{labDisplay(d, locale)} · {d.productionMethod}</p>
          <h1 className="mt-3 font-serif text-4xl leading-tight md:text-5xl">{title}</h1>
          <p className="mt-2 text-stone" dir="ltr">
            {[d.color, d.clarity, d.cut].filter(Boolean).join(' · ')}
          </p>

          <div className="mt-6 border-y border-line py-5">
            <p className="label">{p.price}</p>
            <PriceTag d={d} locale={locale} />
            {!d.price && <p className="mt-2 text-sm leading-relaxed text-stone">{p.quoteNote}</p>}
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={waLink(diamondWaText(d, locale))} target="_blank" rel="noopener" className="btn btn-wa">
                <WhatsAppIcon /> {t.common.whatsappInquiry}
              </a>
              <a href="#inquiry" className="btn btn-outline">{t.common.requestQuote}</a>
            </div>
          </div>

          <h2 className="mt-8 font-serif text-2xl">{p.specs}</h2>
          <dl className="mt-3 divide-y divide-line border-y border-line text-sm">
            {rows.map(([label, value, ltr]) => (
              <div key={label} className="grid grid-cols-[minmax(8rem,40%)_1fr] gap-4 py-2.5">
                <dt className="text-stone">{label}</dt>
                <dd className="text-charcoal" dir={ltr && value ? 'ltr' : undefined} title={value ? undefined : t.common.notProvidedHint}>
                  {value ?? <span className="text-stone">{t.common.notProvided}</span>}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 bg-pearl/70 p-5">
            <p className="font-serif text-lg">{p.verifyTitle}</p>
            <p className="mt-1 text-sm leading-relaxed text-graphite">{p.verifyBody(d.lab, d.certificateNumber)}</p>
            {LAB_SITES[d.lab] && (
              <a href={LAB_SITES[d.lab]} target="_blank" rel="noopener" className="mt-2 inline-block text-sm text-champagne-dark underline underline-offset-4" dir="ltr">
                {LAB_SITES[d.lab].replace(/^https:\/\/|\/$/g, '')}
              </a>
            )}
          </div>
        </div>
      </div>

      <section id="inquiry" className="mt-16 scroll-mt-24">
        <h2 className="font-serif text-3xl">{p.formTitle}</h2>
        <div className="mt-6 max-w-3xl">
          <InquiryForm locale={locale} type="product" productRef={d.certificateNumber} intro={diamondWaText(d, locale)} />
        </div>
      </section>
    </div>
  )
}
