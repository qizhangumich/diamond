import type { MetadataRoute } from 'next'
import { site } from '@/config/site'

export const dynamic = 'force-static'

// Note: on a GitHub Pages *project* site (…github.io/diamond/) search engines read
// robots.txt from the domain root, not from /diamond/. This file becomes effective once
// a custom domain is used; the sitemap should be submitted in Google Search Console.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: [`${site.basePath}/admin/`] }],
    sitemap: `${site.url}/sitemap.xml`,
  }
}
