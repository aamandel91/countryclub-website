/**
 * Freshness utility page data (roadmap T49): recently price-reduced actives
 * and upcoming open houses, server-fetched from Repliers.
 */

import searchConfig from '@configs/search'

import type { Property } from 'services/API'
import APISearchCSR from 'services/API/APISearchCSR'
import { getListingFields } from 'services/Search'

// The shared card field list plus the extras these pages rank/badge on —
// the CSR API strictly honors `fields`, so anything omitted comes back
// undefined.
const fieldsWith = (...extra: string[]) => {
  const base = getListingFields()
  return { ...base, fields: [base.fields, ...extra].join(',') }
}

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
