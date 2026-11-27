import type { Metadata } from 'next'
import { site } from '@/config/site'

// "/" picks the visitor's language, defaulting to English.
export const metadata: Metadata = {
  title: `${site.name} — Certified lab-grown diamonds for the GCC`,
  alternates: {
    canonical: `${site.url}/en/`,
    languages: { en: `${site.url}/en/`, ar: `${site.url}/ar/`, 'x-default': `${site.url}/en/` },
  },
}

const base = site.basePath
const script = `(function(){var l=(navigator.languages||[navigator.language||'']).join(',').toLowerCase();location.replace('${base}/'+(/^ar|,ar/.test(l)?'ar':'en')+'/');})();`

export default function RootRedirect() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: script }} />
      <noscript>
        <meta httpEquiv="refresh" content={`0; url=${base}/en/`} />
      </noscript>
      <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8 text-center">
        <p className="font-serif text-3xl tracking-[0.18em]">GULF <span className="text-champagne-dark">LAB</span> DIAMONDS</p>
        <div className="flex gap-4">
          <a className="btn btn-dark" href={`${base}/en/`}>English</a>
          <a className="btn btn-outline" href={`${base}/ar/`} lang="ar">العربية</a>
        </div>
      </main>
    </>
  )
}
