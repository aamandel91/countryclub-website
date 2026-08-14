import APISearchCSR from 'services/API/APISearchCSR'

export async function fetchSimilarProperties(property: any, limit = 6) {
  try {
    const price = parseFloat(property.listPrice) || 0
    const result = await APISearchCSR.searchListings({
      boardId: property.boardId || 175,
      city: property.address?.city,
      status: 'A',
      minPrice: Math.round(price * 0.7),
      maxPrice: Math.round(price * 1.3),
      resultsPerPage: limit + 1 // fetch one extra in case current listing is included
    })

    if (!result?.listings) return []

    // Filter out the current listing
    return result.listings
      .filter((l: any) => l.mlsNumber !== property.mlsNumber)
      .slice(0, limit)
  } catch (error) {
    console.error('Error fetching similar properties:', error)
    return []
  }
}

export async function fetchMarketStats(
  city: string,
  state: string,
  boardId = 175
) {
  try {
    const result = await APISearchCSR.searchListings({
      boardId,
      city,
      status: 'A',
      listings: false,
      // Aggregate-prefixed tokens — a bare field name 400s the request.
      statistics: 'avg-listPrice,med-listPrice,avg-daysOnMarket',
      resultsPerPage: 1
    })

    if (!result?.statistics) return null

    return {
      averagePrice: result.statistics?.listPrice?.avg ?? null,
      medianPrice: result.statistics?.listPrice?.med ?? null,
      totalActiveListings: result.count,
      pricePerSqft: null,
      averageDaysOnMarket: result.statistics?.daysOnMarket?.avg ?? null,
      inventoryMonths: null
    }
  } catch (error) {
    console.error('Error fetching market stats:', error)
    return null
  }
}
