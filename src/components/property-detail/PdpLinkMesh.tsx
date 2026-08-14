/**
 * PDP footer link mesh (roadmap T5 + T47) — server component.
 *
 * Three blocks above the site footer on every PDP:
 *   1. Cities in the property's county, with live count + median
 *   2. Popular searches (subtype pages) in the property's city
 *   3. Communities in the property's city, by active count
 *
 * Only index-worthy targets are linked (standing rule 2): every candidate is
 * run through scoreAreaPage before rendering. Data is cached for an hour per
 * county+city so PDP renders don't fan out into dozens of stats queries.
 */

import React from 'react'
import { unstable_cache } from 'next/cache'

import { subTypes } from '@configs/page-generation'
import { tenant } from '@/configs/tenant.config'

import {
  buildSubTypeFilters,
  fetchCityNeighborhoods,
  fetchCountyCities,
  fetchListingStats,
  formatPrice
} from 'services/pageGeneration'
import { scoreAreaPage } from 'utils/areaPageScoring'

import PdpLinkMeshView, { type MeshLink } from './PdpLinkMeshView'

const slugify = (text: string) => text.toLowerCase().replace(/\s+/g, '-')

interface MeshData {
  cities: MeshLink[]
  searches: MeshLink[]
  communities: MeshLink[]
}

async function buildMeshData(
  county: string | undefined,
  city: string
): Promise<MeshData> {
  const [countyCities, neighborhoods] = await Promise.all([
    county ? fetchCountyCities(county) : Promise.resolve([]),
    fetchCityNeighborhoods(city)
  ])

  // Block 1: cities in the county (top 10 by active count, scored)
  const cityCandidates = countyCities
    .filter((c) => (c.activeCount ?? 0) > 0 && c.name.toLowerCase() !== '')
    .sort((a, b) => (b.activeCount ?? 0) - (a.activeCount ?? 0))
    .slice(0, 10)
    .filter(
      (c) =>
        scoreAreaPage({ pageType: 'city', listingCount: c.activeCount ?? 0 })
          .score >= 1
    )

  const cities: MeshLink[] = (
    await Promise.all(
      cityCandidates.map(async (c): Promise<MeshLink> => {
        const stats = await fetchListingStats({ city: c.name })
        return {
          label: c.name,
          href: `/${slugify(c.name)}`,
          count: stats.count || (c.activeCount ?? 0),
          ...(stats.med ? { median: formatPrice(stats.med) } : {})
        }
      })
    )
  ).filter((link) => link.count > 0)

  // Block 2: popular searches (subtype pages) in this city — tenant-scoped
  // subtypes only (T31); out-of-scope pages are noindexed and never meshed.
  const scopedSubTypes = subTypes.filter((st) =>
    tenant.siteScope.subTypes.includes(st.slug)
  )
  const searches: MeshLink[] = (
    await Promise.all(
      scopedSubTypes.map(async (st): Promise<MeshLink | null> => {
        const stats = await fetchListingStats(
          { city },
          buildSubTypeFilters(st)
        )
        const score = scoreAreaPage({
          pageType: 'subType',
          listingCount: stats.count,
          subTypeSlug: st.slug
        })
        if (score.score < 1) return null
        return {
          label: `${city} ${st.label}`,
          href: `/${slugify(city)}/${st.slug}`,
          count: stats.count,
          ...(stats.med ? { median: formatPrice(stats.med) } : {})
        }
      })
    )
  ).filter((link): link is MeshLink => link !== null)

  // Block 3: communities in this city (top 8 by active count, scored)
  const communityCandidates = neighborhoods
    .filter((n) => (n.activeCount ?? 0) > 0)
    .sort((a, b) => (b.activeCount ?? 0) - (a.activeCount ?? 0))
    .slice(0, 8)
    .filter(
      (n) =>
        scoreAreaPage({
          pageType: 'neighborhood',
          listingCount: n.activeCount ?? 0
        }).score >= 1
    )

  const communities: MeshLink[] = (
    await Promise.all(
      communityCandidates.map(async (n): Promise<MeshLink> => {
        const stats = await fetchListingStats({
          city,
          neighborhood: n.name
        })
        return {
          label: n.name,
          href: `/${slugify(city)}/${slugify(n.name)}`,
          count: stats.count || (n.activeCount ?? 0),
          ...(stats.med ? { median: formatPrice(stats.med) } : {})
        }
      })
    )
  ).filter((link) => link.count > 0)

  return { cities, searches, communities }
}

const getCachedMeshData = unstable_cache(
  buildMeshData,
  ['pdp-link-mesh-v1'],
  { revalidate: 3600 }
)

interface PdpLinkMeshProps {
  county?: string
  city?: string
}

const PdpLinkMesh = async ({ county, city }: PdpLinkMeshProps) => {
  if (!city) return null

  let data: MeshData
  try {
    data = await getCachedMeshData(county, city)
  } catch {
    return null
  }

  if (
    data.cities.length === 0 &&
    data.searches.length === 0 &&
    data.communities.length === 0
  ) {
    return null
  }

  return (
    <PdpLinkMeshView
      county={county}
      city={city}
      cities={data.cities}
      searches={data.searches}
      communities={data.communities}
    />
  )
}

export default PdpLinkMesh
