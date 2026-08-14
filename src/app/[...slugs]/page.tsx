import React from 'react'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import ReactMarkdown from 'react-markdown'

import {
  Box,
  Breadcrumbs,
  Card,
  CardContent,
  Chip,
  Container,
  Grid,
  Link,
  Typography
} from '@mui/material'

import {
  activeMarkets,
  allActiveCities,
  findNearbyCities,
  getSubTypeBySlug,
  subTypes
} from '@configs/page-generation'
import PageWithSidebar from '@/components/layouts/PageWithSidebar'
import AboutTheArea from '@/components/property-detail/sections/AboutTheArea'
import CitySidebar from '@/components/sidebar/CitySidebar'
import PageTemplate from '@/components/templates/PageTemplate'
import { tenant } from '@/configs/tenant.config'
import AreaValueTrends from '@shared/AreaValueTrends'
import ListingsGrid from '@shared/ListingsGrid'
import MarketTimelineGraph from '@shared/MarketTimelineGraph'
import RelatedReading from '@shared/RelatedReading'
import StructuredData from '@shared/StructuredData'

import type { ContentPage } from 'services/API/APIContentPages'
import APIContentPages from 'services/API/APIContentPages'
import {
  buildSubTypeFilters,
  fetchCityNeighborhoods,
  fetchListingCount,
  fetchListingStats,
  fetchSubTypeCount,
  fetchZipCodesForCity,
  findCommunityNameCollisions,
  formatPrice
} from 'services/pageGeneration'
import { renderSeoMeta, type TemplateContext } from 'services/seoMetaTemplates'
import { scoreAreaPage } from 'utils/areaPageScoring'
import {
  breadcrumbSchema,
  faqSchema,
  localBusinessSchema
} from 'utils/structuredData'
import type { ParsedCleanSlug } from 'utils/templateEngine'
import {
  generateCleanUrl,
  generateHeadingVariations,
  generateMetaTitle,
  parseCleanSlug,
  slugToDisplayName
} from 'utils/templateEngine'

export const revalidate = 300

// Build breadcrumb items for structured data
function buildBreadcrumbs(
  parsed: ParsedCleanSlug,
  cityName: string,
  baseUrl: string
): Array<{ name: string; url: string }> {
  const items: Array<{ name: string; url: string }> = [
    { name: 'Home', url: baseUrl },
    { name: 'Florida', url: `${baseUrl}/search/gallery` }
  ]

  if (parsed.pageType === 'property-type' && parsed.subType) {
    const stConfig = getSubTypeBySlug(parsed.subType)
    items.push({
      name: stConfig?.label || slugToDisplayName(parsed.subType),
      url: `${baseUrl}/${parsed.subType}`
    })
    return items
  }

  if (cityName) {
    items.push({ name: cityName, url: `${baseUrl}/${parsed.city}` })
  }

  if (parsed.pageType === 'city-subtype' && parsed.subType) {
    const stConfig = getSubTypeBySlug(parsed.subType)
    items.push({
      name: stConfig?.label || slugToDisplayName(parsed.subType),
      url: `${baseUrl}/${parsed.city}/${parsed.subType}`
    })
  } else if (parsed.pageType === 'city-neighborhood' && parsed.neighborhood) {
    items.push({
      name: slugToDisplayName(parsed.neighborhood),
      url: `${baseUrl}/${parsed.city}/${parsed.neighborhood}`
    })
  } else if (parsed.pageType === 'city-zip' && parsed.zip) {
    items.push({
      name: parsed.zip,
      url: `${baseUrl}/${parsed.city}/${parsed.zip}`
    })
  } else if (parsed.pageType === 'city-schools') {
    items.push({ name: 'Schools', url: `${baseUrl}/${parsed.city}/schools` })
  }

  return items
}

interface CleanPageProps {
  params: Promise<{ slugs: string[] }>
}

// Roadmap T31: page types outside the tenant's scope stay reachable for
// users but demote to noindex,follow (T62 Tier-2) regardless of score.
// Disabled subtype slugs demote the same way.
function scopedRobots(
  pageType: (typeof tenant.siteScope.pageTypes)[number],
  scoreDirective: string,
  subTypeSlug?: string
): string {
  const scope = tenant.siteScope
  if (!scope.pageTypes.includes(pageType)) return 'noindex, follow'
  if (subTypeSlug && !scope.subTypes.includes(subTypeSlug)) {
    return 'noindex, follow'
  }
  return scoreDirective
}

// Roadmap T23 default meta-description formula: live count + median from the
// same stats query that renders the page. Returns null when the data is
// missing so callers keep their existing fallback copy. Admin-configured SEO
// templates still override this.
function liveStatsDescription(
  areaLabel: string,
  count: number,
  median: number | null | undefined,
  itemLabel = 'homes'
): string | null {
  if (!count || !median) return null
  return `${tenant.brand.siteName} has ${count.toLocaleString('en-US')} ${itemLabel} for sale in ${areaLabel} with a median list price of ${formatPrice(median)}. Search every ${areaLabel} listing, updated every 15 minutes.`
}

// ---------------------------------------------------------------------------
// Metadata
// ---------------------------------------------------------------------------

export async function generateMetadata(
  props: CleanPageProps
): Promise<Metadata> {
  const { slugs } = await props.params
  const fullSlug = slugs.join('/')

  let cmsPage: ContentPage | null = null
  try {
    cmsPage = await APIContentPages.getPageBySlug(fullSlug)
  } catch {
    // No CMS page
  }
  const hasCmsContent = !!(cmsPage && cmsPage.status === 'published')

  const base = await generateAreaMetadata(props, hasCmsContent)
  if (!hasCmsContent || !cmsPage) return base

  // A published CMS page is what actually renders on this slug (see
  // renderCmsPage), so its per-page SEO fields override the
  // template-generated metadata wherever they are set.
  const baseTitle = typeof base.title === 'string' ? base.title : undefined
  const title = cmsPage.meta_title || baseTitle || cmsPage.title
  const description =
    cmsPage.meta_description || (base.description ?? undefined)
  const canonical =
    cmsPage.canonical_url ||
    (base.alternates?.canonical as string | undefined) ||
    `${tenant.brand.siteUrl}/${fullSlug}`
  const ogImages = cmsPage.featured_image_url
    ? [{ url: cmsPage.featured_image_url, width: 1200, height: 630 }]
    : base.openGraph?.images

  return {
    ...base,
    title,
    description,
    ...(cmsPage.meta_keywords?.length
      ? { keywords: cmsPage.meta_keywords }
      : {}),
    ...(cmsPage.robots ? { robots: cmsPage.robots } : {}),
    alternates: { ...base.alternates, canonical },
    openGraph: {
      ...base.openGraph,
      title,
      description,
      ...(ogImages ? { images: ogImages } : {})
    },
    twitter: {
      ...base.twitter,
      title,
      description,
      ...(cmsPage.featured_image_url
        ? { images: [cmsPage.featured_image_url] }
        : {})
    }
  }
}

async function generateAreaMetadata(
  props: CleanPageProps,
  hasCmsContent: boolean
): Promise<Metadata> {
  const { slugs } = await props.params
  const parsed = parseCleanSlug(slugs)
  if (!parsed) return {}

  const baseUrl = tenant.brand.siteUrl
  const cityName = slugToDisplayName(parsed.city)

  switch (parsed.pageType) {
    case 'property-type': {
      const stConfig = getSubTypeBySlug(parsed.subType!)
      if (!stConfig) return {}
      const marketLabel = activeMarkets[0]?.label ?? 'South Florida'
      let title = `${stConfig.label} for Sale in ${marketLabel} (${new Date().getFullYear()})`
      const stats = await fetchListingStats({}, buildSubTypeFilters(stConfig))
      let description =
        liveStatsDescription(
          marketLabel,
          stats.count,
          stats.med,
          stConfig.label.toLowerCase()
        ) ||
        `Browse ${stConfig.label.toLowerCase()} for sale across ${marketLabel}. View photos, prices, and property details. Updated daily on ${tenant.brand.siteName}.`
      const tctx: TemplateContext = {
        SUBTYPE: stConfig.label.replace(/s$/, ''),
        SUBTYPE_PLURAL: stConfig.label
      }
      if (stats.count > 0) tctx.COUNT = stats.count.toLocaleString('en-US')
      if (stats.avg) tctx.AVG_PRICE = formatPrice(stats.avg)
      if (stats.med) tctx.MEDIAN_PRICE = formatPrice(stats.med)
      if (stats.min) tctx.MIN_PRICE = formatPrice(stats.min)
      if (stats.max) tctx.MAX_PRICE = formatPrice(stats.max)
      const tpl = await renderSeoMeta('property_type', tctx)
      if (tpl) {
        title = tpl.title
        description = tpl.description
      }
      const ogImageUrl = `${baseUrl}/api/og/city?slug=${encodeURIComponent(parsed.subType!)}`
      return {
        title,
        description,
        robots: scopedRobots('property-type', 'index, follow', stConfig.slug),
        alternates: { canonical: `${baseUrl}/${parsed.subType}` },
        openGraph: {
          title,
          description,
          type: 'website',
          images: [{ url: ogImageUrl, width: 1200, height: 630 }]
        },
        twitter: {
          card: 'summary_large_image',
          title,
          description,
          images: [ogImageUrl]
        }
      }
    }
    case 'city': {
      const stats = await fetchListingStats({ city: cityName })
      const count = stats.count
      const pageScore = scoreAreaPage({
        pageType: 'city',
        listingCount: count,
        hasCmsContent
      })
      const countText = count > 0 ? `${count.toLocaleString('en-US')} ` : ''
      // T31/T60: club-framed tenants lead city pages with the club angle.
      const clubFramed = tenant.siteScope.cityPageFraming === 'club'
      let title = clubFramed
        ? `${cityName}, FL Country Club Communities & Homes for Sale`
        : `${countText}Homes for Sale in ${cityName}, FL (${new Date().getFullYear()})`
      let description =
        liveStatsDescription(`${cityName}, FL`, count, stats.med) ||
        `Browse ${countText}homes for sale in ${cityName}, FL. View photos, prices, and property details. Updated daily on ${tenant.brand.siteName}.`
      const tctx: TemplateContext = { CITY: cityName }
      if (count > 0) tctx.COUNT = count.toLocaleString('en-US')
      if (stats.avg) tctx.AVG_PRICE = formatPrice(stats.avg)
      if (stats.med) tctx.MEDIAN_PRICE = formatPrice(stats.med)
      if (stats.min) tctx.MIN_PRICE = formatPrice(stats.min)
      if (stats.max) tctx.MAX_PRICE = formatPrice(stats.max)
      const tpl = await renderSeoMeta('city', tctx)
      if (tpl) {
        title = tpl.title
        description = tpl.description
      }
      const ogImageUrl = `${baseUrl}/api/og/city?slug=${encodeURIComponent(parsed.city)}`
      return {
        title,
        description,
        robots: scopedRobots('city', pageScore.indexDirective),
        alternates: { canonical: `${baseUrl}/${parsed.city}` },
        openGraph: {
          title,
          description,
          type: 'website',
          images: [{ url: ogImageUrl, width: 1200, height: 630 }]
        },
        twitter: {
          card: 'summary_large_image',
          title,
          description,
          images: [ogImageUrl]
        }
      }
    }
    case 'city-subtype': {
      const stConfig = getSubTypeBySlug(parsed.subType!)
      if (!stConfig) return {}
      const stats = await fetchListingStats(
        { city: cityName },
        buildSubTypeFilters(stConfig)
      )
      const count = stats.count
      const pageScore = scoreAreaPage({
        pageType: 'subType',
        listingCount: count,
        subTypeSlug: stConfig.slug,
        hasCmsContent
      })
      const countText = count > 0 ? `${count.toLocaleString('en-US')} ` : ''
      let title = generateMetaTitle(cityName, stConfig.label, count)
      let description =
        liveStatsDescription(
          `${cityName}, FL`,
          count,
          stats.med,
          stConfig.label
        ) ||
        `Browse ${countText}${stConfig.label} for sale in ${cityName}, FL. View photos, prices, and property details. Updated daily on ${tenant.brand.siteName}.`
      const tctx: TemplateContext = {
        CITY: cityName,
        SUBTYPE: stConfig.label.replace(/s$/, ''),
        SUBTYPE_PLURAL: stConfig.label
      }
      if (count > 0) tctx.COUNT = count.toLocaleString('en-US')
      if (stats.avg) tctx.AVG_PRICE = formatPrice(stats.avg)
      if (stats.med) tctx.MEDIAN_PRICE = formatPrice(stats.med)
      if (stats.min) tctx.MIN_PRICE = formatPrice(stats.min)
      if (stats.max) tctx.MAX_PRICE = formatPrice(stats.max)
      const tpl = await renderSeoMeta('city_subtype', tctx)
      if (tpl) {
        title = tpl.title
        description = tpl.description
      }
      const ogImageUrl = `${baseUrl}/api/og/city?slug=${encodeURIComponent(`${parsed.city}/${parsed.subType}`)}`
      return {
        title,
        description,
        robots: scopedRobots(
          'city-subtype',
          pageScore.indexDirective,
          stConfig.slug
        ),
        alternates: {
          canonical: `${baseUrl}/${parsed.city}/${parsed.subType}`
        },
        openGraph: {
          title,
          description,
          type: 'website',
          images: [{ url: ogImageUrl, width: 1200, height: 630 }]
        },
        twitter: {
          card: 'summary_large_image',
          title,
          description,
          images: [ogImageUrl]
        }
      }
    }
    case 'city-schools': {
      const pageScore = scoreAreaPage({
        pageType: 'schools',
        listingCount: 0,
        hasCmsContent
      })
      const title = `Schools in ${cityName}, FL`
      const description = `Explore schools in ${cityName}, Florida. Find top-rated public and private schools near your new home.`
      const ogImageUrl = `${baseUrl}/api/og/city?slug=${encodeURIComponent(`${parsed.city}/schools`)}`
      return {
        title,
        description,
        robots: scopedRobots('city-schools', pageScore.indexDirective),
        openGraph: {
          title,
          description,
          type: 'website',
          images: [{ url: ogImageUrl, width: 1200, height: 630 }]
        },
        twitter: {
          card: 'summary_large_image',
          title,
          description,
          images: [ogImageUrl]
        }
      }
    }
    case 'city-zip': {
      const stats = await fetchListingStats({ city: cityName, zip: parsed.zip })
      const count = stats.count
      const pageScore = scoreAreaPage({
        pageType: 'zip',
        listingCount: count,
        hasCmsContent
      })
      const countText = count > 0 ? `${count.toLocaleString('en-US')} ` : ''
      let title = `${countText}Homes for Sale in ${cityName}, FL ${parsed.zip} (${new Date().getFullYear()})`
      let description =
        liveStatsDescription(`${cityName} ${parsed.zip}`, count, stats.med) ||
        `Browse ${countText}homes for sale in ${cityName} zip code ${parsed.zip}, FL. Updated daily.`
      const tctx: TemplateContext = { CITY: cityName, ZIP: parsed.zip! }
      if (count > 0) tctx.COUNT = count.toLocaleString('en-US')
      if (stats.avg) tctx.AVG_PRICE = formatPrice(stats.avg)
      if (stats.med) tctx.MEDIAN_PRICE = formatPrice(stats.med)
      if (stats.min) tctx.MIN_PRICE = formatPrice(stats.min)
      if (stats.max) tctx.MAX_PRICE = formatPrice(stats.max)
      const tpl = await renderSeoMeta('zipcode', tctx)
      if (tpl) {
        title = tpl.title
        description = tpl.description
      }
      const ogImageUrl = `${baseUrl}/api/og/city?slug=${encodeURIComponent(`${parsed.city}/${parsed.zip}`)}`
      return {
        title,
        description,
        robots: scopedRobots('city-zip', pageScore.indexDirective),
        openGraph: {
          title,
          description,
          type: 'website',
          images: [{ url: ogImageUrl, width: 1200, height: 630 }]
        },
        twitter: {
          card: 'summary_large_image',
          title,
          description,
          images: [ogImageUrl]
        }
      }
    }
    case 'city-neighborhood': {
      const neighborhoodName = slugToDisplayName(parsed.neighborhood!)
      const stats = await fetchListingStats({
        city: cityName,
        neighborhood: neighborhoodName
      })
      const count = stats.count
      const pageScore = scoreAreaPage({
        pageType: 'neighborhood',
        listingCount: count,
        hasCmsContent
      })
      let title = `Homes for Sale in ${neighborhoodName}, ${cityName}, FL`
      let description =
        liveStatsDescription(
          `${neighborhoodName}, ${cityName}`,
          count,
          stats.med
        ) ||
        `Browse homes for sale in ${neighborhoodName}, ${cityName}, FL. View photos, prices, and property details.`
      const tctx: TemplateContext = {
        CITY: cityName,
        NEIGHBORHOOD: neighborhoodName,
        COMMUNITY: neighborhoodName
      }
      if (count > 0) tctx.COUNT = count.toLocaleString('en-US')
      if (stats.avg) tctx.AVG_PRICE = formatPrice(stats.avg)
      if (stats.med) tctx.MEDIAN_PRICE = formatPrice(stats.med)
      if (stats.min) tctx.MIN_PRICE = formatPrice(stats.min)
      if (stats.max) tctx.MAX_PRICE = formatPrice(stats.max)
      const tpl = await renderSeoMeta('neighborhood', tctx)
      if (tpl) {
        title = tpl.title
        description = tpl.description
      }
      const ogImageUrl = `${baseUrl}/api/og/city?slug=${encodeURIComponent(`${parsed.city}/${parsed.neighborhood}`)}`
      return {
        title,
        description,
        robots: scopedRobots('city-neighborhood', pageScore.indexDirective),
        openGraph: {
          title,
          description,
          type: 'website',
          images: [{ url: ogImageUrl, width: 1200, height: 630 }]
        },
        twitter: {
          card: 'summary_large_image',
          title,
          description,
          images: [ogImageUrl]
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default async function CleanCatchAllPage(props: CleanPageProps) {
  const { slugs } = await props.params
  const parsed = parseCleanSlug(slugs)
  if (!parsed) notFound()

  const cityName = slugToDisplayName(parsed.city)

  // Check CMS for a content page matching this slug
  const fullSlug = slugs.join('/')
  let cmsPage: ContentPage | null = null
  try {
    cmsPage = await APIContentPages.getPageBySlug(fullSlug)
  } catch {
    // No CMS page found — fall back to dynamic rendering
  }

  const baseUrl = tenant.brand.siteUrl
  const hasCmsContent = !!(cmsPage && cmsPage.status === 'published')

  if (hasCmsContent && cmsPage) {
    return renderCmsPage(cmsPage, parsed, cityName, baseUrl)
  }

  switch (parsed.pageType) {
    case 'property-type':
      return renderPropertyTypePage(parsed, baseUrl)
    case 'city':
      return renderCityPage(parsed, cityName, baseUrl, hasCmsContent)
    case 'city-subtype':
      return renderSubTypePage(parsed, cityName, baseUrl, hasCmsContent)
    case 'city-schools':
      return renderSchoolsPage(parsed, cityName, baseUrl, hasCmsContent)
    case 'city-zip':
      return renderZipPage(parsed, cityName, baseUrl, hasCmsContent)
    case 'city-neighborhood':
      return renderNeighborhoodPage(parsed, cityName, baseUrl, hasCmsContent)
    default:
      notFound()
  }
}

// ---------------------------------------------------------------------------
// Property-Type (Global Aggregate) Page
// ---------------------------------------------------------------------------

async function renderPropertyTypePage(
  parsed: ParsedCleanSlug,
  baseUrl: string
) {
  const stConfig = getSubTypeBySlug(parsed.subType!)
  if (!stConfig) notFound()

  const marketLabel = activeMarkets[0]?.label ?? 'South Florida'
  const countyNames = activeMarkets.flatMap((m) => m.counties)
  const countyList =
    countyNames.length > 0
      ? `${countyNames.slice(0, -1).join(', ')}${countyNames.length > 1 ? ', and ' : ''}${countyNames[countyNames.length - 1]} ${countyNames.length === 1 ? 'County' : 'Counties'}`
      : marketLabel

  const allCities: string[] = []
  for (const market of activeMarkets) {
    for (const cities of Object.values(market.citiesByCounty)) {
      for (const city of cities) {
        if (!allCities.includes(city.name)) allCities.push(city.name)
      }
    }
  }

  const breadcrumbItems = buildBreadcrumbs(parsed, '', baseUrl)

  return (
    <PageTemplate>
      <StructuredData data={breadcrumbSchema(breadcrumbItems)} />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Breadcrumbs sx={{ mb: 3 }}>
          {breadcrumbItems.map((item, i) =>
            i < breadcrumbItems.length - 1 ? (
              <Link key={item.url} href={item.url} color="inherit">
                {item.name}
              </Link>
            ) : (
              <Typography key={item.url} color="text.primary">
                {item.name}
              </Typography>
            )
          )}
        </Breadcrumbs>

        <Box sx={{ mb: 4 }}>
          <Typography
            variant="h3"
            component="h1"
            fontWeight="bold"
            gutterBottom
          >
            {stConfig.label} for Sale in {marketLabel}
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Browse {stConfig.label.toLowerCase()} listings across {countyList}.
          </Typography>
        </Box>

        {/* Property Listings — global, no city filter */}
        <ListingsGrid
          propertyType={stConfig.propertyType || stConfig.label}
          limit={24}
        />

        {/* Cities grid — internal links to per-city subtype pages */}
        {allCities.length > 0 && (
          <Box sx={{ mt: 5 }}>
            <Typography variant="h5" component="h2" gutterBottom>
              Find {stConfig.label} in
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {allCities.map((city) => (
                <Chip
                  key={city}
                  label={city}
                  component="a"
                  href={generateCleanUrl(city, parsed.subType)}
                  clickable
                  variant="outlined"
                />
              ))}
            </Box>
          </Box>
        )}

        <Box sx={{ mt: 5, p: 3, bgcolor: 'grey.100', borderRadius: 2 }}>
          <Typography variant="h6" gutterBottom>
            Explore More
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            {subTypes
              .filter((st) => st.slug !== parsed.subType)
              .slice(0, 12)
              .map((st) => (
                <Chip
                  key={st.slug}
                  label={st.label}
                  component="a"
                  href={`/${st.slug}`}
                  clickable
                  variant="outlined"
                />
              ))}
          </Box>
        </Box>

        {/* Related Reading — blog cross-linking via tag match */}
        <RelatedReading
          pageType="property_type"
          subtype={parsed.subType}
          propertyType={parsed.subType}
          propertyTypeLabel={stConfig.label}
        />
      </Container>

      <StructuredData
        data={faqSchema([
          {
            question: `How many ${stConfig.label.toLowerCase()} are for sale in ${marketLabel}?`,
            answer: `Inventory for ${stConfig.label.toLowerCase()} across ${marketLabel} changes daily. Browse our live listings on ${tenant.brand.siteName} to see all currently available ${stConfig.label.toLowerCase()}.`
          },
          {
            question: `What's the average price of ${stConfig.label.toLowerCase()} in ${marketLabel}?`,
            answer: `${stConfig.label} prices vary widely by city and neighborhood across ${marketLabel}. Browse current listings on ${tenant.brand.siteName} for up-to-date pricing in your target area.`
          },
          {
            question: `Which cities have the most ${stConfig.label.toLowerCase()} available?`,
            answer: `${stConfig.label} are available across all major cities in ${marketLabel}. Click any city above to see local inventory and pricing.`
          },
          {
            question: `How do I buy ${stConfig.label.toLowerCase()} in ${marketLabel}?`,
            answer: `Buying ${stConfig.label.toLowerCase()} in ${marketLabel} typically takes 30-60 days from accepted offer to closing. ${tenant.brand.teamName} guides you through every step.`
          }
        ])}
      />
    </PageTemplate>
  )
}

// ---------------------------------------------------------------------------
// CMS Page Renderer
// ---------------------------------------------------------------------------

function renderCmsPage(
  page: ContentPage,
  parsed: ParsedCleanSlug,
  cityName: string,
  baseUrl: string
) {
  const breadcrumbItems = buildBreadcrumbs(parsed, cityName, baseUrl)

  return (
    <PageTemplate>
      <StructuredData data={breadcrumbSchema(breadcrumbItems)} />
      {page.structured_data && <StructuredData data={page.structured_data} />}
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Breadcrumbs sx={{ mb: 3 }}>
          {breadcrumbItems.map((item, i) =>
            i < breadcrumbItems.length - 1 ? (
              <Link key={item.url} href={item.url} color="inherit">
                {item.name}
              </Link>
            ) : (
              <Typography key={item.url} color="text.primary">
                {item.name}
              </Typography>
            )
          )}
        </Breadcrumbs>
        <Typography variant="h3" component="h1" gutterBottom>
          {page.title}
        </Typography>
        {page.content?.modules?.map(
          (mod: { type: string; data: { content?: string } }, i: number) => (
            <Box key={i} sx={{ mb: 3 }}>
              {mod.type === 'text' && mod.data.content && (
                // Backend prompt now requests Markdown (see
                // backend/src/services/aiContent.ts `generatePageContent`).
                // Rendering via react-markdown removes the stored-XSS sink
                // that existed when this was injected via
                // dangerouslySetInnerHTML. Legacy rows that still contain
                // raw HTML will render as literal text — safe by default.
                <Box sx={{ typography: 'body1' }}>
                  <ReactMarkdown>{mod.data.content}</ReactMarkdown>
                </Box>
              )}
            </Box>
          )
        )}
      </Container>
    </PageTemplate>
  )
}

// ---------------------------------------------------------------------------
// City Page
// ---------------------------------------------------------------------------

async function renderCityPage(
  parsed: ParsedCleanSlug,
  cityName: string,
  baseUrl: string,
  hasCmsContent: boolean
) {
  const [count, neighborhoods, zipCodes] = await Promise.all([
    fetchListingCount(cityName),
    fetchCityNeighborhoods(cityName),
    fetchZipCodesForCity(cityName)
  ])
  const breadcrumbItems = buildBreadcrumbs(parsed, cityName, baseUrl)
  const pageScore = scoreAreaPage({
    pageType: 'city',
    listingCount: count,
    hasCmsContent
  })

  return (
    <PageTemplate>
      <StructuredData data={breadcrumbSchema(breadcrumbItems)} />
      <StructuredData
        data={localBusinessSchema({
          city: cityName,
          state: 'FL',
          zipCode: zipCodes[0] ?? ''
        })}
      />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Breadcrumbs sx={{ mb: 3 }}>
          {breadcrumbItems.map((item, i) =>
            i < breadcrumbItems.length - 1 ? (
              <Link key={item.url} href={item.url} color="inherit">
                {item.name}
              </Link>
            ) : (
              <Typography key={item.url} color="text.primary">
                {item.name}
              </Typography>
            )
          )}
        </Breadcrumbs>

        <PageWithSidebar sidebar={<CitySidebar city={cityName} />}>
          <Box sx={{ mb: 4 }}>
            <Typography variant="h3" component="h1" gutterBottom>
              {count > 0 ? `${count.toLocaleString()} ` : ''}Homes for Sale in{' '}
              {cityName}, FL
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Browse homes for sale in {cityName}, Florida.
            </Typography>
          </Box>

          {/* Living in {City} — demographics, schools, market stats. SSR'd
              so the rich content is in the HTML for crawlers. */}
          {(() => {
            const cityCoord = allActiveCities.find(
              (c) => c.name.toLowerCase() === cityName.toLowerCase()
            )
            return (
              <AboutTheArea
                cityName={cityName}
                coordinates={
                  cityCoord
                    ? { lat: cityCoord.lat, lng: cityCoord.lng }
                    : undefined
                }
                variant="city"
                id="living-in"
              />
            )
          })()}

          {/* Property Listings */}
          <ListingsGrid city={cityName} limit={12} />

          {/* Market Timeline Graph */}
          <Typography variant="h5" component="h2" gutterBottom sx={{ mt: 4 }}>
            {cityName} Housing Market
          </Typography>
          <MarketTimelineGraph city={cityName} />
          <AreaValueTrends city={cityName} />

          {/* Sub-types */}
          <Typography variant="h5" component="h3" gutterBottom sx={{ mt: 4 }}>
            {cityName} Florida Real Estate — Browse by Property Type
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 4 }}>
            {subTypes.map((st) => (
              <Chip
                key={st.slug}
                label={st.label}
                component="a"
                href={generateCleanUrl(cityName, st.slug)}
                clickable
                variant="outlined"
              />
            ))}
          </Box>

          {/* Neighborhoods */}
          {neighborhoods.length > 0 && (
            <>
              <Typography variant="h5" gutterBottom sx={{ mt: 4 }}>
                Neighborhoods in {cityName}
              </Typography>
              <Grid container spacing={2}>
                {neighborhoods
                  .sort((a, b) => (b.activeCount ?? 0) - (a.activeCount ?? 0))
                  .map((hood) => {
                    const hoodSlug = hood.name
                      .toLowerCase()
                      .replace(/\s+/g, '-')
                    return (
                      <Grid item xs={12} sm={6} md={4} key={hood.name}>
                        <Card variant="outlined">
                          <CardContent>
                            <Link
                              href={generateCleanUrl(cityName, hoodSlug)}
                              underline="hover"
                            >
                              <Typography variant="h6">{hood.name}</Typography>
                            </Link>
                            <Typography variant="body2" color="text.secondary">
                              {(hood.activeCount ?? 0).toLocaleString()} active
                              listings
                            </Typography>
                          </CardContent>
                        </Card>
                      </Grid>
                    )
                  })}
              </Grid>
            </>
          )}

          {/* Zip Codes */}
          {zipCodes.length > 0 && (
            <>
              <Typography variant="h5" gutterBottom sx={{ mt: 4 }}>
                Zip Codes in {cityName}
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {zipCodes.map((zip) => (
                  <Chip
                    key={zip}
                    label={zip}
                    component="a"
                    href={generateCleanUrl(cityName, zip)}
                    clickable
                    variant="outlined"
                  />
                ))}
              </Box>
            </>
          )}

          {/* Nearby Cities */}
          {(() => {
            // Radius-based: 20 miles, expanding to 50 if fewer than 12 found.
            const radiusMatches = findNearbyCities(cityName)
            // Fallback: city has no coords or isn't in active markets — fall
            // back to the full active-market city list so the section still
            // renders meaningful links (e.g., CMS pages for cities outside
            // the markets config).
            const unique =
              radiusMatches.length > 0
                ? radiusMatches
                : [
                    ...new Set(
                      activeMarkets
                        .flatMap((m) => Object.values(m.citiesByCounty).flat())
                        .map((c) => c.name)
                        .filter(
                          (n) => n.toLowerCase() !== cityName.toLowerCase()
                        )
                    )
                  ]
            if (unique.length === 0) return null
            return (
              <Box sx={{ mt: 4 }}>
                <Typography variant="h5" gutterBottom>
                  Explore Nearby Cities
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {unique.map((city) => (
                    <Chip
                      key={city}
                      label={city}
                      component="a"
                      href={generateCleanUrl(city)}
                      clickable
                      variant="outlined"
                    />
                  ))}
                </Box>
              </Box>
            )
          })()}

          {/* Links */}
          <Box sx={{ mt: 4, p: 3, bgcolor: 'grey.100', borderRadius: 2 }}>
            <Typography variant="h6" gutterBottom>
              Explore More
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Link href={generateCleanUrl(cityName, 'schools')}>
                <Typography variant="body2" color="primary" fontWeight="bold">
                  Schools in {cityName} →
                </Typography>
              </Link>
              <Link href={`/listings/${parsed.city}`}>
                <Typography variant="body2" color="primary" fontWeight="bold">
                  Search All Listings in {cityName} →
                </Typography>
              </Link>
            </Box>
          </Box>

          {/* Related Reading — blog cross-linking via tag match */}
          <RelatedReading
            pageType="city"
            city={cityName}
            citySlug={parsed.city}
          />
        </PageWithSidebar>
      </Container>
      {process.env.NODE_ENV === 'development' && (
        <Box
          sx={{
            position: 'fixed',
            bottom: 80,
            right: 10,
            bgcolor: 'rgba(0,0,0,0.7)',
            color: '#fff',
            p: 1,
            borderRadius: 1,
            fontSize: 11,
            zIndex: 9999
          }}
        >
          Area Score: {pageScore.score} | {pageScore.indexDirective}
        </Box>
      )}
      <StructuredData
        data={faqSchema([
          {
            question: `How much does it cost to buy a home in ${cityName}, FL?`,
            answer: `Home prices in ${cityName} vary by property type. Browse current listings on ${tenant.brand.siteName} for up-to-date pricing.`
          },
          {
            question: `Is ${cityName}, FL a good place to buy real estate?`,
            answer: `${cityName} is located in South Florida and offers a strong real estate market. Contact ${tenant.brand.teamName} for a personalized market analysis.`
          },
          {
            question: `How long does it take to buy a home in ${cityName}?`,
            answer: `The home buying process in ${cityName} typically takes 30-60 days from accepted offer to closing, depending on financing and inspection timelines.`
          },
          {
            question: `What neighborhoods are popular in ${cityName}, FL?`,
            answer: `${cityName} has several sought-after neighborhoods. Browse our neighborhood guides to explore options that match your lifestyle.`
          }
        ])}
      />
    </PageTemplate>
  )
}

// ---------------------------------------------------------------------------
// Sub-Type Page
// ---------------------------------------------------------------------------

async function renderSubTypePage(
  parsed: ParsedCleanSlug,
  cityName: string,
  baseUrl: string,
  hasCmsContent: boolean
) {
  const stConfig = getSubTypeBySlug(parsed.subType!)
  if (!stConfig) notFound()

  const count = await fetchSubTypeCount(cityName, stConfig)
  const breadcrumbItems = buildBreadcrumbs(parsed, cityName, baseUrl)
  const headings = generateHeadingVariations(
    cityName,
    '',
    'Florida',
    stConfig.label,
    count > 0 ? count : undefined
  )
  const pageScore = scoreAreaPage({
    pageType: 'subType',
    listingCount: count,
    subTypeSlug: stConfig.slug,
    hasCmsContent
  })

  const otherSubTypes = subTypes.filter((st) => st.slug !== parsed.subType)

  return (
    <PageTemplate>
      <StructuredData data={breadcrumbSchema(breadcrumbItems)} />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <PageWithSidebar
          sidebar={<CitySidebar city={cityName} pageType="subtype" />}
        >
          <Typography
            variant="h3"
            component="h1"
            fontWeight="bold"
            gutterBottom
          >
            {headings.h1 || `${stConfig.label} in ${cityName}, FL`}
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Browse {count > 0 ? `${count.toLocaleString()} ` : ''}
            {stConfig.label.toLowerCase()} currently available in {cityName},
            Florida.
          </Typography>

          {/* Property Listings */}
          <ListingsGrid
            city={cityName}
            propertyType={stConfig.propertyType || stConfig.label}
            limit={12}
          />

          {/* Market Timeline */}
          <Box sx={{ mb: 4 }}>
            <MarketTimelineGraph city={cityName} />
          </Box>

          {/* Other Sub-Types */}
          <Box sx={{ mt: 4, p: 3, bgcolor: 'grey.100', borderRadius: 2 }}>
            <Typography variant="h6" gutterBottom>
              More in {cityName}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {otherSubTypes.slice(0, 10).map((st) => (
                <Chip
                  key={st.slug}
                  label={st.label}
                  component={Link}
                  href={generateCleanUrl(cityName, st.slug)}
                  clickable
                  variant="outlined"
                />
              ))}
            </Box>
          </Box>

          {/* Related Reading — blog cross-linking via tag match */}
          <RelatedReading
            pageType="city_subtype"
            city={cityName}
            citySlug={parsed.city}
            subtype={parsed.subType}
            subtypeLabel={stConfig.label}
          />
        </PageWithSidebar>
      </Container>
      {process.env.NODE_ENV === 'development' && (
        <Box
          sx={{
            position: 'fixed',
            bottom: 80,
            right: 10,
            bgcolor: 'rgba(0,0,0,0.7)',
            color: '#fff',
            p: 1,
            borderRadius: 1,
            fontSize: 11,
            zIndex: 9999
          }}
        >
          Area Score: {pageScore.score} | {pageScore.indexDirective}
        </Box>
      )}
      <StructuredData
        data={faqSchema([
          {
            question: `How much does a ${stConfig.label.toLowerCase()} cost in ${cityName}, FL?`,
            answer: `${stConfig.label} prices in ${cityName} vary by location, size, and amenities. Browse current ${stConfig.label.toLowerCase()} listings on ${tenant.brand.siteName} for up-to-date pricing in your target neighborhoods.`
          },
          {
            question: `Are ${stConfig.label.toLowerCase()} a good investment in ${cityName}, FL?`,
            answer: `${stConfig.label} in ${cityName} can be a strong investment depending on your goals — primary residence, vacation home, or rental. Contact ${tenant.brand.teamName} for a personalized market analysis specific to ${stConfig.label.toLowerCase()} in ${cityName}.`
          },
          {
            question: `How many ${stConfig.label.toLowerCase()} are available in ${cityName}?`,
            answer: `Inventory for ${stConfig.label.toLowerCase()} in ${cityName} changes daily. Browse our live listings on ${tenant.brand.siteName} to see all currently available ${stConfig.label.toLowerCase()} matching your criteria.`
          },
          {
            question: `What's the buying process for ${stConfig.label.toLowerCase()} in ${cityName}, FL?`,
            answer: `Buying a ${stConfig.label.toLowerCase().replace(/s$/, '')} in ${cityName} typically takes 30-60 days from accepted offer to closing, depending on financing and inspection timelines. ${tenant.brand.teamName} guides you through every step.`
          }
        ])}
      />
    </PageTemplate>
  )
}

// ---------------------------------------------------------------------------
// Neighborhood Page
// ---------------------------------------------------------------------------

async function renderNeighborhoodPage(
  parsed: ParsedCleanSlug,
  cityName: string,
  baseUrl: string,
  hasCmsContent: boolean
) {
  const neighborhoodName = slugToDisplayName(parsed.neighborhood || '')
  const breadcrumbItems = buildBreadcrumbs(parsed, cityName, baseUrl)
  const [count, communityStats, nameCollisions] = await Promise.all([
    fetchListingCount(cityName),
    // T18: live stats for the computed intro paragraph
    fetchListingStats({ city: cityName, neighborhood: neighborhoodName }),
    // T28: same-named communities in other cities
    findCommunityNameCollisions(neighborhoodName, cityName).catch(
      () => [] as string[]
    )
  ])
  const pageScore = scoreAreaPage({
    pageType: 'neighborhood',
    listingCount: count,
    hasCmsContent
  })

  // T18: data-computed opening paragraph — clauses render only when the
  // feed carries the value (standing rule: no zeros or nulls).
  const introClauses: string[] = []
  if (communityStats.count > 0) {
    introClauses.push(
      `${neighborhoodName} currently has ${communityStats.count.toLocaleString('en-US')} ${communityStats.count === 1 ? 'home' : 'homes'} for sale`
    )
    if (
      communityStats.min > 0 &&
      communityStats.max > 0 &&
      communityStats.min !== communityStats.max
    ) {
      introClauses.push(
        `ranging in price from approximately ${formatPrice(communityStats.min)} to ${formatPrice(communityStats.max)}`
      )
    }
    if (communityStats.med > 0) {
      introClauses.push(
        `with a median list price of ${formatPrice(communityStats.med)}`
      )
    }
  }
  const computedIntro =
    introClauses.length > 0 ? `${introClauses.join(', ')}.` : null

  return (
    <PageTemplate>
      <StructuredData data={breadcrumbSchema(breadcrumbItems)} />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <PageWithSidebar
          sidebar={
            <CitySidebar
              city={cityName}
              neighborhood={neighborhoodName}
              pageType="neighborhood"
            />
          }
        >
          <Typography
            variant="h3"
            component="h1"
            fontWeight="bold"
            gutterBottom
          >
            {neighborhoodName} in {cityName}, FL
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 1 }}>
            {computedIntro ||
              `Explore homes for sale in the ${neighborhoodName} neighborhood of ${cityName}, Florida.`}
          </Typography>

          {/* T28: disambiguation crosslinks for same-named communities */}
          {nameCollisions.length > 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Looking for {neighborhoodName} somewhere else?{' '}
              {nameCollisions.map((otherCity, i) => (
                <React.Fragment key={otherCity}>
                  {i > 0 && ' · '}
                  <Link
                    href={`/${otherCity.toLowerCase().replace(/\s+/g, '-')}/${(parsed.neighborhood || '').toLowerCase()}`}
                  >
                    {neighborhoodName} in {otherCity}
                  </Link>
                </React.Fragment>
              ))}
            </Typography>
          )}

          {/* Property Listings */}
          <ListingsGrid
            city={cityName}
            neighborhood={neighborhoodName}
            limit={12}
          />

          <Box sx={{ mb: 4 }}>
            <MarketTimelineGraph city={cityName} />
          </Box>
          <AreaValueTrends city={cityName} neighborhood={neighborhoodName} />

          <Box sx={{ mt: 4, p: 3, bgcolor: 'grey.100', borderRadius: 2 }}>
            <Typography variant="h6" gutterBottom>
              Explore {cityName}
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Link href={generateCleanUrl(cityName)}>
                <Typography variant="body2" color="primary" fontWeight="bold">
                  All Homes in {cityName} →
                </Typography>
              </Link>
            </Box>
          </Box>

          {/* Related Reading — blog cross-linking via tag match */}
          <RelatedReading
            pageType="neighborhood"
            city={cityName}
            citySlug={parsed.city}
            neighborhood={neighborhoodName}
          />
        </PageWithSidebar>
      </Container>
      {process.env.NODE_ENV === 'development' && (
        <Box
          sx={{
            position: 'fixed',
            bottom: 80,
            right: 10,
            bgcolor: 'rgba(0,0,0,0.7)',
            color: '#fff',
            p: 1,
            borderRadius: 1,
            fontSize: 11,
            zIndex: 9999
          }}
        >
          Area Score: {pageScore.score} | {pageScore.indexDirective}
        </Box>
      )}
    </PageTemplate>
  )
}

// ---------------------------------------------------------------------------
// Zip Code Page
// ---------------------------------------------------------------------------

async function renderZipPage(
  parsed: ParsedCleanSlug,
  cityName: string,
  baseUrl: string,
  hasCmsContent: boolean
) {
  const zip = parsed.zip || ''
  const breadcrumbItems = buildBreadcrumbs(parsed, cityName, baseUrl)
  const count = await fetchListingCount(cityName, { zip })
  const pageScore = scoreAreaPage({
    pageType: 'zip',
    listingCount: count,
    hasCmsContent
  })

  return (
    <PageTemplate>
      <StructuredData data={breadcrumbSchema(breadcrumbItems)} />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <PageWithSidebar
          sidebar={<CitySidebar city={cityName} pageType="zip" />}
        >
          <Typography
            variant="h3"
            component="h1"
            fontWeight="bold"
            gutterBottom
          >
            Homes for Sale in {cityName}, FL {zip}
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Browse homes and real estate in the {zip} zip code area of{' '}
            {cityName}, Florida.
          </Typography>

          {/* Property Listings */}
          <ListingsGrid city={cityName} zip={zip} limit={12} />

          <Box sx={{ mb: 4 }}>
            <MarketTimelineGraph city={cityName} />
          </Box>

          <Box sx={{ mt: 4, p: 3, bgcolor: 'grey.100', borderRadius: 2 }}>
            <Typography variant="h6" gutterBottom>
              Explore {cityName}
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Link href={generateCleanUrl(cityName)}>
                <Typography variant="body2" color="primary" fontWeight="bold">
                  All Homes in {cityName} →
                </Typography>
              </Link>
            </Box>
          </Box>

          {/* Related Reading — blog cross-linking via tag match */}
          <RelatedReading
            pageType="zip"
            city={cityName}
            citySlug={parsed.city}
            zip={zip}
          />
        </PageWithSidebar>
      </Container>
      {process.env.NODE_ENV === 'development' && (
        <Box
          sx={{
            position: 'fixed',
            bottom: 80,
            right: 10,
            bgcolor: 'rgba(0,0,0,0.7)',
            color: '#fff',
            p: 1,
            borderRadius: 1,
            fontSize: 11,
            zIndex: 9999
          }}
        >
          Area Score: {pageScore.score} | {pageScore.indexDirective}
        </Box>
      )}
    </PageTemplate>
  )
}

// ---------------------------------------------------------------------------
// Schools Page
// ---------------------------------------------------------------------------

async function renderSchoolsPage(
  parsed: ParsedCleanSlug,
  cityName: string,
  baseUrl: string,
  hasCmsContent: boolean
) {
  const breadcrumbItems = buildBreadcrumbs(parsed, cityName, baseUrl)
  const pageScore = scoreAreaPage({
    pageType: 'schools',
    listingCount: 0,
    hasCmsContent
  })

  return (
    <PageTemplate>
      <StructuredData data={breadcrumbSchema(breadcrumbItems)} />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Typography variant="h3" component="h1" fontWeight="bold" gutterBottom>
          Schools in {cityName}, FL
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          Find schools and school district information for {cityName}, Florida.
          School data coming soon.
        </Typography>

        <Box sx={{ mt: 4, p: 3, bgcolor: 'grey.100', borderRadius: 2 }}>
          <Typography variant="h6" gutterBottom>
            Explore {cityName}
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <Link href={generateCleanUrl(cityName)}>
              <Typography variant="body2" color="primary" fontWeight="bold">
                All Homes in {cityName} →
              </Typography>
            </Link>
          </Box>
        </Box>
      </Container>
      {process.env.NODE_ENV === 'development' && (
        <Box
          sx={{
            position: 'fixed',
            bottom: 80,
            right: 10,
            bgcolor: 'rgba(0,0,0,0.7)',
            color: '#fff',
            p: 1,
            borderRadius: 1,
            fontSize: 11,
            zIndex: 9999
          }}
        >
          Area Score: {pageScore.score} | {pageScore.indexDirective}
        </Box>
      )}
    </PageTemplate>
  )
}
