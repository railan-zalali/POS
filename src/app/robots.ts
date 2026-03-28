import type { MetadataRoute } from 'next'
import { getSiteUrl } from '@/lib/utils/site'

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl()

  return {
    rules: {
      userAgent: '*',
      disallow: '/',
    },
    host: siteUrl,
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
