import { getDictionary } from '@/i18n'
import type { Locale } from '@/lib/types'
import { pageMetadata } from '@/lib/seo'
import { PageHeader } from '@/components/PageHeader'
import { InquiryForm } from '@/components/InquiryForm'
import { DiamondArt } from '@/components/DiamondArt'
import { WhatsAppIcon } from '@/components/Icons'
import { waLink } from '@/lib/whatsapp'

type Props = { params: Promise<{ locale: Locale }> }

export async function generateMetadata({ params }: Props) {
  const { locale } = await params
  const t = getDictionary(locale)
  return pageMetadata(locale, 'large-diamonds', t.large.metaTitle, t.large.metaDescription)
}

export default async function LargePage({ params }: Props) {
  const { locale } = await params
  const t = getDictionary(locale)
  const l = t.large
  return (
    <>
      <PageHeader eyebrow={l.eyebrow} title={l.title} lead={l.lead}>
        <a href={waLink(t.wa.large)} target="_blank" rel="noopener" className="btn btn-wa mt-8">
          <WhatsAppIcon /> {t.common.whatsappInquiry}
        </a>
      </PageHeader>

      <section className="container-lux grid gap-12 py-14 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <ol className="space-y-6">
            {l.steps.map(([title, body], i) => (
              <li key={title} className="flex gap-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-champagne font-serif text-lg text-champagne-dark" dir="ltr">
                  {i + 1}
                </span>
                <div>
                  <p className="font-serif text-xl">{title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-stone">{body}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-10 bg-charcoal p-7 text-ivory">
            <div className="flex items-center gap-5">
              <DiamondArt variant="dark" title={t.common.illustration} className="h-20 w-20 shrink-0" sparkle={false} />
              <div>
                <p className="font-serif text-2xl text-champagne">{l.priceTitle}</p>
                <p className="mt-1 text-sm leading-relaxed text-ivory/75">{l.priceBody}</p>
              </div>
            </div>
          </div>
        </div>
        <div id="quote">
          <h2 className="font-serif text-3xl">{l.formTitle}</h2>
          <div className="mt-6">
            <InquiryForm locale={locale} type="large_stone" large />
          </div>
        </div>
      </section>
    </>
  )
}
