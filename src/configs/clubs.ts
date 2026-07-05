/**
 * COUNTRY CLUB REGISTRY — the single source of truth for club communities.
 *
 * Plain data, editable without touching components. Feeds the club-first
 * homepage (hero autocomplete, featured club cards, footer directory) and,
 * later, /compare-clubs and per-club directory pages.
 *
 * STARTER LIST — review before shipping. Names should match how the club
 * community appears in MLS listing data (used as a keyword filter), so
 * "Eagle Trace" beats "TPC Eagle Trace" even if the latter is the formal name.
 *
 * `featured: true` puts the club on the homepage card grid (aim for 6–8,
 * Broward-weighted — Broward clubs are our competitive whitespace).
 */

export type ClubCounty =
  | 'Broward'
  | 'Palm Beach'
  | 'Miami-Dade'
  | 'Treasure Coast'

export interface Club {
  name: string
  slug: string
  city: string
  county: ClubCounty
  featured?: boolean
}

// Plain serializable stats shape passed from server page to client components.
export interface ClubStatsEntry {
  count: number // active listings
  med: number // median list price
  avg: number // average list price
  ppsf: number // approx. average $/sqft (0 = unavailable)
}

export type ClubStatsMap = Record<string, ClubStatsEntry>

export const CLUBS: Club[] = [
  // ---- Broward (our whitespace — listed first, most featured) ----
  { name: 'Weston Hills Country Club', slug: 'weston-hills', city: 'Weston', county: 'Broward', featured: true },
  { name: 'Parkland Golf & Country Club', slug: 'parkland-golf-country-club', city: 'Parkland', county: 'Broward', featured: true },
  { name: 'Eagle Trace', slug: 'eagle-trace', city: 'Coral Springs', county: 'Broward', featured: true },
  { name: 'Woodmont Country Club', slug: 'woodmont', city: 'Tamarac', county: 'Broward', featured: true },
  { name: 'Heron Bay', slug: 'heron-bay', city: 'Parkland', county: 'Broward' },
  { name: 'Coral Ridge Country Club', slug: 'coral-ridge', city: 'Fort Lauderdale', county: 'Broward' },
  { name: 'Palm Aire', slug: 'palm-aire', city: 'Pompano Beach', county: 'Broward' },
  { name: 'Grande Oaks', slug: 'grande-oaks', city: 'Davie', county: 'Broward' },
  { name: 'Inverrary Country Club', slug: 'inverrary', city: 'Lauderhill', county: 'Broward' },

  // ---- Palm Beach ----
  { name: 'Boca West Country Club', slug: 'boca-west', city: 'Boca Raton', county: 'Palm Beach', featured: true },
  { name: 'St. Andrews Country Club', slug: 'st-andrews', city: 'Boca Raton', county: 'Palm Beach', featured: true },
  { name: 'Woodfield Country Club', slug: 'woodfield', city: 'Boca Raton', county: 'Palm Beach', featured: true },
  { name: 'BallenIsles Country Club', slug: 'ballenisles', city: 'Palm Beach Gardens', county: 'Palm Beach', featured: true },
  { name: 'Broken Sound Club', slug: 'broken-sound', city: 'Boca Raton', county: 'Palm Beach' },
  { name: 'The Polo Club of Boca Raton', slug: 'polo-club', city: 'Boca Raton', county: 'Palm Beach' },
  { name: 'Addison Reserve Country Club', slug: 'addison-reserve', city: 'Delray Beach', county: 'Palm Beach' },
  { name: 'Mizner Country Club', slug: 'mizner', city: 'Delray Beach', county: 'Palm Beach' },
  { name: 'Gleneagles Country Club', slug: 'gleneagles', city: 'Delray Beach', county: 'Palm Beach' },
  { name: 'PGA National', slug: 'pga-national', city: 'Palm Beach Gardens', county: 'Palm Beach' },
  { name: 'Mirasol Country Club', slug: 'mirasol', city: 'Palm Beach Gardens', county: 'Palm Beach' },
  { name: 'Ibis Golf & Country Club', slug: 'ibis', city: 'West Palm Beach', county: 'Palm Beach' },

  // ---- Miami-Dade ----
  { name: 'Deering Bay Yacht & Country Club', slug: 'deering-bay', city: 'Coral Gables', county: 'Miami-Dade' },
  { name: 'Doral', slug: 'doral', city: 'Doral', county: 'Miami-Dade' },
  { name: 'Turnberry', slug: 'turnberry', city: 'Aventura', county: 'Miami-Dade' },

  // ---- Treasure Coast ----
  { name: 'Harbour Ridge Yacht & Country Club', slug: 'harbour-ridge', city: 'Palm City', county: 'Treasure Coast' },
  { name: 'Willoughby Golf Club', slug: 'willoughby', city: 'Stuart', county: 'Treasure Coast' },
  { name: 'PGA Village', slug: 'pga-village', city: 'Port St. Lucie', county: 'Treasure Coast' }
]

export const FEATURED_CLUBS = CLUBS.filter((c) => c.featured)

export const CLUB_COUNTIES: ClubCounty[] = [
  'Broward',
  'Palm Beach',
  'Miami-Dade',
  'Treasure Coast'
]

/**
 * Search URL for a club: city-scoped keyword search against listing data.
 * Clubs are not first-class entities in the MLS feed, so this matches the
 * existing site convention of keyword filters (see ExploreLifestyles' country
 * club tile). Swap to a dedicated club page href when those pages ship.
 */
export function clubSearchHref(club: Club): string {
  const params = new URLSearchParams({
    city: club.city,
    keywords: club.name
  })
  return `/search/gallery?${params.toString()}`
}
