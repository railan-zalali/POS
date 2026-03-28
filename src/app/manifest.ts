import type { MetadataRoute } from 'next'
import { SITE_DESCRIPTION, SITE_NAME } from '@/lib/utils/site'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: 'TTM POS',
    description: SITE_DESCRIPTION,
    start_url: '/login',
    scope: '/',
    display: 'standalone',
    background_color: '#f6faf1',
    theme_color: '#4d9638',
    icons: [
      {
        src: '/favicon.ico',
        sizes: 'any',
        type: 'image/x-icon',
      },
    ],
  }
}
