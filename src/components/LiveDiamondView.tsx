'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { getDictionary, localePath } from '@/i18n'
import type { Diamond, Locale } from '@/lib/types'
import { diamonds as builtIn } from '@/lib/data'
import { fetchLiveDiamonds } from '@/lib/live-data'
import { DiamondDetail } from './DiamondDetail'

export function LiveDiamondView({ locale }: { locale: Locale }) {
  const t = getDictionary(locale)
  const cert = useSearchParams().get('c') ?? ''
  const [d, setD] = useState<Diamond | null | undefined>(() => builtIn.find((x) => x.certificateNumber === cert))
  useEffect(() => {
    if (d) return
    fetchLiveDiamonds().then((list) => setD(list?.find((x) => x.certificateNumber === cert) ?? null))
  }, [cert, d])

  if (d === undefined) return <div className="container-lux py-24 text-center text-stone">…</div>
  if (d === null) {
    return (
      <div className="container-lux py-24 text-center">
        <p className="font-serif text-2xl">{t.product.notFound}</p>
        <Link href={localePath(locale, 'diamonds')} className="btn btn-outline mt-6">{t.common.viewAll}</Link>
      </div>
    )
  }
  return <DiamondDetail d={d} locale={locale} />
}
