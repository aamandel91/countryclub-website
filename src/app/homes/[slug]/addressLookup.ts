import searchConfig from '@configs/search'

import type { Property } from 'services/API'
import APISearchCSR from 'services/API/APISearchCSR'
import { generateStaticPropertyUrl, parseAddressSlug } from 'utils/propertyUrls'

export type ParsedAddress = {
  street: string
  city: string
  state: string
  zip: string
}

export async function fetchAddressListings(slug: string): Promise<{
  listings: Property[]
  parsed: ParsedAddress | null
}> {
  const parsed = parseAddressSlug(slug)
  if (!parsed) return { listings: [], parsed: null }

  const streetNumber = parsed.street.trim().split(/\s+/)[0] || ''

  // Search by street number + zip — the only unambiguous slug components —
  // then confirm matches by regenerating each listing's canonical slug.
  // The street/city boundary can't be parsed reliably from the slug itself
  // (multi-word cities like Fort Lauderdale split wrong).
  const result = await APISearchCSR.getAddressHistory(
    streetNumber,
    parsed.zip,
    searchConfig.defaultBoardId
  )

  const candidates = (result?.listings as Property[]) || []
  const listings = candidates.filter(
    (l) => l.address && generateStaticPropertyUrl(l.address) === `/homes/${slug}`
  )

  // Prefer the real address from the matched listing for display — the
  // parsed slug can't recover the street/city split.
  const address = listings[0]?.address
  if (address) {
    const street = [
      address.streetNumber,
      address.streetName,
      address.streetSuffix
    ]
      .filter(Boolean)
      .join(' ')
    if (street) parsed.street = street
    if (address.city) parsed.city = address.city
    if (address.state) parsed.state = address.state
  }

  return { listings, parsed }
}

export function findActiveListing(listings: Property[]): Property | undefined {
  return listings.find(
    (l) => l.status === 'A' && l.type?.toLowerCase() === 'sale'
  )
}
