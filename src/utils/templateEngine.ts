import type { TemplateVariables } from '@configs/page-generation'
import { getSubTypeBySlug } from '@configs/page-generation'
import { tenant } from '@/configs/tenant.config'

/**
 * Template processing engine for page generation.
 * Handles variable substitution, SEO meta generation, and slug parsing.
 */

/**
 * Replace {{variable}} placeholders in template content with values from variables.
 */
export function processTemplate(
  template: string,
  variables: Partial<TemplateVariables>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => {
    const value = variables[key as keyof TemplateVariables]
    return value !== undefined ? String(value) : match
  })
}

/**
 * Generate an SEO-optimized meta title.
 * Example: "45 Condos for Sale in Coral Springs, FL (2026)"
 */
export function generateMetaTitle(
  city: string,
  subType: string,
  count: number
): string {
  const year = new Date().getFullYear()
  // Omit the count when it's unavailable (0 usually means the stats fetch
  // failed) rather than advertising "0 Condos for Sale".
  const prefix = count > 0 ? `${count.toLocaleString('en-US')} ` : ''
  return `${prefix}${subType} for Sale in ${city}, FL (${year})`
}

/**
 * Generate an SEO-optimized meta description.
 * Example: "Browse 45 Condos for sale in Coral Springs, Broward County, FL..."
 */
export function generateMetaDescription(
  city: string,
  county: string,
  subType: string,
  count: number
): string {
  const countText = count > 0 ? `${count.toLocaleString('en-US')} ` : ''
  return (
    `Browse ${countText}${subType} for sale in ${city}, ${county} County, FL. ` +
    `View photos, prices, and property details. Updated daily on ${tenant.brand.siteName}.`
  )
}

/**
 * Build a URL slug from an array of parts.
 * Produces clean format: [city] or [city, subType] — no florida/county prefix.
 * Lowercases, trims, replaces spaces with hyphens, and joins with '/'.
 */
export function generateSlug(parts: string[]): string {
  return parts
    .filter(Boolean)
    .map((part) =>
      part
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '')
    )
    .join('/')
}

/** Page type determined from slug parsing */
export type FloridaPageType =
  | 'county'
  | 'city'
  | 'city-subtype'
  | 'city-schools'
  | 'city-zip'
  | 'city-neighborhood'

export interface ParsedSlug {
  pageType: FloridaPageType
  county: string
  city?: string
  subType?: string
  zip?: string
  neighborhood?: string
}

/**
 * Parse a catch-all slug array from /florida/[...slugs] back into structured params.
 *
 * Supported patterns:
 *   [broward-county]                                   → county page
 *   [broward-county, coral-springs]                    → city page
 *   [broward-county, coral-springs, condos]            → city + subtype
 *   [broward-county, coral-springs, schools]           → city + schools
 *   [broward-county, coral-springs, zip, 33071]        → city + zip
 *   [broward-county, coral-springs, neighborhoods, x]  → city + neighborhood
 */
export function parseSlug(slugs: string[]): ParsedSlug | null {
  if (!slugs || slugs.length === 0) return null

  const county = slugs[0]
  if (!county) return null

  // County-only page
  if (slugs.length === 1) {
    return { pageType: 'county', county }
  }

  const city = slugs[1]

  // City-only page
  if (slugs.length === 2) {
    return { pageType: 'city', county, city }
  }

  const segment3 = slugs[2]

  // Schools page
  if (segment3 === 'schools') {
    return { pageType: 'city-schools', county, city }
  }

  // Zip code page
  if (segment3 === 'zip' && slugs.length >= 4) {
    return { pageType: 'city-zip', county, city, zip: slugs[3] }
  }

  // Neighborhood page
  if (segment3 === 'neighborhoods' && slugs.length >= 4) {
    return {
      pageType: 'city-neighborhood',
      county,
      city,
      neighborhood: slugs[3]
    }
  }

  // Sub-type page (default for 3rd segment)
  return { pageType: 'city-subtype', county, city, subType: segment3 }
}

/**
 * Convert a slug segment back to a display name.
 * "coral-springs" → "Coral Springs"
 */
export function slugToDisplayName(slug: string): string {
  return slug
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

/**
 * Convert a display name to a slug segment.
 * "Coral Springs" → "coral-springs"
 */
export function displayNameToSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
}

/**
 * Heading variation object for keyword-diverse SEO headings.
 */
export interface HeadingVariations {
  h1: string
  h2: string
  h3: string
  h4: string
}

// ---------------------------------------------------------------------------
// Clean URL helpers (no /florida/ or county prefix)
// ---------------------------------------------------------------------------

/** Page type for clean URL routing */
export type CleanPageType =
  | 'city'
  | 'city-subtype'
  | 'city-schools'
  | 'city-zip'
  | 'city-neighborhood'
  | 'property-type'

export interface ParsedCleanSlug {
  pageType: CleanPageType
  city: string
  subType?: string
  zip?: string
  neighborhood?: string
}

const RESERVED_FIRST_SEGMENTS = new Set([
  'about',
  'account',
  'admin',
  'ai-search',
  'api',
  'auth',
  'blog',
  'city',
  'compare',
  'compare-clubs',
  'contact',
  'dashboard',
  'estimate',
  'home-value',
  'homedetails',
  'homes',
  'listing',
  'listings',
  'login',
  'login2',
  'membership-guide',
  'neighborhood',
  'open-house',
  'property',
  'recently-viewed',
  'root',
  'search',
  'sell',
  'sitemaps',
  'unsubscribe',
  '_next'
])

/**
 * Parse a clean URL slug array into structured params.
 *
 * Detection logic for 1-segment slugs:
 *   - matches subTypes slug → global property-type aggregate page
 *   - otherwise → city page
 *
 * Detection logic for 2-segment slugs:
 *   - 5 digits → zip code
 *   - matches subTypes slug → sub-type
 *   - literal "schools" → schools page
 *   - otherwise → neighborhood
 *
 * Supported patterns:
 *   [condos]                         → global property-type page
 *   [fort-lauderdale]                → city page
 *   [fort-lauderdale, condos]        → city + subtype
 *   [fort-lauderdale, 33301]         → city + zip
 *   [fort-lauderdale, schools]       → city + schools
 *   [fort-lauderdale, country-isles] → city + neighborhood
 */
export function parseCleanSlug(slugs: string[]): ParsedCleanSlug | null {
  if (!slugs || slugs.length === 0 || slugs.length > 2) return null

  const city = slugs[0]
  if (!city) return null

  // Real app-route prefixes and infra paths. A URL under one of these only
  // reaches the catch-all when the specific sub-route doesn't exist (e.g.
  // /admin/nonexistent) and must 404 instead of rendering as a city page.
  if (RESERVED_FIRST_SEGMENTS.has(city)) return null

  // Single-segment: property-type aggregate page if it matches a known
  // subtype slug; otherwise treated as a city page. Subtype slugs are
  // hyphenated multi-word terms (condos, single-family-homes, etc.) and do
  // not collide with any city name in the active markets config.
  if (slugs.length === 1) {
    if (getSubTypeBySlug(city)) {
      return { pageType: 'property-type', city: '', subType: city }
    }
    return { pageType: 'city', city }
  }

  const slug2 = slugs[1]

  // Zip code: 5 digits
  if (/^\d{5}$/.test(slug2)) {
    return { pageType: 'city-zip', city, zip: slug2 }
  }

  // Sub-type: matches known sub-type slug
  if (getSubTypeBySlug(slug2)) {
    return { pageType: 'city-subtype', city, subType: slug2 }
  }

  // Schools page
  if (slug2 === 'schools') {
    return { pageType: 'city-schools', city }
  }

  // Neighborhood (default)
  return { pageType: 'city-neighborhood', city, neighborhood: slug2 }
}

/**
 * Generate a clean URL path from city and optional sub-type/segment.
 * Examples:
 *   generateCleanUrl('Fort Lauderdale') → '/fort-lauderdale'
 *   generateCleanUrl('Fort Lauderdale', 'condos') → '/fort-lauderdale/condos'
 */
export function generateCleanUrl(city: string, segment?: string): string {
  const citySlug = displayNameToSlug(city)
  if (segment) {
    return `/${citySlug}/${segment}`
  }
  return `/${citySlug}`
}

/**
 * Generate varied heading text for use across a page.
 * Avoids repeating the same city+subtype phrase, boosting keyword coverage.
 */
export function generateHeadingVariations(
  city: string,
  county: string,
  state: string,
  subType: string,
  count?: number
): HeadingVariations {
  const stateCode = state === 'Florida' ? 'FL' : state
  const prefix = count !== undefined ? `${count} ` : ''
  return {
    h1: `${prefix}${subType} in ${city}, ${stateCode}`,
    h2: `${county} County ${subType} Market`,
    h3: `${city} Florida Real Estate — ${subType}`,
    h4: `Browse ${subType} for Sale in ${city}, ${stateCode}`
  }
}
