/**
 * Sitemap index — points to per-type sitemaps at /sitemaps/[type]
 *
 * Page-type sitemaps are segmented (roadmap T10) so GSC reports coverage
 * per type. Listing sitemaps over the per-file cap are listed as numbered
 * chunks (active-1, active-2, ...) per roadmap T1.
 */

import { tenant } from '@/configs/tenant.config'

const BASE_URL = tenant.brand.siteUrl

// Keep in sync with SITEMAP_CHUNK_SIZE in sitemaps/[type]/route.ts.
const CHUNK_SIZE = 10_000

// Types that are always a single file.
const SINGLE_TYPES = [
  'pages-cities',
  'pages-subtypes',
  'pages-cms',
  'blog',
  'static'
] as const

async function countActive(): Promise<number> {
  try {
    const { APISearch } = await import('services/API')
    const response = await APISearch.fetch(
      {
        get: { status: 'A', listings: false, resultsPerPage: 1 },
        post: {}
      },
      undefined
    )
    return Number(response?.count) || 0
  } catch {
    return 0
  }
}

async function countSold(): Promise<number> {
  try {
    const { loadPropertyIndex } = await import('services/propertyIndex')
    const index = await loadPropertyIndex()
    if (index.length > 0) {
      return index.filter((entry) => entry.score >= 1).length
    }
    // Fallback: unscored API count — an upper bound, which at worst lists a
    // trailing chunk that renders short. Harmless for crawlers.
    const APISearchCSR = (await import('services/API/APISearchCSR')).default
    const result = await APISearchCSR.searchListings({
      status: 'U',
      lastStatus: 'Sld',
      listings: false,
      resultsPerPage: 1
    })
    return Number(result?.count) || 0
  } catch {
    return 0
  }
}

function chunkNames(base: string, count: number): string[] {
  if (count <= CHUNK_SIZE) return [base]
  const chunks = Math.ceil(count / CHUNK_SIZE)
  return Array.from({ length: chunks }, (_, i) => `${base}-${i + 1}`)
}

export async function GET() {
  const now = new Date().toISOString()

  const [activeCount, soldCount] = await Promise.all([
    countActive(),
    countSold()
  ])

  const types: string[] = [
    ...chunkNames('active', activeCount),
    ...chunkNames('sold', soldCount),
    ...SINGLE_TYPES
  ]

  const entries = types.map(
    (type) =>
      `  <sitemap>\n    <loc>${BASE_URL}/sitemaps/${type}</loc>\n    <lastmod>${now}</lastmod>\n  </sitemap>`
  )

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</sitemapindex>'
  ].join('\n')

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600'
    }
  })
}
