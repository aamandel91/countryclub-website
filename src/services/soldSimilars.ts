/**
 * Server-side fetch of recently sold listings comparable to a property
 * (roadmap T9): same city, same price band, sold within the last 12 months.
 */

import type { Property } from 'services/API'
import APISearchCSR from 'services/API/APISearchCSR'

export async function fetchSoldSimilars(
  property: Property,
  limit = 6
): Promise<Property[]> {
  try {
    const city = property.address?.city
    const price = property.listPrice ? parseFloat(property.listPrice) : 0
    if (!city || !price) return []

    const minSoldDate = new Date()
    minSoldDate.setFullYear(minSoldDate.getFullYear() - 1)

    const result = await APISearchCSR.searchListings({
      boardId: property.boardId,
      city,
      status: 'U',
      lastStatus: 'Sld',
      minPrice: Math.round(price * 0.7),
      maxPrice: Math.round(price * 1.3),
      minSoldDate: minSoldDate.toISOString().slice(0, 10),
      sortBy: 'updatedOnDesc',
      resultsPerPage: limit + 1,
      fields:
        'mlsNumber,address,soldPrice,soldDate,listPrice,images[1],details.numBedrooms,details.numBathrooms,details.sqft,details.propertyType'
    } as any)

    if (!result?.listings) return []

    return (result.listings as Property[])
      .filter((l) => l.mlsNumber !== property.mlsNumber && l.soldPrice)
      .slice(0, limit)
  } catch (error) {
    console.error('[soldSimilars] fetch error:', error)
    return []
  }
}
