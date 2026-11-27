import { getDictionary, localePath } from '@/i18n'
import type { Locale } from '@/lib/types'
import { pageMetadata, absoluteUrl } from '@/lib/seo'
import { diamonds } from '@/lib/data'
import { PageHeader } from '@/components/PageHeader'
import { DiamondCollection } from '@/components/DiamondCollection'
import { JsonLd } from '@/components/JsonLd'
import { formatCarat } from '@/lib/diamond-utils'

type Props = { params: Promise<{ locale: Locale }> }

export async function generateMetadata({ params }: Props) {
  const { locale } = await params
  const t = getDictionary(locale)
  return pageMetadata(locale, 'diamonds', t.collection.metaTitle, t.collection.metaDescription)
}

export default async function CollectionPage({ params }: Props) {
  const { locale } = await params
  const t = getDictionary(locale)
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: t.collection.title,
          numberOfItems: diamonds.length,
          itemListElement: diamonds.map((d, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            url: absoluteUrl(localePath(locale, `diamonds/${d.slug}`)),
            name: t.product.title(formatCarat(d.carat), t.shapes[d.shape] ?? d.shape),
          })),
        }}
      />
      <PageHeader eyebrow={t.nav.collection} title={t.collection.title} lead={t.collection.lead} />
      <div className="container-lux py-10 md:py-14">
        <DiamondCollection locale={locale} initial={diamonds} />
      </div>
    </>
  )
}
