import type { MetadataRoute } from 'next'
import { getSiteUrl } from '@/lib/utils/site'

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl()
  const lastModified = new Date()

  return [
    {
      url: `${siteUrl}/login`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.2,
    },
  ]
}
