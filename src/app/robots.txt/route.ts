/**
 * robots.txt — tenant-aware. Emits the active brand's sitemap URL so each
 * single-tenant deployment advertises only its own domain. For the default
 * tenant (floridahomefinder) the output is byte-for-byte identical to the
 * former static public/robots.txt.
 */

import { tenant } from '@/configs/tenant.config'

export async function GET() {
  // Roadmap T12: block parameterized crawl paths (filtered search URLs)
  // while carving out ?page= pagination; throttle SEO-tool bots.
  const body = `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/
Disallow: /auth/
Disallow: /_next/
Disallow: /login
Disallow: /account
Disallow: /recently-viewed
Disallow: /compare
Disallow: /unsubscribe
Disallow: /*?*
Allow: /*?page=*
Crawl-delay: 1

User-agent: AhrefsBot
Crawl-delay: 85

User-agent: AhrefsSiteAudit
Crawl-delay: 85

User-agent: SemrushBot
Crawl-delay: 85

Sitemap: ${tenant.brand.siteUrl}/sitemap.xml
`

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600'
    }
  })
}
