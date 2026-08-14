/**
 * Dynamic sitemap generator — /sitemaps/[type]
 *
 * Supported types:
 *   active, sold            — listing sitemaps, paginated over the full feed
 *   pages-cities            — city hub pages
 *   pages-subtypes          — global + per-city property-type pages
 *   pages-cms               — CMS content pages
 *   pages                   — legacy alias: merged pages-* (kept so previously
 *                             submitted GSC URLs keep resolving)
 *   blog, static
 *
 * Oversized sitemaps are split into numbered files (active-1, active-2, ...)
 * listed by the /sitemap.xml index. A bare type serves everything when it
 * fits in one file, otherwise chunk 1. (Roadmap T1 + T10.)
 */

import { NextResponse } from 'next/server'

import { subTypes, targetCounties } from '@configs/page-generation'
import { tenant } from '@/configs/tenant.config'

import { fetchCountyCities, fetchSubTypeCount } from 'services/pageGeneration'
import { scoreAreaPage } from 'utils/areaPageScoring'

const BASE_URL = tenant.brand.siteUrl

// Self-imposed per-file cap (spec limit is 50k). Keep in sync with
// CHUNK_SIZE in sitemap.xml/route.ts. (Not exported — Next.js route files
// may only export route handlers and config fields.)
const SITEMAP_CHUNK_SIZE = 10_000

// Hard stop for pagination loops — 200 pages x 500 = 100k listings per type.
const MAX_API_PAGES = 200

type SitemapBaseType =
  | 'active'
  | 'sold'
  | 'pages'
  | 'pages-cities'
  | 'pages-subtypes'
  | 'pages-cms'
  | 'blog'
  | 'static'

interface SitemapEntry {
  url: string
  lastmod?: string
  changefreq?: string
  priority?: number
}

// ─── Generators ───────────────────────────────────────────────────

async function generateActive(): Promise<SitemapEntry[]> {
  try {
    const { APISearch } = await import('services/API')
    const { generateStaticPropertyUrl } = await import('utils/propertyUrls')

    const entries: SitemapEntry[] = []
    const seen = new Set<string>()

    for (let pageNum = 1; pageNum <= MAX_API_PAGES; pageNum++) {
      const response = await APISearch.fetch(
        {
          get: {
            status: 'A',
            resultsPerPage: 500,
            pageNum,
            sortBy: 'createdOnDesc',
            listings: true,
            fields: 'mlsNumber,address,updatedOn'
          },
          post: {}
        },
        undefined
      )

      const listings = response?.listings
      if (!listings || listings.length === 0) break

      for (const listing of listings as any[]) {
        const url = `${BASE_URL}${generateStaticPropertyUrl(listing.address || {})}`
        if (seen.has(url)) continue
        seen.add(url)
        entries.push({
          url,
          // Real timestamp or nothing — never stamp new Date() over a
          // missing lastmod (roadmap T1).
          lastmod: listing.updatedOn
            ? new Date(listing.updatedOn).toISOString()
            : undefined,
          changefreq: 'daily',
          priority: 0.8
        })
      }

      const numPages = Number(response?.numPages) || 1
      if (pageNum >= numPages) break
    }

    return entries
  } catch {
    return []
  }
}

async function generateSold(): Promise<SitemapEntry[]> {
  try {
    // Try loading from property index first (pre-scored)
    const { loadPropertyIndex } = await import('services/propertyIndex')
    const index = await loadPropertyIndex()

    if (index.length > 0) {
      return index
        .filter((entry) => entry.score >= 1)
        .map((entry) => ({
          url: `${BASE_URL}/homes/${entry.slug}`,
          lastmod: entry.lastUpdated
            ? new Date(entry.lastUpdated).toISOString()
            : undefined,
          changefreq: entry.score >= 3 ? 'monthly' : 'yearly',
          priority: entry.score >= 3 ? 0.6 : 0.3
        }))
    }

    // Fallback: fetch from API (paginated) and score
    const APISearchCSR = (await import('services/API/APISearchCSR')).default
    const { generateStaticPropertyUrl } = await import('utils/propertyUrls')
    const { scorePropertyPage } = await import('utils/propertyPageScoring')

    const entries: SitemapEntry[] = []
    const seen = new Set<string>()

    for (let pageNum = 1; pageNum <= MAX_API_PAGES; pageNum++) {
      const result = await APISearchCSR.searchListings({
        status: 'U',
        lastStatus: 'Sld',
        resultsPerPage: 500,
        pageNum,
        sortBy: 'updatedOnDesc',
        fields:
          'mlsNumber,status,lastStatus,soldDate,soldPrice,images[1],updatedOn,address,details.description,history,estimate.value'
      })

      const listings = result?.listings
      if (!listings || listings.length === 0) break

      for (const listing of listings) {
        const pageScore = scorePropertyPage({
          status: listing.status,
          lastStatus: listing.lastStatus,
          soldDate: listing.soldDate ?? undefined,
          soldPrice: listing.soldPrice,
          images: listing.images,
          history: listing.history,
          estimate: listing.estimate,
          details: listing.details
            ? { description: listing.details.description }
            : null,
          address: listing.address
            ? { city: listing.address.city, area: listing.address.area }
            : null
        })

        if (pageScore.score >= 1) {
          const url = `${BASE_URL}${generateStaticPropertyUrl(listing.address || {})}`
          if (seen.has(url)) continue
          seen.add(url)
          entries.push({
            url,
            lastmod: listing.updatedOn
              ? new Date(listing.updatedOn).toISOString()
              : undefined,
            changefreq: pageScore.score >= 3 ? 'monthly' : 'yearly',
            priority: pageScore.score >= 3 ? 0.6 : 0.3
          })
        }
      }

      const numPages = Number(result?.numPages) || 1
      if (pageNum >= numPages) break
    }

    return entries
  } catch {
    return []
  }
}

async function generatePagesCities(): Promise<SitemapEntry[]> {
  const entries: SitemapEntry[] = []
  try {
    for (const county of targetCounties) {
      const cities = await fetchCountyCities(county)
      for (const city of cities) {
        const citySlug = city.name.toLowerCase().replace(/\s+/g, '-')
        const cityScore = scoreAreaPage({
          pageType: 'city',
          listingCount: city.activeCount ?? 0
        })
        if (cityScore.score >= 1) {
          entries.push({
            url: `${BASE_URL}/${citySlug}`,
            changefreq: cityScore.score >= 3 ? 'weekly' : 'monthly',
            priority: cityScore.score >= 3 ? 0.7 : 0.3
          })
        }
      }
    }
  } catch {
    /* API not available */
  }
  return entries
}

async function generatePagesSubtypes(): Promise<SitemapEntry[]> {
  const entries: SitemapEntry[] = []

  // Roadmap T31: only tenant-scoped subtypes enter sitemaps.
  const scope = tenant.siteScope
  const scopedSubTypes = subTypes.filter((st) =>
    scope.subTypes.includes(st.slug)
  )

  // Global property-type aggregate pages: /condos, /single-family-homes, etc.
  if (scope.pageTypes.includes('property-type')) {
    for (const st of scopedSubTypes) {
      entries.push({
        url: `${BASE_URL}/${st.slug}`,
        changefreq: 'monthly',
        priority: 0.7
      })
    }
  }

  if (!scope.pageTypes.includes('city-subtype')) return entries

  try {
    for (const county of targetCounties) {
      const cities = await fetchCountyCities(county)
      for (const city of cities) {
        const citySlug = city.name.toLowerCase().replace(/\s+/g, '-')
        for (const st of scopedSubTypes) {
          const stCount = await fetchSubTypeCount(city.name, st)
          const stScore = scoreAreaPage({
            pageType: 'subType',
            listingCount: stCount,
            subTypeSlug: st.slug
          })
          if (stScore.score >= 1) {
            entries.push({
              url: `${BASE_URL}/${citySlug}/${st.slug}`,
              changefreq: stScore.score >= 3 ? 'weekly' : 'monthly',
              priority: stScore.score >= 3 ? 0.7 : 0.3
            })
          }
        }
      }
    }
  } catch {
    /* API not available */
  }

  return entries
}

async function generatePagesCms(): Promise<SitemapEntry[]> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL
  if (!apiUrl) return []

  try {
    const res = await fetch(`${apiUrl}/api/content-pages/sitemap`, {
      next: { tags: ['sitemap-pages'], revalidate: 3600 }
    })
    if (!res.ok) {
      console.error(
        `[sitemap] CMS fetch failed: ${res.status} ${res.statusText}`
      )
      return []
    }
    const data = (await res.json()) as {
      pages?: Array<{
        slug: string
        updated_at: string
        published_at: string | null
      }>
    }
    if (!data.pages) return []

    return data.pages.map((p) => {
      const slug = p.slug.startsWith('/') ? p.slug.slice(1) : p.slug
      const ts = p.updated_at || p.published_at
      return {
        url: `${BASE_URL}/${slug}`,
        lastmod: ts ? new Date(ts).toISOString() : undefined,
        changefreq: 'monthly',
        priority: 0.7
      }
    })
  } catch (err) {
    console.error('[sitemap] CMS fetch threw:', err)
    return []
  }
}

// Legacy merged view of all pages-* sitemaps; CMS wins on URL conflicts.
async function generatePages(): Promise<SitemapEntry[]> {
  const [cities, subtypes, cms] = await Promise.all([
    generatePagesCities(),
    generatePagesSubtypes(),
    generatePagesCms()
  ])
  const byUrl = new Map<string, SitemapEntry>()
  for (const e of [...cities, ...subtypes, ...cms]) byUrl.set(e.url, e)
  return Array.from(byUrl.values())
}

async function generateBlog(): Promise<SitemapEntry[]> {
  try {
    const APIBlogs = (await import('services/API/APIBlogs')).default
    const { blogs } = await APIBlogs.getBlogs({
      status: 'published',
      limit: 1000
    })

    return blogs.map(
      (blog: {
        slug: string
        updated_at: Date
        published_at: Date | null
      }) => ({
        url: `${BASE_URL}/blog/${blog.slug}`,
        lastmod: new Date(
          blog.updated_at || blog.published_at || new Date()
        ).toISOString(),
        changefreq: 'monthly',
        priority: 0.6
      })
    )
  } catch {
    return []
  }
}

function generateStatic(): SitemapEntry[] {
  const staticPages: Array<[string, string, number]> = [
    ['', 'weekly', 1.0],
    ['/about', 'monthly', 0.8],
    ['/blog', 'daily', 0.8],
    ['/contact', 'monthly', 0.7],
    ['/listings', 'daily', 0.9],
    ['/agents', 'weekly', 0.8],
    ['/home-value', 'monthly', 0.7],
    ['/search/gallery', 'daily', 0.9],
    ['/search/advanced', 'daily', 0.8],
    ['/ai-search', 'weekly', 0.8],
    ['/recently-reduced', 'daily', 0.7],
    ['/open-houses', 'daily', 0.7],
    ['/browse', 'weekly', 0.6],
    ['/newest-listings', 'daily', 0.8],
    ['/privacy', 'yearly', 0.5],
    ['/terms', 'yearly', 0.5]
  ]
  return staticPages.map(([path, changefreq, priority]) => ({
    url: `${BASE_URL}${path}`,
    changefreq,
    priority
  }))
}

// ─── Route handler ────────────────────────────────────────────────

const generators: Record<
  SitemapBaseType,
  () => Promise<SitemapEntry[]> | SitemapEntry[]
> = {
  active: generateActive,
  sold: generateSold,
  pages: generatePages,
  'pages-cities': generatePagesCities,
  'pages-subtypes': generatePagesSubtypes,
  'pages-cms': generatePagesCms,
  blog: generateBlog,
  static: generateStatic
}

// "active-2" -> { base: "active", chunk: 2 }; "active" -> { base, chunk: null }
function parseTypeParam(
  type: string
): { base: SitemapBaseType; chunk: number | null } | null {
  const match = type.match(/^([a-z-]+?)(?:-(\d+))?$/)
  if (!match) return null
  const [, maybeBase, chunkStr] = match
  // Chunk suffix must not swallow named types like "pages-cities".
  if (chunkStr === undefined) {
    return maybeBase in generators
      ? { base: maybeBase as SitemapBaseType, chunk: null }
      : null
  }
  if (maybeBase in generators) {
    return { base: maybeBase as SitemapBaseType, chunk: parseInt(chunkStr, 10) }
  }
  return null
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ type: string }> }
) {
  const { type } = await params

  const parsed = parseTypeParam(type)
  if (!parsed) {
    return NextResponse.json({ error: 'Invalid sitemap type' }, { status: 404 })
  }

  const allEntries = await generators[parsed.base]()

  let entries = allEntries
  if (parsed.chunk !== null) {
    const start = (parsed.chunk - 1) * SITEMAP_CHUNK_SIZE
    entries = allEntries.slice(start, start + SITEMAP_CHUNK_SIZE)
    if (entries.length === 0 && parsed.chunk > 1) {
      return NextResponse.json({ error: 'Chunk out of range' }, { status: 404 })
    }
  } else if (allEntries.length > SITEMAP_CHUNK_SIZE) {
    // Bare type on an oversized set: serve chunk 1; the index lists the
    // numbered files.
    entries = allEntries.slice(0, SITEMAP_CHUNK_SIZE)
  }

  const urlEntries = entries.map(
    (e) =>
      `  <url>\n    <loc>${escapeXml(e.url)}</loc>${e.lastmod ? `\n    <lastmod>${e.lastmod}</lastmod>` : ''}${e.changefreq ? `\n    <changefreq>${e.changefreq}</changefreq>` : ''}${e.priority != null ? `\n    <priority>${e.priority}</priority>` : ''}\n  </url>`
  )

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urlEntries,
    '</urlset>'
  ].join('\n')

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600'
    }
  })
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}
