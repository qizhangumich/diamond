import Link from 'next/link'
import { getDictionary, localePath } from '@/i18n'
import type { Locale } from '@/lib/types'
import { pageMetadata, absoluteUrl } from '@/lib/seo'
import { PageHeader } from '@/components/PageHeader'
import { JsonLd } from '@/components/JsonLd'
import { ArrowIcon } from '@/components/Icons'

type Props = { params: Promise<{ locale: Locale }> }

export async function generateMetadata({ params }: Props) {
  const { locale } = await params
  const t = getDictionary(locale)
  return pageMetadata(locale, 'about-lab-grown-diamonds', t.about.metaTitle, t.about.metaDescription)
}

export default async function AboutPage({ params }: Props) {
  const { locale } = await params
  const t = getDictionary(locale)
  const a = t.about
  const sections = [
    { id: 'what', title: a.whatTitle },
    { id: 'cvd', title: a.cvdTitle },
    { id: 'hpht', title: a.hphtTitle },
    { id: 'vs-natural', title: a.vsTitle },
    { id: 'certificates', title: a.certTitle },
    { id: '4cs', title: a.fourCsTitle },
  ]
  const Paras = ({ items }: { items: string[] }) => <div className="prose-lux">{items.map((p) => <p key={p}>{p}</p>)}</div>

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: a.title,
          description: a.metaDescription,
          inLanguage: locale,
          mainEntityOfPage: absoluteUrl(localePath(locale, 'about-lab-grown-diamonds')),
        }}
      />
      <PageHeader eyebrow={t.nav.about} title={a.title} lead={a.lead} />
      <div className="container-lux grid gap-12 py-12 lg:grid-cols-[14rem_1fr]">
        <nav aria-label={a.toc} className="lg:sticky lg:top-28 lg:self-start">
          <p className="label">{a.toc}</p>
          <ul className="mt-2 space-y-2 text-sm">
            {sections.map((s) => (
              <li key={s.id}><a href={`#${s.id}`} className="text-graphite hover:text-champagne-dark">{s.title}</a></li>
            ))}
          </ul>
        </nav>

        <article className="max-w-3xl space-y-16">
          <section id="what" className="scroll-mt-28">
            <h2 className="font-serif text-3xl">{a.whatTitle}</h2>
            <Paras items={a.whatBody} />
          </section>

          <div className="grid gap-6 md:grid-cols-2">
            <section id="cvd" className="scroll-mt-28 border border-line bg-white p-6">
              <p className="eyebrow">CVD</p>
              <h2 className="mt-2 font-serif text-2xl">{a.cvdTitle}</h2>
              <Paras items={a.cvdBody} />
            </section>
            <section id="hpht" className="scroll-mt-28 border border-line bg-white p-6">
              <p className="eyebrow">HPHT</p>
              <h2 className="mt-2 font-serif text-2xl">{a.hphtTitle}</h2>
              <Paras items={a.hphtBody} />
            </section>
          </div>

          <section id="vs-natural" className="scroll-mt-28">
            <h2 className="font-serif text-3xl">{a.vsTitle}</h2>
            <div className="relative mt-6 overflow-x-auto border border-line bg-white">
              <table className="w-full min-w-[30rem] text-sm">
                <thead>
                  <tr className="bg-pearl text-start">
                    {a.vsHead.map((h, i) => <th key={i} scope="col" className="px-4 py-3 text-start font-medium">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {a.vsRows.map(([k, lab, nat]) => (
                    <tr key={k} className="border-t border-line">
                      <th scope="row" className="px-4 py-3 text-start font-normal text-stone">{k}</th>
                      <td className="px-4 py-3">{lab}</td>
                      <td className="px-4 py-3">{nat}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-sm text-stone">{a.vsNote}</p>
          </section>

          <section id="certificates" className="scroll-mt-28">
            <h2 className="font-serif text-3xl">{a.certTitle}</h2>
            <Paras items={a.certBody} />
          </section>

          <section id="4cs" className="scroll-mt-28">
            <h2 className="font-serif text-3xl">{a.fourCsTitle}</h2>
            <div className="mt-6 grid gap-px bg-line sm:grid-cols-2">
              {a.fourCs.map(([k, v]) => (
                <div key={k} className="bg-white p-6">
                  <p className="font-serif text-2xl text-champagne-dark">{k}</p>
                  <p className="mt-2 text-sm leading-relaxed text-graphite">{v}</p>
                </div>
              ))}
            </div>
            <h3 className="mt-12 font-serif text-2xl">{a.glossaryTitle}</h3>
            <dl className="mt-4 divide-y divide-line border-y border-line text-sm">
              {a.glossary.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[8rem_1fr] gap-4 py-2.5">
                  <dt className="font-medium" dir="ltr">{k}</dt>
                  <dd className="text-graphite">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="flex flex-wrap gap-3">
            <Link href={localePath(locale, 'diamonds')} className="btn btn-dark">{t.home.ctaCollection} <ArrowIcon /></Link>
            <Link href={localePath(locale, 'price-list')} className="btn btn-outline">{t.home.ctaPriceList}</Link>
          </div>
        </article>
      </div>
    </>
  )
}
