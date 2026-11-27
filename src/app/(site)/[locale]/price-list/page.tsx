import { getDictionary } from '@/i18n'
import type { Locale } from '@/lib/types'
import { pageMetadata } from '@/lib/seo'
import { priceList } from '@/lib/data'
import { PageHeader } from '@/components/PageHeader'
import { PriceListExplorer } from '@/components/PriceListExplorer'

type Props = { params: Promise<{ locale: Locale }> }

export async function generateMetadata({ params }: Props) {
  const { locale } = await params
  const t = getDictionary(locale)
  return pageMetadata(locale, 'price-list', t.priceList.metaTitle, t.priceList.metaDescription)
}

export default async function PriceListPage({ params }: Props) {
  const { locale } = await params
  const t = getDictionary(locale)
  return (
    <>
      <PageHeader eyebrow={t.nav.priceList} title={t.priceList.title} lead={t.priceList.lead} />
      <div className="container-lux py-10 md:py-14">
        <PriceListExplorer locale={locale} initial={priceList} />
      </div>
    </>
  )
}
