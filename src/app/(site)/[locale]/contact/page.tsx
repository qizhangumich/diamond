import { getDictionary } from '@/i18n'
import type { Locale } from '@/lib/types'
import { pageMetadata } from '@/lib/seo'
import { PageHeader } from '@/components/PageHeader'
import { InquiryForm } from '@/components/InquiryForm'
import { WhatsAppIcon } from '@/components/Icons'
import { waLink } from '@/lib/whatsapp'
import { site } from '@/config/site'

type Props = { params: Promise<{ locale: Locale }> }

export async function generateMetadata({ params }: Props) {
  const { locale } = await params
  const t = getDictionary(locale)
  return pageMetadata(locale, 'contact', t.contact.metaTitle, t.contact.metaDescription)
}

export default async function ContactPage({ params }: Props) {
  const { locale } = await params
  const t = getDictionary(locale)
  const c = t.contact
  return (
    <>
      <PageHeader eyebrow={t.nav.contact} title={c.title} lead={c.lead} />
      <div className="container-lux grid gap-12 py-12 lg:grid-cols-[1fr_1.6fr]">
        <div className="space-y-5">
          <a href={waLink(t.wa.general)} target="_blank" rel="noopener" className="group block border border-line bg-white p-6 hover:border-[#1f7a4d]">
            <WhatsAppIcon className="h-7 w-7 text-[#1f7a4d]" />
            <p className="mt-3 font-serif text-2xl">{c.whatsappTitle}</p>
            <p className="mt-1 text-sm text-stone">{c.whatsappBody}</p>
            {site.whatsappNumber && <p className="mt-2 text-sm" dir="ltr">+{site.whatsappNumber}</p>}
          </a>
          {site.email && (
            <a href={`mailto:${site.email}`} className="block border border-line bg-white p-6 hover:border-champagne-dark">
              <p className="font-serif text-2xl">{c.emailTitle}</p>
              <p className="mt-1 text-sm" dir="ltr">{site.email}</p>
            </a>
          )}
          <p className="text-sm text-stone">{c.hours}</p>
          <p className="text-xs tracking-[0.14em] text-champagne-dark uppercase">{t.footer.markets}</p>
        </div>
        <div>
          <h2 className="font-serif text-3xl">{c.formTitle}</h2>
          <div className="mt-6">
            <InquiryForm locale={locale} type="general" />
          </div>
        </div>
      </div>
    </>
  )
}
