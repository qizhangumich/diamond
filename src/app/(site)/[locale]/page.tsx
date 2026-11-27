import Link from 'next/link'
import { getDictionary, localePath } from '@/i18n'
import type { Locale } from '@/lib/types'
import { pageMetadata, absoluteUrl } from '@/lib/seo'
import { featuredDiamonds, priceList } from '@/lib/data'
import { DiamondArt } from '@/components/DiamondArt'
import { DiamondCard } from '@/components/DiamondCard'
import { ArrowIcon, WhatsAppIcon } from '@/components/Icons'
import { JsonLd } from '@/components/JsonLd'
import { waLink } from '@/lib/whatsapp'
import { site } from '@/config/site'

type Props = { params: Promise<{ locale: Locale }> }

export async function generateMetadata({ params }: Props) {
  const { locale } = await params
  const t = getDictionary(locale)
  return pageMetadata(locale, '', t.home.metaTitle, t.home.metaDescription)
}

export default async function Home({ params }: Props) {
  const { locale } = await params
  const t = getDictionary(locale)
  const h = t.home
  const featured = featuredDiamonds(4)
  const shapesInList = new Set(priceList.items.map((i) => i.shape).filter(Boolean)).size

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Organization',
              '@id': `${site.url}/#org`,
              name: site.name,
              alternateName: site.nameAr,
              url: absoluteUrl(localePath(locale)),
              areaServed: ['AE', 'SA', 'QA', 'KW', 'BH', 'OM'].map((c) => ({ '@type': 'Country', name: c })),
              ...(site.whatsappNumber ? { contactPoint: { '@type': 'ContactPoint', telephone: `+${site.whatsappNumber}`, contactType: 'sales', availableLanguage: ['English', 'Arabic'] } } : {}),
            },
            { '@type': 'WebSite', '@id': `${site.url}/#website`, name: site.name, url: `${site.url}/`, inLanguage: ['en', 'ar'] },
          ],
        }}
      />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line bg-gradient-to-b from-pearl via-ivory to-ivory">
        <div className="container-lux grid items-center gap-10 py-14 md:grid-cols-[1.1fr_1fr] md:py-24">
          <div>
            <p className="eyebrow">{h.eyebrow}</p>
            <h1 className="mt-4 font-serif text-5xl leading-[1.02] font-normal sm:text-6xl lg:text-7xl">{h.title}</h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-graphite md:text-lg">{h.lead}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={localePath(locale, 'diamonds')} className="btn btn-dark">
                {h.ctaCollection} <ArrowIcon />
              </Link>
              <Link href={localePath(locale, 'price-list')} className="btn btn-outline">
                {h.ctaPriceList}
              </Link>
            </div>
            <a href={waLink(t.wa.general)} target="_blank" rel="noopener" className="mt-5 inline-flex items-center gap-2 text-sm text-[#1f7a4d] hover:underline">
              <WhatsAppIcon /> {t.common.whatsappInquiry}
            </a>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute inset-6 rounded-full bg-champagne-light/50 blur-3xl" aria-hidden="true" />
            <DiamondArt title={t.common.illustration} className="relative w-full drop-shadow-[0_30px_40px_rgba(143,114,64,0.18)]" />
            <p className="mt-2 text-center text-[0.65rem] tracking-[0.2em] text-stone uppercase">{t.common.illustrationShort}</p>
          </div>
        </div>
      </section>

      {/* Trust */}
      <section className="border-b border-line bg-white">
        <div className="container-lux grid gap-8 py-10 sm:grid-cols-3">
          {h.trust.map(([title, body]) => (
            <div key={title} className="border-champagne/40 sm:border-s sm:ps-6 first:sm:border-0 first:sm:ps-0">
              <p className="font-serif text-xl">{title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-stone">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="container-lux py-16 md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{t.nav.collection}</p>
            <h2 className="mt-2 font-serif text-4xl">{h.featuredTitle}</h2>
            <p className="mt-2 max-w-xl text-stone">{h.featuredLead}</p>
          </div>
          <Link href={localePath(locale, 'diamonds')} className="inline-flex items-center gap-2 text-sm tracking-[0.12em] text-champagne-dark uppercase">
            {t.common.viewAll} <ArrowIcon />
          </Link>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((d) => <DiamondCard key={d.slug} d={d} locale={locale} />)}
        </div>
      </section>

      {/* Intro to lab-grown */}
      <section className="border-y border-line bg-white">
        <div className="container-lux grid gap-12 py-16 md:grid-cols-[1fr_1.2fr] md:py-24">
          <div>
            <p className="eyebrow">CVD · HPHT</p>
            <h2 className="mt-2 font-serif text-4xl leading-tight">{h.introTitle}</h2>
            <p className="mt-5 leading-relaxed text-graphite">{h.introBody}</p>
            <Link href={localePath(locale, 'about-lab-grown-diamonds')} className="btn btn-outline mt-8">
              {t.common.learnMore} <ArrowIcon />
            </Link>
          </div>
          <ul className="grid gap-px self-center bg-line">
            {h.introPoints.map(([title, body], i) => (
              <li key={title} className="flex gap-5 bg-white py-6">
                <span className="font-serif text-3xl text-champagne" dir="ltr">0{i + 1}</span>
                <div>
                  <p className="font-serif text-xl">{title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-stone">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Price list teaser */}
      <section className="container-lux py-16 md:py-24">
        <div className="grid items-center gap-10 border border-line bg-gradient-to-br from-white to-pearl p-8 md:grid-cols-[1.3fr_1fr] md:p-12">
          <div>
            <p className="eyebrow">{t.nav.priceList}</p>
            <h2 className="mt-2 font-serif text-4xl">{h.priceTitle}</h2>
            <p className="mt-4 leading-relaxed text-graphite">{h.priceBody}</p>
            <Link href={localePath(locale, 'price-list')} className="btn btn-dark mt-8">
              {h.priceCta} <ArrowIcon />
            </Link>
          </div>
          <dl className="grid grid-cols-2 gap-6 text-center">
            <div className="border border-line bg-white p-6">
              <dt className="text-xs tracking-[0.14em] text-stone uppercase">{t.common.rows(priceList.items.length).replace(/^\d+\s*/, '')}</dt>
              <dd className="mt-1 font-serif text-4xl" dir="ltr">{priceList.items.length}</dd>
            </div>
            <div className="border border-line bg-white p-6">
              <dt className="text-xs tracking-[0.14em] text-stone uppercase">{t.priceList.shape}</dt>
              <dd className="mt-1 font-serif text-4xl" dir="ltr">{shapesInList}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* 5–6 ct */}
      <section className="bg-charcoal text-ivory">
        <div className="container-lux grid items-center gap-10 py-16 md:grid-cols-[1fr_1.2fr] md:py-24">
          <div className="mx-auto w-full max-w-xs">
            <DiamondArt variant="dark" title={t.common.illustration} className="w-full" />
          </div>
          <div>
            <p className="eyebrow !text-champagne">{h.largeEyebrow}</p>
            <h2 className="mt-2 font-serif text-4xl leading-tight md:text-5xl">{h.largeTitle}</h2>
            <p className="mt-5 max-w-xl leading-relaxed text-ivory/75">{h.largeBody}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={localePath(locale, 'large-diamonds')} className="btn btn-gold">
                {h.largeCta} <ArrowIcon />
              </Link>
              <a href={waLink(t.wa.large)} target="_blank" rel="noopener" className="btn btn-outline-light">
                <WhatsAppIcon /> {t.common.whatsapp}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="container-lux py-16 text-center md:py-20">
        <h2 className="font-serif text-3xl md:text-4xl">{h.contactTitle}</h2>
        <p className="mx-auto mt-3 max-w-lg text-stone">{h.contactBody}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href={waLink(t.wa.general)} target="_blank" rel="noopener" className="btn btn-wa">
            <WhatsAppIcon /> {t.common.whatsappInquiry}
          </a>
          <Link href={localePath(locale, 'contact')} className="btn btn-outline">{t.nav.contact}</Link>
        </div>
      </section>
    </>
  )
}
