import type { MetadataRoute } from 'next'
import { diamonds } from '@/lib/data'
import { localePath } from '@/i18n'
import { absoluteUrl } from '@/lib/seo'

export const dynamic = 'force-static'

const STATIC_PATHS: [string, number][] = [
  ['', 1],
  ['diamonds', 0.9],
  ['price-list', 0.9],
  ['large-diamonds', 0.8],
  ['about-lab-grown-diamonds', 0.6],
  ['contact', 0.5],
]

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  const entry = (path: string, priority: number) =>
    (['en', 'ar'] as const).map((locale) => ({
      url: absoluteUrl(localePath(locale, path)),
      lastModified: now,
      priority,
      alternates: {
        languages: {
          en: absoluteUrl(localePath('en', path)),
          ar: absoluteUrl(localePath('ar', path)),
          'x-default': absoluteUrl(localePath('en', path)),
        },
      },
    }))
  return [
    ...STATIC_PATHS.flatMap(([p, pr]) => entry(p, pr)),
    ...diamonds.filter((d) => d.availability !== 'sold').flatMap((d) => entry(`diamonds/${d.slug}`, 0.7)),
  ]
}
