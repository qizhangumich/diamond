import type { Metadata } from 'next'
import { Suspense } from 'react'
import type { Locale } from '@/lib/types'
import { LiveDiamondView } from '@/components/LiveDiamondView'

type Props = { params: Promise<{ locale: Locale }> }

// Client-rendered detail page for stones added in the admin after the last build.
// Static pages exist for every stone known at build time; this one is not indexed.
export const metadata: Metadata = { robots: { index: false, follow: true } }

export default async function ViewPage({ params }: Props) {
  const { locale } = await params
  return (
    <Suspense>
      <LiveDiamondView locale={locale} />
    </Suspense>
  )
}
