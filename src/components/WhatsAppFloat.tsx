import { getDictionary } from '@/i18n'
import type { Locale } from '@/lib/types'
import { waLink } from '@/lib/whatsapp'
import { WhatsAppIcon } from './Icons'

export function WhatsAppFloat({ locale }: { locale: Locale }) {
  const t = getDictionary(locale)
  return (
    <a
      href={waLink(t.wa.general)}
      target="_blank"
      rel="noopener"
      aria-label={t.common.whatsappInquiry}
      className="fixed bottom-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#1f7a4d] text-white shadow-lg shadow-charcoal/20 transition-transform hover:scale-105 end-5"
    >
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  )
}
