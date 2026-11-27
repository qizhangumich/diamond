import { notFound } from 'next/navigation'
import { getDictionary, localePath } from '@/i18n'
import type { Locale } from '@/lib/types'
import { pageMetadata, absoluteUrl } from '@/lib/seo'
import { diamonds, getDiamond, similarDiamonds } from '@/lib/data'
import { DiamondDetail } from '@/components/DiamondDetail'
import { DiamondCard } from '@/components/DiamondCard'
import { JsonLd } from '@/components/JsonLd'
import { formatCarat, formatMeasurements } from '@/lib/diamond-utils'
import { site } from '@/config/site'
import { convert, DEFAULT_CURRENCY } from '@/lib/currency'

type Props = { params: Promise<{ locale: Locale; slug: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return diamonds.map((d) => ({ slug: d.slug }))
}

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params
  const d = getDiamond(slug)
  if (!d) return {}
  const t = getDictionary(locale)
  const shape = t.shapes[d.shape] ?? d.shape
  const c = formatCarat(d.carat)
  return pageMetadata(
    locale,
    `diamonds/${d.slug}`,
    t.product.metaTitle(c, shape, d.color ?? '', d.clarity ?? '', d.lab),
    t.product.metaDescription(c, shape, d.color ?? '', d.clarity ?? '', d.lab, d.certificateNumber),
  )
}

export default async function DiamondPage({ params }: Props) {
  const { locale, slug } = await params
  const d = getDiamond(slug)
  if (!d) notFound()
  const t = getDictionary(locale)
  const shape = t.shapes[d.shape] ?? d.shape
  const url = absoluteUrl(localePath(locale, `diamonds/${d.slug}`))
  const prop = (name: string, value: string | null) => (value ? [{ '@type': 'PropertyValue', name, value }] : [])

  // Structured data describes only what the source states. No price is invented:
  // offers are included only when a validated selling price exists.
  const product = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: t.product.title(formatCarat(d.carat), shape),
    description: t.product.metaDescription(formatCarat(d.carat), shape, d.color ?? '', d.clarity ?? '', d.lab, d.certificateNumber),
    sku: d.certificateNumber,
    mpn: d.certificateNumber,
    category: 'Lab-grown diamond',
    material: 'Laboratory-grown diamond',
    url,
    brand: { '@type': 'Brand', name: site.name },
    weight: { '@type': 'QuantitativeValue', value: d.carat, unitText: 'ct' },
    additionalProperty: [
      ...prop('Shape', shape),
      ...prop('Colour', d.color),
      ...prop('Clarity', d.clarity),
      ...prop('Cut', d.cut),
      ...prop('Polish', d.polish),
      ...prop('Symmetry', d.symmetry),
      ...prop('Measurements', formatMeasurements(d.measurements)),
      ...prop('Production method', d.productionMethod),
      ...prop('Grading laboratory', d.certificateType),
      ...prop('Certificate number', d.certificateNumber),
    ],
    ...(d.price
      ? {
          offers: {
            '@type': 'Offer',
            price: Math.round(convert(d.price.unit === 'per_carat' ? d.price.amount * d.carat : d.price.amount, d.price.currency, DEFAULT_CURRENCY)),
            priceCurrency: DEFAULT_CURRENCY,
            availability: d.availability === 'available' ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder',
            url,
          },
        }
      : {}),
  }
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: t.nav.home, item: absoluteUrl(localePath(locale)) },
      { '@type': 'ListItem', position: 2, name: t.nav.collection, item: absoluteUrl(localePath(locale, 'diamonds')) },
      { '@type': 'ListItem', position: 3, name: product.name, item: url },
    ],
  }

  return (
    <>
      <JsonLd data={product} />
      <JsonLd data={breadcrumbs} />
      <DiamondDetail d={d} locale={locale} />
      <section className="container-lux pb-8">
        <h2 className="font-serif text-3xl">{t.product.related}</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {similarDiamonds(d).map((x) => <DiamondCard key={x.slug} d={x} locale={locale} />)}
        </div>
      </section>
    </>
  )
}
