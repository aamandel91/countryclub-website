/**
 * Freshness utility page data (roadmap T49): recently price-reduced actives
 * and upcoming open houses, server-fetched from Repliers.
 */

import searchConfig from '@configs/search'

import type { Property } from 'services/API'
import APISearchCSR from 'services/API/APISearchCSR'

// Card-sufficient fields only. The full search field list drags the
// comparables/history/estimate arrays along, pushing 48-listing responses
// past Next's 2MB data-cache limit ("Failed to set Next.js data cache" on
// deploy) — so every revalidation refetched uncached. The CSR API strictly
// honors `fields`; extras cover what a given page ranks/badges on.
export const CARD_FIELDS = [
  'mlsNumber',
  'permissions', // required by restricted()/blur logic — dropping it blurs every card
  'status',
  'class',
  'listPrice',
  'listDate',
  'lastStatus',
  'soldPrice',
  'soldDate',
  'address',
  'map',
  'images[1]',
  'details.numBathrooms',
  'details.numBedrooms',
  'details.propertyType',
  'details.sqft',
  'details.style',
  'lot',
  'updatedOn',
  'daysOnMarket',
  'boardId'
].join(',')

const fieldsWith = (...extra: string[]) => ({
  listings: true,
  fields: [CARD_FIELDS, ...extra].join(',')
})

export interface ReducedListing {
  property: Property
  reduction: number
}

// Actives whose last event was a price change, ranked by dollar reduction.
export async function fetchRecentlyReduced(
  limit = 48
): Promise<ReducedListing[]> {
  try {
    const result = await APISearchCSR.searchListings({
      boardId: searchConfig.defaultBoardId,
      status: 'A',
      lastStatus: 'Pc',
      sortBy: 'updatedOnDesc',
      resultsPerPage: 100,
      hasImages: true,
      ...fieldsWith('originalPrice')
    } as any)

    if (!result?.listings) return []

    return (result.listings as Property[])
      .map((property) => {
        const listPrice = parseFloat(property.listPrice) || 0
        const originalPrice =
          typeof property.originalPrice === 'number'
            ? property.originalPrice
            : parseFloat(String(property.originalPrice ?? '')) || 0
        return { property, reduction: originalPrice - listPrice }
      })
      .filter((entry) => entry.reduction > 0)
      .sort((a, b) => b.reduction - a.reduction)
      .slice(0, limit)
  } catch (error) {
    console.error('[freshness] fetchRecentlyReduced error:', error)
    return []
  }
}

// Actives with an open house in the next `days` days.
export async function fetchOpenHouses(
  limit = 48,
  days = 7
): Promise<Property[]> {
  try {
    const from = new Date()
    const to = new Date()
    to.setDate(to.getDate() + days)

    const result = await APISearchCSR.searchListings({
      boardId: searchConfig.defaultBoardId,
      status: 'A',
      minOpenHouseDate: from.toISOString().slice(0, 10),
      maxOpenHouseDate: to.toISOString().slice(0, 10),
      sortBy: 'updatedOnDesc',
      resultsPerPage: limit,
      hasImages: true,
      ...fieldsWith('openHouse')
    } as any)

    return (result?.listings as Property[]) || []
  } catch (error) {
    console.error('[freshness] fetchOpenHouses error:', error)
    return []
  }
}

// "August 14, 2026 at 4:05 PM ET" — standing rule 5: user-facing timestamps
// carry a timezone.
export function formatRefreshedAt(date: Date = new Date()): string {
  const formatted = date.toLocaleString('en-US', {
    timeZone: 'America/New_York',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  })
  return `${formatted} ET`
}
