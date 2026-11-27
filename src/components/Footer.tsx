import Link from 'next/link'
import { getDictionary, localePath } from '@/i18n'
import type { Locale } from '@/lib/types'
import { site } from '@/config/site'
import { waLink } from '@/lib/whatsapp'
import { WhatsAppIcon } from './Icons'

export function Footer({ locale }: { locale: Locale }) {
  const t = getDictionary(locale)
  const year = new Date().getFullYear()
  return (
    <footer className="mt-24 bg-charcoal text-ivory/80">
      <div className="container-lux grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-serif text-2xl tracking-[0.18em] text-ivory" dir="ltr">
            GULF <span className="text-champagne">LAB</span> DIAMONDS
          </p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed">{t.footer.about}</p>
          <p className="mt-4 text-xs tracking-[0.18em] text-champagne uppercase">{t.footer.markets}</p>
          <a href={waLink(t.wa.general)} target="_blank" rel="noopener" className="btn btn-wa mt-6">
            <WhatsAppIcon /> {t.common.whatsappInquiry}
          </a>
        </div>
        <div>
          <p className="eyebrow !text-champagne">{t.footer.explore}</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className="hover:text-ivory" href={localePath(locale, 'diamonds')}>{t.nav.collection}</Link></li>
            <li><Link className="hover:text-ivory" href={localePath(locale, 'price-list')}>{t.nav.priceList}</Link></li>
            <li><Link className="hover:text-ivory" href={localePath(locale, 'large-diamonds')}>{t.nav.large}</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow !text-champagne">{t.footer.help}</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className="hover:text-ivory" href={localePath(locale, 'about-lab-grown-diamonds')}>{t.nav.about}</Link></li>
            <li><Link className="hover:text-ivory" href={localePath(locale, 'contact')}>{t.nav.contact}</Link></li>
            {site.email && (
              <li><a className="hover:text-ivory" href={`mailto:${site.email}`} dir="ltr">{site.email}</a></li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-ivory/10">
        <div className="container-lux space-y-2 py-6 text-xs leading-relaxed text-ivory/55">
          <p>{t.footer.priceNote}</p>
          <p>{t.footer.imageNote}</p>
          <p>{t.footer.privacy}</p>
          <p>© {year} {locale === 'ar' ? site.nameAr : site.name}. {t.footer.rights}</p>
        </div>
      </div>
    </footer>
  )
}
